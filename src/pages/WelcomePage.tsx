import { PaperScene } from "../components/PaperScene";
import { useSample } from "../components/useSample";
import { Link, navigate } from "../state/router";
import { useStore } from "../state/store";

const STEPS: Array<[string, string, string]> = [
  ["1", "Set up your course", "Name it, set the exam date, and add two or more past papers — PDF, photo or text."],
  ["2", "Learn what matters", "Must-do topics, repeated questions, a syllabus check and proof of accuracy."],
  ["3", "Prepare", "Practise, sit a timed mock exam, and follow a day-by-day plan to your exam."],
];

const PLACES: Array<[string, string, string, string]> = [
  ["◎", "Home", "/dashboard", "Your next step, today's sessions and your progress."],
  ["≡", "Topics", "/topics", "Every topic with its past questions, your notes and an answer box."],
  ["✦", "Ask your papers", "/ask", "Type a question in your own words; AI finds every past version."],
  ["↻", "Repeated questions", "/repeats", "Questions asked again and again. Learn these first."],
  ["✓", "Accuracy check", "/accuracy", "Proof of how well the prediction works on your own papers."],
  ["✎", "Practice", "/practice", "Rate likely questions; weak topics get more time in your plan."],
  ["⏱", "Mock exam", "/exam", "A predicted paper. Sit it with a timer and mark yourself."],
  ["▦", "Revision plan", "/plan", "A day-by-day plan to your exam date. Add it to your calendar."],
  ["◔", "Focus timer", "/focus", "25-minute focus sessions linked to today's plan."],
];

/** The landing page: what ExamLens is, and two ways to start. */
export function WelcomePage() {
  const { state, setActive } = useStore();
  const trySample = useSample();
  const ready = state.courses.filter((c) => c.papers.length > 0);

  return (
    <div className="welcome">
      {ready.length > 0 && (
        <section className="continue-card" aria-label="Continue">
          <div>
            <p className="eyebrow">Welcome back{state.settings.name.trim() ? `, ${state.settings.name.trim()}` : ""}</p>
            <p className="continue-title">Continue where you left off</p>
          </div>
          <div className="continue-list">
            {ready.map((c) => (
              <button
                key={c.id}
                className="btn"
                onClick={() => {
                  setActive(c.id);
                  navigate("/dashboard");
                }}
              >
                {c.name} →
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="hero hero-split">
        <div className="hero-copy">
        <p className="eyebrow">For students preparing for university exams · free · private · works offline</p>
        <h1>
          Your past papers already know <mark>what's coming</mark>.
        </h1>
        <p className="lede">
          ExamLens reads your course's past exam papers, finds the topics and questions that keep coming back, predicts your
          next paper — and shows you how accurate that prediction is. Then it gives you everything to prepare, in one place.
        </p>
        <div className="hero-actions">
          <button className="btn btn-primary btn-big" onClick={() => navigate("/new")}>
            Set up my course →
          </button>
          <button className="btn btn-big" onClick={trySample}>
            Try the demo in one click
          </button>
        </div>
        <p className="muted small">Takes about two minutes. No account. Your papers never leave this device.</p>
        <p className="ai-note small">✦ On-device AI by Hugging Face Transformers.js reads questions by meaning.</p>
        </div>
        <PaperScene />
      </section>

      <section aria-label="How it works">
        <ol className="stepper">
          {STEPS.map(([n, title, text]) => (
            <li key={n}>
              <span className="step-badge">{n}</span>
              <div>
                <strong>{title}</strong>
                <p className="muted small">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="places-title">
        <h2 id="places-title" className="section-title">
          What you'll find inside
        </h2>
        <p className="muted small">Every page is also in the menu{ready.length ? "" : " — try the demo to explore them with real data"}.</p>
        <div className="place-grid">
          {PLACES.map(([icon, title, to, text]) => (
            <Link key={to} to={to} className="place">
              <span className="feature-icon" aria-hidden>
                {icon}
              </span>
              <span className="place-title">{title} →</span>
              <span className="muted small">{text}</span>
            </Link>
          ))}
        </div>
      </section>

      <p className="muted small welcome-foot">
        Questions? Read <Link to="/help">Help & FAQ</Link> — what each page does and how your work is saved.
      </p>
    </div>
  );
}
