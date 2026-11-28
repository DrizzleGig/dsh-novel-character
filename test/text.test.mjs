import test from "node:test";
import assert from "node:assert/strict";
import { decodeText, splitChapters, isChapterHeading } from "../lib/import/text.mjs";

test("decodeText detects UTF-8 and GB18030", () => {
  const utf8 = new TextEncoder().encode("第一章 风起\n\n沈砚说道：“走吧。”");
  assert.equal(decodeText(utf8).text, "第一章 风起\n\n沈砚说道：“走吧。”");

  // "你好" in GB18030
  const gb = Uint8Array.from([0xc4, 0xe3, 0xba, 0xc3]);
  const decoded = decodeText(gb);
  assert.equal(decoded.text, "你好");
  assert.equal(decoded.encoding, "gb18030");
});

test("isChapterHeading accepts common Chinese and English headings", () => {
  assert.equal(isChapterHeading("第一章 风起"), true);
  assert.equal(isChapterHeading("第 12 回 夜行"), true);
  assert.equal(isChapterHeading("Chapter 3 The Door"), true);
  assert.equal(isChapterHeading("序章"), true);
  assert.equal(isChapterHeading("他说道：“第一章不是这样写的。”"), false);
});

test("splitChapters uses headings when present", () => {
  const raw = [
    "第一章 风起",
    "",
    "沈砚站在药铺门口。",
    "",
    "第二章 夜行",
    "",
    "阿沅提着灯。",
    "",
    "第三章 归途",
    "",
    "天亮了。",
  ].join("\n");
  const chapters = splitChapters(raw);
  assert.equal(chapters.length, 3);
  assert.equal(chapters[0].title, "第一章 风起");
  assert.equal(chapters[1].title, "第二章 夜行");
  assert.equal(chapters[2].index, 3);
  assert.match(chapters[0].text, /沈砚/);
});

test("splitChapters falls back to blocks when there are no headings", () => {
  const raw = Array.from(
    { length: 100 },
    (_, i) => `第${i + 1}段。这里有一些文字，用来测试按长度切分，没有章节标题时也能读。`,
  ).join("\n\n");
  const chapters = splitChapters(raw, { targetChars: 1200 });
  assert.ok(chapters.length >= 2);
  assert.match(chapters[0].title, /第 1 节/);
});
