/**
 * dsh-novel-character — Host half.
 *
 * Registers model-facing tools. All persistence lives under
 * `<workspace>/.dsh-novel-character/`; this plugin never writes another
 * novel plugin's directory.
 */
import path from "node:path";
import { access } from "node:fs/promises";
import { readImportFile } from "./lib/import/limits.mjs";
import { CharacterStore } from "./lib/store.mjs";
import { CharacterService } from "./lib/character-service.mjs";
import { TOOL_INJECT } from "./lib/inject.mjs";

export const name = "novel-character";
export const inject = TOOL_INJECT;

const output = {
  schema: { type: "object", additionalProperties: true },
  render: (_args, value) => [
    { type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) },
  ],
};

const dirParam = {
  type: "string",
  description: "工作区根目录（绝对路径）。插件只在这个目录下的 .dsh-novel-character/ 读写。",
};

/** Set once in apply(); used by tools that need ctx.llm / ctx.agentDefaultModel. */
let hostCtx = null;

function fail(code, message) {
  const error = new Error(message);
  error.code = code;
  throw error;
}

async function requireDir(args, exec) {
  const raw = args?.dir ?? exec?.cwd;
  if (typeof raw !== "string" || !raw.trim()) fail("bad-dir", "dir 不能为空（传工作区绝对路径）");
  const dir = path.resolve(raw);
  try {
    await access(dir);
  } catch {
    fail("dir-not-found", `dir 不存在：${dir}`);
  }
  return dir;
}

async function serviceFor(dir, exec) {
  const store = new CharacterStore(dir);
  await store.init();
  return new CharacterService({ store, ctx: hostCtx, agent: exec?.agent ?? null });
}

function guarded(fn) {
  return async (args, deps, exec) => {
    try {
      return await fn(args ?? {}, exec);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { error: error?.code ?? "character-failed", message };
    }
  };
}

const tools = [
  {
    name: "character_import",
    description:
      "导入一本小说/原创稿到 dsh-novel-character：支持直接给 text，或给 path（TXT/MD/EPUB/DOCX）；自动识别编码/解包、切章、抽候选角色。只写 .dsh-novel-character/，不改正文。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        title: { type: "string", description: "作品名；不给则用文件名或「未命名作品」" },
        text: { type: "string", description: "直接给正文（适合短篇/片段）" },
        path: { type: "string", description: "TXT/MD/EPUB/DOCX 文件路径（绝对或相对 dir）" },
        encoding: { type: "string", description: "auto / utf-8 / gb18030 / utf-16le" },
        sourcePkg: { type: "string", description: "upload / paste / kit / fanfic；默认 paste" },
      },
      required: ["dir"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const dir = await requireDir(args, exec);
      const service = await serviceFor(dir, exec);
      let text = args.text;
      let title = args.title;
      let sourcePkg = args.sourcePkg ?? (args.path ? "upload" : "paste");
      let buffer = null;
      let fileName = "";
      if (!text) {
        if (!args.path) fail("bad-args", "text 与 path 至少给一个");
        const file = path.isAbsolute(args.path) ? args.path : path.resolve(dir, args.path);
        buffer = await readImportFile(file);
        fileName = path.basename(file);
        if (!title) title = fileName.replace(/\.[^.]+$/i, "");
      }
      const result = buffer
        ? await service.importFile({
            title: title || "未命名作品",
            buffer,
            fileName,
            encoding: args.encoding ?? "auto",
          })
        : await service.importText({
            title: title || "未命名作品",
            text,
            encoding: args.encoding ?? "auto",
            sourcePkg,
          });
      return {
        workId: result.work.workId,
        title: result.work.title,
        snapshotId: result.work.snapshotId,
        inputToken: result.work.inputToken,
        chapterCount: result.chapterCount,
        wordCount: result.wordCount,
        encoding: result.encoding,
        candidateCount: result.candidateCount,
        candidates: result.candidates,
        dataRoot: service.store.root,
      };
    }),
  },
  {
    name: "character_list",
    description:
      "列出 dsh-novel-character 里的作品与角色卡；可选 workId 只看一本。只读本包目录。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string", description: "可选：只看这本作品" },
      },
      required: ["dir"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const dir = await requireDir(args, exec);
      const service = await serviceFor(dir, exec);
      const status = await service.status(args.workId ? String(args.workId) : undefined);
      return {
        works: status.works.map((w) => ({
          workId: w.workId,
          title: w.title,
          wordCount: w.wordCount,
          chapterCount: w.chapterCount,
          sourceKind: w.sourceKind,
          importedAt: w.source?.importedAt,
        })),
        characters: status.cards.map((c) => ({
          characterId: c.characterId,
          workId: c.workId,
          name: c.name,
          role: c.role,
          aliases: c.aliases ?? [],
          voiceSamples: c.voiceSamples?.length ?? 0,
        })),
        dataRoot: service.store.root,
      };
    }),
  },
  {
    name: "character_candidates",
    description:
      "列出某本作品里统计抽出的候选角色（名字/出现次数/首次出场/样句）。这是候选，不是最终卡；用户可勾选后建卡。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
      },
      required: ["dir", "workId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const dir = await requireDir(args, exec);
      const service = await serviceFor(dir, exec);
      return { candidates: await service.listCandidates(String(args.workId)) };
    }),
  },
  {
    name: "character_create_card",
    description:
      "为一个候选角色生成角色卡（草稿；deep=true 时再用 LLM 抽字段并校验原文引文）。不会写别的插件。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        name: { type: "string", description: "角色名（必须在候选里）" },
        deep: { type: "boolean", description: "true：建卡后再用 LLM 抽字段并校验原文引文（更慢，需要模型）" },
        overrides: { type: "object", description: "可选：identity/appearance/personality/voice/emotion/interaction/goals/secrets/core", additionalProperties: true },
      },
      required: ["dir", "workId", "name"],
      additionalProperties: false,
    },
    output,
    timeoutMs: 240000,
    execute: guarded(async (args, exec) => {
      const dir = await requireDir(args, exec);
      const service = await serviceFor(dir, exec);
      let card = await service.createCard({
        workId: String(args.workId),
        name: String(args.name),
        overrides: args.overrides ?? {},
      });
      let built = null;
      if (args.deep) {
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
        deep: Boolean(args.deep),
        degraded: built?.degraded ?? null,
        reason: built?.reason ?? null,
        ...(built?.warning ? { warning: built.warning } : {}),
      };
    }),
  },
  {
    name: "character_start",
    description:
      "为角色开一个对话会话：可设防剧透边界（chapterIndex/mode）、用户身份（visitor/in-world）、场景。返回 sessionId。不写正文。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        workId: { type: "string" },
        characterId: { type: "string" },
        boundary: {
          type: "object",
          description: "{ mode: 'reader'|'author', chapterIndex: number }",
          additionalProperties: true,
        },
        userPersona: {
          type: "object",
          description: "{ mode: 'visitor'|'in-world', name?, identity? }",
          additionalProperties: true,
        },
        scene: { type: "object", description: "{ time?, place?, doing?, premise? }", additionalProperties: true },
      },
      required: ["dir", "workId", "characterId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const dir = await requireDir(args, exec);
      const service = await serviceFor(dir, exec);
      const meta = await service.startSession({
        workId: String(args.workId),
        characterId: String(args.characterId),
        boundary: args.boundary,
        userPersona: args.userPersona,
        scene: args.scene,
      });
      return { sessionId: meta.sessionId, boundary: meta.boundary, userPersona: meta.userPersona, scene: meta.scene };
    }),
  },
  {
    name: "character_opening",
    description:
      "生成角色在场景里的第一句话（不是欢迎词），写进会话。用于「第一次打开」的 5 分钟动线。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        sessionId: { type: "string" },
      },
      required: ["dir", "sessionId"],
      additionalProperties: false,
    },
    output,
    timeoutMs: 180000,
    execute: guarded(async (args, exec) => {
      const dir = await requireDir(args, exec);
      const service = await serviceFor(dir, exec);
      return service.opening(String(args.sessionId));
    }),
  },
  {
    name: "character_chat",
    description:
      "和角色聊一句：先做心智评估（情绪/意图/关注），再检索原文与记忆，再以角色口吻回复；状态与记忆只写本包会话目录。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        sessionId: { type: "string" },
        message: { type: "string", description: "用户这句话（上限 6000 字）" },
      },
      required: ["dir", "sessionId", "message"],
      additionalProperties: false,
    },
    output,
    timeoutMs: 180000,
    execute: guarded(async (args, exec) => {
      const dir = await requireDir(args, exec);
      const service = await serviceFor(dir, exec);
      return service.chat({ sessionId: String(args.sessionId), message: String(args.message) });
    }),
  },
  {
    name: "character_status",
    description: "查看会话状态、最近意图、关系阶段与记忆摘要；用于面板/调试。只读本包。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        sessionId: { type: "string" },
      },
      required: ["dir", "sessionId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const dir = await requireDir(args, exec);
      const service = await serviceFor(dir, exec);
      const meta = await service.store.getSession(String(args.sessionId));
      const state = await service.store.getMindState(meta.sessionId);
      const relationship = await service.store.getRelationship(meta.sessionId);
      const memory = await service.store.getMemory(meta.sessionId);
      const { turns } = await service.store.readTurns(meta.sessionId, 20);
      await service.store.assertCurrent(meta);
      return {
        sessionId: meta.sessionId,
        characterId: meta.characterId,
        workId: meta.workId,
        boundary: meta.boundary,
        state,
        relationship,
        memory: memory
          ? { summary: memory.summary, episodes: memory.episodes?.slice(-5), offlineLife: memory.offlineLife?.slice(-3) }
          : null,
        recentTurns: turns.filter(t => (t.epoch ?? 1) === (meta.contextEpoch ?? 1)).slice(-6),
      };
    }),
  },
  {
    name: "character_reset",
    description:
      "重置会话。dialogue 清当前对话与摘要，保留关系。在原对话执行 forget 会重置同角色所有会话（含试演）的关系、心理记忆、用户身份与场景，其他会话历史保留，不再用于推理。在试演执行 forget 仅重置该试演。保留角色卡与独立摘录。",
    parameters: {
      type: "object",
      properties: {
        dir: dirParam,
        sessionId: { type: "string" },
        mode: { type: "string", enum: ["dialogue", "forget"], description: "默认 dialogue" },
      },
      required: ["dir", "sessionId"],
      additionalProperties: false,
    },
    output,
    execute: guarded(async (args, exec) => {
      const dir = await requireDir(args, exec);
      const service = await serviceFor(dir, exec);
      await service.resetSession(String(args.sessionId), args.mode === "forget" ? "forget" : "dialogue");
      return { ok: true, sessionId: args.sessionId, mode: args.mode ?? "dialogue" };
    }),
  },
];

export function apply(ctx) {
  hostCtx = ctx;
  for (const definition of tools) {
    if (typeof ctx.tools?.register !== "function") continue;
    ctx.effect(() => ctx.tools.register(definition));
  }
}
