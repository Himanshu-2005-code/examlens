import type { PageProps } from "../App";
import { PracticeAnswer } from "../components/AnswerBox";
import { Gate } from "../components/Gate";
import { TrendBadge } from "../components/Overview";
import { PageHeader } from "../components/Shell";
import { bloomLevel, questionType } from "../engine/classify";
import { keyPoints } from "../engine/marking";
import type { Confidence } from "../engine/plan";
import { learnLinks } from "../components/learnLinks";
import { Link, navigate } from "../state/router";
import { useStore } from "../state/store";

const RATE: Array<[Confidence, string]> = [
  ["dont", "Don't know"],
  ["shaky", "Shaky"],
  ["know", "I know this"],
];

export function TopicPage({ course, result, topicId }: PageProps & { topicId: string }) {
  const { updateCourse } = useStore();
  return (
    <Gate result={result}>
      {(analysis) => {
        const index = analysis.topics.findIndex((t) => t.id === topicId);
        const topic = analysis.topics[index];
        if (!topic) {
          return (
            <div className="empty-state">
              <p>This topic no longer exists — the papers changed. </p>
              <Link to="/topics">See all topics</Link>
            </div>
          );
        }
        const prev = analysis.topics[index - 1];
        const next = analysis.topics[index + 1];
        const conf = course.confidence[topic.label];
        const note = course.notes[topic.label] ?? "";
        const points = keyPoints(topic);
        const practiceQ = topic.repeats[0]?.text ?? topic.questions[0].text;
        const practiceMarks = topic.questions.find((q) => q.marks !== null)?.marks ?? 5;
        const maxMarks = Math.max(1, ...Object.values(topic.marksByYear));

        return (
          <div>
            <p className="small">
              <Link to="/topics">← All topics</Link>
            </p>
            <PageHeader
              title={topic.label}
              lede={`Rank ${index + 1} of ${analysis.topics.length} · asked in ${topic.years.length} of ${analysis.years.length} papers${topic.cycle ? ` · every ${topic.cycle} papers` : ""}`}
            >
              <TrendBadge topic={topic} />
            </PageHeader>

            <div className="stats">
              <div className="stat stat-hl">
                <div className="stat-value">{Math.round(topic.probability * 100)}%</div>
                <div className="stat-label">chance it's in your next paper</div>
              </div>
              <div className="stat">
                <div className="stat-value">{topic.expectedMarks.toFixed(1)}</div>
                <div className="stat-label">marks expected</div>
              </div>
              <div className="stat">
                <div className="stat-value">{topic.questions.length}</div>
                <div className="stat-label">past questions</div>
              </div>
              <div className="stat">
                <div className="stat-value">{topic.repeats.length}</div>
                <div className="stat-label">repeated questions</div>
              </div>
            </div>

            <div className="two-col">
              <section>
                <h2 className="section-title">Marks by year</h2>
                <div className="year-bars">
                  {analysis.years.map((y) => (
                    <div key={y} className="year-bar">
                      <span className="bar" style={{ height: `${Math.max(4, (topic.marksByYear[y] / maxMarks) * 100)}%` }} data-empty={topic.marksByYear[y] ? undefined : true} />
                      <span className="small muted">{y}</span>
                      <span className="small">{topic.marksByYear[y] ? Math.round(topic.marksByYear[y]) : "–"}</span>
                    </div>
                  ))}
                </div>
                <p className="label">Key terms</p>
                <div className="chips">
                  {topic.keywords.map((k) => (
                    <span key={k} className="chip">
                      {k}
                    </span>
                  ))}
                </div>
              </section>
              <section>
                <h2 className="section-title">How well do you know it?</h2>
                <div className="rate-row">
                  {RATE.map(([c, label]) => (
                    <button
                      key={c}
                      className={`btn rate rate-${c} ${conf === c ? "is-on" : ""}`}
                      onClick={() =>
                        updateCourse(course.id, (cur) => ({ confidence: { ...cur.confidence, [topic.label]: c } }))
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <label className="label" htmlFor="notes">
                  My notes
                </label>
                <textarea
                  id="notes"
                  className="notes"
                  rows={8}
                  value={note}
                  placeholder="Definitions, a diagram to remember, a worked example… Saved automatically on this device."
                  onChange={(e) =>
                    updateCourse(course.id, (cur) => ({ notes: { ...cur.notes, [topic.label]: e.target.value } }))
                  }
                />
              </section>
            </div>

            <h2 className="section-title">Every time it was asked</h2>
            <ul className="q-list q-cards">
              {topic.questions.map((x) => (
                <li key={x.id}>
                  <span className="q-meta">
                    {x.year} · {x.label}
                    {x.marks !== null ? ` · ${x.marks}m` : ""}
                  </span>
                  <span>
                    {x.text} <span className="tag">{questionType(x.text)}</span>
                    <span className="tag">{bloomLevel(x.text)}</span>
                  </span>
                </li>
              ))}
            </ul>

            <h2 className="section-title">Write an answer</h2>
            <p className="muted small">Answer the way this topic is usually asked, then check it against the key points from past papers.</p>
            <PracticeAnswer key={topic.id} question={practiceQ} marks={practiceMarks} points={points} />

            <p className="muted small learn-links">
              Want another explanation? Search:{" "}
              {learnLinks(topic.label, course.name).map((l) => (
                <a key={l.name} href={l.url} target="_blank" rel="noreferrer">
                  {l.name}
                </a>
              ))}
            </p>

            <nav className="pager">
              {prev ? (
                <button className="btn" onClick={() => navigate(`/topics/${prev.id}`)}>
                  ← {prev.label}
                </button>
              ) : (
                <span />
              )}
              {next && (
                <button className="btn" onClick={() => navigate(`/topics/${next.id}`)}>
                  {next.label} →
                </button>
              )}
            </nav>
          </div>
        );
      }}
    </Gate>
  );
}
