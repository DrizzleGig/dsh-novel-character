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

test("isNameLike rejects pronouns and verb-like fragments", () => {
  assert.equal(isNameLike("沈砚"), true);
  assert.equal(isNameLike("他们"), false);
  assert.equal(isNameLike("说道"), false);
  assert.equal(isNameLike("他说道"), false);
});
