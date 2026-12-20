import { useEffect, useMemo, useState } from "react";
import { AccuracyView } from "./components/AccuracyView";
import { MockPaperView } from "./components/MockPaperView";
import { Overview } from "./components/Overview";
import { PracticeView } from "./components/PracticeView";
import { PlanView } from "./components/PlanView";
import { RepeatsView } from "./components/RepeatsView";
import { SyllabusView } from "./components/SyllabusView";
import { TopicsView } from "./components/TopicsView";
import { Upload } from "./components/Upload";
import { SAMPLE_COURSE, SAMPLE_PAPERS, SAMPLE_SYLLABUS } from "./data/samples";
import type { Analysis } from "./engine/analyze";
import type { BacktestResult } from "./engine/backtest";
import { buildPlan, type Confidence } from "./engine/plan";
import { detectYear, type Paper } from "./engine/split";
import { download, toIcs, toMarkdown } from "./lib/export";
import { readShared, shareUrl } from "./lib/share";
import { runAnalysis } from "./lib/runAnalysis";

type Tab = "overview" | "topics" | "repeats" | "mock" | "practice" | "plan" | "syllabus" | "accuracy";
const TABS: Array<[Tab, string]> = [
  ["overview", "Overview"],
  ["topics", "Topics"],
  ["repeats", "Repeats"],
  ["mock", "Mock paper"],
  ["practice", "Practice"],
  ["plan", "Revision plan"],
  ["syllabus", "Syllabus"],
  ["accuracy", "Accuracy"],
];

const STRICTNESS: Record<string, number> = { loose: 0.12, balanced: 0.18, strict: 0.26 };

function isoDate(d: Date) {
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage may be unavailable; the app still works */
  }
}

// A shared link carries its papers in the URL fragment.
const SHARED = typeof location !== "undefined" ? readShared(location.hash) : null;
const SHARED_PAPERS: Paper[] = SHARED ? SHARED.papers.map((p, i) => ({ ...p, id: `shared-${i}` })) : [];

export default function App() {
  const [papers, setPapers] = useState<Paper[]>(() => SHARED ? SHARED_PAPERS : load("examlens.papers", []));
  const [course, setCourse] = useState<string>(() => SHARED?.course ?? load("examlens.course", ""));
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [ms, setMs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [openTopic, setOpenTopic] = useState<string | null>(null);
  const [strictness, setStrictness] = useState<keyof typeof STRICTNESS>("balanced");
  const [syllabus, setSyllabus] = useState<string>(() => SHARED?.syllabus ?? load("examlens.syllabus", ""));
  const [examDate, setExamDate] = useState<string>(() =>
    load("examlens.examDate", isoDate(new Date(Date.now() + 10 * 86400000))),
  );
  const [hoursPerDay, setHoursPerDay] = useState<number>(() => load("examlens.hours", 4));
  const [done, setDone] = useState<Set<string>>(() => new Set(load<string[]>("examlens.done", [])));
  const [confidence, setConfidenceMap] = useState<Record<string, Confidence>>(() => load("examlens.confidence", {}));
  const [accuracy, setAccuracy] = useState<BacktestResult | null>(null);
  const [toast, setToast] = useState("");

  useEffect(() => save("examlens.papers", papers), [papers]);
  useEffect(() => save("examlens.course", course), [course]);
  useEffect(() => save("examlens.syllabus", syllabus), [syllabus]);
  useEffect(() => save("examlens.examDate", examDate), [examDate]);
  useEffect(() => save("examlens.hours", hoursPerDay), [hoursPerDay]);
  useEffect(() => save("examlens.done", [...done]), [done]);
  useEffect(() => save("examlens.confidence", confidence), [confidence]);

  // Open a shared analysis from the URL fragment (never sent to any server).
  useEffect(() => {
    if (!SHARED) return;
    history.replaceState(null, "", location.pathname);
    queueMicrotask(() => void analyse(SHARED_PAPERS));
    // Runs once, on load.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const setConfidence = (label: string, c: Confidence | null) =>
    setConfidenceMap((m) => {
      const n = { ...m };
      if (c) n[label] = c;
      else delete n[label];
      return n;
    });

  async function copyShareLink() {
    const url = shareUrl({ course, syllabus, papers: papers.map(({ name, year, text }) => ({ name, year, text })) });
    try {
      await navigator.clipboard.writeText(url);
      setToast(`Link copied (${Math.round(url.length / 1024)} KB). The papers travel inside the link, not through a server.`);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  async function analyse(list = papers, strict = strictness) {
    if (!list.length) return;
    setBusy(true);
    setError("");
    try {
      const result = await runAnalysis(list, { topicThreshold: STRICTNESS[strict] });
      if (result.analysis.questions.length === 0) {
        setError("No questions were found. Check that the papers number their questions, e.g. “Q1.” or “1.”.");
        return;
      }
      setAnalysis(result.analysis);
      setAccuracy(result.backtest);
      setMs(result.ms);
      setTab("overview");
      setDone(new Set());
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed.");
    } finally {
      setBusy(false);
    }
  }

  function loadSample() {
    const list = SAMPLE_PAPERS.map((p, i) => ({
      id: `sample-${i}`,
      name: p.name,
      year: detectYear(p.name, p.text) ?? 2021 + i,
      text: p.text,
    }));
    setPapers(list);
    setCourse(SAMPLE_COURSE);
    setSyllabus(SAMPLE_SYLLABUS);
    void analyse(list);
  }

  const [today] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const days = useMemo(
    () => Math.round((new Date(`${examDate}T00:00:00`).getTime() - today.getTime()) / 86400000),
    [examDate, today],
  );

  const plan = useMemo(
    () =>
      analysis && days > 0
        ? buildPlan(analysis.topics, { days: Math.min(days, 60), hoursPerDay, start: today, confidence })
        : [],
    [analysis, days, hoursPerDay, today, confidence],
  );

  const openInTopics = (id: string) => {
    setOpenTopic(id);
    setTab("topics");
  };

  const toggleDone = (key: string) =>
    setDone((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });

  return (
    <div className="app">
      <header className="masthead">
        <button className="brand" onClick={() => setAnalysis(null)} aria-label="ExamLens home">
          <span className="logo" aria-hidden>
            ◎
          </span>
          ExamLens
        </button>
        <span className="privacy">Runs in your browser · nothing is uploaded</span>
      </header>

      {!analysis ? (
        <main>
          <section className="hero">
            <h1>
              Your past papers already know <mark>what's coming</mark>.
            </h1>
            <p className="lede">
              Drop in a few years of exam papers. ExamLens groups every question by topic, finds the ones that keep
              coming back, predicts what your next paper will ask, and turns it into a day-by-day revision plan.
            </p>
          </section>
          <input
            className="course-input"
            placeholder="Course name (optional), e.g. Operating Systems"
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            aria-label="Course name"
          />
          <Upload papers={papers} setPapers={setPapers} onSample={loadSample} onAnalyze={() => void analyse()} busy={busy} />
          {error && (
            <p className="errors" role="alert">
              {error}
            </p>
          )}
          <HowItWorks />
        </main>
      ) : (
        <main>
          <div className="results-head">
            <div>
              <p className="eyebrow">Analysis</p>
              <h1 className="results-title">{course || "Your course"}</h1>
              <p className="muted small">
                {analysis.papers.length} papers · {analysis.years[0]}–{analysis.years.at(-1)} · analysed in{" "}
                {ms < 1000 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`} on your device
              </p>
            </div>
            <div className="results-actions">
              <label className="small muted">
                Topic grouping{" "}
                <select
                  value={strictness}
                  onChange={(e) => {
                    const s = e.target.value as keyof typeof STRICTNESS;
                    setStrictness(s);
                    void analyse(papers, s);
                  }}
                >
                  <option value="loose">Broad topics</option>
                  <option value="balanced">Balanced</option>
                  <option value="strict">Narrow topics</option>
                </select>
              </label>
              <button
                className="btn"
                onClick={() => download(`examlens-${(course || "report").replace(/\W+/g, "-").toLowerCase()}.md`, toMarkdown(analysis, plan, course || "Your course"))}
              >
                Export report
              </button>
              <button className="btn" onClick={() => void copyShareLink()}>
                Share link
              </button>
              <button className="btn" onClick={() => setAnalysis(null)}>
                Edit papers
              </button>
            </div>
          </div>

          <nav className="tabs" role="tablist">
            {TABS.map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                className={`tab ${tab === id ? "active" : ""}`}
                onClick={() => setTab(id)}
              >
                {label}
                {id === "repeats" && analysis.repeats.length > 0 && <span className="count">{analysis.repeats.length}</span>}
              </button>
            ))}
          </nav>

          <div className="panel" role="tabpanel">
            {busy && <div className="busy">Re-analysing…</div>}
            {tab === "overview" && <Overview analysis={analysis} onOpenTopic={openInTopics} />}
            {tab === "topics" && (
              <TopicsView key={openTopic ?? "none"} analysis={analysis} openId={openTopic} course={course || "Your course"} />
            )}
            {tab === "mock" && <MockPaperView analysis={analysis} course={course || "Your course"} />}
            {tab === "practice" && (
              <PracticeView
                analysis={analysis}
                course={course}
                confidence={confidence}
                setConfidence={setConfidence}
                onPlan={() => setTab("plan")}
              />
            )}
            {tab === "accuracy" && <AccuracyView result={accuracy} years={analysis.years} />}
            {tab === "repeats" && <RepeatsView analysis={analysis} />}
            {tab === "syllabus" && (
              <SyllabusView analysis={analysis} syllabus={syllabus} setSyllabus={setSyllabus} onOpenTopic={openInTopics} />
            )}
            {tab === "plan" && (
              <PlanView
                plan={plan}
                examDate={examDate}
                setExamDate={setExamDate}
                hoursPerDay={hoursPerDay}
                setHoursPerDay={setHoursPerDay}
                done={done}
                toggleDone={toggleDone}
                onExport={() => download("examlens-plan.md", toMarkdown(analysis, plan, course || "Your course"))}
                onCalendar={() => download("examlens-plan.ics", toIcs(plan, course || "Exam"), "text/calendar")}
                weakCount={Object.values(confidence).filter((c) => c !== "know").length}
              />
            )}
          </div>
          <p className="disclaimer muted small">
            Predictions come from patterns in the papers you added, not from the examiner. Treat them as a guide to
            priorities, not a promise, and still cover the whole syllabus.
          </p>
        </main>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      <footer className="footer muted small">
        Built by Himanshu for Arbiter Hacks V1 · open source ·{" "}
        <a href="https://github.com/Himanshu-2005-code/examlens" target="_blank" rel="noreferrer">
          GitHub
        </a>
      </footer>
    </div>
  );
}

function HowItWorks() {
  const steps: Array<[string, string]> = [
    ["Read", "PDFs are parsed in your browser, and scans or photos go through on-device OCR. Each paper is split into questions, and marks like “[5]” are read off."],
    ["Understand", "Each question becomes a TF-IDF vector of its topic words, with instruction words like “explain” and table names removed."],
    ["Group", "Average-linkage clustering on cosine similarity groups questions into topics and spots near-identical repeats across years."],
    ["Predict", "A recency-weighted Bayesian estimate gives each topic's chance of appearing next, times the marks it usually carries."],
    ["Plan", "Your days and hours are split by expected marks and your practice ratings, with spaced revision and a final mock paper."],
    ["Check", "It hides your latest paper, predicts it from the older ones and shows what it got right — real accuracy, not a slogan."],
  ];
  return (
    <section className="how">
      <h2 className="section-title">How it works</h2>
      <ol className="how-steps">
        {steps.map(([t, d], i) => (
          <li key={t}>
            <span className="step-num">{i + 1}</span>
            <div>
              <strong>{t}</strong>
              <p className="muted small">{d}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
