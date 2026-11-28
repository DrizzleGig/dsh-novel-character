import { fail } from "../core/errors.mjs";
import { applyDeltas, MIND_MOVES } from "./state.mjs";
import { buildMindMessages, buildReflectionMessages, buildReplyMessages } from "./prompt.mjs";

/**
 * Read the deployment default without tripping cordis's inject guard.
 *
 * Reading an undeclared service off the context proxy throws inside the
 * property getter (`cannot get property "..." without inject`), so optional
 * chaining cannot protect the call. `ctx.get(name)` is cordis's supported
 * "read a service without the inject requirement" path and returns undefined
 * when the service is absent; the property read is kept as a fallback for
 * hosts/tests without `ctx.get`, and both paths are guarded.
 * @param {any} ctx
 */
function readDefaultSelection(ctx) {
  if (!ctx) return undefined;
  try {
    const service = typeof ctx.get === "function" ? ctx.get("agentDefaultModel") : ctx.agentDefaultModel;
    return typeof service?.currentSelection === "function" ? service.currentSelection() : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Resolve the model for this turn:
 *  1. the live agent's selected model
 *  2. the deployment default
 * If neither is available, fail with a user-facing error instead of leaking
 * a framework/transport message to the panel.
 * @param {any} agent
 * @param {any} ctx
 */
export function resolveModel(agent, ctx) {
  let current;
  try {
    current = agent?.model?.current?.();
  } catch {
    current = undefined;
  }
  if (current?.provider && current?.model) return current;
  const fallback = readDefaultSelection(ctx);
  if (fallback?.provider && fallback?.model) return fallback;
  fail(
    "model-not-configured",
    "没有可用的模型：请先在 DSH 里选择一个模型，或在设置里配置默认模型。",
  );
}

/**
 * Consume one LLM stream into text + usage.
 * @param {any} llm ctx.llm
 * @param {{ provider: string; model: string; reasoningEffort?: string }} selection
 * @param {any[]} messages
 * @param {{ maxTokens?: number; temperature?: number; signal?: AbortSignal; sessionId?: string }} [options]
 */
export async function collectStream(llm, selection, messages, options = {}) {
  if (!llm?.stream) fail("model-not-configured", "当前宿主没有挂载 LLM 服务。");
  let text = "";
  let reasoning = "";
  let usage = null;
  let failure = null;
  const streamOptions = {
    provider: selection.provider,
    model: selection.model,
    messages,
    ...(selection.reasoningEffort ? { reasoningEffort: selection.reasoningEffort } : {}),
    ...(options.maxTokens ? { maxTokens: options.maxTokens } : {}),
    ...(typeof options.temperature === "number" ? { temperature: options.temperature } : {}),
    ...(options.signal ? { signal: options.signal } : {}),
    ...(options.sessionId ? { sessionId: options.sessionId } : {}),
  };
  for await (const chunk of llm.stream(streamOptions)) {
    if (chunk?.type === "text-delta") text += chunk.text ?? "";
    else if (chunk?.type === "reasoning-delta") reasoning += chunk.text ?? "";
    else if (chunk?.type === "usage") usage = chunk.usage ?? null;
    else if (chunk?.type === "finish") {
      const reason = chunk.reason;
      if (reason?.kind === "error" || reason?.kind === "aborted") failure = reason.failure ?? reason;
    }
  }
  if (failure) {
    const code = failure?.code ?? "MODEL_FAILED";
    fail("model-failed", `模型调用失败：${code}`, { failure });
  }
  return { text, reasoning, usage };
}

/**
 * Pull the first JSON object out of a model answer.
 * @param {string} text
 * @returns {any}
 */
export function parseJsonObject(text) {
  const raw = String(text ?? "").trim();
  if (!raw) fail("model-bad-json", "模型返回了空内容。");
  const withoutFence = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const start = withoutFence.indexOf("{");
  const end = withoutFence.lastIndexOf("}");
  if (start < 0 || end <= start) fail("model-bad-json", "模型没有返回 JSON 对象。", { text: raw.slice(0, 500) });
  const candidate = withoutFence.slice(start, end + 1);
  try {
    return JSON.parse(candidate);
  } catch (error) {
    fail("model-bad-json", `模型返回的 JSON 解析失败：${error.message}`, { text: candidate.slice(0, 500) });
  }
}

/**
 * Normalize the mind JSON so a bad model answer cannot corrupt state.
 * @param {any} value
 */
export function normalizeMind(value) {
  const appraisal = value?.appraisal ?? {};
  const intention = value?.intention ?? {};
  const move = MIND_MOVES.includes(intention.move) ? intention.move : "answer";
  const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  return {
    appraisal: {
      userNeed: String(appraisal.userNeed ?? "").slice(0, 200),
      threat: String(appraisal.threat ?? "").slice(0, 200),
      intimacySignal: String(appraisal.intimacySignal ?? "").slice(0, 200),
      moodLabel: String(appraisal.moodLabel ?? "").slice(0, 20),
      moodIntensity: num(appraisal.moodIntensity),
      trust: num(appraisal.trust),
      intimacy: num(appraisal.intimacy),
      patience: num(appraisal.patience),
      energy: num(appraisal.energy),
      attention: num(appraisal.attention),
      stress: num(appraisal.stress),
      focus: String(appraisal.focus ?? "").slice(0, 200),
      unfinished: Array.isArray(appraisal.unfinished) ? appraisal.unfinished.map(String).slice(0, 6) : [],
      judgment: String(appraisal.judgment ?? "").slice(0, 200),
    },
    intention: {
      move,
      reason: String(intention.reason ?? "").slice(0, 200),
      urgency: Math.max(0, Math.min(1, num(intention.urgency) || 0.4)),
    },
    recall: {
      queries: Array.isArray(value?.recall?.queries) ? value.recall.queries.map(String).slice(0, 6) : [],
      mustRemember: Array.isArray(value?.recall?.mustRemember) ? value.recall.mustRemember.map(String).slice(0, 6) : [],
    },
    guard: {
      knowledgeRisk: ["low", "medium", "high"].includes(value?.guard?.knowledgeRisk) ? value.guard.knowledgeRisk : "low",
      oocRisk: ["low", "medium", "high"].includes(value?.guard?.oocRisk) ? value.guard.oocRisk : "low",
      note: String(value?.guard?.note ?? "").slice(0, 200),
    },
  };
}

/**
 * Apply the mind appraisal to the state and attach the chosen intention.
 * @param {any} state
 * @param {any} mind
 */
export function applyMindToState(state, mind) {
  const a = mind.appraisal ?? {};
  const next = applyDeltas(
    state,
    {
      moodLabel: a.moodLabel,
      moodIntensity: a.moodIntensity,
      trust: a.trust,
      intimacy: a.intimacy,
      patience: a.patience,
      energy: a.energy,
      attention: a.attention,
      stress: a.stress,
    },
    a.threat || a.userNeed || "",
  );
  next.intention = mind.intention ?? { move: "answer", reason: "", urgency: 0.4 };
  if (a.focus) next.focus = a.focus;
  if (Array.isArray(a.unfinished) && a.unfinished.length) next.unfinished = a.unfinished;
  if (a.judgment) next.judgment = a.judgment;
  return next;
}

/**
 * Conservative fallback when the mind call returns empty/invalid JSON.
 * Never blocks the reply and never invents state changes.
 * @param {any} input
 */
export function fallbackMind(input) {
  const text = String(input?.userMessage ?? "");
  const move = /[？?]/.test(text) ? "ask_back" : /(不想|别问|走开|滚|闭嘴)/.test(text) ? "deflect" : "answer";
  return {
    appraisal: {
      userNeed: "",
      threat: "",
      intimacySignal: "",
      moodLabel: input?.state?.mood?.label ?? "平静",
      moodIntensity: 0,
      trust: 0,
      intimacy: 0,
      patience: 0,
      energy: 0,
      attention: 0,
      stress: 0,
      focus: "",
      unfinished: [],
      judgment: "",
    },
    intention: { move, reason: "心智评估失败，按保守规则回应", urgency: 0.3 },
    recall: { queries: [], mustRemember: [] },
    guard: { knowledgeRisk: "low", oocRisk: "low", note: "degraded: mind call failed" },
  };
}

/**
 * Two-call character engine: appraise first, then speak.
 */
export class MindEngine {
  /**
   * @param {{ llm: any; selection: any; maxMindTokens?: number; maxReplyTokens?: number; temperature?: number; sessionId?: string }} input
   */
  constructor(input) {
    this.llm = input.llm;
    this.selection = input.selection;
    this.maxMindTokens = input.maxMindTokens ?? 2400;
    this.maxReplyTokens = input.maxReplyTokens ?? 500;
    this.temperature = input.temperature ?? 0.9;
    this.sessionId = input.sessionId;
  }

  async appraise(input) {
    const messages = buildMindMessages(input);
    try {
      const result = await collectStream(this.llm, this.selection, messages, {
        maxTokens: this.maxMindTokens,
        temperature: 0.2,
        signal: input.signal,
        sessionId: this.sessionId,
      });
      const source = result.text.trim() ? result.text : result.reasoning;
      if (!source.trim()) {
        return { ...fallbackMind(input), degraded: true, degradedReason: "empty mind response", usage: result.usage, raw: "" };
      }
      const mind = normalizeMind(parseJsonObject(source));
      return { ...mind, usage: result.usage, raw: source };
    } catch (error) {
      if (error?.code === "model-bad-json") {
        return { ...fallbackMind(input), degraded: true, degradedReason: error.message, usage: null, raw: "" };
      }
      throw error;
    }
  }

  async reply(input) {
    const messages = buildReplyMessages(input);
    const result = await collectStream(this.llm, this.selection, messages, {
      maxTokens: this.maxReplyTokens,
      temperature: this.temperature,
      signal: input.signal,
      sessionId: this.sessionId,
    });
    return { text: cleanReply(result.text, input.card?.name), usage: result.usage };
  }

  async reflect(input) {
    const messages = buildReflectionMessages(input);
    const result = await collectStream(this.llm, this.selection, messages, {
      maxTokens: 700,
      temperature: 0.2,
      signal: input.signal,
      sessionId: this.sessionId,
    });
    const source = result.text.trim() ? result.text : result.reasoning;
    return { value: parseJsonObject(source), usage: result.usage, raw: source };
  }
}

/** @param {string} text @param {string} [characterName] */
export function cleanReply(text, characterName = "") {
  let out = String(text ?? "").trim();
  out = out.replace(/^```[\s\S]*?\n/, "").replace(/\n```$/, "");
  out = out.replace(/^(?:角色|回复|对白)[:：]\s*/i, "");
  if (characterName) {
    const escaped = characterName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // The model sometimes narrates itself in third person at a line start.
    // Only touch line starts so a name inside dialogue is left alone.
    out = out.replace(new RegExp(`(^|\\n)([ \\t]*)${escaped}(?=[\\u4e00-\\u9fa5])`, "g"), "$1$2我");
  }
  return out.trim();
}

/**
 * Deterministic engine for tests and the no-model demo.
 */
export class FakeMindEngine {
  /** @param {{ replies?: string[]; mind?: any }} [input] */
  constructor(input = {}) {
    this.replies = input.replies?.length ? [...input.replies] : ['（他看了你一眼，没立刻回答。）"……嗯。"'];
    this.mind = input.mind ?? null;
  }

  async appraise(input) {
    if (this.mind) return { ...this.mind, usage: { inputTokens: 0, outputTokens: 0 }, raw: "" };
    const message = String(input.userMessage ?? "");
    const move = /[？?]/.test(message) ? "ask_back" : /不想|别问|走开/.test(message) ? "deflect" : "answer";
    return {
      appraisal: {
        userNeed: message.slice(0, 80),
        threat: "",
        intimacySignal: "",
        moodLabel: "平静",
        moodIntensity: 0,
        trust: 0,
        intimacy: 0,
        patience: 0,
        energy: 0,
        attention: 0,
        stress: 0,
      },
      intention: { move, reason: "测试引擎", urgency: 0.4 },
      recall: { queries: [], mustRemember: [] },
      guard: { knowledgeRisk: "low", oocRisk: "low", note: "" },
      usage: { inputTokens: 0, outputTokens: 0 },
      raw: "",
    };
  }

  async reply() {
    const text = this.replies.length > 1 ? this.replies.shift() : this.replies[0];
    return { text, usage: { inputTokens: 0, outputTokens: 0 } };
  }

  async reflect() {
    return {
      value: {
        stateDeltas: {},
        episodes: [],
        relationship: {},
        offlineLife: "",
        nextIntentions: [],
      },
      usage: { inputTokens: 0, outputTokens: 0 },
      raw: "",
    };
  }
}
