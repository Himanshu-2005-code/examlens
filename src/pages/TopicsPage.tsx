import { useState } from "react";
import type { PageProps } from "../App";
import { Gate } from "../components/Gate";
import { TrendBadge } from "../components/Overview";
import { PageHeader } from "../components/Shell";
import { Link } from "../state/router";

type SortKey = "priority" | "frequency" | "recent" | "weak";

export function TopicsPage({ course, result }: PageProps) {
  const [sort, setSort] = useState<SortKey>("priority");
  const [query, setQuery] = useState("");
  return (
    <Gate result={result}>
      {(analysis) => {
        const q = query.trim().toLowerCase();
        const rank = { dont: 0, shaky: 1, undefined: 2, know: 3 } as Record<string, number>;
        const topics = analysis.topics
          .filter(
            (t) =>
              !q ||
              t.label.toLowerCase().includes(q) ||
              t.keywords.some((k) => k.includes(q)) ||
              t.questions.some((x) => x.text.toLowerCase().includes(q)),
          )
          .sort((a, b) => {
            if (sort === "frequency") return b.years.length - a.years.length || b.expectedMarks - a.expectedMarks;
            if (sort === "recent") return (b.years.at(-1) ?? 0) - (a.years.at(-1) ?? 0) || b.expectedMarks - a.expectedMarks;
            if (sort === "weak")
              return rank[String(course.confidence[a.label])] - rank[String(course.confidence[b.label])] || b.expectedMarks - a.expectedMarks;
            return b.expectedMarks - a.expectedMarks;
          });
        return (
          <div>
            <PageHeader title="Topics" lede={`${analysis.topics.length} topics found in ${analysis.questions.length} questions. Open one to study it.`} />
            <div className="toolbar">
              <input
                className="search"
                type="search"
                placeholder="Search topics or questions…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search topics"
              />
              <label className="muted small">
                Sort by{" "}
                <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                  <option value="priority">Expected marks</option>
                  <option value="frequency">How often asked</option>
                  <option value="recent">Most recent</option>
                  <option value="weak">My weakest first</option>
                </select>
              </label>
            </div>
            {topics.length === 0 && <p className="muted">No topic matches “{query}”.</p>}
            <ul className="topic-list">
              {topics.map((t) => {
                const conf = course.confidence[t.label];
                return (
                  <li key={t.id}>
                    <Link to={`/topics/${t.id}`} className="topic-head">
                      <span className="topic-name">{t.label}</span>
                      <span className="year-dots" aria-label={`Asked in ${t.years.join(", ")}`}>
                        {analysis.years.map((y) => (
                          <span key={y} className={`dot ${t.years.includes(y) ? "on" : ""}`} title={String(y)} />
                        ))}
                      </span>
                      <span className="muted small">{Math.round(t.probability * 100)}% next</span>
                      <TrendBadge topic={t} />
                      <span className={`conf conf-${conf ?? "none"}`} title="Your practice rating">
                        {conf === "know" ? "known" : conf === "shaky" ? "shaky" : conf === "dont" ? "weak" : "—"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      }}
    </Gate>
  );
}
