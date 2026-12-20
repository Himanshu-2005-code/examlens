import { describe, expect, it } from "vitest";
import { SAMPLE_PAPERS, SAMPLE_SYLLABUS } from "../../data/samples";
import { analyze } from "../analyze";
import { buildPlan } from "../plan";
import { detectYear } from "../split";
import { mapSyllabus } from "../syllabus";

const papers = SAMPLE_PAPERS.map((p, i) => ({ id: `p${i}`, name: p.name, year: detectYear(p.name, p.text)!, text: p.text }));
const analysis = analyze(papers);
const topicOf = (needle: RegExp) => analysis.topics.find((t) => t.questions.some((q) => needle.test(q.text)))!;

describe("analyze (sample DBMS papers)", () => {
  it("reads every paper and question", () => {
    expect(analysis.years).toEqual([2021, 2022, 2023, 2024, 2025]);
    expect(analysis.questions.length).toBeGreaterThan(55);
    expect(analysis.marksCoverage).toBe(1);
  });

  it("puts every year's ACID question in one topic", () => {
    const acid = topicOf(/ACID/);
    expect(acid.years).toEqual([2021, 2022, 2023, 2024, 2025]);
    expect(acid.questions.every((q) => /ACID|transaction/i.test(q.text))).toBe(true);
  });

  it("groups SQL questions despite different table names", () => {
    expect(topicOf(/SQL quer/).years.length).toBe(5);
  });

  it("ranks topics asked every year above one-off topics", () => {
    const er = analysis.topics.findIndex((t) => t.questions.some((q) => /ER diagram/.test(q.text)));
    const nosql = analysis.topics.findIndex((t) => t.questions.some((q) => /NoSQL/.test(q.text)));
    expect(er).toBeLessThan(nosql);
  });

  it("gives probabilities in (0, 1) that rise with frequency", () => {
    for (const t of analysis.topics) {
      expect(t.probability).toBeGreaterThan(0);
      expect(t.probability).toBeLessThan(1);
    }
    expect(topicOf(/ACID/).probability).toBeGreaterThan(topicOf(/NoSQL/).probability);
  });

  it("marks a topic seen only in the latest paper as new", () => {
    expect(topicOf(/NoSQL/).trend).toBe("new");
  });

  it("finds questions repeated across years", () => {
    expect(analysis.repeats.length).toBeGreaterThan(5);
    for (const r of analysis.repeats) expect(r.years.length).toBeGreaterThan(1);
  });
});

describe("mapSyllabus", () => {
  const units = mapSyllabus(SAMPLE_SYLLABUS, analysis);
  it("flags a unit never examined", () => {
    expect(units.find((u) => /Distributed/.test(u.text))?.status).toBe("never");
  });
  it("maps a broad unit to several topics", () => {
    expect(units.find((u) => /Normalization/.test(u.text))!.topics.length).toBeGreaterThan(1);
  });
});

describe("buildPlan", () => {
  const plan = buildPlan(analysis.topics, { days: 7, hoursPerDay: 4, start: new Date("2026-01-01") });
  it("never overfills a day", () => {
    for (const d of plan) expect(d.hours).toBeLessThanOrEqual(4.001);
  });
  it("ends with a mock paper and spaces out revision", () => {
    expect(plan.at(-1)!.items[0].kind).toBe("mock");
    expect(plan.some((d) => d.items.some((i) => i.kind === "revise"))).toBe(true);
  });
  it("schedules the top topic on day one", () => {
    expect(plan[0].items[0].topicId).toBe(analysis.topics[0].id);
  });
  it("copes with a single day", () => {
    const one = buildPlan(analysis.topics, { days: 1, hoursPerDay: 3 });
    expect(one).toHaveLength(1);
    expect(one[0].hours).toBeLessThanOrEqual(3.001);
  });
});
