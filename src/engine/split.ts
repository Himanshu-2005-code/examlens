import { tokenize } from "./text";

export interface Question {
  id: string;
  paperId: string;
  year: number;
  /** Label as printed, e.g. "Q3(b)". */
  label: string;
  text: string;
  marks: number | null;
}

export interface Paper {
  id: string;
  name: string;
  year: number;
  text: string;
}

const MAIN_MARKER = /^\s*(?:q(?:uestion)?\s*\.?\s*(\d{1,2})|(\d{1,2}))\s*[.):-]\s*/i;
const SUB_MARKER = /^\s*\(?((?:[a-h])|(?:i{1,3}|iv|v|vi{0,3}|ix|x))\)\s*/i;
const MARKS_PATTERNS: RegExp[] = [
  /[[(]\s*(\d{1,2}(?:\.\d)?)\s*(?:marks?|m)?\s*[\])]\s*$/i,
  /\b(\d{1,2}(?:\.\d)?)\s*(?:marks?|m)\s*$/i,
  /[[(]\s*(\d{1,2})\s*[+x×]\s*(\d{1,2})\s*[\])]\s*$/i,
];
const NOISE_LINE =
  /^\s*(?:section\s+[a-z0-9]+|part\s+[a-z0-9]+|or|time\s*:.*|max(?:imum)?\.?\s*marks.*|instructions?.*|note\s*:.*|page\s+\d+.*|\*+|-+|end of paper.*)\s*$/i;

/** Find the exam year inside a paper (first 4-digit year in its first lines). */
export function detectYear(name: string, text: string): number | null {
  const fromName = name.match(/\b(19[89]\d|20[0-4]\d)\b/);
  if (fromName) return Number(fromName[1]);
  const head = text.split(/\n/).slice(0, 12).join(" ");
  const fromText = head.match(/\b(19[89]\d|20[0-4]\d)\b/);
  return fromText ? Number(fromText[1]) : null;
}

/** Pull "[5 marks]" / "(10)" / "(2x5)" off the end of a question. */
export function extractMarks(text: string): { text: string; marks: number | null } {
  const trimmed = text.trim();
  for (const pattern of MARKS_PATTERNS) {
    const m = trimmed.match(pattern);
    if (m) {
      const marks = m[2] !== undefined ? Number(m[1]) * Number(m[2]) : Number(m[1]);
      if (marks > 0 && marks <= 50) {
        return { text: trimmed.slice(0, m.index).trim(), marks };
      }
    }
  }
  return { text: trimmed, marks: null };
}

/** Put each inline sub-part "(a) ... (b) ..." on its own line. */
function explodeInlineParts(text: string): string {
  return text
    .replace(/\r/g, "")
    .replace(/\s+(\((?:[b-h]|ii|iii|iv|v|vi)\))\s+/g, "\n$1 ")
    .replace(/\s+(Q\s*\.?\s*\d{1,2}\s*[.):])\s+/g, "\n$1 ");
}

interface Block {
  main: string;
  sub: string | null;
  lines: string[];
}

/**
 * Split one paper's raw text into individual questions.
 *
 * Main questions ("Q3.", "3)") and sub-parts ("(b)", "ii)") each become a
 * question. A main question's own lead-in text (the stem before its first
 * sub-part) is prepended to each sub-part so "(b) Explain with example" keeps
 * its topic.
 */
export function splitQuestions(paper: Paper): Question[] {
  const lines = explodeInlineParts(paper.text).split("\n");
  const blocks: Block[] = [];
  let currentMain = "";
  let current: Block | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || NOISE_LINE.test(line)) continue;

    const main = line.match(MAIN_MARKER);
    if (main && !/^\d{4}/.test(line)) {
      currentMain = main[1] ?? main[2];
      const rest = line.slice(main[0].length);
      const sub = rest.match(SUB_MARKER);
      current = {
        main: currentMain,
        sub: sub ? sub[1].toLowerCase() : null,
        lines: [sub ? rest.slice(sub[0].length) : rest],
      };
      blocks.push(current);
      continue;
    }
    const sub = line.match(SUB_MARKER);
    if (sub && currentMain) {
      current = { main: currentMain, sub: sub[1].toLowerCase(), lines: [line.slice(sub[0].length)] };
      blocks.push(current);
      continue;
    }
    if (current) current.lines.push(line);
  }

  // A main block followed by sub-parts is only a lead-in.
  const leadIns = new Map<string, string>();
  const questions: Question[] = [];
  blocks.forEach((block, i) => {
    const body = block.lines.join(" ").replace(/\s+/g, " ").trim();
    const next = blocks[i + 1];
    const isLeadIn = block.sub === null && next !== undefined && next.main === block.main && next.sub !== null;
    if (isLeadIn) {
      leadIns.set(block.main, extractMarks(body).text);
      return;
    }
    const { text, marks } = extractMarks(body);
    if (tokenize(text).length === 0) return;
    const lead = block.sub ? leadIns.get(block.main) : undefined;
    const fullText = lead && tokenize(text).length < 6 ? `${lead} ${text}` : text;
    const label = block.sub ? `Q${block.main}(${block.sub})` : `Q${block.main}`;
    questions.push({
      id: `${paper.id}:${label}:${i}`,
      paperId: paper.id,
      year: paper.year,
      label,
      text: fullText,
      marks,
    });
  });
  return questions;
}
