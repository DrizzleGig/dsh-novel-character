import path from "node:path";
import { createHash } from "node:crypto";
import { appendFile, copyFile, readFile, readdir, rename, stat, truncate, writeFile } from "node:fs/promises";
import { newId } from "./core/ids.mjs";
import { fail } from "./core/errors.mjs";
import {
  atomicWrite,
  dataRoot,
  ensureDir,
  ensureLayout,
  listDirs,
  listFiles,
  readJson,
  readJsonOptional,
  readJsonl,
  requireId,
  removePath,
  resolveInside,
  writeJson,
} from "./core/storage.mjs";

/**
 * All persistent state for one workspace.
 * Every path goes through `resolveInside`; nothing outside `.dsh-novel-character/` is touched.
 */
const cardLocks = new Map();
const characterWrites = new Map();

async function enqueue(locks, key, task) {
  const previous = locks.get(key) ?? Promise.resolve();
  const current = previous.then(() => task(), () => task());
  const settled = current.catch(() => undefined);
  locks.set(key, settled);
  settled.finally(() => {
    if (locks.get(key) === settled) locks.delete(key);
  });
  return current;
}

const avatarLocks = new Map();

const withCardLock = (key, task) => enqueue(cardLocks, key, task);
const withAvatarLock = (key, task) => enqueue(avatarLocks, key, task);

export class CharacterStore {
  /** @param {string} workspaceDir */
  constructor(workspaceDir) {
    this.workspaceDir = path.resolve(workspaceDir);
    this.root = dataRoot(this.workspaceDir);
    this.ready = false;
  }

  async init() {
    if (this.ready) return this;
    await ensureLayout(this.root);
    this.ready = true;
    return this;
  }

  /** @param {...string} parts */
  p(...parts) {
    return resolveInside(this.root, ...parts);
  }

  // Tool and panel services share this short write queue. Never hold it over a model call.
  withCharacterWrite(characterId, task) {
    const key = this.p("characters", characterId);
    return enqueue(characterWrites, process.platform === "win32" ? key.toLowerCase() : key, task);
  }

  async assertCurrent(meta) {
    const current = await this.getSession(meta.sessionId);
    if (current.resetId !== meta.resetId || (current.contextEpoch ?? 1) !== (meta.contextEpoch ?? 1)) {
      fail("conflict", "会话已重置或记忆范围已变化，已丢弃旧请求。");
    }
    return current;
  }

  /* ------------------------------- works ------------------------------- */

  /**
   * @param {{ title: string; author?: string; sourcePkg?: string; sourceId?: string; encoding?: string; text: string; chapters: { index: number; title: string; text: string; wordCount: number }[] }} input
   */
  async createWork(input) {
    await this.init();
    const workId = newId("wk");
    const snapshotId = newId("sn");
    const inputToken = newId("in");
    const now = new Date().toISOString();
    const normalized = String(input.text ?? "");
    const contentHash = createHash("sha256").update(normalized).digest("hex");
    const byteLength = Buffer.byteLength(normalized, "utf8");
    // The canonical parsed text is the immutable source snapshot; chapters are
    // derived indexes over it. Write the snapshot before the work becomes visible.
    await atomicWrite(this.p("works", workId, "source", "normalized.txt"), normalized);
    await writeJson(this.p("works", workId, "source", "meta.json"), {
      schemaVersion: 1,
      snapshotId,
      workId,
      inputToken,
      contentHash,
      byteLength,
      encoding: input.encoding ?? "utf-8",
      createdAt: now,
    });
    const work = {
      schemaVersion: 1,
      workId,
      snapshotId,
      inputToken,
      title: input.title,
      author: input.author ?? "",
      sourceKind: "novel",
      source: {
        sourcePkg: input.sourcePkg ?? "paste",
        sourceId: input.sourceId ?? "",
        importedAt: now,
        contentHash,
        byteLength,
        snapshotId,
        inputToken,
        snapshotPath: "source/normalized.txt",
        encoding: input.encoding ?? "utf-8",
      },
      wordCount: input.chapters.reduce((sum, c) => sum + c.wordCount, 0),
      chapterCount: input.chapters.length,
      createdAt: now,
      updatedAt: now,
    };
    await writeJson(this.p("works", workId, "work.json"), work);
    const index = [];
    for (const chapter of input.chapters) {
      const chapterId = `c${String(chapter.index).padStart(4, "0")}`;
      const record = {
        schemaVersion: 1,
        chapterId,
        workId,
        index: chapter.index,
        title: chapter.title,
        text: chapter.text,
        wordCount: chapter.wordCount,
      };
      await writeJson(this.p("works", workId, "chapters", `${chapterId}.json`), record);
      index.push({ chapterId, index: chapter.index, title: chapter.title, wordCount: chapter.wordCount });
    }
    await writeJson(this.p("works", workId, "chapters", "index.json"), index);
    return work;
  }

  /** @param {string} workId */
  async getWork(workId) {
    const work = await readJson(this.p("works", workId, "work.json"));
    if (!work) fail("work-not-found", `作品不存在：${workId}`);
    return work;
  }

  async listWorks() {
    await this.init();
    const ids = await listDirs(this.p("works"));
    const works = [];
    for (const id of ids) {
      const work = await readJsonOptional(this.p("works", id, "work.json"));
      if (work) works.push(work);
    }
    return works.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  /** @param {string} workId */
  async listChapters(workId) {
    const index = await readJson(this.p("works", workId, "chapters", "index.json"));
    return Array.isArray(index) ? index : [];
  }

  /**
   * @param {string} workId
   * @param {string} chapterId
   */
  async getChapter(workId, chapterId) {
    const chapter = await readJson(this.p("works", workId, "chapters", `${chapterId}.json`));
    if (!chapter) fail("bad-args", `章节不存在：${workId}/${chapterId}`);
    return chapter;
  }

  /** @param {string} workId */
  async deleteWork(workId) {
    await this.getWork(workId);
    await removePath(this.p("works", workId));
  }

  /* ----------------------------- characters ---------------------------- */

  /**
   * Migrate the old `card.json`-only layout to an immutable revision + head.
   * Idempotent; returns the head (or null when the character does not exist).
   * @param {string} characterId
   */
  async ensureCardMigrated(characterId) {
    await this.init();
    const existing = await readJsonOptional(this.p("characters", characterId, "head.json"));
    if (existing) {
      const revision = await readJsonOptional(this.p("characters", characterId, "revisions", `${existing.headRevision}.json`));
      const projection = await readJsonOptional(this.p("characters", characterId, "card.json"));
      if (revision && projection?.revision !== existing.headRevision) {
        await writeJson(this.p("characters", characterId, "card.json"), revision).catch(() => undefined);
      }
      return existing;
    }
    const card = await readJsonOptional(this.p("characters", characterId, "card.json"));
    if (!card) return null;
    const revisionsDir = this.p("characters", characterId, "revisions");
    const files = (await listFiles(revisionsDir)).filter((file) => /^\d+\.json$/.test(file));
    let revision = 0;
    for (const file of files) revision = Math.max(revision, Number(file.replace(/\.json$/, "")));
    if (!revision) {
      revision = 1;
      const snapshot = { ...card, schemaVersion: Math.max(2, Number(card.schemaVersion ?? 1)), revision };
      if (!snapshot.createdAt) snapshot.createdAt = snapshot.updatedAt ?? new Date().toISOString();
      await writeJson(this.p("characters", characterId, "revisions", "1.json"), snapshot);
    }
    const head = {
      schemaVersion: 2,
      characterId,
      headRevision: revision,
      updatedAt: new Date().toISOString(),
    };
    await writeJson(this.p("characters", characterId, "head.json"), head);
    return head;
  }

  /**
   * Append an immutable revision and point head at it. `card.json` stays as a
   * convenient projection of head for old readers; revisions are the truth.
   * @param {any} card
   */
  async saveCard(card) {
    const characterId = String(card?.characterId ?? "");
    if (!characterId) fail("bad-args", "角色卡缺少 characterId。");
    return withCardLock(characterId, () => this._saveCard(card));
  }

  /** @param {any} card */
  async _saveCard(card) {
    await this.init();
    const characterId = String(card?.characterId ?? "");
    if (!characterId) fail("bad-args", "角色卡缺少 characterId。");
    const head = await this.ensureCardMigrated(characterId);
    const nextRevision = Number(head?.headRevision ?? 0) + 1;
    const now = new Date().toISOString();
    const record = {
      ...structuredClone(card),
      schemaVersion: Math.max(2, Number(card.schemaVersion ?? 1)),
      revision: nextRevision,
      createdAt: card.createdAt ?? now,
      updatedAt: now,
    };
    await writeJson(this.p("characters", characterId, "revisions", `${nextRevision}.json`), record);
    await writeJson(this.p("characters", characterId, "head.json"), {
      schemaVersion: 2,
      characterId,
      headRevision: nextRevision,
      updatedAt: now,
    });
    await writeJson(this.p("characters", characterId, "card.json"), record);
    return record;
  }

  /** @param {string} characterId @param {number} revision */
  async getCardRevision(characterId, revision) {
    const number = Number(revision);
    if (!Number.isInteger(number) || number <= 0) fail("bad-args", `角色卡修订号无效：${revision}`);
    const card = await readJsonOptional(this.p("characters", characterId, "revisions", `${number}.json`));
    if (!card) fail("card-revision-not-found", `角色卡修订不存在：${characterId}@${number}`);
    return card;
  }

  /** @param {string} characterId */
  async getCard(characterId) {
    return withCardLock(characterId, () => this._getCard(characterId));
  }

  async _getCard(characterId) {
    const head = await this.ensureCardMigrated(characterId);
    if (head) {
      const card = await readJsonOptional(this.p("characters", characterId, "revisions", `${head.headRevision}.json`));
      if (card) return card;
    }
    const legacy = await readJsonOptional(this.p("characters", characterId, "card.json"));
    if (!legacy) fail("card-not-found", `角色卡不存在：${characterId}`);
    return legacy;
  }

  /** @param {string} characterId */
  async getCardHead(characterId) {
    return withCardLock(characterId, () => readJsonOptional(this.p("characters", characterId, "head.json")));
  }

  /** @param {string} [workId] */
  async listCards(workId) {
    await this.init();
    const ids = await listDirs(this.p("characters"));
    const cards = [];
    for (const id of ids) {
      const card = await withCardLock(id, async () => {
        const head = await this.ensureCardMigrated(id);
        return head
          ? await readJsonOptional(this.p("characters", id, "revisions", `${head.headRevision}.json`))
          : await readJsonOptional(this.p("characters", id, "card.json"));
      });
      if (card && (!workId || card.workId === workId)) cards.push(card);
    }
    return cards.sort((a, b) => String(a.name).localeCompare(String(b.name), "zh"));
  }

  /* ------------------------------ avatars ------------------------------ */

  /** @param {string} characterId */
  async getAvatarMeta(characterId) {
    return readJsonOptional(this.p("characters", characterId, "avatar.json"));
  }

  /**
   * Store a local image as the character avatar. Cards are not revised.
   * @param {string} characterId
   * @param {{ buffer: Uint8Array; mime?: string }} input
   */
  async saveAvatar(characterId, input) {
    return withAvatarLock(String(characterId), () => this._saveAvatar(characterId, input));
  }

  /** @param {string} characterId @param {{ buffer: Uint8Array; mime?: string; source?: any }} input */
  async _saveAvatar(characterId, input) {
    await this.init();
    const buffer = input.buffer instanceof Uint8Array ? input.buffer : new Uint8Array(input.buffer);
    if (!buffer.length) fail("bad-args", "头像图片为空。");
    if (buffer.length > 2 * 1024 * 1024) fail("import-too-large", "头像图片上限 2 MB。");
    const mime = detectImageMime(buffer);
    if (!mime) fail("unsupported-file", "头像只支持 PNG/JPEG/WebP。");
    const size = imageDimensions(buffer, mime);
    if (!size) fail("unsupported-file", "头像文件不完整或格式伪装。");
    if (size.width > 4096 || size.height > 4096) fail("import-too-large", "头像单边不能超过 4096px。");
    const ext = mime === "image/png" ? "png" : mime === "image/jpeg" ? "jpg" : "webp";
    const dir = this.p("characters", characterId);
    await ensureDir(dir);
    const fileName = `avatar.${ext}`;
    // Replace the image atomically; a failed write keeps the previous avatar.
    const tempName = `avatar.${ext}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
    try {
      await writeFile(this.p("characters", characterId, tempName), buffer);
      await rename(this.p("characters", characterId, tempName), this.p("characters", characterId, fileName));
    } catch (error) {
      await removePath(this.p("characters", characterId, tempName)).catch(() => {});
      throw error;
    }
    const meta = {
      schemaVersion: 1,
      characterId,
      kind: "local",
      file: fileName,
      mime,
      width: size.width,
      height: size.height,
      byteLength: buffer.length,
      source: input.source && typeof input.source === "object" ? {
        kind: String(input.source.kind ?? "").slice(0, 40),
        pageUrl: String(input.source.pageUrl ?? "").slice(0, 1000),
        imageUrl: String(input.source.imageUrl ?? "").slice(0, 1000),
        credit: String(input.source.credit ?? "").slice(0, 200),
        query: String(input.source.query ?? "").slice(0, 200),
      } : undefined,
      updatedAt: new Date().toISOString(),
    };
    await writeJson(this.p("characters", characterId, "avatar.json"), meta);
    // Metadata points at the new image before old files are cleaned up.
    for (const file of await listFiles(dir)) {
      if (file !== fileName && /^avatar\.(?:png|jpe?g|webp)$/i.test(file)) await removePath(this.p("characters", characterId, file));
    }
    return meta;
  }

  /**
   * Choose a built-in vector style; no image file is written.
   * @param {string} characterId @param {string} style
   */
  async saveBuiltinAvatar(characterId, style) {
    return withAvatarLock(String(characterId), () => this._saveBuiltinAvatar(characterId, style));
  }

  /** @param {string} characterId @param {string} style */
  async _saveBuiltinAvatar(characterId, style) {
    await this.init();
    const value = String(style ?? "");
    if (!/^[a-z0-9_-]{1,24}$/.test(value)) fail("bad-args", "内置头像样式无效。");
    const dir = this.p("characters", characterId);
    await ensureDir(dir);
    const meta = { schemaVersion: 1, characterId, kind: "builtin", style: value, updatedAt: new Date().toISOString() };
    await writeJson(this.p("characters", characterId, "avatar.json"), meta);
    for (const file of await listFiles(dir)) {
      if (/^avatar\.(?:png|jpe?g|webp)$/i.test(file)) await removePath(this.p("characters", characterId, file));
    }
    return meta;
  }

  /** @param {string} characterId */
  async getAvatar(characterId) {
    const meta = await this.getAvatarMeta(characterId);
    if (!meta || meta.kind !== "local" || !meta.file) return { meta: meta ?? null, buffer: null, mime: null };
    const buffer = await readFile(this.p("characters", characterId, meta.file)).catch(() => null);
    return { meta, buffer, mime: meta.mime ?? detectImageMime(buffer ?? new Uint8Array()) };
  }

  /** @param {string} characterId */
  async removeAvatar(characterId) {
    return withAvatarLock(String(characterId), () => this._removeAvatar(characterId));
  }

  /** @param {string} characterId */
  async _removeAvatar(characterId) {
    const dir = this.p("characters", characterId);
    for (const file of await listFiles(dir)) {
      if (file === "avatar.json" || /^avatar\.(?:png|jpe?g|webp)$/i.test(file)) {
        await removePath(this.p("characters", characterId, file));
      }
    }
  }

  /* ---------------------- per-character long memory ------------------- */

  /** @param {string} characterId */
  async getCharacterRelationship(characterId) {
    return readJsonOptional(this.p("characters", characterId, "relationship.json"));
  }

  /** @param {string} characterId @param {any} relationship */
  async saveCharacterRelationship(characterId, relationship) {
    await writeJson(this.p("characters", characterId, "relationship.json"), relationship);
    return relationship;
  }

  /** @param {string} characterId */
  async getCharacterMemory(characterId) {
    return readJsonOptional(this.p("characters", characterId, "memory.json"));
  }

  /** @param {string} characterId @param {any} memory */
  async saveCharacterMemory(characterId, memory) {
    await writeJson(this.p("characters", characterId, "memory.json"), memory);
    return memory;
  }

  /* ------------------------------ sessions ----------------------------- */

  /**
   * @param {{ characterId: string; workId: string; boundary: any; cardRevision?: number; userPersona?: any; scene?: any; title?: string }} input
   */
  async createSession(input) {
    await this.init();
    const sessionId = newId("ss");
    const now = new Date().toISOString();
    const meta = {
      schemaVersion: 1,
      sessionId,
      characterId: input.characterId,
      workId: input.workId,
      cardRevision: input.cardRevision ? Number(input.cardRevision) : undefined,
      contextEpoch: 1,
      title: input.title ?? "",
      boundary: input.boundary,
      userPersona: input.userPersona ?? { mode: "visitor" },
      scene: input.scene ?? {},
      createdAt: now,
      updatedAt: now,
      turnCount: 0,
    };
    await writeJson(this.p("sessions", sessionId, "meta.json"), meta);
    await atomicWrite(this.p("sessions", sessionId, "turns.jsonl"), "");
    return meta;
  }

  framePath(sessionId, turnId) {
    return this.p("sessions", requireId(sessionId, "会话"), "frames", requireId(turnId, "消息") + ".json");
  }

  async readFrame(sessionId, turnId) {
    return readJson(this.framePath(sessionId, turnId));
  }

  async updateFrameState(sessionId, turnId, state, relationship, memory) {
    const frame = await this.readFrame(sessionId, turnId);
    if (frame) await writeJson(this.framePath(sessionId, turnId), { ...frame, state, relationship, memory });
  }

  // A frame contains private state. Keep it out of turns.jsonl, status tools
  // and the model's recent-turn window. A frame without a turn is unreachable.
  async appendWithFrame(sessionId, turns, frame) {
    const file = this.framePath(sessionId, turns.at(-1).turnId);
    await writeJson(file, frame);
    try {
      await this.appendTurns(sessionId, turns);
    } catch (error) {
      await removePath(file).catch(() => {});
      throw error;
    }
  }

  // Publish the complete branch with one same-volume rename. An interrupted
  // copy must never appear as a resumable conversation.
  async createBranch(parent, branch, turns, snapshot) {
    const sessionId = newId("ss");
    const stage = this.p("jobs", sessionId);
    const now = new Date().toISOString();
    const meta = {
      schemaVersion: 1, sessionId, workId: parent.workId, characterId: parent.characterId,
      cardRevision: snapshot.cardRevision, contextEpoch: parent.contextEpoch ?? 1,
      userPersona: parent.userPersona, scene: parent.scene, boundary: snapshot.boundary,
      title: branch.name, branch, corrections: snapshot.corrections,
      createdAt: now, updatedAt: now, turnCount: turns.length,
    };
    await ensureDir(stage);
    try {
      await writeJson(this.p("jobs", sessionId, "state.json"), snapshot.state);
      await writeJson(this.p("jobs", sessionId, "relationship.json"), snapshot.relationship);
      await writeJson(this.p("jobs", sessionId, "memory.json"), { ...snapshot.memory, sessionId });
      await atomicWrite(this.p("jobs", sessionId, "turns.jsonl"), turns.map(t => JSON.stringify(t) + "\n").join(""));
      await ensureDir(this.p("jobs", sessionId, "frames"));
      for (const t of turns) {
        if (t.role !== "assistant" || !t.turnId) continue;
        const src = this.framePath(parent.sessionId, t.turnId);
        try {
          await copyFile(src, this.p("jobs", sessionId, "frames", t.turnId + ".json"));
        } catch (e) {
          if (e.code !== "ENOENT" || t.hasFrame) throw e;
        }
      }
      await writeJson(this.p("jobs", sessionId, "meta.json"), meta);
      await rename(stage, this.p("sessions", sessionId));
      return meta;
    } catch (error) {
      await removePath(stage).catch(() => {});
      throw error;
    }
  }

  /** @param {string} sessionId */
  async getSession(sessionId) {
    const meta = await readJson(this.p("sessions", sessionId, "meta.json"));
    if (!meta) fail("session-not-found", `会话不存在：${sessionId}`);
    return meta;
  }

  /** @param {string} [characterId] */
  async listSessions(characterId) {
    await this.init();
    const ids = await listDirs(this.p("sessions"));
    const metas = [];
    for (const id of ids) {
      const meta = await readJsonOptional(this.p("sessions", id, "meta.json"));
      if (meta && (!characterId || meta.characterId === characterId)) metas.push(meta);
    }
    return metas.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  }

  /**
   * @param {string} sessionId
   * @param {any} turn
   */
  async appendTurn(sessionId, turn) {
    await this.appendTurns(sessionId, [turn]);
    return turn;
  }

  // Append an exchange in one write. Restore the previous end on a reported
  // I/O failure, including a failed metadata rename.
  async appendTurns(sessionId, turns) {
    const meta = await this.getSession(sessionId);
    const file = this.p("sessions", sessionId, "turns.jsonl");
    const { size } = await stat(file);
    const lines = turns.map(turn => JSON.stringify(turn) + "\n").join("");
    try {
      await appendFile(file, lines, "utf8");
      meta.turnCount = Number(meta.turnCount ?? 0) + turns.length;
      await this.saveSessionMeta(meta);
    } catch (error) {
      await truncate(file, size);
      throw error;
    }
  }

  /**
   * @param {string} sessionId
   * @param {number} [limit]
   */
  async readTurns(sessionId, limit) {
    const { items, badLines } = await readJsonl(this.p("sessions", sessionId, "turns.jsonl"));
    return { turns: limit ? items.slice(-limit) : items, badLines };
  }

  /** @param {any} meta */
  async saveSessionMeta(meta) {
    meta.updatedAt = new Date().toISOString();
    await writeJson(this.p("sessions", meta.sessionId, "meta.json"), meta);
    return meta;
  }

  /** @param {string} sessionId */
  async getMindState(sessionId) {
    return readJsonOptional(this.p("sessions", sessionId, "state.json"));
  }

  /** @param {string} sessionId @param {any} state */
  async saveMindState(sessionId, state) {
    await writeJson(this.p("sessions", sessionId, "state.json"), state);
    return state;
  }

  /** @param {string} sessionId */
  async getRelationship(sessionId) {
    return readJsonOptional(this.p("sessions", sessionId, "relationship.json"));
  }

  /** @param {string} sessionId @param {any} relationship */
  async saveRelationship(sessionId, relationship) {
    await writeJson(this.p("sessions", sessionId, "relationship.json"), relationship);
    return relationship;
  }

  /** @param {string} sessionId */
  async getMemory(sessionId) {
    return readJsonOptional(this.p("sessions", sessionId, "memory.json"));
  }

  /** @param {string} sessionId @param {any} memory */
  async saveMemory(sessionId, memory) {
    await writeJson(this.p("sessions", sessionId, "memory.json"), memory);
    return memory;
  }

  // A best-effort sidebar listing can skip unreadable metadata. A reset must
  // never claim success if it could have missed an existing session.
  async sessionsForReset(characterId) {
    const sessions = [];
    for (const entry of await readdir(this.p("sessions"), { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const meta = await readJson(this.p("sessions", entry.name, "meta.json"));
      if (!meta) continue;
      if (meta.sessionId !== entry.name || !meta.characterId) fail("storage-corrupt", "会话元数据不完整。");
      if (meta.characterId === characterId) sessions.push(meta);
    }
    return sessions;
  }

  // Keep other transcripts for the reader, but retire their entire model context.
  async resetSession(sessionId, mode = "dialogue") {
    const { characterId } = await this.getSession(sessionId);
    return this.withCharacterWrite(characterId, async () => {
      const current = await this.getSession(sessionId);
      const forget = mode === "forget";
      const globalForget = forget && !current.branch;
      const sessions = globalForget ? await this.sessionsForReset(characterId) : [current];
      if (!sessions.some(s => s.sessionId === current.sessionId)) fail("storage-corrupt", "无法读取会话列表。");
      for (const meta of sessions) {
        const id = meta.sessionId;
        meta.resetId = newId("reset");
        meta.corrections = [];
        if (meta.branch) meta.branch.detached = true;
        if (forget) {
          meta.contextEpoch = Number(meta.contextEpoch ?? 1) + 1;
          meta.userPersona = { mode: "visitor" };
          meta.scene = {};
          for (const file of ["state.json", "relationship.json", "memory.json"]) {
            await removePath(this.p("sessions", id, file));
          }
        } else {
          const memory = await this.getMemory(id);
          if (memory?.summary) await this.saveMemory(id, { ...memory, summary: "" });
        }
        if (id === current.sessionId) {
          await atomicWrite(this.p("sessions", id, "turns.jsonl"), "");
          meta.turnCount = 0;
        }
        await this.saveSessionMeta(meta);
        await removePath(this.p("sessions", id, "frames"));
      }
      if (globalForget) {
        await removePath(this.p("characters", characterId, "relationship.json"));
        await removePath(this.p("characters", characterId, "memory.json"));
      }
    });
  }

  /* -------------------------------- notes ------------------------------ */

  /** @param {any} note */
  async saveNote(note) {
    await this.init();
    await writeJson(this.p("notes", requireId(note.noteId, "摘录") + ".json"), note);
    return note;
  }

  async deleteExtract(workId, noteId) {
    const file = this.p("notes", requireId(noteId, "摘录") + ".json");
    const note = await readJson(file);
    if (!note || note.kind !== "exchange" || note.workId !== workId) fail("conflict", "摘录已变化，请刷新。");
    await removePath(file);
    return { removed: true };
  }

  async listNotes(workId) {
    await this.init();
    const { listFiles } = await import("./core/storage.mjs");
    const files = await listFiles(this.p("notes"));
    const notes = [];
    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      const note = await readJsonOptional(this.p("notes", file));
      if (note && (!workId || note.workId === workId)) notes.push(note);
    }
    return notes.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  /* -------------------------------- jobs ------------------------------- */

  /** @param {any} job */
  async saveJob(job) {
    await this.init();
    await writeJson(this.p("jobs", `${job.jobId}.json`), job);
    return job;
  }

  /** @param {string} jobId */
  async getJob(jobId) {
    return readJson(this.p("jobs", `${jobId}.json`));
  }
}

/** @param {Uint8Array} buffer */
function detectImageMime(buffer) {
  if (!(buffer instanceof Uint8Array) || buffer.length < 12) return null;
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return "image/png";
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 && buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50) return "image/webp";
  return null;
}

/** @param {Uint8Array} buffer @param {string} mime */
function imageDimensions(buffer, mime) {
  if (mime === "image/png") {
    if (buffer.length < 24) return null;
    const width = buffer.readUInt32BE?.(16) ?? new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength).getUint32(16, false);
    const height = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength).getUint32(20, false);
    return width > 0 && height > 0 ? { width, height } : null;
  }
  if (mime === "image/jpeg") {
    let offset = 2;
    const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) { offset += 1; continue; }
      const marker = buffer[offset + 1];
      if (marker === 0xd8 || marker === 0xd9) { offset += 2; continue; }
      const length = view.getUint16(offset + 2, false);
      if (length < 2) return null;
      if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf)) {
        const height = view.getUint16(offset + 5, false);
        const width = view.getUint16(offset + 7, false);
        return width > 0 && height > 0 ? { width, height } : null;
      }
      offset += 2 + length;
    }
    return null;
  }
  if (mime === "image/webp") {
    if (buffer.length < 25) return null;
    const tag = String.fromCharCode(buffer[12], buffer[13], buffer[14], buffer[15]);
    const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    if (tag === "VP8X") {
      if (buffer.length < 30) return null;
      const width = 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16));
      const height = 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16));
      return width > 0 && height > 0 ? { width, height } : null;
    }
    if (tag === "VP8L") {
      if (buffer.length < 25 || buffer[20] !== 0x2f) return null;
      const bits = buffer[21] | (buffer[22] << 8) | (buffer[23] << 16) | (buffer[24] << 24);
      const width = 1 + (bits & 0x3fff);
      const height = 1 + ((bits >>> 14) & 0x3fff);
      return width > 0 && height > 0 ? { width, height } : null;
    }
    if (tag === "VP8 ") {
      if (buffer.length < 30) return null;
      if (buffer[23] !== 0x9d || buffer[24] !== 0x01 || buffer[25] !== 0x2a) return null;
      const width = view.getUint16(26, true) & 0x3fff;
      const height = view.getUint16(28, true) & 0x3fff;
      return width > 0 && height > 0 ? { width, height } : null;
    }
    return null;
  }
  return null;
}
