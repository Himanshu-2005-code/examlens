import { describe, expect, it } from "vitest";
import { analyze } from "../analyze";
import { searchQuestions } from "../search";
import { hybrid, semanticScore } from "../vectors";

const papers = [
  { id: "a", name: "2022", year: 2022, text: "Q1. Explain the ACID properties of a transaction. [5]\nQ2. Draw an ER diagram for a library. [8]\nQ3. Explain two phase locking. [6]" },
  { id: "b", name: "2023", year: 2023, text: "Q1. State the ACID properties with an example. [4]\nQ2. Design an ER diagram for a hospital. [8]\nQ3. Explain deadlock prevention. [5]" },
];

describe("search", () => {
  it("finds past questions by keyword without AI", () => {
    const a = analyze(papers);
    const hits = searchQuestions("acid properties", a);
    expect(hits.length).toBe(2);
    expect(hits.every((h) => /ACID/.test(h.question.text))).toBe(true);
    expect(hits[0].topic).not.toBeNull();
    expect(hits[0].match).toBe("best");
  });

  it("adds the rest of the matched topic, marked as same topic", () => {
    const a = analyze(papers);
    const emb: Record<string, number[]> = {};
    for (const q of a.questions) emb[q.text] = /ACID/.test(q.text) ? [1, 0] : [0, 1];
    // Only the 2023 wording is close to the query; its 2022 twin comes in through the topic.
    emb[a.questions.find((q) => q.year === 2022 && /ACID/.test(q.text))!.text] = [0.3, 0.95];
    const hits = searchQuestions("all or nothing money transfer", a, [1, 0], emb);
    expect(hits.filter((h) => h.match !== "topic").every((h) => /ACID/.test(h.question.text))).toBe(true);
    expect(hits.some((h) => h.match === "topic" && /ACID/.test(h.question.text))).toBe(true);
  });

  it("returns nothing for an empty query", () => {
    expect(searchQuestions("  ", analyze(papers))).toEqual([]);
  });

  it("uses meaning vectors when given", () => {
    const a = analyze(papers);
    const emb: Record<string, number[]> = {};
    for (const q of a.questions) emb[q.text] = /lock|deadlock/i.test(q.text) ? [1, 0] : [0, 1];
    const hits = searchQuestions("stop transactions clashing", a, [1, 0], emb);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((h) => /lock/i.test(h.question.text))).toBe(true);
  });
});

describe("hybrid similarity", () => {
  it("falls back to keyword score without embeddings", () => {
    expect(hybrid(0.4, null)).toBe(0.4);
  });
  it("maps unrelated-meaning scores to zero and identical to one", () => {
    expect(semanticScore(0.1)).toBe(0);
    expect(semanticScore(1)).toBe(1);
  });
  it("groups paraphrases that share no keywords when AI is on", () => {
    const p = [
      { id: "a", name: "2022", year: 2022, text: "Q1. Explain atomicity and durability guarantees. [5]" },
      { id: "b", name: "2023", year: 2023, text: "Q1. What makes a bank transfer all-or-nothing? [5]" },
    ];
    const plain = analyze(p);
    expect(plain.topics.length).toBe(2);
    const emb: Record<string, number[]> = {};
    for (const q of plain.questions) emb[q.text] = [0.6, 0.8];
    const smart = analyze(p, { embeddings: emb });
    expect(smart.semantic).toBe(true);
    expect(smart.topics.length).toBe(1);
    expect(smart.topics[0].semCentroid).not.toBeNull();
  });
});
