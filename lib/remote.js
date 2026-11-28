/**
 * Host half of the character sidebar: UI reads/writes through the same
 * CharacterService as the tools, so the panel and the agent never disagree.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { Remote, TypertRemoteService } from "@deepseek-ai/dsh-typert-protocol";
import { SessionId } from "@deepseek-ai/dsh-session";
import { DESCRIPTORS } from "./remote-contract.js";
import { bindRemoteMethods, runRemoteInitializers } from "./typert-bind.js";
import { CharacterStore } from "./store.mjs";
import { CharacterService } from "./character-service.mjs";
import { ChatOperations } from "./remote-ops.mjs";
import { assertImportSize, assertSupportedFileName } from "./import/limits.mjs";
import { listCharacters, searchWebImages, searchWorks } from "./avatar-sources.mjs";

const fail = (message) => {
  throw new Error(message);
};

function requireText(options, key) {
  const value = options?.[key];
  if (typeof value !== "string" || !value.trim()) fail(`缺少 ${key}`);
  return value.trim();
}

class CharacterPanelRemote extends TypertRemoteService {
  static inject = ["agents", "workingDirectory", "typert", "llm"];

  constructor(ctx) {
    super(ctx, "characterPanel");
    this.chatOps = new ChatOperations();
    runRemoteInitializers(this);
    ctx.typert.register({
      package: "dsh-novel-character",
      face: "host",
      schemas: [],
      model: { services: [], events: [], objects: [] },
      invocations: DESCRIPTORS,
    });
  }

  agent(id) {
    const agent = this.ctx.agents.get(SessionId(id));
    if (!agent) fail("会话尚未加载或已关闭，请重新打开会话后重试。");
    return agent;
  }

  async dirFor(id) {
    const agent = this.agent(id);
    const dir = await this.ctx.workingDirectory.ensure(agent);
    if (!dir) fail("拿不到当前工作区。");
    await fs.mkdir(path.join(dir, ".dsh-novel-character"), { recursive: true }).catch(() => undefined);
    return dir;
  }

  async service(id) {
    const dir = await this.dirFor(id);
    const store = new CharacterStore(dir);
    await store.init();
    return new CharacterService({ store, ctx: this.ctx, agent: this.agent(id) });
  }

  async status(id) {
    const service = await this.service(id);
    const works = await service.store.listWorks();
    const cards = await service.store.listCards();
    const sessions = await service.store.listSessions();
    return {
      works: works.map((w) => ({
        workId: w.workId,
        title: w.title,
        wordCount: w.wordCount,
        chapterCount: w.chapterCount,
        importedAt: w.source?.importedAt,
      })),
      characters: await Promise.all(cards.map(async (c) => ({
        characterId: c.characterId,
        workId: c.workId,
        name: c.name,
        role: c.role,
        aliases: c.aliases ?? [],
        boundary: c.knowledge?.boundary ?? null,
        avatar: await service.store.getAvatarMeta(c.characterId),
      }))),
      sessions: sessions.slice(0, 20).map((s) => ({
        sessionId: s.sessionId,
        characterId: s.characterId,
        workId: s.workId,
        turnCount: s.turnCount,
        updatedAt: s.updatedAt,
      })),
      dataRoot: service.store.root,
    };
  }

  async importText(id, options = {}) {
    const service = await this.service(id);
    const result = await service.importText({
      title: options.title ? String(options.title) : "未命名作品",
      text: requireText(options, "text"),
      sourcePkg: options.sourcePkg ? String(options.sourcePkg) : "paste",
    });
    return {
      workId: result.work.workId,
      title: result.work.title,
      snapshotId: result.work.snapshotId,
      inputToken: result.work.inputToken,
      chapterCount: result.chapterCount,
      wordCount: result.wordCount,
      candidates: result.candidates,
    };
  }

  async importPath(id, options = {}) {
    const service = await this.service(id);
    const filePath = requireText(options, "path");
    const absolute = path.isAbsolute(filePath) ? filePath : path.resolve(await this.dirFor(id), filePath);
    assertSupportedFileName(absolute);
    const stat = await fs.stat(absolute).catch(() => null);
    if (!stat?.isFile()) fail(`不是可读的普通文件：${filePath}`);
    assertImportSize(stat.size);
    const buffer = await fs.readFile(absolute);
    const result = await service.importFile({
      title: options.title ? String(options.title) : "",
      buffer,
      fileName: path.basename(absolute),
      encoding: options.encoding ? String(options.encoding) : "auto",
    });
    return {
      workId: result.work.workId,
      title: result.work.title,
      snapshotId: result.work.snapshotId,
      inputToken: result.work.inputToken,
      chapterCount: result.chapterCount,
      wordCount: result.wordCount,
      candidates: result.candidates,
    };
  }

  async importFile(id, options = {}) {
    const service = await this.service(id);
    const data = requireText(options, "dataBase64").replace(/^data:[^;]+;base64,/, "");
    const padding = data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0;
    assertImportSize(Math.floor((data.length * 3) / 4) - padding);
    const buffer = Buffer.from(data, "base64");
    const result = await service.importFile({
      title: options.title ? String(options.title) : "",
      buffer,
      fileName: requireText(options, "fileName"),
      encoding: options.encoding ? String(options.encoding) : "auto",
    });
    return {
      workId: result.work.workId,
      title: result.work.title,
      snapshotId: result.work.snapshotId,
      inputToken: result.work.inputToken,
      chapterCount: result.chapterCount,
      wordCount: result.wordCount,
      candidates: result.candidates,
    };
  }

  async candidates(id, options = {}) {
    const service = await this.service(id);
    return { candidates: await service.listCandidates(requireText(options, "workId")) };
  }

  async createCard(id, options = {}) {
    const service = await this.service(id);
    let card = await service.createCard({
      workId: requireText(options, "workId"),
      name: requireText(options, "name"),
      overrides: options.overrides && typeof options.overrides === "object" ? options.overrides : {},
    });
    let built = null;
    if (options.deep) {
      built = await service.buildCard({ characterId: card.characterId });
      card = built.card;
    }
    return {
      characterId: card.characterId,
      name: card.name,
      role: card.role,
      attributes: card.attributes,
      voiceSamples: card.voiceSamples,
      core: card.core,
      deep: Boolean(options.deep),
      degraded: built?.degraded ?? null,
      reason: built?.reason ?? null,
    };
  }

  async start(id, options = {}) {
    const service = await this.service(id);
    const meta = await service.startSession({
      workId: requireText(options, "workId"),
      characterId: requireText(options, "characterId"),
      boundary: options.boundary && typeof options.boundary === "object" ? options.boundary : undefined,
      userPersona: options.userPersona && typeof options.userPersona === "object" ? options.userPersona : undefined,
      scene: options.scene && typeof options.scene === "object" ? options.scene : undefined,
    });
    return { session: meta };
  }

  async opening(id, options = {}) {
    const service = await this.service(id);
    return service.opening(requireText(options, "chatSessionId"));
  }

  async setBoundary(id, options = {}) {
    const service = await this.service(id);
    const meta = await service.updateSessionBoundary(requireText(options, "chatSessionId"), {
      chapterIndex: options.chapterIndex,
    });
    return { session: meta, boundary: meta.boundary };
  }

  async getAvatar(id, options = {}) {
    const service = await this.service(id);
    const characterId = requireText(options, "characterId");
    const avatar = await service.store.getAvatar(characterId);
    return {
      meta: avatar.meta,
      dataUrl: avatar.buffer && avatar.mime
        ? `data:${avatar.mime};base64,${Buffer.from(avatar.buffer).toString("base64")}`
        : null,
    };
  }

  async setAvatar(id, options = {}) {
    const service = await this.service(id);
    const characterId = requireText(options, "characterId");
    if (options.builtinStyle) {
      return { meta: await service.store.saveBuiltinAvatar(characterId, String(options.builtinStyle)) };
    }
    const data = requireText(options, "dataBase64").replace(/^data:[^;]+;base64,/, "");
    const buffer = Buffer.from(data, "base64");
    return { meta: await service.store.saveAvatar(characterId, { buffer, mime: options.mime ? String(options.mime) : undefined, source: options.source }) };
  }

  async removeAvatar(id, options = {}) {
    const service = await this.service(id);
    await service.store.removeAvatar(requireText(options, "characterId"));
    return { ok: true };
  }

  async searchAvatarImages(id, options = {}) {
    await this.service(id);
    return searchWebImages(String(options.query ?? ""), { engine: options.engine, limit: 12 });
  }

  async searchAvatarWorks(id, options = {}) {
    await this.service(id);
    return searchWorks(String(options.query ?? ""));
  }

  async avatarCharacters(id, options = {}) {
    await this.service(id);
    const source = String(options.source ?? "");
    const sourceId = String(options.sourceId ?? "");
    if (!source || !sourceId) fail("缺少作品来源。");
    const characters = await listCharacters(source, sourceId);
    return { ok: characters.length > 0, characters };
  }

  async fetchAvatarImage(id, options = {}) {
    await this.service(id);
    return fetchAvatarData(requireText(options, "url"));
  }

  async chat(id, options = {}) {
    const service = await this.service(id);
    return service.chat({
      sessionId: requireText(options, "chatSessionId"),
      message: requireText(options, "message"),
    });
  }

  async chatStart(id, options = {}) {
    const service = await this.service(id);
    const chatSessionId = requireText(options, "chatSessionId");
    const message = requireText(options, "message");
    return this.chatOps.start({
      sessionId: chatSessionId,
      pollAfterMs: options.pollAfterMs,
      run: (signal) => service.chat({ sessionId: chatSessionId, message, signal }),
    });
  }

  async chatPoll(id, options = {}) {
    return this.chatOps.poll(requireText(options, "operationId"), requireText(options, "chatSessionId"));
  }

  async chatCancel(id, options = {}) {
    return this.chatOps.cancel(requireText(options, "operationId"), requireText(options, "chatSessionId"));
  }

  async reset(id, options = {}) {
    const service = await this.service(id);
    const sessionId = requireText(options, "chatSessionId");
    await service.store.resetSession(sessionId, options.mode === "forget" ? "forget" : "dialogue");
    return { ok: true, sessionId };
  }

  async notes(id, options = {}) {
    const service = await this.service(id);
    return { notes: await service.store.listNotes(options.workId ? String(options.workId) : undefined) };
  }

  async saveNote(id, options = {}) {
    const service = await this.service(id);
    const note = {
      schemaVersion: 1,
      noteId: `note_${Date.now().toString(36)}`,
      workId: requireText(options, "workId"),
      characterId: options.characterId ? String(options.characterId) : "",
      sessionId: options.chatSessionId ? String(options.chatSessionId) : "",
      quote: requireText(options, "quote"),
      comment: options.comment ? String(options.comment) : "",
      tags: Array.isArray(options.tags) ? options.tags.map(String) : [],
      createdAt: new Date().toISOString(),
    };
    await service.store.saveNote(note);
    return { note };
  }
}

bindRemoteMethods(
  CharacterPanelRemote,
  {
    status: "CharacterResult",
    importText: "CharacterResult",
    importFile: "CharacterResult",
    importPath: "CharacterResult",
    candidates: "CharacterResult",
    createCard: "CharacterResult",
    start: "CharacterResult",
    opening: "CharacterResult",
    setBoundary: "CharacterResult",
    getAvatar: "CharacterResult",
    setAvatar: "CharacterResult",
    removeAvatar: "CharacterResult",
    searchAvatarImages: "CharacterResult",
    searchAvatarWorks: "CharacterResult",
    avatarCharacters: "CharacterResult",
    fetchAvatarImage: "CharacterResult",
    chat: "CharacterResult",
    chatStart: "CharacterResult",
    chatPoll: "CharacterResult",
    chatCancel: "CharacterResult",
    reset: "CharacterResult",
    notes: "CharacterResult",
    saveNote: "CharacterResult",
  },
  (method, name) => Remote(name),
);

export default CharacterPanelRemote;

/** @param {string} rawUrl */
async function fetchAvatarData(rawUrl) {
  let url;
  try {
    url = new URL(String(rawUrl));
  } catch {
    fail("图片地址无效。");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") fail("图片地址必须是 http(s)。");
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host === "::1"
    || /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host)
    || /^172\.(1[6-9]|2\d|3[01])\./.test(host)) {
    fail("不允许读取本机/内网图片地址。");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "dsh-novel-character/0.3", "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.6" },
    });
    if (!response.ok) fail(`图片下载失败（HTTP ${response.status}）。`);
    const mime = String(response.headers.get("content-type") ?? "").split(";")[0].trim();
    if (!/^image\/(?:png|jpe?g|webp)$/i.test(mime)) fail("图片格式不是 PNG/JPEG/WebP。");
    const length = Number(response.headers.get("content-length") ?? 0);
    if (length > 5 * 1024 * 1024) fail("图片超过 5 MB。");
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > 5 * 1024 * 1024) fail("图片超过 5 MB。");
    return { ok: true, mime, dataBase64: buffer.toString("base64") };
  } catch (error) {
    if (error?.name === "AbortError") fail("图片下载超时。");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
