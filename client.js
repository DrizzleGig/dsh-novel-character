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
        invoke("readConversation", [param("options", obj)]),
        invoke("inspectLine", [param("options", obj)]),
        invoke("correctLine", [param("options", obj)]),
        invoke("forkTrial", [param("options", obj)]),
        invoke("removeExcerpt", [param("options", obj)]),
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

    const PANEL_VERSION = "0.4.0";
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
      accentInk: "var(--nc-on,#fff)",
      danger: "var(--dsw-alias-label-danger,#b7655c)",
      ok: "var(--dsw-alias-label-success,#4f8a6d)",
      warn: "var(--dsw-alias-label-warning,#c58a3d)",
      sans: '"Microsoft YaHei","PingFang SC",system-ui,sans-serif',
    };
    const S = {
      root: { padding: 0, width: "100%", minWidth: 0, overflowX: "hidden", background: C.bg, color: C.ink, fontFamily: C.sans, fontSize: 13, height: "100%", overflowY: "auto", boxSizing: "border-box" },
      head: { display: "flex", alignItems: "center", gap: 8, marginBottom: 4, position: "sticky", top: 0, zIndex: 2, background: C.bg, paddingBottom: 8 },
      title: { fontWeight: 700, fontSize: 16, letterSpacing: ".2px" },
      sub: { color: C.muted, fontSize: 12, margin: "0 0 10px", lineHeight: 1.55 },
      card: { background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: 12, marginBottom: 10 },
      input: { width: "100%", boxSizing: "border-box", border: `1px solid ${C.line}`, borderRadius: 8, padding: "7px 9px", fontSize: 12.5, fontFamily: C.sans, background: C.card, color: C.ink },
      area: { width: "100%", boxSizing: "border-box", border: `1px solid ${C.line}`, borderRadius: 8, padding: "7px 9px", fontSize: 12.5, fontFamily: C.sans, background: C.card, color: C.ink, minHeight: 110, resize: "vertical" },
      row: { display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" },
      primary: { border: 0, background: C.accent, color: C.accentInk, borderRadius: 8, padding: "7px 12px", fontSize: 12.5, cursor: "pointer", fontFamily: C.sans, minHeight: 30 },
      ghost: { border: `1px solid ${C.line}`, background: C.card, color: C.ink, borderRadius: 8, padding: "6px 10px", fontSize: 12, cursor: "pointer", fontFamily: C.sans, minHeight: 30 },
      item: (on) => ({ display: "block", width: "100%", textAlign: "left", border: `1px solid ${on ? C.accent : C.line}`, background: on ? C.soft : C.card, borderRadius: 10, padding: "8px 10px", cursor: "pointer", fontFamily: C.sans, color: C.ink, marginBottom: 6 }),
      error: { background: C.card, border: `1px solid ${C.line}`, borderRadius: 10, padding: 10, color: C.danger, fontSize: 12, whiteSpace: "pre-wrap", marginBottom: 10 },
      empty: { color: C.muted, fontSize: 12.5, padding: "12px 2px", lineHeight: 1.65 },
      bubble: (user) => ({ background: user ? C.accent : C.card, color: user ? C.accentInk : C.ink, border: user ? "0" : `1px solid ${C.line}`, borderRadius: 12, padding: "9px 13px", margin: 0, whiteSpace: "pre-wrap", lineHeight: 1.65, fontSize: 14, maxWidth: "84%", overflowWrap: "anywhere" }),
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

    const ICONS = {
      trace: "M4 5h9M4 10h5m-5 5h3m13-1a5 5 0 1 1-10 0 5 5 0 1 1 10 0Zm-1.5 3.5L22 21",
      note: "M6 3h12v18l-6-4-6 4ZM9 8h6m-6 4h4",
      trial: "M6 19V8m0 8c0-7 12-1 12-9M4 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm12 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0ZM4 20a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z",
      book: "M12 6C9 4 5 4 2 4.5v14C5 18 9 18 12 20c3-2 7-2 10-1.5v-14C19 4 15 4 12 6v14",
      chat: "M7 19 3 21l1.3-4.6A9 9 0 0 1 3 11c0-4.5 4-8 9-8s9 3.5 9 8-4 8-9 8a10 10 0 0 1-5-1M9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0M7 16c1-4 9-4 10 0",
      refresh: "M20 10a8 8 0 1 0-1 7M20 4v6h-6",
      plus: "M12 5v14M5 12h14",
      back: "M20 12H4m7-7-7 7 7 7",
      send: "m4 12 16-8-6 16-3-6-7-2ZM11 14l9-10",
      more: "M5 12h.01M12 12h.01M19 12h.01",
      face: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9 10h.1M15 10h.1M8.5 14a4 4 0 0 0 7 0",
      history: "M3 4v6h6M3.5 10A9 9 0 1 1 5 18M12 7v5l3 2",
      file: "M3 19v-5m0-3V5h7l2 2h9v12H3Zm6-6 3-3 3 3m-3-3v6",
      close: "m6 6 12 12M6 18 18 6",
      arrow: "M4 12h16m-7-7 7 7-7 7",
      search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
    };
    function icon(name, size = 16) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
        strokeWidth: name === "more" ? 3.5 : 1.8, strokeLinecap: "round", strokeLinejoin: "round",
        "aria-hidden": true, style: { flexShrink: 0 } }, h("path", { d: ICONS[name] }));
    }

    function Landscape() {
      return h("svg", { viewBox: "0 0 200 100", preserveAspectRatio: "xMaxYMax meet", "aria-hidden": true, className: "nc-land" },
        h("circle", { cx: 140, cy: 27, r: 17, fill: "var(--nc-sun)" }),
        h("path", { fill: "currentColor", opacity: .15, d: "M0 75 39 51 54 55 96 21 109 31 114 29 155 61 200 24V82H0Z" }),
        h("path", { fill: "currentColor", opacity: .36, d: "M26 75 93 45 117 60 133 54 155 52 186 27 200 31V74Z" }),
        h("path", { fill: "currentColor", opacity: .72, d: "M115 78 152 68 178 47 188 48 200 36V78ZM30 63 61 68 85 76H0Z" }),
        h("path", { fill: "none", stroke: "currentColor", strokeLinecap: "round", opacity: .6,
          d: "M63 27q4-1 7 3 1-5 6-6m-26 9q4 0 6 3 2-4 6-4m78 51h44m-25 5h43M33 81h29m16 13h35" }),
        h("path", { fill: "currentColor", d: "M73 85q18 2 35-2l-6 5H80ZM89 84l7-15v15Z" }));
    }

    const panelCss = `
      .nc-panel {container-type:inline-size; overflow-wrap:anywhere; line-height:1.55; text-align:left; color-scheme:light}
      .nc-panel * {box-sizing:border-box; min-width:0}
      .nc-panel :where(button,input,textarea,select) {margin:0; font:inherit; color:inherit}
      .nc-panel button,.nc-open {transition:background-color .14s,box-shadow .14s,filter .14s; touch-action:manipulation}
      .nc-panel button {line-height:1.4; white-space:normal; max-width:100%}
      .nc-panel button:enabled:hover,.nc-open:hover {box-shadow:inset 0 0 0 1.5px var(--nc-accent);filter:brightness(.96)}
      .nc-panel button:enabled:active,.nc-open:active {filter:brightness(.89)}
      .nc-panel button:disabled {opacity:.5;cursor:default!important}
      .nc-panel :is(button,select,summary,input,textarea):focus-visible,.nc-open:focus-visible {outline:2px solid var(--nc-accent);outline-offset:2px}
      .nc-panel input[type=checkbox] {accent-color:var(--nc-accent);width:16px;height:16px;flex:none}
      .nc-panel summary {cursor:pointer;color:var(--nc-accent);padding:5px 0}
      .nc-panel .nc-main {max-width:680px;margin:0 auto;padding:14px clamp(10px,4cqw,22px) 24px}
      .nc-panel .nc-band {background:var(--nc-soft);position:relative;overflow:hidden;padding:18px 16px;border-radius:13px;margin-bottom:16px}
      .nc-panel .nc-land {width:min(44%,185px);max-height:100%;position:absolute;bottom:0;right:0;color:var(--nc-accent);pointer-events:none}
      .nc-panel .nc-serif {font:700 21px/1.45 "Songti SC","STSong","SimSun",serif;letter-spacing:1px}
      .nc-panel .nc-ellipsis {overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .nc-panel .nc-segments {display:flex;gap:3px;background:var(--nc-soft);padding:3px;border-radius:10px;margin:0 0 14px}
      .nc-panel .nc-segments button {flex:1;background:transparent;border:0;cursor:pointer;padding:7px 2px;color:var(--nc-muted);border-radius:8px;min-height:34px}
      .nc-panel .nc-segments [aria-pressed=true] {background:var(--nc-card);color:var(--nc-accent);font-weight:650;box-shadow:0 1px 4px #121e1812}
      .nc-panel .nc-line {display:flex;gap:9px;align-items:center}
      .nc-panel .nc-list {display:grid;gap:9px}
      .nc-panel .nc-tools {display:flex;gap:6px;align-items:center;flex-wrap:wrap}
      .nc-panel .nc-chat {display:flex;flex-direction:column;height:100%;min-height:260px;overflow:hidden}
      .nc-panel .nc-tray {overflow:auto;max-height:45%;flex:none;padding:12px 14px;background:var(--nc-card);border-bottom:1px solid var(--nc-line)}
      .nc-panel .nc-history {padding:14px;overflow:auto;overscroll-behavior:contain;flex:1;min-height:0}
      .nc-panel .nc-reply {max-width:calc(100% - 38px)}
      .nc-panel .nc-actions {display:flex;align-items:center;gap:2px;flex-wrap:wrap;margin-top:3px}
      .nc-panel .nc-actions button {display:inline-flex;align-items:center;gap:4px;border:0;padding:4px 7px;background:transparent;color:var(--nc-muted);border-radius:7px;min-height:31px;cursor:pointer;font-size:12px}
      .nc-panel .nc-actions button:is(:hover,[data-marked]) {color:var(--nc-accent);background:var(--nc-soft)}
      .nc-panel [data-picked] .nc-speech {box-shadow:0 0 0 2px var(--nc-accent)}
      .nc-panel .nc-quote {white-space:pre-wrap;line-height:1.75;border-left:3px solid var(--nc-accent);padding:7px 12px;background:var(--nc-soft);border-radius:2px 8px 8px 2px;margin:8px 0 12px;max-height:12em;overflow:auto}
      .nc-panel .nc-ribbon {display:flex;flex-wrap:wrap;gap:3px;flex:none;align-items:center;background:var(--nc-soft);padding:3px 10px;color:var(--nc-accent)}
      .nc-panel .nc-detail {display:flex;flex-direction:column;height:100%}
      .nc-panel .nc-detail .nc-main {overflow:auto;width:100%;flex:1}
      .nc-panel .nc-detail details {border-top:1px solid var(--nc-line);padding:5px 0}
      .nc-panel .nc-detail summary {font-weight:600;padding-block:8px}
      .nc-panel .nc-detail textarea {min-height:86px;resize:vertical;line-height:1.65}
      .nc-panel .nc-tag {font-size:12px;color:var(--nc-accent);background:var(--nc-soft);border-radius:6px;padding:2px 7px;flex:none}
      @container (max-width:320px) {
        .nc-panel .nc-actions button {padding-inline:4px;gap:3px}
        .nc-panel .nc-segments button {font-size:12px}
        .nc-panel .nc-history {padding-inline:10px}
      }
      .nc-panel .nc-compose {margin:6px 12px 12px;background:var(--nc-card);border:1px solid var(--nc-line);border-radius:14px;padding:10px;box-shadow:0 3px 12px #101c1508}
      .nc-panel .nc-compose:focus-within {border-color:var(--nc-accent)}
      .nc-panel .nc-compose textarea {display:block;width:100%;height:54px;border:0;background:transparent;outline:none;resize:none;line-height:1.6;padding:1px 3px;font-size:14px}
      .nc-panel .nc-compose textarea:focus-visible {outline:none}
      @container (max-width:375px) {
        .nc-panel .nc-wide {display:none}
        .nc-panel .nc-portrait {flex-wrap:wrap}
        .nc-panel .nc-portrait .nc-tools {width:100%;justify-content:flex-end}
        .nc-panel .nc-serif {font-size:18px}
        .nc-panel .nc-land {width:35%}
      }
      @container (max-width:280px) {.nc-panel .nc-land,.nc-panel .nc-version {display:none}}
    `;

    const pill = { ...S.ghost, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5, fontSize: 13, minHeight: 34 };
    const action = { ...pill, ...S.primary, fontWeight: 600, fontSize: 13, minHeight: 34 };
    const subtle = { ...pill, border: 0, background: "transparent", color: C.accent, padding: "5px 7px" };
    const square = { ...subtle, width: 34, flex: "none", color: C.ink };
    const fill = { flex: 1, minWidth: 0 };
    const metaText = { color: C.muted, fontSize: 12, lineHeight: 1.6 };
    const roleName = role => ({ protagonist: "主要人物", supporting: "配角", minor: "次要人物" })[role] || role || "书中人物";
    const effectiveChapter = (b, max) => b?.mode === "author" ? max : Math.min(max,
      Number(b?.readerThrough ?? b?.chapterIndex ?? max), Number(b?.characterAt ?? max));
    const segments = (choices, active, choose, disabled = false) => h("div", { className: "nc-segments" },
      choices.map(([id, name]) => h("button", { type: "button", key: id, disabled,
        "aria-pressed": active === id, onClick: () => choose(id) }, name)));
    const iconButton = (id, label, onClick, disabled = false, more = {}) =>
      h("button", { type: "button", title: label, "aria-label": label, style: square, onClick, disabled, ...more }, icon(id, 18));

    const Avatar = ({ character, avatars, size = 34 }) => {
      const info = avatars[character.characterId];
      const meta = info ? info.meta : character.avatar;
      const style = AVATAR_STYLES.find((item) => item.id === meta?.style) ?? AVATAR_STYLES[(character.name?.codePointAt(0) || 0) % AVATAR_STYLES.length];
      const box = { width: size, height: size, borderRadius: "50%", flexShrink: 0, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", background: style.bg, color: style.fg, fontWeight: 700, fontSize: Math.max(12, size * 0.4) };
      if (info?.dataUrl) return h("img", { src: info.dataUrl, alt: character.name, style: { ...box, objectFit: "cover" } });
      return h("div", { style: box, title: "内置形象" }, String(character.name ?? "?").slice(0, 1));
    };

    const AvatarSheet = ({ character, avatars, activeWork, remote, sessionId, loadAvatar, onClose }) => {
      const [tab, setTab] = React.useState("upload");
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
        await loadAvatar(character.characterId);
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

      const useWeb = () => {
        if (!selected) return;
        return task("保存", async () => {
          const fetched = unwrap(await remote.fetchAvatarImage(sessionId, { url: selected.imageUrl || selected.thumbUrl }));
          unwrap(await remote.setAvatar(sessionId, {
            characterId: character.characterId, dataBase64: fetched.dataBase64, mime: fetched.mime,
            source: { kind: selected.source || "web-image", pageUrl: selected.pageUrl, imageUrl: selected.imageUrl, credit: selected.title || selected.source || "网页搜图", query },
          }));
          await change(); setMessage("已保存到本机；只作创作参考。");
        });
      };
      const useOfficial = () => {
        if (!selectedOfficial) return;
        return task("保存", async () => {
          const fetched = unwrap(await remote.fetchAvatarImage(sessionId, { url: selectedOfficial.imageUrl || selectedOfficial.thumbUrl }));
          unwrap(await remote.setAvatar(sessionId, {
            characterId: character.characterId, dataBase64: fetched.dataBase64, mime: fetched.mime,
            source: { kind: selectedOfficial.source || chosenWork?.source || "official", pageUrl: selectedOfficial.pageUrl, imageUrl: selectedOfficial.imageUrl, credit: `${chosenWork?.title ?? ""} · ${selectedOfficial.name ?? ""}` },
          }));
          await change(); setMessage("已保存到本机；只作创作参考。");
        });
      };
      const upload = (file) => {
        if (!file) return;
        return task("上传", async () => {
          if (file.size > 2 * 1024 * 1024) throw new Error("图片上限 2 MB。");
          const base64 = toBase64(new Uint8Array(await file.arrayBuffer()));
          unwrap(await remote.setAvatar(sessionId, { characterId: character.characterId, dataBase64: base64, mime: file.type || "image/png", source: { kind: "upload", credit: "作者上传" } }));
          await change(); setMessage("已保存到本机；只作创作参考。");
        });
      };
      const remove = () => task("清除", async () => {
        unwrap(await remote.removeAvatar(sessionId, { characterId: character.characterId }));
        await change(); setMessage("已清除本地形象。");
      });
      const tabButton = (key, label) => h("button", {
        key, type: "button", "aria-pressed": tab === key, disabled: !!busy, onClick: () => setTab(key),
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
          h(Avatar, { avatars, character, size: 48 }),
          h("div", { style: { flex: 1, minWidth: 0 } },
            h("div", { style: { fontWeight: 600 } }, `形象 · ${character.name}`),
            h("div", { style: { color: C.faint, fontSize: 10 } }, "只作本地创作参考；确认后显示在人物卡")),
          h("button", { type: "button", style: S.ghost, disabled: !!busy, onClick: onClose }, "关闭")),
        h("div", { style: { color: C.muted, fontSize: 10.5, margin: "6px 0" } }, "内置形象"),
        h("div", { style: S.row }, AVATAR_STYLES.map((style) => h("button", {
          key: style.id, type: "button", title: style.name, disabled: !!busy,
          style: { width: 27, height: 27, borderRadius: "50%", border: `1px solid ${C.line}`, background: style.bg, color: style.fg, cursor: "pointer", fontWeight: 700 },
          onClick: () => task("内置", async () => { unwrap(await remote.setAvatar(sessionId, { characterId: character.characterId, builtinStyle: style.id })); await change(); setMessage("内置形象已更新。"); }),
        }, style.name))),
        h("div", { style: { display: "flex", gap: 2, background: C.line, borderRadius: 7, padding: 2, marginTop: 9 } },
          tabButton("web", "网页搜图"), tabButton("official", "官方匹配"), tabButton("upload", "上传")),
        tab !== "upload" ? h("div", { style: S.sub }, "搜索会将关键词发送给所选图片或作品服务。") : null,
        tab === "web" ? h("div", null,
          h("div", { style: { ...S.row, marginTop: 8 } },
            h("input", { "aria-label": "搜图关键词", style: { ...S.input, flex: 1, minWidth: 0 }, value: query, onChange: (e) => setQuery(e.target.value) }),
            h("select", { style: { ...S.input, width: 58 }, "aria-label": "图片搜索服务", value: engine, onChange: (e) => setEngine(e.target.value) }, h("option", { value: "baidu" }, "百度"), h("option", { value: "bing" }, "Bing")),
            h("button", { type: "button", style: S.primary, disabled: !!busy, onClick: searchWeb }, busy === "搜索" ? "…" : "搜")),
          results.length ? grid(results, selected, setSelected) : h("div", { style: { color: C.faint, fontSize: 10.5, marginTop: 8 } }, "点「搜」才开始请求；结果仅作参考。"),
          h("button", { type: "button", style: { ...S.primary, width: "100%", marginTop: 8 }, disabled: !selected || !!busy, onClick: useWeb }, "使用这张"),
        ) : tab === "official" ? h("div", null,
          h("div", { style: { ...S.row, marginTop: 8 } },
            h("input", { style: { ...S.input, flex: 1, minWidth: 0 }, "aria-label": "作品匹配关键词", value: officialQuery, onChange: (e) => setOfficialQuery(e.target.value) }),
            h("button", { type: "button", style: S.primary, disabled: !!busy, onClick: searchWorks }, busy === "官方" ? "…" : "查")),
          !works.length && !chosenWork ? h("div", { style: { color: C.faint, fontSize: 10.5, marginTop: 8 } }, "Bangumi / AniList / Kitsu 查作品；选中后按角色名匹配。") : null,
          works.length && !chosenWork ? h("div", { style: { marginTop: 7 } }, works.slice(0, 6).map((work) => h("button", {
            key: `${work.source}-${work.sourceId}`, type: "button", style: { ...S.item(false), width: "100%", marginBottom: 4 }, disabled: !!busy, onClick: () => pickWork(work),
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
          h("button", { type: "button", style: S.ghost, disabled: !!busy, onClick: () => { if (window.confirm("清除本机保存的角色形象？")) remove(); } }, "清除本地形象"),
          h("span", { style: { color: C.faint, fontSize: 10 } }, "仅存本机；图片 ≤ 2 MB")),
        message ? h("div", { style: { color: C.ok, fontSize: 10.5, marginTop: 6 } }, message) : null,
        error ? h("div", { style: { color: C.danger, fontSize: 10.5, marginTop: 6 } }, error) : null,
      );
    };

    const noteTypes = ["人物动机", "口吻样本", "存疑", "其他"];
    const lineTitles = { trace: "台词溯源与纠错", note: "摘录对话", trial: "剧情试演" };
    const tagPicker = (tag, change, disabled, all = false) =>
      h("select", { "aria-label": "摘录分类", disabled, value: tag, style: { ...S.input, width: "auto" },
        onChange: e => change(e.target.value) },
        all && h("option", { value: "" }, "全部分类"),
        noteTypes.map(t => h("option", { key: t }, t)));

    function Sources({ info }) {
      if (!info.captured) return h("div", { style: S.empty }, "旧消息未记录来源。仍可为后续对话补充纠错说明。");
      const passages = info.passages || [];
      const hits = passages.flatMap(p => (p.speeches || []).filter(s => s.matched).map(s => ({ ...s, chapter: p.chapterIndex })));
      return h("div", { style: { marginBottom: 13 } },
        h("div", { className: "nc-line", style: { marginBottom: 5 } },
          h("strong", { style: fill }, "当时提供给模型的材料"), h("span", { className: "nc-tag" }, `${passages.length} 段原文`)),
        h("div", { style: { ...metaText, marginBottom: 8 } }, "同句按文字匹配，说话人由规则识别。模型可能改写或自行发挥，请对照原文判断。"),
        hits.map((s, i) => h("div", { key: i, style: { marginBottom: 8 } },
          h("span", { style: { color: C.accent, fontWeight: 600 } }, `第 ${s.chapter} 章 · ${s.speaker}`), "「", s.text, "」")),
        !hits.length && h("div", { style: S.sub }, "未匹配到带说话人标记的同句。"),
        passages.map((p, i) => h("details", { key: i },
          h("summary", null, p.chapterTitle || `第 ${p.chapterIndex} 章原文`, p.changed ? "（已变更）" : ""),
          p.changed ? h("div", { style: S.sub }, "本机原文缺失或与生成时不一致，无法复核这一段。")
          : h("div", { className: "nc-quote" }, p.text))),
        h("details", null, h("summary", null, "角色卡与口吻样本"),
          h("div", { style: S.sub }, `角色卡版本 ${info.revision || 1} · ${info.voice.length} 条口吻样本`),
          info.voice.map((v, i) => h("div", { key: i, style: { marginBottom: 6 } }, "「", v.text, "」"))),
        h("details", null, h("summary", null, "当时的记忆与纠错"),
          h("div", { className: "nc-quote" }, info.memory || "尚无记忆"),
          info.applied.length ? info.applied.map((v, i) => h("div", { key: i }, "纠错 · ", v)) : h("div", { style: S.sub }, "当时没有纠错说明。")));
    }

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
      const [branch, setBranch] = React.useState(null);
      const [corrections, setCorrections] = React.useState([]);
      const [localOnly, setLocalOnly] = React.useState(false);
      const [detail, setDetail] = React.useState(null);
      const [picked, setPicked] = React.useState("");
      const [gapAfter, setGapAfter] = React.useState(0);
      const [bookmarks, setBookmarks] = React.useState(null);
      const [noteTag, setNoteTag] = React.useState("");
      const [lineBusy, setLineBusy] = React.useState("");
      const detailRef = React.useRef(null);
      const chatRef = React.useRef(null);
      const sending = React.useRef(false);
      const clearChat = React.useCallback(() => {
        setChatSessionId(""); setChatCharacterId(""); setMessages([]); setChatTitle("");
        setInputText(""); setShowEmoji(false); setAvatarEditor(""); setOperationId("");
        setDetail(null); setPicked(""); setGapAfter(0); setBranch(null);
        setCorrections([]); setLocalOnly(false);
      }, []);


      const [view, setView] = React.useState("cards");
      const [fileMode, setFileMode] = React.useState("file");
      const [search, setSearch] = React.useState("");
      const [fullList, setFullList] = React.useState(false);
      const [newCard, setNewCard] = React.useState("");
      const [tray, setTray] = React.useState("");
      const [identity, setIdentity] = React.useState("");
      const [scene, setScene] = React.useState("");
      const [boundary, setBoundary] = React.useState(null);
      const [partial, setPartial] = React.useState(false);
      const [openingFailed, setOpeningFailed] = React.useState(false);
      const [stopping, setStopping] = React.useState(false);
      const [settings, setSettings] = React.useState(false);
      const drafts = React.useRef(new Map());
      const pendingTask = React.useRef(false);
      const rootRef = React.useRef(null);
      const composeRef = React.useRef(null);
      const fileRef = React.useRef(null);
      const loadSequence = React.useRef(0);

      const load = React.useCallback(async preferredWorkId => {
        if (!remote || !sessionId) {
          setPhase("error");
          setError(!remote ? "角色服务未挂载，请刷新 DSH 页面，确认插件已启用。" : "请先在 DSH 中选择一个工作区或会话。");
          return;
        }
        const seq = ++loadSequence.current;
        try {
          const value = unwrap(await remote.status(sessionId));
          if (seq !== loadSequence.current) return;
          setData(value);
          setWorkId(current => {
            const desired = preferredWorkId || current;
            return value.works?.some(w => w.workId === desired) ? desired : value.works?.[0]?.workId || "";
          });
          setPhase("ready");
          setError("");
          return value;
        } catch (e) {
          if (seq !== loadSequence.current) return;
          setPhase(current => current === "ready" ? current : "error");
          setError(e instanceof Error ? e.message : String(e));
        }
      }, [remote, sessionId]);

      React.useEffect(() => { load(); }, [load]);
      React.useEffect(() => {
        if (rootRef.current) rootRef.current.scrollTop = 0;
      }, [view, workId, chatSessionId, showImport]);
      React.useEffect(() => {
        const work = data?.works?.find(w => w.workId === workId);
        setMemoryChapter(work?.chapterCount || 1);
        setIdentity(""); setScene(""); setDeepCard(false);
        setBookmarks(null); setNoteTag("");
      }, [workId]);
      React.useEffect(() => {
        try { window.localStorage.setItem("dsh-novel-character.theme", themeId); } catch { /* ignore */ }
      }, [themeId]);
      React.useEffect(() => {
        let cancelled = false;
        const cards = (data?.characters ?? []).filter(c => c.workId === workId && c.avatar?.kind === "local");
        if (!remote || !sessionId) return;
        Promise.all(cards.map(async card => {
          try {
            const value = unwrap(await remote.getAvatar(sessionId, { characterId: card.characterId }));
            return [card.characterId, value];
          } catch {
            return [card.characterId, null];
          }
        })).then(entries => {
          if (!cancelled) setAvatars(Object.fromEntries(entries.filter(entry => entry[1])));
        });
        return () => { cancelled = true; };
      }, [data?.characters, workId, remote, sessionId]);
      React.useEffect(() => {
        const el = chatRef.current;
        if (!el || detail) return;
        const target = el.querySelector("[data-picked]");
        if (!target) el.scrollTop = el.scrollHeight;
        else {
          target.scrollIntoView({ block: "center" });
          target.querySelector("button")?.focus({ preventScroll: true });
        }
      }, [messages, operationId, detail, picked]);
      React.useEffect(() => {
        if (detail) {
          if (detailRef.current) detailRef.current.scrollTop = 0;
          rootRef.current?.querySelector(".nc-detail button")?.focus({ preventScroll: true });
        } else if (chatSessionId && !picked) composeRef.current?.focus({ preventScroll: true });
      }, [chatSessionId, detail?.turnId, picked]);
      React.useEffect(() => {
        if (!detail || busy || !error) return;
        // Disabling the submit button during a request sends focus to the host.
        // Restore it here so the author can edit the draft or press Escape.
        if (detailRef.current) {
          detailRef.current.scrollTop = 0;
          detailRef.current.querySelector("input,textarea")?.focus({ preventScroll: true });
        }
      }, [busy, error, detail?.turnId]);

      const run = async (fn, okText) => {
        if (pendingTask.current) return;
        pendingTask.current = true;
        setBusy(true); setError(""); setNotice("");
        try {
          const value = await fn();
          if (okText) setNotice(okText);
          return value;
        } catch (e) {
          setError(e instanceof Error ? e.message : String(e));
          if (rootRef.current) rootRef.current.scrollTop = 0;
          return null;
        } finally {
          pendingTask.current = false;
          setBusy(false);
        }
      };

      const changeView = next => {
        setView(next); setSearch(""); setAvatarEditor(""); setNewCard("");
        setNotice(""); setError(""); setSettings(false);
      };

      const pickWork = id => {
        setWorkId(id); setCandidates([]); setFullList(false);
        changeView("cards");
      };

      const loadCandidates = (id, next = "candidates") => run(async () => {
        const result = unwrap(await remote.candidates(sessionId, { workId: id }));
        setCandidates(result.candidates ?? []);
        setFullList(true);
        if (next !== view) changeView(next);
      });

      const finishImport = async r => {
        if (!r?.workId) throw new Error("未收到作品信息，请刷新并检查插件版本。");
        setImportText(""); setImportPath(""); setImportTitle(""); setShowImport(false);
        setCandidates(Array.isArray(r.candidates) ? r.candidates : []);
        setFullList(false);
        const updated = await load(r.workId);
        // Publish the selection together with its chapter count, or the first
        // render of a new book can silently reuse the previous book's limit.
        if (updated) {
          setMemoryChapter(r.chapterCount || 1);
          changeView("candidates");
        } else {
          setError("作品已保存到本机，请刷新作品列表。");
        }
      };

      const doImport = () => run(async () => {
        if (!importText.trim()) throw new Error("先粘贴小说正文。");
        await finishImport(unwrap(await remote.importText(sessionId, {
          title: importTitle.trim() || "未命名作品", text: importText,
        })));
      });

      const doImportFile = file => run(async () => {
        const limit = 50 * 1024 * 1024;
        if (file.size > limit) throw new Error("文件太大。上限 50 MiB，超出 " + (file.size - limit) + " 字节。");
        const bytes = new Uint8Array(await file.arrayBuffer());
        await finishImport(unwrap(await remote.importFile(sessionId, {
          title: importTitle.trim() || file.name.replace(/\.[^.]+$/, ""),
          fileName: file.name, dataBase64: toBase64(bytes),
        })));
      });

      const doImportPath = () => run(async () => {
        const filePath = importPath.trim();
        if (!filePath) throw new Error("请填写本机文件路径。");
        await finishImport(unwrap(await remote.importPath(sessionId, {
          title: importTitle.trim() || filePath.split(/[\\/]/).pop().replace(/\.[^.]+$/, ""),
          path: filePath,
        })));
      });

      const doCreateCard = (name) => run(async () => {
        const r = unwrap(await remote.createCard(sessionId, { workId, name, deep: deepCard }));
        if (!r?.characterId) throw new Error("没有收到角色卡，请刷新后确认。");
        if (!await load(workId)) {
          setError("角色卡已保存，请刷新查看，不用再次建卡。");
          return;
        }
        changeView("cards"); setNewCard(r.characterId);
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
        if (!Number.isSafeInteger(chapter) || chapter < 1 || chapter > limit) {
          throw new Error(`请输入 1 到 ${limit} 之间的整数章号。`);
        }
        return chapter;
      };


      const enterChat = (character, session, history = [], focusTurnId = "") => {
        const b = session.boundary;
        const chapter = effectiveChapter(b, maxChapter);
        setChatSessionId(session.sessionId); setChatCharacterId(character.characterId);
        setChatTitle(character.name); setChatBoundary(chapter); setBoundary(b);
        setBranch(session.branch ?? null); setDetail(null); setPicked(focusTurnId);
        setCorrections(session.corrections || []); setLocalOnly(!!session.localOnly);
        setMemoryChapter(chapter); setGapAfter(session.gapAfter || 0);
        setMessages(history.map((m, i) => ({ ...m, turnId: session.turnIds?.[i],
          saved: session.saved?.includes(session.turnIds?.[i]) })));
        setInputText(drafts.current.get(session.sessionId) || "");
        setShowEmoji(false); setTray(""); setAvatarEditor(""); setSettings(false);
        setPartial(!!session.omitted); setOpeningFailed(false);
      };

      const doStart = character => run(async () => {
        const chapter = selectedChapter();
        const started = unwrap(await remote.start(sessionId, {
          workId, characterId: character.characterId,
          boundary: { mode: "reader", readerThrough: maxChapter, characterAt: chapter },
          ...(identity.trim() ? { userPersona: { mode: "in-world", identity: identity.trim() } } : {}),
          ...(scene.trim() ? { scene: { premise: scene.trim() } } : {}),
        }));
        if (!started?.session?.sessionId) throw new Error("未收到对话信息，请刷新后重试。");
        enterChat(character, started.session);
        setIdentity(""); setScene("");
        try {
          const opened = unwrap(await remote.opening(sessionId, { chatSessionId: started.session.sessionId }));
          setMessages([{ role: "assistant", text: opened.text, turnId: opened.turn?.turnId }]);
        } catch (e) {
          setOpeningFailed(true);
          throw new Error("开场未完成，可以直接发消息或返回后继续对话。" + (e.message || e));
        }
      });

      const keepDraft = () => {
        if (!chatSessionId) return;
        if (inputText) drafts.current.set(chatSessionId, inputText);
        else drafts.current.delete(chatSessionId);
      };
      const switchConversation = async (character, session, focusTurnId, created = false) => {
        if (!character) throw new Error("未找到原角色，请刷新作品。");
        const chapter = effectiveChapter(session.boundary, maxChapter);
        const limit = chatSessionId ? chatBoundary : selectedChapter();
        const allow = b => created || (effectiveChapter(b, maxChapter) <= limit && b?.mode !== "author") ||
          window.confirm(`这段对话使用${b?.mode === "author" ? "作者模式（全文）" : "第 " + effectiveChapter(b, maxChapter) + " 章"}，可能含后续信息。按原范围继续吗？`);
        if (session.boundary && !allow(session.boundary)) return;
        const result = unwrap(await remote.readConversation(sessionId, {
          workId, characterId: character.characterId, chatSessionId: session.sessionId,
          ...(focusTurnId ? { focusTurnId } : {}),
        }));
        if (result.sessionId !== session.sessionId || (session.boundary && (
          effectiveChapter(result.boundary, maxChapter) !== chapter ||
          result.boundary?.mode !== session.boundary?.mode))) {
          throw new Error("会话范围已变化，请刷新后重新选择。");
        }
        if (!session.boundary && !allow(result.boundary)) return;
        keepDraft();
        enterChat(character, result, result.messages, focusTurnId);
      };
      const resume = (character, session, focusTurnId) => run(() => switchConversation(character, session, focusTurnId));

      const leaveChat = (toNotes = false) => run(async () => {
        keepDraft();
        setMemoryChapter(chatBoundary);
        if (toNotes) { setSearch(""); setNoteTag(""); }
        if (view === "notes" || toNotes) await loadNotes(chatBoundary);
        else changeView(view === "history" ? "history" : "cards");
        clearChat(); setTray("");
        await load(workId);
      });

      const doApplyBoundary = () => run(async () => {
        if (!chatSessionId) return null;
        const chapter = selectedChapter();
        const updated = unwrap(await remote.setBoundary(sessionId, { chatSessionId, chapterIndex: chapter }));
        const actual = Number(updated.boundary?.characterAt ?? chapter);
        if (actual < chatBoundary) {
          setCorrections([]);
          if (branch) setBranch({ ...branch, detached: true });
          setMessages(list => list.map(m => ({ ...m, retired: true })));
          setPicked("");
        }
        setChatBoundary(actual); setBoundary(updated.boundary); setTray("");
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
        finally { sending.current = false; composeRef.current?.focus({ preventScroll: true }); }
      };

      const sendMessage = async () => {
        const message = inputText.trim();
        setInputText(""); setShowEmoji(false); setPicked("");
        drafts.current.delete(chatSessionId);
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
              setMessages((list) => [...list, { role: "assistant", text: result.reply, turnId: result.turnId, intention: result.intention }]);
              return result;
            }
            if (polled.status === "error") {
              terminal = true;
              throw new Error(polled.error || "生成失败。");
            }
            if (polled.status === "cancelled") {
              terminal = true;
              setMessages(list => list.filter(item => item !== pending));
              setInputText(current => current ? message + "\n" + current : message);
              setNotice("已停止生成，本次消息未保存。");
              return null;
            }
            await new Promise((resolve) => setTimeout(resolve, polled.pollAfterMs ?? 300));
          }
          throw new Error("等待回复超时；已停止这次生成。");
        } catch (error) {
          setMessages(list => list.filter(item => item !== pending));
          setInputText(current => current ? message + "\n" + current : message);
          throw error;
        } finally {
          setOperationId(""); setStopping(false);
          if (!terminal && started?.operationId) {
            // Losing the transport must not hide the original failure or leave Stop active.
            Promise.resolve().then(() => remote.chatCancel(sessionId, {
              chatSessionId, operationId: started.operationId,
            })).catch(() => undefined);
          }
        }
      };

      const doStop = async () => {
        if (!operationId || stopping) return;
        setStopping(true);
        try {
          const stopped = unwrap(await remote.chatCancel(sessionId, { chatSessionId, operationId }));
          if (stopped?.status === "pending") setNotice("回复已进入保存阶段，将保留本次对话并停止反思。");
        } catch {
          setStopping(false);
          setError("未能确认停止，请等待回复状态更新。");
        }
      };

      const doReset = (mode) => run(async () => {
        unwrap(await remote.reset(sessionId, { chatSessionId, mode }));
        setMessages([]); setTray(""); setPartial(false); setOpeningFailed(false);
        setPicked(""); setGapAfter(0);
        setCorrections([]);
        if (branch) setBranch({ ...branch, detached: true });
        drafts.current.delete(chatSessionId);
        setInputText("");
        return true;
      }, mode === "forget" ? (branch ? "已重置本条试演，其他对话不变。" : "已清除该角色的关系与记忆。其他会话保留历史文字，不再用于对话。") : "已清空对话，角色卡保留。");

      const works = data?.works ?? [];
      const activeWork = works.find((w) => w.workId === workId);
      const maxChapter = Math.max(1, Number(activeWork?.chapterCount) || 1);
      const theme = THEMES.find((item) => item.id === themeId) ?? THEMES[0];
      const dark = theme.id === "night";
      const accent = dark ? theme.v.accent : "color-mix(in srgb, " + theme.v.accent + " 86%, black)";
      const themeVars = {
        colorScheme: dark ? "dark" : "light",
        "--nc-on": dark ? theme.v.l0 : "#fff",
        "--nc-sun": dark ? "#d3ac76" : "#df995e",
        "--nc-card": theme.v.l1, "--nc-soft": theme.v.l2, "--nc-line": theme.v.line,
        "--nc-accent": accent, "--nc-muted": theme.v.muted,
        "--dsw-alias-label-danger": dark ? "#ffaba0" : "#ab3a30",
        "--dsw-alias-label-success": accent,
        "--dsw-alias-bg-l0": theme.v.l0,
        "--dsw-alias-bg-l1": theme.v.l1,
        "--dsw-alias-bg-l2": theme.v.l2,
        "--dsw-alias-label-primary": theme.v.ink,
        "--dsw-alias-label-secondary": theme.v.muted,
        "--dsw-alias-label-tertiary": theme.v.faint,
        "--dsw-alias-border-l1": theme.v.line,
        "--dsw-alias-brand-primary": accent,
      };
      const characters = (data?.characters ?? []).filter((c) => !workId || c.workId === workId);

      if (phase === "loading") return h("div", { style: S.root }, h("div", { style: S.empty }, "正在打开角色面板…"));
      if (phase === "error") return h("div", { style: S.root }, h("div", { style: S.head }, h("div", { style: S.title }, "角色")), h("div", { role: "alert", style: S.error }, error),
        remote && sessionId ? h("button", { type: "button", style: action, disabled: busy, onClick: () => run(() => load()) }, "重试") : null);

      const renderRich = (text) => String(text ?? "").split(/(\[sticker:[a-z0-9_-]+\])/g).map((part, index) => {
        const match = /^\[sticker:([a-z0-9_-]+)\]$/.exec(part);
        if (!match) return part;
        const sticker = STICKERS.find((item) => item.id === match[1]);
        if (!sticker) return part;
        return h("span", {
          key: index,
          style: { display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 7px", borderRadius: 8, background: sticker.bg, verticalAlign: "middle", margin: "1px 0" },
        }, h("span", { style: { fontSize: 19, lineHeight: 1 } }, sticker.glyph), h("span", { style: { fontSize: 10.5, color: "#26352b" } }, sticker.name));
      });

      const renderEmoji = () => h("div", { style: { background: C.soft, border: `1px solid ${C.line}`, borderRadius: 9, padding: 8, marginTop: 6 } },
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
                style: { display: "inline-flex", alignItems: "center", gap: 3, border: `1px solid ${C.line}`, background: sticker.bg, borderRadius: 8, padding: "3px 6px", cursor: "pointer", color: "#26352b", fontSize: 10.5 },
                onClick: () => setInputText((value) => `${value}[sticker:${sticker.id}]`),
              }, h("span", { style: { fontSize: 17 } }, sticker.glyph), sticker.name))),
      );

      const recent = (data?.sessions ?? []).filter(s => s.workId === workId && characters.some(c => c.characterId === s.characterId));
      const limit = chatSessionId ? Math.min(maxChapter, boundary?.readerThrough || maxChapter) : maxChapter;
      const filterName = c => [c.name, ...(c.aliases || [])].join(" ").toLowerCase().includes(search.trim().toLowerCase());
      const chapterField = h("label", { style: S.row },
        h("span", { style: metaText }, view === "notes" && !chatSessionId ? "摘录至第" : "角色记忆到第"),
        h("input", { type: "number", min: 1, max: limit, value: memoryChapter, disabled: busy,
          "aria-label": "角色记忆章号", style: { ...S.input, width: 72, padding: "5px 7px" },
          onChange: e => { setMemoryChapter(e.target.value); setError(""); } }),
        h("span", { style: metaText }, view === "notes" && !chatSessionId ? "章" : `章 / 共 ${maxChapter} 章`));

      const excerptSaved = "已保存到本书的摘录本。";
      const feedback = (error || notice) && h("div", {
        role: error ? "alert" : "status",
        style: { ...S.row, flexWrap: "nowrap", background: C.soft, borderRadius: 9, padding: "4px 6px 4px 10px",
          margin: chatSessionId ? "6px 12px" : "0 0 10px", maxHeight: "24%", overflowY: "auto", flexShrink: 0,
          color: error ? C.danger : C.ink, fontSize: 12.5 } },
        h("span", { style: fill }, error || notice),
        !error && notice === excerptSaved && h("button", { type: "button", style: subtle, disabled: busy,
          onClick: () => leaveChat(true) }, "查看摘录"),
        iconButton("close", "关闭提示", () => { setError(""); setNotice(""); }));

      const renderImport = () => h("div", null,
        h("div", { className: "nc-band" }, h(Landscape),
          h("div", { className: "nc-serif" }, works.length ? "导入新作品" : "想和谁聊聊？"),
          h("div", { style: { ...metaText, marginTop: 6, maxWidth: "62%" } }, "导入小说，选一位书中人。")),
        segments([["file", "选择文件"], ["paste", "粘贴正文"], ["path", "本机路径"]], fileMode, setFileMode, busy),
        h("label", { style: { ...metaText, display: "block", marginBottom: 12 } }, "作品名（选填）",
          h("input", { style: { ...S.input, marginTop: 5 }, value: importTitle, disabled: busy,
            placeholder: "例如：山月记", onChange: e => setImportTitle(e.target.value) })),
        fileMode === "file" ? h("div", { style: { ...S.card, padding: "24px 12px", textAlign: "center", borderStyle: "dashed" } },
          h("input", { ref: fileRef, type: "file", hidden: true, disabled: busy,
            accept: ".txt,.md,.markdown,.epub,.docx", onChange: e => {
              const file = e.target.files?.[0]; e.target.value = "";
              if (file) doImportFile(file);
            } }),
          h("button", { type: "button", style: { ...action, minHeight: 40, paddingInline: 18 }, disabled: busy,
            onClick: () => fileRef.current?.click() }, icon("file", 18), busy ? "正在导入…" : "选择并导入文件"),
          h("div", { style: { ...metaText, marginTop: 10 } }, "TXT · MD · EPUB · DOCX　≤ 50 MiB"))
        : fileMode === "paste" ? h("div", null,
          h("textarea", { style: { ...S.area, minHeight: 170 }, value: importText, disabled: busy, "aria-label": "小说正文",
            placeholder: "把小说/你的原创稿粘贴在这里……", onChange: e => setImportText(e.target.value) }),
          h("button", { type: "button", style: { ...action, width: "100%", margin: "8px 0" },
            disabled: busy || !importText.trim(), onClick: doImport }, busy ? "正在导入…" : "导入作品", icon("arrow")))
        : h("div", null,
          h("input", { style: S.input, value: importPath, disabled: busy, "aria-label": "本机文件路径",
            placeholder: "D:\\books\\book.epub", onChange: e => setImportPath(e.target.value) }),
          h("button", { type: "button", style: { ...action, width: "100%", margin: "8px 0" },
            disabled: busy || !importPath.trim(), onClick: doImportPath }, busy ? "正在导入…" : "从路径导入")),
        h("div", { style: metaText }, "导入与草稿建卡在本机完成，不改动正文。深度建卡和对话会将相关内容发给当前模型。"));

      const renderSearch = placeholder => h("div", { className: "nc-line", style: { ...S.input, marginBottom: 10 } },
        icon("search"), h("input", { style: { ...fill, border: 0, background: "transparent", padding: 2 },
          type: "search", "aria-label": placeholder, value: search, placeholder, onChange: e => setSearch(e.target.value) }));

      const renderCandidates = () => {
        const list = candidates.filter(filterName);
        return h("div", null,
          h("label", { className: "nc-line", style: { marginBottom: 5 } },
            h("input", { type: "checkbox", checked: deepCard, disabled: busy, onChange: e => setDeepCard(e.target.checked) }),
            h("strong", null, "深度建卡"), h("span", { style: metaText }, deepCard ? "将调用模型" : "当前为本机草稿")),
          h("div", { style: { ...metaText, marginBottom: 12 } }, "勾选后，当前模型会收到原文片段，提取身份、性格与人物关系。"),
          candidates.length > 4 ? renderSearch("查找候选角色") : null,
          !fullList && candidates.length >= 12 ? h("button", { type: "button", style: subtle, disabled: busy,
            onClick: () => loadCandidates(workId) }, "查看全部候选（最多 60 位）") : null,
          !list.length ? h("div", { style: S.empty }, candidates.length ? "没有匹配的名字。" : "没有识别到候选角色。可以试试包含姓名和对白的章节。") : null,
          h("div", { className: "nc-list" }, list.map(c => {
            const exists = characters.some(item => item.name === c.name);
            return h("button", { type: "button", className: "nc-line", key: c.name, disabled: busy,
              style: { ...S.item(false), display: "flex", margin: 0, padding: "11px 12px" },
              onClick: () => {
                if (!exists || window.confirm(`「${c.name}」已有角色卡。另建一张独立卡吗？新卡不会继承原卡的对话或记忆。`)) doCreateCard(c.name);
              } },
              h("span", { style: fill }, h("strong", { style: { display: "block", fontSize: 14 } }, c.name),
                h("span", { style: metaText }, `出现 ${c.count} 次 · 第 ${c.firstChapterIndex} 章初登场`)),
              h("span", { style: { color: C.accent, fontSize: 13 } }, exists ? "另建卡" : "建卡"), icon("plus"));
          })));
      };

      const renderCharacters = () => {
        if (!characters.length) return h("div", { style: { ...S.card, padding: "25px 14px", textAlign: "center" } },
          h("div", { style: { marginBottom: 12 } }, "从书中选一位人物，建立第一张角色卡。"),
          h("button", { type: "button", style: action, disabled: busy, onClick: () => loadCandidates(workId) }, "选择候选角色", icon("arrow")));
        const list = characters.filter(filterName);
        const created = list.find(c => c.characterId === newCard);
        if (created) list.splice(0, 0, ...list.splice(list.indexOf(created), 1));
        return h("div", null,
          h("div", { style: { marginBottom: 12 } },
            chapterField,
            h("details", { style: { marginTop: 4 } },
              h("summary", null, "新对话的身份与场景", identity || scene ? " · 已设置" : "（选填）"),
              h("input", { style: { ...S.input, margin: "5px 0" }, disabled: busy, value: identity, maxLength: 500,
                "aria-label": "我的书中身份", placeholder: "我是谁？例如，来取药的旧友", onChange: e => setIdentity(e.target.value) }),
              h("textarea", { style: { ...S.area, minHeight: 62 }, disabled: busy, value: scene, maxLength: 500,
                "aria-label": "开场场景", placeholder: "雨夜，药铺快打烊了，我带来一封旧信。", onChange: e => setScene(e.target.value) }),
              h("div", { style: metaText }, "只用于下一段新对话，留空时以访客身份进入默认场景。")),
            h("div", { style: metaText }, "开场与聊天会将原文片段、角色资料、设定及相关记忆发送给当前模型。")),
          characters.length > 4 ? renderSearch("查找角色或别名") : null,
          !list.length ? h("div", { style: S.empty }, "没有匹配的角色。") : null,
          h("div", { className: "nc-list" }, list.map(c => {
            const previous = recent.find(s => s.characterId === c.characterId);
            const duplicate = characters.filter(item => item.name === c.name).length > 1;
            return h("div", { key: c.characterId, style: { ...S.card, margin: 0,
              borderColor: c === created ? C.accent : C.line } },
              h("div", { className: "nc-line nc-portrait" },
                h(Avatar, { avatars, character: c, size: 42 }),
                h("div", { style: fill }, h("strong", { style: { fontSize: 15 } }, c.name),
                  h("div", { style: metaText }, roleName(c.role), c.aliases?.length ? " · " + c.aliases.join("、") : "",
                    duplicate ? " · " + c.characterId.slice(-5) : "")),
                h("div", { className: "nc-tools" },
                  h("button", { type: "button", style: subtle, disabled: busy, "aria-expanded": avatarEditor === c.characterId,
                    onClick: () => setAvatarEditor(current => current === c.characterId ? "" : c.characterId) }, "形象"),
                  h("button", { type: "button", style: previous ? pill : action, disabled: busy, onClick: () => doStart(c) },
                    previous ? "新对话" : "开始对话", !previous && icon("arrow")))),
              previous && h("div", { className: "nc-line", style: { borderTop: "1px solid " + C.line, marginTop: 10, paddingTop: 9 } },
                h("span", { style: { ...metaText, ...fill } }, sessionLabel(previous)),
                h("button", { type: "button", style: action, disabled: busy, onClick: () => resume(c, previous) }, "继续对话", icon("arrow"))),
              avatarEditor === c.characterId ? h(AvatarSheet, { character: c, avatars, activeWork, remote, sessionId,
                loadAvatar, onClose: () => setAvatarEditor("") }) : null);
          })));
      };

      const sessionLabel = s => [
        drafts.current.has(s.sessionId) ? "草稿" : null,
        s.boundary?.mode === "author" ? "作者模式" : `第 ${effectiveChapter(s.boundary, maxChapter)} 章`,
        `${s.turnCount} 条消息`,
      ].filter(Boolean).join(" · ");

      const trials = (data?.trials ?? []).filter(s => s.workId === workId && characters.some(c => c.characterId === s.characterId));
      const lineTarget = turnId => ({ workId, characterId: chatCharacterId, chatSessionId, turnId });
      const openLine = (turnId, section) => run(async () => {
        setLineBusy(lineTitles[section]);
        try {
          const info = unwrap(await remote.inspectLine(sessionId, { ...lineTarget(turnId), section }));
          setShowEmoji(false); setTray(""); setMemoryChapter(chatBoundary); setPicked(turnId);
          setDetail({ turnId, section, info, tag: info.note?.tags?.[0] ?? noteTypes[0],
            text: section === "trace" ? info.correction : section === "note" ? info.note?.comment ?? "" : "" });
        } finally { setLineBusy(""); }
      });
      const canClose = () => {
        const { section, text, tag, info } = detail;
        const dirty = section === "note" ? text !== (info.note?.comment || "") || tag !== (info.note?.tags?.[0] ?? noteTypes[0])
          : text !== (section === "trace" ? info.correction : "");
        return !dirty || window.confirm("放弃未保存的修改并离开？");
      };
      const closeLine = () => {
        if (canClose()) { setDetail(null); setNotice(""); setError(""); }
      };
      const saveLine = (remove = false) => run(async () => {
        const { section, turnId, text, tag, info } = detail;
        const target = lineTarget(turnId);
        if (section === "trial") {
          const child = unwrap(await remote.forkTrial(sessionId, { ...target, name: text, allowTextOnly: !info.captured }));
          setDetail(null);
          try {
            await switchConversation(characters.find(c => c.characterId === chatCharacterId), child, turnId, true);
          } catch (e) { throw new Error("试演已保存，可从最近对话打开。" + e.message); }
          return;
        }
        if (section === "note") {
          unwrap(await remote.saveNote(sessionId, { ...target, kind: "exchange", tag, comment: text, version: info.note?.version }));
          setMessages(list => list.map(m => m.turnId === turnId ? { ...m, saved: true } : m));
          setNotice(excerptSaved);
        } else {
          unwrap(await remote.correctLine(sessionId, { ...target, text: remove ? "" : text, previous: info.correction }));
          setCorrections(items => items.filter(c => c.turnId !== turnId).concat(remove ? [] : [{ turnId, text: text.trim() }]));
          if (!remove) setLocalOnly(true);
          setNotice(remove ? "已撤回说明，之前的对话与记忆保留。" : "已纠错，下一轮开始应用。");
        }
        setDetail(null);
      });
      const renderDetail = () => {
        const { section, info, text, tag, turnId } = detail;
        const isNote = section === "note";
        const input = { value: text, disabled: busy, onChange: e => setDetail({ ...detail, text: e.target.value }) };
        const isTrial = section === "trial";
        const limit = isTrial ? 40 : isNote ? 600 : 400;
        const editing = section === "trace" && info.correction;
        const label = isTrial ? "试演名称" : isNote ? "我的批注" : "纠错说明";
        const submit = isTrial ? (info.captured ? "新建试演" : "仅复制对话并试演") : isNote ? (info.note ? "更新摘录" : "保存摘录") : "应用纠错";
        return h("div", { className: "nc-detail" },
          h("div", { className: "nc-line", style: { padding: "10px 12px", background: C.card, borderBottom: "1px solid " + C.line } },
            iconButton("back", "返回对话", closeLine, busy),
            h("strong", { style: { ...fill, fontSize: 15 } }, lineTitles[section]),
            section === "trace" && h("button", { type: "button", style: subtle, disabled: busy,
              onClick: () => {
                detailRef.current?.querySelector("textarea")?.focus();
                if (detailRef.current) detailRef.current.scrollTop = detailRef.current.scrollHeight;
              } }, editing ? "修改" : "纠错"),
            h("span", { className: "nc-tag" }, `第 ${info.chapter} 章`)),
          feedback,
          h("div", { className: "nc-main", ref: detailRef },
            h("div", { style: metaText }, chatTitle, " · ", branch?.name || "原对话"),
            h("div", { className: "nc-quote" },
              info.question && h("div", { style: { ...metaText, marginBottom: 4 } }, "你 · ", info.question),
              info.reply),
            section === "trace" && h(Sources, { info }),
            h("div", { style: S.card },
              h("div", { className: "nc-line", style: { marginBottom: 8 } },
                h("strong", { style: fill }, label),
                isNote && tagPicker(tag, t => setDetail({ ...detail, tag: t }), busy),
                h("span", { style: metaText }, `${text.length}/${limit}`)),
              isTrial ? h("input", { ...input, style: S.input, maxLength: limit, "aria-label": label, placeholder: "例如：如果当晚没有交出药方" })
              : h("textarea", { ...input, style: S.input, maxLength: limit, "aria-label": label, rows: 3,
                placeholder: isNote ? "记下这句值得保留的原因（可选）" : "例如：这句话是阿沅说的，沈砚当时并不在场。" }),
              h("div", { style: { ...metaText, margin: "7px 0 12px" } }, isTrial
                ? (info.captured ? "从这句之后另写一条线，沿用当时的记忆与关系。后续对话彼此独立。" : "旧消息没有状态快照。只复制到此处的对话，关系与记忆从空白开始。")
                : isNote ? "保留这组对话和批注。仅存本机，不发给模型。清空对话后仍可阅读。"
                : "只影响这段对话的后续回复，原台词不变。说明会发给模型，此后关系和记忆不再写回角色档案。"),
              h("div", { style: { ...S.row, justifyContent: "flex-end" } },
                section === "trace" && info.correction && h("button", { type: "button", style: subtle, disabled: busy, onClick: () => saveLine(true) }, "撤回纠错"),
                h("button", { type: "button", style: action, disabled: busy || (!isNote && !text.trim()) ||
                  (section === "trace" && text.trim() === info.correction), onClick: () => saveLine() }, icon(isTrial ? "trial" : isNote ? "note" : "trace"), submit))),
            isTrial && h("div", { className: "nc-list" },
              h("strong", null, "同一起点 · 首轮对照"),
              h("div", { style: metaText }, "只显示当前章节范围内仍能定位起点的对话。"),
              info.variants.map(v => h("div", { key: v.sessionId, style: { ...S.card, margin: 0 } },
                h("div", { className: "nc-line" },
                  h("strong", { style: fill }, v.branch?.name || "原对话"),
                  v.sessionId === chatSessionId ? h("span", { className: "nc-tag" }, "当前")
                  : h("button", { type: "button", style: subtle, disabled: busy, onClick: () => {
                    if (canClose()) resume(characters.find(c => c.characterId === chatCharacterId), v, turnId);
                  } }, "切换", icon("arrow", 14))),
                v.question && h("div", { style: { ...metaText, margin: "4px 0" } }, "你 · ", v.question),
                h("div", { style: { whiteSpace: "pre-wrap" } }, v.reply || "还没有新回复"))))));
      };

      const loadNotes = async (chapter = selectedChapter()) => {
        const result = unwrap(await remote.notes(sessionId, { workId, kind: "exchange", chapter }));
        setBookmarks({ ...result, chapter, workId });
        if (view !== "notes") changeView("notes");
      };
      const removeNote = n => run(async () => {
        if (!window.confirm("删除这条摘录和批注？原对话会保留。")) return;
        unwrap(await remote.removeExcerpt(sessionId, { workId, characterId: n.characterId, noteId: n.noteId, version: n.version }));
        await loadNotes();
        setNotice("摘录已删除。");
      });
      const renderNotes = () => {
        const current = bookmarks?.workId === workId && bookmarks.chapter === Number(memoryChapter);
        const character = n => characters.find(c => c.characterId === n.characterId);
        const items = current ? bookmarks.notes.filter(n => (!noteTag || n.tags.includes(noteTag)) &&
          [character(n)?.name, n.quote, n.question, n.branchName, n.comment].join(" ").toLowerCase().includes(search.trim().toLowerCase())) : [];
        return h("div", { className: "nc-list" },
          h("div", { className: "nc-tools" }, chapterField, h("button", { type: "button", style: pill, disabled: busy, onClick: () => run(() => loadNotes()) }, "查看")),
          h("div", { className: "nc-line" }, h("input", { type: "search", value: search, "aria-label": "搜索摘录", style: { ...S.input, ...fill },
            placeholder: "搜索角色、对话或批注", onChange: e => setSearch(e.target.value) }), tagPicker(noteTag, setNoteTag, busy, true)),
          h("div", { style: metaText }, !current ? "点击查看，载入所选章节范围内的摘录。" :
            `${items.length} 条摘录${bookmarks.hidden ? " · 已隐藏后续章节 " + bookmarks.hidden + " 条" : ""}`),
          current && !items.length && h("div", { style: S.empty }, search || noteTag ? "没有符合条件的摘录。" : "在角色回复下点击「摘录」，把关键的一问一答留在这里。"),
          items.map(n => h("div", { key: n.noteId, style: { ...S.card, margin: 0 } },
            h("div", { className: "nc-line" }, icon("note", 16), h("strong", { style: fill }, character(n)?.name || "原角色"),
              h("span", { className: "nc-tag" }, n.tags[0])),
            h("div", { style: metaText }, `第 ${n.chapterIndex} 章 · ${n.branchName || "原对话"}`),
            h("div", { className: "nc-quote" }, n.question && h("div", { style: metaText }, "你 · ", n.question), n.quote),
            n.comment && h("div", { style: { whiteSpace: "pre-wrap", marginBottom: 8 } }, n.comment),
            h("div", { className: "nc-line" },
              h("button", { type: "button", style: subtle, disabled: busy, onClick: () => resume(character(n), { sessionId: n.sessionId }, n.turnId) },
                "定位原句", icon("arrow", 14)),
              h("span", { style: fill }),
              h("button", { type: "button", style: { ...subtle, color: C.danger }, disabled: busy, onClick: () => removeNote(n) }, "删除摘录")))));
      };

      const historyItem = s => {
          const c = characters.find(item => item.characterId === s.characterId);
          return h("button", { type: "button", key: s.sessionId, disabled: busy, className: "nc-line",
            style: { ...S.item(false), display: "flex", margin: 0, padding: 12 }, onClick: () => resume(c, s) },
            h(Avatar, { avatars, character: c }),
            h("span", { style: fill }, h("strong", null, s.branch ? s.branch.name + " · " + c.name : c.name),
              h("span", { style: { ...metaText, display: "block" } }, sessionLabel(s)),
              h("span", { style: metaText }, new Date(s.updatedAt).toLocaleString("zh-CN"))), icon("arrow"));
      };
      const renderHistory = () => h("div", { className: "nc-list" },
        trials.length > 0 && h("strong", { className: "nc-line" }, icon("trial"), "剧情试演 · ", trials.length),
        trials.map(historyItem),
        h("div", { style: metaText }, recent.length ? "本书最近 20 段原对话，点击按原章节继续。" : "本书还没有对话。"),
        recent.map(historyItem));

      const renderBook = () => h("div", null,
        h("div", { className: "nc-band", style: { padding: "14px 15px" } },
          h(Landscape),
          h("div", { style: { position: "relative", maxWidth: "76%" } },
            works.length > 1 ? h("select", { value: workId, "aria-label": "切换作品", disabled: busy,
              style: { ...S.input, fontWeight: 650, fontSize: 15, padding: "5px 8px" }, onChange: e => pickWork(e.target.value) },
              works.map(w => h("option", { key: w.workId, value: w.workId }, w.title)))
            : h("div", { className: "nc-serif nc-ellipsis", title: activeWork.title }, activeWork.title),
            h("div", { style: { ...metaText, marginTop: 5 } }, `${maxChapter} 章 · ${Number(activeWork.wordCount || 0).toLocaleString("zh-CN")} 字`))),
        segments([["cards", `人物 ${characters.length}`], ["candidates", "候选角色"], ["history", "最近对话"], ["notes", "摘录本"]], view, id => {
          if (id === view) return;
          if (id === "candidates" && !fullList) loadCandidates(workId);
          else if (id === "notes") run(() => loadNotes());
          else changeView(id);
        }, busy),
        view === "candidates" ? renderCandidates() : view === "history" ? renderHistory() : view === "notes" ? renderNotes() : renderCharacters());

      const renderChat = () => {
        const character = characters.find(c => c.characterId === chatCharacterId) ?? { characterId: chatCharacterId, name: chatTitle };
        const toggleTray = name => {
          setMemoryChapter(chatBoundary);
          setShowEmoji(false);
          setTray(tray === name ? "" : name);
          if (!name || tray === name) composeRef.current?.focus();
        };
        const isAuthor = boundary?.mode === "author";
        const resetMode = ["forget", "dialogue"].includes(tray) ? tray : null;
        return h("div", { className: "nc-chat" },
          h("div", { className: "nc-line", style: { padding: "11px 10px", background: C.card, borderBottom: "1px solid " + C.line, gap: 6 } },
            iconButton("back", view === "notes" ? "返回摘录本" : view === "history" ? "返回最近对话" : "返回人物", () => leaveChat(), busy),
            h(Avatar, { avatars, character, size: 34 }),
            h("div", { style: fill },
              h("div", { className: "nc-ellipsis", style: { fontSize: 15, fontWeight: 650 } }, chatTitle),
              h("div", { className: "nc-ellipsis", style: metaText, title: activeWork?.title }, activeWork?.title)),
            h("button", { type: "button", disabled: busy || isAuthor, style: { ...subtle, flex: "none", background: C.soft },
              title: "调整记忆范围", "aria-expanded": tray === "chapter", onClick: () => toggleTray("chapter") },
              h("span", { className: "nc-wide" }, icon("book", 14)), isAuthor ? "作者模式" : `第 ${chatBoundary} 章`),
            iconButton("more", "对话管理", () => toggleTray("manage"), busy, { "aria-expanded": !!tray && tray !== "chapter" })),
          branch && h("div", { className: "nc-ribbon" }, icon("trial", 15),
            h("strong", { style: fill, title: branch.name, className: "nc-ellipsis" }, "试演 · ", branch.name),
            !branch.detached && h("button", { type: "button", style: subtle, disabled: busy,
              onClick: () => openLine(branch.anchorTurnId, "trial") }, "对照"),
            h("button", { type: "button", style: subtle, disabled: busy,
              title: branch.parentName || "原对话", onClick: () => resume(character, { sessionId: branch.parentSessionId }, branch.anchorTurnId) },
              "返回来源", icon("back", 14))),
          tray ? h("div", { className: "nc-tray" },
            tray === "chapter" ? h("div", null,
              h("div", { className: "nc-tools" }, chapterField,
                h("button", { type: "button", style: action, disabled: busy, onClick: doApplyBoundary }, "应用"),
                h("button", { type: "button", style: subtle, disabled: busy, onClick: () => toggleTray("") }, "取消")),
              h("div", { style: { ...metaText, marginTop: 7 } },
                limit < maxChapter ? `原会话读者进度上限为第 ${limit} 章。` : "",
                "调低后，旧消息仍在本页，新回复不再引用旧对话。重新进入时只显示调整后的内容。"))
            : resetMode ? h("div", { role: "alert" },
              h("strong", null, resetMode === "forget" ? branch ? "重置这条试演？" : `让${chatTitle}忘记你？` : "清空这段对话？"),
              h("div", { style: { ...metaText, margin: "6px 0 10px" } }, resetMode === "forget"
                ? branch ? "清空这条试演并重置其关系、记忆、身份和场景。原对话与其他试演保留。"
                  : "清空当前对话，同时重置该角色所有会话（含试演）的关系、记忆、心理状态、身份和场景。其他会话的历史文字仍保存在本机。"
                : "删除当前消息和摘要，保留角色卡和关系记忆。", "摘录仍保留。此操作无法撤销。"),
              h("div", { style: S.row },
                h("button", { type: "button", autoFocus: true, style: pill, disabled: busy, onClick: () => toggleTray("") }, "取消"),
                h("button", { type: "button", style: { ...action, background: C.danger, color: C.card }, disabled: busy,
                  onClick: () => doReset(resetMode) }, resetMode === "forget" ? branch ? "确认重置" : "确认忘记我" : "确认清空")))
            : h("div", { style: S.row },
              corrections.length > 0 && h("div", { style: { width: "100%" } },
                h("div", { style: S.sub }, `生效中的纠错 · ${corrections.length}/8　点击查看或撤回`),
                corrections.map(c => h("button", { type: "button", key: c.turnId, disabled: busy, className: "nc-ellipsis",
                  style: S.item(false), title: c.text, onClick: () => openLine(c.turnId, "trace") }, c.text))),
              (localOnly || branch) && h("div", { style: { ...metaText, width: "100%", marginBottom: 4 } }, "本段关系与记忆独立保存，不写回角色档案。"),
              h("button", { type: "button", style: pill, disabled: busy, onClick: () => setTray("dialogue") }, "清空对话"),
              h("button", { type: "button", style: { ...pill, color: C.danger }, disabled: busy, onClick: () => setTray("forget") }, branch ? "重置试演" : "忘记我"),
              h("button", { type: "button", style: subtle, onClick: () => toggleTray("") }, "关闭"))) : null,
          feedback,
          h("div", { ref: chatRef, className: "nc-history", role: "log", "aria-label": `与${chatTitle}的对话` },
            partial && !gapAfter && h("div", { style: { ...metaText, textAlign: "center" } }, "仅显示当前记忆范围内最近 60 条有效消息。"),
            !messages.length && !busy && h("div", { style: S.empty }, openingFailed ? "试着先跟对方打声招呼。" : "从这里开始聊吧。"),
            messages.map((m, i) => h("div", { key: i, "data-picked": picked && picked === m.turnId ? "" : undefined },
              gapAfter > 0 && i === gapAfter && h("div", { style: { ...S.sub, textAlign: "center" } }, "下方为最近 60 条消息，中间内容已省略"),
              h("div", { style: { display: "flex", gap: 8, margin: "0 0 12px", justifyContent: m.role === "user" ? "flex-end" : "flex-start" } },
                m.role === "user" ? h("div", { style: S.bubble(true) }, renderRich(m.text))
                : h(React.Fragment, null,
                  h(Avatar, { avatars, character, size: 29 }),
                  h("div", { className: "nc-reply" },
                    h("div", { className: "nc-speech", style: { ...S.bubble(false), maxWidth: "100%", width: "fit-content" } }, renderRich(m.text)),
                    m.turnId && !m.retired && h("div", { className: "nc-actions" },
                      [["trace", corrections.some(c => c.turnId === m.turnId) ? "已纠错" : "溯源"], ["note", m.saved ? "已摘录" : "摘录"], ["trial", "试演"]].map(([section, name]) =>
                        h("button", { type: "button", key: section, disabled: busy, title: lineTitles[section],
                          "data-marked": name.startsWith("已") ? "" : undefined,
                          onClick: () => openLine(m.turnId, section) }, icon(section, 15), name)))))))),
            busy && !resetMode && !tray && h("div", { style: metaText, role: "status" },
              lineBusy ? "正在读取" + lineBusy + "…" : operationId || messages.length ? "正在回复…" : "正在准备开场…")),
          showEmoji ? h("div", { className: "nc-tray" }, renderEmoji()) : null,
          h("div", { className: "nc-compose" },
            h("textarea", { rows: 2, ref: composeRef, value: inputText, readOnly: busy && !sending.current, placeholder: "说点什么……", "aria-label": "对话消息",
              onChange: e => setInputText(e.target.value),
              onKeyDown: e => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                  e.preventDefault(); e.stopPropagation();
                  if (!e.repeat && !tray) doSend();
                }
              } }),
            h("div", { className: "nc-line", style: { marginTop: 6 } },
              iconButton("face", "颜文字与表情", () => { setShowEmoji(!showEmoji); composeRef.current?.focus(); },
                !!tray, { "aria-expanded": showEmoji }),
              h("span", { style: { ...metaText, ...fill } }, inputText.length > 5400 ? `${inputText.length} / 6000` :
                h("span", { className: "nc-wide" }, "Shift + Enter 换行")),
              operationId ? h("button", { type: "button", style: pill, disabled: stopping, onClick: doStop }, stopping ? "停止中…" : "停止")
              : h("button", { type: "button", style: action, disabled: busy || !!tray || !inputText.trim(),
                onClick: doSend }, "发送", icon("send")))),
          h("div", { style: { ...metaText, fontSize: 11, textAlign: "center", margin: "-4px 8px 9px" } },
            "虚构角色 · 记忆存于本机，相关内容发送给当前模型"));
      };

      const importing = !works.length || showImport;
      return h("div", { className: "nc-panel", ref: rootRef, style: { ...S.root, ...themeVars },
        onKeyDown: e => {
          if (e.key !== "Escape" || e.nativeEvent.isComposing || busy) return;
          if (detail) closeLine();
          else if (showEmoji) setShowEmoji(false);
          else if (tray) { setTray(""); setMemoryChapter(chatBoundary); composeRef.current?.focus(); }
          else if (settings) setSettings(false);
          else if (showImport) setShowImport(false);
          else return;
          e.stopPropagation();
        } },
        h("style", null, panelCss),
        chatSessionId ? detail ? renderDetail() : renderChat() : h("div", { className: "nc-main" },
          h("div", { className: "nc-line", style: { gap: 5, marginBottom: 14 } },
            h("span", { style: { display: "flex", color: C.accent, marginRight: 3 } }, icon("book", 21)),
            h("strong", { style: { fontSize: 17 } }, "书中人"),
            h("span", { className: "nc-version", style: { color: C.muted, fontSize: 11 } }, `v${PANEL_VERSION}`),
            h("span", { style: fill }),
            works.length > 0 && (showImport
              ? h("button", { type: "button", style: subtle, disabled: busy, onClick: () => { setShowImport(false); setError(""); } }, "取消导入")
              : h("button", { type: "button", style: subtle, disabled: busy, title: "导入另一本", "aria-label": "导入另一本",
                onClick: () => { setShowImport(true); setSettings(false); setError(""); setNotice(""); } }, icon("plus"), h("span", { className: "nc-wide" }, "导入"))),
            iconButton("refresh", "刷新", () => run(async () => {
              const updated = await load(workId);
              if (updated && view === "candidates" && updated.works.some(w => w.workId === workId)) {
                const result = unwrap(await remote.candidates(sessionId, { workId }));
                setCandidates(result.candidates ?? []); setFullList(true);
              }
              if (updated && view === "notes" && updated.works.some(w => w.workId === workId)) await loadNotes();
              if (updated) setNotice("已刷新。");
            }), busy),
            iconButton("more", "外观与工作区", () => setSettings(!settings), false, { "aria-expanded": settings })),
          settings && h("div", { style: S.card },
            h("div", { className: "nc-line" }, h("strong", { style: fill }, "底色"),
              h("select", { value: themeId, title: "底色", "aria-label": "底色", style: { ...S.input, width: 100 },
                onChange: e => setThemeId(e.target.value) }, THEMES.map(t => h("option", { key: t.id, value: t.id }, t.name)))),
            data?.dataRoot && h("div", { style: { ...metaText, marginTop: 8 } }, "工作区：" + data.dataRoot)),
          feedback,
          busy && !importing && h("div", { role: "status", style: S.sub }, "正在处理，请稍候…"),
          importing ? renderImport() : activeWork && renderBook()));
    }

    const TAB_ID = "dsh-novel-character";
    const TAB_KIND = "novel-character";

    function OpenButton({ open }) {
      const [failed, setFailed] = React.useState(false);
      const activate = async () => {
        try { await open(); setFailed(false); }
        catch { setFailed(true); }
      };
      return h("button", {
        type: "button", className: "nc-open", onClick: activate,
        onFocus: e => { if (e.currentTarget.matches(":focus-visible")) e.currentTarget.style.outline = "2px solid " + C.accent; },
        onBlur: e => { e.currentTarget.style.outline = ""; },
        title: failed ? "打开失败，请重试或从右侧栏选择角色" : "打开角色面板",
        style: {
          "--nc-accent": C.accent, border: "1px solid " + C.line, background: C.card, color: C.ink,
          display: "inline-flex", alignItems: "center", gap: 5, flexShrink: 0, whiteSpace: "nowrap",
          minHeight: 30, borderRadius: 8, padding: "4px 9px", cursor: "pointer", fontSize: 12.5, fontWeight: 550,
        },
      }, h("span", { style: { display: "flex", color: C.accent } }, icon("chat", 17)), failed ? "重试" : "角色");
    }

    // A kept-alive host tab can be rebound to another DSH session.
    function SessionPanel(props) {
      return h(Panel, { ...props, key: props.sessionId });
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
            { name: "sidebar.right.pane.tab", key: TAB_ID, inject: (sessionId) => ({ sessionId, remote }) }, SessionPanel)), "novel-character: tab body");
          scoped.effect(() => scoped.slots.inject("conversation.session.header.utilities", () => scoped.slots.register(
            { name: "conversation.session.header.utilities", id: "dsh-novel-character-open", order: 37,
              inject: () => ({ open: () => right.openTab(TAB_KIND) }) }, OpenButton)), "novel-character: header button");
        });
        ctx.effect(() => () => { try { seat?.(); } catch { /* gone */ } });
      },
    };
  },
});
