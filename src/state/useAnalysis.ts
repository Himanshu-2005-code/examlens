import { useEffect, useState } from "react";
import type { Analysis } from "../engine/analyze";
import type { BacktestResult } from "../engine/backtest";
import { runAnalysis } from "../lib/runAnalysis";
import { STRICTNESS, type Course } from "./store";

export interface AnalysisState {
  analysis: Analysis | null;
  backtest: BacktestResult | null;
  ms: number;
  busy: boolean;
  error: string;
}

const cache = new Map<string, { analysis: Analysis; backtest: BacktestResult | null; ms: number }>();

/** A cheap fingerprint of everything the analysis depends on. */
function keyOf(course: Course): string {
  let h = 0;
  const s = course.papers.map((p) => `${p.year}|${p.text}`).join("\u0000") + course.strictness;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return `${course.id}:${course.papers.length}:${h}`;
}

/** Analyse a course's papers in the background; results are cached per version. */
export function useAnalysis(course: Course | null): AnalysisState {
  const key = course && course.papers.length ? keyOf(course) : "";
  const hit = key ? cache.get(key) : undefined;
  const [state, setState] = useState<{ key: string; busy: boolean; error: string }>({ key: "", busy: false, error: "" });

  useEffect(() => {
    if (!course || !key || cache.has(key)) return;
    let alive = true;
    queueMicrotask(() => alive && setState({ key, busy: true, error: "" }));
    runAnalysis(course.papers, { topicThreshold: STRICTNESS[course.strictness] })
      .then((r) => {
        cache.set(key, r);
        if (alive) setState({ key, busy: false, error: r.analysis.questions.length ? "" : "no-questions" });
      })
      .catch((e: unknown) => alive && setState({ key, busy: false, error: e instanceof Error ? e.message : "Analysis failed" }));
    return () => {
      alive = false;
    };
    // The key captures every input that matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (hit) {
    return {
      analysis: hit.analysis.questions.length ? hit.analysis : null,
      backtest: hit.backtest,
      ms: hit.ms,
      busy: false,
      error: hit.analysis.questions.length ? "" : "no-questions",
    };
  }
  return { analysis: null, backtest: null, ms: 0, busy: Boolean(key) && (state.key !== key || state.busy), error: state.key === key ? state.error : "" };
}
