import { useEffect, useState } from "react";
import type { Analysis } from "../engine/analyze";
import type { BacktestResult } from "../engine/backtest";
import { embed, setRefining } from "../lib/ai";
import { runAnalysis } from "../lib/runAnalysis";
import { STRICTNESS, type Course } from "./store";

export interface AnalysisState {
  analysis: Analysis | null;
  backtest: BacktestResult | null;
  ms: number;
  busy: boolean;
  error: string;
  /** The on-device AI is refining this result in the background. */
  refining: boolean;
}

type Entry = { analysis: Analysis; backtest: BacktestResult | null; ms: number };
const cache = new Map<string, Entry>();

/** A cheap fingerprint of everything the analysis depends on. */
function keyOf(course: Course): string {
  let h = 0;
  const s = course.papers.map((p) => `${p.year}|${p.text}`).join("\u0000") + course.strictness;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return `${course.id}:${course.papers.length}:${h}`;
}

/**
 * Analyse a course's papers in the background, in two passes:
 * 1. keyword (TF-IDF) matching, which is instant and works offline;
 * 2. if AI is on, the same analysis with meaning vectors from the on-device
 *    model, which replaces pass 1 when ready. If the model can't load, pass 1 stays.
 * Results are cached per version of the papers.
 */
export function useAnalysis(course: Course | null, ai = true): AnalysisState {
  const key = course && course.papers.length ? keyOf(course) : "";
  const aiKey = key + ":ai";
  const [state, setState] = useState<{ key: string; busy: boolean; error: string; refining: boolean; tick: number }>({
    key: "",
    busy: false,
    error: "",
    refining: false,
    tick: 0,
  });

  useEffect(() => {
    if (!course || !key) return;
    let alive = true;
    const options = { topicThreshold: STRICTNESS[course.strictness] };
    const refine = async (base: Entry) => {
      if (!ai || cache.has(aiKey) || !base.analysis.questions.length) return;
      if (alive) setState((s) => ({ ...s, key, refining: true }));
      setRefining(1);
      const embeddings = await embed(base.analysis.questions.map((q) => q.text));
      if (embeddings) {
        try {
          const r = await runAnalysis(course.papers, { ...options, embeddings });
          cache.set(aiKey, r);
        } catch {
          /* keep the keyword result */
        }
      }
      setRefining(-1);
      if (alive) setState((s) => ({ ...s, key, refining: false, tick: s.tick + 1 }));
    };
    const base = cache.get(key);
    if (base) {
      void refine(base);
    } else {
      queueMicrotask(() => alive && setState((s) => ({ ...s, key, busy: true, error: "" })));
      runAnalysis(course.papers, options)
        .then((r) => {
          cache.set(key, r);
          if (alive) setState((s) => ({ ...s, key, busy: false, error: r.analysis.questions.length ? "" : "no-questions" }));
          void refine(r);
        })
        .catch((e: unknown) => alive && setState((s) => ({ ...s, key, busy: false, error: e instanceof Error ? e.message : "Analysis failed" })));
    }
    return () => {
      alive = false;
    };
    // The keys capture every input that matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ai]);

  const hit = (ai ? cache.get(aiKey) : undefined) ?? cache.get(key);
  const refining = state.key === key && state.refining;
  if (hit) {
    const ok = hit.analysis.questions.length > 0;
    return { analysis: ok ? hit.analysis : null, backtest: hit.backtest, ms: hit.ms, busy: false, error: ok ? "" : "no-questions", refining };
  }
  return {
    analysis: null,
    backtest: null,
    ms: 0,
    busy: Boolean(key) && (state.key !== key || state.busy),
    error: state.key === key ? state.error : "",
    refining,
  };
}
