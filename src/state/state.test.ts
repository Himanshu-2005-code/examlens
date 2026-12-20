import { beforeEach, describe, expect, it } from "vitest";

// A tiny in-memory localStorage for Node.
const mem = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
  },
});

const { blankCourse, loadState, parseBackup, sessionKey, isoDate } = await import("./store");
const { timer, secondsLeft } = await import("./focusTimer");

beforeEach(() => mem.clear());

describe("loadState", () => {
  it("starts empty", () => {
    expect(loadState()).toMatchObject({ courses: [], activeId: null });
  });
  it("upgrades version-1 data into one course", () => {
    mem.set("examlens.papers", JSON.stringify([{ id: "p", name: "os-2024", year: 2024, text: "Q1. Explain paging. [5]" }]));
    mem.set("examlens.course", JSON.stringify("Operating Systems"));
    mem.set("examlens.confidence", JSON.stringify({ Paging: "shaky" }));
    const s = loadState();
    expect(s.courses).toHaveLength(1);
    expect(s.courses[0]).toMatchObject({ name: "Operating Systems", confidence: { Paging: "shaky" } });
    expect(s.activeId).toBe(s.courses[0].id);
  });
  it("fills fields added in later versions", () => {
    mem.set("examlens.v2", JSON.stringify({ courses: [{ id: "c1", name: "X", papers: [] }], activeId: "c1", settings: {} }));
    const c = loadState().courses[0];
    expect(c.notes).toEqual({});
    expect(c.attempts).toEqual([]);
    expect(loadState().settings.focusMinutes).toBe(25);
  });
  it("survives corrupt storage", () => {
    mem.set("examlens.v2", "{not json");
    expect(loadState().courses).toEqual([]);
  });
});

describe("parseBackup", () => {
  it("accepts a backup and rejects anything else", () => {
    const c = blankCourse("DBMS");
    const parsed = parseBackup(JSON.stringify({ app: "examlens", courses: [c], activeId: c.id, settings: { theme: "dark" } }));
    expect(parsed?.courses[0].name).toBe("DBMS");
    expect(parsed?.settings.theme).toBe("dark");
    expect(parseBackup("[]")).toBeNull();
    expect(parseBackup("hello")).toBeNull();
    expect(parseBackup(JSON.stringify({ courses: [{ nope: 1 }] }))?.courses).toEqual([]);
  });
});

describe("sessionKey", () => {
  it("is stable for the same day and topic", () => {
    const d = { date: new Date(2026, 0, 5) };
    expect(sessionKey(d, { label: "Paging", kind: "learn" })).toBe(`${isoDate(new Date(2026, 0, 5))}|learn|Paging`);
    expect(sessionKey(d, { label: "Paging", kind: "learn" })).not.toBe(sessionKey(d, { label: "Paging", kind: "revise" }));
  });
});

describe("focus timer", () => {
  const lengths = { focus: 25, break: 5 };
  it("counts down, pauses and finishes into a break", () => {
    timer.reset("focus", lengths);
    timer.start(0);
    expect(timer.check(10 * 60_000, lengths)).toBeNull();
    timer.pause(10 * 60_000);
    timer.start(100 * 60_000);
    const finished = timer.check(115 * 60_000, lengths);
    expect(finished?.mode).toBe("focus");
    expect(secondsLeft({ ...finished!, running: false, left: 0 }, 0)).toBe(0);
    expect(JSON.parse(mem.get("examlens.timer")!).mode).toBe("break");
  });
});
