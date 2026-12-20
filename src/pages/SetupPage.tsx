import { useState } from "react";
import { PageHeader } from "../components/Shell";
import { Upload } from "../components/Upload";
import { useSample } from "../components/useSample";
import { splitQuestions, type Paper } from "../engine/split";
import { navigate } from "../state/router";
import { blankCourse, isoDate, useStore } from "../state/store";

const STEP_NAMES = ["Your course", "Past papers", "Syllabus"];

/** Guided set-up of a new course, one question at a time. */
export function SetupPage() {
  const { course, addCourse, updateCourse } = useStore();
  const trySample = useSample();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [examDate, setExamDate] = useState(() => isoDate(new Date(Date.now() + 14 * 86400000)));
  const [hours, setHours] = useState(4);
  const [papers, setPapers] = useState<Paper[]>([]);
  const [syllabus, setSyllabus] = useState("");

  const years = new Set(papers.map((p) => p.year)).size;
  const questions = papers.reduce((n, p) => n + splitQuestions(p).length, 0);

  function finish() {
    const fields = { name: name.trim() || "My course", papers, examDate, hoursPerDay: hours, syllabus };
    // Reuse an empty course (made from the menu) instead of leaving it behind.
    if (course && course.papers.length === 0) updateCourse(course.id, fields);
    else addCourse({ ...blankCourse(fields.name), ...fields });
    navigate("/dashboard?welcome=1");
  }

  return (
    <div className="setup">
      <PageHeader title="Set up a course" lede="Three quick steps. You can change any of this later." />

      <ol className="setup-steps" aria-label="Progress">
        {STEP_NAMES.map((s, i) => (
          <li key={s} className={i === step ? "current" : i < step ? "done" : ""} aria-current={i === step ? "step" : undefined}>
            <span className="step-badge">{i < step ? "✓" : i + 1}</span>
            {s}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section className="panel-card setup-card" aria-labelledby="s1">
          <h2 id="s1" className="card-title">
            What are you preparing for?
          </h2>
          <div className="settings-grid">
            <label className="field">
              <span className="label">Course name</span>
              <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Operating Systems" />
            </label>
            <label className="field">
              <span className="label">Exam date</span>
              <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
            </label>
            <label className="field">
              <span className="label">Study hours a day: {hours} h</span>
              <input type="range" min={1} max={10} step={0.5} value={hours} onChange={(e) => setHours(Number(e.target.value))} />
            </label>
          </div>
          <div className="setup-nav">
            <button className="link-btn" onClick={trySample}>
              Just exploring? Try the demo instead
            </button>
            <button className="btn btn-primary" onClick={() => setStep(1)} disabled={!name.trim()}>
              Next: add papers →
            </button>
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="panel-card setup-card" aria-labelledby="s2">
          <h2 id="s2" className="card-title">
            Add past papers of {name.trim() || "this course"}
          </h2>
          <p className="muted small">One file per exam. Two or more different years work best; five or more is great.</p>
          <Upload papers={papers} setPapers={setPapers} onSample={trySample} onAnalyze={() => setStep(2)} busy={false} analyzeLabel="Next: syllabus →" hideActions />
          <div className="setup-nav">
            <button className="btn" onClick={() => setStep(0)}>
              ← Back
            </button>
            <span className="muted small">
              {papers.length} paper{papers.length === 1 ? "" : "s"} · {years} year{years === 1 ? "" : "s"} · {questions} questions found
            </span>
            <button className="btn btn-primary" onClick={() => setStep(2)} disabled={!papers.length}>
              Next: syllabus →
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="panel-card setup-card" aria-labelledby="s3">
          <h2 id="s3" className="card-title">
            Paste your syllabus (optional)
          </h2>
          <p className="muted small">
            One unit or topic per line. ExamLens uses it to show units your papers never asked about. You can skip this and add it
            later.
          </p>
          <label className="label" htmlFor="setup-syllabus">
            Syllabus
          </label>
          <textarea
            id="setup-syllabus"
            rows={8}
            value={syllabus}
            onChange={(e) => setSyllabus(e.target.value)}
            placeholder={"Unit 1: Processes and threads\nUnit 2: CPU scheduling\n…"}
          />
          <div className="setup-nav">
            <button className="btn" onClick={() => setStep(1)}>
              ← Back
            </button>
            <button className="btn btn-primary btn-big" onClick={finish}>
              {syllabus.trim() ? "Create course and see results →" : "Skip and see results →"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
