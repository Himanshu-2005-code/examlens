import { describe, expect, it } from "vitest";
import { buildSurfaceMap, features, stem, stripSchemas, tokenize } from "../text";

describe("stem", () => {
  it("joins common variants of one word", () => {
    expect(stem("normalization")).toBe(stem("normalize"));
    expect(stem("normalized")).toBe(stem("normalize"));
    expect(stem("indexes")).toBe(stem("indexing"));
    expect(stem("queries")).toBe(stem("query"));
  });
  it("leaves short words alone", () => {
    expect(stem("sql")).toBe("sql");
  });
});

describe("tokenize", () => {
  it("drops instruction words, stopwords and numbers", () => {
    expect(tokenize("Explain the ACID properties with a suitable example. [5]")).toEqual(["acid", stem("properties")]);
  });
  it("removes inline schemas and FD notation", () => {
    expect(stripSchemas("for Employee(eid, name, salary) and A->BC")).not.toMatch(/eid|BC/);
  });
});

describe("features", () => {
  it("adds adjacent bigrams", () => {
    expect(features("foreign key constraint")).toContain(`${stem("foreign")}_${stem("key")}`);
  });
});

describe("buildSurfaceMap", () => {
  it("maps a stem to its shortest common surface form", () => {
    const map = buildSurfaceMap(["query optimization", "SQL queries", "query plans"]);
    expect(map.get(stem("queries"))).toBe("query");
  });
});
