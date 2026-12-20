import type { Analysis } from "../engine/analyze";

export function RepeatsView({ analysis }: { analysis: Analysis }) {
  if (analysis.repeats.length === 0) {
    return (
      <p className="muted">
        No question was repeated across years. Add papers from more years, or loosen topic grouping in Settings.
      </p>
    );
  }
  return (
    <div>
      <p className="muted">
        These questions were asked, in nearly the same words, in more than one year. Practise these answers until you can
        write them from memory.
      </p>
      <ol className="repeat-list">
        {analysis.repeats.map((r, i) => (
          <li key={i} className="repeat">
            <div className="repeat-head">
              <span className="times">×{r.years.length}</span>
              <p className="repeat-text">{r.text}</p>
            </div>
            <div className="year-chips">
              {r.occurrences.map((o) => (
                <span key={o.questionId} className="chip" title={o.text}>
                  {o.year} {o.label}
                  {o.marks !== null ? ` · ${o.marks}m` : ""}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
