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
