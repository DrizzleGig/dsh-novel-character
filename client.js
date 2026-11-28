window.__ModuleLoader__.load({
  id: "dsh-novel-character",
  factory(require) {
    const React = require("react");
    const h = React.createElement;

    /* remote contract mirrors lib/remote-contract.js */
    const scalar = (v) => ({
      parse: (x) => { v(x); return x; },
      safeParse: (x) => { try { v(x); return { success: true, data: x }; } catch (e) { return { success: false, error: e }; } },
    });
    const sid = scalar((v) => { if (typeof v !== "string" || !v) throw new Error("bad sessionId"); });
    const obj = scalar((v) => { if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("bad options"); });
    const res = scalar((v) => { if (!v || typeof v !== "object") throw new Error("bad result"); });
    const codec = (t, s) => ({ mode: "strict", typeSymbol: t, create: () => s });
    const param = (n, s) => ({ name: n, wire: n, source: "json", codec: codec(n, s) });
    const invoke = (m, ps) => ({
      id: `dsh-novel-character#characterPanel/${m}`,
      namespace: "characterPanel",
      service: "characterPanel",
      method: m,
      invocation: { kind: "direct" },
      parameters: [param("sessionId", sid), ...ps],
      result: codec("CharacterResult", res),
    });
    const REMOTE = {
      package: "dsh-novel-character",
      descriptors: [
        invoke("status", []),
        invoke("importText", [param("options", obj)]),
        invoke("importFile", [param("options", obj)]),
        invoke("importPath", [param("options", obj)]),
        invoke("candidates", [param("options", obj)]),
        invoke("createCard", [param("options", obj)]),
        invoke("start", [param("options", obj)]),
        invoke("opening", [param("options", obj)]),
        invoke("chat", [param("options", obj)]),
        invoke("chatStart", [param("options", obj)]),
        invoke("chatPoll", [param("options", obj)]),
        invoke("chatCancel", [param("options", obj)]),
        invoke("reset", [param("options", obj)]),
        invoke("notes", [param("options", obj)]),
        invoke("saveNote", [param("options", obj)]),
      ],
    };

    const PANEL_VERSION = "0.2.0";
    const C = {
      bg: "var(--dsw-alias-bg-l0,#f7f6f2)",      card: "var(--dsw-alias-bg-l1,#ffffff)",
      soft: "var(--dsw-alias-bg-l2,#f1efe9)",
      ink: "var(--dsw-alias-label-primary,#262b27)",
      muted: "var(--dsw-alias-label-secondary,#6b716a)",
      faint: "var(--dsw-alias-label-tertiary,#8d928b)",
      line: "var(--dsw-alias-border-l1,#e5e4de)",
      accent: "var(--dsw-alias-brand-primary,#3f6b55)",
      accentInk: "#ffffff",
      danger: "var(--dsw-alias-label-danger,#b7655c)",
      ok: "var(--dsw-alias-label-success,#4f8a6d)",
      warn: "var(--dsw-alias-label-warning,#c58a3d)",
      sans: '"Microsoft YaHei","PingFang SC",system-ui,sans-serif',
    };
    const S = {
      root: { padding: "14px 14px 22px", background: C.bg, color: C.ink, fontFamily: C.sans, fontSize: 13, height: "100%", overflowY: "auto", boxSizing: "border-box" },
      head: { display: "flex", alignItems: "center", gap: 8, marginBottom: 4, position: "sticky", top: 0, zIndex: 2, background: C.bg, paddingBottom: 8 },
      title: { fontWeight: 700, fontSize: 16, letterSpacing: ".2px" },
      sub: { color: C.muted, fontSize: 11.5, margin: "0 0 10px", lineHeight: 1.55 },
      card: { background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: 12, marginBottom: 10 },
      label: { color: C.muted, fontSize: 12, margin: "8px 0 4px" },
      input: { width: "100%", boxSizing: "border-box", border: `1px solid ${C.line}`, borderRadius: 8, padding: "7px 9px", fontSize: 12.5, fontFamily: C.sans, background: C.card, color: C.ink },
      area: { width: "100%", boxSizing: "border-box", border: `1px solid ${C.line}`, borderRadius: 8, padding: "7px 9px", fontSize: 12.5, fontFamily: C.sans, background: C.card, color: C.ink, minHeight: 110, resize: "vertical" },
      row: { display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" },
      primary: { border: 0, background: C.accent, color: C.accentInk, borderRadius: 8, padding: "7px 12px", fontSize: 12.5, cursor: "pointer", fontFamily: C.sans, minHeight: 30 },
      ghost: { border: `1px solid ${C.line}`, background: C.card, color: C.ink, borderRadius: 8, padding: "6px 10px", fontSize: 12, cursor: "pointer", fontFamily: C.sans, minHeight: 30 },
      item: (on) => ({ display: "block", width: "100%", textAlign: "left", border: `1px solid ${on ? C.accent : C.line}`, background: on ? C.soft : C.card, borderRadius: 10, padding: "8px 10px", cursor: "pointer", fontFamily: C.sans, color: C.ink, marginBottom: 6 }),
      chip: { display: "inline-block", fontSize: 11, padding: "2px 8px", borderRadius: 999, background: C.soft, color: C.muted, marginRight: 4 },
      notice: { color: C.ok, fontSize: 12, margin: "2px 0 8px" },
      error: { background: C.card, border: `1px solid ${C.line}`, borderRadius: 10, padding: 10, color: C.danger, fontSize: 12, whiteSpace: "pre-wrap", marginBottom: 10 },
      empty: { color: C.muted, fontSize: 12.5, padding: "12px 2px", lineHeight: 1.65 },
      bubble: (user) => ({ background: user ? C.accent : C.card, color: user ? C.accentInk : C.ink, border: user ? "0" : `1px solid ${C.line}`, borderRadius: 12, padding: "8px 10px", margin: "6px 0", whiteSpace: "pre-wrap", lineHeight: 1.65, fontSize: 12.5, alignSelf: user ? "flex-end" : "flex-start", maxWidth: "92%" }),
      chat: { display: "flex", flexDirection: "column", minHeight: 220, maxHeight: 380, overflowY: "auto", padding: 4, background: C.soft, borderRadius: 10, border: `1px solid ${C.line}` },
    };

    const unwrap = (r) => {
      if (r && r.ok === false) throw new Error(r.error?.message ?? r.message ?? "remote 调用失败");
      if (r && r.ok === true && Object.prototype.hasOwnProperty.call(r, "value")) return r.value;
      return r?.data ?? r;
    };

    const toBase64 = (bytes) => {
      let binary = "";
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
      }
      return btoa(binary);
    };
    const shape = (value) => {
      try { return JSON.stringify(value).slice(0, 180); } catch { return String(value); }
    };

    function Panel({ sessionId, remote }) {
      const [phase, setPhase] = React.useState("loading");
      const [error, setError] = React.useState("");
      const [notice, setNotice] = React.useState("");
      const [data, setData] = React.useState(null);
      const [workId, setWorkId] = React.useState("");
      const [candidates, setCandidates] = React.useState([]);
      const [deepCard, setDeepCard] = React.useState(false);
      const [busy, setBusy] = React.useState(false);
      const [importTitle, setImportTitle] = React.useState("");
      const [importText, setImportText] = React.useState("");
      const [importPath, setImportPath] = React.useState("");
      const [chatSessionId, setChatSessionId] = React.useState("");
      const [chatTitle, setChatTitle] = React.useState("");
      const [operationId, setOperationId] = React.useState("");
      const [messages, setMessages] = React.useState([]);
      const [inputText, setInputText] = React.useState("");
      const chatRef = React.useRef(null);

      const load = React.useCallback(async (preferredWorkId) => {
        if (!remote || !sessionId) { setPhase("error"); setError("面板服务还没挂载；请刷新或重装插件。"); return; }
        try {
          const value = unwrap(await remote.status(sessionId));
          setData(value);
          setWorkId((current) => preferredWorkId || current || value.works?.[0]?.workId || "");
          setPhase("ready");
          setError("");
        } catch (e) {
          setPhase("error");
          setError(e instanceof Error ? e.message : String(e));
        }
      }, [remote, sessionId]);

      const mergeLocalWork = React.useCallback((r) => {
        if (!r?.workId) return;
        setWorkId(r.workId);
        setData((old) => {
          const works = old?.works ?? [];
          if (works.some((w) => w.workId === r.workId)) return old;
          return {
            ...(old ?? {}),
            works: [
              {
                workId: r.workId,
                title: r.title ?? "未命名作品",
                chapterCount: r.chapterCount ?? 0,
                wordCount: r.wordCount ?? 0,
              },
              ...works,
            ],
          };
        });
      }, []);

      React.useEffect(() => { load(); }, [load]);
      React.useEffect(() => {
        const el = chatRef.current;
        if (el) el.scrollTop = el.scrollHeight;
      }, [messages, busy]);

      const run = async (fn, okText) => {
        setBusy(true); setError(""); setNotice("");
        try {
          const value = await fn();
          if (okText) setNotice(okText);
          return value;
        } catch (e) {
          setError(e instanceof Error ? e.message : String(e));
          return null;
        } finally { setBusy(false); }
      };

      const doImport = () => run(async () => {
        if (!importText.trim()) throw new Error("先粘贴或选择一个 TXT/MD/EPUB/DOCX 文件。");
        const r = unwrap(await remote.importText(sessionId, { title: importTitle.trim() || "未命名作品", text: importText }));
        if (!r?.workId) throw new Error(`导入返回为空（${shape(r)}）：前端与 Host 版本可能不一致。请点「刷新」，或重装插件后再试。`);
        setCandidates(Array.isArray(r.candidates) ? r.candidates : []);
        mergeLocalWork(r);
        setImportText(""); setImportTitle("");
        await load(r.workId);
        return r;
      }, "导入完成；勾一个候选角色，建卡后就能开聊。");

      const doImportFile = async (file) => {
        if (!file) return;
        const bytes = new Uint8Array(await file.arrayBuffer());
        const dataBase64 = toBase64(bytes);
        await run(async () => {
          const r = unwrap(await remote.importFile(sessionId, {
            title: importTitle.trim() || file.name.replace(/\.[^.]+$/, ""),
            fileName: file.name,
            dataBase64,
          }));
          if (!r?.workId) throw new Error(`文件导入返回为空（${shape(r)}）：请点「刷新」，或重装插件后再试；也可以先把 TXT 内容粘贴到正文框导入。`);
          setCandidates(Array.isArray(r.candidates) ? r.candidates : []);
          mergeLocalWork(r);
          setImportTitle("");
          await load(r.workId);
          return r;
        }, "导入完成；勾一个候选角色，建卡后就能开聊。");
      };

      const loadCandidates = async (id) => {
        const r = await run(async () => unwrap(await remote.candidates(sessionId, { workId: id })), "");
        if (r) setCandidates(r.candidates ?? []);
      };

      const pickWork = (id) => {
        setWorkId(id);
        setChatSessionId(""); setMessages([]); setChatTitle("");
        loadCandidates(id);
      };

      const doImportPath = () => run(async () => {
        const filePath = importPath.trim();
        if (!filePath) throw new Error("先填本机文件路径，例如 D:\\books\\book.epub。");
        const r = unwrap(await remote.importPath(sessionId, {
          title: importTitle.trim() || filePath.split(/[\\/]/).pop().replace(/\.[^.]+$/, ""),
          path: filePath,
        }));
        if (!r?.workId) throw new Error(`路径导入返回为空（${shape(r)}）：请点「刷新」，或重装插件后再试。`);
        setCandidates(Array.isArray(r.candidates) ? r.candidates : []);
        mergeLocalWork(r);
        setImportPath("");
        await load(r.workId);
        return r;
      }, "导入完成；勾一个候选角色，建卡后就能开聊。");

      const doCreateCard = (name) => run(async () => {
        const r = unwrap(await remote.createCard(sessionId, { workId, name, deep: deepCard }));
        await load(workId);
        return r;
      }, deepCard ? `角色卡「${name}」已深度生成；点「开始对话」。` : `角色卡「${name}」已建好；点「开始对话」。`);

      const doStart = (character) => run(async () => {
        const started = unwrap(await remote.start(sessionId, { workId, characterId: character.characterId }));
        const chatSession = started.session;
        setChatSessionId(chatSession.sessionId);
        setChatTitle(character.name);
        setMessages([]);
        const opened = unwrap(await remote.opening(sessionId, { chatSessionId: chatSession.sessionId }));
        setMessages([{ role: "assistant", text: opened.text, scene: opened.scene }]);
        return started;
      }, "");

      const doSend = () => run(async () => {
        const message = inputText.trim();
        if (!message || !chatSessionId) return null;
        setInputText("");
        setMessages((list) => [...list, { role: "user", text: message }]);
        const started = unwrap(await remote.chatStart(sessionId, { chatSessionId, message }));
        setOperationId(started.operationId);
        let terminal = false;
        try {
          const deadline = Date.now() + 30 * 60 * 1000;
          while (Date.now() < deadline) {
            const polled = unwrap(await remote.chatPoll(sessionId, { chatSessionId, operationId: started.operationId }));
            if (polled.status === "done") {
              terminal = true;
              const result = polled.result;
              setMessages((list) => [...list, { role: "assistant", text: result.reply, intention: result.intention }]);
              return result;
            }
            if (polled.status === "error") throw new Error(polled.error || "生成失败。");
            if (polled.status === "cancelled") {
              terminal = true;
              return null;
            }
            await new Promise((resolve) => setTimeout(resolve, polled.pollAfterMs ?? 300));
          }
          throw new Error("等待回复超时；已停止这次生成。");
        } finally {
          if (!terminal) remote.chatCancel(sessionId, { chatSessionId, operationId: started.operationId }).catch(() => undefined);
          setOperationId("");
        }
      }, "");

      const doStop = () => {
        if (!operationId) return;
        remote.chatCancel(sessionId, { chatSessionId, operationId }).catch(() => undefined);
      };

      const doReset = (mode) => run(async () => {
        await remote.reset(sessionId, { chatSessionId, mode });
        setMessages([]);
        return true;
      }, mode === "forget" ? "已重置对话与关系记忆。" : "已清空对话，角色卡保留。");

      const works = data?.works ?? [];
      const characters = (data?.characters ?? []).filter((c) => !workId || c.workId === workId);

      if (phase === "loading") return h("div", { style: S.root }, h("div", { style: S.empty }, "正在打开角色面板…"));
      if (phase === "error") return h("div", { style: S.root }, h("div", { style: S.head }, h("div", { style: S.title }, "角色")), h("div", { style: S.error }, error));

      return h("div", { style: S.root },
        h("div", { style: S.head },
          h("div", { style: S.title }, "书中人",
            h("span", { style: { color: C.faint, fontSize: 10.5, fontWeight: 400, marginLeft: 6 } }, `v${PANEL_VERSION}`)),
          h("button", { type: "button", style: S.ghost, onClick: () => load(workId), disabled: busy, title: "刷新" }, "刷新"),
        ),
        h("div", { style: S.sub }, "导入一本小说，选一个人物；他会带着原著的记忆、口吻与边界跟你说话。聊天不会改动正文。"),
        data?.dataRoot ? h("div", { style: { color: C.faint, fontSize: 10.5, margin: "-4px 0 8px", wordBreak: "break-all" } }, `工作区：${data.dataRoot}`) : null,
        error ? h("div", { style: S.error }, error) : null,
        notice ? h("div", { style: S.notice }, notice) : null,

        !works.length ? h("div", { style: S.card },
          h("div", { style: { fontWeight: 600, marginBottom: 4 } }, "第一次见面"),
          h("div", { style: S.label }, "作品名"),
          h("input", { style: S.input, value: importTitle, placeholder: "例如：山月记", onChange: (e) => setImportTitle(e.target.value) }),
          h("div", { style: S.label }, "正文（TXT/MD；也可以选文件）"),
          h("textarea", { style: S.area, value: importText, placeholder: "把小说/你的原创稿粘贴在这里……", onChange: (e) => setImportText(e.target.value) }),
          h("div", { style: { ...S.row, marginTop: 8 } },
            h("input", {
              type: "file", accept: ".txt,.md,.markdown,.epub,.docx,text/plain,application/epub+zip,application/vnd.openxmlformats-officedocument.wordprocessingml.document", style: { fontSize: 12 },
              onChange: async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setImportTitle(file.name.replace(/\.[^.]+$/, ""));
                e.target.value = "";
                await doImportFile(file);
              },
            }),
            h("button", { type: "button", style: S.primary, disabled: busy, onClick: doImport }, busy ? "导入中…" : "导入作品"),
          ),
          h("div", { style: S.label }, "或本机文件路径（TXT/MD/EPUB/DOCX；大文件推荐这个）"),
          h("div", { style: S.row },
            h("input", {
              style: { ...S.input, flex: 1 }, value: importPath, placeholder: "D:\\books\\book.epub",
              onChange: (e) => setImportPath(e.target.value),
            }),
            h("button", { type: "button", style: S.primary, disabled: busy, onClick: doImportPath }, busy ? "…" : "从路径导入"),
          ),
        ) : null,

        works.length ? h("div", { style: S.card },
          h("div", { style: S.label }, "作品"),
          h("div", { style: S.row },
            works.map((w) => h("button", {
              key: w.workId, type: "button", disabled: busy, style: S.item(workId === w.workId), onClick: () => pickWork(w.workId),
            }, h("div", { style: { fontWeight: 600 } }, w.title),
              h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 2 } }, `${w.chapterCount} 章 · ${w.wordCount} 字`))),
          ),
          h("div", { style: { ...S.row, marginTop: 6 } },
            h("button", { type: "button", style: S.ghost, disabled: busy, onClick: () => loadCandidates(workId) }, "候选角色"),
            h("button", { type: "button", style: S.ghost, disabled: busy, onClick: () => { setCandidates([]); setImportText(""); setImportTitle(""); } }, "导入另一本"),
          ),
        ) : null,

        candidates.length ? h("div", { style: S.card },
          h("div", { style: { fontWeight: 600, marginBottom: 4 } }, "候选角色"),
          h("div", { style: S.sub }, "先建卡；卡里的字段可以之后补。点名字建卡。"),
          h("label", { style: { display: "flex", alignItems: "center", gap: 6, color: C.muted, fontSize: 11.5, margin: "0 0 8px" } },
            h("input", { type: "checkbox", checked: deepCard, onChange: (e) => setDeepCard(e.target.checked) }),
            "深度建卡（LLM 抽字段并校验原文引文，较慢）",
          ),
          candidates.slice(0, 24).map((c) => h("button", {
            key: c.name, type: "button", style: S.item(false), disabled: busy, onClick: () => doCreateCard(c.name),
          }, h("div", { style: { fontWeight: 600 } }, c.name,
            h("span", { style: { ...S.chip, marginLeft: 6 } }, `${c.count} 次`)),
            h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 2 } }, `首次出场：第 ${c.firstChapterIndex} 章`))),
        ) : null,

        h("div", { style: S.card },
          h("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 4 } },
            h("div", { style: { fontWeight: 600 } }, "人物"),
            h("span", { style: { color: C.muted, fontSize: 11.5 } }, `${characters.length} 张卡`),
            h("button", { type: "button", style: { ...S.ghost, marginLeft: "auto" }, disabled: busy || !workId, onClick: () => loadCandidates(workId) }, "候选角色"),
          ),
          !characters.length ? h("div", { style: S.empty }, "还没有角色卡。先导入作品，点「候选角色」，再点一个名字建卡。") : null,
          characters.map((c) => h("div", { key: c.characterId, style: { borderTop: `1px solid ${C.line}`, padding: "8px 0" } },
            h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
              h("div", { style: { flex: 1 } },
                h("div", { style: { fontWeight: 600 } }, c.name),
                h("div", { style: { color: C.muted, fontSize: 11.5 } }, `${c.role}${c.aliases?.length ? ` · ${c.aliases.join("、")}` : ""}`)),
              h("button", { type: "button", style: S.primary, disabled: busy, onClick: () => doStart(c) }, "开始对话"),
            ),
          )),
        ),

        chatSessionId ? h("div", { style: S.card },
          h("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 6 } },
            h("div", { style: { fontWeight: 600, flex: 1 } }, `与 ${chatTitle} 的对话`),
            operationId ? h("button", { type: "button", style: S.ghost, onClick: doStop }, "停止") : null,
            h("button", { type: "button", style: S.ghost, disabled: busy, onClick: () => doReset("dialogue") }, "清空对话"),
            h("button", { type: "button", style: S.ghost, disabled: busy, onClick: () => doReset("forget") }, "忘记我"),
          ),
          h("div", { ref: chatRef, style: S.chat },
            messages.length ? messages.map((m, i) => h("div", { key: i, style: S.bubble(m.role === "user") }, m.text)) : h("div", { style: S.empty }, "他还没开口。"),
            busy ? h("div", { style: { ...S.bubble(false), color: C.muted } }, "……") : null,
          ),
          h("div", { style: { ...S.row, marginTop: 8 } },
            h("input", {
              style: { ...S.input, flex: 1 }, value: inputText, placeholder: "说点什么……",
              onChange: (e) => setInputText(e.target.value),
              onKeyDown: (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); doSend(); } },
            }),
            h("button", { type: "button", style: S.primary, disabled: busy || !inputText.trim(), onClick: doSend }, busy ? "…" : "说"),
          ),
          h("div", { style: { color: C.faint, fontSize: 11, marginTop: 6 } }, "这是虚构角色互动；记忆只存在本机 .dsh-novel-character/。"),
        ) : null,

      );
    }

    const TAB_ID = "dsh-novel-character";
    const TAB_KIND = "novel-character";

    function OpenButton({ open }) {
      return h("button", {
        type: "button", onClick: open, title: "打开角色面板",
        style: {
          border: "1px solid var(--dsw-alias-border-l1,#e8e7e0)",
          background: "var(--dsw-alias-bg-l1,#fff)",
          color: "var(--dsw-alias-label-primary,#292f2b)",
          borderRadius: 8, padding: "3px 9px", cursor: "pointer", fontSize: 12,
        },
      }, "角色");
    }

    return {
      inject: ["slots", "remote"],
      async apply(ctx) {
        let remote = null;
        try {
          const dispose = await ctx.remote.$mount(REMOTE);
          remote = ctx.get("remote.characterPanel") ?? null;
          if (typeof dispose === "function") ctx.effect(() => () => { try { dispose(); } catch { /* gone */ } });
          if (!remote) console.error("[novel-character] remote.characterPanel 未注册");
        } catch (e) { console.error("[novel-character] remote mount 失败", e); }

        const seat = ctx.inject(["sidebarRightTabs", "sidebarRight"], (scoped) => {
          const tabs = scoped.get("sidebarRightTabs");
          const right = scoped.get("sidebarRight");
          if (!tabs || !right) return;
          scoped.effect(() => tabs.register({
            id: TAB_ID, kind: TAB_KIND, priority: "extension", keepMounted: true, title: () => "角色",
            guide: [{ id: TAB_ID, order: 21, title: () => "角色", description: () => "导入作品、建角色卡、和书中人聊天" }],
          }), "novel-character: tab type");
          scoped.effect(() => scoped.slots.inject("sidebar.right.pane.tab", () => scoped.slots.register(
            { name: "sidebar.right.pane.tab", key: TAB_ID, inject: (sessionId) => ({ sessionId, remote }) }, Panel)), "novel-character: tab body");
          scoped.effect(() => scoped.slots.inject("conversation.session.header.utilities", () => scoped.slots.register(
            { name: "conversation.session.header.utilities", id: "dsh-novel-character-open", order: 37,
              inject: () => ({ open: () => { try { right.openTab(TAB_KIND); } catch (e) { console.error("[novel-character] openTab", e); } } }) }, OpenButton)), "novel-character: header button");
        });
        ctx.effect(() => () => { try { seat?.(); } catch { /* gone */ } });
      },
    };
  },
});
