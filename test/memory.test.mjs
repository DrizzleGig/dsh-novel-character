import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { CharacterStore } from "../lib/store.mjs";
import { CharacterService } from "../lib/character-service.mjs";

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
].join("\n");

class MemoryEngine {
  async appraise() {
    return {
      appraisal: { userNeed: "", threat: "", intimacySignal: "", moodLabel: "平静", moodIntensity: 0, trust: 0, intimacy: 0, patience: 0, energy: 0, attention: 0, stress: 0, focus: "", unfinished: [], judgment: "" },
      intention: { move: "answer", reason: "", urgency: 0.4 },
      recall: { queries: [], mustRemember: [] },
      guard: { knowledgeRisk: "low", oocRisk: "low", note: "" },
      usage: null,
      raw: "",
    };
  }
  async reply() { return { text: "嗯。", usage: null }; }
  async reflect() {
    return {
      value: {
        stateDeltas: {},
        focus: "药铺",
        unfinished: [],
        judgment: "",
        episodes: [{ text: "第一次在药铺说话", importance: 6, emotionalTone: "平静" }],
        relationship: { address: "小周", unresolved: "他为什么来" },
        offlineLife: "",
        nextIntentions: [],
      },
      usage: null,
    };
  }
}

test("relationship and memory carry across sessions, and forget clears them", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-char-memory-"));
  try {
    const store = new CharacterStore(dir);
    await store.init();
    const engine = new MemoryEngine();
    const service = new CharacterService({ store, engine });
    const imported = await service.importText({ title: "记忆书", text: RAW });
    const card = await service.createCard({ workId: imported.work.workId, name: "沈砚" });

    const first = await service.startSession({ workId: imported.work.workId, characterId: card.characterId });
    await service.chat({ sessionId: first.sessionId, message: "我姓周。", engine });
    await service.reflect(first.sessionId, engine);

    const characterRelationship = await store.getCharacterRelationship(card.characterId);
    assert.equal(characterRelationship.address, "小周");
    assert.ok(characterRelationship.unresolved.includes("他为什么来"));

    const second = await service.startSession({ workId: imported.work.workId, characterId: card.characterId });
    const seededRelationship = await store.getRelationship(second.sessionId);
    const seededMemory = await store.getMemory(second.sessionId);
    assert.equal(seededRelationship.address, "小周", "new session must inherit the character's relationship");
    assert.ok(seededMemory.episodes.some((e) => e.text.includes("第一次在药铺说话")));

    await store.resetSession(second.sessionId, "forget");
    assert.equal(await store.getCharacterRelationship(card.characterId), null);
    assert.equal(await store.getCharacterMemory(card.characterId), null);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
