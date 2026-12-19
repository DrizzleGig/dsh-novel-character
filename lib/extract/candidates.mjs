const SPEECH_VERBS =
  "微笑道|苦笑道|冷笑道|笑着道|笑着说|笑了笑说|淡淡道|低声说道|低声说|低声道|沉声说道|沉声道|轻声说道|轻声说|轻声道|缓缓说道|缓缓道|摇头道|点头道|皱眉道|叹了口气道|叹道|说道|问道|答道|笑道|骂道|叫道|喊道|回道|应道|解释道|开口道|接着道|又说|又问|回答|说|道|问|答|喊|叫|笑|骂|叹";

const MODIFIERS =
  "微微一笑|微微|微笑|苦笑|冷笑|淡淡|冷冷|低声|沉声|轻声|缓缓|摇头|点头|皱眉|叹了口气|笑了笑|笑着|停了停|顿了顿|沉默|淡然|正色|肃然|诧然|茫然|黯然|欣然|坦然|漠然|愕然|愤然|冷然|木然|恍然|断然|毅然|凛然|颔首|突然|忽然|连忙|赶忙|继续|沉吟|没有|忍不住|哈哈一笑|哈哈|失声|嘿嘿|喃喃|嘀咕|嘟囔|傲然|悠然|失笑|反问|赞叹|称赞|知道|眨了眨眼|点了点头|摇了摇头|沉默片刻|沉吟片刻";

// Only use an adjacent, named attribution. Do not infer a speaker from
// another paragraph or from the nearest character mentioned in the scene.
const TAG = `([\\u4e00-\\u9fa5]{2,4}?)\\s*(?:${MODIFIERS}|又|冷声|怒)?\\s*[，,]?\\s*(?:${SPEECH_VERBS})`;
const BEFORE = new RegExp(`(?:^|[^\\u4e00-\\u9fa5])(?:${TAG}\\s*[：:，,]?|([\\u4e00-\\u9fa5]{2,4})\\s*[：:])\\s*$`);
const AFTER = new RegExp(`^\\s*${TAG}(?=\\s*(?:$|[。！？.!?，,；;]))`);

/** @param {string} line A single paragraph, without its trailing newline. */
export function* namedDialogues(line) {
  const pattern = /“[^“”\r\n]*”|‘[^‘’\r\n]*’|「[^「」\r\n]*」|『[^『』\r\n]*』|"[^"\r\n]*"|'[^'\r\n]*'/g;
  for (const match of line.matchAll(pattern)) {
    const start = match.index;
    const end = start + match[0].length;
    const before = line.slice(Math.max(0, start - 64), start);
    const after = line.slice(end, end + 64);
    const lead = BEFORE.exec(before);
    const speaker = lead?.[1] ?? lead?.[2] ?? AFTER.exec(after)?.[1];
    if (speaker && isNameLike(speaker)) yield { speaker, start, end, text: match[0].slice(1, -1) };
  }
}

const PATTERNS = [
  // 沈砚说道：“……”，或 唐三微笑道：“……”
  new RegExp(`(?<![\\u4e00-\\u9fa5])([\\u4e00-\\u9fa5]{2,4}?)\\s*(?:${MODIFIERS})?\\s*[，,]?\\s*(?:${SPEECH_VERBS})\\s*[：:，,]?\\s*[“"']`, "g"),
  // “……”沈砚说道
  new RegExp(`[”"']\\s*([\\u4e00-\\u9fa5]{2,4}?)\\s*(?:${MODIFIERS})?\\s*[，,]?\\s*(?:${SPEECH_VERBS})`, "g"),
  // 沈砚：“……”
  new RegExp(`(?<![\\u4e00-\\u9fa5])([\\u4e00-\\u9fa5]{2,4}?)\\s*[：:]\\s*[“"']`, "g"),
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
    "一边", "一边走", "没好气", "没好气的", "没好气地", "冷冷的", "冷冷地", "淡淡的", "淡淡地",
    "突然", "忽然", "连忙", "急忙", "忍不住", "不禁", "不由", "随即", "见状", "闻言", "这时", "此时",
    "片刻", "半晌", "良久", "两人", "三人", "一人", "男人", "女人", "老人", "少年", "少女", "孩子",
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
  /** @type {Map<string, { name: string; count: number; dialogueCount: number; firstChapterIndex: number; chapters: Set<number>; samples: string[]; sampleRefs: { text: string; chapterId: string; chapterIndex: number }[] }>} */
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
          sampleRefs: [],
        };
        existing.count += 1;
        existing.dialogueCount += 1;
        existing.chapters.add(chapter.index);
        if (existing.samples.length < 3) {
          const start = Math.max(0, match.index - 30);
          const end = Math.min(text.length, match.index + match[0].length + 40);
          const sample = text.slice(start, end).replace(/\s+/g, " ").trim();
          existing.samples.push(sample);
          existing.sampleRefs.push({
            text: sample,
            chapterId: `c${String(chapter.index).padStart(4, "0")}`,
            chapterIndex: chapter.index,
          });
        }
        found.set(name, existing);
      }
    }
  }

  const totalChars = chapters.reduce((sum, chapter) => sum + String(chapter.text ?? "").length, 0);
  return [...found.values()]
    .filter((item) => {
      if (item.count < minCount) return false;
      // On a full book, prefer candidates that also appear outside the
      // immediate "name + speech verb" window. A fragment that is only a
      // prefix of a stronger candidate (唐三失 from 唐三失笑) is dropped;
      // a real dialogue-only name (连城璧说道) is kept.
      if (totalChars >= 2000 && countStandalone(chapters, item.name) < 1) {
        const strongerPrefix = [...found.values()].some((other) => {
          if (other.name === item.name || !item.name.startsWith(other.name) || other.count < item.count) return false;
          const suffix = item.name.slice(other.name.length);
          return /^(?:[失反赞知微苦怒喝道说问答笑叹颔]|哈哈|微微|淡淡|冷冷|沉声|轻声|突然|继续)$/.test(suffix);
        });
        if (strongerPrefix) return false;
      }
      return true;
    })
    .sort((a, b) => b.count - a.count || a.firstChapterIndex - b.firstChapterIndex)
    .slice(0, limit)
    .map((item) => ({
      name: item.name,
      count: item.count,
      dialogueCount: item.dialogueCount,
      standaloneCount: countStandalone(chapters, item.name),
      firstChapterIndex: item.firstChapterIndex,
      chapters: [...item.chapters].sort((a, b) => a - b),
      samples: item.samples,
      sampleRefs: item.sampleRefs ?? [],
    }));
}

/** @param {{ text: string }[]} chapters @param {string} name */
function countStandalone(chapters, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`${escaped}(?=[^\\u4e00-\\u9fa5]|$)`, "g");
  let count = 0;
  for (const chapter of chapters) {
    count += (String(chapter.text ?? "").match(pattern) ?? []).length;
  }
  return count;
}

/**
 * @param {string} name
 * @returns {boolean}
 */
export function isNameLike(name) {
  if (!/^[\u4e00-\u9fa5]{2,4}$/.test(name)) return false;
  if (STOPWORDS.has(name)) return false;
  if (/[的地得着]$/.test(name)) return false;
  if (/(?:突然|忽然|连忙|赶忙|继续|沉吟|没有|忍不住|哈哈|颔首|淡然|正色|微微|声音|自言自语|压低|失声|嘿嘿|喃喃|嘀咕|嘟囔|这句话|傲然|他们|失笑|反问|赞叹|知道|沉声喝)/.test(name)) return false;
  if (/^[他她我你这那其正]/.test(name)) return false;
  if (/^(?:听|看|见|只|又)/.test(name)) return false;
  if (["中年人", "青年", "胖子", "老者", "少女", "少年", "男人", "女人", "孩子", "众人"].includes(name)) return false;
  if (/(?:少女|老者)$/.test(name)) return false;
  if (name.includes("的")) return false;
  if (/[的了着过是]/.test(name[0])) return false;
  if (/(?:道|说|问|答|笑|喊|叫|骂|叹)$/.test(name)) return false;
  return true;
}
