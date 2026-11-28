import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { CharacterStore } from "../lib/store.mjs";
import { CharacterService } from "../lib/character-service.mjs";

const makeCard = (overrides = {}) => ({
  schemaVersion: 1,
  characterId: "ch_rev",
  workId: "wk_rev",
  name: "沈砚",
  aliases: [],
  core: { desires: [], fears: [], values: [], contradictions: [], redLines: [], selfImage: "", attachments: [], secrets: [] },
  attributes: [{ key: "identity", value: "药铺里的人", evidence: [], confidence: 0.5, locked: false }],
  behaviors: { voice: [], emotion: [], interaction: [], evidence: [], confidence: 0.3 },
  relationships: [],
  goals: [],
  secrets: [],
  knowledge: { boundary: { mode: "reader", chapterId: "c0001", chapterIndex: 1 }, knows: [], doesNotKnow: [], misbelieves: [] },
  voiceSamples: [],
  version: 1,
  lockedFields: [],
  ...overrides,
});

test("saveCard appends immutable revisions and keeps card.json as head projection", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-card-rev-"));
  try {
    const store = new CharacterStore(dir);
    const first = await store.saveCard(makeCard());
    assert.equal(first.revision, 1);
    assert.equal((await store.getCardHead("ch_rev")).headRevision, 1);

    const second = await store.saveCard(makeCard({ attributes: [{ key: "identity", value: "改过", evidence: [], confidence: 0.9, locked: false }] }));
    assert.equal(second.revision, 2);
    assert.equal((await store.getCardHead("ch_rev")).headRevision, 2);

    const at1 = await store.getCardRevision("ch_rev", 1);
    assert.equal(at1.revision, 1);
    assert.equal(at1.attributes[0].value, "药铺里的人");
    const head = await store.getCard("ch_rev");
    assert.equal(head.revision, 2);
    assert.equal(head.attributes[0].value, "改过");

    const projection = JSON.parse(await readFile(store.p("characters", "ch_rev", "card.json"), "utf8"));
    assert.equal(projection.revision, 2);
    assert.equal(projection.attributes[0].value, "改过");

    await writeFile(store.p("characters", "ch_rev", "card.json"), JSON.stringify(await store.getCardRevision("ch_rev", 1)), "utf8");
    await store.getCard("ch_rev");
    const repaired = JSON.parse(await readFile(store.p("characters", "ch_rev", "card.json"), "utf8"));
    assert.equal(repaired.revision, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("concurrent saveCard calls append distinct revisions", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-card-race-"));
  try {
    const store = new CharacterStore(dir);
    const base = makeCard();
    await Promise.all([
      store.saveCard(base),
      store.saveCard({ ...base, attributes: [{ key: "identity", value: "并发 B", evidence: [], confidence: 0.9, locked: false }] }),
    ]);
    assert.equal((await store.getCardHead("ch_rev")).headRevision, 2);
    assert.equal((await store.getCardRevision("ch_rev", 1)).revision, 1);
    assert.equal((await store.getCardRevision("ch_rev", 2)).revision, 2);
    assert.equal((await store.getCard("ch_rev")).revision, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("legacy card.json migrates to revision 1 and remains readable", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-card-migrate-"));
  try {
    const store = new CharacterStore(dir);
    await store.init();
    const legacy = makeCard({ schemaVersion: 1, createdAt: "2026-11-28T00:00:00.000Z" });
    await mkdir(store.p("characters", "ch_rev"), { recursive: true });
    await writeFile(store.p("characters", "ch_rev", "card.json"), `\uFEFF${JSON.stringify(legacy)}`, "utf8");

    const read = await store.getCard("ch_rev");
    assert.equal(read.revision, 1);
    assert.equal(read.attributes[0].value, "药铺里的人");
    assert.equal((await store.getCardHead("ch_rev")).headRevision, 1);
    assert.equal((await store.getCardRevision("ch_rev", 1)).revision, 1);

    const second = await store.saveCard(read);
    assert.equal(second.revision, 2);
    assert.equal((await store.getCardRevision("ch_rev", 1)).attributes[0].value, "药铺里的人");
    await assert.rejects(() => store.getCardRevision("ch_rev", 0), /修订号无效/);
    await assert.rejects(() => store.getCardRevision("ch_rev", 99), /修订不存在/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("session pins a card revision and later card edits do not change it", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-card-pin-"));
  try {
    const store = new CharacterStore(dir);
    const first = await store.saveCard(makeCard());
    const meta = await store.createSession({
      characterId: "ch_rev",
      workId: "wk_rev",
      cardRevision: first.revision,
      boundary: { mode: "reader", chapterIndex: 1 },
    });
    await store.saveCard(makeCard({ attributes: [{ key: "identity", value: "新版", evidence: [], confidence: 0.9, locked: false }] }));
    assert.equal((await store.getSession(meta.sessionId)).cardRevision, 1);
    assert.equal((await store.getCardRevision("ch_rev", 1)).attributes[0].value, "药铺里的人");
    assert.equal((await store.getCard("ch_rev")).attributes[0].value, "新版");
    const service = new CharacterService({ store });
    assert.equal((await service.cardForSession(await store.getSession(meta.sessionId))).revision, 1);
    const legacySession = { characterId: "ch_rev", cardRevision: undefined };
    assert.equal((await service.cardForSession(legacySession)).revision, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
