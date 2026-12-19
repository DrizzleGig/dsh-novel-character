import { fail } from "../core/errors.mjs";
import { open } from "node:fs/promises";

/** Hard ceiling for one import, before decoding/unpacking. */
export const MAX_IMPORT_BYTES = 50 * 1024 * 1024;

/** Check the same handle we read and bound allocation even if the file grows. */
export async function readImportFile(file) {
  assertSupportedFileName(file);
  const handle = await open(file, "r");
  try {
    const info = await handle.stat();
    if (!info.isFile()) fail("bad-args", "请选择普通文件。");
    const size = assertImportSize(info.size);
    const buffer = Buffer.allocUnsafe(size + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const { bytesRead } = await handle.read(buffer, offset, buffer.length - offset, offset);
      if (!bytesRead) break;
      offset += bytesRead;
    }
    if (offset !== size) fail("conflict", "读取期间文件大小变化，请重新导入。");
    return buffer.subarray(0, size);
  } finally {
    await handle.close();
  }
}

export const SUPPORTED_EXTENSIONS = new Set(["txt", "md", "markdown", "epub", "docx"]);

/** @param {string} fileName */
export function fileExtension(fileName) {
  const base = String(fileName ?? "").split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : "";
}

/** @param {string} fileName */
export function assertSupportedFileName(fileName) {
  const ext = fileExtension(fileName);
  if (!SUPPORTED_EXTENSIONS.has(ext)) {
    fail("unsupported-file", `不支持的文件类型：${ext || "无扩展名"}。支持 TXT/MD/EPUB/DOCX。`);
  }
  return ext;
}

/** @param {number} bytes @param {number} [limit] */
export function assertImportSize(bytes, limit = MAX_IMPORT_BYTES) {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size < 0) fail("bad-args", "导入大小无效。");
  if (size > limit) fail("import-too-large", sizeLimitMessage("文件", size, limit));
  return size;
}

export function sizeLimitMessage(label, size, limit) {
  const mib = 1024 * 1024;
  const ceiling = limit % mib === 0 && limit > 0 ? (limit / mib) + " MiB" : limit + " 字节";
  return label + "太大。上限 " + ceiling + "，超出 " + (size - limit) + " 字节。";
}
