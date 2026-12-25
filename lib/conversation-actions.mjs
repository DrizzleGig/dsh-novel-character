import { createHash } from "node:crypto";
import { fail } from "./core/errors.mjs";
import { newId } from "./core/ids.mjs";
import { requireId } from "./core/storage.mjs";
import { namedDialogues } from "./extract/candidates.mjs";
import { effectiveChapterIndex, checkedChapter } from "./mind/boundary.mjs";
import { createMindState, createRelationship } from "./mind/state.mjs";
import { formatMemory } from "./mind/prompt.mjs";

const hash = text => createHash("sha256").update(text).digest("hex");
const epoch = m => Number(m.contextEpoch ?? 1);
const visible = (t, m) => Number(t.epoch ?? 1) === epoch(m);
const noteTypes = ["人物动机", "口吻样本", "存疑", "其他"];
function field(value, max, label) {
  if (typeof value !== "string" || value.trim().length > max) fail("bad-args", label + "最多 " + max + " 字。");
  return value.trim();
}

// Only retain the retrieval coordinates and a digest, never a guessed citation.
// The memory shown on inspection is the one sent BEFORE any reflection.
export function frameFor(meta, turn, { excerpts, memory, card, state, relationship }) {
  return {
    schemaVersion: 1, turnId: turn.turnId, characterId: meta.characterId, workId: meta.workId,
    epoch: epoch(meta), boundary: meta.boundary, cardRevision: meta.cardRevision || card.revision,
    state, relationship, memory, corrections: meta.corrections ?? [],
    trace: {
      memory: formatMemory(memory),
      voice: (card.voiceSamples ?? []).map(({ chapterId, text }) => ({ chapterId, text })),
      references: excerpts.map(({ chapterId, chapterIndex, chapterTitle, start, text }) => {
        const shown = text.slice(0, 3000); // same cap as formatExcerpts
        return { chapterId, chapterIndex, chapterTitle, start, length: shown.length, digest: hash(shown) };
      }),
    },
  };
}

export function sessionSummary(s) {
  return {
    sessionId: s.sessionId, characterId: s.characterId, workId: s.workId, turnCount: s.turnCount,
    boundary: s.boundary, updatedAt: s.updatedAt, branch: s.branch ?? null,
  };
}

function validateFrame(frame, meta, turn) {
  if ((!frame && turn.hasFrame) || (frame && (frame.turnId !== turn.turnId ||
      frame.workId !== meta.workId || frame.characterId !== meta.characterId || frame.epoch !== epoch(meta)))) {
    fail("storage-corrupt", "这条消息的记录不完整，无法可靠还原。");
  }
}

async function sourcePassages(store, meta, frame, reply) {
  const passages = [];
  for (const ref of frame.trace.references) {
    const { chapterIndex, chapterId, chapterTitle, start, length } = ref;
    if (chapterIndex > effectiveChapterIndex(meta.boundary) || chapterIndex > effectiveChapterIndex(frame.boundary)) continue;
    const chapter = await store.getChapter(meta.workId, requireId(chapterId, "章节")).catch(error => {
      if (error.code === "bad-args" || error.code === "storage-corrupt") return null;
      throw error;
    });
    const text = chapter?.text?.slice(start, start + length);
    if (!text || chapter.index !== chapterIndex || chapter.workId !== meta.workId || hash(text) !== ref.digest) {
      passages.push({ chapterIndex, chapterTitle, changed: true });
      continue;
    }
    const speeches = [];
    for (const line of text.split(/\r?\n/)) {
      for (const { speaker, text: words } of namedDialogues(line)) {
        const phrase = words.replace(/[。！？!?…]+$/u, "").trim();
        speeches.push({ speaker, text: words, matched: phrase.length >= 2 && reply.includes(phrase) });
      }
    }
    passages.push({ chapterId, chapterIndex, chapterTitle, text, speeches });
  }
  return passages;
}

export class ConversationActions {
  constructor(service) {
    this.service = service;
    this.store = service.store;
  }

  // All actions resolve the original on disk; the client cannot supply quotes,
  // choose a different speaker or point at a turn retired by a reset.
  async withLine(input, task) {
    const id = requireId(input.chatSessionId, "会话");
    const turnId = requireId(input.turnId, "消息");
    return this.service.runSession(id, meta => this.store.withCharacterWrite(meta.characterId, async () => {
      const m = await this.store.assertCurrent(meta);
      if (m.workId !== input.workId || m.characterId !== input.characterId || m.sessionId !== id) {
        fail("conflict", "作品或角色已变化，请重新打开对话。");
      }
      const { turns, badLines } = await this.store.readTurns(id);
      if (badLines) fail("storage-corrupt", "对话记录有损坏，无法可靠还原。");
      const lines = turns.filter(t => visible(t, m));
      const index = lines.findIndex(t => t.turnId === turnId && t.role === "assistant");
      if (index < 0) fail("conflict", "原对话已清空或记忆范围已变化，无法定位这句台词。");
      const turn = lines[index];
      const frame = await this.store.readFrame(id, turnId);
      validateFrame(frame, m, turn);
      const question = lines[index - 1]?.role === "user" && !turn.opening ? lines[index - 1].text : "";
      return task({ m, frame, turn, lines, index, question });
    }));
  }

  inspect(input) {
    return this.withLine(input, async ({ m, frame, turn, question }) => {
      const saved = (await this.store.listNotes(m.workId)).find(n => n.kind === "exchange" &&
        n.sessionId === m.sessionId && n.turnId === turn.turnId);
      const info = {
        question, reply: turn.text, note: saved ?? null,
        correction: m.corrections?.find(c => c.turnId === turn.turnId)?.text ?? "",
        captured: !!frame,
        chapter: effectiveChapterIndex(frame?.boundary ?? turn.boundary ?? m.boundary,
          (await this.store.getWork(m.workId)).chapterCount),
      };
      if (frame && input.section === "trace") {
        info.passages = await sourcePassages(this.store, m, frame, turn.text);
        info.memory = frame.trace.memory;
        info.voice = frame.trace.voice;
        info.revision = frame.cardRevision;
        info.applied = frame.corrections.map(c => c.text);
      }
      if (input.section === "trial") info.variants = await this.variants(m, turn);
      return info;
    });
  }

  correct(input) {
    return this.withLine(input, async ({ m, turn, lines }) => {
      const text = field(input.text, 400, "纠错说明");
      const previous = (m.corrections ?? []).find(c => c.turnId === turn.turnId);
      if ((input.previous ?? "") !== (previous?.text ?? "")) fail("conflict", "纠错说明已被修改，请重新打开。");
      const corrections = (m.corrections ?? []).filter(c => c.turnId !== turn.turnId);
      if (text) {
        if (corrections.length >= 8) fail("bad-args", "本段对话已有 8 条纠错，请先撤回不再需要的说明。");
        corrections.push({ turnId: turn.turnId, quote: turn.text.slice(0, 200), text,
          appliedAt: lines.at(-1).turnId, through: effectiveChapterIndex(m.boundary, (await this.store.getWork(m.workId)).chapterCount) });
        // Once a correction can enter reflection, keep subsequent changes local
        // even if the annotation is later withdrawn.
        m.localOnly = true;
      }
      m.corrections = corrections;
      await this.store.saveSessionMeta(m);
      return { correction: text };
    });
  }

  extract(input) {
    return this.withLine(input, async ({ m, turn, frame, question }) => {
      const work = await this.store.getWork(m.workId);
      const previous = (await this.store.listNotes(m.workId)).find(n => n.kind === "exchange" &&
        n.sessionId === m.sessionId && n.turnId === turn.turnId);
      if (input.version !== previous?.version && (input.version || previous?.version)) {
        fail("conflict", "摘录已变化，请重新打开后再编辑。");
      }
      const tag = input.tag ?? "其他";
      if (!noteTypes.includes(tag)) fail("bad-args", "请选择摘录分类。");
      const now = new Date().toISOString();
      const note = {
        schemaVersion: 2, kind: "exchange", noteId: previous?.noteId ?? newId("note"), version: newId("rev"),
        sessionId: m.sessionId, turnId: turn.turnId, workId: m.workId, characterId: m.characterId,
        branchName: m.branch?.name ?? "", tags: [tag], question, quote: turn.text,
        chapterIndex: effectiveChapterIndex(frame?.boundary ?? turn.boundary ?? m.boundary, work.chapterCount),
        comment: field(input.comment ?? "", 600, "批注"), createdAt: previous?.createdAt ?? now, updatedAt: now,
      };
      await this.store.saveNote(note);
      return { note };
    });
  }

  async notes(input) {
    const workId = requireId(input.workId, "作品");
    const limit = checkedChapter(input.chapter);
    const notes = (await this.store.listNotes(workId)).filter(n => n.kind === "exchange");
    return {
      notes: notes.filter(n => n.chapterIndex <= limit),
      hidden: notes.filter(n => n.chapterIndex > limit).length,
    };
  }

  async remove(input) {
    const workId = requireId(input.workId, "作品");
    const characterId = requireId(input.characterId, "角色");
    return this.store.withCharacterWrite(characterId, async () => {
      const current = (await this.store.listNotes(workId)).find(n => n.noteId === input.noteId);
      if (current?.characterId !== characterId || current.version !== input.version) {
        fail("conflict", "摘录已变化，请刷新。");
      }
      return this.store.deleteExtract(workId, input.noteId);
    });
  }

  fork(input) {
    return this.withLine(input, async ({ m, frame, turn, lines, index }) => {
      const name = field(input.name, 40, "试演名称");
      if (!name) fail("bad-args", "请给这条试演起个名字。");
      if (!frame && !input.allowTextOnly) fail("conflict", "旧消息没有状态快照，请确认只沿用对话。");
      const all = await this.store.listSessions(m.characterId);
      if (all.some(s => s.branch?.name === name)) fail("conflict", "已有同名试演，请换一个名字。");
      const snapshot = frame ?? {
        state: createMindState(m.characterId), relationship: createRelationship(),
        memory: null, boundary: turn.boundary ?? m.boundary, cardRevision: m.cardRevision,
      };
      if (effectiveChapterIndex(snapshot.boundary) > effectiveChapterIndex(m.boundary)) {
        fail("conflict", "试演起点超出了当前章节范围。");
      }
      // Carry only corrections for the inherited prefix. Never pick up state
      // from the end of the parent when forking an earlier reply.
      const prefix = lines.slice(0, index + 1);
      const ids = new Set(prefix.map(t => t.turnId));
      // A later annotation of an earlier line can itself contain future events.
      snapshot.corrections = (m.corrections ?? []).filter(c => ids.has(c.turnId) &&
        ids.has(c.appliedAt) && c.through <= effectiveChapterIndex(snapshot.boundary));
      if (!snapshot.memory) snapshot.memory = { schemaVersion: 1, summary: "", episodes: [], offlineLife: [] };
      const sameAnchor = m.branch?.anchorTurnId === turn.turnId;
      const branch = {
        name, parentSessionId: sameAnchor ? m.branch.parentSessionId : m.sessionId, anchorTurnId: turn.turnId,
        parentName: sameAnchor ? m.branch.parentName : m.branch?.name ?? "", inherited: prefix.length, textOnly: !frame,
      };
      const child = await this.store.createBranch(m, branch, prefix, snapshot);
      return sessionSummary(child);
    });
  }

  // Explicit comparison shows only the first exchange after the shared line.
  // Never synthesize a continuation from an unrelated or cleared transcript.
  async variants(m, turn) {
    const origin = m.branch?.anchorTurnId === turn.turnId ? m.branch.parentSessionId : m.sessionId;
    const list = (await this.store.listSessions(m.characterId)).filter(s => s.workId === m.workId &&
      (s.sessionId === origin || (s.branch?.parentSessionId === origin && s.branch.anchorTurnId === turn.turnId)));
    const results = [];
    for (const s of list) {
      if (effectiveChapterIndex(s.boundary) > effectiveChapterIndex(m.boundary)) continue;
      const { turns } = await this.store.readTurns(s.sessionId);
      const lines = turns.filter(t => visible(t, s));
      const i = lines.findIndex(t => t.turnId === turn.turnId);
      if (i === -1) continue;
      const next = lines[i + 1];
      const answer = next?.role === "assistant" ? next : lines[i + 2];
      results.push({
        ...sessionSummary(s), question: next?.role === "user" ? next.text : "",
        reply: answer?.role === "assistant" ? answer.text : "",
      });
    }
    return results;
  }
}
