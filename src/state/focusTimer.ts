import { useSyncExternalStore } from "react";

/**
 * The focus timer lives outside any page, so it keeps running while you move
 * around the app (and across reloads), and finishes on time wherever you are.
 */
export interface TimerState {
  mode: "focus" | "break";
  running: boolean;
  /** When the current run ends (ms since epoch); meaningful while running. */
  endsAt: number;
  /** Seconds left when paused. */
  left: number;
  topic: string;
  courseId: string | null;
}

const KEY = "examlens.timer";
let state: TimerState = load();
const listeners = new Set<() => void>();

function load(): TimerState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as TimerState;
  } catch {
    /* ignore */
  }
  return { mode: "focus", running: false, endsAt: 0, left: 25 * 60, topic: "", courseId: null };
}

function set(next: Partial<TimerState>) {
  state = { ...state, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function useTimer(): TimerState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export function secondsLeft(t: TimerState, now: number): number {
  return t.running ? Math.max(0, Math.ceil((t.endsAt - now) / 1000)) : t.left;
}

export const timer = {
  start(now = Date.now()) {
    if (state.running) return;
    set({ running: true, endsAt: now + state.left * 1000 });
  },
  pause(now = Date.now()) {
    if (!state.running) return;
    set({ running: false, left: secondsLeft(state, now) });
  },
  reset(mode: TimerState["mode"], lengths: { focus: number; break: number }) {
    set({ mode, running: false, left: (mode === "focus" ? lengths.focus : lengths.break) * 60 });
  },
  setTopic(topic: string, courseId: string | null) {
    set({ topic, courseId });
  },
  /** If a running timer has ended, switch mode and report what finished. */
  check(now: number, lengths: { focus: number; break: number }): TimerState | null {
    if (!state.running || now < state.endsAt) return null;
    const finished = state;
    const mode = finished.mode === "focus" ? "break" : "focus";
    set({ mode, running: false, left: (mode === "focus" ? lengths.focus : lengths.break) * 60 });
    return finished;
  },
  /** For tests. */
  _replace(next: TimerState) {
    set(next);
  },
};
