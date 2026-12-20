import { describe, expect, it } from "vitest";
import { markAnswer } from "../marking";

describe("markAnswer", () => {
  const points = ["atomicity", "consistency", "isolation", "durability"];
  it("finds key points by word stem", () => {
    const r = markAnswer("Atomic transactions are consistent and isolated, and durability means they survive crashes.", points, 4);
    expect(r.checks.filter((c) => c.found).map((c) => c.point)).toEqual(["isolation", "durability"]);
    const r2 = markAnswer("Atomicity, consistency, isolation and durability.", points, 4);
    expect(r2.coverage).toBe(1);
  });
  it("gives nothing for an empty answer and scales with length", () => {
    expect(markAnswer("", points, 4).suggested).toBe(0);
    const short = markAnswer("atomicity consistency isolation durability", points, 10);
    const long = markAnswer(`atomicity consistency isolation durability ${"explained in detail ".repeat(100)}`, points, 10);
    expect(long.suggested).toBeGreaterThan(short.suggested);
    expect(long.suggested).toBeLessThanOrEqual(10);
  });
});
