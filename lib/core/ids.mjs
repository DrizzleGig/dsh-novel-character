import { randomUUID } from "node:crypto";

/**
 * Short, sortable-enough id with a readable prefix.
 * @param {string} prefix
 * @returns {string}
 */
export function newId(prefix) {
  const stamp = Date.now().toString(36);
  const rand = randomUUID().replaceAll("-", "").slice(0, 10);
  return `${prefix}_${stamp}_${rand}`;
}

/**
 * @param {string} value
 * @returns {boolean}
 */
export function isSafeId(value) {
  return typeof value === "string" && /^[a-z][a-z0-9_-]{0,63}$/i.test(value);
}
