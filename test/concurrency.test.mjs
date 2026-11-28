import assert from "node:assert/strict";
import { appendFile, mkdir, mkdtemp, rm, stat, symlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { CharacterService } from "../lib/character-service.mjs";
import { CharacterStore } from "../lib/store.mjs";
import { fallbackMind } from "../lib/mind/engine.mjs";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const sample = [
  "第一章 药铺",
  "",
  "沈砚说道：“这药不对。”",
  "阿沅笑道：“你倒会挑。”",
  "沈砚问道：“你爹呢？”",
  "阿沅答道：“出门了。”",
  "",
  "第二章 夜行",
  "",
  "阿沅说道：“走吧。”",
  "沈砚道：“你先。”",
].join("\n");

const makeEngine = () => {
  let replies = 0;
  return {
    selection: { provider: "fake", model: "fake" },
    async appraise(input) {
      await wait(10);
      return fallbackMind(input);
    },
    async reply() {
      await wait(10);
      replies += 1;
      return { text: `回复-${replies}`, usage: null };
    },
    async reflect() {
      return { value: null, usage: null };
    },
  };
};

test("concurrent chats on one session serialize instead of losing turns", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-concurrency-"));
  try {
    const store = new CharacterStore(dir);
    const service = new CharacterService({ store });
    const imported = await service.importText({ title: "并发", text: sample });
    const card = await service.createCard({ workId: imported.work.workId, name: "沈砚" });
    const meta = await service.startSession({ workId: imported.work.workId, characterId: card.characterId });
    const engine = makeEngine();

    await Promise.all([
      service.chat({ sessionId: meta.sessionId, message: "第一句", engine }),
      service.chat({ sessionId: meta.sessionId, message: "第二句", engine }),
    ]);

    const current = await store.getSession(meta.sessionId);
    assert.equal(current.turnCount, 4);
    const { turns, badLines } = await store.readTurns(meta.sessionId);
    assert.equal(badLines, 0);
    assert.deepEqual(turns.filter((t) => t.role === "user").map((t) => t.text), ["第一句", "第二句"]);
    assert.deepEqual(turns.filter((t) => t.role === "assistant").map((t) => t.text), ["回复-1", "回复-2"]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("cancelling a chat does not persist a completed-but-cancelled turn", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-cancel-"));
  try {
    const store = new CharacterStore(dir);
    const service = new CharacterService({ store });
    const imported = await service.importText({ title: "取消", text: sample });
    const card = await service.createCard({ workId: imported.work.workId, name: "沈砚" });
    const meta = await service.startSession({ workId: imported.work.workId, characterId: card.characterId });
    const engine = {
      selection: { provider: "fake", model: "fake" },
      async appraise(input) { return fallbackMind(input); },
      async reply() {
        await wait(80);
        return { text: "其实已经生成好了", usage: null };
      },
      async reflect() { return { value: null, usage: null }; },
    };
    const controller = new AbortController();
    const pending = service.chat({ sessionId: meta.sessionId, message: "你会留下吗？", engine, signal: controller.signal });
    setTimeout(() => controller.abort(), 20);
    await assert.rejects(() => pending, /取消/);
    assert.equal((await store.getSession(meta.sessionId)).turnCount, 0);
    assert.equal((await store.readTurns(meta.sessionId)).turns.length, 0);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("a corrupt JSONL line is reported and later chats still work", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-crash-"));
  try {
    const store = new CharacterStore(dir);
    const service = new CharacterService({ store });
    const imported = await service.importText({ title: "崩溃", text: sample });
    const card = await service.createCard({ workId: imported.work.workId, name: "沈砚" });
    const meta = await service.startSession({ workId: imported.work.workId, characterId: card.characterId });
    await appendFile(store.p("sessions", meta.sessionId, "turns.jsonl"), "{broken json\n", "utf8");

    const before = await store.readTurns(meta.sessionId);
    assert.equal(before.badLines, 1);
    await service.chat({ sessionId: meta.sessionId, message: "还在吗？", engine: makeEngine() });
    const after = await store.readTurns(meta.sessionId);
    assert.equal(after.turns.length, 2);
    assert.equal(after.badLines, 1);
    assert.equal((await store.getSession(meta.sessionId)).turnCount, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("store path guard rejects escaping the character root", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-path-"));
  try {
    const store = new CharacterStore(dir);
    await store.init();
    assert.throws(() => store.p("..", "outside.txt"), /路径|越界|outside/);
    assert.throws(() => store.p("characters", "..", "..", "x"), /路径|越界|outside/);
    const outside = path.join(dir, "outside.txt");
    await stat(dir).catch(() => undefined);
    assert.throws(() => store.p(outside), /路径|越界|outside/);
    const linkRoot = store.p("characters");
    await mkdir(linkRoot, { recursive: true });
    const outsideDir = path.join(dir, "outside-dir");
    await mkdir(outsideDir, { recursive: true });
    try {
      await symlink(outsideDir, path.join(linkRoot, "link"), "junction");
      assert.throws(() => store.p("characters", "link", "x.txt"), /符号链接|路径/);
    } catch (error) {
      if (!/privilege|EPERM|EACCES/i.test(String(error?.message ?? error))) throw error;
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
