import { useMemo, useState } from "react";
import { PageHeader } from "../components/Shell";
import { Upload } from "../components/Upload";
import { splitQuestions } from "../engine/split";
import { Link, navigate } from "../state/router";
import { useStore, type Course } from "../state/store";

export function PapersPage({ course }: { course: Course }) {
  const { updateCourse } = useStore();
  const papers = course.papers;
  return (
    <div>
      <PageHeader
        title="Past papers"
        lede="Add more papers, fix their years, or open one to correct its text (useful after OCR of a blurry scan)."
      />
      <Upload
        papers={papers}
        setPapers={(p) => updateCourse(course.id, { papers: p })}
        onSample={() => undefined}
        onAnalyze={() => navigate("/dashboard")}
        busy={false}
        analyzeLabel="Go to dashboard →"
        editable
      />
    </div>
  );
}

export function PaperEditPage({ course, paperId }: { course: Course; paperId: string }) {
  const { updateCourse } = useStore();
  const paper = course.papers.find((p) => p.id === paperId);
  const [text, setText] = useState(paper?.text ?? "");
  const [name, setName] = useState(paper?.name ?? "");
  const [year, setYear] = useState(String(paper?.year ?? ""));
  const preview = useMemo(
    () => (paper ? splitQuestions({ ...paper, text, year: Number(year) || paper.year }) : []),
    [paper, text, year],
  );

  if (!paper) {
    return (
      <div className="empty-state">
        <p>That paper isn't in this course any more.</p>
        <Link to="/papers">Back to papers</Link>
      </div>
    );
  }

  const dirty = text !== paper.text || name !== paper.name || String(paper.year) !== year;
  const save = () => {
    updateCourse(course.id, (c) => ({
      papers: c.papers.map((p) => (p.id === paper.id ? { ...p, text, name: name.trim() || p.name, year: Number(year) || p.year } : p)),
    }));
    navigate("/papers");
  };

  return (
    <div>
      <PageHeader title="Edit paper" lede="Correct the text, then save. The analysis updates on its own.">
        <Link to="/papers" className="btn">
          Cancel
        </Link>
        <button className="btn btn-primary" onClick={save} disabled={!dirty}>
          Save changes
        </button>
      </PageHeader>
      <div className="row-fields">
        <label className="field">
          <span className="label">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span className="label">Year</span>
          <input
            className="year-input"
            inputMode="numeric"
            value={year}
            onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
          />
        </label>
      </div>
      <div className="edit-grid">
        <label className="field">
          <span className="label">Paper text</span>
          <textarea className="paper-text" value={text} onChange={(e) => setText(e.target.value)} rows={24} spellCheck={false} />
          <span className="muted small">
            Tip: start each question on its own line with “Q1.” or “1.”, sub-parts with “(a)”, and put marks at the end like
            “[5]”.
          </span>
        </label>
        <div>
          <p className="label">How ExamLens reads it: {preview.length} questions</p>
          <ol className="preview-list">
            {preview.map((q) => (
              <li key={q.id}>
                <span className="q-meta">
                  {q.label}
                  {q.marks !== null ? ` · ${q.marks}m` : " · no marks found"}
                </span>
                <span>{q.text}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
