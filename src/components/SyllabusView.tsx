import { useEffect, useMemo, useState } from "react";
import type { Analysis } from "../engine/analyze";
import { mapSyllabus, splitSyllabus } from "../engine/syllabus";
import { embed } from "../lib/ai";

interface Props {
  analysis: Analysis;
  syllabus: string;
  setSyllabus: (s: string) => void;
  onOpenTopic: (id: string) => void;
}

const STATUS = {
  hot: { label: "Hot", note: "asked often and likely again" },
  asked: { label: "Asked", note: "has come up before" },
  never: { label: "Never asked", note: "not in any paper you added" },
} as const;

export function SyllabusView({ analysis, syllabus, setSyllabus, onOpenTopic }: Props) {
  const [unitVecs, setUnitVecs] = useState<{ text: string; v: Record<string, number[]> } | null>(null);
  useEffect(() => {
    if (!analysis.semantic || !syllabus.trim()) return;
    let alive = true;
    // Wait for typing to pause before asking the AI.
    const t = setTimeout(() => {
      void embed(splitSyllabus(syllabus)).then((v) => alive && v && setUnitVecs({ text: syllabus, v }));
    }, 400);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [syllabus, analysis]);
  const vecs = analysis.semantic && unitVecs?.text === syllabus ? unitVecs.v : null;
  const units = useMemo(() => (syllabus.trim() ? mapSyllabus(syllabus, analysis, 0.15, vecs) : []), [syllabus, analysis, vecs]);
  const counts = { hot: 0, asked: 0, never: 0 };
  units.forEach((u) => counts[u.status]++);

  return (
    <div className="syllabus">
      <label className="label" htmlFor="syllabus-box">
        Paste your syllabus (one unit or topic per line)
      </label>
      <textarea
        id="syllabus-box"
        rows={7}
        value={syllabus}
        onChange={(e) => setSyllabus(e.target.value)}
        placeholder={"Unit 1: Introduction, three schema architecture\nUnit 2: ER model ..."}
      />
      {units.length > 0 && (
        <>
          <p className="insight">
            <strong>{counts.hot}</strong> hot, <strong>{counts.asked}</strong> asked before, and{" "}
            <strong>{counts.never}</strong> never asked in your papers. A never-asked unit is either safe to skim or
            overdue — check with your teacher which it is.
          </p>
          <table className="syllabus-table">
            <thead>
              <tr>
                <th>Syllabus unit</th>
                <th>Status</th>
                <th>Past topics it covers</th>
              </tr>
            </thead>
            <tbody>
              {units.map((u, i) => (
                <tr key={i}>
                  <td>{u.text}</td>
                  <td>
                    <span className={`status status-${u.status}`} title={STATUS[u.status].note}>
                      {STATUS[u.status].label}
                    </span>
                  </td>
                  <td>
                    {u.topics.length ? (
                      <span className="topic-links">
                        {u.topics.map((t) => (
                          <button key={t.id} className="link-btn" onClick={() => onOpenTopic(t.id)}>
                            {t.label} ({t.questions.length}×)
                          </button>
                        ))}
                      </span>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
