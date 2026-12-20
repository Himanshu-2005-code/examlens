import type { BacktestResult } from "../engine/backtest";
import { CountUp } from "./CountUp";

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function AccuracyView({ result, years }: { result: BacktestResult | null; years: number[] }) {
  if (!result) {
    return (
      <div className="empty-state">
        <p className="topic-name">Add papers from at least three different years to check accuracy.</p>
        <p className="muted small">
          ExamLens checks itself by hiding your latest paper, predicting it from the older ones, and comparing. That
          needs two earlier years to learn from. You have {years.length}.
        </p>
      </div>
    );
  }
  const lift = result.randomCovered > 0 ? result.marksCovered / result.randomCovered : 0;
  return (
    <div>
      <p className="muted">
        Other tools quote an accuracy figure you can't check. ExamLens tests itself on <strong>your</strong> papers: it
        hides a past paper, predicts it using only the papers before it, then checks what it got right.
      </p>
      <div className="stats">
        <div className="stat stat-hl">
          <div className="stat-value">
            <CountUp value={pct(result.marksCovered)} />
          </div>
          <div className="stat-label">of the hidden paper's marks were in our top topics</div>
        </div>
        <div className="stat">
          <div className="stat-value">
            <CountUp value={pct(result.randomCovered)} />
          </div>
          <div className="stat-label">if you had picked the same number of topics at random</div>
        </div>
        <div className="stat">
          <div className="stat-value">{lift ? `${lift.toFixed(1)}×` : "—"}</div>
          <div className="stat-label">better than random</div>
        </div>
        <div className="stat">
          <div className="stat-value">
            <CountUp value={pct(result.hitRate)} />
          </div>
          <div className="stat-label">of our top topics actually appeared</div>
        </div>
      </div>

      {result.years.map((y) => (
        <section key={y.year} className="backtest-year">
          <h2 className="section-title">
            Predicting {y.year} from {y.trainedOn[0]}–{y.trainedOn.at(-1)}
          </h2>
          <p className="muted small">
            Studying the top {y.k} predicted topics would have covered <strong>{pct(y.marksCovered)}</strong> of the{" "}
            {y.year} paper's marks ({pct(y.randomCovered)} by chance). {pct(y.unseenShare)} of its marks were on topics
            never asked before, which no method could have predicted.
          </p>
          <ol className="bt-list">
            {y.predicted.map((p) => (
              <li key={p.label} className={p.hit ? "hit" : "miss"}>
                <span className="bt-mark" aria-label={p.hit ? "appeared" : "did not appear"}>
                  {p.hit ? "✓" : "✗"}
                </span>
                <span className="topic-name">{p.label}</span>
                <span className="muted small">{pct(p.probability)} predicted</span>
              </li>
            ))}
          </ol>
        </section>
      ))}
      <p className="muted small">
        "Top topics" means the top 30% of topics ExamLens ranked, at least three. A paper's marks are matched to topics by
        the same similarity measure the app uses everywhere else.
      </p>
    </div>
  );
}
