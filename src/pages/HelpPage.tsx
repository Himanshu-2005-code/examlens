import { PageHeader } from "../components/Shell";
import { Link } from "../state/router";

const STEPS: Array<[string, string]> = [
  ["Read", "PDFs are read in your browser; scans and photos go through on-device OCR. Each paper is split into questions, sub-parts and marks."],
  ["Understand", "Each question becomes a TF-IDF vector of its topic words. Instruction words like “explain” and table names are removed."],
  ["Group", "Average-linkage clustering on cosine similarity groups questions into topics and spots near-identical repeats."],
  ["Predict", "A recency-weighted Bayesian estimate, plus cycle detection, gives each topic's chance of appearing next and its expected marks."],
  ["Check", "It hides your latest paper, predicts it from older ones and reports what it got right — real accuracy, not a slogan."],
  ["Plan", "Your days are split by expected marks and your practice ratings, with spaced revision and a mock day."],
];

const FAQ: Array<[string, React.ReactNode]> = [
  [
    "Are my papers uploaded anywhere?",
    "No. Everything — reading PDFs, OCR, analysis, your notes and progress — runs and stays in this browser. There is no account and no server. A share link carries the papers inside the link's #fragment, which browsers never send to a server.",
  ],
  [
    "How many papers do I need?",
    "Two years to spot repeats, three or more for trends and the accuracy check. Five or more is best. Add every paper you have, including mid-sems if their syllabus matches.",
  ],
  [
    "How accurate are the predictions?",
    <>
      It depends on your course, so ExamLens measures it on your own papers. Open <Link to="/accuracy">Accuracy check</Link>. Treat
      predictions as priorities, not promises, and still cover the whole syllabus.
    </>,
  ],
  [
    "A scanned paper came out with mistakes. What do I do?",
    <>
      Open <Link to="/papers">Past papers</Link>, choose “Edit text” on that paper and fix it. The preview shows how each question is read.
    </>,
  ],
  [
    "How should pasted text look?",
    "Start each question on its own line with “Q1.” or “1.”, sub-parts with “(a)” or “i)”, and put marks at the end like “[5]” or “(5 marks)”. Put the year in the file name or the first lines.",
  ],
  [
    "How does mock-exam marking work?",
    "After you finish, ExamLens shows the key points past questions on that topic share, ticks the ones your answer mentions, and suggests a mark. You can change the mark. It's a self-check, not an examiner.",
  ],
  [
    "Can I use it offline or install it?",
    "Yes. After your first visit it works without internet. In Chrome or Edge, use “Install app” in the address bar; on a phone, “Add to Home Screen”.",
  ],
  [
    "How do I move my data to another device?",
    <>
      Use <Link to="/settings">Settings → Download backup</Link>, then “Restore from backup” on the other device.
    </>,
  ],
];

export function HelpPage() {
  return (
    <div className="help">
      <PageHeader title="Help & FAQ" lede="Everything you need to get the most from ExamLens." />

      <section className="panel-card">
        <h2 className="card-title">Get started in 4 steps</h2>
        <ol className="steps">
          <li>
            <strong>Add papers.</strong> Go to <Link to="/welcome">New course</Link> and drop in your past papers.
          </li>
          <li>
            <strong>Read the dashboard.</strong> Start with the must-do topics and repeated questions.
          </li>
          <li>
            <strong>Practise.</strong> Rate topics in <Link to="/practice">Practice</Link>, write answers on topic pages, and sit a{" "}
            <Link to="/exam">mock exam</Link>.
          </li>
          <li>
            <strong>Follow the plan.</strong> Set your exam date and tick off <Link to="/plan">today's sessions</Link>, using the{" "}
            <Link to="/focus">focus timer</Link>.
          </li>
        </ol>
      </section>

      <h2 className="section-title">How it works</h2>
      <ol className="how-steps">
        {STEPS.map(([t, d], i) => (
          <li key={t}>
            <span className="step-num">{i + 1}</span>
            <div>
              <strong>{t}</strong>
              <p className="muted small">{d}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="section-title">Questions</h2>
      <div className="faq">
        {FAQ.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <div className="muted">{a}</div>
          </details>
        ))}
      </div>

      <h2 className="section-title">Keyboard shortcuts</h2>
      <ul className="small">
        <li>
          Practice: <kbd>1</kbd> don't know · <kbd>2</kbd> shaky · <kbd>3</kbd> I know this
        </li>
      </ul>
    </div>
  );
}
