import { isSafeId, newId } from "./core/ids.mjs";
import { beginCommit } from "./remote-ops.mjs";
import { ConversationActions, frameFor } from "./conversation-actions.mjs";
import { fail } from "./core/errors.mjs";
import { countWords, decodeText, splitChapters } from "./import/text.mjs";
import { parseDocx, parseEpub } from "./import/epub.mjs";
import { assertImportSize, assertSupportedFileName } from "./import/limits.mjs";
import { extractCandidates, namedDialogues } from "./extract/candidates.mjs";
import { buildCardWithLlm } from "./extract/card-builder.mjs";
import {
  applyMindToState,
  FakeMindEngine,
  MindEngine,
  resolveModel,
} from "./mind/engine.mjs";
import { checkedChapter, effectiveChapterIndex, normalizeBoundary, projectCardForBoundary } from "./mind/boundary.mjs";
import {
  applyDeltas,
  createMindState,
  createRelationship,
  noteInitiative,
  updateRelationship,
} from "./mind/state.mjs";

// One in-process queue per chat session. Remote calls and Agent tools create
// separate CharacterService instances, so the queue must live at module scope.
const sessionLocks = new Map();

/** @param {string} key @param {() => Promise<any>} task */
export async function withSessionLock(key, task) {
  const previous = sessionLocks.get(key) ?? Promise.resolve();
  const current = previous.then(() => task(), () => task());
  const settled = current.catch(() => undefined);
  sessionLocks.set(key, settled);
  settled.finally(() => {
    if (sessionLocks.get(key) === settled) sessionLocks.delete(key);
  });
  return current;
}

/**
 * Application service shared by Host tools, the UI Remote and tests.
 * It owns no global state; all persistence goes through CharacterStore.
 */
export class CharacterService {
  /**
   * @param {{ store: any; ctx?: any; agent?: any; engine?: any }} input
   */
  constructor(input) {
    this.store = input.store;
    this.ctx = input.ctx;
    this.agent = input.agent;
    this.engine = input.engine ?? null;
    this.actions = new ConversationActions(this);
  }

  /**
   * Import raw text or a buffer.
   * @param {{ title?: string; text?: string | Uint8Array; encoding?: string; sourcePkg?: string; sourceId?: string }} input
   */
  async importText(input) {
    const bufferOrText = input.text;
    if (bufferOrText instanceof Uint8Array) assertImportSize(bufferOrText.byteLength);
    else if (typeof bufferOrText === "string") assertImportSize(Buffer.byteLength(bufferOrText, "utf8"));
    let decoded;
    if (Array.isArray(input.chapters) && input.chapters.length) {
      const joined = input.chapters.map((chapter) => chapter.text).join("\n\n");
      decoded = { text: joined, encoding: input.encoding ?? "utf-8" };
    } else {
      if (bufferOrText == null) fail("bad-args", "缺少 text。");
      decoded =
        typeof bufferOrText === "string"
          ? { text: bufferOrText, encoding: "utf-8" }
          : decodeText(bufferOrText, input.encoding ?? "auto");
    }
    const chapters = Array.isArray(input.chapters) && input.chapters.length ? input.chapters : splitChapters(decoded.text);
    assertImportSize(Buffer.byteLength(decoded.text, "utf8"));
    if (!chapters.length) fail("empty-text", "没有解析出任何章节。");
    const title = String(input.title ?? "").trim() || "未命名作品";
    const work = await this.store.createWork({
      title,
      sourcePkg: input.sourcePkg ?? "paste",
      sourceId: input.sourceId ?? "",
      encoding: decoded.encoding,
      text: decoded.text,
      chapters,
    });
    const candidates = extractCandidates(chapters, { limit: 40 });
    return {
      work,
      encoding: decoded.encoding,
      wordCount: countWords(decoded.text),
      chapterCount: chapters.length,
      candidates: candidates.slice(0, 12),
      candidateCount: candidates.length,
    };
  }

  /**
   * Import a file buffer by extension: .epub / .docx / else plain text.
   * @param {{ title?: string; buffer: Uint8Array | ArrayBuffer; fileName: string; encoding?: string }} input
   */
  async importFile(input) {
    const name = String(input.fileName ?? "");
    const ext = assertSupportedFileName(name);
    const buffer = input.buffer instanceof Uint8Array ? input.buffer : new Uint8Array(input.buffer);
    assertImportSize(buffer.byteLength);
    if (ext === "epub") {
      const parsed = parseEpub(buffer);
      return this.importText({
        title: input.title || parsed.title,
        chapters: parsed.chapters,
        encoding: "utf-8",
        sourcePkg: "upload",
      });
    }
    if (ext === "docx") {
      const parsed = parseDocx(buffer);
      return this.importText({
        title: input.title || parsed.title,
        text: parsed.text,
        encoding: "utf-8",
        sourcePkg: "upload",
      });
    }
    return this.importText({
      title: input.title || name.replace(/\.[^.]+$/, "") || "未命名作品",
      text: buffer,
      encoding: input.encoding ?? "auto",
      sourcePkg: "upload",
    });
  }

  /** @param {string} workId */
  async listCandidates(workId) {
    const chapters = await this.loadChapterTexts(workId);
    return extractCandidates(chapters, { limit: 60 });
  }

  /**
   * Create a draft card from the text. If `overrides` supplies fields, they win.
   * @param {{ workId: string; name: string; overrides?: any }} input
   */
  async createCard(input) {
    const work = await this.store.getWork(input.workId);
    const chapters = await this.loadChapterTexts(input.workId);
    const candidates = extractCandidates(chapters, { limit: 80 });
    const candidate = candidates.find((c) => c.name === input.name);
    if (!candidate) fail("character-not-found", `没有在作品里找到角色：${input.name}`);
    const samples = collectDialogueSamples(chapters, input.name, 10);
    const firstChapter = chapters.find((c) => c.index === candidate.firstChapterIndex) ?? chapters[0];
    const now = new Date().toISOString();
    const chapterId = firstChapter ? `c${String(firstChapter.index).padStart(4, "0")}` : "c0001";
    const evidence = samples.slice(0, 3).map((sample, index) => ({
      evidenceId: `ev_${index + 1}`,
      chapterId: sample.chapterId,
      chapterIndex: sample.chapterIndex,
      paragraphIndex: sample.paragraphIndex,
      quote: sample.text,
      note: "自动抽取的对话归属样本",
    }));
    const card = {
      schemaVersion: 1,
      characterId: newId("ch"),
      workId: work.workId,
      name: input.name,
      aliases: [],
      role: candidate.count >= 12 ? "protagonist" : candidate.count >= 4 ? "supporting" : "minor",
      core: {
        desires: input.overrides?.core?.desires ?? [],
        fears: input.overrides?.core?.fears ?? [],
        values: input.overrides?.core?.values ?? [],
        contradictions: input.overrides?.core?.contradictions ?? [],
        redLines: input.overrides?.core?.redLines ?? [],
        selfImage: input.overrides?.core?.selfImage ?? "",
        attachments: input.overrides?.core?.attachments ?? [],
        secrets: input.overrides?.secrets ?? [],
      },
      attributes: [
        {
          key: "identity",
          value: input.overrides?.identity ?? "（待补全：身份/位置/时代）",
          evidence: [],
          confidence: 0.1,
          locked: false,
        },
        {
          key: "appearance",
          value: input.overrides?.appearance ?? "（待补全：外貌与标志）",
          evidence: [],
          confidence: 0.1,
          locked: false,
        },
        {
          key: "personality",
          value: input.overrides?.personality ?? "（待补全：性格、底线、矛盾）",
          evidence: [],
          confidence: 0.1,
          locked: false,
        },
      ],
      behaviors: {
        voice: input.overrides?.voice ?? [],
        emotion: input.overrides?.emotion ?? [],
        interaction: input.overrides?.interaction ?? [],
        evidence,
        confidence: 0.25,
      },
      relationships: [],
      goals: input.overrides?.goals ?? [],
      secrets: input.overrides?.secrets ?? [],
      knowledge: {
        boundary: {
          mode: "reader",
          chapterId,
          chapterIndex: firstChapter?.index ?? 1,
        },
        knows: [],
        doesNotKnow: [],
        misbelieves: [],
      },
      voiceSamples: samples.map((s) => ({ text: s.text, chapterId: s.chapterId, context: s.context })),
      source: {
        sourcePkg: "novel",
        sourceId: work.workId,
        importedAt: now,
        contentHash: work.source?.contentHash ?? "",
        characterKey: input.name,
        evidenceChapterIndex: firstChapter?.index ?? 1,
      },
      version: 1,
      lockedFields: [],
      createdAt: now,
      updatedAt: now,
    };
    return this.store.saveCard(card);
  }

  /**
   * Deepen a draft card with LLM extraction + quote validation.
   * @param {{ characterId: string; signal?: AbortSignal; llm?: any; selection?: any }} input
   */
  async buildCard(input) {
    const card = await this.store.getCard(input.characterId);
    const work = await this.store.getWork(card.workId);
    const chapters = await this.loadChapterTexts(card.workId);
    const llm = input.llm ?? this.ctx?.llm;
    if (!llm) return { card, degraded: true, reason: "model-not-configured", usage: null };
    let selection;
    try {
      selection = input.selection ?? resolveModel(this.agent, this.ctx);
    } catch (error) {
      if (error.code !== "model-not-configured") throw error;
      return { card, degraded: true, reason: error.message, usage: null };
    }
    const result = await buildCardWithLlm({
      llm,
      selection,
      workTitle: work.title,
      name: card.name,
      chapters,
      draft: card,
      signal: input.signal,
    });
    if (!result.degraded) {
      const maxChapter = chapters.reduce((max, chapter) => Math.max(max, Number(chapter.index) || 0), 0);
      result.card.source = {
        ...(result.card.source ?? {}),
        evidenceChapterIndex: maxChapter || 1,
      };
      result.card = await this.store.saveCard(result.card);
    }
    return result;
  }

  /** @param {{ workId: string; characterId: string; boundary?: any; userPersona?: any; scene?: any }} input */
  async startSession(input) {
    return this.store.withCharacterWrite(input.characterId, () => this._startSession(input));
  }

  async _startSession(input) {
    const card = await this.store.getCard(input.characterId);
    if (card.workId !== input.workId) fail("bad-args", "角色不属于这本作品。");
    const work = await this.store.getWork(input.workId);
    const maxChapter = Math.max(1, Number(work.chapterCount) || 1);
    const fallbackBoundary = maxChapter;
    const boundary = normalizeBoundary(
      input.boundary ?? { mode: "reader", readerThrough: fallbackBoundary, characterAt: fallbackBoundary },
      fallbackBoundary,
    );
    boundary.readerThrough = Math.min(boundary.readerThrough, maxChapter);
    boundary.characterAt = Math.min(boundary.characterAt, maxChapter);
    boundary.learnedAt = Math.min(boundary.learnedAt, maxChapter);
    boundary.chapterIndex = boundary.readerThrough;
    const meta = await this.store.createSession({
      characterId: input.characterId,
      workId: input.workId,
      cardRevision: card.revision ?? 1,
      boundary,
      userPersona: input.userPersona ?? { mode: "visitor" },
      scene: input.scene ?? {},
    });
    await this.store.saveMindState(meta.sessionId, createMindState(input.characterId));
    const effective = effectiveChapterIndex(boundary, maxChapter);
    const fullBook = effective >= maxChapter;
    const characterRelationship = await this.store.getCharacterRelationship(input.characterId);
    const characterMemory = await this.store.getCharacterMemory(input.characterId);
    await this.store.saveRelationship(
      meta.sessionId,
      fullBook && characterRelationship ? structuredClone(characterRelationship) : createRelationship(),
    );
    const seededMemory = characterMemory
      ? {
          ...structuredClone(characterMemory),
          sessionId: meta.sessionId,
          summary: fullBook ? String(characterMemory.summary ?? "") : "",
          episodes: (Array.isArray(characterMemory.episodes) ? characterMemory.episodes : [])
            .filter((episode) => fullBook || (Number.isInteger(episode.chapterIndex) && episode.chapterIndex <= effective))
            .map((episode) => ({ ...episode, epoch: 1 })),
          offlineLife: (Array.isArray(characterMemory.offlineLife) ? characterMemory.offlineLife : [])
            .filter((item) => fullBook || (Number.isInteger(item.chapterIndex) && item.chapterIndex <= effective))
            .map((item) => ({ ...item, epoch: 1 })),
          updatedAt: new Date().toISOString(),
        }
      : {
          schemaVersion: 1,
          sessionId: meta.sessionId,
          summary: "",
          episodes: [],
          offlineLife: [],
          updatedAt: new Date().toISOString(),
        };
    await this.store.saveMemory(meta.sessionId, seededMemory);
    return meta;
  }

  resetSession(sessionId, mode = "dialogue") {
    return this.store.resetSession(sessionId, mode);
  }

  // Reopen without generating a greeting or replaying old epochs into the UI.
  async readConversation({ chatSessionId, characterId, workId, focusTurnId }) {
    if (![chatSessionId, characterId, workId].every(isSafeId)) fail("bad-args", "对话标识无效。");
    return this.runSession(chatSessionId, meta => this.store.withCharacterWrite(meta.characterId, async () => {
      const current = await this.store.assertCurrent(meta);
      if (current.workId !== workId || current.characterId !== characterId) {
        fail("conflict", "对话与所选作品或角色不匹配，请刷新。");
      }
      const { turns, badLines } = await this.store.readTurns(chatSessionId, focusTurnId ? undefined : 60);
      const epoch = Number(current.contextEpoch ?? 1);
      const visible = turns.filter(t => Number(t.epoch ?? 1) === epoch && ["user", "assistant"].includes(t.role));
      const pos = focusTurnId ? visible.findIndex(t => t.turnId === focusTurnId && t.role === "assistant") : -1;
      if (focusTurnId && pos < 0) fail("conflict", "原消息已清空或章节范围已变，无法定位。已保存的摘录和试演仍保留。");
      const recent = visible.slice(-60);
      const earlier = pos >= 0 && pos < visible.length - 60;
      const selected = earlier ? [...visible.slice(Math.max(0, pos - 1), pos + 1), ...recent] : recent;
      const messages = selected.map(({ role, text }) => ({ role, text }));
      return {
        sessionId: current.sessionId, boundary: current.boundary, messages,
        turnIds: selected.map(t => t.turnId ?? null), branch: current.branch ?? null,
        corrections: (current.corrections ?? []).map(({ turnId, text }) => ({ turnId, text })),
        localOnly: !!current.localOnly,
        saved: (await this.store.listNotes(workId)).filter(n => n.kind === "exchange" && n.sessionId === chatSessionId).map(n => n.turnId),
        gapAfter: earlier ? selected.length - recent.length : 0,
        omitted: current.turnCount > messages.length || badLines > 0,
      };
    }));
  }

  // Capture the reset token before joining the queue, including for turns
  // waiting behind a slow reply. Boundary updates still apply in queue order.
  runSession(sessionId, task) {
    const key = this.store.p("sessions", sessionId);
    const initial = this.store.getSession(sessionId).then(meta => ({meta}), error => ({error}));
    return withSessionLock(process.platform === "win32" ? key.toLowerCase() : key, async () => {
      const {meta: before, error} = await initial;
      if (error) throw error;
      const meta = await this.store.getSession(sessionId);
      if (meta.resetId !== before.resetId) fail("conflict", "会话已重置，已丢弃旧请求。");
      return task(meta);
    });
  }

  async updateSessionBoundary(sessionId, input = {}) {
    return this.runSession(sessionId, meta => this.store.withCharacterWrite(meta.characterId, async () => {
      return this._updateSessionBoundary(await this.store.assertCurrent(meta), input);
    }));
  }

  async _updateSessionBoundary(meta, input = {}) {
    const {sessionId} = meta;
    const work = await this.store.getWork(meta.workId);
    const maxChapter = Math.max(1, Number(work.chapterCount) || 1);
    const requested = input.chapterIndex !== undefined ? input.chapterIndex : input.readerThrough;
    const chapter = Math.min(maxChapter, checkedChapter(requested));
    const previousCharacterAt = Number(meta.boundary?.characterAt ?? maxChapter);
    if (chapter < previousCharacterAt) {
      meta.contextEpoch = Number(meta.contextEpoch ?? 1) + 1;
      meta.corrections = [];
      if (meta.branch) meta.branch.detached = true;
      // A lower memory ceiling starts a clean model context: old summaries and
      // session state may contain information from later chapters. Character-
      // level relationship/memory files are left intact.
      const sessionMemory = await this.store.getMemory(sessionId);
      if (sessionMemory) {
        await this.store.saveMemory(sessionId, { ...sessionMemory, summary: "", episodes: [], offlineLife: [] });
      }
      await this.store.saveMindState(sessionId, createMindState(meta.characterId));
      await this.store.saveRelationship(sessionId, createRelationship());
    }
    const previousReader = Number(meta.boundary?.readerThrough);
    const readerThrough = Number.isInteger(previousReader) && previousReader > 0
      ? Math.min(previousReader, maxChapter)
      : maxChapter;
    meta.boundary = normalizeBoundary(
      { ...(meta.boundary ?? {}), readerThrough, characterAt: chapter, learnedAt: chapter },
      maxChapter,
    );
    meta.boundary.chapterIndex = chapter;
    await this.store.saveSessionMeta(meta);
    return meta;
  }

  /**
   * One chat turn: appraise → retrieve → speak → persist.
   * @param {{ sessionId: string; message: string; signal?: AbortSignal; engine?: any }} input
   */
  async chat(input) {
    return this.runSession(input.sessionId, meta => this._chat(input, meta));
  }

  async _chat(input, meta) {
    if (input.signal?.aborted) fail("aborted", "这次回复已取消。");
    const message = String(input.message ?? "").trim();
    if (!message) fail("bad-args", "消息不能为空。");
    if (message.length > 6000) fail("bad-args", "单条消息太长（上限 6000 字）。");
    const card = await this.cardForSession(meta);
    const visibleCard = projectCardForBoundary(card, meta.boundary, card.source?.workChapterCount);
    const state = (await this.store.getMindState(meta.sessionId)) ?? createMindState(meta.characterId);
    const relationship = (await this.store.getRelationship(meta.sessionId)) ?? createRelationship();
    const epoch = Number(meta.contextEpoch ?? 1);
    const memory = memoryForEpoch(await this.store.getMemory(meta.sessionId), epoch);
    const { turns: allTurns } = await this.store.readTurns(meta.sessionId, 14);
    const turns = allTurns.filter((turn) => Number(turn.epoch ?? 1) === epoch);

    const engine = input.engine ?? this.engine ?? this.buildEngine(meta.sessionId);
    const turnNumber = Number(meta.turnCount ?? 0) + 1;
    await this.store.assertCurrent(meta);
    const mind = await engine.appraise({
      corrections: meta.corrections,
      userPersona: meta.userPersona,
      card: visibleCard,
      state,
      relationship,
      scene: meta.scene,
      boundary: meta.boundary,
      recentTurns: turns,
      userMessage: message,
      memory,
      turnNumber,
      signal: input.signal,
    });
    let nextState = applyMindToState(state, mind);
    nextState = noteInitiative(nextState, turnNumber, mind.intention.move);
    const excerpts = await this.retrieveExcerpts(meta, visibleCard, message);
    await this.store.assertCurrent(meta);
    if (input.signal?.aborted) fail("aborted", "这次回复已取消。");
    const reply = await engine.reply({
      corrections: meta.corrections,
      userPersona: meta.userPersona,
      card: visibleCard,
      state: nextState,
      relationship,
      scene: meta.scene,
      boundary: meta.boundary,
      recentTurns: turns,
      userMessage: message,
      excerpts,
      memory,
      intention: mind.intention,
      signal: input.signal,
    });

    if (input.signal?.aborted) fail("aborted", "这次回复已取消。");
    if (!reply?.text?.trim()) fail("model-failed", "模型没有返回有效回复，请重试。");
    const now = new Date().toISOString();
    const userTurn = { turnId: newId("t"), role: "user", text: message, at: now, boundary: meta.boundary, epoch };
    const assistantTurn = {
      hasFrame: true,
      turnId: newId("t"),
      role: "assistant",
      text: reply.text,
      at: new Date().toISOString(),
      model: { provider: engine.selection?.provider ?? "fake", model: engine.selection?.model ?? "fake" },
      usage: reply.usage ?? undefined,
      intention: mind.intention,
      boundary: meta.boundary,
      epoch,
      ...(mind.degraded ? { flags: ["mind-degraded"] } : {}),
    };
    const delta = {
      familiarity: 0.5,
      trust: mind.appraisal?.intimacySignal ? 0.5 : 0,
    };
    const nextRelationship = updateRelationship(relationship, delta);
    let persistenceWarning;
    await this.store.withCharacterWrite(meta.characterId, async () => {
      await this.store.assertCurrent(meta);
      if (input.signal?.aborted) fail("aborted", "这次回复已取消。");
      beginCommit(input.signal);
      await this.store.appendWithFrame(meta.sessionId, [userTurn, assistantTurn], frameFor(meta, assistantTurn, {
        excerpts, memory, card: visibleCard, state: nextState, relationship: nextRelationship,
      }));
      try {
        await this.store.saveMindState(meta.sessionId, nextState);
        await this.store.saveRelationship(meta.sessionId, nextRelationship);
        await this.mergeShared(meta, card, delta);
      } catch (error) {
        // The reply is already visible in the transcript. Do not ask the user
        // to resend it when a secondary state write fails.
        persistenceWarning = "对话已保存，但角色状态或关系未完全保存。" + String(error?.code ?? "");
      }
    });

    let reflection = null;
    const beforeTurns = Number(meta.turnCount ?? 0);
    const afterTurns = beforeTurns + 2;
    if (!persistenceWarning && !input.signal?.aborted && Math.floor(afterTurns / 6) > Math.floor(beforeTurns / 6)) {
      const controller = new AbortController();
      const onAbort = () => controller.abort(new Error("已停止反思，回复已保存。"));
      input.signal?.addEventListener("abort", onAbort);
      const timer = setTimeout(() => controller.abort(new Error("reflection-timeout")), 120000);
      timer.unref?.();
      try {
        reflection = await Promise.race([
          this._reflect(meta.sessionId, engine, controller.signal, meta, assistantTurn.turnId),
          new Promise((_, reject) => controller.signal.addEventListener("abort", () => reject(controller.signal.reason), { once: true })),
        ]);
      } catch (error) {
        reflection = { error: error instanceof Error ? error.message : String(error) };
      } finally {
        clearTimeout(timer);
        input.signal?.removeEventListener("abort", onAbort);
      }
    }

    await this.store.assertCurrent(meta);
    return {
      sessionId: meta.sessionId,
      reply: reply.text,
      turnId: assistantTurn.turnId,
      userTurnId: userTurn.turnId,
      ...(persistenceWarning ? { persistenceWarning } : {}),
      intention: mind.intention,
      mind: {
        degraded: Boolean(mind.degraded),
        reason: mind.degradedReason ?? null,
        focus: nextState.focus ?? "",
        unfinished: nextState.unfinished ?? [],
        judgment: nextState.judgment ?? "",
      },
      state: publicState(nextState),
      relationship: {
        stage: nextRelationship.stage,
        address: nextRelationship.address,
        familiarity: nextRelationship.familiarity,
      },
      usage: reply.usage ?? null,
      reflection,
    };
  }

  /**
   * First scene + first line. Not a welcome message: the character is already
   * doing something when the user walks in.
   * @param {string} sessionId
   * @param {any} [engine]
   */
  async opening(sessionId, engine) {
    return this.runSession(sessionId, meta => this._opening(sessionId, engine, meta));
  }

  async _opening(sessionId, engine, meta) {
    const card = await this.cardForSession(meta);
    const visibleCard = projectCardForBoundary(card, meta.boundary, card.source?.workChapterCount);
    const state = (await this.store.getMindState(sessionId)) ?? createMindState(meta.characterId);
    const relationship = (await this.store.getRelationship(sessionId)) ?? createRelationship();
    const memory = memoryForEpoch(await this.store.getMemory(sessionId), Number(meta.contextEpoch ?? 1));
    const scene =
      meta.scene && Object.keys(meta.scene).length
        ? meta.scene
        : { time: "傍晚", place: "故事开始的地方", doing: "手头正有一件没做完的事" };
    const active = engine ?? this.engine ?? this.buildEngine(sessionId);
    const excerpts = await this.retrieveExcerpts(meta, visibleCard, visibleCard.name);
    const reunion = Boolean(memory?.episodes?.length);
    await this.store.assertCurrent(meta);
    const reply = await active.reply({
      corrections: meta.corrections,
      userPersona: meta.userPersona,
      card: visibleCard,
      state,
      relationship,
      scene,
      boundary: meta.boundary,
      recentTurns: [],
      userMessage: reunion
        ? "（场景开始：有人走近。你记得这个人，也记得上次的事；如果合适，自然带出一点，不要像复读。）"
        : "（场景开始：有人走近，站在你面前。你抬起头。）",
      excerpts,
      memory,
      intention: { move: "answer", reason: "先看看来人是谁", urgency: 0.4 },
    });
    if (!reply?.text?.trim()) fail("model-failed", "模型没有返回有效开场，请重试。");
    const turn = {
      hasFrame: true,
      boundary: meta.boundary,
      turnId: newId("t"),
      role: "assistant",
      text: reply.text,
      at: new Date().toISOString(),
      scene,
      opening: true,
      epoch: Number(meta.contextEpoch ?? 1),
    };
    await this.store.withCharacterWrite(meta.characterId, async () => {
      await this.store.assertCurrent(meta);
      await this.store.appendWithFrame(sessionId, [turn], frameFor(meta, turn, {
        excerpts, memory, card: visibleCard, state, relationship,
      }));
    });
    return { scene, text: reply.text, turn };
  }

  /**
   * Consolidate recent turns into memory + relationship.
   * @param {string} sessionId
   * @param {any} [engine]
   */
  async reflect(sessionId, engine) {
    return this.runSession(sessionId, meta => this._reflect(sessionId, engine, undefined, meta));
  }

  async _reflect(sessionId, engine, signal, meta, snapshotTurnId) {
    if (signal?.aborted) fail("aborted", "这次反思已取消。");
    const card = await this.cardForSession(meta);
    const visibleCard = projectCardForBoundary(card, meta.boundary, card.source?.workChapterCount);
    const state = (await this.store.getMindState(sessionId)) ?? createMindState(meta.characterId);
    const relationship = (await this.store.getRelationship(sessionId)) ?? createRelationship();
    const epoch = Number(meta.contextEpoch ?? 1);
    const { turns: allTurns } = await this.store.readTurns(sessionId, 30);
    const turns = allTurns.filter((turn) => Number(turn.epoch ?? 1) === epoch);
    const active = engine ?? this.engine ?? this.buildEngine(sessionId);
    let result;
    let degraded = false;
    await this.store.assertCurrent(meta);
    if (signal?.aborted) fail("aborted", "这次反思已取消。");
    try {
      result = await active.reflect({ card: visibleCard, state, relationship, turns, userPersona: meta.userPersona,
        corrections: meta.corrections, boundary: meta.boundary, signal });
    } catch (error) {
      result = { value: null, error };
      degraded = true;
    }
    let value = result?.value;
    if (!value || typeof value !== "object") {
      value = fallbackReflection(turns);
      degraded = true;
    }
    let nextState = state;
    if (value.stateDeltas && typeof value.stateDeltas === "object") {
      nextState = applyDeltas(state, value.stateDeltas, value.offlineLife ?? "");
    }
    if (value.focus) nextState.focus = String(value.focus).slice(0, 200);
    if (Array.isArray(value.unfinished)) nextState.unfinished = value.unfinished.map(String).slice(0, 6);
    if (value.judgment) nextState.judgment = String(value.judgment).slice(0, 200);
    const memory = (await this.store.getMemory(sessionId)) ?? {
      schemaVersion: 1,
      sessionId,
      summary: "",
      episodes: [],
      offlineLife: [],
      updatedAt: new Date().toISOString(),
    };
    const episodes = [], offlineLife = [];
    for (const episode of Array.isArray(value.episodes) ? value.episodes : []) {
      if (!episode?.text) continue;
      episodes.push({
        text: String(episode.text).slice(0, 300),
        importance: Math.max(1, Math.min(10, Number(episode.importance) || 5)),
        emotionalTone: String(episode.emotionalTone ?? "").slice(0, 60),
        at: new Date().toISOString(),
        epoch,
        chapterIndex: effectiveChapterIndex(meta.boundary, card.source?.workChapterCount),
      });
    }
    memory.episodes = [...(memory.episodes ?? []), ...episodes].slice(-60);
    if (value.offlineLife) {
      offlineLife.push({
        text: String(value.offlineLife).slice(0, 300),
        at: new Date().toISOString(),
        epoch,
        chapterIndex: effectiveChapterIndex(meta.boundary, card.source?.workChapterCount),
      });
      memory.offlineLife = [...(memory.offlineLife ?? []), ...offlineLife].slice(-10);
    }
    memory.updatedAt = new Date().toISOString();
    if (signal?.aborted) fail("aborted", "这次反思已取消。");
    const nextRelationship = updateRelationship(relationship, value.relationship ?? {});
    await this.store.withCharacterWrite(meta.characterId, async () => {
      await this.store.assertCurrent(meta);
      if (signal?.aborted) fail("aborted", "这次反思已取消。");
      await this.store.saveMindState(sessionId, nextState);
      await this.store.saveRelationship(sessionId, nextRelationship);
      await this.store.saveMemory(sessionId, memory);
      if (snapshotTurnId) {
        await this.store.updateFrameState(sessionId, snapshotTurnId, nextState, nextRelationship, memory);
      }
      await this.mergeShared(meta, card, value.relationship ?? {}, { episodes, offlineLife });
    });
    return { value, usage: result?.usage ?? null, degraded, error: result?.error ? String(result.error.message ?? result.error) : null };
  }

  // Merge only fresh deltas under the character queue. A partial view cannot
  // replace an unscoped relationship or re-publish a filtered memory snapshot.
  async mergeShared(meta, card, delta, additions) {
    if (meta.branch || meta.localOnly) return;
    const max = card.source?.workChapterCount;
    if (!max || effectiveChapterIndex(meta.boundary, max) < max) return;
    const id = meta.characterId;
    const latest = await this.store.getCharacterRelationship(id) ?? createRelationship();
    await this.store.saveCharacterRelationship(id, updateRelationship(latest, delta));
    if (!additions) return;
    const previous = await this.store.getCharacterMemory(id);
    await this.store.saveCharacterMemory(id, {
      schemaVersion: 1, summary: "", ...previous, sessionId: meta.sessionId,
      episodes: [...(previous?.episodes ?? []), ...additions.episodes].slice(-60),
      offlineLife: [...(previous?.offlineLife ?? []), ...additions.offlineLife].slice(-10),
      updatedAt: new Date().toISOString(),
    });
  }

  /**
   * Load the card revision pinned by the session; old sessions without a pin
   * use the current head.
   * @param {any} meta
   */
  async cardForSession(meta) {
    const revision = Number(meta.cardRevision ?? 0);
    const card = Number.isInteger(revision) && revision > 0
      ? await this.store.getCardRevision(meta.characterId, revision)
      : await this.store.getCard(meta.characterId);
    if (card && !card.source?.evidenceChapterIndex) {
      // Legacy cards do not record which chapters produced their fields. Fall
      // back to the work's full chapter count: a reader boundary earlier than
      // that is treated as unverified and projected conservatively.
      const work = await this.store.getWork(card.workId).catch(() => null);
      if (work?.chapterCount) {
        card.source = { ...(card.source ?? {}), evidenceChapterIndex: Number(work.chapterCount) };
      }
    }
    if (card) {
      const work = await this.store.getWork(card.workId).catch(() => null);
      if (work?.chapterCount) {
        card.source = { ...(card.source ?? {}), workChapterCount: Number(work.chapterCount) };
      }
    }
    return card;
  }

  /** @param {string} sessionId */
  buildEngine(sessionId) {
    if (!this.ctx?.llm) return new FakeMindEngine();
    const selection = resolveModel(this.agent, this.ctx);
    return new MindEngine({ llm: this.ctx.llm, selection, sessionId });
  }

  /**
   * Simple, deterministic retrieval: boundary filter + character name + keyword overlap.
   * @param {any} meta
   * @param {any} card
   * @param {string} query
   */
  async retrieveExcerpts(meta, card, query) {
    const withinBoundary = await this.loadChapterTexts(meta.workId, effectiveChapterIndex(meta.boundary));
    const tokens = tokenize(query).slice(0, 12);
    const scored = [];
    for (const chapter of withinBoundary) {
      const text = chapter.text;
      let score = 0;
      if (text.includes(card.name)) score += 8;
      for (const alias of card.aliases ?? []) if (alias && text.includes(alias)) score += 4;
      for (const token of tokens) if (text.includes(token)) score += 2;
      if (score <= 0) continue;
      scored.push({ chapter, score });
    }
    scored.sort((a, b) => b.score - a.score || b.chapter.index - a.chapter.index);
    const picked = scored.slice(0, 4);
    if (!picked.length && withinBoundary.length) picked.push({ chapter: withinBoundary[withinBoundary.length - 1], score: 0 });
    return picked.map(({ chapter }) => {
      const pos = chapter.text.indexOf(card.name);
      const start = Math.max(0, pos >= 0 ? pos - 600 : 0);
      const text = chapter.text.slice(start, start + 1800);
      return {
        chapterId: `c${String(chapter.index).padStart(4, "0")}`,
        chapterIndex: chapter.index,
        chapterTitle: chapter.title,
        start,
        text,
      };
    });
  }

  /** @param {string} workId */
  async loadChapterTexts(workId, maxIndex = Infinity) {
    const index = await this.store.listChapters(workId);
    const chapters = [];
    for (const item of index) {
      if (item.index > maxIndex) continue;
      const chapter = await this.store.getChapter(workId, item.chapterId);
      if (!(chapter.index <= maxIndex)) continue;
      chapters.push({
        index: chapter.index,
        title: chapter.title,
        text: chapter.text,
        wordCount: chapter.wordCount,
      });
    }
    return chapters;
  }

  /** @param {string} workId */
  async status(workId) {
    const works = workId ? [await this.store.getWork(workId)] : await this.store.listWorks();
    const cards = await this.store.listCards(workId);
    return { works, cards };
  }
}

/**
 * @param {{ index: number; title: string; text: string }[]} chapters
 * @param {string} name
 * @param {number} limit
 */
function collectDialogueSamples(chapters, name, limit) {
  const samples = [];
  const seen = new Set();
  for (const chapter of chapters) {
    if (!chapter.text.includes(name)) continue;
    let paragraphIndex = -1;
    for (const line of chapter.text.matchAll(/[^\r\n]+/g)) {
      paragraphIndex++;
      for (const dialogue of namedDialogues(line[0])) {
        const quote = dialogue.text.trim();
        if (dialogue.speaker !== name || !quote || quote.length > 200 || seen.has(quote)) continue;
        seen.add(quote);
        const start = Math.max(0, line.index + dialogue.start - 40);
        const context = chapter.text.slice(start, line.index + dialogue.end + 20).replace(/\s+/g, " ");
        samples.push({ text: quote, chapterId: `c${String(chapter.index).padStart(4, "0")}`, chapterIndex: chapter.index, paragraphIndex, context });
        if (samples.length >= limit) return samples;
      }
    }
  }
  return samples;
}

/**
 * Minimal, honest reflection when the LLM reflection call fails.
 * It records what was said without inventing insights.
 * @param {any[]} turns
 */
function fallbackReflection(turns) {
  const user = [...turns].reverse().find((t) => t.role === "user");
  const assistant = [...turns].reverse().find((t) => t.role === "assistant");
  return {
    stateDeltas: {},
    focus: "",
    unfinished: [],
    judgment: "",
    episodes: user
      ? [
          {
            text: `对方说：${String(user.text).slice(0, 120)}；你回应：${String(assistant?.text ?? "").slice(0, 120)}`,
            importance: 3,
            emotionalTone: "",
          },
        ]
      : [],
    relationship: {},
    offlineLife: "",
    nextIntentions: [],
  };
}

/** @param {any} memory @param {number} epoch */
function memoryForEpoch(memory, epoch) {
  if (!memory) return null;
  return {
    ...memory,
    episodes: (Array.isArray(memory.episodes) ? memory.episodes : []).filter((item) => Number(item.epoch ?? 1) === epoch),
    offlineLife: (Array.isArray(memory.offlineLife) ? memory.offlineLife : []).filter((item) => Number(item.epoch ?? 1) === epoch),
  };
}

/** @param {string} text */
function tokenize(text) {
  const cleaned = String(text ?? "").replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, " ").trim();
  const tokens = new Set();
  for (const word of cleaned.split(/\s+/)) {
    if (word.length >= 2) tokens.add(word);
  }
  for (const run of cleaned.match(/[\u4e00-\u9fa5]+/g) ?? []) {
    for (let i = 0; i + 2 <= run.length; i += 1) tokens.add(run.slice(i, i + 2));
  }
  return [...tokens];
}

/** @param {any} state */
function publicState(state) {
  return {
    mood: state.mood,
    trust: state.trust,
    intimacy: state.intimacy,
    patience: state.patience,
    energy: state.energy,
    attention: state.attention,
    stress: state.stress,
    focus: state.focus,
    unfinished: state.unfinished,
    judgment: state.judgment,
    intention: state.intention,
    initiative: state.initiative,
  };
}
