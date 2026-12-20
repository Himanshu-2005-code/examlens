import type { Analysis, Topic } from "../engine/analyze";

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function TrendBadge({ trend }: { trend: Topic["trend"] }) {
  const text = { rising: "↑ rising", fading: "↓ fading", steady: "steady", new: "new" }[trend];
  return <span className={`badge badge-${trend}`}>{text}</span>;
}

export function Overview({ analysis, onOpenTopic }: { analysis: Analysis; onOpenTopic: (id: string) => void }) {
  const top = analysis.topics.slice(0, 6);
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
              <TrendBadge trend={t.trend} />
            </button>
          </li>
        ))}
      </ol>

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
                        style={{ opacity: m ? 0.18 + 0.82 * (m / maxMarks) : 1 }}
                        data-empty={m ? undefined : true}
                      >
                        {m ? Math.round(m) : ""}
                      </span>
                    </td>
                  );
                })}
                <td className="next-col">
                  <span className="cell cell-next" style={{ opacity: 0.2 + 0.8 * t.probability }}>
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
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
