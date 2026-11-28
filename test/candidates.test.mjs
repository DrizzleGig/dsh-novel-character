import test from "node:test";
import assert from "node:assert/strict";
import { extractCandidates, isNameLike } from "../lib/extract/candidates.mjs";
import { splitChapters } from "../lib/import/text.mjs";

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

test("extractCandidates finds names from dialogue attribution", () => {
  const chapters = splitChapters(RAW);
  const candidates = extractCandidates(chapters);
  const names = candidates.map((c) => c.name);
  assert.ok(names.includes("沈砚"), `expected 沈砚 in ${names}`);
  assert.ok(names.includes("阿沅"), `expected 阿沅 in ${names}`);
  const shen = candidates.find((c) => c.name === "沈砚");
  assert.ok(shen.count >= 2);
  assert.equal(shen.firstChapterIndex, 1);
});

test("dialogue attribution handles a comma after a gesture modifier", () => {
  const raw = ["第一章 一", "", "沈砚微微一笑，说道：“一。”", "阿沅眨了眨眼，说道：“二。”"].join("\n");
  const names = extractCandidates(splitChapters(raw), { minCount: 1 }).map((item) => item.name).sort();
  assert.deepEqual(names, ["沈砚", "阿沅"].sort());
});

test("candidate samples keep their real chapter position for evidence", () => {
  const raw = ["第一章 一", "", "沈砚说道：“一。”", "第二章 二", "", "沈砚说道：“二。”"].join("\n");
  const candidate = extractCandidates(splitChapters(raw)).find((item) => item.name === "沈砚");
  assert.ok(candidate);
  assert.deepEqual(candidate.sampleRefs.map((ref) => ref.chapterIndex), [1, 2]);
  assert.deepEqual(candidate.sampleRefs.map((ref) => ref.chapterId), ["c0001", "c0002"]);
});

test("isNameLike rejects pronouns and verb-like fragments", () => {
  assert.equal(isNameLike("沈砚"), true);
  assert.equal(isNameLike("他们"), false);
  assert.equal(isNameLike("说道"), false);
  assert.equal(isNameLike("他说道"), false);
  assert.equal(isNameLike("一边"), false);
  assert.equal(isNameLike("没好气的"), false);
  assert.equal(isNameLike("陈微"), true);
  assert.equal(isNameLike("连城璧"), true);
  assert.equal(isNameLike("于吉"), true);
});

test("extractCandidates strips speech modifiers and rejects adverbial fragments", () => {
  const raw = [
    "唐三微笑道：“你好。”",
    "唐三苦笑道：“不必。”",
    "一边说道：“走吧。”",
    "没好气的道：“随你。”",
    "小舞说道：“等等。”",
    "戴沐白说道：“出发。”",
    "唐三淡然道：“不急。”",
    "唐三正色道：“听我说。”",
  ].join("\n");
  const names = extractCandidates(splitChapters(raw)).map((c) => c.name);
  assert.deepEqual(names.sort(), ["唐三", "戴沐白", "小舞"].sort());
  assert.equal(names.includes("一边"), false);
  assert.equal(names.includes("没好气的"), false);
  assert.equal(names.includes("唐三微"), false);
  assert.equal(names.includes("唐三苦"), false);
});

test("a longer real name is not deleted just because a shorter name is frequent", () => {
  const raw = [
    "第一章 一", "", "唐三说道：“一。”", "唐三说道：“二。”", "唐三藏说道：“三。”",
    "第二章 二", "", "唐三藏说道：“四。”", "唐三说道：“五。”", "唐三说道：“六。”",
    "第三章 三", "", "唐三说道：“七。”", "唐三说道：“八。”", "雨夜的路很长。".repeat(300),
  ].join("\n");
  const names = extractCandidates(splitChapters(raw), { minCount: 1 }).map((item) => item.name);
  assert.ok(names.includes("唐三"));
  assert.ok(names.includes("唐三藏"));
});

test("dialogue-only real names survive unrelated long text", () => {
  const raw = [
    "第一章 一", "", "沈砚说道：“一。”", "沈砚问道：“二。”",
    "第二章 二", "", "连城璧说道：“三。”", "连城璧说道：“四。”",
    "第三章 三", "", "雨夜的路很长。".repeat(300),
  ].join("\n");
  const names = extractCandidates(splitChapters(raw), { minCount: 1 }).map((item) => item.name);
  assert.ok(names.includes("沈砚"));
  assert.ok(names.includes("连城璧"));
});

test("standalone-name filter removes verb fragments on a full book", () => {
  const raw = [
    "第一章 一", "", "唐三失笑道：“一。”", "唐三反问道：“二。”", "沉声喝道：“三。”", "听唐三说道：“四。”",
    "第二章 二", "", "唐三，转身就走。",
    "第三章 三", "", "唐三说道：“五。”",
    "第四章 四", "", "雨夜的路很长。".repeat(300),
  ].join("\n");
  const names = extractCandidates(splitChapters(raw)).map((c) => c.name);
  assert.ok(names.includes("唐三"));
  for (const bad of ["唐三失", "唐三反", "沉声喝", "听唐三"]) assert.equal(names.includes(bad), false);
});
