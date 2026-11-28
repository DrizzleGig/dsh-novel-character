import assert from "node:assert/strict";
import test from "node:test";
import { isPrivateAddress, readBodyLimited } from "../lib/net-safe.mjs";

test("private address guard covers IPv4 and IPv6", () => {
  for (const ip of ["127.0.0.1", "10.0.0.2", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "224.0.0.1", "0.0.0.0"]) {
    assert.equal(isPrivateAddress(ip), true, ip);
  }
  for (const ip of ["::1", "::", "fc00::1", "fe80::1", "fec0::1", "::ffff:127.0.0.1", "::192.168.1.1", "::ffff:c0a8:0101", "2001:db8::1"]) {
    assert.equal(isPrivateAddress(ip), true, ip);
  }
  for (const ip of ["8.8.8.8", "1.1.1.1", "2001:4860:4860::8888"]) {
    assert.equal(isPrivateAddress(ip), false, ip);
  }
});

test("readBodyLimited stops before buffering an oversized response", async () => {
  const small = await readBodyLimited(new Response(new Uint8Array(64)), 128);
  assert.equal(small.length, 64);
  await assert.rejects(() => readBodyLimited(new Response(new Uint8Array(256)), 128), /response-too-large/);
});
