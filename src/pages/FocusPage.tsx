import { useEffect, useRef, useState } from "react";
import type { PageProps } from "../App";
import { PageHeader } from "../components/Shell";
import { useRoute } from "../state/router";
import { isoDate, useStore } from "../state/store";

function beep() {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 660;
    g.gain.setValueAtTime(0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.8);
  } catch {
    /* sound is optional */
  }
}

export function FocusPage({ course, plan }: PageProps) {
  const { state, updateCourse } = useStore();
  const { query } = useRoute();
  const todayItems = plan[0]?.items ?? [];
  const [topic, setTopic] = useState(() => query.get("topic") ?? todayItems[0]?.label ?? "");
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const length = (mode === "focus" ? state.settings.focusMinutes : state.settings.breakMinutes) * 60;
  const [left, setLeft] = useState(length);
  const [running, setRunning] = useState(false);
  const endRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const remaining = Math.max(0, Math.round((endRef.current - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining === 0) {
        setRunning(false);
        beep();
        if (mode === "focus") {
          const day = isoDate(new Date());
          const mins = state.settings.focusMinutes;
          updateCourse(course.id, (c) => ({ focus: { ...c.focus, [day]: (c.focus[day] ?? 0) + mins } }));
          setMode("break");
          setLeft(state.settings.breakMinutes * 60);
        } else {
          setMode("focus");
          setLeft(state.settings.focusMinutes * 60);
        }
      }
    }, 500);
    return () => clearInterval(t);
  }, [running, mode, course.id, state.settings.focusMinutes, state.settings.breakMinutes, updateCourse]);

  useEffect(() => {
    const base = "ExamLens";
    document.title = running ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} · ${mode === "focus" ? "Focus" : "Break"}` : base;
    return () => {
      document.title = "ExamLens — find what your exams keep asking";
    };
  }, [left, running, mode]);

  const start = () => {
    endRef.current = Date.now() + left * 1000;
    setRunning(true);
  };
  const reset = (m = mode) => {
    setRunning(false);
    setMode(m);
    setLeft((m === "focus" ? state.settings.focusMinutes : state.settings.breakMinutes) * 60);
  };

  const pct = 1 - left / length;
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = isoDate(d);
    return { key, label: d.toLocaleDateString(undefined, { weekday: "short" }), mins: course.focus[key] ?? 0 };
  });
  const maxMins = Math.max(30, ...days.map((d) => d.mins));

  return (
    <div>
      <PageHeader
        title="Focus timer"
        lede={`${state.settings.focusMinutes} minutes of focus, then a ${state.settings.breakMinutes}-minute break. Completed focus sessions count towards your study time.`}
      />
      <div className="focus-wrap">
        <div className="focus-card">
          <div className="seg-tabs">
            <button className={`segbtn ${mode === "focus" ? "active" : ""}`} onClick={() => reset("focus")}>
              Focus
            </button>
            <button className={`segbtn ${mode === "break" ? "active" : ""}`} onClick={() => reset("break")}>
              Break
            </button>
          </div>
          <div className="ring" style={{ ["--p" as string]: pct }}>
            <span className="ring-time">
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </span>
          </div>
          <label className="small focus-topic">
            Working on{" "}
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">Anything</option>
              {[...new Set(todayItems.map((i) => i.label))].map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
              {topic && !todayItems.some((i) => i.label === topic) && <option value={topic}>{topic}</option>}
            </select>
          </label>
          <div className="row-center">
            {running ? (
              <button className="btn" onClick={() => setRunning(false)}>
                Pause
              </button>
            ) : (
              <button className="btn btn-primary" onClick={start}>
                {left === length ? "Start" : "Resume"}
              </button>
            )}
            <button className="btn" onClick={() => reset()}>
              Reset
            </button>
          </div>
        </div>
        <div className="panel-card">
          <h2 className="card-title">Study time, last 7 days</h2>
          <div className="week-bars">
            {days.map((d) => (
              <div key={d.key} className="year-bar">
                <span className="bar" style={{ height: `${Math.max(3, (d.mins / maxMins) * 100)}%` }} data-empty={d.mins ? undefined : true} />
                <span className="small muted">{d.label}</span>
                <span className="small">{d.mins}m</span>
              </div>
            ))}
          </div>
          <p className="muted small">Change the timer lengths in Settings.</p>
        </div>
      </div>
    </div>
  );
}
