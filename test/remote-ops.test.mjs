import assert from "node:assert/strict";
import test from "node:test";
import { ChatOperations } from "../lib/remote-ops.mjs";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test("ChatOperations polls a pending operation until it is done", async () => {
  const ops = new ChatOperations();
  let complete;
  const reply = new Promise(resolve => { complete = resolve; });
  const started = ops.start({
    sessionId: "ss_1",
    run: () => reply,
  });
  assert.match(started.operationId, /^op_/);
  assert.equal(ops.poll(started.operationId, "ss_1").status, "pending");
  complete({ reply: "嗯。" });
  await new Promise(resolve => setImmediate(resolve));
  const done = ops.poll(started.operationId, "ss_1");
  assert.equal(done.status, "done");
  assert.equal(done.result.reply, "嗯。");
  assert.equal(done.seq, 1);
  assert.throws(() => ops.poll(started.operationId, "ss_other"), /不属于/);
});

test("ChatOperations reports errors and supports cancel", async () => {
  const ops = new ChatOperations();
  const failed = ops.start({ sessionId: "ss_1", run: async () => { throw new Error("模型挂了"); } });
  await new Promise(resolve => setImmediate(resolve));
  const error = ops.poll(failed.operationId, "ss_1");
  assert.equal(error.status, "error");
  assert.match(error.error, /模型挂了/);

  let aborted = false;
  const started = ops.start({
    sessionId: "ss_1",
    run: (signal) =>
      new Promise((_, reject) => {
        signal.addEventListener("abort", () => {
          aborted = true;
          reject(new Error("aborted"));
        });
      }),
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(ops.cancel(started.operationId, "ss_1").status, "cancelled");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(aborted, true);
  assert.equal(ops.poll(started.operationId, "ss_1").status, "cancelled");
});

test("ChatOperations prunes old terminals and rejects unknown ids", async (t) => {
  let now = 1000;
  t.mock.method(Date, "now", () => now);
  const ops = new ChatOperations({ ttlMs: 100 });
  const started = ops.start({ sessionId: "ss_1", run: async () => ({ ok: true }) });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(ops.poll(started.operationId, "ss_1").status, "done");
  now += 100;
  assert.equal(ops.poll(started.operationId, "ss_1").status, "done");
  now += 1;
  assert.throws(() => ops.poll(started.operationId, "ss_1"), /已经结束或过期/);
});

test("ChatOperations times out a pending operation and aborts it", async () => {
  const ops = new ChatOperations({ timeoutMs: 50 });
  let aborted = false;
  const started = ops.start({
    sessionId: "ss_1",
    run: (signal) =>
      new Promise((resolve) => {
        signal.addEventListener("abort", () => {
          aborted = true;
          resolve({ reply: "too late" });
        });
      }),
  });
  await wait(80);
  const polled = ops.poll(started.operationId, "ss_1");
  assert.equal(polled.status, "error");
  assert.match(polled.error, /超时/);
  assert.equal(aborted, true);
});
