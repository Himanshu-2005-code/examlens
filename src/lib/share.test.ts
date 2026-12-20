import { describe, expect, it } from "vitest";
import { readShared, shareUrl } from "./share";

describe("share links", () => {
  it("round-trips papers through the URL fragment", () => {
    const state = { course: "OS", syllabus: "Paging", papers: [{ name: "os-2024", year: 2024, text: "Q1. Explain paging. [5]" }] };
    const url = shareUrl(state, "https://example.test/");
    expect(url.startsWith("https://example.test/#s=")).toBe(true);
    expect(readShared(url.slice(url.indexOf("#")))).toEqual(state);
  });
  it("ignores other fragments and garbage", () => {
    expect(readShared("#top")).toBeNull();
    expect(readShared("#s=%%%not-valid")).toBeNull();
  });
});
