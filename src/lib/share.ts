import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";
import type { Paper } from "../engine/split";

export interface SharedState {
  course: string;
  papers: Array<Pick<Paper, "name" | "year" | "text">>;
  syllabus: string;
}

const PREFIX = "#s=";

/**
 * Encode the papers into the URL fragment. The fragment is never sent to a
 * server, so sharing keeps the "nothing is uploaded" promise.
 */
export function shareUrl(state: SharedState, base = `${location.origin}${location.pathname}`): string {
  const payload = { v: 1, c: state.course, s: state.syllabus, p: state.papers.map((p) => [p.name, p.year, p.text]) };
  return base + PREFIX + compressToEncodedURIComponent(JSON.stringify(payload));
}

export function readShared(hash: string): SharedState | null {
  if (!hash.startsWith(PREFIX)) return null;
  try {
    const json = decompressFromEncodedURIComponent(hash.slice(PREFIX.length));
    if (!json) return null;
    const data = JSON.parse(json) as { v: number; c: string; s: string; p: Array<[string, number, string]> };
    if (data.v !== 1 || !Array.isArray(data.p)) return null;
    return {
      course: String(data.c ?? ""),
      syllabus: String(data.s ?? ""),
      papers: data.p
        .filter((x) => Array.isArray(x) && typeof x[2] === "string")
        .map(([name, year, text]) => ({ name: String(name), year: Number(year) || new Date().getFullYear(), text })),
    };
  } catch {
    return null;
  }
}
