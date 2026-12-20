import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Confidence } from "../engine/plan";
import type { Paper } from "../engine/split";

export type Strictness = "loose" | "balanced" | "strict";
export const STRICTNESS: Record<Strictness, number> = { loose: 0.12, balanced: 0.18, strict: 0.26 };

export interface ExamAttempt {
  date: string;
  score: number;
  total: number;
  minutes: number;
}

export interface Course {
  id: string;
  name: string;
  papers: Paper[];
  syllabus: string;
  examDate: string;
  hoursPerDay: number;
  strictness: Strictness;
  /** Plan sessions ticked off, as "dayIndex:itemIndex". */
  done: string[];
  /** Practice ratings, by topic label. */
  confidence: Record<string, Confidence>;
  /** The student's own notes, by topic label. */
  notes: Record<string, string>;
  attempts: ExamAttempt[];
  /** Focus minutes, by ISO date. */
  focus: Record<string, number>;
  createdAt: number;
}

export interface Settings {
  theme: "light" | "dark" | "system";
  textSize: "normal" | "large";
  focusMinutes: number;
  breakMinutes: number;
  /** The dashboard's getting-started checklist was dismissed. */
  guideHidden: boolean;
  /** Optional name used to greet the student. Stays on this device. */
  name: string;
  /** Use the on-device AI model (Hugging Face Transformers.js) to group questions by meaning. */
  ai: boolean;
  /** Play the opening animation and moving decorations. */
  motion: "full" | "reduced";
  /** Accent colour. */
  accent: "amber" | "indigo" | "teal" | "rose";
}

export interface State {
  courses: Course[];
  activeId: string | null;
  settings: Settings;
}

const KEY = "examlens.v2";

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  textSize: "normal",
  focusMinutes: 25,
  breakMinutes: 5,
  guideHidden: false,
  name: "",
  ai: true,
  motion: "full",
  accent: "amber",
};

/** Stable id for a plan session, so ticks survive re-planning on later days. */
export function sessionKey(day: { date: Date }, item: { label: string; kind: string }): string {
  return `${isoDate(new Date(day.date))}|${item.kind}|${item.label}`;
}

export function isoDate(d: Date): string {
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

let counter = 0;
export const newId = (prefix = "id") => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

export function blankCourse(name: string, papers: Paper[] = []): Course {
  return {
    id: newId("course"),
    name: name.trim() || "My course",
    papers,
    syllabus: "",
    examDate: isoDate(new Date(Date.now() + 14 * 86400000)),
    hoursPerDay: 4,
    strictness: "balanced",
    done: [],
    confidence: {},
    notes: {},
    attempts: [],
    focus: {},
    createdAt: Date.now(),
  };
}

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/** Load saved state, upgrading the single-course data of version 1. */
export function loadState(): State {
  const saved = readJson<State>(KEY);
  if (saved && Array.isArray(saved.courses)) {
    return {
      courses: saved.courses.map((c) => ({ ...blankCourse(c.name), ...c })),
      activeId: saved.activeId,
      settings: { ...DEFAULT_SETTINGS, ...saved.settings },
    };
  }
  const oldPapers = readJson<Paper[]>("examlens.papers");
  if (oldPapers && oldPapers.length) {
    const course: Course = {
      ...blankCourse(readJson<string>("examlens.course") || "My course", oldPapers),
      syllabus: readJson<string>("examlens.syllabus") ?? "",
      examDate: readJson<string>("examlens.examDate") ?? isoDate(new Date(Date.now() + 14 * 86400000)),
      hoursPerDay: readJson<number>("examlens.hours") ?? 4,
      confidence: readJson<Record<string, Confidence>>("examlens.confidence") ?? {},
    };
    return { courses: [course], activeId: course.id, settings: DEFAULT_SETTINGS };
  }
  return { courses: [], activeId: null, settings: DEFAULT_SETTINGS };
}

interface StoreValue {
  state: State;
  course: Course | null;
  saveError: string;
  /** When the data was last written to this device. */
  savedAt: number;
  addCourse: (course: Course) => void;
  updateCourse: (id: string, change: Partial<Course> | ((c: Course) => Partial<Course>)) => void;
  deleteCourse: (id: string) => void;
  setActive: (id: string) => void;
  updateSettings: (change: Partial<Settings>) => void;
  replaceAll: (state: State) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children, initial }: { children: ReactNode; initial?: State }) {
  const [state, setState] = useState<State>(() => initial ?? loadState());
  const [saveError, setSaveError] = useState("");
  const [savedAt, setSavedAt] = useState(0);
  const firstWrite = useRef(true);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      // The first write is just the loaded state, not a change by the user.
      const quiet = firstWrite.current;
      firstWrite.current = false;
      queueMicrotask(() => {
        setSaveError("");
        if (!quiet) setSavedAt(Date.now());
      });
    } catch {
      queueMicrotask(() =>
        setSaveError("This browser's storage is full, so recent changes may not be saved. Export a backup in Settings."),
      );
    }
  }, [state]);

  const addCourse = useCallback((course: Course) => {
    setState((s) => ({ ...s, courses: [...s.courses, course], activeId: course.id }));
  }, []);
  const updateCourse = useCallback((id: string, change: Partial<Course> | ((c: Course) => Partial<Course>)) => {
    setState((s) => ({
      ...s,
      courses: s.courses.map((c) => (c.id === id ? { ...c, ...(typeof change === "function" ? change(c) : change) } : c)),
    }));
  }, []);
  const deleteCourse = useCallback((id: string) => {
    setState((s) => {
      const courses = s.courses.filter((c) => c.id !== id);
      return { ...s, courses, activeId: s.activeId === id ? (courses[0]?.id ?? null) : s.activeId };
    });
  }, []);
  const setActive = useCallback((id: string) => setState((s) => ({ ...s, activeId: id })), []);
  const updateSettings = useCallback(
    (change: Partial<Settings>) => setState((s) => ({ ...s, settings: { ...s.settings, ...change } })),
    [],
  );
  const replaceAll = useCallback((next: State) => setState(next), []);

  const course = state.courses.find((c) => c.id === state.activeId) ?? state.courses[0] ?? null;
  const value = useMemo(
    () => ({ state, course, saveError, savedAt, addCourse, updateCourse, deleteCourse, setActive, updateSettings, replaceAll }),
    [state, course, saveError, savedAt, addCourse, updateCourse, deleteCourse, setActive, updateSettings, replaceAll],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreContext);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}

/** Validate an imported backup file. */
export function parseBackup(json: string): State | null {
  try {
    const data = JSON.parse(json) as Partial<State> & { app?: string };
    if (!Array.isArray(data.courses)) return null;
    const courses = data.courses
      .filter((c) => c && typeof c.name === "string" && Array.isArray(c.papers))
      .map((c) => ({ ...blankCourse(c.name), ...c }));
    return {
      courses,
      activeId: courses.find((c) => c.id === data.activeId)?.id ?? courses[0]?.id ?? null,
      settings: { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) },
    };
  } catch {
    return null;
  }
}
