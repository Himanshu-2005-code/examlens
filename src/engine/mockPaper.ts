import type { Analysis, Topic } from "./analyze";

export interface MockQuestion {
  label: string;
  marks: number | null;
  text: string;
  topicId: string;
  topicLabel: string;
  probability: number;
  /** Years in which this wording, or its topic, was asked. */
  seenIn: number[];
}

export interface MockPaper {
  questions: MockQuestion[];
  totalMarks: number;
  /** Year whose question layout was copied. */
  patternYear: number;
}

/**
 * Build a predicted paper: copy the layout (labels and marks) of the most
 * recent paper, then fill each slot with the most likely topic not yet used
 * whose usual marks fit the slot, worded as its most-repeated question.
 */
export function buildMockPaper(analysis: Analysis): MockPaper | null {
  if (!analysis.questions.length || !analysis.topics.length) return null;
  const patternYear = analysis.years[analysis.years.length - 1];
  const layout = analysis.questions.filter((q) => q.year === patternYear);
  const used = new Set<string>();

  const usualMarks = (t: Topic) => {
    const ms = t.questions.map((q) => q.marks).filter((m): m is number => m !== null);
    return ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : null;
  };

  const questions: MockQuestion[] = layout.map((slot) => {
    const candidates = analysis.topics.filter((t) => !used.has(t.id));
    const pool = candidates.length ? candidates : analysis.topics;
    let best = pool[0];
    let bestScore = -Infinity;
    for (const t of pool) {
      const um = usualMarks(t);
      const fit = slot.marks !== null && um !== null ? -Math.abs(um - slot.marks) / Math.max(slot.marks, 1) : 0;
      const score = t.probability + 0.35 * fit;
      if (score > bestScore) {
        bestScore = score;
        best = t;
      }
    }
    used.add(best.id);
    const repeat = best.repeats[0];
    const text = repeat ? repeat.text : best.questions[0].text;
    return {
      label: slot.label,
      marks: slot.marks,
      text,
      topicId: best.id,
      topicLabel: best.label,
      probability: best.probability,
      seenIn: repeat ? repeat.years : best.years,
    };
  });

  return {
    questions,
    totalMarks: questions.reduce((s, q) => s + (q.marks ?? 0), 0),
    patternYear,
  };
}
