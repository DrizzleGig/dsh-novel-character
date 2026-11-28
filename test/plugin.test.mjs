import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { apply } from "../index.js";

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

test("host plugin registers tools and can import/chat with a fake model", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-char-plugin-"));
  try {
    const registered = [];
    const ctx = {
      tools: { register: (definition) => (registered.push(definition), () => undefined) },
      effect: (fn) => fn(),
      llm: null,
      agentDefaultModel: { currentSelection: () => ({ provider: "fake", model: "fake" }) },
    };
    apply(ctx);
    assert.ok(registered.length >= 8);
    const byName = Object.fromEntries(registered.map((tool) => [tool.name, tool]));
    assert.ok(byName.character_import);
    assert.ok(byName.character_chat);

    const imported = await byName.character_import.execute(
      { dir, title: "山月记", text: RAW },
      {},
      { agent: null },
    );
    assert.equal(imported.error, undefined);
    assert.equal(imported.chapterCount, 2);

    const card = await byName.character_create_card.execute(
      { dir, workId: imported.workId, name: "沈砚" },
      {},
      { agent: null },
    );
    assert.equal(card.error, undefined);
    assert.ok(card.characterId);

    const started = await byName.character_start.execute(
      { dir, workId: imported.workId, characterId: card.characterId },
      {},
      { agent: null },
    );
    assert.equal(started.error, undefined);

    const opening = await byName.character_opening.execute(
      { dir, sessionId: started.sessionId },
      {},
      { agent: null },
    );
    assert.equal(opening.error, undefined);
    assert.ok(opening.text);

    const chat = await byName.character_chat.execute(
      { dir, sessionId: started.sessionId, message: "你在想什么？" },
      {},
      { agent: null },
    );
    assert.equal(chat.error, undefined);
    assert.ok(chat.reply);

    const status = await byName.character_status.execute(
      { dir, sessionId: started.sessionId },
      {},
      { agent: null },
    );
    assert.equal(status.error, undefined);
    assert.ok(status.state);
    assert.ok(status.recentTurns.length >= 3);

    await byName.character_reset.execute(
      { dir, sessionId: started.sessionId, mode: "dialogue" },
      {},
      { agent: null },
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
