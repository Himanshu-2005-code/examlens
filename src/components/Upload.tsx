import { useRef, useState } from "react";
import { detectYear, splitQuestions, type Paper } from "../engine/split";
import { Link } from "../state/router";

interface Props {
  papers: Paper[];
  setPapers: (p: Paper[]) => void;
  onSample: () => void;
  onAnalyze: () => void;
  busy: boolean;
  analyzeLabel?: string;
  /** Show an Edit link per paper (Papers page). */
  editable?: boolean;
  /** Hide the sample offer and the analyse button (the set-up wizard has its own). */
  hideActions?: boolean;
}

const thisYear = new Date().getFullYear();
let counter = 0;
const newId = () => `paper-${Date.now().toString(36)}-${counter++}`;

export function Upload({ papers, setPapers, onSample, onAnalyze, busy, analyzeLabel = "Analyse papers →", editable, hideActions }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [paste, setPaste] = useState("");
  const [pasteYear, setPasteYear] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [reading, setReading] = useState(0);
  const [status, setStatus] = useState("");

  async function addFiles(files: FileList | File[]) {
    const list = Array.from(files);
    setReading((n) => n + list.length);
    const added: Paper[] = [];
    const problems: string[] = [];
    for (const file of list) {
      try {
        // pdf.js is large, so it is loaded only when a file is added.
        const { fileToText } = await import("../lib/pdf");
        const text = await fileToText(file, (m) => setStatus(`${file.name}: ${m}`));
        if (text.replace(/\s/g, "").length < 40) {
          problems.push(`${file.name}: no readable text found, even with OCR. Try a sharper scan, or paste its text below.`);
          continue;
        }
        const year = detectYear(file.name, text) ?? thisYear - (papers.length + added.length) - 1;
        added.push({ id: newId(), name: file.name, year, text });
      } catch {
        problems.push(`${file.name}: could not be read.`);
      } finally {
        setReading((n) => n - 1);
      }
    }
    setStatus("");
    setErrors(problems);
    if (added.length) setPapers([...papers, ...added]);
  }

  function addPaste() {
    if (!paste.trim()) return;
    const year = Number(pasteYear) || detectYear("", paste) || thisYear - papers.length - 1;
    setPapers([...papers, { id: newId(), name: `Pasted paper ${year}`, year, text: paste }]);
    setPaste("");
    setPasteYear("");
  }

  const updateYear = (id: string, year: number) =>
    setPapers(papers.map((p) => (p.id === id ? { ...p, year } : p)));
  const remove = (id: string) => setPapers(papers.filter((p) => p.id !== id));

  const distinctYears = new Set(papers.map((p) => p.year)).size;

  return (
    <section className="upload">
      <div className="upload-grid">
        <div
          className={`dropzone ${dragging ? "is-dragging" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void addFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
          aria-label="Upload past papers"
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.txt,.md,text/plain,application/pdf,image/*"
            multiple
            hidden
            onChange={(e) => e.target.files && void addFiles(e.target.files)}
          />
          <div className="drop-icon" aria-hidden>
            ⤒
          </div>
          <p className="drop-title">Drop past papers here</p>
          <p className="muted">
            PDF, scan, photo or text · one file per exam ·{" "}
            {reading ? status || `reading ${reading}…` : "click to browse"}
          </p>
          <p className="muted small">Scanned papers and phone photos are read with on-device OCR.</p>
        </div>

        <div className="paste">
          <label htmlFor="paste-box" className="label">
            Or paste one paper's text
          </label>
          <textarea
            id="paste-box"
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={"Q1. (a) Explain ... [5]\n(b) Compare ... [3]\nQ2. ..."}
            rows={6}
          />
          <div className="row">
            <input
              className="year-input"
              inputMode="numeric"
              placeholder="Year"
              value={pasteYear}
              onChange={(e) => setPasteYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
              aria-label="Year of pasted paper"
            />
            <button className="btn" onClick={addPaste} disabled={!paste.trim()}>
              Add paper
            </button>
          </div>
        </div>
      </div>

      {errors.length > 0 && (
        <ul className="errors" role="alert">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      {papers.length === 0 && (editable || hideActions) ? (
        editable ? <p className="muted">No papers in this course yet. Add some above.</p> : null
      ) : papers.length === 0 && editable ? (
        <p className="muted">No papers in this course yet. Add some above.</p>
      ) : papers.length === 0 ? (
        <div className="sample-cta">
          <p>No papers to hand? See it work on five years of a sample DBMS end-sem exam.</p>
          <button className="btn btn-primary" onClick={onSample}>
            Try with sample papers
          </button>
        </div>
      ) : (
        <>
          <table className="paper-table">
            <thead>
              <tr>
                <th>Paper</th>
                <th>Year</th>
                <th>Questions found</th>
                <th aria-label="Remove" />
              </tr>
            </thead>
            <tbody>
              {[...papers]
                .sort((a, b) => a.year - b.year)
                .map((p) => (
                  <tr key={p.id}>
                    <td className="paper-name">{p.name}</td>
                    <td>
                      <input
                        className="year-input"
                        inputMode="numeric"
                        value={p.year}
                        onChange={(e) => updateYear(p.id, Number(e.target.value.replace(/\D/g, "").slice(0, 4)) || p.year)}
                        aria-label={`Year of ${p.name}`}
                      />
                    </td>
                    <td>{splitQuestions(p).length}</td>
                    <td className="row-actions">
                      {editable && <Link to={`/papers/${p.id}`}>Edit text</Link>}
                      <button
                        className="link-btn"
                        onClick={() => {
                          if (!editable || window.confirm(`Remove ${p.name} from this course?`)) remove(p.id);
                        }}
                        aria-label={`Remove ${p.name}`}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {!hideActions && <div className="analyze-row">
            <p className="muted">
              {distinctYears < 2
                ? "Add papers from at least two different years to spot repeats and trends."
                : `${papers.length} papers across ${distinctYears} years.`}
            </p>
            <button className="btn btn-primary" onClick={onAnalyze} disabled={busy || papers.length === 0}>
              {busy ? "Analysing…" : analyzeLabel}
            </button>
          </div>}
        </>
      )}
    </section>
  );
}
