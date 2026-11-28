import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { chapterIndexOf, effectiveChapterIndex, normalizeBoundary, projectCardForBoundary } from "../lib/mind/boundary.mjs";
import { CharacterStore } from "../lib/store.mjs";
import { CharacterService } from "../lib/character-service.mjs";
import { FakeMindEngine } from "../lib/mind/engine.mjs";

test("normalizeBoundary fills reader/character/learned positions from legacy chapterIndex", () => {
  const boundary = normalizeBoundary({ mode: "reader", chapterIndex: 3 });
  assert.equal(boundary.readerThrough, 3);
  assert.equal(boundary.characterAt, 3);
  assert.equal(boundary.learnedAt, 3);
  assert.equal(boundary.chapterIndex, 3);
});

test("effectiveChapterIndex takes the earlier of reader and character positions", () => {
  assert.equal(effectiveChapterIndex({ mode: "reader", readerThrough: 8, characterAt: 2 }), 2);
  assert.equal(effectiveChapterIndex({ mode: "reader", readerThrough: 2, characterAt: 8 }), 2);
  assert.equal(effectiveChapterIndex({ mode: "author", readerThrough: 2, characterAt: 2 }, 8), 8);
  assert.equal(effectiveChapterIndex({ mode: "reader", readerThrough: 3, characterAt: 3 }, 8), 3);
});

test("projectCardForBoundary drops future evidence, voice samples and core items", () => {
  const card = {
    name: "沈砚",
    attributes: [
      { key: "identity", value: "药铺里的人", evidence: [{ chapterIndex: 1, quote: "药铺" }], confidence: 0.8 },
      { key: "mixed", value: "由前文和后文共同推断", evidence: [{ chapterIndex: 1 }, { chapterIndex: 3 }], confidence: 0.8 },
      { key: "secret", value: "后文才揭晓", evidence: [{ chapterIndex: 3, quote: "秘密" }], confidence: 0.8 },
    ],
    core: {
      desires: [
        { what: "现在", evidence: [{ chapterIndex: 1 }] },
        { what: "混合", evidence: [{ chapterIndex: 1 }, { chapterIndex: 3 }] },
        { what: "以后", evidence: [{ chapterIndex: 3 }] },
      ],
      values: ["不欠人情"],
    },
    voiceSamples: [
      { text: "你倒会挑。", chapterId: "c0001" },
      { text: "后文台词", chapterId: "c0003" },
    ],
    behaviors: { voice: ["后文才有的说话方式"], evidence: [{ chapterIndex: 3 }] },
    knowledge: { boundary: { chapterIndex: 1 } },
  };
  const boundary = normalizeBoundary({ mode: "reader", readerThrough: 3, characterAt: 1 });
  const projected = projectCardForBoundary(card, boundary);
  assert.deepEqual(projected.attributes.map((a) => a.key), ["identity"]);
  assert.deepEqual(projected.core.desires.map((d) => d.what), ["现在"]);
  assert.deepEqual(projected.core.values, []);
  assert.deepEqual(projected.voiceSamples.map((s) => s.text), ["你倒会挑。"]);
  assert.deepEqual(projected.behaviors.voice, []);
  assert.equal(projected.knowledge.boundary.readerThrough, 1);
  assert.equal(card.attributes.length, 3, "source card must not be mutated");

  const withinBoundary = {
    ...card,
    source: { evidenceChapterIndex: 1 },
    core: { ...card.core, values: ["不欠人情"] },
    goals: ["把药铺开下去"],
    secrets: ["信的事"],
    relationships: [{ targetName: "阿沅", relation: "熟识" }],
    behaviors: { voice: ["话短"], evidence: [{ chapterIndex: 1 }] },
  };
  const safe = projectCardForBoundary(withinBoundary, boundary);
  assert.deepEqual(safe.core.values, ["不欠人情"]);
  assert.deepEqual(safe.goals, ["把药铺开下去"]);
  assert.deepEqual(safe.secrets, ["信的事"]);
  assert.equal(safe.relationships.length, 1);
  assert.deepEqual(safe.behaviors.voice, ["话短"]);

  const beyondBoundary = { ...withinBoundary, source: { evidenceChapterIndex: 5 } };
  const unsafe = projectCardForBoundary(beyondBoundary, boundary);
  assert.deepEqual(unsafe.core.values, []);
  assert.deepEqual(unsafe.goals, []);
  assert.deepEqual(unsafe.secrets, []);
  assert.deepEqual(unsafe.relationships, []);

  const clamped = projectCardForBoundary(
    { attributes: [{ key: "future", evidence: [{ chapterIndex: 6 }] }, { key: "invalid", evidence: [{ chapterId: "nope" }] }] },
    { mode: "reader", readerThrough: 99, characterAt: 99 },
    5,
  );
  assert.deepEqual(clamped.attributes, []);
});

test("author mode keeps the whole card and chapterIndexOf parses cNNNN", () => {
  const card = { attributes: [{ key: "a", evidence: [{ chapterIndex: 9 }] }], voiceSamples: [{ text: "x", chapterId: "c0009" }] };
  assert.equal(projectCardForBoundary(card, { mode: "author" }), card);
  assert.equal(chapterIndexOf("c0012"), 12);
  assert.equal(chapterIndexOf("bad"), null);
});

test("startSession defaults to all imported chapters and supports boundary changes", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-boundary-range-"));
  try {
    const store = new CharacterStore(dir);
    const service = new CharacterService({ store });
    const text = [
      "第一章 药铺", "", "沈砚说道：“一。”",
      "第二章 夜行", "", "沈砚说道：“二。”",
      "第三章 城南", "", "沈砚说道：“三。”",
    ].join("\n");
    const imported = await service.importText({ title: "范围", text });
    const card = await service.createCard({ workId: imported.work.workId, name: "沈砚" });
    const meta = await service.startSession({ workId: imported.work.workId, characterId: card.characterId });
    assert.equal(meta.boundary.readerThrough, 3);
    assert.equal(meta.boundary.characterAt, 3);
    const low = await service.updateSessionBoundary(meta.sessionId, { chapterIndex: 1 });
    assert.equal(low.boundary.characterAt, 1);
    assert.equal(low.boundary.readerThrough, 3);
    assert.equal(low.contextEpoch, 2);
    const high = await service.updateSessionBoundary(meta.sessionId, { chapterIndex: 99 });
    assert.equal(high.boundary.characterAt, 3);
    assert.equal(high.boundary.readerThrough, 3);
    assert.equal(high.contextEpoch, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("lowering the character boundary starts a new context epoch", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-boundary-epoch-"));
  try {
    const store = new CharacterStore(dir);
    const service = new CharacterService({ store, engine: new FakeMindEngine({ replies: ["一。", "二。"] }) });
    const text = [
      "第一章 一", "", "沈砚说道：“一。”",
      "第二章 二", "", "沈砚说道：“二。”",
      "第三章 三", "", "沈砚说道：“三。”",
    ].join("\n");
    const imported = await service.importText({ title: "epoch", text });
    const card = await service.createCard({ workId: imported.work.workId, name: "沈砚" });
    await store.saveCharacterMemory(card.characterId, {
      schemaVersion: 1,
      characterId: card.characterId,
      summary: "第三章才知道的事",
      episodes: [
        { text: "第三章：钥匙在井底", chapterIndex: 3, importance: 5 },
        { text: "第一章：药铺开门", chapterIndex: 1, importance: 3 },
      ],
      offlineLife: [],
    });
    const meta = await service.startSession({
      workId: imported.work.workId,
      characterId: card.characterId,
      boundary: { mode: "reader", readerThrough: 3, characterAt: 1 },
    });
    const seeded = await store.getMemory(meta.sessionId);
    assert.equal(seeded.summary, "");
    assert.deepEqual(seeded.episodes.map((item) => item.text), ["第一章：药铺开门"]);
    assert.equal(seeded.episodes[0].epoch, 1);
    await service.updateSessionBoundary(meta.sessionId, { chapterIndex: 3 });
    await store.saveMemory(meta.sessionId, {
      schemaVersion: 1,
      sessionId: meta.sessionId,
      summary: "旧摘要",
      episodes: [{ text: "钥匙在井底", importance: 5, epoch: 1 }],
      offlineLife: [],
    });
    await service.chat({ sessionId: meta.sessionId, message: "先说一句。" });
    const lowered = await service.updateSessionBoundary(meta.sessionId, { chapterIndex: 1 });
    assert.equal(lowered.contextEpoch, 2);
    const cleared = await store.getMemory(meta.sessionId);
    assert.deepEqual(cleared.episodes, []);
    assert.deepEqual(cleared.offlineLife, []);
    await service.chat({ sessionId: meta.sessionId, message: "重新开始。" });
    const { turns } = await store.readTurns(meta.sessionId);
    assert.equal(turns.length, 4);
    assert.equal(turns[0].epoch, 1);
    assert.equal(turns[2].epoch, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
