/** Built-in expression cards. Text-only, local, no external assets. */
export const STICKERS = [
  { id: "smile", name: "微笑", glyph: "🙂", bg: "#eef3ee" },
  { id: "laugh", name: "大笑", glyph: "😄", bg: "#fff1d6" },
  { id: "speechless", name: "无语", glyph: "😑", bg: "#eceff2" },
  { id: "angry", name: "生气", glyph: "😠", bg: "#fbe4e0" },
  { id: "shy", name: "害羞", glyph: "😳", bg: "#fbe8ef" },
  { id: "think", name: "思考", glyph: "🤔", bg: "#e9edf7" },
  { id: "sleepy", name: "困了", glyph: "😴", bg: "#e8e4f2" },
  { id: "clap", name: "鼓掌", glyph: "👏", bg: "#f4ecd0" },
];

/** @param {string} id */
export function stickerById(id) {
  return STICKERS.find((item) => item.id === id) ?? null;
}

export function stickerPromptLine() {
  return `可用表情包（只在你真的想表达情绪时用，最多一个，放在回复末尾）：${STICKERS.map((item) => `[sticker:${item.id}]${item.name}`).join("、")}`;
}
