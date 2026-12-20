import { analyze, type Analysis, type AnalyzeOptions } from "../engine/analyze";
import { backtest, type BacktestResult } from "../engine/backtest";
import type { Paper } from "../engine/split";

let worker: Worker | null = null;
let nextId = 1;

export interface RunResult {
  analysis: Analysis;
  ms: number;
  backtest: BacktestResult | null;
}

function getWorker(): Worker | null {
  if (worker) return worker;
  try {
    worker = new Worker(new URL("./analyzer.worker.ts", import.meta.url), { type: "module" });
  } catch {
    worker = null;
  }
  return worker;
}

/** Run the analysis and accuracy check in a Web Worker, falling back to the main thread. */
export function runAnalysis(papers: Paper[], options: AnalyzeOptions): Promise<RunResult> {
  const w = getWorker();
  if (!w) {
    const t = performance.now();
    const analysis = analyze(papers, options);
    return Promise.resolve({ analysis, ms: performance.now() - t, backtest: backtest(papers, options) });
  }
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.id !== id) return;
      w.removeEventListener("message", onMessage);
      if (event.data.error) reject(new Error(event.data.error));
      else resolve({ analysis: event.data.analysis, ms: event.data.ms, backtest: event.data.backtest ?? null });
    };
    w.addEventListener("message", onMessage);
    w.postMessage({ id, papers, options });
  });
}
