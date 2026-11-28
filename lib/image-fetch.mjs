import http from "node:http";
import https from "node:https";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { isPrivateAddress } from "./net-safe.mjs";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Resolve a URL and pin one public DNS address for the actual request. */
export async function resolvePublicUrl(rawUrl) {
  const url = rawUrl instanceof URL ? rawUrl : new URL(String(rawUrl));
  if (url.username || url.password) throw new Error("图片地址不能包含账号密码。");
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("图片地址必须是 http(s)。");
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("不允许读取本机/内网图片地址。");
  }
  if (isIP(host)) {
    if (isPrivateAddress(host)) throw new Error("不允许读取本机/内网图片地址。");
    return { url, address: host, family: isIP(host) };
  }
  let rows;
  try {
    rows = await lookup(host, { all: true, verbatim: true });
  } catch {
    throw new Error("无法解析图片域名。");
  }
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("无法解析图片域名。");
  for (const row of rows) {
    if (!row?.address || isPrivateAddress(row.address)) throw new Error("不允许读取本机/内网图片地址。");
  }
  return { url, address: rows[0].address, family: isIP(rows[0].address) };
}

/** Download an image with DNS pinning, manual redirects and streaming limits. */
export async function fetchImageBytes(rawUrl, options = {}) {
  const maxBytes = Number(options.maxBytes) || MAX_IMAGE_BYTES;
  const timeoutMs = Number(options.timeoutMs) || 12_000;
  let current = rawUrl instanceof URL ? rawUrl : new URL(String(rawUrl));
  for (let hop = 0; hop < 4; hop += 1) {
    const target = await resolvePublicUrl(current);
    const response = await requestPinned(target, timeoutMs, maxBytes);
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.location;
      if (!location) throw new Error("图片重定向缺少地址。");
      current = new URL(location, current);
      continue;
    }
    if (response.status < 200 || response.status >= 300) throw new Error(`图片下载失败（HTTP ${response.status}）。`);
    const mime = String(response.headers["content-type"] ?? "").split(";")[0].trim();
    if (!/^image\/(?:png|jpe?g|webp)$/i.test(mime)) throw new Error("图片格式不是 PNG/JPEG/WebP。");
    const declared = Number(response.headers["content-length"] ?? 0);
    if (declared > maxBytes) throw new Error("图片超过 5 MB。");
    return { buffer: response.buffer, mime };
  }
  throw new Error("图片重定向次数过多。");
}

/** @param {{url: URL, address: string, family: number}} target */
function requestPinned(target, timeoutMs, maxBytes) {
  return new Promise((resolve, reject) => {
    const client = target.url.protocol === "https:" ? https : http;
    let settled = false;
    const done = (fn, value) => {
      if (settled) return;
      settled = true;
      fn(value);
    };
    const req = client.request(target.url, {
      method: "GET",
      lookup: (hostname, options, callback) => {
        if (options?.all) callback(null, [{ address: target.address, family: target.family }]);
        else callback(null, target.address, target.family);
      },
      headers: {
        "User-Agent": "dsh-novel-character/0.3",
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.6",
        Accept: "image/png,image/jpeg,image/webp",
      },
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400) {
        res.resume();
        done(resolve, { status: res.statusCode, headers: res.headers, buffer: Buffer.alloc(0) });
        return;
      }
      const chunks = [];
      let total = 0;
      res.on("data", (chunk) => {
        total += chunk.length;
        if (total > maxBytes) {
          req.destroy(new Error("图片超过 5 MB。"));
          return;
        }
        chunks.push(chunk);
      });
      res.on("end", () => done(resolve, { status: res.statusCode, headers: res.headers, buffer: Buffer.concat(chunks) }));
      res.on("error", (error) => done(reject, error));
    });
    req.setTimeout(timeoutMs, () => req.destroy(new Error("图片下载超时。")));
    req.on("error", (error) => done(reject, error));
    req.end();
  });
}
