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
        invoke("setBoundary", [param("options", obj)]),
        invoke("getAvatar", [param("options", obj)]),
        invoke("setAvatar", [param("options", obj)]),
        invoke("removeAvatar", [param("options", obj)]),
        invoke("searchAvatarImages", [param("options", obj)]),
        invoke("searchAvatarWorks", [param("options", obj)]),
        invoke("avatarCharacters", [param("options", obj)]),
        invoke("fetchAvatarImage", [param("options", obj)]),
        invoke("chat", [param("options", obj)]),
        invoke("chatStart", [param("options", obj)]),
        invoke("chatPoll", [param("options", obj)]),
        invoke("chatCancel", [param("options", obj)]),
        invoke("reset", [param("options", obj)]),
        invoke("notes", [param("options", obj)]),
        invoke("saveNote", [param("options", obj)]),
      ],
    };

    const PANEL_VERSION = "0.3.6";
    const THEMES = [
      { id: "paper", name: "素纸", v: { l0: "#f7f6f2", l1: "#ffffff", l2: "#f1efe9", ink: "#262b27", muted: "#6b716a", faint: "#8d928b", line: "#e5e4de", accent: "#3f6b55" } },
      { id: "celadon", name: "青瓷", v: { l0: "#edf3ee", l1: "#fbfdfb", l2: "#e0ebe3", ink: "#24352b", muted: "#5d7264", faint: "#8aa091", line: "#ccdcd1", accent: "#4f7a62" } },
      { id: "night", name: "夜雨", v: { l0: "#1d232a", l1: "#262e37", l2: "#202832", ink: "#e7edf3", muted: "#a7b4c1", faint: "#778696", line: "#3a4653", accent: "#7fb8a4" } },
      { id: "sepia", name: "暖棕", v: { l0: "#f4ede2", l1: "#fffaf2", l2: "#ece0d0", ink: "#3d3128", muted: "#786658", faint: "#a08d7d", line: "#ddcdbb", accent: "#9a6846" } },
      { id: "indigo", name: "黛蓝", v: { l0: "#eef1f6", l1: "#fbfcff", l2: "#e1e7f0", ink: "#253247", muted: "#5f6e84", faint: "#8e9cb0", line: "#ccd5e2", accent: "#4d6f9e" } },
      { id: "forest", name: "墨绿", v: { l0: "#edf1ed", l1: "#f9fcf8", l2: "#dfe8df", ink: "#26352a", muted: "#586b5d", faint: "#879b8b", line: "#c8d6ca", accent: "#3f6f4d" } },
      { id: "rose", name: "樱粉", v: { l0: "#faf0f1", l1: "#fffafb", l2: "#f3e2e5", ink: "#402d31", muted: "#82666c", faint: "#b0969b", line: "#e6ced3", accent: "#a95f70" } },
      { id: "sand", name: "沙金", v: { l0: "#f7f3e9", l1: "#fffdf7", l2: "#eee7d6", ink: "#3b3528", muted: "#766d59", faint: "#a29984", line: "#ded4bf", accent: "#9b7b3e" } },
      { id: "slate", name: "雾灰", v: { l0: "#f0f2f3", l1: "#fbfcfc", l2: "#e4e8ea", ink: "#293136", muted: "#626e75", faint: "#919ca2", line: "#ccd4d8", accent: "#506d78" } },
      { id: "plum", name: "紫檀", v: { l0: "#f3eff4", l1: "#fcfafe", l2: "#e8e1ec", ink: "#352b3b", muted: "#6f6078", faint: "#9c8ba5", line: "#d6cadb", accent: "#735287" } },
      { id: "ocean", name: "海盐", v: { l0: "#edf5f7", l1: "#f9fdff", l2: "#dfecef", ink: "#22363b", muted: "#567078", faint: "#879ea4", line: "#c6dade", accent: "#3e7b86" } },
      { id: "mono", name: "墨白", v: { l0: "#f5f5f5", l1: "#ffffff", l2: "#e9e9e9", ink: "#1f1f1f", muted: "#666666", faint: "#999999", line: "#d6d6d6", accent: "#444444" } },
    ];
    const AVATAR_STYLES = [
      { id: "ink", name: "墨", bg: "#2f3a36", fg: "#f4f1e8" },
      { id: "moon", name: "月", bg: "#3f4c63", fg: "#eef3ff" },
      { id: "bamboo", name: "竹", bg: "#3f6247", fg: "#f1f8ec" },
      { id: "fox", name: "狐", bg: "#8a4e35", fg: "#fff3e8" },
      { id: "crane", name: "鹤", bg: "#6b6257", fg: "#fffaf0" },
      { id: "mountain", name: "山", bg: "#4a4f5c", fg: "#eef0f5" },
    ];
    const KAOMOJI = [
      "(｡･ω･｡)", "（￣▽￣）", "(╯°□°）╯", "ヽ(￣▽￣)ノ", "(；′⌒`)", "(・∀・)", "(๑•̀ㅂ•́)و✧",
      "orz", "_(:з」∠)_", "(。-ω-)zzz", "（；´д｀）ゞ", "(´･_･`)", "(￣^￣)", "ヽ(´ー｀)ノ",
      "(｀∀´)Ψ", "(=ﾟωﾟ)ﾉ", "(๑´ㅂ`๑)", "(*/ω＼*)", "(ノಠ益ಠ)ノ", "┑(￣Д ￣)┍",
    ];
    const EMOJI = ["😀", "😌", "😏", "😶", "😑", "🙂", "😮", "😢", "😤", "😴", "🤔", "🙃", "👀", "🌧️", "🌙", "🍵", "🕯️", "📜", "🗡️", "🌸", "🍂", "🪶", "🫧", "✨"];
    const STICKERS = [
      { id: "smile", name: "微笑", glyph: "🙂", bg: "#eef3ee" },
      { id: "laugh", name: "大笑", glyph: "😄", bg: "#fff1d6" },
      { id: "speechless", name: "无语", glyph: "😑", bg: "#eceff2" },
      { id: "angry", name: "生气", glyph: "😠", bg: "#fbe4e0" },
      { id: "shy", name: "害羞", glyph: "😳", bg: "#fbe8ef" },
      { id: "think", name: "思考", glyph: "🤔", bg: "#e9edf7" },
      { id: "sleepy", name: "困了", glyph: "😴", bg: "#e8e4f2" },
      { id: "clap", name: "鼓掌", glyph: "👏", bg: "#f4ecd0" },
    ];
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
      const [showImport, setShowImport] = React.useState(false);
      const [chatSessionId, setChatSessionId] = React.useState("");
      const [chatTitle, setChatTitle] = React.useState("");
      const [chatCharacterId, setChatCharacterId] = React.useState("");
      const [operationId, setOperationId] = React.useState("");
      const [themeId, setThemeId] = React.useState(() => {
        try { return window.localStorage.getItem("dsh-novel-character.theme") || "paper"; } catch { return "paper"; }
      });
      const [memoryChapter, setMemoryChapter] = React.useState(1);
      const [chatBoundary, setChatBoundary] = React.useState(1);
      const [avatars, setAvatars] = React.useState({});
      const [avatarEditor, setAvatarEditor] = React.useState("");
      const [showEmoji, setShowEmoji] = React.useState(false);
      const [messages, setMessages] = React.useState([]);
      const [inputText, setInputText] = React.useState("");
      const chatRef = React.useRef(null);
      const sending = React.useRef(false);
      const clearChat = React.useCallback(() => {
        setChatSessionId(""); setChatCharacterId(""); setMessages([]); setChatTitle("");
        setInputText(""); setShowEmoji(false); setAvatarEditor(""); setOperationId("");
      }, []);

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
        clearChat();
        setShowImport(false);
        setImportText(""); setImportPath(""); setImportTitle("");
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
      }, [clearChat]);

      React.useEffect(() => { load(); }, [load]);
      React.useEffect(() => {
        const work = data?.works?.find((w) => w.workId === workId);
        if (work?.chapterCount) setMemoryChapter(work.chapterCount);
      }, [workId]);
      React.useEffect(() => {
        try { window.localStorage.setItem("dsh-novel-character.theme", themeId); } catch { /* ignore */ }
      }, [themeId]);
      React.useEffect(() => {
        let cancelled = false;
        const cards = data?.characters ?? [];
        if (!remote || !sessionId || !cards.length) return undefined;
        Promise.all(cards.map(async (card) => {
          try {
            const value = unwrap(await remote.getAvatar(sessionId, { characterId: card.characterId }));
            return [card.characterId, value];
          } catch {
            return [card.characterId, null];
          }
        })).then((entries) => {
          if (!cancelled) setAvatars(Object.fromEntries(entries.filter((entry) => entry[1])));
        });
        return () => { cancelled = true; };
      }, [data?.characters, remote, sessionId]);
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
        await run(async () => {
          const limit = 50 * 1024 * 1024;
          if (file.size > limit) throw new Error("文件太大。上限 50 MiB，超出 " + (file.size - limit) + " 字节。");
          const bytes = new Uint8Array(await file.arrayBuffer());
          const dataBase64 = toBase64(bytes);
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
        clearChat();
        setShowImport(false);
        setCandidates([]);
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
        if (!r?.characterId) throw new Error("没有收到角色卡，请刷新后确认。");
        await load(workId);
        if (deepCard && r.degraded !== false) {
          setNotice(`角色卡「${name}」已保存为草稿。深度生成未完成（${r.reason || "模型未返回有效结果"}）。`);
        } else if (deepCard && r.warning) {
          setNotice(`角色卡「${name}」已保存。${r.warning}。`);
        } else {
          setNotice(`角色卡「${name}」${deepCard ? "已深度生成" : "已建好"}，可以开始对话。`);
        }
        return r;
      });

      const selectedChapter = () => {
        const chapter = Number(memoryChapter);
        if (!Number.isSafeInteger(chapter) || chapter < 1 || chapter > maxChapter) {
          throw new Error(`请输入 1 到 ${maxChapter} 之间的整数章号。`);
        }
        return chapter;
      };

      const doStart = (character) => run(async () => {
        const chapter = selectedChapter();
        const work = data?.works?.find((item) => item.workId === workId);
        const maxImported = Math.max(1, Number(work?.chapterCount) || chapter);
        const started = unwrap(await remote.start(sessionId, {
          workId,
          characterId: character.characterId,
          boundary: { mode: "reader", readerThrough: maxImported, characterAt: chapter },
        }));
        const chatSession = started.session;
        setChatSessionId(chatSession.sessionId);
        setChatTitle(character.name);
        setChatCharacterId(character.characterId);
        setChatBoundary(Number(chatSession.boundary?.characterAt ?? chapter));
        setMessages([]);
        const opened = unwrap(await remote.opening(sessionId, { chatSessionId: chatSession.sessionId }));
        setMessages([{ role: "assistant", text: opened.text, scene: opened.scene }]);
        return started;
      }, "");

      const doApplyBoundary = () => run(async () => {
        if (!chatSessionId) return null;
        const chapter = selectedChapter();
        const updated = unwrap(await remote.setBoundary(sessionId, { chatSessionId, chapterIndex: chapter }));
        const actual = Number(updated.boundary?.characterAt ?? chapter);
        setChatBoundary(actual);
        setMemoryChapter(actual);
        setNotice(`从下一条消息起，角色记忆到第 ${actual} 章。历史消息仍保留，可能含后续章节信息。`);
        return updated;
      });

      const loadAvatar = async (characterId) => {
        const value = unwrap(await remote.getAvatar(sessionId, { characterId }));
        setAvatars((old) => ({ ...old, [characterId]: value }));
      };

      const doSend = async () => {
        if (busy || sending.current || !inputText.trim() || !chatSessionId) return;
        sending.current = true;
        try { await run(sendMessage); }
        finally { sending.current = false; }
      };

      const sendMessage = async () => {
        const message = inputText.trim();
        setInputText("");
        const pending = { role: "user", text: message };
        setMessages((list) => [...list, pending]);
        let started;
        let terminal = false;
        try {
          started = unwrap(await remote.chatStart(sessionId, { chatSessionId, message }));
          setOperationId(started.operationId);
          const deadline = Date.now() + 30 * 60 * 1000;
          while (Date.now() < deadline) {
            const polled = unwrap(await remote.chatPoll(sessionId, { chatSessionId, operationId: started.operationId }));
            if (polled.status === "done") {
              terminal = true;
              const result = polled.result;
              if (result.persistenceWarning) setNotice(result.persistenceWarning);
              setMessages((list) => [...list, { role: "assistant", text: result.reply, intention: result.intention }]);
              return result;
            }
            if (polled.status === "error") throw new Error(polled.error || "生成失败。");
            if (polled.status === "cancelled") {
              terminal = true;
              setMessages(list => list.filter(item => item !== pending));
              setInputText(current => current || message);
              setNotice("已停止生成，本次消息未保存。");
              return null;
            }
            await new Promise((resolve) => setTimeout(resolve, polled.pollAfterMs ?? 300));
          }
          throw new Error("等待回复超时；已停止这次生成。");
        } catch (error) {
          setMessages(list => list.filter(item => item !== pending));
          setInputText(current => current || message);
          throw error;
        } finally {
          if (!terminal && started?.operationId) remote.chatCancel(sessionId, { chatSessionId, operationId: started.operationId }).catch(() => undefined);
          setOperationId("");
        }
      };

      const doStop = async () => {
        if (!operationId) return;
        try {
          const stopped = unwrap(await remote.chatCancel(sessionId, { chatSessionId, operationId }));
          if (stopped?.status === "pending") setNotice("回复已进入保存阶段，将保留本次对话并停止反思。");
        } catch {
          setError("未能确认停止，请等待回复状态更新。");
        }
      };

      const doReset = (mode) => run(async () => {
        unwrap(await remote.reset(sessionId, { chatSessionId, mode }));
        setMessages([]);
        setInputText("");
        return true;
      }, mode === "forget" ? "已清除该角色的关系与记忆。其他会话保留历史文字，不再用于对话。" : "已清空对话，角色卡保留。");

      const works = data?.works ?? [];
      const activeWork = works.find((w) => w.workId === workId);
      const maxChapter = Math.max(1, Number(activeWork?.chapterCount) || 1);
      const theme = THEMES.find((item) => item.id === themeId) ?? THEMES[0];
      const themeVars = {
        "--dsw-alias-bg-l0": theme.v.l0,
        "--dsw-alias-bg-l1": theme.v.l1,
        "--dsw-alias-bg-l2": theme.v.l2,
        "--dsw-alias-label-primary": theme.v.ink,
        "--dsw-alias-label-secondary": theme.v.muted,
        "--dsw-alias-label-tertiary": theme.v.faint,
        "--dsw-alias-border-l1": theme.v.line,
        "--dsw-alias-brand-primary": theme.v.accent,
      };
      const characters = (data?.characters ?? []).filter((c) => !workId || c.workId === workId);

      if (phase === "loading") return h("div", { style: S.root }, h("div", { style: S.empty }, "正在打开角色面板…"));
      if (phase === "error") return h("div", { style: S.root }, h("div", { style: S.head }, h("div", { style: S.title }, "角色")), h("div", { style: S.error }, error));

      const Avatar = ({ character, size = 34 }) => {
        const info = avatars[character.characterId];
        const meta = info ? info.meta : character.avatar;
        const style = AVATAR_STYLES.find((item) => item.id === meta?.style) ?? AVATAR_STYLES[0];
        const box = { width: size, height: size, borderRadius: "50%", flexShrink: 0, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", background: style.bg, color: style.fg, fontWeight: 700, fontSize: Math.max(12, size * 0.4) };
        if (info?.dataUrl) return h("img", { src: info.dataUrl, alt: character.name, style: { ...box, objectFit: "cover" } });
        return h("div", { style: box, title: "内置形象" }, String(character.name ?? "?").slice(0, 1));
      };

      const AvatarSheet = ({ character, onClose }) => {
        const [tab, setTab] = React.useState("web");
        const [query, setQuery] = React.useState(`${character.name} 动画 形象`);
        const [engine, setEngine] = React.useState("baidu");
        const [results, setResults] = React.useState([]);
        const [selected, setSelected] = React.useState(null);
        const [officialQuery, setOfficialQuery] = React.useState(`${activeWork?.title ?? ""} ${character.name}`.trim());
        const [works, setWorks] = React.useState([]);
        const [chosenWork, setChosenWork] = React.useState(null);
        const [official, setOfficial] = React.useState([]);
        const [selectedOfficial, setSelectedOfficial] = React.useState(null);
        const [busy, setBusy] = React.useState("");
        const [error, setError] = React.useState("");
        const [message, setMessage] = React.useState("");

        const task = async (label, fn) => {
          setBusy(label); setError(""); setMessage("");
          try { return await fn(); } catch (err) { setError(String(err?.message ?? err)); return null; } finally { setBusy(""); }
        };
        const change = async () => {
          await loadAvatar(character.characterId).catch(() => {});
        };
        const searchWeb = () => task("搜索", async () => {
          const value = unwrap(await remote.searchAvatarImages(sessionId, { query, engine }));
          setResults(Array.isArray(value.images) ? value.images : []);
          setSelected(null);
          if (!value.ok) setError(value.error || "没有找到图片。");
        });
        const searchWorks = () => task("官方", async () => {
          const value = unwrap(await remote.searchAvatarWorks(sessionId, { query: officialQuery }));
          setWorks(Array.isArray(value.works) ? value.works : []);
          setChosenWork(null); setOfficial([]); setSelectedOfficial(null);
          if (!value.ok) setError("没有找到作品；可改关键词或切到网页搜图。");
        });
        const pickWork = (work) => task("角色", async () => {
          const value = unwrap(await remote.avatarCharacters(sessionId, { source: work.source, sourceId: work.sourceId }));
          const all = Array.isArray(value.characters) ? value.characters : [];
          const key = (text) => String(text ?? "").normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");
          const target = key(character.name);
          const matched = all.filter((item) => {
            const names = [item.name, item.nativeName, ...(item.aliases ?? [])].map(key).filter(Boolean);
            return names.some((name) => name.includes(target) || target.includes(name));
          });
          setChosenWork(work);
          setOfficial((matched.length ? matched : all).slice(0, 18));
          setSelectedOfficial(null);
        });
        const save = (dataBase64, mime, source) => task("保存", async () => {
          await remote.setAvatar(sessionId, { characterId: character.characterId, dataBase64, mime, source });
          await change();
          setMessage("已保存到本机；只作创作参考。");
          return true;
        });
        const useWeb = () => {
          if (!selected) return;
          return task("保存", async () => {
            const fetched = unwrap(await remote.fetchAvatarImage(sessionId, { url: selected.imageUrl || selected.thumbUrl }));
            await remote.setAvatar(sessionId, {
              characterId: character.characterId, dataBase64: fetched.dataBase64, mime: fetched.mime,
              source: { kind: selected.source || "web-image", pageUrl: selected.pageUrl, imageUrl: selected.imageUrl, credit: selected.title || selected.source || "网页搜图", query },
            });
            await change(); setMessage("已保存到本机；只作创作参考。");
          });
        };
        const useOfficial = () => {
          if (!selectedOfficial) return;
          return task("保存", async () => {
            const fetched = unwrap(await remote.fetchAvatarImage(sessionId, { url: selectedOfficial.imageUrl || selectedOfficial.thumbUrl }));
            await remote.setAvatar(sessionId, {
              characterId: character.characterId, dataBase64: fetched.dataBase64, mime: fetched.mime,
              source: { kind: selectedOfficial.source || chosenWork?.source || "official", pageUrl: selectedOfficial.pageUrl, imageUrl: selectedOfficial.imageUrl, credit: `${chosenWork?.title ?? ""} · ${selectedOfficial.name ?? ""}` },
            });
            await change(); setMessage("已保存到本机；只作创作参考。");
          });
        };
        const upload = (file) => {
          if (!file) return;
          return task("上传", async () => {
            if (file.size > 2 * 1024 * 1024) throw new Error("图片上限 2 MB。");
            const base64 = toBase64(new Uint8Array(await file.arrayBuffer()));
            await remote.setAvatar(sessionId, { characterId: character.characterId, dataBase64: base64, mime: file.type || "image/png", source: { kind: "upload", credit: "作者上传" } });
            await change(); setMessage("已保存到本机；只作创作参考。");
          });
        };
        const remove = () => task("清除", async () => {
          await remote.removeAvatar(sessionId, { characterId: character.characterId });
          await change(); setMessage("已清除本地形象。");
        });
        const tabButton = (key, label) => h("button", {
          key, type: "button", onClick: () => setTab(key),
          style: { flex: 1, border: 0, borderRadius: 7, padding: "5px 0", cursor: "pointer", fontFamily: "inherit", fontSize: 11.5, fontWeight: tab === key ? 600 : 400, background: tab === key ? C.card : "transparent", color: tab === key ? C.ink : C.muted },
        }, label);
        const grid = (items, chosen, setChosen) => h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 6, marginTop: 8 } },
          items.map((item, index) => h("button", {
            key: `${item.imageUrl || item.sourceId}-${index}`, type: "button",
            onClick: () => setChosen(item),
            style: { border: `1px solid ${chosen === item ? C.accent : C.line}`, background: C.card, borderRadius: 7, padding: 3, cursor: "pointer", overflow: "hidden", textAlign: "left" },
          },
            h("img", { src: item.thumbUrl || item.imageUrl, alt: item.name || character.name, style: { width: "100%", aspectRatio: "1 / 1", objectFit: "cover", borderRadius: 4, display: "block" } }),
            h("div", { style: { color: C.muted, fontSize: 9, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, item.name || item.title || item.source || ""),
          )));
        return h("div", { style: { background: C.soft, border: `1px solid ${C.line}`, borderRadius: 9, padding: 9, marginTop: 8 } },
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h(Avatar, { character, size: 48 }),
            h("div", { style: { flex: 1, minWidth: 0 } },
              h("div", { style: { fontWeight: 600 } }, `形象 · ${character.name}`),
              h("div", { style: { color: C.faint, fontSize: 10 } }, "只作本地创作参考；确认后显示在人物卡")),
            h("button", { type: "button", style: S.ghost, onClick: onClose }, "关闭")),
          h("div", { style: { color: C.muted, fontSize: 10.5, margin: "6px 0" } }, "内置形象"),
          h("div", { style: S.row }, AVATAR_STYLES.map((style) => h("button", {
            key: style.id, type: "button", title: style.name, disabled: !!busy,
            style: { width: 27, height: 27, borderRadius: "50%", border: `1px solid ${C.line}`, background: style.bg, color: style.fg, cursor: "pointer", fontWeight: 700 },
            onClick: () => task("内置", async () => { await remote.setAvatar(sessionId, { characterId: character.characterId, builtinStyle: style.id }); await change(); setMessage("内置形象已更新。"); }),
          }, style.name))),
          h("div", { style: { display: "flex", gap: 2, background: C.line, borderRadius: 7, padding: 2, marginTop: 9 } },
            tabButton("web", "网页搜图"), tabButton("official", "官方匹配"), tabButton("upload", "上传")),
          tab !== "upload" ? h("div", { style: S.sub }, "搜索会将关键词发送给所选图片或作品服务。") : null,
          tab === "web" ? h("div", null,
            h("div", { style: { ...S.row, marginTop: 8 } },
              h("input", { style: { ...S.input, flex: 1, minWidth: 0 }, value: query, onChange: (e) => setQuery(e.target.value) }),
              h("select", { style: { ...S.input, width: 58 }, value: engine, onChange: (e) => setEngine(e.target.value) }, h("option", { value: "baidu" }, "百度"), h("option", { value: "bing" }, "Bing")),
              h("button", { type: "button", style: S.primary, disabled: !!busy, onClick: searchWeb }, busy === "搜索" ? "…" : "搜")),
            results.length ? grid(results, selected, setSelected) : h("div", { style: { color: C.faint, fontSize: 10.5, marginTop: 8 } }, "点「搜」才开始请求；结果仅作参考。"),
            h("button", { type: "button", style: { ...S.primary, width: "100%", marginTop: 8 }, disabled: !selected || !!busy, onClick: useWeb }, "使用这张"),
          ) : tab === "official" ? h("div", null,
            h("div", { style: { ...S.row, marginTop: 8 } },
              h("input", { style: { ...S.input, flex: 1, minWidth: 0 }, value: officialQuery, onChange: (e) => setOfficialQuery(e.target.value) }),
              h("button", { type: "button", style: S.primary, disabled: !!busy, onClick: searchWorks }, busy === "官方" ? "…" : "查")),
            !works.length && !chosenWork ? h("div", { style: { color: C.faint, fontSize: 10.5, marginTop: 8 } }, "Bangumi / AniList / Kitsu 查作品；选中后按角色名匹配。") : null,
            works.length && !chosenWork ? h("div", { style: { marginTop: 7 } }, works.slice(0, 6).map((work) => h("button", {
              key: `${work.source}-${work.sourceId}`, type: "button", style: { ...S.item(false), width: "100%", marginBottom: 4 }, onClick: () => pickWork(work),
            }, h("div", { style: { fontWeight: 600 } }, work.title), h("div", { style: { color: C.faint, fontSize: 10 } }, `${work.source}${work.year ? ` · ${work.year}` : ""}`)))) : null,
            chosenWork ? h("div", { style: { marginTop: 7 } },
              h("div", { style: { ...S.row } }, h("span", { style: { color: C.muted, fontSize: 10.5, flex: 1 } }, `已选：${chosenWork.title}`), h("button", { type: "button", style: S.ghost, onClick: () => setChosenWork(null) }, "换")),
              official.length ? grid(official, selectedOfficial, setSelectedOfficial) : h("div", { style: { color: C.faint, fontSize: 10.5 } }, "没有匹配到同名角色。"),
              h("button", { type: "button", style: { ...S.primary, width: "100%", marginTop: 8 }, disabled: !selectedOfficial || !!busy, onClick: useOfficial }, "使用这张"),
            ) : null,
          ) : h("div", { style: { marginTop: 8 } },
            h("div", { style: { color: C.faint, fontSize: 10.5, marginBottom: 6 } }, "选一张你有权使用的图；居中裁切，只存本机。"),
            h("label", { style: { ...S.ghost, display: "inline-flex", cursor: busy ? "default" : "pointer" } }, "选择本地图片",
              h("input", { type: "file", accept: "image/png,image/jpeg,image/webp", style: { display: "none" }, disabled: !!busy, onChange: (e) => { const file = e.target.files?.[0]; e.target.value = ""; upload(file); } })),
          ),
          h("div", { style: { ...S.row, marginTop: 7 } },
            h("button", { type: "button", style: S.ghost, disabled: !!busy, onClick: remove }, "清除本地形象"),
            h("span", { style: { color: C.faint, fontSize: 10 } }, "仅存本机；图片 ≤ 2 MB")),
          message ? h("div", { style: { color: C.ok, fontSize: 10.5, marginTop: 6 } }, message) : null,
          error ? h("div", { style: { color: C.danger, fontSize: 10.5, marginTop: 6 } }, error) : null,
        );
      };

      const renderRich = (text) => String(text ?? "").split(/(\[sticker:[a-z0-9_-]+\])/g).map((part, index) => {
        const match = /^\[sticker:([a-z0-9_-]+)\]$/.exec(part);
        if (!match) return part;
        const sticker = STICKERS.find((item) => item.id === match[1]);
        if (!sticker) return part;
        return h("span", {
          key: index,
          style: { display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 7px", borderRadius: 8, background: sticker.bg, verticalAlign: "middle", margin: "1px 0" },
        }, h("span", { style: { fontSize: 19, lineHeight: 1 } }, sticker.glyph), h("span", { style: { fontSize: 10.5, color: C.muted } }, sticker.name));
      });

      return h("div", { style: { ...S.root, ...themeVars } },
        h("div", { style: S.head },
          h("div", { style: S.title }, "书中人",
            h("span", { style: { color: C.faint, fontSize: 10.5, fontWeight: 400, marginLeft: 6 } }, `v${PANEL_VERSION}`)),
          h("select", {
            value: themeId, title: "底色",
            style: { ...S.input, width: 74, padding: "4px 5px", marginLeft: "auto", fontSize: 11 },
            onChange: (e) => setThemeId(e.target.value),
          }, THEMES.map((item) => h("option", { key: item.id, value: item.id }, item.name))),
          h("button", { type: "button", style: S.ghost, onClick: () => load(workId), disabled: busy, title: "刷新" }, "刷新"),
        ),
        h("div", { style: S.sub }, "导入和草稿建卡在本机完成。深度建卡与聊天会把原文片段、角色资料或对话记忆发送给当前模型。"),
        data?.dataRoot ? h("div", { style: { color: C.faint, fontSize: 10.5, margin: "-4px 0 8px", wordBreak: "break-all" } }, `工作区：${data.dataRoot}`) : null,
        error ? h("div", { style: S.error }, error) : null,
        notice ? h("div", { style: S.notice }, notice) : null,

        (!works.length || showImport) ? h("div", { style: S.card },
          h("div", { style: { fontWeight: 600, marginBottom: 4 } }, works.length ? "导入新作品" : "第一次见面"),
          h("div", { style: S.label }, "作品名"),
          h("input", { style: S.input, value: importTitle, placeholder: "例如：山月记", onChange: (e) => setImportTitle(e.target.value) }),
          h("div", { style: S.label }, "正文（TXT/MD；也可以选文件）"),
          h("textarea", { style: S.area, value: importText, placeholder: "把小说/你的原创稿粘贴在这里……", onChange: (e) => setImportText(e.target.value) }),
          h("div", { style: { ...S.row, marginTop: 8 } },
            h("input", {
              type: "file", disabled: busy, accept: ".txt,.md,.markdown,.epub,.docx,text/plain,application/epub+zip,application/vnd.openxmlformats-officedocument.wordprocessingml.document", style: { fontSize: 12 },
              onChange: async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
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
            h("button", { type: "button", style: S.ghost, disabled: busy, onClick: () => {
              setShowImport(!showImport); setImportText(""); setImportTitle(""); setImportPath("");
              setNotice(""); setError("");
            } }, showImport ? "取消导入" : "导入另一本"),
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
          h("div", { style: { ...S.row, margin: "4px 0 8px" } },
            h("span", { style: { color: C.muted, fontSize: 11.5 } }, "角色记忆到第"),
            h("input", {
              type: "number", min: 1, max: maxChapter, value: memoryChapter,
              style: { ...S.input, width: 66, padding: "5px 7px" },
              onChange: (e) => setMemoryChapter(e.target.value),
            }),
            h("span", { style: { color: C.muted, fontSize: 11.5 } }, `章 / 共 ${maxChapter} 章`),
            chatSessionId ? h("button", { type: "button", style: S.ghost, disabled: busy, onClick: doApplyBoundary }, "应用") : null,
          ),
          chatSessionId ? h("div", { style: { color: C.faint, fontSize: 10.5, marginBottom: 6 } }, `当前生效：第 ${chatBoundary} 章；调整从下一条消息开始。`) : null,
          !characters.length ? h("div", { style: S.empty }, "还没有角色卡。先导入作品，点「候选角色」，再点一个名字建卡。") : null,
          characters.map((c) => h("div", { key: c.characterId, style: { borderTop: `1px solid ${C.line}`, padding: "8px 0" } },
            h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
              h(Avatar, { character: c, size: 38 }),
              h("div", { style: { flex: 1 } },
                h("div", { style: { fontWeight: 600 } }, c.name),
                h("div", { style: { color: C.muted, fontSize: 11.5 } }, `${c.role}${c.aliases?.length ? ` · ${c.aliases.join("、")}` : ""}`)),
              h("button", { type: "button", style: S.ghost, disabled: busy, onClick: () => setAvatarEditor((current) => current === c.characterId ? "" : c.characterId) }, "形象"),
              h("button", { type: "button", style: S.primary, disabled: busy, onClick: () => doStart(c) }, "开始对话"),
            ),
            avatarEditor === c.characterId ? h(AvatarSheet, { character: c, onClose: () => setAvatarEditor("") }) : null,
          )),
        ),

        chatSessionId ? h("div", { style: S.card },
          h("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 6 } },
            h(Avatar, { character: characters.find((c) => c.characterId === chatCharacterId) ?? { characterId: chatCharacterId, name: chatTitle }, size: 28 }),
            h("div", { style: { fontWeight: 600, flex: 1 } }, `与 ${chatTitle} 的对话`),
            operationId ? h("button", { type: "button", style: S.ghost, onClick: doStop }, "停止") : null,
            h("button", { type: "button", style: S.ghost, disabled: busy, onClick: () => doReset("dialogue") }, "清空对话"),
            h("button", { type: "button", style: S.ghost, disabled: busy, onClick: () => {
              if (window.confirm("清空当前对话，并重置该角色所有会话的关系、记忆、身份和场景？其他会话的历史文字保留。")) doReset("forget");
            } }, "忘记我"),
          ),
          h("div", { ref: chatRef, style: S.chat },
            messages.length ? messages.map((m, i) => h("div", { key: i, style: S.bubble(m.role === "user") }, renderRich(m.text))) : h("div", { style: S.empty }, "他还没开口。"),
            busy ? h("div", { style: { ...S.bubble(false), color: C.muted } }, "……") : null,
          ),
          h("div", { style: { ...S.row, marginTop: 8 } },
            h("button", { type: "button", style: { ...S.ghost, padding: "5px 8px" }, title: "颜文字/表情", onClick: () => setShowEmoji((value) => !value) }, "☺"),
            h("input", {
              style: { ...S.input, flex: 1 }, value: inputText, placeholder: "说点什么……",
              onChange: (e) => setInputText(e.target.value),
              onKeyDown: (e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) { e.preventDefault(); doSend(); } },
            }),
            h("button", { type: "button", style: S.primary, disabled: busy || !inputText.trim(), onClick: doSend }, busy ? "…" : "说"),
          ),
          showEmoji ? h("div", { style: { background: C.soft, border: `1px solid ${C.line}`, borderRadius: 9, padding: 8, marginTop: 6 } },
            h("div", { style: { color: C.muted, fontSize: 11, marginBottom: 5 } }, "表情"),
            h("div", { style: { display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 6 } },
              EMOJI.map((emoji) => h("button", { key: emoji, type: "button", style: { border: 0, background: "transparent", fontSize: 17, cursor: "pointer", padding: 2 }, onClick: () => setInputText((value) => value + emoji) }, emoji))),
            h("div", { style: { color: C.muted, fontSize: 11, marginBottom: 5 } }, "颜文字"),
            h("div", { style: { display: "flex", flexWrap: "wrap", gap: 4 } },
              KAOMOJI.map((item) => h("button", { key: item, type: "button", style: { ...S.ghost, fontSize: 11, padding: "3px 6px" }, onClick: () => setInputText((value) => value + item) }, item))),
            h("div", { style: { color: C.muted, fontSize: 11, margin: "7px 0 5px" } }, "表情包"),
            h("div", { style: { display: "flex", flexWrap: "wrap", gap: 5 } },
              STICKERS.map((sticker) => h("button", {
                key: sticker.id, type: "button", title: sticker.name,
                style: { display: "inline-flex", alignItems: "center", gap: 3, border: `1px solid ${C.line}`, background: sticker.bg, borderRadius: 8, padding: "3px 6px", cursor: "pointer", color: C.ink, fontSize: 10.5 },
                onClick: () => setInputText((value) => `${value}[sticker:${sticker.id}]`),
              }, h("span", { style: { fontSize: 17 } }, sticker.glyph), sticker.name))),
          ) : null,
          h("div", { style: { color: C.faint, fontSize: 11, marginTop: 6 } }, "虚构角色互动。记忆保存在本机，相关片段会随对话发送给当前模型。"),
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
