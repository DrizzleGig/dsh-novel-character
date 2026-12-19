import { newId } from "./core/ids.mjs";
import { fail } from "./core/errors.mjs";

// The same signal travels through the panel and service. Once writes begin,
// stopping can only skip reflection. Report the actual result of the write.
const committing = new WeakSet();
export function beginCommit(signal) {
  if (signal) committing.add(signal);
}

/**
 * Small in-memory operation registry for "start + poll" Remote calls.
 * The model call runs in the background; the UI polls a terminal result.
 * Operations are scoped to one Remote service instance (one Host process).
 */
export class ChatOperations {
  /** @param {{ ttlMs?: number }} [input] */
  constructor(input = {}) {
    this.ttlMs = Math.max(100, Number(input.ttlMs) || 10 * 60 * 1000);
    this.timeoutMs = Math.max(10, Number(input.timeoutMs) || 10 * 60 * 1000);
    this.ops = new Map();
  }

  prune(now = Date.now()) {
    for (const [id, op] of this.ops) {
      if (op.terminalAt && now - op.terminalAt > this.ttlMs) this.ops.delete(id);
    }
  }

  /**
   * @param {{ sessionId: string; run: (signal: AbortSignal) => Promise<any>; pollAfterMs?: number }} input
   */
  start(input) {
    this.prune();
    const sessionId = String(input.sessionId ?? "");
    if (!sessionId) fail("bad-args", "缺少 chatSessionId。");
    const operationId = newId("op");
    const controller = new AbortController();
    const op = {
      operationId,
      sessionId,
      status: "pending",
      seq: 0,
      pollAfterMs: Math.max(100, Number(input.pollAfterMs) || 300),
      result: null,
      error: null,
      createdAt: Date.now(),
      deadline: Date.now() + this.timeoutMs,
      terminalAt: 0,
      controller,
      timer: null,
    };
    this.ops.set(operationId, op);
    op.timer = setTimeout(() => {
      if (op.status !== "pending") return;
      op.controller.abort();
      if (committing.has(controller.signal)) return;
      op.status = "error";
      op.error = `生成超时（${Math.round(this.timeoutMs / 60000)} 分钟）。`;
      op.seq += 1;
      op.terminalAt = Date.now();
    }, this.timeoutMs);
    op.timer.unref?.();
    Promise.resolve()
      .then(() => input.run(controller.signal))
      .then(
        (result) => {
          clearTimeout(op.timer);
          if (op.status !== "pending") return;
          op.status = "done";
          op.result = result;
          op.seq += 1;
          op.terminalAt = Date.now();
        },
        (error) => {
          clearTimeout(op.timer);
          if (op.status !== "pending") return;
          op.status = "error";
          op.error = String(error?.message ?? error);
          op.seq += 1;
          op.terminalAt = Date.now();
        },
      );
    return { operationId, pollAfterMs: op.pollAfterMs };
  }

  /** @param {string} operationId @param {string} [sessionId] */
  poll(operationId, sessionId) {
    this.prune();
    const op = this.ops.get(String(operationId ?? ""));
    if (!op) fail("operation-not-found", "这次回复已经结束或过期，请重发。");
    if (sessionId && op.sessionId !== String(sessionId)) fail("bad-args", "操作不属于这个会话。");
    if (op.status === "pending" && Date.now() > op.deadline && !committing.has(op.controller.signal)) {
      op.controller.abort();
      op.status = "error";
      op.error = "生成超时。";
      op.seq += 1;
      op.terminalAt = Date.now();
      clearTimeout(op.timer);
    }
    if (op.status === "pending") return { status: "pending", seq: op.seq, pollAfterMs: op.pollAfterMs };
    if (op.status === "done") return { status: "done", seq: op.seq, result: op.result };
    if (op.status === "cancelled") return { status: "cancelled", seq: op.seq };
    return { status: "error", seq: op.seq, error: op.error ?? "生成失败" };
  }

  /** @param {string} operationId @param {string} [sessionId] */
  cancel(operationId, sessionId) {
    this.prune();
    const op = this.ops.get(String(operationId ?? ""));
    if (!op) fail("operation-not-found", "这次回复已经结束或过期。");
    if (sessionId && op.sessionId !== String(sessionId)) fail("bad-args", "操作不属于这个会话。");
    if (op.status === "pending") {
      op.controller.abort();
      clearTimeout(op.timer);
      if (committing.has(op.controller.signal)) return { status: "pending", seq: op.seq };
      op.status = "cancelled";
      op.seq += 1;
      op.terminalAt = Date.now();
    }
    return { status: op.status, seq: op.seq };
  }
}
