import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);

async function readJson(relative) {
  return JSON.parse(await readFile(new URL(relative, root), "utf8"));
}

test("plugin metadata exports the locale resources DSH reads", async () => {
  const pkg = await readJson("package.json");
  // readPluginMeta() resolves <package>/locale/en.json through package exports;
  // without this wildcard the plugin row falls back to the package name.
  assert.equal(pkg.exports["./locale/*.json"], "./locale/*.json");
  assert.ok(pkg.files.includes("locale"));
  assert.ok(pkg.files.includes("docs"));
  assert.ok(pkg.files.includes("icon.svg"));
});

test("installed plugin title is 角色 in Chinese and Characters in English", async () => {
  const zh = await readJson("locale/zh-CN.json");
  const en = await readJson("locale/en.json");
  assert.equal(zh.meta.title, "角色");
  assert.equal(en.meta.title, "Characters");
  assert.equal(zh.name, "角色");
  assert.equal(en.name, "Characters");
});

test("the zh locale keeps the English name and Chinese description", async () => {
  const zh = await readJson("locale/zh.json");
  assert.equal(zh.meta.title, "Characters");
  assert.match(zh.meta.description, /导入小说/);
});

test("the installed page falls back to the README", async () => {
  const zh = await readJson("locale/zh-CN.json");
  const en = await readJson("locale/en.json");
  assert.equal(zh.meta.detail, undefined);
  assert.equal(en.meta.detail, undefined);
  const readme = await readFile(new URL("README.md", root), "utf8");
  assert.match(readme.split(/\r?\n/, 1)[0], /^# dsh-novel-character/);
});
