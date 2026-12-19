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
  "阿沅又说道：“别磨蹭。”",
  "沈砚笑道：“急什么。”",
  "",
  "第三章 城南",
  "",
  "沈砚在城南的旧宅门口站了很久。",
  "阿沅说道：“你确定要进去？”",
  "沈砚道：“信上写的就是这里。”",
].join("\n");

class ScriptedEngine {
  constructor() {
    this.replies = 0;
    this.reflections = 0;
  }

  async appraise(input) {
    const message = String(input.userMessage ?? "");
    return {
      appraisal: {
        userNeed: message.slice(0, 60),
        threat: "",
        intimacySignal: "",
        moodLabel: this.replies % 2 === 0 ? "平静" : "戒备",
        moodIntensity: 1,
        trust: 1,
        intimacy: 0,
        patience: 0,
        energy: 0,
        attention: 0,
        stress: 0,
        focus: "账本和那封信",
        unfinished: ["问清她爹的下落"],
        judgment: "这人像是来试探的",
      },
      intention: {
        move: /[？?]/.test(message) ? "ask_back" : "answer",
        reason: "模拟",
        urgency: 0.5,
      },
      recall: { queries: [], mustRemember: [] },
      guard: { knowledgeRisk: "low", oocRisk: "low", note: "" },
      usage: null,
      raw: "",
    };
  }

  async reply() {
    this.replies += 1;
    return { text: `reply-${this.replies}`, usage: null };
  }

  async reflect() {
    this.reflections += 1;
    return {
      value: {
        stateDeltas: { trust: 2, patience: -1 },
        focus: "城南的旧宅",
        unfinished: ["去城南"],
        judgment: "比刚来时可信一点",
        episodes: [{ text: `episode-${this.reflections}`, importance: 6, emotionalTone: "紧张" }],
        relationship: { address: "小周", unresolved: "去城南找谁" },
        offlineLife: "",
        nextIntentions: [],
      },
      usage: null,
    };
  }
}

test("20-turn simulation persists history, state, memory and resets safely", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-char-sim-"));
  try {
    const store = new CharacterStore(dir);
    await store.init();
    const engine = new ScriptedEngine();
    const service = new CharacterService({ store, engine });

    const imported = await service.importText({ title: "模拟书", text: RAW });
    const card = await service.createCard({ workId: imported.work.workId, name: "沈砚" });
    const meta = await service.startSession({
      workId: imported.work.workId,
      characterId: card.characterId,
      boundary: { mode: "reader", chapterIndex: 2 },
      userPersona: { mode: "visitor", name: "小周" },
    });

    await service.opening(meta.sessionId, engine);
    for (let i = 1; i <= 20; i += 1) {
      const result = await service.chat({
        sessionId: meta.sessionId,
        message: i % 2 === 0 ? `第 ${i} 轮：你爹在哪？` : `第 ${i} 轮：今天药铺怎么样。`,
        engine,
      });
      assert.match(result.reply, /^reply-/);
    }

    const { turns } = await store.readTurns(meta.sessionId);
    assert.equal(turns.length, 41, "opening + 20 user/assistant pairs");

    const state = await store.getMindState(meta.sessionId);
    assert.ok(state.focus.length > 0);
    assert.ok(state.unfinished.length > 0);
    assert.equal(state.initiative.countThisSession > 0, true);

    const relationship = await store.getRelationship(meta.sessionId);
    assert.equal(relationship.address, "小周");
    assert.ok(relationship.unresolved.includes("去城南找谁"));
    assert.ok(relationship.familiarity > 10);

    const memory = await store.getMemory(meta.sessionId);
    assert.equal(memory.episodes.length, 6, "41 messages cross six reflection thresholds");
    assert.ok(memory.episodes.some((e) => e.text.startsWith("episode-")));

    // Reopen like a restarted DSH: history and state must reload.
    const reopened = new CharacterStore(dir);
    await reopened.init();
    const reloaded = await reopened.readTurns(meta.sessionId);
    assert.equal(reloaded.turns.length, 41);
    const reloadedState = await reopened.getMindState(meta.sessionId);
    assert.equal(reloadedState.focus, state.focus);

    // Reset only clears the dialogue, not the card.
    await store.resetSession(meta.sessionId, "dialogue");
    const afterReset = await store.readTurns(meta.sessionId);
    assert.equal(afterReset.turns.length, 0);
    const cardAfter = await store.getCard(card.characterId);
    assert.equal(cardAfter.name, "沈砚");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("knowledge boundary hard-filters retrieval", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-char-boundary-"));
  try {
    const store = new CharacterStore(dir);
    await store.init();
    const service = new CharacterService({ store, engine: new ScriptedEngine() });
    const imported = await service.importText({ title: "边界书", text: RAW });
    const card = await service.createCard({ workId: imported.work.workId, name: "沈砚" });

    const early = await service.retrieveExcerpts(
      { workId: imported.work.workId, boundary: { mode: "reader", chapterIndex: 1 } },
      card,
      "城南旧宅",
    );
    assert.ok(early.length > 0);
    assert.ok(early.every((e) => e.chapterIndex <= 1), "must not retrieve beyond chapter 1");

    const later = await service.retrieveExcerpts(
      { workId: imported.work.workId, boundary: { mode: "reader", chapterIndex: 3 } },
      card,
      "城南旧宅",
    );
    assert.ok(later.some((e) => e.chapterIndex === 3), "chapter 3 becomes available at boundary 3");

    const author = await service.retrieveExcerpts(
      { workId: imported.work.workId, boundary: { mode: "author", chapterIndex: 1 } },
      card,
      "城南旧宅",
    );
    assert.ok(author.some((e) => e.chapterIndex === 3), "author mode ignores the reader boundary");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
