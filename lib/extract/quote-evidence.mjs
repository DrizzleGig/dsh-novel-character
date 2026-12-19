import { namedDialogues } from "./candidates.mjs";

const normalize = text => text.replace(/[\s“”‘’「」『』"']/g, "");

// Preserve speaker and paragraph boundaries while matching whitespace variants.
// Index the original line, even if the excerpt starts in the middle of a speech.
function indexLine(line) {
  const speech = [];
  let cursor = 0;
  let text = "";
  for (const dialogue of namedDialogues(line)) {
    text += normalize(line.slice(cursor, dialogue.start));
    const start = text.length;
    text += normalize(dialogue.text);
    speech.push({ speaker: dialogue.speaker, start, end: text.length });
    cursor = dialogue.end;
  }
  return { text: text + normalize(line.slice(cursor)), speech };
}

function indexPassages(chapters, excerpts) {
  const lines = [];
  for (const chapter of chapters) {
    const excerpt = excerpts?.find(e => e.chapterIndex === chapter.index);
    if (excerpts && !excerpt) continue;
    const from = excerpt?.start ?? 0;
    const to = excerpt ? from + excerpt.text.length : chapter.text.length;
    let paragraphIndex = 0;
    for (const line of chapter.text.matchAll(/[^\r\n]+/g)) {
      if (line.index >= to) break;
      if (line.index + line[0].length > from) {
        const { text, speech } = indexLine(line[0]);
        const start = from > line.index ? normalize(line[0].slice(0, from - line.index)).length : 0;
        const end = to < line.index + line[0].length ? normalize(line[0].slice(0, to - line.index)).length : text.length;
        lines.push({ chapterIndex: chapter.index, paragraphIndex, text, speech, start, end });
      }
      paragraphIndex++;
    }
  }
  return lines;
}

// A third party may explicitly describe the character. A vocative ("阿沅，…")
// is not such a description, and another speaker never supplies a voice sample.
function describesTarget(text, names) {
  return names.some(name => {
    const at = text.indexOf(name);
    return at >= 0 && /^(?:是|就是|曾是|原是|原来是|当过|担任|身为|擅长|精通|住在|来自|出身|有个|的)/.test(text.slice(at + name.length));
  });
}

function locate(lines, needle, names, voice) {
  let narration = null;
  let description = null;
  let conflict = false;
  for (const line of lines) {
    for (let at = line.text.indexOf(needle, line.start); at !== -1 && at + needle.length <= line.end; at = line.text.indexOf(needle, at + 1)) {
      const end = at + needle.length;
      const spoken = line.speech.filter(s => s.start < end && s.end > at);
      const foreign = spoken.filter(s => !names.includes(s.speaker));
      const unsupported = foreign.some(s => {
        const quoted = line.text.slice(Math.max(at, s.start), Math.min(end, s.end));
        return voice || !describesTarget(quoted, names);
      });
      if (unsupported) {
        conflict = true;
        continue;
      }
      const match = {
        evidenceId: "ev_" + line.chapterIndex + "_" + line.paragraphIndex + "_" + at,
        chapterId: "c" + String(line.chapterIndex).padStart(4, "0"),
        chapterIndex: line.chapterIndex,
        paragraphIndex: line.paragraphIndex,
      };
      if (spoken.length && !foreign.length) return { match };
      if (foreign.length) description ??= match;
      else narration ??= match;
    }
  }
  // An unlabeled echo cannot rescue a line explicitly spoken by someone else.
  if (description) return { match: description };
  return conflict ? { conflict } : { match: narration };
}

/** Validate all quote-bearing groups before deciding whether the model supplied usable content. */
export function reviewCardEvidence(draft, value, chapters, excerpts) {
  const lines = indexPassages(chapters, excerpts);
  const names = [draft.name, ...(draft.aliases ?? [])].filter(Boolean);
  let rejected = false;

  function review(item, voice = false) {
    if (!item || typeof item !== "object") return null;
    const evidence = [];
    const seen = new Set();
    let conflict = false;
    for (const raw of Array.isArray(item.quotes) ? item.quotes : []) {
      const quote = String(raw ?? "").trim();
      const needle = normalize(quote);
      if (!needle || quote.length > 200 || seen.has(needle)) continue;
      seen.add(needle);
      const result = locate(lines, needle, names, voice);
      if (result.match && needle.length >= 4) evidence.push({ ...result.match, quote });
      if (result.conflict) {
        conflict = true;
        rejected = true;
      }
    }
    if (conflict && !evidence.length) return null;
    return { ...item, evidence };
  }

  const list = entries => Array.isArray(entries) ? entries.map(item => review(item)).filter(Boolean) : [];
  return {
    value: {
      ...value,
      attributes: list(value.attributes),
      behaviors: review(value.behaviors, true),
      relationships: list(value.relationships),
      core: {
        ...review(value.core),
        desires: list(value.core?.desires),
        fears: list(value.core?.fears),
      },
    },
    warning: rejected ? "部分引文的说话人与角色不符，已跳过这些引文和仅靠它们支持的字段" : null,
  };
}
