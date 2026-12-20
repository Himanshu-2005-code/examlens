import type { Analysis, Topic } from "./analyze";
import type { Question } from "./split";
import { features } from "./text";
import { cosine, dot, type Dense, type SparseVector } from "./vectors";

export interface SearchHit {
  question: Question;
  topic: Topic | null;
  score: number;
  /** "best" and "close" matched the question itself; "topic" is another question from the same topic. */
  match: "best" | "close" | "topic";
}

function queryVector(query: string, idf: Map<string, number>): SparseVector {
  const maxIdf = Math.max(1, ...idf.values());
  const vec: SparseVector = new Map();
  for (const t of features(query)) vec.set(t, (vec.get(t) ?? 0) + (idf.get(t) ?? maxIdf) * (t.includes("_") ? 1.3 : 1));
  const n = Math.sqrt([...vec.values()].reduce((s, w) => s + w * w, 0)) || 1;
  for (const [t, w] of vec) vec.set(t, w / n);
  return vec;
}

function questionVector(text: string, idf: Map<string, number>): SparseVector {
  return queryVector(text, idf);
}

/**
 * Find past questions that ask what the student typed. With AI embeddings
 * it matches meaning ("how does the database come back after a crash" finds
 * the recovery questions); without them, shared keywords. The closest
 * questions are found first (relative to the best match, because everyday
 * wording scores lower than exam wording), then every other question from
 * their topics is added, so the student sees the topic's whole history.
 */
export function searchQuestions(
  query: string,
  analysis: Analysis,
  queryEmbedding: Dense | null = null,
  questionEmbeddings: Record<string, Dense> | null = null,
  limit = 15,
): SearchHit[] {
  if (!query.trim()) return [];
  const qv = queryVector(query, analysis.idf);
  const topicOf = new Map<string, Topic>();
  for (const t of analysis.topics) for (const q of t.questions) topicOf.set(q.id, t);
  const scored = analysis.questions.map((question) => {
    const lexical = cosine(qv, questionVector(question.text, analysis.idf));
    const e = queryEmbedding && questionEmbeddings?.[question.text];
    // Raw meaning similarity counts most: a student's words rarely match the paper's.
    const score = e ? 0.3 * lexical + 0.7 * dot(queryEmbedding!, e) : lexical;
    return { question, topic: topicOf.get(question.id) ?? null, score };
  });
  const best = Math.max(0, ...scored.map((h) => h.score));
  const floor = queryEmbedding ? 0.28 : 0.08;
  if (best < floor) return [];
  const cut = Math.max(floor, best * (queryEmbedding ? 0.85 : 0.5));
  const direct = scored
    .filter((h) => h.score >= cut)
    .sort((a, b) => b.score - a.score || b.question.year - a.question.year);
  const seen = new Set(direct.map((h) => h.question.id));
  const out: SearchHit[] = direct.map((h, i) => ({ ...h, match: i === 0 || h.score >= best * 0.95 ? "best" : "close" }));
  const topics = [...new Set(direct.map((h) => h.topic).filter((t): t is Topic => t !== null))];
  for (const t of topics) {
    for (const q of t.questions) {
      if (seen.has(q.id)) continue;
      seen.add(q.id);
      out.push({ question: q, topic: t, score: scored.find((h) => h.question.id === q.id)?.score ?? 0, match: "topic" });
    }
  }
  return out.slice(0, limit);
}
