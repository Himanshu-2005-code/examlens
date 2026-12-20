/// <reference lib="webworker" />
import { env, pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";
// The ONNX runtime's files are bundled with this site, so nothing loads from a CDN.
import asyncMjs from "../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.mjs?url";
import asyncWasm from "../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.wasm?url";
import plainMjs from "../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url";
import plainWasm from "../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url";

/**
 * The on-device AI model: all-MiniLM-L6-v2, a sentence-embedding model that
 * turns each question into a 384-number "meaning" vector. Two questions that
 * ask the same thing in different words get vectors that point the same way.
 * It runs entirely in this worker; no question text leaves the device.
 */
export const MODEL = "Xenova/all-MiniLM-L6-v2";

env.allowLocalModels = false;
env.useBrowserCache = true;
if (env.backends.onnx?.wasm) {
  // Older Safari (before 26) needs the plain build, as Transformers.js itself chooses.
  const ua = self.navigator.userAgent;
  const safari = /Safari\//.test(ua) && !/Chrome|Chromium|Edg|Android/.test(ua);
  const version = Number(ua.match(/Version\/(\d+)/)?.[1] ?? 0);
  const plain = safari && version < 26 && !("gpu" in self.navigator);
  const abs = (u: string) => new URL(u, self.location.href).href;
  env.backends.onnx.wasm.wasmPaths = plain ? { mjs: abs(plainMjs), wasm: abs(plainWasm) } : { mjs: abs(asyncMjs), wasm: abs(asyncWasm) };
  env.backends.onnx.wasm.numThreads = 1;
}

let extractor: Promise<FeatureExtractionPipeline> | null = null;

function load(): Promise<FeatureExtractionPipeline> {
  if (!extractor) {
    const files = new Map<string, { loaded: number; total: number }>();
    extractor = pipeline("feature-extraction", MODEL, {
      dtype: "q8",
      device: "wasm",
      progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
        if (p.status === "progress" && p.file) {
          files.set(p.file, { loaded: p.loaded ?? 0, total: p.total ?? 0 });
          let loaded = 0;
          let total = 0;
          for (const f of files.values()) {
            loaded += f.loaded;
            total += f.total;
          }
          self.postMessage({ type: "progress", loaded, total });
        }
      },
    }) as Promise<FeatureExtractionPipeline>;
    extractor.catch(() => (extractor = null));
  }
  return extractor;
}

self.onmessage = async (event: MessageEvent<{ id: number; texts: string[] }>) => {
  const { id, texts } = event.data;
  try {
    const model = await load();
    self.postMessage({ type: "ready" });
    const out: number[][] = [];
    // Small batches keep memory flat on phones.
    for (let i = 0; i < texts.length; i += 16) {
      const batch = texts.slice(i, i + 16).map((t) => t.slice(0, 1200));
      const t = await model(batch, { pooling: "mean", normalize: true });
      out.push(...(t.tolist() as number[][]));
    }
    self.postMessage({ type: "result", id, vectors: out });
  } catch (error) {
    self.postMessage({ type: "error", id, error: error instanceof Error ? error.message : String(error) });
  }
};
