import test from "node:test";
import assert from "node:assert/strict";
import { splitChapters } from "../lib/import/text.mjs";
import { applyCardResult, buildCardWithLlm, collectCharacterExcerpts } from "../lib/extract/card-builder.mjs";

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

const DRAFT = {
  schemaVersion: 1,
  characterId: "ch_test",
  workId: "wk_test",
  name: "沈砚",
  aliases: [],
  role: "supporting",
  attributes: [
    { key: "identity", value: "（待补全）", evidence: [], confidence: 0.3, locked: false },
    { key: "personality", value: "（待补全）", evidence: [], confidence: 0.1, locked: true },
  ],
  core: { desires: [], fears: [], values: [], contradictions: [], redLines: [], selfImage: "", attachments: [], secrets: [] },
  behaviors: { voice: [], emotion: [], interaction: [], evidence: [], confidence: 0.25 },
  relationships: [],
  goals: [],
  secrets: [],
  knowledge: { boundary: { mode: "reader", chapterIndex: 1 }, knows: [], doesNotKnow: [], misbelieves: [] },
  voiceSamples: [{ text: "这药不对。", chapterId: "c0001" }],
  source: { sourcePkg: "novel", sourceId: "wk_test", importedAt: new Date().toISOString(), contentHash: "x", characterKey: "沈砚" },
  version: 1,
  lockedFields: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

test("collectCharacterExcerpts keeps only chapters where the character appears", () => {
  const chapters = splitChapters(RAW);
  const excerpts = collectCharacterExcerpts(chapters, "沈砚");
  assert.ok(excerpts.length >= 1);
  assert.ok(excerpts.every((e) => e.text.includes("沈砚")));
});

test("applyCardResult validates quotes and respects locked fields", () => {
  const chapters = splitChapters(RAW);
  const value = {
    attributes: [
      { key: "identity", value: "药铺学徒", quotes: ["这药不对"] },
      { key: "appearance", value: "手指有药味", quotes: ["这句原文里没有"] },
      { key: "personality", value: "不该覆盖", quotes: ["这药不对"] },
    ],
    core: {
      desires: [{ what: "撑住药铺", why: "父亲留下的", intensity: 8, quotes: ["这药不对"] }],
      fears: [],
      values: ["不欠人情"],
      contradictions: ["嘴硬心软"],
      redLines: ["不许碰药碾子"],
      selfImage: "靠自己",
      quotes: ["出门了"],
    },
    behaviors: { voice: ["短句"], emotion: [], interaction: [], quotes: ["你倒会挑"] },
    relationships: [{ targetName: "阿沅", relation: "熟人", address: "阿沅", quotes: ["阿沅笑道"] }],
    goals: ["守住药铺"],
    secrets: ["父亲留了信"],
    knowledge: { knows: ["药铺"], doesNotKnow: ["城南"], misbelieves: [] },
  };
  const card = applyCardResult(DRAFT, value, chapters);
  const identity = card.attributes.find((a) => a.key === "identity");
  assert.equal(identity.value, "药铺学徒");
  assert.equal(identity.evidence.length, 1);
  assert.ok(identity.confidence >= 0.5);
  assert.equal(identity.evidence[0].chapterIndex, 1);

  const appearance = card.attributes.find((a) => a.key === "appearance");
  assert.equal(appearance.evidence.length, 0);
  assert.equal(appearance.confidence, 0.15);
  assert.match(appearance.note, /未在原文定位/);

  const personality = card.attributes.find((a) => a.key === "personality");
  assert.equal(personality.value, "（待补全）", "locked field must not be overwritten");
  assert.equal(personality.locked, true);

  assert.equal(card.core.desires[0].what, "撑住药铺");
  assert.equal(card.core.desires[0].evidence.length, 1);
  assert.equal(card.behaviors.voice[0], "短句");
  assert.equal(card.relationships[0].targetName, "阿沅");
  assert.equal(card.relationships[0].evidence.length, 1);
  assert.deepEqual(card.goals, ["守住药铺"]);
  assert.equal(card.version, 2);
});

test("buildCardWithLlm parses the model JSON and degrades on bad output", async () => {
  const chapters = splitChapters(RAW);
  const good = {
    attributes: [{ key: "identity", value: "药铺学徒", quotes: ["这药不对"] }],
    core: { desires: [], fears: [], values: [], contradictions: [], redLines: [], selfImage: "", quotes: [] },
    behaviors: { voice: ["短句"], emotion: [], interaction: [], quotes: [] },
    relationships: [],
    goals: [],
    secrets: [],
    knowledge: { knows: [], doesNotKnow: [], misbelieves: [] },
  };
  const fakeLlm = {
    async *stream() {
      yield { type: "text-delta", index: 0, text: JSON.stringify(good) };
      yield { type: "finish", reason: { kind: "stop" } };
    },
  };
  const result = await buildCardWithLlm({
    llm: fakeLlm,
    selection: { provider: "fake", model: "fake" },
    workTitle: "测试书",
    name: "沈砚",
    chapters,
    draft: DRAFT,
  });
  assert.equal(result.degraded, false);
  assert.equal(result.card.attributes.find((a) => a.key === "identity").value, "药铺学徒");

  const badLlm = {
    async *stream() {
      yield { type: "text-delta", index: 0, text: "not json" };
      yield { type: "finish", reason: { kind: "stop" } };
    },
  };
  const bad = await buildCardWithLlm({
    llm: badLlm,
    selection: { provider: "fake", model: "fake" },
    workTitle: "测试书",
    name: "沈砚",
    chapters,
    draft: DRAFT,
  });
  assert.equal(bad.degraded, true);
  assert.equal(bad.card.version, DRAFT.version);
});
