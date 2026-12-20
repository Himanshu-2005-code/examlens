import { describe, expect, it } from "vitest";
import { SAMPLE_PAPERS } from "../../data/samples";
import { analyze, cycleOf } from "../analyze";
import { backtest } from "../backtest";
import { bloomLevel, questionType } from "../classify";
import { buildMockPaper } from "../mockPaper";
import { buildPlan } from "../plan";
import { detectYear } from "../split";
import { toIcs } from "../../lib/export";

const papers = SAMPLE_PAPERS.map((p, i) => ({ id: `p${i}`, name: p.name, year: detectYear(p.name, p.text)!, text: p.text }));
const analysis = analyze(papers);

describe("cycleOf", () => {
  it("spots an every-other-year topic that is due", () => {
    expect(cycleOf([false, true, false, true, false])).toEqual({ due: true, cycle: 2 });
  });
  it("does not call a topic due off-cycle or without a cycle", () => {
    expect(cycleOf([true, false, true, false, true]).due).toBe(false);
    expect(cycleOf([true, true, false, true, false]).cycle).toBeNull();
    expect(cycleOf([false, false, false, false, true]).cycle).toBeNull();
  });
  it("flags the sample's trigger question, asked in 2022 and 2024", () => {
    const t = analysis.topics.find((x) => x.questions.some((q) => /trigger/i.test(q.text)))!;
    expect(t.due).toBe(true);
    expect(t.probability).toBeGreaterThanOrEqual(0.6);
  });
});

describe("backtest", () => {
  const bt = backtest(papers)!;
  it("tests the last three years using only earlier papers", () => {
    expect(bt.years.map((y) => y.year)).toEqual([2023, 2024, 2025]);
    expect(bt.years[0].trainedOn).toEqual([2021, 2022]);
    expect(bt.years[2].trainedOn).toEqual([2021, 2022, 2023, 2024]);
  });
  it("beats picking topics at random on the sample", () => {
    expect(bt.marksCovered).toBeGreaterThan(bt.randomCovered);
    for (const y of bt.years) expect(y.marksCovered).toBeLessThanOrEqual(1);
  });
  it("needs at least three years", () => {
    expect(backtest(papers.slice(0, 2))).toBeNull();
  });
});

describe("classify", () => {
  it.each([
    ["Write SQL queries to find the top 3 customers", "code"],
    ["Insert keys 5, 15, 25, 35 into a B+ tree", "numerical"],
    ["Draw an ER diagram for a library", "diagram"],
    ["Explain the ACID properties", "theory"],
  ])("%s → %s", (text, type) => expect(questionType(text)).toBe(type));
  it.each([
    ["Define a primary key", "remember"],
    ["Explain two-phase locking", "understand"],
    ["Compute the closure of {A}", "apply"],
    ["Compare paging and segmentation", "analyze"],
    ["Justify the use of indexing", "evaluate"],
    ["Design an ER diagram for a hospital", "create"],
  ])("%s → %s", (text, level) => expect(bloomLevel(text)).toBe(level));
});

describe("buildMockPaper", () => {
  const mock = buildMockPaper(analysis)!;
  it("copies the latest paper's layout and marks", () => {
    const latest = analysis.questions.filter((q) => q.year === 2025);
    expect(mock.questions.map((q) => q.label)).toEqual(latest.map((q) => q.label));
    expect(mock.totalMarks).toBe(latest.reduce((s, q) => s + (q.marks ?? 0), 0));
  });
  it("does not repeat a topic", () => {
    expect(new Set(mock.questions.map((q) => q.topicId)).size).toBe(mock.questions.length);
  });
});

describe("plan confidence", () => {
  it("gives a topic marked don't-know more time than one marked known", () => {
    const t = analysis.topics[3];
    const hours = (c: "know" | "dont") =>
      buildPlan(analysis.topics, { days: 10, hoursPerDay: 4, confidence: { [t.label]: c } })
        .flatMap((d) => d.items)
        .filter((i) => i.topicId === t.id)
        .reduce((s, i) => s + i.hours, 0);
    expect(hours("dont")).toBeGreaterThan(hours("know"));
  });
});

describe("toIcs", () => {
  it("writes one all-day event per study day", () => {
    const plan = buildPlan(analysis.topics, { days: 3, hoursPerDay: 2, start: new Date(2026, 0, 5) });
    const ics = toIcs(plan, "DBMS", new Date(2026, 0, 1));
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(ics).toContain("DTSTART;VALUE=DATE:20260105");
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
  });
});
