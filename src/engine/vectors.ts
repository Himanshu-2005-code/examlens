/** Sparse TF-IDF vectors and cosine similarity. */

export type SparseVector = Map<string, number>;

export interface TfIdfModel {
  idf: Map<string, number>;
  vectors: SparseVector[];
}

/**
 * Build L2-normalised TF-IDF vectors with sub-linear term frequency
 * (1 + log tf) and smoothed IDF (log((1 + n) / (1 + df)) + 1).
 */
export function tfidf(documents: string[][]): TfIdfModel {
  const n = documents.length;
  const df = new Map<string, number>();
  for (const doc of documents) {
    for (const term of new Set(doc)) df.set(term, (df.get(term) ?? 0) + 1);
  }
  const idf = new Map<string, number>();
  for (const [term, d] of df) idf.set(term, Math.log((1 + n) / (1 + d)) + 1);

  const vectors = documents.map((doc) => {
    const tf = new Map<string, number>();
    for (const term of doc) tf.set(term, (tf.get(term) ?? 0) + 1);
    const vec: SparseVector = new Map();
    let norm = 0;
    for (const [term, count] of tf) {
      // Bigrams carry more topic signal than single words.
      // Terms seen in only one question cannot link it to any other; they
      // only dilute its similarity, so they are damped.
      const rare = (df.get(term) ?? 0) <= 1 && n > 1 ? 0.35 : 1;
      const weight = (1 + Math.log(count)) * (idf.get(term) ?? 0) * (term.includes("_") ? 1.3 : 1) * rare;
      vec.set(term, weight);
      norm += weight * weight;
    }
    norm = Math.sqrt(norm) || 1;
    for (const [term, w] of vec) vec.set(term, w / norm);
    return vec;
  });
  return { idf, vectors };
}

/** Cosine similarity of two L2-normalised sparse vectors. */
export function cosine(a: SparseVector, b: SparseVector): number {
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  let dot = 0;
  for (const [term, w] of small) {
    const other = large.get(term);
    if (other !== undefined) dot += w * other;
  }
  return dot;
}

/** Mean of vectors, re-normalised: the centroid of a cluster. */
export function centroid(vectors: SparseVector[]): SparseVector {
  const sum: SparseVector = new Map();
  for (const v of vectors) for (const [t, w] of v) sum.set(t, (sum.get(t) ?? 0) + w);
  let norm = 0;
  for (const w of sum.values()) norm += w * w;
  norm = Math.sqrt(norm) || 1;
  for (const [t, w] of sum) sum.set(t, w / norm);
  return sum;
}
