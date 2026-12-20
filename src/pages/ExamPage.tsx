import { useEffect, useMemo, useState } from "react";
import type { PageProps } from "../App";
import { AnswerBox } from "../components/AnswerBox";
import { Gate } from "../components/Gate";
import { MockPaperView } from "../components/MockPaperView";
import { PageHeader } from "../components/Shell";
import type { Analysis } from "../engine/analyze";
import { keyPoints, markAnswer } from "../engine/marking";
import { buildMockPaper } from "../engine/mockPaper";
import { isoDate, useStore, type Course } from "../state/store";

type Tab = "paper" | "sit" | "history";

export function ExamPage({ course, result }: PageProps) {
  const [tab, setTab] = useState<Tab>("paper");
  return (
    <Gate result={result}>
      {(analysis) => (
        <div>
          <PageHeader
            title="Mock exam"
            lede="A predicted paper in your exam's layout. Read it, or sit it under time and mark yourself against the key points."
          />
          <div className="seg-tabs" role="tablist">
            {(
              [
                ["paper", "Predicted paper"],
                ["sit", "Sit the exam"],
                ["history", `My scores (${course.attempts.length})`],
              ] as Array<[Tab, string]>
            ).map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} className={`segbtn ${tab === id ? "active" : ""}`} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>
          {tab === "paper" && <MockPaperView analysis={analysis} course={course.name} />}
          {tab === "sit" && <ExamMode analysis={analysis} course={course} onDone={() => setTab("history")} />}
          {tab === "history" && <History course={course} />}
        </div>
      )}
    </Gate>
  );
}

interface Draft {
  phase: "ready" | "running" | "marking";
  answers: string[];
  given: Record<number, number>;
  endsAt: number;
  startedAt: number;
  /** The paper the answers belong to, so a changed paper starts fresh. */
  paper: string;
}

const draftKey = (courseId: string) => `examlens.exam.${courseId}`;

function loadDraft(courseId: string, paper: string): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey(courseId)) ?? "null") as Draft | null;
    return d && d.paper === paper ? d : null;
  } catch {
    return null;
  }
}

function ExamMode({ analysis, course, onDone }: { analysis: Analysis; course: Course; onDone: () => void }) {
  const { updateCourse } = useStore();
  const mock = useMemo(() => buildMockPaper(analysis), [analysis]);
  const total = mock?.totalMarks ?? 0;
  const paperId = mock ? mock.questions.map((q) => q.text).join("|").slice(0, 400) : "";
  // An exam in progress is kept if you leave the page or reload.
  const [draft] = useState(() => loadDraft(course.id, paperId));
  const [minutes, setMinutes] = useState(() => Math.min(180, Math.max(15, Math.round(total * 2.5))));
  const [phase, setPhase] = useState<Draft["phase"]>(() =>
    draft ? (draft.phase === "running" && Date.now() >= draft.endsAt ? "marking" : draft.phase) : "ready",
  );
  const [answers, setAnswers] = useState<string[]>(() => draft?.answers ?? []);
  const [given, setGiven] = useState<Record<number, number>>(() => draft?.given ?? {});
  const [endsAt, setEndsAt] = useState(() => draft?.endsAt ?? 0);
  const [now, setNow] = useState(() => Date.now());
  const [startedAt, setStartedAt] = useState(() => draft?.startedAt ?? 0);

  useEffect(() => {
    try {
      if (phase === "ready") localStorage.removeItem(draftKey(course.id));
      else localStorage.setItem(draftKey(course.id), JSON.stringify({ phase, answers, given, endsAt, startedAt, paper: paperId }));
    } catch {
      /* storage full: the exam still works, it just isn't kept */
    }
  }, [phase, answers, given, endsAt, startedAt, paperId, course.id]);

  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= endsAt) setPhase("marking");
    }, 1000);
    return () => clearInterval(t);
  }, [phase, endsAt]);

  const left = Math.max(0, endsAt - now);

  if (!mock) return <p className="muted">Not enough questions to build a paper.</p>;
  const pointsOf = (topicId: string) => {
    const t = analysis.topics.find((x) => x.id === topicId);
    return t ? keyPoints(t) : [];
  };

  if (phase === "ready") {
    return (
      <div className="panel-card exam-start">
        <h2>Ready when you are</h2>
        <p className="muted">
          {mock.questions.length} questions · {total} marks. Answer in the boxes, then mark yourself: ExamLens shows the key points
          past papers expect for each question and suggests a mark.
        </p>
        <label className="small">
          Time allowed{" "}
          <input
            type="number"
            min={5}
            max={240}
            value={minutes}
            onChange={(e) => setMinutes(Math.max(5, Math.min(240, Number(e.target.value) || 5)))}
            className="year-input"
          />{" "}
          minutes
        </label>
        <div className="row-left">
          <button
            className="btn btn-primary"
            onClick={() => {
              const t = Date.now();
              setStartedAt(t);
              setNow(t);
              setEndsAt(t + minutes * 60000);
              setAnswers(mock.questions.map(() => ""));
              setGiven({});
              setPhase("running");
            }}
          >
            Start the timer
          </button>
        </div>
      </div>
    );
  }

  const mm = Math.floor(left / 60000);
  const ss = Math.floor((left % 60000) / 1000);
  const suggestedOf = (i: number) => markAnswer(answers[i] ?? "", pointsOf(mock.questions[i].topicId), mock.questions[i].marks ?? 5).suggested;
  const score = mock.questions.reduce((s, _q, i) => s + (given[i] ?? suggestedOf(i)), 0);

  return (
    <div>
      <div className={`exam-bar ${phase === "running" && left < 5 * 60000 ? "urgent" : ""}`}>
        {phase === "running" ? (
          <>
            <span className="timer" aria-live="off">
              {String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")}
            </span>
            <span className="muted small">left · {answers.filter((a) => a.trim()).length}/{mock.questions.length} answered</span>
            <div className="spacer" />
            <button className="btn btn-primary" onClick={() => setPhase("marking")}>
              Finish and mark
            </button>
          </>
        ) : (
          <>
            <span className="timer">
              {score} / {total}
            </span>
            <span className="muted small">your marks so far</span>
            <div className="spacer" />
            <button
              className="btn btn-primary"
              onClick={() => {
                updateCourse(course.id, (c) => ({
                  attempts: [
                    ...c.attempts,
                    { date: isoDate(new Date()), score, total, minutes: Math.round((Date.now() - startedAt) / 60000) },
                  ],
                }));
                setPhase("ready");
                onDone();
              }}
            >
              Save score
            </button>
          </>
        )}
      </div>
      <ol className="exam-list">
        {mock.questions.map((q, i) => (
          <li key={i}>
            <p className="q-meta">
              {q.label} · {q.marks ?? 5} marks
            </p>
            <AnswerBox
              question={q.text}
              marks={q.marks ?? 5}
              points={pointsOf(q.topicId)}
              value={answers[i] ?? ""}
              onChange={(v) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)))}
              reveal={phase === "marking"}
              givenMarks={given[i]}
              onGiveMarks={(m) => setGiven((g) => ({ ...g, [i]: m }))}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}

function History({ course }: { course: Course }) {
  if (!course.attempts.length) {
    return <p className="muted">No mock exams yet. Sit one from the “Sit the exam” tab to start tracking your scores.</p>;
  }
  return (
    <div>
      <ul className="history">
        {[...course.attempts].reverse().map((a, i) => {
          const pct = Math.round((a.score / Math.max(1, a.total)) * 100);
          return (
            <li key={i}>
              <span className="small">{a.date}</span>
              <span className="prob-bar">
                <span style={{ width: `${pct}%` }} />
              </span>
              <strong>{pct}%</strong>
              <span className="muted small">
                {a.score}/{a.total} in {a.minutes} min
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
