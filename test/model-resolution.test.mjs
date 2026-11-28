import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { CharacterService } from "../lib/character-service.mjs";
import { MindEngine, resolveModel } from "../lib/mind/engine.mjs";
import { REMOTE_INJECT, TOOL_INJECT } from "../lib/inject.mjs";

const SELECTION = {
  provider: "deepseek-account",
  model: "deepseek-flash",
  reasoningEffort: "high",
};

/**
 * Mimic the cordis 4.x context proxy:
 * - a service declared in `inject` resolves as a property;
 * - reading an undeclared service throws inside the property getter, so
 *   optional chaining cannot turn it into undefined;
 * - ctx.get(name) reads a service without the inject requirement.
 * @param {{ inject?: string[]; services?: Record<string, any>; get?: (name: string) => any }} [options]
 */
function cordisLikeCtx({ inject = [], services = {}, get = (name) => services[name] } = {}) {
  const base = {
    get(name) {
      return get(name);
    },
  };
  return new Proxy(base, {
    get(target, prop, receiver) {
      if (Reflect.has(target, prop)) return Reflect.get(target, prop, receiver);
      if (!inject.includes(prop)) {
        throw new Error(`cannot get property "${String(prop)}" without inject`);
      }
      return services[prop];
    },
    has(target, prop) {
      return Reflect.has(target, prop) || inject.includes(prop);
    },
  });
}

test("remote keeps the model default optional so the panel can still mount", () => {
  for (const name of ["agents", "workingDirectory", "typert", "llm"]) {
    assert.ok(REMOTE_INJECT.includes(name), `remote inject is missing ${name}`);
  }
  // A hard remote dependency on agentDefaultModel would leave the whole panel
  // pending on a host without that service; the resolver probes it instead.
  assert.ok(!REMOTE_INJECT.includes("agentDefaultModel"));
  for (const name of ["tools", "llm", "agentDefaultModel"]) {
    assert.ok(TOOL_INJECT.includes(name), `tool inject is missing ${name}`);
  }
});

test("both entrypoints use the shared inject lists", async () => {
  const remoteSource = await readFile(new URL("../lib/remote.js", import.meta.url), "utf8");
  const indexSource = await readFile(new URL("../index.js", import.meta.url), "utf8");
  assert.match(remoteSource, /static inject = REMOTE_INJECT;/);
  assert.match(indexSource, /export const inject = TOOL_INJECT;/);
});

test("resolveModel prefers the live agent model and never reads the context", () => {
  const agent = { model: { current: () => SELECTION } };
  const ctx = new Proxy({}, {
    get() {
      throw new Error("the context must not be read when the agent has a model");
    },
  });
  assert.deepEqual(resolveModel(agent, ctx), SELECTION);
});

test("resolveModel reads the deployment default through ctx.get (old-host path)", () => {
  // Reproduces the reported host: agent.model is absent and the Remote half
  // does not declare agentDefaultModel, but ctx.get can still resolve it.
  const ctx = cordisLikeCtx({
    inject: ["agents", "workingDirectory", "typert", "llm"],
    services: { llm: { stream() {} } },
    get: (name) => (name === "agentDefaultModel" ? { currentSelection: () => SELECTION } : undefined),
  });
  assert.deepEqual(resolveModel(undefined, ctx), SELECTION);
});

test("resolveModel reports model-not-configured instead of leaking the inject error", () => {
  const ctx = cordisLikeCtx({ inject: ["llm"], services: { llm: { stream() {} } } });
  assert.throws(
    () => resolveModel(undefined, ctx),
    (error) => {
      assert.equal(error.code, "model-not-configured");
      assert.match(error.message, /没有可用的模型/);
      assert.doesNotMatch(error.message, /without inject/);
      return true;
    },
  );
});

test("resolveModel survives a throwing agent model getter and ctx.get failure", () => {
  const agent = {
    model: {
      current() {
        throw new Error("agent model unavailable");
      },
    },
  };
  const ctx = cordisLikeCtx({
    inject: ["llm"],
    services: { llm: { stream() {} } },
    get: (name) => {
      if (name === "agentDefaultModel") throw new Error("service lookup failed");
      return undefined;
    },
  });
  assert.throws(() => resolveModel(agent, ctx), (error) => {
    assert.equal(error.code, "model-not-configured");
    assert.doesNotMatch(error.message, /without inject|agent model unavailable|service lookup failed/);
    return true;
  });
});

test("resolveModel still reads a plain context without ctx.get", () => {
  const ctx = { agentDefaultModel: { currentSelection: () => SELECTION } };
  assert.deepEqual(resolveModel(undefined, ctx), SELECTION);
});

test("buildEngine resolves a model on the panel path instead of throwing", () => {
  const ctx = cordisLikeCtx({
    inject: ["agents", "workingDirectory", "typert", "llm"],
    services: { llm: { stream() {} } },
    get: (name) => (name === "agentDefaultModel" ? { currentSelection: () => SELECTION } : undefined),
  });
  const engine = new CharacterService({ store: {}, ctx, agent: null }).buildEngine("session-1");
  assert.ok(engine instanceof MindEngine);
  assert.deepEqual(engine.selection, SELECTION);
});
