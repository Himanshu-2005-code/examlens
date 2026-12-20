import { useEffect, useState } from "react";
import type { PageProps } from "../App";
import { PageHeader } from "../components/Shell";
import { secondsLeft, timer, useTimer } from "../state/focusTimer";
import { useRoute } from "../state/router";
import { isoDate, useStore } from "../state/store";

export function FocusPage({ course, plan }: PageProps) {
  const { state } = useStore();
  const { query } = useRoute();
  const t = useTimer();
  const lengths = { focus: state.settings.focusMinutes, break: state.settings.breakMinutes };
  const todayItems = plan[0]?.items ?? [];
  const [now, setNow] = useState(() => Date.now());

  // Arriving from "Focus" on a session picks that topic.
  useEffect(() => {
    const q = query.get("topic");
    if (q && !t.running) timer.setTopic(q, course.id);
    else if (!t.topic && todayItems[0]) timer.setTopic(todayItems[0].label, course.id);
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!t.running) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [t.running]);

  const left = secondsLeft(t, now);
  const length = (t.mode === "focus" ? lengths.focus : lengths.break) * 60;
  const pct = Math.min(1, Math.max(0, 1 - left / length));

  useEffect(() => {
    document.title = t.running
      ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} · ${t.mode === "focus" ? "Focus" : "Break"}`
      : "ExamLens — find what your exams keep asking";
  }, [left, t.running, t.mode]);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    const key = isoDate(d);
    return { key, label: d.toLocaleDateString(undefined, { weekday: "short" }), mins: course.focus[key] ?? 0 };
  });
  const maxMins = Math.max(30, ...days.map((d) => d.mins));
  const options = [...new Set(todayItems.map((i) => i.label))];

  return (
    <div>
      <PageHeader
        title="Focus timer"
        lede={`${lengths.focus} minutes of focus, then a ${lengths.break}-minute break. It keeps running while you use other pages.`}
      />
      <div className="focus-wrap">
        <div className="focus-card">
          <div className="seg-tabs">
            <button className={`segbtn ${t.mode === "focus" ? "active" : ""}`} onClick={() => timer.reset("focus", lengths)}>
              Focus
            </button>
            <button className={`segbtn ${t.mode === "break" ? "active" : ""}`} onClick={() => timer.reset("break", lengths)}>
              Break
            </button>
          </div>
          <div className="ring" style={{ ["--p" as string]: pct }} role="timer" aria-label={`${Math.floor(left / 60)} minutes ${left % 60} seconds left`}>
            <span className="ring-time">
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </span>
          </div>
          <label className="small focus-topic">
            Working on{" "}
            <select value={t.topic} onChange={(e) => timer.setTopic(e.target.value, course.id)}>
              <option value="">Anything</option>
              {options.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
              {t.topic && !options.includes(t.topic) && <option value={t.topic}>{t.topic}</option>}
            </select>
          </label>
          <div className="row-center">
            {t.running ? (
              <button className="btn" onClick={() => timer.pause()}>
                Pause
              </button>
            ) : (
              <button
                className="btn btn-primary"
                onClick={() => {
                  timer.setTopic(t.topic, course.id);
                  timer.start();
                  setNow(Date.now());
                }}
              >
                {left >= length ? "Start" : "Resume"}
              </button>
            )}
            <button className="btn" onClick={() => timer.reset(t.mode, lengths)}>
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
