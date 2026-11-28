import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { CharacterStore } from "../lib/store.mjs";

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lK3Q6wAAAABJRU5ErkJggg==",
  "base64",
);

test("avatar upload stores only inside the character directory and can be removed", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-avatar-"));
  try {
    const store = new CharacterStore(dir);
    await store.init();
    const meta = await store.saveAvatar("ch_avatar", { buffer: png });
    assert.equal(meta.kind, "local");
    assert.equal(meta.mime, "image/png");
    assert.equal(meta.file, "avatar.png");
    const read = await store.getAvatar("ch_avatar");
    assert.equal(read.mime, "image/png");
    assert.deepEqual(Buffer.from(read.buffer), png);
    assert.match((await store.getAvatarMeta("ch_avatar")).file, /^avatar\.png$/);

    await store.saveBuiltinAvatar("ch_avatar", "moon");
    const builtin = await store.getAvatarMeta("ch_avatar");
    assert.equal(builtin.kind, "builtin");
    assert.equal(builtin.style, "moon");
    assert.equal((await store.getAvatar("ch_avatar")).buffer, null);

    await store.saveAvatar("ch_avatar", { buffer: png });
    await store.removeAvatar("ch_avatar");
    assert.equal(await store.getAvatarMeta("ch_avatar"), null);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("avatar upload rejects oversized and non-image payloads", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-avatar-bad-"));
  try {
    const store = new CharacterStore(dir);
    await store.init();
    await assert.rejects(() => store.saveAvatar("ch_bad", { buffer: Buffer.alloc(2 * 1024 * 1024 + 1) }), /2 MB/);
    await assert.rejects(() => store.saveAvatar("ch_bad", { buffer: Buffer.from("not an image at all") }), /PNG/);
    await assert.rejects(() => store.saveBuiltinAvatar("ch_bad", "../escape"), /内置头像样式/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("avatar accepts a simple VP8L WebP header", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-avatar-webp-"));
  try {
    const store = new CharacterStore(dir);
    await store.init();
    const webp = Buffer.alloc(25);
    webp.write("RIFF", 0, "ascii");
    webp.writeUInt32LE(17, 4);
    webp.write("WEBP", 8, "ascii");
    webp.write("VP8L", 12, "ascii");
    webp.writeUInt32LE(5, 16);
    webp[20] = 0x2f;
    const bits = 7 | (7 << 14);
    webp[21] = bits & 0xff;
    webp[22] = (bits >> 8) & 0xff;
    webp[23] = (bits >> 16) & 0xff;
    const meta = await store.saveAvatar("ch_webp", { buffer: webp });
    assert.equal(meta.mime, "image/webp");
    assert.equal(meta.width, 8);
    assert.equal(meta.height, 8);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("concurrent avatar uploads keep one valid final image", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dsh-avatar-race-"));
  try {
    const store = new CharacterStore(dir);
    await store.init();
    const results = await Promise.all([1, 2, 3, 4].map(() => store.saveAvatar("ch_race", { buffer: png })));
    assert.equal(results.length, 4);
    const meta = await store.getAvatarMeta("ch_race");
    assert.equal(meta.kind, "local");
    assert.equal(meta.mime, "image/png");
    assert.ok(meta.file);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
