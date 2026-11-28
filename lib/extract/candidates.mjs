const SPEECH_VERBS =
  "说道|问道|答道|笑道|骂道|叹道|叫道|喊道|回道|应道|沉声道|低声道|轻声道|冷声道|怒道|开口道|接着道|又说|又问|回答|说|道|问|答|喊|叫|笑|骂|叹";

const PATTERNS = [
  // 沈砚说道：“……”
  new RegExp(`([\\u4e00-\\u9fa5]{2,4}?)\\s*(?:${SPEECH_VERBS})\\s*[：:，,]?\\s*[“"']`, "g"),
  // “……”沈砚说道
  new RegExp(`[”"']\\s*([\\u4e00-\\u9fa5]{2,4}?)\\s*(?:${SPEECH_VERBS})`, "g"),
  // 沈砚：“……”
  new RegExp(`([\\u4e00-\\u9fa5]{2,4}?)\\s*[：:]\\s*[“"']`, "g"),
];

const STOPWORDS = new Set(
  [
    "他们", "她们", "我们", "你们", "自己", "众人", "有人", "那人", "这人", "大家", "别人", "对方",
    "男子", "女子", "少年", "少女", "老者", "孩子", "声音", "心中", "心里", "眼前", "身后", "身上",
    "手中", "脸上", "门口", "外面", "里面", "时候", "现在", "然后", "只是", "不过", "就是", "没有",
    "一个", "两个", "这样", "那样", "什么", "怎么", "为何", "因为", "所以", "如果", "虽然", "可是",
    "但是", "于是", "接着", "忽然", "突然", "终于", "依然", "仍然", "还是", "已经", "正在", "一起",
    "抬头", "低头", "回头", "转身", "点头", "摇头", "皱眉", "沉默", "开口", "回答", "说道", "问道",
    "笑道", "答道", "轻声", "低声", "冷声", "沉声", "怒道", "叹道", "叫道", "喊道", "应道", "回道",
  ]
);

/**
 * Cheap, deterministic candidate pass: dialogue attribution + frequency.
 * It is intentionally conservative; the LLM pass can add/merge later.
 * @param {{ index: number; title: string; text: string }[]} chapters
 * @param {{ limit?: number; minCount?: number }} [options]
 * @returns {{ name: string; count: number; dialogueCount: number; firstChapterIndex: number; chapters: number[]; samples: string[] }[]}
 */
export function extractCandidates(chapters, options = {}) {
  const limit = Math.max(1, Math.min(80, options.limit ?? 40));
  const minCount = Math.max(1, options.minCount ?? 2);
  /** @type {Map<string, { name: string; count: number; dialogueCount: number; firstChapterIndex: number; chapters: Set<number>; samples: string[] }>} */
  const found = new Map();

  for (const chapter of chapters) {
    const text = chapter.text;
    for (const pattern of PATTERNS) {
      pattern.lastIndex = 0;
      let match;
      while ((match = pattern.exec(text))) {
        const name = match[1];
        if (!isNameLike(name)) continue;
        const existing = found.get(name) ?? {
          name,
          count: 0,
          dialogueCount: 0,
          firstChapterIndex: chapter.index,
          chapters: new Set(),
          samples: [],
        };
        existing.count += 1;
        existing.dialogueCount += 1;
        existing.chapters.add(chapter.index);
        if (existing.samples.length < 3) {
          const start = Math.max(0, match.index - 30);
          const end = Math.min(text.length, match.index + match[0].length + 40);
          existing.samples.push(text.slice(start, end).replace(/\s+/g, " ").trim());
        }
        found.set(name, existing);
      }
    }
  }

  return [...found.values()]
    .filter((item) => item.count >= minCount)
    .sort((a, b) => b.count - a.count || a.firstChapterIndex - b.firstChapterIndex)
    .slice(0, limit)
    .map((item) => ({
      name: item.name,
      count: item.count,
      dialogueCount: item.dialogueCount,
      firstChapterIndex: item.firstChapterIndex,
      chapters: [...item.chapters].sort((a, b) => a - b),
      samples: item.samples,
    }));
}

/**
 * @param {string} name
 * @returns {boolean}
 */
export function isNameLike(name) {
  if (!/^[\u4e00-\u9fa5]{2,4}$/.test(name)) return false;
  if (STOPWORDS.has(name)) return false;
  if (/[的了着过是在有和与就都也又还只把被让给对从向于为]/.test(name[0])) return false;
  if (/(?:道|说|问|答|笑|喊|叫|骂|叹)$/.test(name)) return false;
  return true;
}
