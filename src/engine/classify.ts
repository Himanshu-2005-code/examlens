/**
 * Rule-based question classification: what kind of answer a question wants,
 * and which level of Bloom's taxonomy it targets. Instruction verbs are a
 * strong, transparent signal in exam papers, so no model is needed.
 */

export type QuestionType = "theory" | "numerical" | "code" | "diagram";
export type BloomLevel = "remember" | "understand" | "apply" | "analyze" | "evaluate" | "create";

export const BLOOM_ORDER: BloomLevel[] = ["remember", "understand", "apply", "analyze", "evaluate", "create"];
export const TYPE_ORDER: QuestionType[] = ["theory", "numerical", "code", "diagram"];

const CODE =
  /\b(write (?:a |an |the )?(?:sql|query|queries|program|code|function|algorithm|pseudo-?code|script|procedure|trigger)|sql quer|pseudo-?code|implement)\b/i;
const NUMERICAL =
  /\b(compute|calculate|evaluate the value|find (?:the )?(?:value|number|average|total|closure|page faults|candidate keys|output)|solve|insert (?:the )?keys|how many|determine the|simulate|trace|numerical)\b|\d+\s*(?:,\s*\d+){3,}|[A-Z]{1,4}\s*->\s*[A-Z]/i;
const DIAGRAM = /\b(draw|sketch|diagram|flowchart|state diagram|er diagram|block diagram|plot)\b/i;

/** Ordered from highest level down: the highest verb present wins. */
const BLOOM_VERBS: Array<[BloomLevel, RegExp]> = [
  ["create", /\b(design|construct|develop|propose|formulate|devise|compose|plan|create)\b/i],
  ["evaluate", /\b(justify|evaluate|critique|assess|argue|defend|is it (?:true|possible)|do you agree|recommend)\b/i],
  ["analyze", /\b(compare|contrast|differentiate|distinguish|analy[sz]e|examine|test (?:the|whether|for)|check whether|is (?:the|it) .* (?:serializable|lossless|preserving))\b/i],
  ["apply", /\b(compute|calculate|solve|find|apply|insert|convert|decompose|write|draw|show|implement|simulate|trace|determine|map|reduce)\b/i],
  ["understand", /\b(explain|describe|discuss|illustrate|summari[sz]e|interpret|why|how does|elaborate)\b/i],
  ["remember", /\b(define|list|state|name|what is|what are|enumerate|mention|recall|outline)\b/i],
];

export function questionType(text: string): QuestionType {
  if (CODE.test(text)) return "code";
  if (NUMERICAL.test(text)) return "numerical";
  if (DIAGRAM.test(text)) return "diagram";
  return "theory";
}

export function bloomLevel(text: string): BloomLevel {
  for (const [level, re] of BLOOM_VERBS) if (re.test(text)) return level;
  return "understand";
}

export interface Mix<K extends string> {
  counts: Record<K, number>;
  marks: Record<K, number>;
}

/** Count questions and marks per class. */
export function mixOf<K extends string>(
  items: Array<{ text: string; marks: number | null }>,
  keys: K[],
  classify: (text: string) => K,
): Mix<K> {
  const counts = Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
  const marks = Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
  for (const it of items) {
    const k = classify(it.text);
    counts[k]++;
    marks[k] += it.marks ?? 0;
  }
  return { counts, marks };
}
