import { Link } from "../state/router";
import { useStore, type Course } from "../state/store";

/** A short checklist that walks a new user through the whole app once. */
export function Guide({ course }: { course: Course }) {
  const { state, updateSettings } = useStore();
  if (state.settings.guideHidden) return null;
  const steps: Array<{ done: boolean; text: string; to: string; cta: string }> = [
    { done: Object.keys(course.confidence).length >= 5, text: "Rate 5 likely topics in Practice", to: "/practice", cta: "Practise" },
    { done: Object.values(course.notes).some((n) => n.trim()), text: "Write a note on a topic page", to: "/topics/t0", cta: "Open top topic" },
    { done: course.attempts.length > 0, text: "Sit the predicted mock exam", to: "/exam", cta: "Mock exam" },
    { done: course.done.length > 0, text: "Tick off a session in your plan", to: "/plan", cta: "Plan" },
    { done: course.syllabus.trim().length > 0, text: "Paste your syllabus to find gaps", to: "/syllabus", cta: "Syllabus" },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;
  return (
    <section className="panel-card guide" aria-label="Getting started">
      <header className="card-head">
        <h2>Get the most from ExamLens</h2>
        <button className="link-btn small" onClick={() => updateSettings({ guideHidden: true })}>
          Hide
        </button>
      </header>
      <div className="progress-bar" aria-hidden>
        <span style={{ width: `${(doneCount / steps.length) * 100}%` }} />
      </div>
      <p className="muted small">
        {doneCount} of {steps.length} done
      </p>
      <ol className="guide-list">
        {steps.map((s) => (
          <li key={s.text} className={s.done ? "is-done" : ""}>
            <span className="guide-mark" aria-label={s.done ? "done" : "to do"}>
              {s.done ? "✓" : "○"}
            </span>
            <span className="guide-text">{s.text}</span>
            {!s.done && (
              <Link to={s.to} className="btn btn-small">
                {s.cta}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
