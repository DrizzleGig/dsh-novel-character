import assert from "node:assert/strict";
import test from "node:test";
import {
  matchCharacters,
  normalizeName,
  parseBaiduImages,
  parseBangumiCharacters,
  parseBingImages,
  scoreName,
  searchWebImages,
} from "../lib/avatar-sources.mjs";

test("avatar source parsers keep candidate metadata", () => {
  const bangumi = parseBangumiCharacters([
    { id: 12, name: "唐三", relation: "主角", images: { large: "https://img.example/tang.jpg" } },
  ]);
  assert.equal(bangumi[0].sourceId, "12");
  assert.equal(bangumi[0].name, "唐三");
  assert.equal(bangumi[0].imageUrl, "https://img.example/tang.jpg");

  const baidu = parseBaiduImages({ data: [{ middleURL: "https://img.example/a.jpg", thumbURL: "https://img.example/a-thumb.jpg", fromPageTitleEnc: "A" }] });
  assert.equal(baidu[0].source, "baidu");
  assert.equal(baidu[0].thumbUrl, "https://img.example/a-thumb.jpg");

  const bing = parseBingImages('<a murl&quot;:&quot;https://img.example/b.jpg?w=500&amp;token=abc&quot; turl&quot;:&quot;https://img.example/b-thumb.jpg&quot;></a>');
  assert.equal(bing[0].imageUrl, "https://img.example/b.jpg?w=500&token=abc");
  assert.equal(bing[0].thumbUrl, "https://img.example/b-thumb.jpg");
});

test("avatar name matching handles aliases and normalization", () => {
  assert.equal(normalizeName(" 唐 三 "), "唐三");
  assert.ok(scoreName("唐三", "唐三") > 0.9);
  const local = [{ id: "ch1", name: "唐三", aliases: [] }];
  const source = [{ sourceId: "s1", name: "唐三", aliases: [] }, { sourceId: "s2", name: "小舞", aliases: [] }];
  const matched = matchCharacters(local, source);
  assert.equal(matched[0].characterId, "ch1");
  assert.equal(matched[0].candidates[0].sourceId, "s1");
});

test("web image search parses Baidu JSON through an injected fetch", async () => {
  const fetchImpl = async () => new Response(JSON.stringify({
    data: [{ middleURL: "https://img.example/a.jpg", thumbURL: "https://img.example/a-thumb.jpg", fromPageTitleEnc: "A" }],
  }), { status: 200, headers: { "content-type": "application/json" } });
  const result = await searchWebImages("唐三", { engine: "baidu", fetchImpl });
  assert.equal(result.ok, true);
  assert.equal(result.images.length, 1);
  assert.equal(result.images[0].imageUrl, "https://img.example/a.jpg");
});
