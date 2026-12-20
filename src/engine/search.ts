import type { Analysis, Topic } from "./analyze";
import type { Question } from "./split";
import { features } from "./text";
import { cosine, dot, hybrid, type Dense, type SparseVector } from "./vectors";

export interface SearchHit {
  question: Question;
  topic: Topic | null;
  score: number;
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
 * it matches meaning ("how do you stop two transactions clashing" finds
 * locking and serializability questions); without them, shared keywords.
 */
export function searchQuestions(
  query: string,
  analysis: Analysis,
  queryEmbedding: Dense | null = null,
  questionEmbeddings: Record<string, Dense> | null = null,
  limit = 12,
): SearchHit[] {
  if (!query.trim()) return [];
  const qv = queryVector(query, analysis.idf);
  const topicOf = new Map<string, Topic>();
  for (const t of analysis.topics) for (const q of t.questions) topicOf.set(q.id, t);
  const minimum = queryEmbedding ? 0.12 : 0.08;
  return analysis.questions
    .map((question) => {
      const lexical = cosine(qv, questionVector(question.text, analysis.idf));
      const e = queryEmbedding && questionEmbeddings?.[question.text];
      return { question, topic: topicOf.get(question.id) ?? null, score: hybrid(lexical, e ? dot(queryEmbedding!, e) : null) };
    })
    .filter((h) => h.score >= minimum)
    .sort((a, b) => b.score - a.score || b.question.year - a.question.year)
    .slice(0, limit);
}
