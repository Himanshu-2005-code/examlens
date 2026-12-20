import { similarityToTopic, type Analysis, type Topic } from "./analyze";
import { dot } from "./vectors";
import { features, tokenize } from "./text";

export interface SyllabusUnit {
  text: string;
  /** Past-paper topics this unit covers, best match first (empty if none). */
  topics: Topic[];
  similarity: number;
  /** How many past questions fall in the matched topics. */
  timesAsked: number;
  status: "hot" | "asked" | "never";
}

/** Split a pasted syllabus into units: one per line, bullet, or semicolon. */
export function splitSyllabus(text: string): string[] {
  return text
    .split(/\n|;|•|\u2022/)
    .map((s) =>
      s
        .replace(/^\s*(?:(?:unit|module|chapter)\s*[\divx]*|\d+|[ivx]+)\s*[:.)-]\s*/i, "")
        .replace(/^\s*[-*]\s*/, "")
        .trim(),
    )
    .filter((s) => tokenize(s).length > 0);
}

/** Terms used in more than 12% of all questions; they don't identify a topic. */
export function genericTerms(analysis: Analysis): Set<string> {
  const n = analysis.questions.length;
  const df = new Map<string, number>();
  for (const q of analysis.questions) for (const t of new Set(features(q.text))) df.set(t, (df.get(t) ?? 0) + 1);
  return new Set([...df].filter(([, d]) => n >= 10 && d / n > 0.12).map(([t]) => t));
}

/** Share of a unit's distinct, non-generic words that occur in any of the topics. */
export function sharedShare(unit: string, topics: Topic[], generic: Set<string>): number {
  const terms = [...new Set(tokenize(unit))].filter((t) => !generic.has(t));
  if (terms.length === 0) return 0;
  return terms.filter((t) => topics.some((topic) => topic.centroid.has(t))).length / terms.length;
}

/**
 * Match each syllabus unit to the past-paper topics it covers. A broad unit
 * ("Normalization: FDs, closure, BCNF") can cover several topics. Units that
 * match nothing are the ones the papers have never examined: either safe to
 * skim, or overdue, and the student should know which.
 */
export function mapSyllabus(
  text: string,
  analysis: Analysis,
  minSimilarity = 0.15,
  unitEmbeddings: Record<string, number[]> | null = null,
): SyllabusUnit[] {
  const generic = genericTerms(analysis);
  return splitSyllabus(text).map((unit) => {
    const ue = unitEmbeddings?.[unit] ?? null;
    const ranked = analysis.topics
      .map((topic) => ({ topic, s: similarityToTopic(unit, topic, analysis.idf, generic, ue) }))
      .sort((a, b) => b.s - a.s);
    const best = ranked[0]?.s ?? 0;
    const matched = ranked
      .filter((r) => r.s >= minSimilarity && r.s >= best * 0.45)
      .slice(0, 4)
      .map((r) => r.topic);
    // Most of the unit's own words must appear in the matched topics, so
    // "Distributed databases" does not match on "databases" alone.
    // With AI, a strong match in meaning stands even when the words differ.
    const meaning = ue && matched[0]?.semCentroid ? dot(ue, matched[0].semCentroid) : 0;
    if (matched.length === 0 || (sharedShare(unit, matched, generic) < 0.4 && meaning < SYLLABUS_MEANING)) {
      return { text: unit, topics: [], similarity: best, timesAsked: 0, status: "never" as const };
    }
    return {
      text: unit,
      topics: matched,
      similarity: best,
      timesAsked: matched.reduce((s, t) => s + t.questions.length, 0),
      status: matched.some((t) => t.probability >= 0.6) ? ("hot" as const) : ("asked" as const),
    };
  });
}

/** Raw embedding similarity above which a syllabus unit and topic clearly mean the same thing. */
export const SYLLABUS_MEANING = 0.6;
