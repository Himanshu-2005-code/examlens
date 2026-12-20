import { agglomerate } from "./cluster";
import { splitQuestions, type Paper, type Question } from "./split";
import { buildSurfaceMap, features } from "./text";
import { centroid, cosine, dot, hybrid, meanDense, tfidf, type Dense, type SparseVector } from "./vectors";

export interface Occurrence {
  year: number;
  label: string;
  marks: number | null;
  text: string;
  questionId: string;
}

export interface RepeatGroup {
  /** The most recent wording of the repeated question. */
  text: string;
  occurrences: Occurrence[];
  years: number[];
}

export interface Topic {
  id: string;
  label: string;
  keywords: string[];
  questions: Question[];
  /** Years (sorted) in which this topic appeared at least once. */
  years: number[];
  /** Marks this topic carried in each paper year (0 if absent or unknown). */
  marksByYear: Record<number, number>;
  totalMarks: number;
  /** Share of papers in which the topic appeared, 0..1. */
  coverage: number;
  /** Recency-weighted probability the topic appears in the next paper, 0..1. */
  probability: number;
  /** probability × average marks when it appears. */
  expectedMarks: number;
  trend: "rising" | "steady" | "fading" | "new";
  /** Asked at a regular gap of 2+ papers, and the next paper is on that cycle. */
  due: boolean;
  /** The regular gap, in papers, if there is one. */
  cycle: number | null;
  repeats: RepeatGroup[];
  centroid: SparseVector;
  /** Mean sentence embedding of the topic's questions, when AI is on. */
  semCentroid: Dense | null;
}

export interface Analysis {
  papers: Paper[];
  years: number[];
  questions: Question[];
  topics: Topic[];
  repeats: RepeatGroup[];
  /** Average total marks per paper, from questions whose marks were found. */
  marksPerPaper: number;
  /** Share of questions whose marks could be read. */
  marksCoverage: number;
  idf: Map<string, number>;
  /** True when the on-device AI model's embeddings were used. */
  semantic: boolean;
}

export interface AnalyzeOptions {
  /** Cosine threshold for grouping questions into a topic. */
  topicThreshold?: number;
  /** Cosine threshold for calling two questions "the same question". */
  repeatThreshold?: number;
  /** How much each older year counts relative to the next newer one. */
  decay?: number;
  /** Sentence embeddings keyed by question text (from the on-device AI model). */
  embeddings?: Record<string, Dense>;
}

const DEFAULTS: Required<Omit<AnalyzeOptions, "embeddings">> = {
  topicThreshold: 0.18,
  repeatThreshold: 0.5,
  decay: 0.75,
};

/** Human label for a cluster from its centroid's strongest features. */
export function labelFor(
  memberFeatures: string[][],
  idf: Map<string, number>,
  surface: Map<string, string>,
): { label: string; keywords: string[] } {
  // Score = how many members share the term × how distinctive it is overall.
  const shared = new Map<string, number>();
  for (const doc of memberFeatures) for (const t of new Set(doc)) shared.set(t, (shared.get(t) ?? 0) + 1);
  const ranked = [...shared.entries()]
    .map(([t, c]) => [t, c * (idf.get(t) ?? 1) * (t.includes("_") ? 1.15 : 1)] as [string, number])
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const show = (term: string) =>
    term
      .split("_")
      .map((s) => surface.get(s) ?? s)
      .join(" ");

  const topUni = ranked.find(([t]) => !t.includes("_"));
  const topBi = ranked.find(([t]) => t.includes("_"));
  const parts: string[] = [];
  const used = new Set<string>();
  if (topBi && topUni && topBi[1] >= topUni[1] * 0.55) {
    parts.push(show(topBi[0]));
    topBi[0].split("_").forEach((s) => used.add(s));
  }
  for (const [term] of ranked) {
    if (parts.length >= 2) break;
    if (term.includes("_") || used.has(term)) continue;
    parts.push(show(term));
    used.add(term);
  }
  const keywords = ranked
    .filter(([t]) => !t.includes("_"))
    .slice(0, 6)
    .map(([t]) => show(t));
  const label = parts
    .join(" · ")
    .replace(/(^|[\s·])([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase())
    .replace(/\b(Sql|Nosql|Cap|Dbms|Er|Acid|Bcnf|Nf|Cpu|Os|Tcp|Ip|Udp|Dns|Http|Api|Ml|Ai|Cnn|Rnn|Svm|Pca|Dfa|Nfa|Cfg)\b/g, (w) => w.toUpperCase());
  return { label: label || "Miscellaneous", keywords };
}

function recencyProbability(appeared: boolean[], decay: number): number {
  // appeared is ordered oldest → newest. Beta(1,1) prior, exponential decay.
  let hit = 0;
  let total = 0;
  const n = appeared.length;
  appeared.forEach((a, i) => {
    const w = Math.pow(decay, n - 1 - i);
    total += w;
    if (a) hit += w;
  });
  return (hit + 1) / (total + 2);
}

function trendOf(appeared: boolean[]): Topic["trend"] {
  const n = appeared.length;
  const count = appeared.filter(Boolean).length;
  if (count === 1 && appeared[n - 1] && n > 1) return "new";
  if (n < 3) return "steady";
  const half = Math.floor(n / 2);
  const older = appeared.slice(0, half).filter(Boolean).length / half;
  const newer = appeared.slice(n - half).filter(Boolean).length / half;
  if (newer - older >= 0.34) return "rising";
  if (older - newer >= 0.34) return "fading";
  return "steady";
}

/**
 * Detect topics asked at a fixed gap of 2+ papers (e.g. every other year)
 * and whether the next paper falls on that cycle.
 */
export function cycleOf(appeared: boolean[]): { due: boolean; cycle: number | null } {
  const idx = appeared.flatMap((a, i) => (a ? [i] : []));
  if (idx.length < 2) return { due: false, cycle: null };
  const gaps = idx.slice(1).map((v, i) => v - idx[i]);
  const g = gaps[0];
  if (g < 2 || gaps.some((x) => x !== g)) return { due: false, cycle: null };
  return { due: appeared.length - idx[idx.length - 1] === g, cycle: g };
}

function findRepeats(
  qs: Question[],
  vecs: SparseVector[],
  threshold: number,
  embs: Array<Dense | null>,
): RepeatGroup[] {
  const groups = agglomerate(vecs, threshold, (i, j) => {
    const a = embs[i];
    const b = embs[j];
    return hybrid(cosine(vecs[i], vecs[j]), a && b ? dot(a, b) : null);
  });
  const out: RepeatGroup[] = [];
  for (const g of groups) {
    const years = [...new Set(g.map((i) => qs[i].year))].sort((a, b) => a - b);
    if (years.length < 2) continue;
    const occurrences = g
      .map((i) => ({
        year: qs[i].year,
        label: qs[i].label,
        marks: qs[i].marks,
        text: qs[i].text,
        questionId: qs[i].id,
      }))
      .sort((a, b) => b.year - a.year);
    // Representative wording: the member closest to the group's centre.
    const center = centroid(g.map((i) => vecs[i]));
    const rep = g.reduce((best, i) => (cosine(vecs[i], center) > cosine(vecs[best], center) ? i : best), g[0]);
    out.push({ text: qs[rep].text, occurrences, years });
  }
  return out;
}

/** Full pipeline: papers → questions → topics, repeats and predictions. */
export function analyze(papers: Paper[], options: AnalyzeOptions = {}): Analysis {
  const opts = { ...DEFAULTS, ...options };
  const questions = papers.flatMap(splitQuestions);
  const years = [...new Set(papers.map((p) => p.year))].sort((a, b) => a - b);
  const papersPerYear = new Map<number, number>();
  for (const p of papers) papersPerYear.set(p.year, (papersPerYear.get(p.year) ?? 0) + 1);

  const docs = questions.map((q) => features(q.text));
  const { idf, vectors } = tfidf(docs);
  const surface = buildSurfaceMap(questions.map((q) => q.text));

  const withMarks = questions.filter((q) => q.marks !== null);
  const marksCoverage = questions.length ? withMarks.length / questions.length : 0;
  const marksPerPaper = papers.length
    ? withMarks.reduce((s, q) => s + (q.marks ?? 0), 0) / papers.length
    : 0;
  // When a question's marks are unknown, assume the paper's average.
  const fallbackMarks = withMarks.length ? withMarks.reduce((s, q) => s + (q.marks ?? 0), 0) / withMarks.length : 1;

  const embs: Array<Dense | null> = questions.map((q) => options.embeddings?.[q.text] ?? null);
  const semantic = embs.length > 0 && embs.every(Boolean);
  const clusters = agglomerate(vectors, opts.topicThreshold, (i, j) =>
    hybrid(cosine(vectors[i], vectors[j]), semantic ? dot(embs[i]!, embs[j]!) : null),
  );
  const topics: Topic[] = clusters.map((idxs, k) => {
    const qs = idxs.map((i) => questions[i]);
    const vecs = idxs.map((i) => vectors[i]);
    const center = centroid(vecs);
    const { label, keywords } = labelFor(
      idxs.map((i) => docs[i]),
      idf,
      surface,
    );

    const marksByYear: Record<number, number> = {};
    for (const y of years) marksByYear[y] = 0;
    for (const q of qs) marksByYear[q.year] += (q.marks ?? fallbackMarks) / (papersPerYear.get(q.year) ?? 1);
    const appeared = years.map((y) => qs.some((q) => q.year === y));
    const topicYears = years.filter((_, i) => appeared[i]);
    const totalMarks = Object.values(marksByYear).reduce((a, b) => a + b, 0);
    const avgWhenPresent = topicYears.length ? totalMarks / topicYears.length : 0;
    const { due, cycle } = cycleOf(appeared);
    // A topic on a regular cycle is likelier than recency alone suggests.
    const probability = due ? Math.max(recencyProbability(appeared, opts.decay), 0.6) : recencyProbability(appeared, opts.decay);

    return {
      id: `t${k}`,
      label,
      keywords,
      questions: [...qs].sort((a, b) => b.year - a.year || a.label.localeCompare(b.label)),
      years: topicYears,
      marksByYear,
      totalMarks,
      coverage: years.length ? topicYears.length / years.length : 0,
      probability,
      expectedMarks: probability * avgWhenPresent,
      trend: trendOf(appeared),
      due,
      cycle,
      repeats: findRepeats(qs, vecs, opts.repeatThreshold, semantic ? idxs.map((i) => embs[i]) : idxs.map(() => null)),
      centroid: center,
      semCentroid: semantic ? meanDense(idxs.map((i) => embs[i]!)) : null,
    };
  });

  topics.sort((a, b) => b.expectedMarks - a.expectedMarks || b.years.length - a.years.length);
  topics.forEach((t, i) => (t.id = `t${i}`));

  const repeats = topics
    .flatMap((t) => t.repeats)
    .sort((a, b) => b.years.length - a.years.length || b.years[b.years.length - 1] - a.years[a.years.length - 1]);

  return { papers, years, questions, topics, repeats, marksPerPaper, marksCoverage, idf, semantic };
}

/** Similarity between an arbitrary piece of text and a topic. */
export function similarityToTopic(
  text: string,
  topic: Topic,
  idf: Map<string, number>,
  ignore: Set<string> = new Set(),
  textEmbedding: Dense | null = null,
): number {
  const sem = textEmbedding && topic.semCentroid ? dot(textEmbedding, topic.semCentroid) : null;
  return hybrid(lexicalToTopic(text, topic, idf, ignore), sem);
}

function lexicalToTopic(text: string, topic: Topic, idf: Map<string, number>, ignore: Set<string>): number {
  const maxIdf = Math.max(1, ...idf.values());
  const vec: SparseVector = new Map();
  let norm = 0;
  for (const term of features(text)) {
    if (ignore.has(term)) continue;
    const w = (idf.get(term) ?? maxIdf) * (term.includes("_") ? 1.3 : 1);
    vec.set(term, (vec.get(term) ?? 0) + w);
  }
  for (const w of vec.values()) norm += w * w;
  norm = Math.sqrt(norm) || 1;
  for (const [t, w] of vec) vec.set(t, w / norm);
  if (ignore.size === 0) return cosine(vec, topic.centroid);
  const center: SparseVector = new Map([...topic.centroid].filter(([t]) => !ignore.has(t)));
  let cn = 0;
  for (const w of center.values()) cn += w * w;
  cn = Math.sqrt(cn) || 1;
  for (const [t, w] of center) center.set(t, w / cn);
  return cosine(vec, center);
}
