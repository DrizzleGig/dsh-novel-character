import { mkdtemp, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
import test from "node:test";
import { CharacterStore } from "../lib/store.mjs";
import { CharacterService } from "../lib/character-service.mjs";
import { FakeMindEngine } from "../lib/mind/engine.mjs";
import { buildMindMessages, buildReplyMessages, buildReflectionMessages } from "../lib/mind/prompt.mjs";

async function fixture(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "character-lines-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const engine = new FakeMindEngine({ replies: ["这药不对。", "后来呢？", "听说了。"] });
  const seen = [];
  for (const [key, build] of Object.entries({ reply: buildReplyMessages, appraise: buildMindMessages, reflect: buildReflectionMessages })) {
    const actual = engine[key].bind(engine);
    engine[key] = async input => {
      seen.push({ key, prompt: JSON.stringify(build(input)) });
      return actual(input);
    };
  }
  const store = new CharacterStore(dir);
  const svc = new CharacterService({ store, engine });
  const text = "第一章 夜雨\n沈砚问道：“灯呢？”\n阿沅答道：“这药不对。”\n沈砚说道：“这药不对。”\n第二章 灯影\n沈砚道：“密信Y93藏在窗下。”";
  const { work: { workId } } = await svc.importText({ text, title: "药铺" });
  const { characterId } = await svc.createCard({ workId, name: "沈砚" });
  const root = { workId, characterId };
  const start = async boundary => (await svc.startSession({ ...root, boundary, userPersona: { identity: "送信人" }, scene: { place: "旧药铺" } })).sessionId;
  const parent = await start();
  const line = (id, turnId) => ({ ...root, chatSessionId: id, turnId });
  const open = async (id = parent) => line(id, (await svc.opening(id)).turn.turnId);
  const chat = async (message, id = parent) => line(id, (await svc.chat({ sessionId: id, message })).turnId);
  const reopen = id => new CharacterService({ store: new CharacterStore(dir) }).readConversation({ ...root, chatSessionId: id });
  return { store, svc, actions: svc.actions, parent, open, chat, line, seen, engine, reopen, start, ...root };
}

test("trace preserves actual selection, both named speakers, and detects modified sources without searching again", async t => {
  const { open, start, actions, store, svc, workId } = await fixture(t);
  const target = await open(await start({ chapterIndex: 1 }));
  svc.retrieveExcerpts = () => { throw Error("must not re-run retrieval"); };
  const trace = await actions.inspect({ ...target, section: "trace" });
  assert.equal(trace.passages.length, 1);
  assert.equal(trace.chapter, 1);
  assert(!JSON.stringify(trace).includes("Y93"));
  assert.deepEqual(trace.passages[0].speeches.filter(d => d.matched).map(d => d.speaker), ["阿沅", "沈砚"]);
  const chapter = await store.getChapter(workId, "c0001");
  await writeFile(store.p("works", workId, "chapters", "c0001.json"), JSON.stringify({ ...chapter, text: "换过的原文" }));
  const changed = await actions.inspect({ ...target, section: "trace" });
  assert.equal(changed.passages[0].changed, true);
  assert(!JSON.stringify(changed).includes("换过的原文"));
  await rm(store.p("works", workId, "chapters", "c0001.json"));
  assert.equal((await actions.inspect({ ...target, section: "trace" })).passages[0].changed, true);
});

test("corrections are local, version-checked, used on subsequent calls and revocable", async t => {
  const { open, chat, actions, parent, store, svc, seen, start } = await fixture(t);
  const origin = await open();
  const before = await store.readTurns(parent);
  await actions.correct({ ...origin, text: "称呼改为师弟K38" });
  assert.deepEqual(await store.readTurns(parent), before);
  await assert.rejects(actions.correct({ ...origin, text: "其他修改" }), /已被修改/);
  const reply = await chat("你好");
  await svc.reflect(parent);
  assert(seen.slice(-3).every(s => s.prompt.includes("师弟K38")));
  assert.equal((await actions.inspect({ ...reply, section: "trace" })).applied[0], "称呼改为师弟K38");
  assert(!(await actions.inspect({ ...origin, section: "trace" })).applied.length);
  await chat("无关会话", await start());
  assert(!seen.at(-1).prompt.includes("师弟K38"));
  await actions.correct({ ...origin, text: "", previous: "称呼改为师弟K38" });
  await chat("再聊");
  assert(!seen.at(-1).prompt.includes("师弟K38"));
});

test("extracts use the persisted question and answer, support edit, filtering, jump, stale-write refusal and deletion", async t => {
  const { chat, actions, parent, workId, svc, seen, characterId } = await fixture(t);
  const line = await chat("是谁说的？");
  const { note } = await actions.extract({ ...line, tag: "存疑", quote: "伪造内容", comment: "不发送V44" });
  assert.equal(note.quote, "这药不对。");
  assert.equal(note.question, "是谁说的？");
  const edited = await actions.extract({ ...line, tag: "人物动机", version: note.version, comment: "不发送V44" });
  assert.equal(edited.note.noteId, note.noteId);
  await assert.rejects(actions.remove(note), /变化/);
  assert.equal((await actions.notes({ workId, chapter: 1 })).hidden, 1);
  assert.equal((await actions.notes({ workId, chapter: 2 })).notes.length, 1);
  assert.equal((await actions.notes({ workId: "wk_other", chapter: 2 })).notes.length, 0);
  await chat("继续");
  assert(!seen.at(-1).prompt.includes("V44"));
  const jump = () => svc.readConversation({ chatSessionId: parent, characterId, workId, focusTurnId: line.turnId });
  assert.equal((await jump()).turnIds[1], line.turnId);
  await svc.resetSession(parent);
  await assert.rejects(jump(), /清空/);
  assert.equal((await actions.notes({ workId, chapter: 2 })).notes.length, 1);
  await actions.remove(edited.note);
  assert.equal((await actions.notes({ workId, chapter: 2 })).notes.length, 0);
});

test("fork uses historical state at the chosen line; divergent replies and reflection do not contaminate siblings or shared files", async t => {
  const { open, chat, store, parent, actions, engine, seen, reopen, characterId, start, svc } = await fixture(t);
  const origin = await open();
  const initialRelationship = await store.getRelationship(parent);
  await chat("分叉之后的父线P23");
  const shared = await store.getCharacterRelationship(characterId);
  const a = await actions.fork({ ...origin, name: "追问" });
  const b = await actions.fork({ ...origin, name: "沉默" });
  assert.equal(a.turnCount, 1);
  assert.deepEqual(await store.getRelationship(a.sessionId), initialRelationship);
  assert.notDeepEqual(initialRelationship, await store.getRelationship(parent));
  assert.equal((await store.getSession(a.sessionId)).scene.place, "旧药铺");
  await assert.rejects(actions.fork({ ...origin, name: "追问" }), /同名/);
  const reflect = engine.reflect;
  engine.reflect = async () => ({ value: { episodes: [{ text: "私密反思A33" }], relationship: { address: "只在追问线" } } });
  await chat("暗号A17", a.sessionId);
  assert(!seen.at(-1).prompt.includes("P23"));
  await chat("第二步", a.sessionId);
  const last = await chat("第三步", a.sessionId);
  assert.equal((await store.getMemory(a.sessionId)).episodes.at(-1).text, "私密反思A33");
  assert(!(await actions.inspect({ ...last, section: "trace" })).memory.includes("私密反思A33"));
  const nested = await actions.fork({ ...last, name: "进一步追问" });
  assert.equal((await store.getMemory(nested.sessionId)).episodes.at(-1).text, "私密反思A33");
  const after = await chat("重提旧事", a.sessionId);
  assert((await actions.inspect({ ...after, section: "trace" })).memory.includes("私密反思A33"));
  engine.reflect = reflect;
  await chat("我只听。", b.sessionId);
  assert.doesNotMatch(seen.at(-1).prompt, /A17|A33|P23|只在追问线/);
  assert.deepEqual(await store.getCharacterRelationship(characterId), shared);
  assert(!await store.getCharacterMemory(characterId));
  assert(!(await reopen(parent)).messages.some(m => m.text.includes("A17")));
  const variants = (await actions.inspect({ ...origin, section: "trial" })).variants;
  assert.deepEqual(variants.map(v => v.question).sort(), ["分叉之后的父线P23", "暗号A17", "我只听。"].sort());
  await chat("父线继续", parent);
  assert.doesNotMatch(seen.at(-1).prompt, /A17|A33|只在追问线/);
  await open(await start());
  assert.doesNotMatch(seen.at(-1).prompt, /A17|A33|只在追问线/);
  const beforeReset = await store.getCharacterRelationship(characterId);
  await svc.resetSession(a.sessionId, "forget");
  assert((await reopen(parent)).messages.length > 0);
  assert((await reopen(b.sessionId)).messages.some(m => m.text === "我只听。"));
  assert.deepEqual(await store.getCharacterRelationship(characterId), beforeReset);
});

test("a correction added later cannot travel back to an earlier scene or lower chapter", async t => {
  const { start, open, chat, actions, svc, reopen, seen } = await fixture(t);
  const id = await start({ characterAt: 1, readerThrough: 2 });
  const anchor = await open(id);
  await svc.updateSessionBoundary(id, { chapterIndex: 2 });
  await actions.correct({ ...anchor, text: "第二章才知道C45" });
  const earlier = await actions.fork({ ...anchor, name: "旧场景" });
  await chat("继续", earlier.sessionId);
  assert(!seen.at(-1).prompt.includes("C45"));
  const middle = await chat("回到第二章", id);
  const end = await chat("晚些时候", id);
  await actions.correct({ ...middle, text: "后来的纠错D55" });
  const trial = await actions.fork({ ...middle, name: "中段" });
  assert.deepEqual((await reopen(trial.sessionId)).corrections.map(c => c.text), ["第二章才知道C45"]);
  const last = await actions.fork({ ...end, name: "末尾" });
  assert.equal((await reopen(last.sessionId)).corrections.length, 2);
});

test("forking from a shared anchor through a child keeps siblings together without mixing new corrections", async t => {
  const { open, actions, chat, parent, reopen } = await fixture(t);
  const root = await open();
  const first = await actions.fork({ ...root, name: "甲" });
  const forkPoint = { ...root, chatSessionId: first.sessionId };
  await chat("只有甲知道", first.sessionId);
  await actions.correct({ ...forkPoint, text: "甲线专用" });
  const other = await actions.fork({ ...forkPoint, name: "乙" });
  assert.equal(other.branch.parentSessionId, parent);
  assert.deepEqual((await reopen(other.sessionId)).corrections, []);
  assert.equal((await actions.inspect({ ...root, section: "trial" })).variants.length, 3);
  assert.equal((await actions.inspect({ ...forkPoint, section: "trial" })).variants.length, 3);
});

test("older corrections can be managed individually even after the line leaves the recent window", async t => {
  const { open, actions, store, parent, reopen } = await fixture(t);
  const target = await open();
  await actions.correct({ ...target, text: "开场注解" });
  await store.appendTurns(parent, Array.from({length: 62}, (_, i) => ({
    turnId: "t_later" + i, role: i % 2 ? "assistant" : "user", text: String(i),
  })));
  const session = await reopen(parent);
  assert(!session.turnIds.includes(target.turnId));
  assert.deepEqual(session.corrections, [{ turnId: target.turnId, text: "开场注解" }]);
  await actions.correct({ ...target, text: "", previous: "开场注解" });
  assert.deepEqual((await reopen(parent)).corrections, []);
  assert.equal((await reopen(parent)).localOnly, true);
});

test("lowering, resetting, wrong scope and missing frames refuse stale actions", async t => {
  const { open, actions, svc, store, parent } = await fixture(t);
  const line = await open();
  await assert.rejects(actions.fork({ ...line, workId: "wk_other", name: "越界" }), /作品/);
  await assert.rejects(actions.extract({ ...line, characterId: "ch_wrong" }), /角色/);
  await assert.rejects(actions.inspect({ ...line, turnId: "../escape" }), /消息/);
  await actions.correct({ ...line, text: "密信Y93" });
  const child = await actions.fork({ ...line, name: "旧路" });
  await svc.updateSessionBoundary(parent, { chapterIndex: 1 });
  assert.deepEqual((await store.getSession(parent)).corrections, []);
  await assert.rejects(actions.inspect(line), /范围/);
  await assert.rejects(actions.extract(line), /范围/);
  await assert.rejects(actions.fork({ ...line, name: "重试" }), /范围/);
  const current = await open();
  await rm(store.framePath(parent, current.turnId));
  await assert.rejects(actions.fork({ ...current, name: "损坏消息" }), /不完整/);
  await svc.resetSession(parent, "forget");
  await assert.rejects(actions.inspect({ ...line, chatSessionId: child.sessionId }), /范围/);
  assert.equal(await store.readFrame(child.sessionId, line.turnId), null);
});

test("legacy replies never claim provenance, allow explicit text-only trials and retain a jump beyond 60 messages", async t => {
  const { actions, parent, line, store, svc } = await fixture(t);
  await store.appendTurns(parent, Array.from({ length: 71 }, (_, i) => ({
    role: i % 2 ? "user" : "assistant", turnId: "t_" + i, text: "旧消息" + i,
  })));
  const old = line(parent, "t_2");
  assert.equal((await actions.inspect({ ...old, section: "trace" })).captured, false);
  await assert.rejects(actions.fork({ ...old, name: "一" }), /确认/);
  const child = await actions.fork({ ...old, name: "二", allowTextOnly: true });
  assert.equal(child.turnCount, 3);
  const history = await svc.readConversation({ ...old, focusTurnId: old.turnId });
  assert.equal(history.gapAfter, 2);
  assert.equal(history.turnIds[1], old.turnId);
  assert.equal(history.turnIds.at(-1), "t_70");
});

test("a failed frame copy never publishes a partial branch or changes the parent", async t => {
  const { parent, open, chat, store, actions } = await fixture(t);
  const first = await open();
  const target = await chat("后面一句");
  await rm(store.framePath(parent, first.turnId));
  await assert.rejects(actions.fork({ ...target, name: "半成品" }));
  assert.deepEqual((await store.listSessions()).map(s => s.sessionId), [parent]);
  assert.equal((await store.getSession(parent)).turnCount, 3);
});
