import { randomUUID } from "node:crypto";
import { lstatSync } from "node:fs";
import { mkdir, readFile, readdir, rename, rm, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fail } from "./errors.mjs";

/** The one directory this plugin is allowed to write. */
export const DATA_DIR = ".dsh-novel-character";

/**
 * Resolve the workspace-local data root.
 * @param {string} workspaceDir absolute workspace path
 * @returns {string}
 */
export function dataRoot(workspaceDir) {
  return path.join(path.resolve(workspaceDir), DATA_DIR);
}

/**
 * Resolve a child path and refuse anything that escapes `root`.
 * @param {string} root
 * @param {...string} parts
 * @returns {string}
 */
export function resolveInside(root, ...parts) {
  const base = path.resolve(root);
  const target = path.resolve(base, ...parts);
  if (target !== base && !target.startsWith(base + path.sep)) {
    fail("path-escape", `路径越界：${target}`);
  }
  // Defend against a symlink/junction placed inside the data root. This is a
  // lexical + current-component check, not a full TOCTOU-proof resolver.
  let cursor = base;
  const relative = path.relative(base, target);
  for (const part of [".", ...relative.split(path.sep)]) {
    if (part && part !== ".") cursor = path.join(cursor, part);
    try {
      if (lstatSync(cursor).isSymbolicLink()) fail("path-escape", `路径包含符号链接：${cursor}`);
    } catch (error) {
      if (error && /** @type {any} */ (error).code === "ENOENT") break;
      throw error;
    }
  }
  return target;
}

/**
 * @param {string} file
 * @returns {Promise<boolean>}
 */
export async function fileExists(file) {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {string} dir
 * @returns {Promise<void>}
 */
export async function ensureDir(dir) {
  await mkdir(dir, { recursive: true });
}

/**
 * Atomic write: unique temp file in the same directory, then rename.
 * An interruption leaves a temp file, never half a JSON document.
 * @param {string} file
 * @param {string} content
 * @returns {Promise<void>}
 */
export async function atomicWrite(file, content) {
  await ensureDir(path.dirname(file));
  const tmp = `${file}.${process.pid}.${randomUUID()}.tmp`;
  await writeFile(tmp, content, "utf8");
  try {
    await rename(tmp, file);
  } catch (error) {
    await unlink(tmp).catch(() => undefined);
    throw error;
  }
}

/**
 * @param {string} file
 * @param {unknown} value
 * @returns {Promise<void>}
 */
export async function writeJson(file, value) {
  await atomicWrite(file, `${JSON.stringify(value, null, 2)}\n`);
}

/**
 * @param {string} file
 * @returns {Promise<unknown | null>}
 */
function parseJsonText(text) {
  return JSON.parse(String(text ?? "").replace(/^\uFEFF/, ""));
}

export async function readJson(file) {
  try {
    return parseJsonText(await readFile(file, "utf8"));
  } catch (error) {
    if (error && /** @type {any} */ (error).code === "ENOENT") return null;
    fail("storage-corrupt", `文件损坏，无法解析：${file}`, { file });
  }
}

/**
 * Optional JSON for list views: missing or corrupt returns null.
 * @param {string} file
 * @returns {Promise<unknown | null>}
 */
export async function readJsonOptional(file) {
  try {
    return parseJsonText(await readFile(file, "utf8"));
  } catch {
    return null;
  }
}

/**
 * Append one JSON line.
 * @param {string} file
 * @param {unknown} value
 * @returns {Promise<void>}
 */
export async function appendJsonl(file, value) {
  await ensureDir(path.dirname(file));
  await writeFile(file, `${JSON.stringify(value)}\n`, { encoding: "utf8", flag: "a" });
}

/**
 * Read JSONL, skipping corrupt lines instead of failing the whole session.
 * @param {string} file
 * @returns {Promise<{ items: any[]; badLines: number }>}
 */
export async function readJsonl(file) {
  let text;
  try {
    text = await readFile(file, "utf8");
  } catch (error) {
    if (error && /** @type {any} */ (error).code === "ENOENT") return { items: [], badLines: 0 };
    throw error;
  }
  const items = [];
  let badLines = 0;
  for (const line of text.replace(/^\uFEFF/, "").split("\n")) {
    if (!line.trim()) continue;
    try {
      items.push(JSON.parse(line));
    } catch {
      badLines += 1;
    }
  }
  return { items, badLines };
}

/**
 * @param {string} dir
 * @returns {Promise<string[]>}
 */
export async function listDirs(dir) {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries.filter((e) => e.isDirectory()).map((e) => e.name).sort();
  } catch (error) {
    if (error && /** @type {any} */ (error).code === "ENOENT") return [];
    throw error;
  }
}

/**
 * @param {string} dir
 * @returns {Promise<string[]>}
 */
export async function listFiles(dir) {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries.filter((e) => e.isFile()).map((e) => e.name).sort();
  } catch (error) {
    if (error && /** @type {any} */ (error).code === "ENOENT") return [];
    throw error;
  }
}

/**
 * @param {string} target
 * @returns {Promise<void>}
 */
export async function removePath(target) {
  await rm(target, { recursive: true, force: true });
}

/**
 * @param {string} root
 * @returns {Promise<void>}
 */
export async function ensureLayout(root) {
  for (const dir of ["works", "characters", "sessions", "notes", "jobs", "trash"]) {
    await ensureDir(path.join(root, dir));
  }
}

/**
 * Validate a user-supplied id before using it as a path segment.
 * @param {string} value
 * @param {string} label
 * @returns {string}
 */
export function requireId(value, label) {
  if (typeof value !== "string" || !/^[a-z][a-z0-9_-]{0,63}$/i.test(value)) {
    fail("bad-args", `${label} 必须是字母开头的 1–64 位字母/数字/下划线/短横`);
  }
  return value;
}
