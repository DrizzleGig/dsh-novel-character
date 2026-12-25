// Optional browser check. Supply react, react-dom, esbuild and playwright-core
// via Node's module search path. No DSH profile, credentials or network needed.
const { chromium } = require("playwright-core");
const { buildSync } = require("esbuild");
const assert = require("node:assert/strict");
const path = require("node:path");
const ui = buildSync({
  stdin: {
    contents: 'window.React=require("react");window.createRoot=require("react-dom/client").createRoot;',
    resolveDir: __dirname,
  },
  nodePaths: (process.env.NODE_PATH || "").split(path.delimiter).filter(Boolean),
  define: { "process.env.NODE_ENV": '"production"' },
  write: false,
  bundle: true,
}).outputFiles[0].text;

async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 800, height: 740 } });
  const errors = [];
  page.setDefaultTimeout(12000);
  page.on("pageerror", err => errors.push(String(err)));
  await page.route("**/*", route => route.abort());
  await page.setContent('<style>body{margin:0}#root{height:510px;width:300px}</style><div id="root"></div>');
  await page.addScriptTag({ content: ui });
  await page.evaluate(() => {
    window.__ModuleLoader__ = { load: ({ factory }) => { window.plugin = factory(() => window.React); } };
  });
  await page.addScriptTag({ path: path.join(__dirname, "../client.js") });
  await page.evaluate(async () => {
    const slots = {};
    const root = createRoot(document.getElementById("root"));
    const work = { workId: "wk_a", title: "银河".repeat(50), chapterCount: 11, wordCount: 96000 };
    const characters = [];
    let attempts = 0;
    window.counts = { creates: 0, starts: 0, sends: 0, resets: 0 };
    const remote = {
      status: async id => {
        if (attempts++ === 0) throw Error("暂时离线");
        if (id === "other") return { works: [], characters: [], sessions: [] };
        return { works: [work], characters: [...characters], sessions: [] };
      },
      candidates: async () => ({ candidates: Array.from({ length: 60 }, (_, i) => ({
        name: "角色" + (i + 1), firstChapterIndex: 1, count: 5,
      })) }),
      createCard: async (_, { name }) => {
        counts.creates++;
        const c = { characterId: "ch_a", name, workId: "wk_a", aliases: ["长别名".repeat(20)] };
        characters.push(c);
        return c;
      },
      start: async (_, { boundary }) => {
        counts.starts++;
        return { session: { sessionId: "ss_a", boundary } };
      },
      opening: async () => { throw Error("模拟模型不可用"); },
      chatStart: async () => { counts.sends++; return { operationId: "op_a" }; },
      chatPoll: async () => counts.sends === 1 ? { status: "error", error: "模拟失败" }
        : { status: "done", result: { reply: "长回复".repeat(100) } },
      reset: async () => { counts.resets++; return { ok: true }; },
    };
    const ctx = {
      effect: fn => fn(), inject: (_, fn) => fn(ctx),
      slots: { inject: (_, fn) => fn(), register: (slot, component) => { slots[slot.name] = { ...slot, component }; } },
      remote: { $mount: () => {} },
      get: key => ({
        "remote.characterPanel": remote,
        sidebarRightTabs: { register: () => {} },
        sidebarRight: { openTab: () => { window.showPanel("current"); } },
      })[key],
    };
    await plugin.apply(ctx);
    window.showPanel = id => {
      const pane = slots["sidebar.right.pane.tab"];
      root.render(React.createElement(pane.component, pane.inject(id)));
    };
    const trigger = slots["conversation.session.header.utilities"];
    root.render(React.createElement(trigger.component, trigger.inject()));
  });
  const button = name => page.getByRole("button", { name, exact: typeof name === "string" });
  const fit = async () => {
    const sizes = await page.locator(".nc-panel").evaluate(panel => {
      const bounds = panel.getBoundingClientRect();
      return [...panel.querySelectorAll("button,select,input,textarea")].filter(node => {
        const r = node.getBoundingClientRect();
        return r.width && (r.left < bounds.left - 1 || r.right > bounds.right + 1);
      }).map(n => n.title || n.innerText || n.placeholder);
    });
    assert.deepEqual(sizes, []);
  };
  await button("角色").click();
  await button("重试").click();
  await button("候选角色").click();
  await page.getByRole("searchbox").fill("角色60");
  await button(/角色60/).click();
  await button("开始对话").waitFor();
  await fit();
  await button("开始对话").dblclick();
  await page.getByText(/模拟模型不可用/).waitFor();
  const input = page.getByLabel("对话消息");
  await input.fill("还在吗？");
  await input.press("Enter");
  await page.getByText("模拟失败", { exact: true }).waitFor();
  assert.equal(await input.inputValue(), "还在吗？");
  await button("发送").click();
  await page.getByText(/长回复/).waitFor();
  for (const width of [280, 320, 375, 420, 650]) {
    await page.locator("#root").evaluate((el, w) => { el.style.width = w + "px"; }, width);
    await fit();
    assert(await input.evaluate(el => {
      const box = el.getBoundingClientRect();
      return box.bottom <= el.closest(".nc-panel").getBoundingClientRect().bottom &&
        document.elementFromPoint(box.left + 5, box.top + 5) === el;
    }));
  }
  await button("对话管理").click();
  await button("忘记我").click();
  await button("确认忘记我").waitFor();
  await page.keyboard.press("Escape");
  await button("确认忘记我").waitFor({ state: "hidden" });
  await button("对话管理").click();
  await button("清空对话").click();
  await button("确认清空").click();
  await page.getByText(/已清空对话/).waitFor();
  await input.fill("会话 A 的草稿");
  await page.evaluate(() => showPanel("other"));
  await button("选择并导入文件").waitFor();
  assert.equal(await input.count(), 0);
  assert.deepEqual(await page.evaluate(() => window.counts), { creates: 1, starts: 1, sends: 2, resets: 1 });
  assert.deepEqual(errors, []);
  console.log("Edge sidebar passed: retry, search #60, double click, failure recovery, 5 widths, confirmation, DSH session switch.");
}

(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true, timeout: 120000 });
  try { await run(browser); }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
