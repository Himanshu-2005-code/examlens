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

function onMainThread(papers: Paper[], options: AnalyzeOptions): RunResult {
  const t = performance.now();
  const analysis = analyze(papers, options);
  return { analysis, ms: performance.now() - t, backtest: backtest(papers, options) };
}

/**
 * Run the analysis and accuracy check in a Web Worker. If the browser can't
 * start the worker, the worker fails, or it doesn't answer within 20 s, the
 * same code runs on the main thread instead, so the user always gets a result.
 */
export function runAnalysis(papers: Paper[], options: AnalyzeOptions): Promise<RunResult> {
  const w = getWorker();
  if (!w) return Promise.resolve(onMainThread(papers, options));
  const id = nextId++;
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      w.removeEventListener("message", onMessage);
      w.removeEventListener("error", onError);
      fn();
    };
    const fallback = () =>
      finish(() => {
        worker?.terminate();
        worker = null;
        try {
          resolve(onMainThread(papers, options));
        } catch (e) {
          reject(e instanceof Error ? e : new Error(String(e)));
        }
      });
    const onMessage = (event: MessageEvent) => {
      if (event.data?.id !== id) return;
      finish(() => {
        if (event.data.error) reject(new Error(event.data.error));
        else resolve({ analysis: event.data.analysis, ms: event.data.ms, backtest: event.data.backtest ?? null });
      });
    };
    const onError = () => fallback();
    const timer = setTimeout(fallback, 20_000);
    w.addEventListener("message", onMessage);
    w.addEventListener("error", onError);
    w.postMessage({ id, papers, options });
  });
}
