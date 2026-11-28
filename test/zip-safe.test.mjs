import assert from "node:assert/strict";
import test from "node:test";
import { strToU8, zipSync } from "fflate";
import { assertZipSafe } from "../lib/import/zip-safe.mjs";

function patchCentralUncompressed(zip, size) {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  for (let offset = 0; offset + 46 <= view.byteLength; offset += 1) {
    if (view.getUint32(offset, true) === 0x02014b50) {
      view.setUint32(offset + 24, size, true);
      return;
    }
  }
  throw new Error("central directory not found");
}

test("assertZipSafe accepts a small archive", () => {
  const zip = zipSync({ "a.txt": strToU8("hello") });
  const result = assertZipSafe(zip);
  assert.equal(result.entries, 1);
  assert.equal(result.totalBytes, 5);
});

test("assertZipSafe rejects a declared huge expansion before unzip", () => {
  const zip = zipSync({ "a.txt": strToU8("hello") });
  patchCentralUncompressed(zip, 300 * 1024 * 1024);
  assert.throws(() => assertZipSafe(zip), /单个文件太大|解压后太大/);
});

test("assertZipSafe rejects an entry-count bomb", () => {
  const zip = zipSync({ "a.txt": strToU8("hello") });
  assert.throws(() => assertZipSafe(zip, { maxEntries: 0 }), /条目太多/);
});

test("assertZipSafe rejects mismatched disk/total EOCD entry counts", () => {
  const zip = zipSync({ "a.txt": strToU8("hello") });
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  let eocd = -1;
  for (let offset = zip.byteLength - 22; offset >= 0; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) { eocd = offset; break; }
  }
  assert.ok(eocd > 0);
  view.setUint16(eocd + 8, 0, true);
  assert.throws(() => assertZipSafe(zip), /分卷|计数不一致/);
});
