import { useMemo, useState } from "react";
import { markAnswer } from "../engine/marking";

interface Props {
  question: string;
  marks: number;
  points: string[];
  value: string;
  onChange: (v: string) => void;
  /** Show the key-point check (after submitting, or in free practice). */
  reveal: boolean;
  givenMarks?: number;
  onGiveMarks?: (m: number) => void;
}

/** A question with an answer area and, once revealed, a key-point self-check. */
export function AnswerBox({ question, marks, points, value, onChange, reveal, givenMarks, onGiveMarks }: Props) {
  const result = useMemo(() => markAnswer(value, points, marks), [value, points, marks]);
  return (
    <div className="answer-box">
      <p className="answer-q">{question}</p>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={Math.min(14, 4 + Math.round(marks))}
        placeholder="Write your answer here, as you would in the exam…"
        readOnly={reveal && onGiveMarks !== undefined}
      />
      <p className="muted small">
        {result.words} words · aim for about {result.targetWords} for {marks} marks
      </p>
      {reveal && (
        <div className="check">
          <p className="label">Terms past questions on this topic use</p>
          <ul className="check-list">
            {result.checks.map((c) => (
              <li key={c.point} className={c.found ? "ok" : "missing"}>
                <span aria-hidden>{c.found ? "✓" : "○"}</span> {c.point}
                {!c.found && <span className="muted small"> — not mentioned</span>}
              </li>
            ))}
          </ul>
          <p className="small">
            Suggested: <strong>{result.suggested}</strong> / {marks}, from these terms and your answer's length. Compare with your notes or textbook and adjust it.
          </p>
          {onGiveMarks && (
            <label className="small">
              Your mark:{" "}
              <input
                type="number"
                min={0}
                max={marks}
                step={0.5}
                value={givenMarks ?? result.suggested}
                onChange={(e) => onGiveMarks(Math.max(0, Math.min(marks, Number(e.target.value) || 0)))}
                className="year-input"
              />{" "}
              / {marks}
            </label>
          )}
        </div>
      )}
    </div>
  );
}

/** Free practice of one question: write, then check. */
export function PracticeAnswer({ question, marks, points }: { question: string; marks: number; points: string[] }) {
  const [value, setValue] = useState("");
  const [reveal, setReveal] = useState(false);
  return (
    <div>
      <AnswerBox question={question} marks={marks} points={points} value={value} onChange={setValue} reveal={reveal} />
      <div className="row">
        <button className="btn" onClick={() => setReveal((r) => !r)}>
          {reveal ? "Hide check" : "Check my answer"}
        </button>
      </div>
    </div>
  );
}
