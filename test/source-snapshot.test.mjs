import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { CharacterService } from "../lib/character-service.mjs";
import { CharacterStore } from "../lib/store.mjs";
import { assertImportSize, assertSupportedFileName, MAX_IMPORT_BYTES } from "../lib/import/limits.mjs";

test("createWork writes an immutable normalized source snapshot and hash", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-snapshot-"));
  try {
    const store = new CharacterStore(dir);
    const text = "第一章 药铺\n\n沈砚说道：“这药不对。”\n";
    const work = await store.createWork({
      title: "快照",
      text,
      encoding: "utf-8",
      chapters: [{ index: 1, title: "药铺", text: "沈砚说道：“这药不对。”", wordCount: 10 }],
    });
    assert.match(work.workId, /^wk_/);
    assert.match(work.snapshotId, /^sn_/);
    assert.match(work.inputToken, /^in_/);
    assert.equal(work.source.inputToken, work.inputToken);
    assert.equal(work.source.snapshotId, work.snapshotId);
    assert.equal(work.source.snapshotPath, "source/normalized.txt");
    assert.equal(work.source.contentHash, createHash("sha256").update(text).digest("hex"));
    assert.equal(work.source.byteLength, Buffer.byteLength(text, "utf8"));

    const stored = await readFile(store.p("works", work.workId, "source", "normalized.txt"), "utf8");
    assert.equal(stored, text);
    const meta = JSON.parse(await readFile(store.p("works", work.workId, "source", "meta.json"), "utf8"));
    assert.equal(meta.snapshotId, work.snapshotId);
    assert.equal(meta.contentHash, work.source.contentHash);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("byte limits distinguish the exact ceiling from one extra byte, including custom ceilings", () => {
  assert.equal(assertImportSize(MAX_IMPORT_BYTES), MAX_IMPORT_BYTES);
  for (const [size,limit,expected] of [
    [MAX_IMPORT_BYTES + 1, MAX_IMPORT_BYTES, /50 MiB.*超出 1 字节/],
    [MAX_IMPORT_BYTES + 12345, MAX_IMPORT_BYTES, /50 MiB.*超出 12345 字节/],
    [11, 10, /上限 10 字节.*超出 1 字节/],
  ]) {
    assert.throws(() => assertImportSize(size,limit), {code:"import-too-large",message:expected});
  }
});

test("import limits and extensions fail early with clear codes", async () => {
  assert.doesNotThrow(() => assertSupportedFileName("book.epub"));
  assert.doesNotThrow(() => assertSupportedFileName("D:\\books\\book.TXT"));
  assert.throws(() => assertSupportedFileName("book.pdf"), /不支持的文件类型/);
  assert.throws(() => assertSupportedFileName("book"), /无扩展名/);
  assert.doesNotThrow(() => assertImportSize(MAX_IMPORT_BYTES));
  assert.throws(() => assertImportSize(MAX_IMPORT_BYTES + 1), /太大/);
  assert.throws(() => assertImportSize(11, 10), /太大/);

  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-import-limit-"));
  try {
    const store = new CharacterStore(dir);
    const service = new CharacterService({ store });
    await assert.rejects(
      () => service.importFile({ fileName: "book.pdf", buffer: new Uint8Array([1, 2, 3]) }),
      /不支持的文件类型/,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
