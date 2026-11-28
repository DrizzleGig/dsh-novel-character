import path from "node:path";
import { createHash } from "node:crypto";
import { newId } from "./core/ids.mjs";
import { fail } from "./core/errors.mjs";
import {
  appendJsonl,
  atomicWrite,
  dataRoot,
  ensureDir,
  ensureLayout,
  listDirs,
  listFiles,
  readJson,
  readJsonOptional,
  readJsonl,
  removePath,
  resolveInside,
  writeJson,
} from "./core/storage.mjs";

/**
 * All persistent state for one workspace.
 * Every path goes through `resolveInside`; nothing outside `.dsh-novel-character/` is touched.
 */
const cardLocks = new Map();

async function withCardLock(key, task) {
  const previous = cardLocks.get(key) ?? Promise.resolve();
  const current = previous.then(() => task(), () => task());
  const settled = current.catch(() => undefined);
  cardLocks.set(key, settled);
  settled.finally(() => {
    if (cardLocks.get(key) === settled) cardLocks.delete(key);
  });
  return current;
}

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
    return readJsonOptional(this.p("characters", characterId, "head.json"));
  }

  /** @param {string} [workId] */
  async listCards(workId) {
    await this.init();
    const ids = await listDirs(this.p("characters"));
    const cards = [];
    for (const id of ids) {
      const head = await this.ensureCardMigrated(id);
      const card = head
        ? await readJsonOptional(this.p("characters", id, "revisions", `${head.headRevision}.json`))
        : await readJsonOptional(this.p("characters", id, "card.json"));
      if (card && (!workId || card.workId === workId)) cards.push(card);
    }
    return cards.sort((a, b) => String(a.name).localeCompare(String(b.name), "zh"));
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
    const meta = await this.getSession(sessionId);
    await appendJsonl(this.p("sessions", sessionId, "turns.jsonl"), turn);
    meta.turnCount = Number(meta.turnCount ?? 0) + 1;
    meta.updatedAt = new Date().toISOString();
    await writeJson(this.p("sessions", sessionId, "meta.json"), meta);
    return turn;
  }

  /**
   * @param {string} sessionId
   * @param {number} [limit]
   */
  async readTurns(sessionId, limit) {
    const { items, badLines } = await readJsonl(this.p("sessions", sessionId, "turns.jsonl"));
    return { turns: limit ? items.slice(-limit) : items, badLines };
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

  /**
   * mode "dialogue": clear turns + summary, keep card/state/relationship.
   * mode "forget": also reset relationship.
   * @param {string} sessionId
   * @param {"dialogue" | "forget"} [mode]
   */
  async resetSession(sessionId, mode = "dialogue") {
    await this.getSession(sessionId);
    await atomicWrite(this.p("sessions", sessionId, "turns.jsonl"), "");
    const meta = await this.getSession(sessionId);
    meta.turnCount = 0;
    meta.updatedAt = new Date().toISOString();
    await writeJson(this.p("sessions", sessionId, "meta.json"), meta);
    if (mode === "forget") {
      await removePath(this.p("sessions", sessionId, "relationship.json"));
      await removePath(this.p("sessions", sessionId, "memory.json"));
      await removePath(this.p("characters", meta.characterId, "relationship.json"));
      await removePath(this.p("characters", meta.characterId, "memory.json"));
    }
  }

  /* -------------------------------- notes ------------------------------ */

  /** @param {any} note */
  async saveNote(note) {
    await this.init();
    await writeJson(this.p("notes", `${note.noteId}.json`), note);
    return note;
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
