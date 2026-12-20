import { describe, expect, it } from "vitest";
import { agglomerate } from "../cluster";
import { features } from "../text";
import { cosine, tfidf } from "../vectors";

describe("tfidf + cosine", () => {
  it("gives unit vectors and identical texts similarity 1", () => {
    const { vectors } = tfidf([features("deadlock avoidance banker"), features("deadlock avoidance banker"), features("tcp handshake")]);
    expect(cosine(vectors[0], vectors[1])).toBeCloseTo(1);
    expect(cosine(vectors[0], vectors[2])).toBe(0);
  });
});

describe("agglomerate", () => {
  it("groups questions by topic", () => {
    const texts = [
      "Explain the banker's algorithm for deadlock avoidance",
      "Explain deadlock avoidance using the banker's algorithm with an example",
      "Explain the TCP three way handshake",
      "Describe TCP connection setup with the three way handshake",
      "Compare paging and segmentation",
    ];
    const { vectors } = tfidf(texts.map(features));
    const clusters = agglomerate(vectors, 0.2);
    const sets = clusters.map((c) => c.join(","));
    expect(sets).toContain("0,1");
    expect(sets).toContain("2,3");
    expect(sets).toContain("4");
  });
  it("handles empty input", () => {
    expect(agglomerate([], 0.2)).toEqual([]);
  });
});
