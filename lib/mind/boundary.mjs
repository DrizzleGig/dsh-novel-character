import { fail } from "../core/errors.mjs";

export function checkedChapter(value) {
  if ((typeof value !== "number" && typeof value !== "string") ||
      !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
    fail("bad-args", "章节必须是正整数。");
  }
  return Number(value);
}

/**
 * Three-position spoiler boundary.
 *
 * `readerThrough` is how far the user has read; `characterAt` is how far the
 * character has lived; the effective ceiling is the earlier of the two. The
 * author mode deliberately ignores both. `learnedAt` is kept in the schema for
 * facts learned in conversation, but chapter projection uses the ceiling.
 */

/** @param {any} boundary @param {number} [fallback] */
export function normalizeBoundary(boundary, fallback = 1) {
  const base = Math.max(1, Number.isInteger(Number(fallback)) ? Number(fallback) : 1);
  const number = (value, defaultValue) => value === undefined ? defaultValue : checkedChapter(value);
  const chapter = number(boundary?.chapterIndex, base);
  const readerThrough = number(boundary?.readerThrough, chapter);
  const characterAt = number(boundary?.characterAt, readerThrough);
  const learnedAt = number(boundary?.learnedAt, readerThrough);
  return {
    mode: boundary?.mode === "author" ? "author" : "reader",
    readerThrough,
    characterAt,
    learnedAt,
    // Kept for old readers and for the existing chapter-index APIs.
    chapterIndex: readerThrough,
  };
}

/** @param {any} boundary @param {number} [chapterCount] */
export function effectiveChapterIndex(boundary, chapterCount = Number.POSITIVE_INFINITY) {
  if (boundary?.mode === "author") return chapterCount;
  const normalized = normalizeBoundary(boundary);
  return Math.max(1, Math.min(normalized.readerThrough, normalized.characterAt));
}

/** @param {string | undefined} chapterId */
export function chapterIndexOf(chapterId) {
  const match = /^c(\d+)$/.exec(String(chapterId ?? ""));
  return match ? Number(match[1]) : null;
}

/** @param {any} card @param {any} boundary @param {number} [maxChapter] */
export function projectCardForBoundary(card, boundary, maxChapter = Number.POSITIVE_INFINITY) {
  if (!card || boundary?.mode === "author") return card;
  const max = Math.min(effectiveChapterIndex(boundary, maxChapter), maxChapter);
  const evidenceThrough = Number(card.source?.evidenceChapterIndex ?? Number.MAX_SAFE_INTEGER);
  const unverifiedSafe = Number.isFinite(evidenceThrough) && evidenceThrough <= max;
  const evidenceIndex = (item) => {
    if (Number.isInteger(item?.chapterIndex) && item.chapterIndex > 0) return Number(item.chapterIndex);
    return chapterIndexOf(item?.chapterId);
  };
  const visibleEvidence = (evidence) => {
    if (!Array.isArray(evidence) || evidence.length === 0) return unverifiedSafe;
    return evidence.every((item) => {
      const index = evidenceIndex(item);
      return index != null && index <= max;
    });
  };
  const projectEvidence = (evidence) =>
    Array.isArray(evidence)
      ? evidence.filter((item) => {
          const index = evidenceIndex(item);
          return index != null && index <= max;
        })
      : evidence;

  const attributes = (card.attributes ?? [])
    .filter((attribute) => visibleEvidence(attribute.evidence))
    .map((attribute) => ({ ...attribute, evidence: projectEvidence(attribute.evidence) }));

  const core = {};
  for (const [key, value] of Object.entries(card.core ?? {})) {
    if (Array.isArray(value) && value.some((item) => item && typeof item === "object" && "evidence" in item)) {
      core[key] = value.filter((item) => visibleEvidence(item.evidence)).map((item) => ({ ...item, evidence: projectEvidence(item.evidence) }));
    } else if (Array.isArray(value)) {
      core[key] = unverifiedSafe ? value : [];
    } else if (typeof value === "string") {
      core[key] = unverifiedSafe ? value : "";
    } else {
      core[key] = value;
    }
  }

  const voiceSamples = (card.voiceSamples ?? []).filter((sample) => {
    const index = Number.isInteger(sample.chapterIndex) && sample.chapterIndex > 0
      ? Number(sample.chapterIndex)
      : chapterIndexOf(sample.chapterId);
    return index != null && index > 0 && index <= max;
  });

  const behaviorEvidence = card.behaviors?.evidence;
  const behaviorsVisible =
    !Array.isArray(behaviorEvidence) || behaviorEvidence.length === 0
      ? unverifiedSafe
      : behaviorEvidence.every((item) => {
          const index = evidenceIndex(item);
          return index != null && index <= max;
        });
  const behaviors = behaviorsVisible
    ? { ...(card.behaviors ?? {}), evidence: projectEvidence(card.behaviors?.evidence) }
    : { voice: [], emotion: [], interaction: [], evidence: [], confidence: 0 };

  const filterUnverified = (items) =>
    (Array.isArray(items) ? items : []).filter((item) => {
      if (item && typeof item === "object") return visibleEvidence(item.evidence);
      return unverifiedSafe;
    });
  const relationships = filterUnverified(card.relationships);
  const goals = filterUnverified(card.goals);
  const secrets = filterUnverified(card.secrets);

  return {
    ...card,
    attributes,
    core,
    behaviors,
    relationships,
    goals,
    secrets,
    voiceSamples,
    knowledge: {
      ...(card.knowledge ?? {}),
      boundary: normalizeBoundary({ ...(card.knowledge?.boundary ?? {}), readerThrough: max, characterAt: max }, max),
    },
  };
}
