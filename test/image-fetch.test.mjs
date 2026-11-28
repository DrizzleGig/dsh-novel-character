import assert from "node:assert/strict";
import test from "node:test";
import { resolvePublicUrl } from "../lib/image-fetch.mjs";

test("image fetch URL resolution rejects loopback and private literals", async () => {
  for (const url of ["http://127.0.0.1/a.png", "http://10.0.0.1/a.png", "http://[::1]/a.png", "http://169.254.169.254/a.png"]) {
    await assert.rejects(() => resolvePublicUrl(url), /内网|本机/);
  }
  await assert.rejects(() => resolvePublicUrl("file:///etc/passwd"), /http/);
});
