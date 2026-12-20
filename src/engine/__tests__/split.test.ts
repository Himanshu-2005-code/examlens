import { describe, expect, it } from "vitest";
import { detectYear, extractMarks, splitQuestions } from "../split";

describe("extractMarks", () => {
  it.each([
    ["Explain BCNF. [5]", 5],
    ["Explain BCNF (6 marks)", 6],
    ["Explain BCNF 4M", 4],
    ["Write short notes on any two (2x5)", 10],
    ["Explain BCNF.", null],
  ])("reads marks from %s", (text, marks) => {
    expect(extractMarks(text).marks).toBe(marks);
  });
  it("strips the marks from the text", () => {
    expect(extractMarks("Explain BCNF. [5]").text).toBe("Explain BCNF.");
  });
});

describe("detectYear", () => {
  it("prefers the file name, then the header", () => {
    expect(detectYear("os-2023.pdf", "Exam 2019")).toBe(2023);
    expect(detectYear("paper.pdf", "End Semester Exam, May 2022\nQ1.")).toBe(2022);
    expect(detectYear("paper.pdf", "Q1. Explain paging.")).toBeNull();
  });
});

describe("splitQuestions", () => {
  const paper = {
    id: "p",
    name: "x",
    year: 2024,
    text: `End Semester 2024   Max. Marks: 40
Section A
Q1. (a) Explain paging with a diagram. [5]
(b) Compare paging and segmentation. [3]
Q2. Explain the banker's algorithm for deadlock avoidance. [8]
OR
Q3. Consider the following page reference string.
(a) Find page faults for FIFO. [4]
(b) Find page faults for LRU. [4]`,
  };
  const qs = splitQuestions(paper);

  it("finds main questions and sub-parts", () => {
    expect(qs.map((q) => q.label)).toEqual(["Q1(a)", "Q1(b)", "Q2", "Q3(a)", "Q3(b)"]);
  });
  it("reads marks", () => {
    expect(qs.map((q) => q.marks)).toEqual([5, 3, 8, 4, 4]);
  });
  it("carries a lead-in into short sub-parts", () => {
    expect(qs[3].text).toMatch(/page reference string/);
    expect(qs[3].text).toMatch(/FIFO/);
  });
  it("handles inline sub-parts on one line", () => {
    const inline = splitQuestions({ ...paper, text: "Q1. (a) Explain TCP. [4] (b) Explain UDP. [4]" });
    expect(inline.map((q) => q.label)).toEqual(["Q1(a)", "Q1(b)"]);
  });
});
