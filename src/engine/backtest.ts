import { analyze, similarityToTopic, type AnalyzeOptions } from "./analyze";
import { splitQuestions, type Paper } from "./split";

export interface BacktestYear {
  year: number;
  /** Number of topics we "would have studied". */
  k: number;
  /** Of the top-k predicted topics, how many appeared in that year's paper. */
  hits: number;
  /** Share of that paper's marks covered by the top-k predicted topics. */
  marksCovered: number;
  /** Expected share covered by k topics picked at random from the same list. */
  randomCovered: number;
  /** Share of that paper's marks on topics never seen in earlier papers. */
  unseenShare: number;
  trainedOn: number[];
  predicted: Array<{ label: string; probability: number; hit: boolean }>;
}

export interface BacktestResult {
  years: BacktestYear[];
  /** Mean over tested years. */
  hitRate: number;
  marksCovered: number;
  randomCovered: number;
}

/**
 * Honest accuracy: hide a past paper, predict it from the papers before it,
 * and measure what the prediction would actually have got right.
 * Tests up to the last `maxFolds` (3) years, each needing 2+ earlier years.
 */
export function backtest(papers: Paper[], options: AnalyzeOptions = {}, maxFolds = 3): BacktestResult | null {
  const years = [...new Set(papers.map((p) => p.year))].sort((a, b) => a - b);
  const testYears = years.filter((_, i) => i >= 2).slice(-maxFolds);
  if (testYears.length === 0) return null;

  const results: BacktestYear[] = [];
  for (const year of testYears) {
    const train = papers.filter((p) => p.year < year);
    const test = papers.filter((p) => p.year === year).flatMap(splitQuestions);
    if (!test.length) continue;
    const model = analyze(train, options);
    if (!model.topics.length) continue;

    const fallback = test.filter((q) => q.marks !== null).reduce((s, q) => s + (q.marks ?? 0), 0) / Math.max(1, test.filter((q) => q.marks !== null).length) || 1;
    const marksByTopic = new Map<string, number>();
    let unseen = 0;
    let total = 0;
    for (const q of test) {
      const m = q.marks ?? fallback;
      total += m;
      let best = -1;
      let bestId = "";
      for (const t of model.topics) {
        const s = similarityToTopic(q.text, t, model.idf, undefined, options.embeddings?.[q.text] ?? null);
        if (s > best) {
          best = s;
          bestId = t.id;
        }
      }
      if (best < 0.2) unseen += m;
      else marksByTopic.set(bestId, (marksByTopic.get(bestId) ?? 0) + m);
    }

    // "Study" the top 30% of predicted topics (at least 3).
    const k = Math.min(model.topics.length, Math.max(3, Math.ceil(model.topics.length * 0.3)));
    const top = model.topics.slice(0, k);
    const covered = top.reduce((s, t) => s + (marksByTopic.get(t.id) ?? 0), 0);
    const allSeen = [...marksByTopic.values()].reduce((a, b) => a + b, 0);
    results.push({
      year,
      k,
      hits: top.filter((t) => marksByTopic.has(t.id)).length,
      marksCovered: total ? covered / total : 0,
      randomCovered: total ? (allSeen / total) * (k / model.topics.length) : 0,
      unseenShare: total ? unseen / total : 0,
      trainedOn: model.years,
      predicted: top.map((t) => ({ label: t.label, probability: t.probability, hit: marksByTopic.has(t.id) })),
    });
  }
  if (!results.length) return null;
  const mean = (f: (r: BacktestYear) => number) => results.reduce((s, r) => s + f(r), 0) / results.length;
  return {
    years: results,
    hitRate: mean((r) => r.hits / r.k),
    marksCovered: mean((r) => r.marksCovered),
    randomCovered: mean((r) => r.randomCovered),
  };
}
