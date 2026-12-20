/// <reference lib="webworker" />
import { analyze, type AnalyzeOptions } from "../engine/analyze";
import { backtest } from "../engine/backtest";
import type { Paper } from "../engine/split";

export interface AnalyzeRequest {
  id: number;
  papers: Paper[];
  options: AnalyzeOptions;
}

// Clustering is cubic in the number of questions, so it runs off the main
// thread to keep the page responsive on large question banks.
self.onmessage = (event: MessageEvent<AnalyzeRequest>) => {
  const { id, papers, options } = event.data;
  try {
    const started = performance.now();
    const analysis = analyze(papers, options);
    const ms = performance.now() - started;
    // The accuracy check re-runs the pipeline on earlier years only.
    self.postMessage({ id, analysis, ms, backtest: backtest(papers, options) });
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
  }
};
