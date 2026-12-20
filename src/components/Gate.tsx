import type { ReactNode } from "react";
import type { Analysis } from "../engine/analyze";
import { Link } from "../state/router";
import type { AnalysisState } from "../state/useAnalysis";
import { Loading } from "./Shell";

/** Shows a loading or problem state until the analysis is ready. */
export function Gate({ result, children }: { result: AnalysisState; children: (a: Analysis) => ReactNode }) {
  if (result.analysis) return <>{children(result.analysis)}</>;
  if (result.busy) return <Loading />;
  if (result.error === "no-questions") {
    return (
      <div className="empty-state">
        <p className="topic-name">No questions were found in these papers.</p>
        <p className="muted small">
          Check that questions are numbered like “Q1.” or “1.”. You can fix a paper's text on the{" "}
          <Link to="/papers">Past papers</Link> page.
        </p>
      </div>
    );
  }
  if (result.error) {
    return (
      <p className="errors" role="alert">
        {result.error}
      </p>
    );
  }
  return <Loading />;
}
