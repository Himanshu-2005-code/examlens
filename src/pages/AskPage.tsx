import { useEffect, useMemo, useState } from "react";
import type { PageProps } from "../App";
import { Gate } from "../components/Gate";
import { PageHeader } from "../components/Shell";
import type { Analysis } from "../engine/analyze";
import { searchQuestions } from "../engine/search";
import { embed, useAiStatus } from "../lib/ai";
import { Link, useRoute } from "../state/router";

const EXAMPLES = ["How does the database come back after a crash?", "A money transfer that must be all or nothing", "Compare B+ tree and hash indexing"];

export function AskPage({ result }: PageProps) {
  return <Gate result={result}>{(analysis) => <Ask analysis={analysis} />}</Gate>;
}

function Ask({ analysis }: { analysis: Analysis }) {
  const { query: params } = useRoute();
  const [text, setText] = useState(params.get("q") ?? "");
  const [submitted, setSubmitted] = useState(params.get("q") ?? "");
  const [vectors, setVectors] = useState<{ q: string; query: number[]; questions: Record<string, number[]> } | null>(null);
  const ai = useAiStatus();

  useEffect(() => {
    if (!submitted.trim() || !analysis.semantic) return;
    let alive = true;
    void embed([submitted, ...analysis.questions.map((q) => q.text)]).then((v) => {
      if (alive && v) setVectors({ q: submitted, query: v[submitted], questions: v });
    });
    return () => {
      alive = false;
    };
  }, [submitted, analysis]);

  const smart = vectors?.q === submitted;
  const hits = useMemo(
    () => searchQuestions(submitted, analysis, smart ? vectors!.query : null, smart ? vectors!.questions : null),
    [submitted, analysis, smart, vectors],
  );
  const years = new Set(hits.map((h) => h.question.year));

  function go(q: string) {
    setText(q);
    setSubmitted(q);
  }

  return (
    <div>
      <PageHeader
        title="Ask your papers"
        lede="Type a question in your own words. ExamLens finds every past question that asked the same thing, even when the wording is different."
      />
      <form
        className="ask-form panel-card"
        onSubmit={(e) => {
          e.preventDefault();
          go(text);
        }}
      >
        <label htmlFor="ask" className="sr-only">
          Your question
        </label>
        <input
          id="ask"
          className="ask-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. how does the database recover after a crash?"
          autoComplete="off"
        />
        <button className="btn btn-primary" type="submit" disabled={!text.trim()}>
          Ask
        </button>
      </form>
      <div className="chips ask-examples">
        <span className="muted small">Try:</span>
        {EXAMPLES.map((e) => (
          <button key={e} className="chip" onClick={() => go(e)}>
            {e}
          </button>
        ))}
      </div>
      <p className="muted small ask-mode">
        {analysis.semantic
          ? "🧠 Matching by meaning with on-device AI (Hugging Face Transformers.js)."
          : ai.state === "loading"
            ? "AI model is loading; showing keyword matches for now."
            : "Matching by keywords. Turn on AI in Settings to match by meaning."}
      </p>

      {submitted.trim() && (
        <section aria-live="polite">
          {hits.length === 0 ? (
            <p className="muted">No past question asked this. It may be new, or try other words.</p>
          ) : (
            <>
              <p className="ask-summary">
                <strong>
                  Asked {hits.length} time{hits.length === 1 ? "" : "s"}
                </strong>{" "}
                across {years.size} year{years.size === 1 ? "" : "s"}.
              </p>
              <ol className="ask-results">
                {hits.map((h, i) => (
                  <li key={h.question.id} className="panel-card ask-hit" style={{ animationDelay: `${i * 40}ms` }}>
                    <div className="ask-meta">
                      <span className="badge">{h.question.year}</span>
                      {h.question.marks !== null && <span className="badge">{h.question.marks} marks</span>}
                      <span className={`match match-${h.match}`}>
                        {h.match === "best" ? "Best match" : h.match === "close" ? "Close match" : "Same topic"}
                      </span>
                    </div>
                    <p>{h.question.text}</p>
                    {h.topic && (
                      <Link to={`/topics/${h.topic.id}`} className="small">
                        Topic: {h.topic.label} · asked in {h.topic.years.length} of {analysis.years.length} years →
                      </Link>
                    )}
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      )}
    </div>
  );
}
