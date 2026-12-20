import { useRef, useState } from "react";
import { PageHeader } from "../components/Shell";
import { download } from "../lib/export";
import { parseBackup, useStore, type Strictness } from "../state/store";

export function SettingsPage() {
  const { state, course, updateCourse, updateSettings, replaceAll } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const s = state.settings;

  return (
    <div className="settings">
      <PageHeader title="Settings" lede="Everything here is saved on this device only." />

      <section className="panel-card">
        <h2 className="card-title">Your profile</h2>
        <p className="muted small">
          ExamLens has no accounts and no sign-in. Your profile is just a name to greet you, and it stays on this device.
        </p>
        <label className="field profile-name">
          <span className="label">Your name (optional)</span>
          <input value={s.name} maxLength={40} placeholder="e.g. Asha" onChange={(e) => updateSettings({ name: e.target.value })} />
        </label>
        <p className="muted small">
          {state.courses.length} course{state.courses.length === 1 ? "" : "s"} saved on this device ·{" "}
          {state.courses.reduce((n, c) => n + c.papers.length, 0)} papers
        </p>
      </section>

      {course && (
        <section className="panel-card">
          <h2 className="card-title">This course: {course.name}</h2>
          <div className="settings-grid">
            <label className="field">
              <span className="label">Exam date</span>
              <input type="date" value={course.examDate} onChange={(e) => updateCourse(course.id, { examDate: e.target.value })} />
            </label>
            <label className="field">
              <span className="label">Study hours a day: {course.hoursPerDay} h</span>
              <input
                type="range"
                min={1}
                max={10}
                step={0.5}
                value={course.hoursPerDay}
                onChange={(e) => updateCourse(course.id, { hoursPerDay: Number(e.target.value) })}
              />
            </label>
            <label className="field">
              <span className="label">Topic grouping</span>
              <select value={course.strictness} onChange={(e) => updateCourse(course.id, { strictness: e.target.value as Strictness })}>
                <option value="loose">Broad topics (fewer, bigger)</option>
                <option value="balanced">Balanced</option>
                <option value="strict">Narrow topics (more, smaller)</option>
              </select>
            </label>
          </div>
          <div className="row-left">
            <button
              className="btn btn-small"
              onClick={() => {
                if (window.confirm("Clear plan ticks, practice ratings, mock scores and focus time for this course? Papers and notes stay.")) {
                  updateCourse(course.id, { done: [], confidence: {}, attempts: [], focus: {} });
                  setMsg("Progress reset.");
                }
              }}
            >
              Reset progress
            </button>
          </div>
        </section>
      )}

      <section className="panel-card">
        <h2 className="card-title">Appearance</h2>
        <div className="settings-grid">
          <fieldset className="field">
            <legend className="label">Theme</legend>
            <div className="seg-tabs">
              {(["light", "dark", "system"] as const).map((t) => (
                <button key={t} className={`segbtn ${s.theme === t ? "active" : ""}`} onClick={() => updateSettings({ theme: t })}>
                  {t === "system" ? "Match device" : t[0].toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="field">
            <legend className="label">Text size</legend>
            <div className="seg-tabs">
              {(["normal", "large"] as const).map((t) => (
                <button key={t} className={`segbtn ${s.textSize === t ? "active" : ""}`} onClick={() => updateSettings({ textSize: t })}>
                  {t === "normal" ? "Normal" : "Large"}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      </section>

      <section className="panel-card">
        <h2 className="card-title">Focus timer</h2>
        <div className="settings-grid">
          <label className="field">
            <span className="label">Focus length: {s.focusMinutes} min</span>
            <input type="range" min={10} max={60} step={5} value={s.focusMinutes} onChange={(e) => updateSettings({ focusMinutes: Number(e.target.value) })} />
          </label>
          <label className="field">
            <span className="label">Break length: {s.breakMinutes} min</span>
            <input type="range" min={3} max={20} value={s.breakMinutes} onChange={(e) => updateSettings({ breakMinutes: Number(e.target.value) })} />
          </label>
        </div>
      </section>

      <section className="panel-card">
        <h2 className="card-title">Your data</h2>
        <p className="muted small">
          ExamLens has no server, so your courses live in this browser. Download a backup to move them to another device or keep
          them safe.
        </p>
        <div className="row-left">
          <button
            className="btn btn-small"
            onClick={() => download(`examlens-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ app: "examlens", ...state }, null, 1), "application/json")}
          >
            Download backup
          </button>
          <button className="btn btn-small" onClick={() => fileRef.current?.click()}>
            Restore from backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const next = parseBackup(await f.text());
              if (!next) {
                setMsg("That file isn't an ExamLens backup.");
                return;
              }
              if (window.confirm(`Replace everything on this device with the backup (${next.courses.length} courses)?`)) {
                replaceAll(next);
                setMsg("Backup restored.");
              }
            }}
          />
          <button
            className="btn btn-small btn-danger"
            onClick={() => {
              if (window.confirm("Delete all courses, papers, notes and progress from this device? This can't be undone.")) {
                replaceAll({ courses: [], activeId: null, settings: s });
                setMsg("All data deleted.");
              }
            }}
          >
            Delete all data
          </button>
        </div>
        {msg && (
          <p className="small" role="status">
            {msg}
          </p>
        )}
      </section>
    </div>
  );
}
