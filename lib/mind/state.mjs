/**
 * Character mind state and relationship state.
 * Pure functions: no fs, no model calls, easy to unit-test.
 */

export const MIND_MOVES = Object.freeze([
  "answer",
  "ask_back",
  "new_topic",
  "tease",
  "refuse",
  "deflect",
  "stay_short",
  "show_vulnerability",
  "ask_help",
  "end",
]);

/**
 * @param {string} characterId
 * @param {Partial<any>} [overrides]
 */
export function createMindState(characterId, overrides = {}) {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    characterId,
    mood: { label: "平静", intensity: 4, cause: "" },
    trust: 30,
    intimacy: 15,
    patience: 60,
    energy: 65,
    attention: 70,
    stress: 30,
    focus: "手头的事",
    unfinished: [],
    judgment: "还不了解眼前这个人",
    intention: { move: "answer", reason: "", urgency: 0.4 },
    initiative: { lastTurn: -99, cooldown: 3, countThisSession: 0, paused: false },
    revision: 1,
    updatedAt: now,
    ...overrides,
    mood: { label: "平静", intensity: 4, cause: "", ...(overrides.mood ?? {}) },
    intention: { move: "answer", reason: "", urgency: 0.4, ...(overrides.intention ?? {}) },
    initiative: { lastTurn: -99, cooldown: 3, countThisSession: 0, paused: false, ...(overrides.initiative ?? {}) },
  };
}

/** @param {Partial<any>} [overrides] */
export function createRelationship(overrides = {}) {
  return {
    schemaVersion: 1,
    stage: "stranger",
    familiarity: 10,
    trust: 20,
    address: "",
    boundaries: [],
    promises: [],
    unresolved: [],
    sharedEvents: [],
    userProfile: { name: "", traits: [], likes: [], dislikes: [], important: [] },
    revision: 1,
    updatedAt: new Date().toISOString(),
    ...overrides,
    userProfile: {
      name: "",
      traits: [],
      likes: [],
      dislikes: [],
      important: [],
      ...(overrides.userProfile ?? {}),
    },
  };
}

/** @param {number} n @param {number} [min] @param {number} [max] */
export function clamp(n, min = 0, max = 100) {
  const value = Number(n);
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Apply bounded deltas; each call changes at most ±15 per trait.
 * @param {any} state
 * @param {{ moodLabel?: string; moodIntensity?: number; trust?: number; intimacy?: number; patience?: number; energy?: number; attention?: number; stress?: number }} deltas
 * @param {string} [cause]
 */
export function applyDeltas(state, deltas = {}, cause = "") {
  const next = structuredClone(state);
  next.mood = { ...next.mood };
  if (typeof deltas.moodLabel === "string" && deltas.moodLabel.trim()) {
    next.mood.label = deltas.moodLabel.trim().slice(0, 20);
  }
  if (typeof deltas.moodIntensity === "number") {
    next.mood.intensity = clamp(next.mood.intensity + clamp(deltas.moodIntensity, -3, 3), 0, 10);
  }
  if (cause) next.mood.cause = cause.slice(0, 120);
  for (const key of ["trust", "intimacy", "patience", "energy", "attention", "stress"]) {
    if (typeof deltas[key] === "number") {
      next[key] = clamp(next[key] + clamp(deltas[key], -15, 15));
    }
  }
  next.revision = Number(next.revision ?? 0) + 1;
  next.updatedAt = new Date().toISOString();
  return next;
}

/**
 * Slow return to baseline when nothing happens.
 * @param {any} state
 * @param {number} hours since last update
 */
export function decayState(state, hours) {
  if (!Number.isFinite(hours) || hours < 6) return state;
  const next = structuredClone(state);
  const steps = Math.min(6, Math.floor(hours / 6));
  for (const key of ["trust", "intimacy", "patience", "energy", "attention", "stress"]) {
    const target = 50;
    const delta = Math.sign(target - next[key]) * Math.min(Math.abs(target - next[key]), steps);
    next[key] = clamp(next[key] + delta);
  }
  next.mood.intensity = clamp(next.mood.intensity - Math.min(3, steps), 0, 10);
  if (next.mood.intensity === 0) next.mood.label = "平静";
  next.revision = Number(next.revision ?? 0) + 1;
  next.updatedAt = new Date().toISOString();
  return next;
}

/**
 * @param {any} relationship
 * @returns {"stranger"|"acquaintance"|"familiar"|"trusted"|"intimate"}
 */
export function stageFor(relationship) {
  const score = Number(relationship?.familiarity ?? 0) * 0.6 + Number(relationship?.trust ?? 0) * 0.4;
  if (score < 15) return "stranger";
  if (score < 35) return "acquaintance";
  if (score < 60) return "familiar";
  if (score < 82) return "trusted";
  return "intimate";
}

/**
 * @param {any} relationship
 * @param {{ familiarity?: number; trust?: number; address?: string; boundary?: string; promise?: any; unresolved?: string; event?: string; profile?: any }} change
 */
export function updateRelationship(relationship, change = {}) {
  const next = structuredClone(relationship);
  if (typeof change.familiarity === "number") next.familiarity = clamp(next.familiarity + clamp(change.familiarity, -10, 10));
  if (typeof change.trust === "number") next.trust = clamp(Number(next.trust ?? 0) + clamp(change.trust, -15, 15));
  if (typeof change.address === "string" && change.address.trim()) next.address = change.address.trim().slice(0, 20);
  if (typeof change.boundary === "string" && change.boundary.trim() && !next.boundaries.includes(change.boundary.trim())) {
    next.boundaries.push(change.boundary.trim().slice(0, 120));
  }
  if (change.promise) next.promises.push(change.promise);
  if (typeof change.unresolved === "string" && change.unresolved.trim() && !next.unresolved.includes(change.unresolved.trim())) {
    next.unresolved.push(change.unresolved.trim().slice(0, 160));
  }
  if (typeof change.event === "string" && change.event.trim()) {
    next.sharedEvents.push(change.event.trim().slice(0, 160));
    next.sharedEvents = next.sharedEvents.slice(-30);
  }
  if (change.profile && typeof change.profile === "object") {
    next.userProfile = { ...next.userProfile, ...change.profile };
  }
  next.stage = stageFor(next);
  next.revision = Number(next.revision ?? 0) + 1;
  next.updatedAt = new Date().toISOString();
  return next;
}

/**
 * Natural-language state for the reply prompt. Numbers are deliberately coarse;
 * the prompt says never to expose this wording to the user.
 * @param {any} state
 * @param {any} relationship
 */
export function describeState(state, relationship) {
  const mood = state?.mood ?? { label: "平静", intensity: 4 };
  const stage = relationship?.stage ?? "stranger";
  const address = relationship?.address ? `你叫对方「${relationship.address}」。` : "你还没给对方一个固定的称呼。";
  return [
    `心情：${mood.label}（强度 ${mood.intensity}/10）${mood.cause ? `，因为${mood.cause}` : ""}。`,
    `对眼前这个人的信任：${rough(state.trust)}；亲近：${rough(state.intimacy)}；耐心：${rough(state.patience)}；精力：${rough(state.energy)}；注意力：${rough(state.attention)}；压力：${rough(state.stress)}。`,
    `关系阶段：${stageLabel(stage)}。${address}`,
    state?.focus ? `你此刻心里占着的事：${state.focus}。` : "",
    state?.unfinished?.length ? `还没做完/没说完的：${state.unfinished.slice(-3).join("；")}。` : "",
    state?.judgment ? `你现在怎么看对方：${state.judgment}。` : "",
    relationship?.unresolved?.length ? `你们之间还没解决的事：${relationship.unresolved.slice(-3).join("；")}。` : "",
    state?.intention?.move ? `你此刻想做的：${moveLabel(state.intention.move)}${state.intention.reason ? `，因为${state.intention.reason}` : ""}。` : "",
    state?.initiative?.paused ? "你现在不想主动找话题。" : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** @param {number} value */
function rough(value) {
  const n = Number(value ?? 50);
  if (n < 20) return "很低";
  if (n < 40) return "偏低";
  if (n < 60) return "一般";
  if (n < 80) return "偏高";
  return "很高";
}

/** @param {string} stage */
export function stageLabel(stage) {
  return {
    stranger: "陌生人",
    acquaintance: "刚认识",
    familiar: "熟人",
    trusted: "信任",
    intimate: "亲近",
  }[stage] ?? stage;
}

/** @param {string} move */
export function moveLabel(move) {
  return {
    answer: "回答",
    ask_back: "反问/追问",
    new_topic: "起一个新话题",
    tease: "打趣/逗对方",
    refuse: "拒绝",
    deflect: "转移/装傻",
    stay_short: "只说一句/冷淡",
    show_vulnerability: "示弱/说一点真心",
    ask_help: "请对方帮忙",
    end: "结束对话",
  }[move] ?? move;
}

export const PROACTIVE_MOVES = new Set([
  "ask_back",
  "new_topic",
  "tease",
  "refuse",
  "deflect",
  "show_vulnerability",
  "ask_help",
]);

/**
 * Track proactive moves so the next turn can respect a cooldown.
 * @param {any} state
 * @param {number} turnNumber
 * @param {string} move
 */
export function noteInitiative(state, turnNumber, move) {
  if (state?.initiative?.paused) return state;
  if (!PROACTIVE_MOVES.has(move)) return state;
  const next = structuredClone(state);
  next.initiative = {
    ...next.initiative,
    lastTurn: Number(turnNumber) || 0,
    countThisSession: Number(next.initiative?.countThisSession ?? 0) + 1,
  };
  return next;
}

/**
 * True when the character must not start a new topic this turn.
 * @param {any} state
 * @param {number} turnNumber
 */
export function initiativeCoolingDown(state, turnNumber) {
  if (state?.initiative?.paused) return true;
  const last = Number(state?.initiative?.lastTurn ?? -99);
  const cooldown = Math.max(0, Number(state?.initiative?.cooldown ?? 3));
  return Number(turnNumber) - last <= cooldown;
}
