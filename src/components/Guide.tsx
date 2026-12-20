import { Link } from "../state/router";
import { useStore, type Course } from "../state/store";

interface Step {
  done: boolean;
  text: string;
  why: string;
  to: string;
  cta: string;
}

/** The single most useful next action, plus the short path it belongs to. */
export function Guide({ course }: { course: Course }) {
  const { state, updateSettings } = useStore();
  const steps: Step[] = [
    {
      done: Object.values(course.notes).some((n) => n.trim()),
      text: "Study the top topic",
      why: "Read every past question on it and write your own notes.",
      to: "/topics/t0",
      cta: "Open the top topic",
    },
    {
      done: Object.keys(course.confidence).length >= 5,
      text: "Rate 5 likely topics",
      why: "Tell ExamLens what you know, so your plan puts weak topics first.",
      to: "/practice",
      cta: "Start practice",
    },
    {
      done: course.attempts.length > 0,
      text: "Sit the predicted mock exam",
      why: "Write answers under a timer, then mark yourself.",
      to: "/exam",
      cta: "Open mock exam",
    },
    {
      done: course.done.length > 0,
      text: "Do today's first session",
      why: "Follow your day-by-day plan, with the focus timer.",
      to: "/plan",
      cta: "Open my plan",
    },
    {
      done: course.syllabus.trim().length > 0,
      text: "Add your syllabus",
      why: "Find units your papers have never asked about.",
      to: "/syllabus",
      cta: "Add syllabus",
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  if (!next || state.settings.guideHidden) return null;

  return (
    <section className="panel-card guide" aria-label="Your next step">
      <div className="guide-main">
        <div>
          <p className="eyebrow">Your next step</p>
          <h2 className="guide-title">{next.text}</h2>
          <p className="muted">{next.why}</p>
        </div>
        <Link to={next.to} className="btn btn-primary btn-big">
          {next.cta} →
        </Link>
      </div>
      <div className="guide-foot">
        <div className="progress-bar" aria-hidden>
          <span style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
        <p className="muted small">
          {doneCount} of {steps.length} done
        </p>
        <ol className="guide-chips">
          {steps.map((s) => (
            <li key={s.text} className={s.done ? "is-done" : s === next ? "is-next" : ""}>
              <Link to={s.to}>
                {s.done ? "✓ " : ""}
                {s.text}
              </Link>
            </li>
          ))}
        </ol>
        <button className="link-btn small" onClick={() => updateSettings({ guideHidden: true })}>
          Hide
        </button>
      </div>
    </section>
  );
}
