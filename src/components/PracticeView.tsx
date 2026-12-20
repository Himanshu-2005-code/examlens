import { useMemo, useState } from "react";
import type { Analysis } from "../engine/analyze";
import type { Confidence } from "../engine/plan";
import { learnLinks } from "./learnLinks";

interface Props {
  analysis: Analysis;
  course: string;
  confidence: Record<string, Confidence>;
  setConfidence: (label: string, c: Confidence | null) => void;
  onPlan: () => void;
}

const RATINGS: Array<[Confidence, string, string]> = [
  ["dont", "Don't know", "1"],
  ["shaky", "Shaky", "2"],
  ["know", "I know this", "3"],
];

export function PracticeView({ analysis, course, confidence, setConfidence, onPlan }: Props) {
  // Likeliest topics first, unrated ones before rated ones.
  const order = useMemo(() => analysis.topics.map((t) => t.label), [analysis]);
  const [index, setIndex] = useState(() => {
    const i = order.findIndex((l) => !confidence[l]);
    return i < 0 ? 0 : i;
  });
  const [showAll, setShowAll] = useState(false);
  const topic = analysis.topics[index % analysis.topics.length];
  const rated = order.filter((l) => confidence[l]).length;
  const counts = { know: 0, shaky: 0, dont: 0 };
  for (const l of order) if (confidence[l]) counts[confidence[l]]++;

  const rate = (c: Confidence) => {
    setConfidence(topic.label, c);
    setShowAll(false);
    setIndex((i) => (i + 1) % analysis.topics.length);
  };

  const question = topic.repeats[0]?.text ?? topic.questions[0].text;

  return (
    <div
      className="practice-wrap"
      onKeyDown={(e) => {
        const r = RATINGS.find(([, , key]) => key === e.key);
        if (r) rate(r[0]);
      }}
    >
      <div className="practice-progress">
        <span className="muted small">
          {rated}/{order.length} topics rated · {counts.dont} don't know · {counts.shaky} shaky · {counts.know} known
        </span>
        <span className="progress-bar" aria-hidden>
          <span style={{ width: `${(rated / Math.max(1, order.length)) * 100}%` }} />
        </span>
      </div>

      <article key={topic.id} className="flashcard" tabIndex={0} aria-live="polite">
        <p className="eyebrow">
          Topic {(index % analysis.topics.length) + 1} of {order.length} · {Math.round(topic.probability * 100)}% likely next
          paper
        </p>
        <h2 className="flash-topic">{topic.label}</h2>
        <p className="flash-q">{question}</p>
        <p className="muted small">Could you write a full-marks answer to this right now?</p>
        <div className="rate-row">
          {RATINGS.map(([c, label, key]) => (
            <button
              key={c}
              className={`btn rate rate-${c} ${confidence[topic.label] === c ? "is-on" : ""}`}
              onClick={() => rate(c)}
            >
              {label} <kbd>{key}</kbd>
            </button>
          ))}
        </div>
        <div className="flash-foot">
          <button className="link-btn" onClick={() => setShowAll((s) => !s)}>
            {showAll ? "Hide" : "Show"} all {topic.questions.length} past wordings
          </button>
          <span className="learn-links">
            Learn it:{" "}
            {learnLinks(topic.label, course).map((l) => (
              <a key={l.name} href={l.url} target="_blank" rel="noreferrer">
                {l.name}
              </a>
            ))}
          </span>
        </div>
        {showAll && (
          <ul className="q-list flash-all">
            {topic.questions.map((q) => (
              <li key={q.id}>
                <span className="q-meta">
                  {q.year} · {q.label}
                </span>
                <span>{q.text}</span>
              </li>
            ))}
          </ul>
        )}
      </article>

      <div className="practice-nav">
        <button className="btn" onClick={() => setIndex((i) => (i - 1 + order.length) % order.length)}>
          ← Previous
        </button>
        <button className="btn" onClick={() => setIndex((i) => (i + 1) % order.length)}>
          Skip →
        </button>
        <div className="spacer" />
        {rated > 0 && (
          <button className="btn btn-primary" onClick={onPlan}>
            See my plan, weak topics first →
          </button>
        )}
      </div>
      <p className="muted small">
        Tip: press 1, 2 or 3 to rate. Your ratings stay on this device and reshape the revision plan: "don't know" topics
        get about twice the time of ones you know.
      </p>
    </div>
  );
}
