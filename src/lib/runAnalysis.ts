import { analyze, type Analysis, type AnalyzeOptions } from "../engine/analyze";
import type { Paper } from "../engine/split";

let worker: Worker | null = null;
let nextId = 1;

function getWorker(): Worker | null {
  if (worker) return worker;
  try {
    worker = new Worker(new URL("./analyzer.worker.ts", import.meta.url), { type: "module" });
  } catch {
    worker = null;
  }
  return worker;
}

/** Run the analysis in a Web Worker, falling back to the main thread. */
export function runAnalysis(papers: Paper[], options: AnalyzeOptions): Promise<{ analysis: Analysis; ms: number }> {
  const w = getWorker();
  if (!w) {
    const t = performance.now();
    return Promise.resolve({ analysis: analyze(papers, options), ms: performance.now() - t });
  }
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.id !== id) return;
      w.removeEventListener("message", onMessage);
      if (event.data.error) reject(new Error(event.data.error));
      else resolve({ analysis: event.data.analysis, ms: event.data.ms });
    };
    w.addEventListener("message", onMessage);
    w.postMessage({ id, papers, options });
  });
}
