import assert from "node:assert/strict";
import { mkdtemp, rm, truncate, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import test from "node:test";
import { CharacterStore } from "../lib/store.mjs";
import { CharacterService } from "../lib/character-service.mjs";
import { FakeMindEngine, MindEngine } from "../lib/mind/engine.mjs";
import { ChatOperations } from "../lib/remote-ops.mjs";
import { apply } from "../index.js";
import { MAX_IMPORT_BYTES, readImportFile } from "../lib/import/limits.mjs";

const raw = "第一章 药铺\n沈砚说道：“这药不对。”\n沈砚问道：“你爹呢？”\n第二章 夜行\n沈砚道：“封存线索Z92。”";
const marker = "相识M82";
const selection = { provider: "mock", model: "mock" };
const stream = text => ({ async *stream() { yield { type: "text-delta", text }; } });
const latch = () => {
  let release;
  const promise = new Promise(resolve => { release = resolve; });
  return { promise, release };
};
async function setup(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "character-regression-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const store = new CharacterStore(dir);
  const svc = new CharacterService({ store, engine: new FakeMindEngine() });
  const { work } = await svc.importText({ title: "模拟", text: raw });
  assert.equal(work.chapterCount, 2);
  const card = await svc.createCard({ workId: work.workId, name: "沈砚" });
  const id = card.characterId;
  const start = async (extra = {}) => (await svc.startSession({ workId: work.workId, characterId: id, ...extra })).sessionId;
  const chat = (sessionId, extra = {}) => svc.chat({ sessionId, message: "你好", ...extra });
  const remember = (sessionId, text = marker) => svc.reflect(sessionId, {
    async reflect() { return { value: { focus: text, judgment: text, unfinished: [text],
      relationship: { address: text, unresolved: text }, episodes: [{ text }] } }; },
  });
  return { store, svc, dir, id, start, chat, remember };
}

test("forget clears model context in every session, keeping other transcripts out of subsequent prompts", async t => {
  const { store, svc, dir, id, start, chat, remember } = await setup(t);
  const a = await start({ userPersona: { mode: "in-world", name: marker }, scene: { place: marker } });
  await remember(a);
  const b = await start();
  await chat(b, { message: marker });
  assert.equal((await store.getRelationship(b)).address, marker);
  await svc.resetSession(a, "forget");
  assert.equal((await store.readTurns(b)).turns[0].text, marker);
  const tools = {};
  apply({effect: fn => fn(), tools: {register: tool => {tools[tool.name] = tool;}}});
  const status = await tools.character_status.execute({dir,sessionId:b},{},{});
  assert.deepEqual(status.recentTurns, []);
  assert.equal(await store.getCharacterMemory(id), null);
  const seen = [];
  const engine = new MindEngine({ selection, llm: { async *stream({messages}) {
    seen.push(JSON.stringify(messages)); yield { type: "text-delta", text: "{}" };
  } } });
  for (const sessionId of [a,b]) {
    await svc.opening(sessionId, engine);
    await chat(sessionId, { engine });
    await svc.reflect(sessionId, engine);
  }
  assert.equal(seen.length, 8);
  assert.ok(seen.every(p => !p.includes(marker)));
  const c = await start();
  assert.ok(!JSON.stringify([await store.getMemory(c),await store.getRelationship(c)]).includes(marker));
});

test("an overlapping reset from another service invalidates active and queued messages", async t => {
  const { store, dir, id, start, chat } = await setup(t);
  const a = await start(), b = await start();
  const ready = latch(), resume = latch(), engine = new FakeMindEngine();
  engine.reply = async () => { ready.release(); await resume.promise; return { text: marker }; };
  const active = chat(b, { engine });
  await ready.promise;
  const queued = chat(b);
  const results = Promise.allSettled([active,queued]);
  await new CharacterService({ store: new CharacterStore(dir) }).resetSession(a, "forget");
  resume.release();
  for (const item of await results) assert.equal(item.reason?.code, "conflict");
  assert.equal((await store.readTurns(b)).turns.length, 0);
  assert.equal(await store.getCharacterRelationship(id), null);
});

test("lowering chapters preserves full-book memory through automatic reflection and later expansion", async t => {
  const { store, svc, start, chat, remember } = await setup(t);
  const a = await start();
  await remember(a);
  await svc.updateSessionBoundary(a, { chapterIndex: 1 });
  for (let i=1; i<=3; i++) assert.equal(!!(await chat(a)).reflection, i === 3);
  assert.doesNotMatch(JSON.stringify(await store.getMemory(a)), /M82/);
  await svc.updateSessionBoundary(a, { chapterIndex: 2 });
  await chat(a);
  await svc.reflect(a);
  const b = await start();
  assert.equal((await store.getRelationship(b)).address, marker);
  assert.equal((await store.getMemory(b)).episodes[0].text, marker);
});

test("simultaneous reflections publish only new deltas and retain both sessions", async t => {
  const { store, id, start, remember } = await setup(t);
  const a = await start(), b = await start();
  await Promise.all([remember(a,"甲"),remember(b,"乙")]);
  assert.deepEqual((await store.getCharacterMemory(id)).episodes.map(e=>e.text).sort(), ["乙","甲"]);
  assert.deepEqual((await store.getCharacterRelationship(id)).unresolved.sort(), ["乙","甲"]);
});

test("reject invalid explicit boundaries and skip reading hidden chapter bodies", async t => {
  const { store, svc, start } = await setup(t);
  const id = await start({ boundary: { readerThrough:2, characterAt:1 } });
  for (const bad of [0,-1,1.5,null,false,"x",Infinity]) {
    await assert.rejects(start({boundary:{characterAt:bad}}), {code:"bad-args"});
    await assert.rejects(svc.updateSessionBoundary(id,{chapterIndex:bad}), {code:"bad-args"});
  }
  const reads = [], get = store.getChapter.bind(store);
  store.getChapter = (work,chapter) => { reads.push(chapter); return get(work,chapter); };
  await svc.opening(id);
  assert.deepEqual(reads, ["c0001"]);
});

test("persona reaches opening, appraisal, response and reflection without future chapters", async t => {
  const { svc, start, chat } = await setup(t);
  const sessionId = await start({ userPersona:{mode:"in-world",identity:marker},boundary:{chapterIndex:1} });
  const seen = [];
  const engine = new MindEngine({selection,llm:{async *stream({messages}) {
    seen.push(JSON.stringify(messages));
    yield {type:"text-delta",text:"{}"};
  }}});
  await svc.opening(sessionId,engine);
  await chat(sessionId,{engine});
  await svc.reflect(sessionId,engine);
  assert.equal(seen.length,4);
  assert.ok(seen.every(p=>p.includes(marker) && !p.includes("Z92")));
});

test("empty answers and metadata failures leave no partial exchanges", async t => {
  const { store, svc, start, chat } = await setup(t);
  const id = await start();
  const engine = new MindEngine({selection,llm:stream("  ")});
  await assert.rejects(svc.opening(id,engine),{code:"model-failed"});
  await assert.rejects(chat(id,{engine}),{code:"model-failed"});
  await chat(id);
  store.saveSessionMeta = async () => { throw new Error("模拟写入失败"); };
  await assert.rejects(chat(id),/模拟写入失败/);
  assert.equal((await store.readTurns(id)).turns.length,2);
  assert.equal((await store.getSession(id)).turnCount,2);
});

test("state failure after the transcript commit returns the saved reply and a warning", async t => {
  const { store, start, chat } = await setup(t);
  const id = await start();
  store.saveMindState = async () => { throw new Error("模拟写入失败"); };
  const result = await chat(id);
  assert.match(result.persistenceWarning, /对话已保存/);
  assert.equal((await store.readTurns(id)).turns[1].text,result.reply);
});

test("forget reports unreadable session metadata without claiming successful removal", async t => {
  const { store, start, svc, remember } = await setup(t);
  const a = await start(), b = await start();
  await remember(a);
  await writeFile(store.p("sessions",b,"meta.json"),"{bad");
  await assert.rejects(svc.resetSession(a,"forget"),{code:"storage-corrupt"});
  assert.equal((await store.getRelationship(a)).address,marker);
});

test("late cancellation returns the committed reply and stops pending reflection", async t => {
  const { store, start, chat } = await setup(t);
  const id = await start(), ready = latch(), resume = latch(), engine = new FakeMindEngine();
  await chat(id); await chat(id);
  engine.reflect = async () => { ready.release(); await resume.promise; return {value:{focus:marker}}; };
  const ops = new ChatOperations();
  let task;
  const {operationId} = ops.start({sessionId:id,run: signal => task = chat(id,{engine,signal})});
  await ready.promise;
  assert.equal(ops.cancel(operationId,id).status,"pending");
  await task;
  resume.release();
  await new Promise(resolve=>setImmediate(resolve));
  const result = ops.poll(operationId,id);
  assert.equal(result.status,"done");
  assert.equal(result.result.reply,(await store.readTurns(id)).turns[5].text);
  assert.notEqual((await store.getMindState(id)).focus,marker);
});

test("empty card output preserves draft and successful extraction returns persisted revision", async t => {
  const { store, svc, id } = await setup(t);
  for (const json of ["{}",'{"attributes":[]}', '{"attributes":[{"key":"identity","value":" "}]}']) {
    const result = await svc.buildCard({characterId:id,selection,llm:stream(json)});
    assert.equal(result.degraded,true);
    assert.equal((await store.getCard(id)).revision,1);
  }
  const result = await svc.buildCard({characterId:id,selection,llm:stream('{"goals":["守住药铺"]}')});
  assert.equal(result.card.revision,2);
  assert.deepEqual(result.card,await store.getCard(id));
});

test("misattributed deep cards preserve the saved draft and partial success reports the rejected quote", async t => {
  const {svc,store} = await setup(t);
  const {work} = await svc.importText({title:"药铺",text:"沈砚说道：“这药不对。”阿沅笑道：“你倒会挑。”\n阿沅答道：“出门了。”"});
  const draft = await svc.createCard({workId:work.workId,name:"阿沅"});
  assert.deepEqual(draft.attributes.find(a => a.key === "identity").evidence, []);
  assert.deepEqual(draft.voiceSamples.map(s => s.text), ["你倒会挑。", "出门了。"]);
  const wrong = {key:"identity",value:"在药铺辨药的人",quotes:["这药不对"]};
  const build = attributes => svc.buildCard({characterId:draft.characterId,selection,llm:stream(JSON.stringify({attributes}))});
  const rejected = await build([wrong]);
  assert.equal(rejected.degraded,true);
  assert.match(rejected.reason,/引文.*说话人/);
  assert.deepEqual(await store.getCard(draft.characterId),draft);
  const partial = await build([wrong,{key:"personality",value:"爱打趣",quotes:["你倒会挑"]}]);
  assert.equal(partial.degraded,false);
  assert.match(partial.warning,/引文.*说话人/);
  const saved = await store.getCard(draft.characterId);
  assert.equal(saved.revision,2);
  assert.equal(saved.attributes.find(a=>a.key==="personality").value,"爱打趣");
  assert.ok(!JSON.stringify(saved).includes(wrong.value));
});

test("path import preflights format and size, and client version matches package", async t => {
  const {dir} = await setup(t);
  const file = path.join(dir,"synthetic.txt");
  await writeFile(file,"模拟");
  assert.equal((await readImportFile(file)).toString(),"模拟");
  await truncate(file, MAX_IMPORT_BYTES + 1);
  await assert.rejects(readImportFile(file),{code:"import-too-large",message:/50 MiB.*超出 1 字节/});
  await assert.rejects(readImportFile(file+".bin"),{code:"unsupported-file"});
  const pkg = JSON.parse(await readFile(new URL("../package.json",import.meta.url),"utf8"));
  assert.ok((await readFile(new URL("../client.js",import.meta.url),"utf8")).includes('PANEL_VERSION = "' + pkg.version + '"'));
});
