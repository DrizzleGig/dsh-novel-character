import test from "node:test";
import assert from "node:assert/strict";
import { splitChapters } from "../lib/import/text.mjs";
import { applyCardResult, buildCardWithLlm, collectCharacterExcerpts } from "../lib/extract/card-builder.mjs";
import { formatCard } from "../lib/mind/prompt.mjs";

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
    behaviors: { voice: ["短句"], emotion: [], interaction: [], quotes: ["你倒会挑", "这药不对"] },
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
  assert.deepEqual(card.behaviors.evidence.map(e => e.quote), ["这药不对"]);
  assert.equal(card.relationships[0].targetName, "阿沅");
  assert.equal(card.relationships[0].evidence.length, 1);
  assert.deepEqual(card.goals, ["守住药铺"]);
  assert.equal(card.version, 2);
});

const yuan = { ...DRAFT, name: "阿沅", aliases: ["小沅"], voiceSamples: [] };
const identity = (quote, value = "在药铺辨药的人") => ({ key: "identity", value, quotes: [quote] });

test("an explicit speaker mismatch cannot replace the draft or reach the character prompt", () => {
  for (const line of [
    "沈砚说道：“这药不对。”", "沈砚：『这药不对。』", '沈砚低声说: "这药不对。"',
    "“这药不对。”沈砚答道。", "沈砚说：「阿沅，这药不对。」", "沈砚又说道：“这药不对。”",
  ]) {
    const chapters = [{ index: 1, text: line + "\n阿沅笑道：“你倒会挑。”" }];
    const card = applyCardResult(yuan, { attributes: [identity("这药不对")] }, chapters);
    assert.deepEqual(card.attributes, yuan.attributes, line);
    assert.doesNotMatch(formatCard(card), /在药铺辨药的人/);
  }
});

test("repeated lines resolve to the character or an alias and do not inflate confidence", () => {
  const chapters = [
    { index: 1, text: "沈砚说道：“这药不对。”\n阿沅看着他。" },
    { index: 2, text: "阿沅走进药铺。\n小沅低声说道：“这药不对。”" },
  ];
  const attr = { ...identity("这药不对"), quotes: ["这药不对", "“这药不对”", "这 药 不对"] };
  const result = applyCardResult(yuan, { attributes: [attr] }, chapters).attributes[0];
  assert.equal(result.evidence.length, 1);
  assert.equal(result.evidence[0].chapterIndex, 2);
  assert.equal(result.evidence[0].paragraphIndex, 1);
  assert.equal(result.confidence, 0.55);
});

test("an unlabeled echo and a coincidental occurrence outside the model excerpt cannot rescue a mismatch", async () => {
  const chapters = [{ index: 1, title: "药铺", text: [
    "沈砚答道：“这药不对。”", "“这药不对。”", "阿沅看着他。", "灯".repeat(2000), "阿沅说道：“这药不对。”",
  ].join("\n") }];
  const llm = { async *stream() {
    yield { type: "text-delta", text: JSON.stringify({attributes:[identity("这药不对")]}) };
  } };
  const built = await buildCardWithLlm({
    llm, selection:{provider:"fake",model:"fake"}, workTitle:"药铺", name:"阿沅", chapters, draft:yuan,
  });
  assert.equal(built.degraded, true);
  assert.match(built.reason, /说话人/);
  assert.deepEqual(built.card, yuan);
});

test("a named description and narration are usable without borrowing a bystander's voice", () => {
  const chapters = [{ index: 1, text: "沈砚说道：“阿沅是药铺的掌柜。”\n阿沅穿一袭青衫。" }];
  const card = applyCardResult(yuan, {
    attributes: [identity("阿沅是药铺的掌柜", "掌柜"), { key: "appearance", value: "青衫", quotes: ["穿一袭青衫"] }],
    behaviors: { voice: ["借来的口吻"], quotes: ["阿沅是药铺的掌柜"] },
  }, chapters);
  assert.equal(card.attributes[0].evidence.length, 1);
  assert.equal(card.attributes.find(a => a.key === "appearance").evidence.length, 1);
  assert.doesNotMatch(formatCard(card), /借来的口吻/);
});

test("mixed results keep verified quotes, drop conflicting fields and leave locked fields intact", () => {
  const other = ["这药不对"];
  const card = applyCardResult(yuan, {
    attributes: [{ ...identity("你倒会挑", "会挑药"), quotes: [...other, "你倒会挑"] },
      { key: "personality", value: "覆盖锁定", quotes: ["你倒会挑"] }],
    core: { selfImage: "错误自我", quotes: other,
      desires: [{ what: "错误心愿", quotes: other }], fears: [{ what: "怕挑错", quotes: ["你倒会挑"] }] },
    behaviors: { voice: ["错误口吻"], quotes: other },
    relationships: [{targetName: "沈砚", relation: "错误关系", quotes: other}],
  }, splitChapters(RAW));
  assert.deepEqual(card.attributes[0].evidence.map(e => e.quote), ["你倒会挑"]);
  assert.deepEqual(card.attributes[1], yuan.attributes[1]);
  assert.match(formatCard(card), /怕挑错/);
  assert.doesNotMatch(formatCard(card), /错误/);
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
