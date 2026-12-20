import { useMemo } from "react";
import { CountUp } from "./CountUp";
import type { Analysis, Topic } from "../engine/analyze";
import { BLOOM_ORDER, TYPE_ORDER, bloomLevel, mixOf, questionType } from "../engine/classify";

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function TrendBadge({ topic }: { topic: Topic }) {
  if (topic.due) {
    return (
      <span className="badge badge-due" title={`Asked every ${topic.cycle} papers, and the next paper is on that cycle`}>
        ⟳ due
      </span>
    );
  }
  const text = { rising: "↑ rising", fading: "↓ fading", steady: "steady", new: "new" }[topic.trend];
  return <span className={`badge badge-${topic.trend}`}>{text}</span>;
}

/** Tinted cell whose text stays readable: dark text on light tints, white on strong ones. */
function cellStyle(rgbVar: string, alpha: number, whiteFrom = 0.6) {
  return {
    background: `rgba(var(${rgbVar}), ${alpha.toFixed(2)})`,
    color: alpha >= whiteFrom ? "#fff" : "var(--ink)",
  };
}

const TYPE_LABEL = { theory: "Theory", numerical: "Numerical", code: "Code / query", diagram: "Diagram" };
const BLOOM_LABEL = {
  remember: "Remember",
  understand: "Understand",
  apply: "Apply",
  analyze: "Analyse",
  evaluate: "Evaluate",
  create: "Create",
};

function StackBar<K extends string>({
  parts,
  labels,
  title,
}: {
  parts: Record<K, number>;
  labels: Record<K, string>;
  title: string;
}) {
  const keys = Object.keys(parts) as K[];
  const total = keys.reduce((s, k) => s + parts[k], 0) || 1;
  return (
    <div className="stackbar">
      <p className="label">{title}</p>
      <div className="stack" role="img" aria-label={keys.map((k) => `${labels[k]} ${pct(parts[k] / total)}`).join(", ")}>
        {keys.map((k, i) =>
          parts[k] ? (
            <span key={k} className={`segbtn seg-${i}`} style={{ width: pct(parts[k] / total) }} title={`${labels[k]}: ${pct(parts[k] / total)}`} />
          ) : null,
        )}
      </div>
      <ul className="legend">
        {keys.map((k, i) =>
          parts[k] ? (
            <li key={k}>
              <span className={`swatch seg-${i}`} />
              {labels[k]} <strong>{pct(parts[k] / total)}</strong>
            </li>
          ) : null,
        )}
      </ul>
    </div>
  );
}

export function Overview({ analysis, onOpenTopic }: { analysis: Analysis; onOpenTopic: (id: string) => void }) {
  const top = analysis.topics.slice(0, 6);
  const due = analysis.topics.filter((t) => t.due);
  const typeMix = useMemo(() => mixOf(analysis.questions, TYPE_ORDER, questionType), [analysis]);
  const bloomMix = useMemo(() => mixOf(analysis.questions, BLOOM_ORDER, bloomLevel), [analysis]);
  const useMarks = analysis.marksCoverage > 0.5;
  const totalExpected = analysis.topics.reduce((s, t) => s + t.expectedMarks, 0) || 1;
  const weightTop = analysis.topics.slice(0, 8);
  const weightRest = 1 - weightTop.reduce((s, t) => s + t.expectedMarks, 0) / totalExpected;
  const shown = analysis.topics.slice(0, 14);
  const maxMarks = Math.max(1, ...shown.flatMap((t) => Object.values(t.marksByYear)));
  const repeatedQuestions = analysis.repeats.reduce((s, r) => s + r.occurrences.length, 0);
  const repeatShare = analysis.questions.length ? repeatedQuestions / analysis.questions.length : 0;
  const topShare =
    top.reduce((s, t) => s + t.expectedMarks, 0) / Math.max(1, analysis.topics.reduce((s, t) => s + t.expectedMarks, 0));

  return (
    <div className="overview">
      <div className="stats">
        <Stat value={analysis.papers.length} label="papers" />
        <Stat value={analysis.questions.length} label="questions" />
        <Stat value={analysis.topics.length} label="topics found" />
        <Stat value={pct(repeatShare)} label="of questions repeat across years" highlight />
      </div>

      <div className="insight">
        <strong>{top.length} topics</strong> carry about <strong>{pct(topShare)}</strong> of the marks we expect in your next
        paper. Start there.
      </div>

      <h2 className="section-title">Must-do topics</h2>
      <ol className="must-do">
        {top.map((t, i) => (
          <li key={t.id}>
            <button className="must-do-item" onClick={() => onOpenTopic(t.id)}>
              <span className="rank">{i + 1}</span>
              <span className="must-do-main">
                <span className="topic-name">{t.label}</span>
                <span className="muted small">
                  asked in {t.years.length} of {analysis.years.length} papers · ~{t.expectedMarks.toFixed(1)} marks expected
                </span>
              </span>
              <span className="prob">
                <span className="prob-bar" aria-hidden>
                  <span style={{ width: pct(t.probability) }} />
                </span>
                <span className="prob-num">{pct(t.probability)}</span>
              </span>
              <TrendBadge topic={t} />
            </button>
          </li>
        ))}
      </ol>

      {due.length > 0 && (
        <div className="insight insight-due">
          <strong>Due this time:</strong> {due.map((t) => `${t.label} (every ${t.cycle} papers)`).join(", ")}. These
          topics come back on a regular cycle, and your next paper is on it.
        </div>
      )}

      <div className="two-col">
        <div>
          <h2 className="section-title">Expected marks share</h2>
          <ul className="weight-list">
            {weightTop.map((t) => (
              <li key={t.id}>
                <button className="weight-row" onClick={() => onOpenTopic(t.id)}>
                  <span className="weight-name">{t.label}</span>
                  <span className="weight-bar" aria-hidden>
                    <span style={{ width: pct(t.expectedMarks / totalExpected / (weightTop[0].expectedMarks / totalExpected)) }} />
                  </span>
                  <span className="prob-num">{pct(t.expectedMarks / totalExpected)}</span>
                </button>
              </li>
            ))}
            {weightRest > 0.005 && (
              <li className="weight-row weight-rest">
                <span className="weight-name muted">{analysis.topics.length - weightTop.length} other topics</span>
                <span />
                <span className="prob-num">{pct(weightRest)}</span>
              </li>
            )}
          </ul>
        </div>
        <div>
          <h2 className="section-title">What the paper asks for</h2>
          <StackBar
            title={`Question types, by ${useMarks ? "marks" : "count"}`}
            parts={useMarks ? typeMix.marks : typeMix.counts}
            labels={TYPE_LABEL}
          />
          <StackBar
            title={`Thinking level (Bloom's taxonomy), by ${useMarks ? "marks" : "count"}`}
            parts={useMarks ? bloomMix.marks : bloomMix.counts}
            labels={BLOOM_LABEL}
          />
          <p className="muted small">Practise in the same mix: if a third of the marks are numericals, so is a third of your revision.</p>
        </div>
      </div>

      <h2 className="section-title">Topic × year heat map</h2>
      <p className="muted small">Darker cells mean more marks on that topic in that year's paper. Click a row to see its questions.</p>
      <div className="heatmap-wrap">
        <table className="heatmap">
          <thead>
            <tr>
              <th />
              {analysis.years.map((y) => (
                <th key={y}>{y}</th>
              ))}
              <th className="next-col">Next</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((t) => (
              <tr key={t.id} onClick={() => onOpenTopic(t.id)}>
                <th scope="row">{t.label}</th>
                {analysis.years.map((y) => {
                  const m = t.marksByYear[y] ?? 0;
                  return (
                    <td key={y} title={m ? `${m.toFixed(0)} marks in ${y}` : `Not asked in ${y}`}>
                      <span
                        className="cell"
                        style={m ? cellStyle("--heat", 0.18 + 0.82 * (m / maxMarks)) : undefined}
                        data-empty={m ? undefined : true}
                      >
                        {m ? Math.round(m) : ""}
                      </span>
                    </td>
                  );
                })}
                <td className="next-col">
                  <span className="cell cell-next" style={cellStyle("--pen-rgb", 0.15 + 0.6 * t.probability, 2)}>
                    {pct(t.probability)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Stat({ value, label, highlight }: { value: number | string; label: string; highlight?: boolean }) {
  return (
    <div className={`stat ${highlight ? "stat-hl" : ""}`}>
      <div className="stat-value">
        <CountUp value={value} />
      </div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
