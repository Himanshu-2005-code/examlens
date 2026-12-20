/**
 * Text normalisation for exam questions.
 *
 * Exam questions are short and full of "instruction words" (explain, describe,
 * marks...) that say nothing about the topic. We strip those, then apply a
 * light suffix stemmer so "normalization", "normalize" and "normalized" meet.
 */

const ENGLISH_STOPWORDS = new Set(
  `a about above after again against all am an and any are as at be because been
  before being below between both but by can could did do does doing down during
  each few for from further had has have having he her here hers him his how i if
  in into is it its itself just me more most my no nor not now of off on once only
  or other our out over own same she should so some such than that the their them
  then there these they this those through to too under until up very was we were
  what when where which while who whom why will with would you your also using use
  used one two three four five given following suitable example examples suitably
  any each various different appropriate neat help necessary briefly brief detail
  detailed short note notes well way ways`
    .split(/\s+/)
    .filter(Boolean),
);

/** Words that tell you *how* to answer, not *what* the question is about. */
const INSTRUCTION_WORDS = new Set(
  `explain based system systems describe discuss define state write list compare contrast differentiate
  distinguish illustrate justify derive prove show find compute calculate determine
  draw sketch give outline elaborate enumerate mention identify evaluate analyse
  analyze consider assume suppose answer question questions marks mark part parts
  attempt section sections or either following figure respect significance
  importance advantage advantages versus vs convert design average disadvantage disadvantages between what why how
  need role concept concepts term terms meaning mean means`
    .split(/\s+/)
    .filter(Boolean),
);

export function isStopword(word: string): boolean {
  return ENGLISH_STOPWORDS.has(word) || INSTRUCTION_WORDS.has(word);
}

/**
 * Small, dependency-free suffix stemmer. It is deliberately conservative:
 * conflating too aggressively merges unrelated topics, which is worse for
 * clustering than leaving a few variants apart.
 */
export function stem(word: string): string {
  if (word.length <= 3) return word;
  let w = word;
  const rules: Array<[RegExp, string]> = [
    [/ization$/, "ize"],
    [/isation$/, "ize"],
    [/ational$/, "ate"],
    [/fulness$/, "ful"],
    [/iveness$/, "ive"],
    [/ations?$/, "ate"],
    [/alities$/, "al"],
    [/ality$/, "al"],
    [/ements?$/, ""],
    [/ments?$/, ""],
    [/ness$/, ""],
    [/ings?$/, ""],
    [/ies$/, "y"],
    [/ied$/, "y"],
    [/(ss)$/, "$1"],
    [/([^s])s$/, "$1"],
    [/eed$/, "ee"],
    [/([a-z]{3,})ed$/, "$1"],
    [/ize$/, "iz"],
    [/ise$/, "iz"],
    [/ate$/, "at"],
    [/e$/, ""],
  ];
  for (const [pattern, replacement] of rules) {
    if (pattern.test(w)) {
      const next = w.replace(pattern, replacement);
      if (next.length >= 3) w = next;
    }
  }
  return w;
}

/**
 * Remove inline schema definitions such as "Employee(eid, name, salary)".
 * Their table and column names are specific to one question and would pull
 * questions on the same topic apart.
 */
export function stripSchemas(text: string): string {
  return text
    .replace(/\b[A-Za-z_]\w*\s*\(\s*[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)+\s*\)/g, " ")
    // Functional-dependency notation: "AB->C", "{A, B}".
    .replace(/\b[A-Z]{1,5}\s*(?:->|→)\s*[A-Z]{1,5}\b/g, " ")
    .replace(/\{\s*[A-Z](?:\s*,\s*[A-Z])*\s*\}/g, " ");
}

/** Lower-case, drop punctuation and numbering, keep letters and digits. */
export function normalise(text: string): string {
  return stripSchemas(text)
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^a-z0-9+#'\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Content tokens for a question: normalised, stopwords removed, stemmed. */
export function tokenize(text: string): string[] {
  return normalise(text)
    .split(/[\s-]+/)
    .map((t) => t.replace(/^'+|'+$/g, ""))
    .filter((t) => t.length > 1 && !/^\d+$/.test(t) && !isStopword(t))
    .map(stem);
}

/** Tokens plus adjacent bigrams, so "foreign key" is a feature of its own. */
export function features(text: string): string[] {
  const tokens = tokenize(text);
  const out = [...tokens];
  for (let i = 0; i + 1 < tokens.length; i++) {
    out.push(`${tokens[i]}_${tokens[i + 1]}`);
  }
  return out;
}

/**
 * Map each stem back to the most common surface word seen with it,
 * so topic labels read "normalization" rather than "normaliz".
 */
export function buildSurfaceMap(texts: string[]): Map<string, string> {
  const counts = new Map<string, Map<string, number>>();
  for (const text of texts) {
    for (const raw of normalise(text).split(/[\s-]+/)) {
      if (raw.length <= 1 || isStopword(raw) || /^\d+$/.test(raw)) continue;
      const s = stem(raw);
      const forms = counts.get(s) ?? new Map<string, number>();
      forms.set(raw, (forms.get(raw) ?? 0) + 1);
      counts.set(s, forms);
    }
  }
  const surface = new Map<string, string>();
  for (const [s, forms] of counts) {
    // Prefer the shortest common form ("query" over "queries").
    const max = Math.max(...forms.values());
    let best = "";
    for (const [form, c] of forms) {
      if (c * 2 >= max && (best === "" || form.length < best.length)) best = form;
    }
    surface.set(s, best);
  }
  return surface;
}
