import type { Analysis } from "../engine/analyze";
import type { BacktestResult } from "../engine/backtest";
import { Link, navigate } from "../state/router";

/** Shown once, right after set-up: the headline results and where to go. */
export function Findings({ analysis, backtest }: { analysis: Analysis; backtest: BacktestResult | null }) {
  const top = analysis.topics.slice(0, 3);
  const lift = backtest && backtest.randomCovered > 0 ? backtest.marksCovered / backtest.randomCovered : 0;
  return (
    <section className="findings" aria-label="Here's what we found">
      <div className="card-head">
        <h2>Here's what we found</h2>
        <button className="link-btn small" onClick={() => navigate("/dashboard")}>
          Close
        </button>
      </div>
      <ul className="findings-list">
        <li>
          <strong>{analysis.topics.length} topics</strong> in {analysis.questions.length} questions from {analysis.papers.length} papers.
        </li>
        <li>
          Most likely next: <strong>{top.map((t) => t.label).join(", ")}</strong>.
        </li>
        <li>
          <strong>{analysis.repeats.length} questions</strong> were asked again in later years.
        </li>
        {backtest && (
          <li>
            Tested on your own past papers, the top topics covered <strong>{Math.round(backtest.marksCovered * 100)}%</strong> of the marks —{" "}
            {lift ? `${lift.toFixed(1)}× better than guessing` : "see the accuracy check"}.
          </li>
        )}
      </ul>
      <div className="row-left">
        <Link to="/topics" className="btn btn-primary">
          Start with the topics →
        </Link>
        <Link to="/repeats" className="btn">
          See repeated questions
        </Link>
      </div>
    </section>
  );
}
