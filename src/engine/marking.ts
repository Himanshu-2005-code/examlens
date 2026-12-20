import type { Topic } from "./analyze";
import { stem, tokenize } from "./text";

export interface KeyPointCheck {
  point: string;
  found: boolean;
}

export interface MarkingResult {
  checks: KeyPointCheck[];
  /** Share of key points the answer mentions, 0..1. */
  coverage: number;
  /** Marks suggested from coverage, rounded to halves. */
  suggested: number;
  words: number;
  /** Rough words expected for the marks (about 30 words a mark). */
  targetWords: number;
}

/**
 * Terms for a topic that past questions keep using. With 3+ questions, only
 * terms that appear in at least two of them count, so one question's
 * example ("banking", "railway") is not mistaken for a key point.
 */
export function keyPoints(topic: Topic, max = 6): string[] {
  if (topic.questions.length < 3) return topic.keywords.slice(0, max);
  const shared = topic.keywords.filter(
    (k) => topic.questions.filter((q) => tokenize(q.text).includes(stem(k.toLowerCase()))).length >= 2,
  );
  return (shared.length >= 2 ? shared : topic.keywords).slice(0, max);
}

/**
 * Self-marking aid: checks which of a topic's recurring terms an answer
 * mentions (matching on word stems) and how its length compares with what
 * the marks need, and suggests a mark. A guide for the student, not an examiner.
 */
export function markAnswer(answer: string, points: string[], marks: number): MarkingResult {
  const stems = new Set(tokenize(answer));
  const checks = points.map((p) => {
    const parts = p.split(/\s+/).map((w) => stem(w.toLowerCase()));
    return { point: p, found: parts.every((s) => stems.has(s)) };
  });
  const words = answer.trim() ? answer.trim().split(/\s+/).length : 0;
  const targetWords = Math.max(20, Math.round(marks * 30));
  const coverage = checks.length ? checks.filter((c) => c.found).length / checks.length : 0;
  const lengthFactor = Math.min(1, words / (targetWords * 0.6));
  // Length carries more weight than terms: past questions name the topic,
  // not every point a full answer needs.
  const suggested = Math.round(marks * (0.4 * coverage + 0.6 * lengthFactor) * 2) / 2;
  return { checks, coverage, suggested: words ? suggested : 0, words, targetWords };
}
