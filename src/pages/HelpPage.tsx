import { PageHeader } from "../components/Shell";
import { Link } from "../state/router";

const STEPS: Array<[string, string]> = [
  ["Read", "PDFs are read in your browser; scans and photos go through on-device OCR. Each paper is split into questions, sub-parts and marks."],
  ["Understand", "Each question becomes a TF-IDF vector of its topic words. Instruction words like “explain” and table names are removed."],
  ["Understand meaning", "An on-device AI model (all-MiniLM-L6-v2 via Hugging Face Transformers.js) turns each question into a meaning vector, so differently worded questions on the same idea are linked."],
  ["Group", "Average-linkage clustering on a mix of keyword and meaning similarity groups questions into topics and spots near-identical repeats."],
  ["Predict", "A recency-weighted Bayesian estimate, plus cycle detection, gives each topic's chance of appearing next and its expected marks."],
  ["Check", "It hides your latest paper, predicts it from older ones and reports what it got right — real accuracy, not a slogan."],
  ["Plan", "Your days are split by expected marks and your practice ratings, with spaced revision and a mock day."],
];

const PAGE_GUIDE: Array<[string, string, string]> = [
  ["/new", "Set up a course", "Three quick steps: name and exam date, past papers, and (optional) syllabus."],
  ["/dashboard", "Home", "Your home page. It shows your next step, today's study sessions, your progress (sessions done, topics practised, last mock score, study time), the must-do topics and the heat map — what to do right now, on one screen."],
  ["/plan", "Revision plan", "A day-by-day plan to your exam date. Tick sessions off; add the plan to your calendar."],
  ["/practice", "Practice", "Flashcards of the likeliest questions. Rate each one; weak topics get more time in your plan."],
  ["/exam", "Mock exam", "A predicted paper in your exam's layout. Sit it with a timer, write answers, mark yourself, and track your scores."],
  ["/focus", "Focus timer", "25-minute focus sessions with breaks, linked to today's plan. It counts your study time."],
  ["/topics", "Topics", "Every topic found in your papers. Each topic has its own page with past questions, your notes and an answer box."],
  ["/ask", "Ask your papers", "Type a question in your own words. The AI finds every past question that asked the same thing, with year, marks and topic."],
  ["/repeats", "Repeated questions", "Questions asked again in later years. Learn these first."],
  ["/syllabus", "Syllabus check", "Paste your syllabus to see which units are asked a lot and which were never asked."],
  ["/accuracy", "Accuracy check", "Proof of how well ExamLens would have predicted your own past papers."],
  ["/papers", "Past papers", "Add papers, fix a year, or correct a paper's text after a blurry scan."],
  ["/courses", "My courses", "One course per subject, each with its own papers, plan and progress."],
  ["/settings", "Settings", "Your name, exam date, study hours, the on-device AI switch, dark mode, accent colour, animations, text size, timer lengths, and backup."],
];

const FAQ: Array<[string, React.ReactNode]> = [
  [
    "What does the AI do, and is it safe?",
    <>
      ExamLens runs a small Hugging Face sentence model (all-MiniLM-L6-v2, through Transformers.js) inside your browser. It
      understands what each question means, so “What makes a bank transfer all-or-nothing?” and “Explain atomicity” are grouped
      together. It powers better topics, <Link to="/ask">Ask your papers</Link> and the syllabus check. The model (about 23 MB)
      downloads once from Hugging Face; your papers are never sent anywhere. If it can't load — offline on your first visit, or an
      old browser — ExamLens uses keyword matching and everything still works. You can switch it off in{" "}
      <Link to="/settings">Settings</Link>.
    </>,
  ],
  [
    "Are my papers uploaded anywhere?",
    "No. Everything — reading PDFs, OCR, the AI model, analysis, your notes and progress — runs and stays in this browser. There is no account and no server. A share link carries the papers inside the link's #fragment, which browsers never send to a server.",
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
            <strong>Set up a course.</strong> Go to <Link to="/new">Set up a course</Link>: name, exam date, past papers.
          </li>
          <li>
            <strong>Follow “Your next step” on Home.</strong> It always shows the most useful thing to do now. Every page also has a “Next step” link at the bottom.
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

      <h2 className="section-title">What each page is for</h2>
      <ul className="page-guide">
        {PAGE_GUIDE.map(([to, name, text]) => (
          <li key={to}>
            <Link to={to}>{name}</Link>
            <p className="muted small">{text}</p>
          </li>
        ))}
      </ul>

      <h2 className="section-title">How your work is saved</h2>
      <section className="panel-card">
        <ul className="save-list">
          <li>
            <strong>Automatically.</strong> Every change — a note, a rating, a ticked session, a mock score — is saved the moment
            you make it. You'll see “✓ Saved” at the top.
          </li>
          <li>
            <strong>On this device, in this browser.</strong> ExamLens has no server and no database, so your papers never leave
            your computer or phone. Close the tab and come back later: everything is still there.
          </li>
          <li>
            <strong>No accounts, no sign-in.</strong> Instead of profiles, you have courses (one per subject) and an optional
            name in Settings. Nobody else can see your data.
          </li>
          <li>
            <strong>Moving to another device:</strong> Settings → “Download backup”, then “Restore from backup” on the other
            device. To show a classmate your analysis, use “Share” — the papers travel inside the link.
          </li>
          <li>
            <strong>Be careful:</strong> clearing your browser's site data, or using a private window, removes it. Download a
            backup before an exam season.
          </li>
        </ul>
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
