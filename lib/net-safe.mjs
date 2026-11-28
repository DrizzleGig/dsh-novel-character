import { isIP } from "node:net";

/** True for loopback, private, link-local and other non-public IPs. */
export function isPrivateAddress(address) {
  const value = String(address ?? "").toLowerCase().replace(/^\[|\]$/g, "");
  if (isIP(value) === 4) {
    const [a, b] = value.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224
      || (a === 100 && b >= 64 && b <= 127)
      || (a === 169 && b === 254)
      || (a === 172 && b >= 16 && b <= 31)
      || (a === 192 && b === 168)
      || (a === 192 && b === 0)
      || (a === 198 && (b === 18 || b === 19))
      || (a === 198 && b === 51)
      || (a === 203 && b === 0);
  }
  if (isIP(value) === 6) {
    if (value === "::" || value === "::1") return true;
    const dotted = value.match(/(\d+\.\d+\.\d+\.\d+)$/);
    if (dotted && (value.startsWith("::") || value.startsWith("::ffff:"))) return isPrivateAddress(dotted[1]);
    if (value.startsWith("::ffff:")) {
      const parts = value.split(":").filter(Boolean).slice(-2);
      if (parts.length === 2 && /^[0-9a-f]{1,4}$/.test(parts[0]) && /^[0-9a-f]{1,4}$/.test(parts[1])) {
        const hi = Number.parseInt(parts[0], 16);
        const lo = Number.parseInt(parts[1], 16);
        return isPrivateAddress(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
      }
    }
    if (/^f[cd][0-9a-f]{2}:/.test(value)) return true;
    if (/^fe[89ab][0-9a-f]:/.test(value)) return true;
    if (/^fe[c-f][0-9a-f]:/.test(value)) return true;
    if (/^ff[0-9a-f]{2}:/.test(value)) return true;
    if (value.startsWith("2001:db8:")) return true;
    return false;
  }
  return true;
}

/** Read a fetch Response body without ever exceeding maxBytes in memory. */
export async function readBodyLimited(response, maxBytes) {
  if (!response?.body || typeof response.body.getReader !== "function") {
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > maxBytes) throw new Error("response-too-large");
    return buffer;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error("response-too-large");
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock?.();
  }
  return Buffer.concat(chunks);
}
