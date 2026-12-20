import { useEffect, useRef, useState } from "react";
import type { Analysis } from "../engine/analyze";
import { TrendBadge } from "./Overview";
import { learnLinks } from "./learnLinks";
import { bloomLevel, questionType } from "../engine/classify";

type SortKey = "priority" | "frequency" | "recent" | "marks";

export function TopicsView({ analysis, openId, course }: { analysis: Analysis; openId: string | null; course: string }) {
  const [sort, setSort] = useState<SortKey>("priority");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(new Set(openId ? [openId] : []));
  const refs = useRef(new Map<string, HTMLLIElement>());

  useEffect(() => {
    if (!openId) return;
    requestAnimationFrame(() => refs.current.get(openId)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, [openId]);

  const q = query.trim().toLowerCase();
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
      if (sort === "marks") return b.totalMarks - a.totalMarks;
      return b.expectedMarks - a.expectedMarks;
    });

  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div>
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
            <option value="marks">Total marks so far</option>
          </select>
        </label>
      </div>
      {topics.length === 0 && <p className="muted">No topic matches “{query}”.</p>}
      <ul className="topic-list">
        {topics.map((t) => {
          const isOpen = open.has(t.id);
          return (
            <li key={t.id} ref={(el) => void (el ? refs.current.set(t.id, el) : refs.current.delete(t.id))}>
              <button className="topic-head" onClick={() => toggle(t.id)} aria-expanded={isOpen}>
                <span className="topic-name">{t.label}</span>
                <span className="year-dots" aria-label={`Asked in ${t.years.join(", ")}`}>
                  {analysis.years.map((y) => (
                    <span key={y} className={`dot ${t.years.includes(y) ? "on" : ""}`} title={String(y)} />
                  ))}
                </span>
                <span className="muted small">{Math.round(t.probability * 100)}% next</span>
                <TrendBadge topic={t} />
                <span className="chev" aria-hidden>
                  {isOpen ? "−" : "+"}
                </span>
              </button>
              {isOpen && (
                <div className="topic-body">
                  <p className="muted small">
                    Key terms: {t.keywords.join(", ")} · {t.totalMarks.toFixed(0)} marks across {t.years.length} papers
                    {t.cycle ? ` · asked every ${t.cycle} papers` : ""}
                  </p>
                  <p className="learn-links small">
                    Learn it:{" "}
                    {learnLinks(t.label, course).map((l) => (
                      <a key={l.name} href={l.url} target="_blank" rel="noreferrer">
                        {l.name}
                      </a>
                    ))}
                  </p>
                  <ul className="q-list">
                    {t.questions.map((x) => (
                      <li key={x.id}>
                        <span className="q-meta">
                          {x.year} · {x.label}
                          {x.marks !== null ? ` · ${x.marks}m` : ""}
                        </span>
                        <span>
                          {x.text}{" "}
                          <span className="tag">{questionType(x.text)}</span>
                          <span className="tag">{bloomLevel(x.text)}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
