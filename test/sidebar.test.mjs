import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import test from "node:test";
import vm from "node:vm";
import { CharacterStore } from "../lib/store.mjs";
import { CharacterService } from "../lib/character-service.mjs";
import { FakeMindEngine } from "../lib/mind/engine.mjs";
import { DESCRIPTORS } from "../lib/remote-contract.js";

async function setup(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "character-sidebar-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const store = new CharacterStore(dir);
  const engine = new FakeMindEngine();
  const service = new CharacterService({ store, engine });
  const { work: { workId } } = await service.importText({
    title: "灯下",
    text: "第一章 夜雨\n沈砚说道：“雨要停了。”\n沈砚问道：“你是谁？”\n第二章 天明\n沈砚道：“是你啊。”",
  });
  const { characterId } = await service.createCard({ workId, name: "沈砚" });
  const begin = async () => {
    const { sessionId } = await service.startSession({ workId, characterId });
    return { workId, characterId, chatSessionId: sessionId };
  };
  return { store, service, begin };
}

test("reopening a saved chat restores only text and roles without creating an opening or a session", async t => {
  const { store, service, begin } = await setup(t);
  const input = await begin();
  const sessionId = input.chatSessionId;
  await service.opening(sessionId);
  await service.chat({ sessionId, message: "第一封信" });
  const before = await store.listSessions();
  const reopened = new CharacterService({ store: new CharacterStore(store.workspaceDir) });
  const result = await reopened.readConversation(input);
  assert.deepEqual(result.messages.map(m => m.role), ["assistant", "user", "assistant"]);
  assert.equal(result.messages[1].text, "第一封信");
  assert.deepEqual(Object.keys(result.messages[2]).sort(), ["role", "text"]);
  assert.equal(result.omitted, false);
  assert.deepEqual(await store.listSessions(), before);
  await assert.rejects(reopened.readConversation({ ...input, characterId: "ch_wrong" }), /不匹配/);
  await assert.rejects(reopened.readConversation({ ...input, workId: "wk_wrong" }), /不匹配/);
  await assert.rejects(reopened.readConversation({ ...input, chatSessionId: "../other" }), /标识无效/);
});

test("resuming after a lower chapter or forgetting does not show earlier epochs", async t => {
  const { service, store, begin } = await setup(t);
  const input = await begin();
  const other = await begin();
  const sessionId = input.chatSessionId;
  await service.chat({ sessionId, message: "第二章才知道的事" });
  await service.updateSessionBoundary(sessionId, { chapterIndex: 1 });
  await service.chat({ sessionId, message: "这雨什么时候停？" });
  const low = await service.readConversation(input);
  assert.equal(low.boundary.characterAt, 1);
  assert.equal(low.messages.length, 2);
  assert.equal(low.messages[0].text, "这雨什么时候停？");
  assert.equal(low.omitted, true);
  await service.resetSession(other.chatSessionId, "forget");
  assert.equal((await service.readConversation(input)).messages.length, 0);
  assert.equal((await store.readTurns(sessionId)).turns.length, 4);
});

test("recent transcript is capped, supports legacy turns and follows dialogue reset", async t => {
  const { service, store, begin } = await setup(t);
  const input = await begin();
  await store.appendTurns(input.chatSessionId, Array.from({ length: 63 }, (_, i) => ({
    role: i % 2 ? "user" : "assistant", text: String(i),
  })));
  const result = await service.readConversation(input);
  assert.equal(result.messages.length, 60);
  assert.equal(result.messages[0].text, "3");
  assert.equal(result.omitted, true);
  await service.resetSession(input.chatSessionId, "dialogue");
  assert.deepEqual((await service.readConversation(input)).messages, []);
});

test("DSH tab and launcher agree, remote descriptors match and session changes remount the panel", async () => {
  let plugin, contract, tab, opened;
  const slots = new Map();
  const React = { createElement: (type, props) => ({ type, props }), useState: v => [v, () => {}] };
  const loader = { load({ factory }) { plugin = factory(() => React); } };
  vm.runInNewContext(await readFile(new URL("../client.js", import.meta.url), "utf8"),
    { window: { __ModuleLoader__: loader } });
  const services = {
    "remote.characterPanel": {},
    sidebarRightTabs: { register(entry) { tab = entry; } },
    sidebarRight: { openTab(kind) { opened = kind; } },
  };
  const ctx = {
    remote: { async $mount(value) { contract = value; } },
    get: name => services[name],
    effect: fn => fn(),
    inject: (_, fn) => fn(ctx),
    slots: { inject: (_, fn) => fn(), register: (a, component) => slots.set(a.name, { ...a, component }) },
  };
  await plugin.apply(ctx);
  assert.deepEqual(JSON.parse(JSON.stringify(contract.descriptors)), JSON.parse(JSON.stringify(DESCRIPTORS)));
  const body = slots.get("sidebar.right.pane.tab");
  const launcher = slots.get("conversation.session.header.utilities");
  await launcher.component(launcher.inject()).props.onClick();
  assert.equal(opened, tab.kind);
  assert.equal(body.key, tab.id);
  assert.equal(body.component(body.inject("session-A")).props.key, "session-A");
  assert.equal(body.component(body.inject("session-B")).props.key, "session-B");
});
