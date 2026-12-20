import { useMemo } from "react";
import type { Analysis } from "../engine/analyze";
import { buildMockPaper } from "../engine/mockPaper";
import { download } from "../lib/export";

export function MockPaperView({ analysis, course }: { analysis: Analysis; course: string }) {
  const mock = useMemo(() => buildMockPaper(analysis), [analysis]);
  if (!mock) return <p className="muted">Not enough questions to build a paper.</p>;

  const asText = () =>
    [
      `${course} — Predicted paper (ExamLens)`,
      `Max. marks: ${mock.totalMarks}. Layout copied from the ${mock.patternYear} paper.`,
      "",
      ...mock.questions.map((q) => `${q.label}. ${q.text}${q.marks !== null ? ` [${q.marks}]` : ""}`),
    ].join("\n");

  return (
    <div>
      <div className="toolbar">
        <p className="muted small" style={{ margin: 0, flex: 1 }}>
          Same layout and marks as your {mock.patternYear} paper. Each slot is filled with the likeliest unused topic,
          worded the way it is usually asked. Sit it as a timed mock.
        </p>
        <button className="btn" onClick={() => download("examlens-predicted-paper.txt", asText(), "text/plain")}>
          Download (.txt)
        </button>
        <button className="btn" onClick={() => window.print()}>
          Print
        </button>
      </div>
      <article className="mock-paper">
        <header>
          <p className="eyebrow">Predicted paper</p>
          <h2>{course}</h2>
          <p className="muted small">
            Max. marks: {mock.totalMarks} · Time: 3 hours · Attempt all questions
          </p>
        </header>
        <ol className="mock-list">
          {mock.questions.map((q, i) => (
            <li key={i}>
              <span className="mock-label">{q.label}</span>
              <div>
                <p className="mock-text">{q.text}</p>
                <p className="mock-meta">
                  {q.topicLabel} · {Math.round(q.probability * 100)}% likely · asked in {q.seenIn.join(", ")}
                </p>
              </div>
              <span className="mock-marks">{q.marks !== null ? `[${q.marks}]` : ""}</span>
            </li>
          ))}
        </ol>
      </article>
    </div>
  );
}
