import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { CharacterStore } from "../lib/store.mjs";
import { CharacterService } from "../lib/character-service.mjs";
import { FakeMindEngine } from "../lib/mind/engine.mjs";

const RAW = [
  "第一章 药铺",
  "",
  "沈砚说道：“这药不对。”",
  "阿沅笑道：“你倒会挑。”",
  "沈砚问道：“你爹呢？”",
  "阿沅答道：“出门了。”",
  "",
  "第二章 夜行",
  "",
  "阿沅提着灯，低声道：“走吧。”",
  "沈砚道：“你先。”",
  "阿沅又说道：“别磨蹭。”",
  "沈砚笑道：“急什么。”",
].join("\n");

test("service imports, builds a draft card, chats and resets", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-char-"));
  try {
    const store = new CharacterStore(dir);
    await store.init();
    const service = new CharacterService({ store, engine: new FakeMindEngine({ replies: ['（他把药碾子放下）"你问这个做什么。"'] }) });

    const imported = await service.importText({ title: "山月记", text: RAW, sourcePkg: "paste" });
    assert.equal(imported.chapterCount, 2);
    assert.ok(imported.candidates.some((c) => c.name === "沈砚"));

    const card = await service.createCard({ workId: imported.work.workId, name: "沈砚" });
    assert.equal(card.name, "沈砚");
    assert.ok(card.voiceSamples.length >= 1);
    assert.ok(card.voiceSamples.some((s) => s.text.includes("这药不对")));
    assert.ok(!card.voiceSamples.some((s) => s.text.includes("你倒会挑")), "must not attribute 阿沅's line to 沈砚");

    const meta = await service.startSession({ workId: imported.work.workId, characterId: card.characterId });
    const result = await service.chat({ sessionId: meta.sessionId, message: "你叫什么？" });
    assert.match(result.reply, /你问这个做什么/);
    assert.equal(result.intention.move, "ask_back");

    const { turns } = await store.readTurns(meta.sessionId);
    assert.equal(turns.length, 2);
    assert.equal(turns[0].role, "user");
    assert.equal(turns[1].role, "assistant");

    const state = await store.getMindState(meta.sessionId);
    assert.ok(state);
    assert.ok(state.trust >= 0 && state.trust <= 100);

    const reflection = await service.reflect(meta.sessionId, {
      reflect: async () => {
        throw new Error("simulated reflection failure");
      },
    });
    assert.equal(reflection.degraded, true);
    const memory = await store.getMemory(meta.sessionId);
    assert.ok(memory.episodes.length >= 1, "fallback reflection must still record an episode");
    assert.match(memory.episodes[0].text, /对方说/);

    await store.resetSession(meta.sessionId, "dialogue");
    const after = await store.readTurns(meta.sessionId);
    assert.equal(after.turns.length, 0);
    const cardAfter = await store.getCard(card.characterId);
    assert.equal(cardAfter.name, "沈砚");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("service never writes outside .dsh-novel-character", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-char-iso-"));
  const sibling = path.join(dir, ".dsh-novel-fade");
  try {
    await mkdir(sibling, { recursive: true });
    await writeFile(path.join(sibling, "memory.json"), '{"keep":true}\n', "utf8");
    const before = await snapshot(sibling);

    const store = new CharacterStore(dir);
    await store.init();
    const service = new CharacterService({ store, engine: new FakeMindEngine() });
    const imported = await service.importText({ title: "隔离测试", text: RAW });
    const card = await service.createCard({ workId: imported.work.workId, name: "阿沅" });
    const meta = await service.startSession({ workId: imported.work.workId, characterId: card.characterId });
    await service.chat({ sessionId: meta.sessionId, message: "你还记得我吗？" });
    await store.resetSession(meta.sessionId, "dialogue");

    const after = await snapshot(sibling);
    assert.deepEqual(after, before);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

async function snapshot(dir) {
  const files = ["memory.json"];
  const out = {};
  for (const file of files) {
    const full = path.join(dir, file);
    const info = await stat(full);
    out[file] = { mtimeMs: info.mtimeMs, content: await readFile(full, "utf8") };
  }
  return out;
}
