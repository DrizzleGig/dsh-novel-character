import test from "node:test";
import assert from "node:assert/strict";
import {
  applyDeltas,
  clamp,
  createMindState,
  createRelationship,
  decayState,
  stageFor,
  updateRelationship,
} from "../lib/mind/state.mjs";

test("applyDeltas bounds a single change and advances revision", () => {
  const state = createMindState("ch_1");
  const next = applyDeltas(state, { trust: 99, moodLabel: "发虚", moodIntensity: 2 }, "被戳到痛处");
  assert.equal(next.trust, 45); // 30 + 15 cap
  assert.equal(next.mood.label, "发虚");
  assert.equal(next.mood.intensity, 6);
  assert.equal(next.mood.cause, "被戳到痛处");
  assert.equal(next.revision, state.revision + 1);
  assert.equal(state.trust, 30, "must not mutate the input");
});

test("clamp and decay keep values in range", () => {
  assert.equal(clamp(-5), 0);
  assert.equal(clamp(120), 100);
  const state = createMindState("ch_1", { trust: 90, energy: 10, mood: { label: "亢奋", intensity: 10 } });
  const next = decayState(state, 24);
  assert.ok(next.trust < 90);
  assert.ok(next.energy > 10);
  assert.ok(next.mood.intensity < 10);
});

test("relationship stage follows familiarity and trust", () => {
  assert.equal(stageFor(createRelationship()), "stranger");
  assert.equal(stageFor({ familiarity: 50, trust: 50 }), "familiar");
  assert.equal(stageFor({ familiarity: 90, trust: 90 }), "intimate");
});

test("updateRelationship records address, promises and unresolved loops", () => {
  const rel = createRelationship();
  const next = updateRelationship(rel, {
    familiarity: 5,
    trust: 5,
    address: "阿沅",
    promise: { what: "下次带桂花糕", when: "明天" },
    unresolved: "他没说为什么来",
    event: "第一次在药铺说话",
    profile: { name: "小周", likes: ["桂花糕"] },
  });
  assert.equal(next.address, "阿沅");
  assert.equal(next.promises.length, 1);
  assert.equal(next.unresolved.length, 1);
  assert.equal(next.sharedEvents.length, 1);
  assert.equal(next.userProfile.name, "小周");
  assert.notEqual(next.stage, "stranger");
});
