import { useSyncExternalStore } from "react";

/**
 * Client for the on-device AI worker. It is an enhancement, never a
 * dependency: if the model can't load (offline on first visit, old browser,
 * slow network) every feature keeps working with keyword matching.
 */
export type AiStatus =
  | { state: "off" }
  | { state: "idle" }
  | { state: "loading"; loaded: number; total: number }
  | { state: "ready" }
  | { state: "error"; message: string };

let status: AiStatus = { state: "idle" };
const listeners = new Set<() => void>();
function set(next: AiStatus) {
  status = next;
  listeners.forEach((l) => l());
}
export function useAiStatus(): AiStatus {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => status,
    () => status,
  );
}
let refining = 0;
const refineListeners = new Set<() => void>();
/** Count of analyses the AI is currently refining (shown in the top bar). */
export function setRefining(delta: 1 | -1) {
  refining = Math.max(0, refining + delta);
  refineListeners.forEach((l) => l());
}
export function useRefining(): boolean {
  return useSyncExternalStore(
    (l) => (refineListeners.add(l), () => refineListeners.delete(l)),
    () => refining > 0,
    () => false,
  );
}

export function getAiStatus(): AiStatus {
  return status;
}

let enabled = true;
export function setAiEnabled(on: boolean) {
  enabled = on;
  if (!on) set({ state: "off" });
  else if (status.state === "off") set({ state: "idle" });
}

let worker: Worker | null = null;
let nextId = 1;
const cache = new Map<string, number[]>();
const pending = new Map<number, { resolve: (v: number[][]) => void; reject: (e: Error) => void }>();

function getWorker(): Worker | null {
  if (worker) return worker;
  try {
    worker = new Worker(new URL("./ai.worker.ts", import.meta.url), { type: "module" });
  } catch {
    return null;
  }
  worker.onmessage = (e: MessageEvent) => {
    const d = e.data;
    if (d.type === "progress") set({ state: "loading", loaded: d.loaded, total: d.total });
    else if (d.type === "ready") {
      if (status.state !== "ready") set({ state: "ready" });
    } else if (d.type === "result") {
      pending.get(d.id)?.resolve(d.vectors);
      pending.delete(d.id);
    } else if (d.type === "error") {
      pending.get(d.id)?.reject(new Error(d.error));
      pending.delete(d.id);
    }
  };
  worker.onerror = () => {
    set({ state: "error", message: "The AI model could not start in this browser." });
    for (const p of pending.values()) p.reject(new Error("AI worker failed"));
    pending.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}

/**
 * Sentence embeddings for each text, keyed by text. Resolves to null when AI
 * is off or unavailable, so callers fall back to keyword matching.
 * The first call downloads the model (about 23 MB, once; the browser keeps it).
 */
export async function embed(texts: string[], timeoutMs = 120_000): Promise<Record<string, number[]> | null> {
  if (!enabled || texts.length === 0) return null;
  const missing = [...new Set(texts.filter((t) => !cache.has(t)))];
  if (missing.length) {
    const w = getWorker();
    if (!w) {
      set({ state: "error", message: "This browser can't run the AI model." });
      return null;
    }
    if (status.state === "idle" || status.state === "error") set({ state: "loading", loaded: 0, total: 0 });
    const id = nextId++;
    try {
      const vectors = await new Promise<number[][]>((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error("timeout"));
        }, timeoutMs);
        pending.set(id, {
          resolve: (v) => (clearTimeout(timer), resolve(v)),
          reject: (e) => (clearTimeout(timer), reject(e)),
        });
        w.postMessage({ id, texts: missing });
      });
      missing.forEach((t, i) => cache.set(t, vectors[i]));
      set({ state: "ready" });
    } catch (e) {
      const offline = typeof navigator !== "undefined" && navigator.onLine === false;
      set({
        state: "error",
        message: offline
          ? "You're offline, so the AI model couldn't download. Keyword matching is being used."
          : e instanceof Error && e.message === "timeout"
            ? "The AI model is taking too long to download. Keyword matching is being used."
            : "The AI model couldn't load. Keyword matching is being used.",
      });
      return null;
    }
  }
  return Object.fromEntries(texts.map((t) => [t, cache.get(t)!]));
}
