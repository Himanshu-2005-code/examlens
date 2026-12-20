import { cosine, type SparseVector } from "./vectors";

/**
 * Average-linkage agglomerative clustering on cosine similarity.
 *
 * Starts with every item in its own cluster and repeatedly merges the two
 * clusters whose average pairwise similarity is highest, stopping when no
 * pair is above `threshold`. O(n^3) in the worst case, which is fine for the
 * few hundred questions a set of past papers contains.
 *
 * Returns clusters as arrays of item indices, largest first.
 */
export function agglomerate(
  vectors: SparseVector[],
  threshold: number,
  similarity: (i: number, j: number) => number = (i, j) => cosine(vectors[i], vectors[j]),
): number[][] {
  const n = vectors.length;
  if (n === 0) return [];

  // Pairwise similarity matrix.
  const sim: Float64Array[] = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const s = similarity(i, j);
      sim[i][j] = s;
      sim[j][i] = s;
    }
  }

  let clusters: number[][] = vectors.map((_, i) => [i]);
  // linkage[a][b] = sum of pairwise similarities between cluster a and b.
  let linkage: number[][] = clusters.map((_, a) => clusters.map((__, b) => (a === b ? 0 : sim[a][b])));

  for (;;) {
    let bestA = -1;
    let bestB = -1;
    let best = threshold;
    for (let a = 0; a < clusters.length; a++) {
      for (let b = a + 1; b < clusters.length; b++) {
        const avg = linkage[a][b] / (clusters[a].length * clusters[b].length);
        if (avg > best) {
          best = avg;
          bestA = a;
          bestB = b;
        }
      }
    }
    if (bestA < 0) break;

    // Merge B into A; linkage sums are additive.
    const merged = [...clusters[bestA], ...clusters[bestB]];
    const newRow = linkage[bestA].map((v, k) => v + linkage[bestB][k]);
    const keep = clusters.map((_, k) => k).filter((k) => k !== bestB);
    const nextClusters = keep.map((k) => (k === bestA ? merged : clusters[k]));
    const nextLinkage = keep.map((r) =>
      keep.map((c) => {
        if (r === c) return 0;
        if (r === bestA) return newRow[c];
        if (c === bestA) return newRow[r];
        return linkage[r][c];
      }),
    );
    clusters = nextClusters;
    linkage = nextLinkage;
  }

  return clusters
    .map((c) => [...c].sort((x, y) => x - y))
    .sort((x, y) => y.length - x.length || x[0] - y[0]);
}
