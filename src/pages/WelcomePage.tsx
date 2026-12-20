import { useState } from "react";
import { Upload } from "../components/Upload";
import { SAMPLE_COURSE, SAMPLE_PAPERS, SAMPLE_SYLLABUS } from "../data/samples";
import { detectYear, type Paper } from "../engine/split";
import { navigate } from "../state/router";
import { blankCourse, useStore } from "../state/store";

export function WelcomePage() {
  const { state, course, addCourse, updateCourse, setActive } = useStore();
  const [name, setName] = useState("");
  const [papers, setPapers] = useState<Paper[]>([]);

  function start() {
    if (!papers.length) return;
    // Fill an empty active course rather than leaving it behind.
    if (course && course.papers.length === 0) {
      updateCourse(course.id, { papers, name: name.trim() || course.name });
    } else {
      addCourse(blankCourse(name || "My course", papers));
    }
    navigate("/dashboard");
  }

  function sample() {
    const existing = state.courses.find((c) => c.name === SAMPLE_COURSE);
    if (existing) {
      setActive(existing.id);
      navigate("/dashboard");
      return;
    }
    const c = blankCourse(
      SAMPLE_COURSE,
      SAMPLE_PAPERS.map((p, i) => ({ id: `sample-${i}`, name: p.name, year: detectYear(p.name, p.text) ?? 2021 + i, text: p.text })),
    );
    c.syllabus = SAMPLE_SYLLABUS;
    addCourse(c);
    navigate("/dashboard");
  }

  return (
    <div className="welcome">
      <section className="hero">
        <p className="eyebrow">For students preparing for university exams · free · private · works offline</p>
        <h1>
          Your past papers already know <mark>what's coming</mark>.
        </h1>
        <p className="lede">
          Add a few years of exam papers. ExamLens finds the topics and questions that keep coming back, predicts your next
          paper, checks how accurate that prediction is, and gives you everything to prepare: a revision plan, practice
          cards, a timed mock exam with marking, notes and a focus timer. No account, and nothing leaves your device.
        </p>
      </section>

      <div className="welcome-grid">
        <div>
          <label className="label" htmlFor="course-name">
            1. Name the course
          </label>
          <input
            id="course-name"
            className="course-input"
            placeholder="e.g. Operating Systems"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <p className="label">2. Add past papers (one file per exam)</p>
          <Upload
            papers={papers}
            setPapers={setPapers}
            onSample={sample}
            onAnalyze={start}
            busy={false}
            analyzeLabel="Create course and analyse →"
          />
        </div>
      </div>

      <section className="feature-grid" aria-label="What you get">
        {FEATURES.map(([icon, title, text]) => (
          <article key={title} className="feature">
            <span className="feature-icon" aria-hidden>
              {icon}
            </span>
            <h3>{title}</h3>
            <p className="muted small">{text}</p>
          </article>
        ))}
      </section>
    </div>
  );
}

const FEATURES: Array<[string, string, string]> = [
  ["◎", "Must-do topics", "Topics ranked by the marks they're likely to carry in your next paper, with a topic × year heat map."],
  ["↻", "Repeated questions", "Questions asked again and again, with every year and question number."],
  ["✓", "Proven accuracy", "It hides your latest paper, predicts it from older ones and shows how often it was right."],
  ["⏱", "Mock exam with marking", "A predicted paper in your exam's layout, a timer, and key-point marking of your answers."],
  ["✎", "Practice and notes", "Flashcards for likely questions and your own notes on every topic, in one place."],
  ["▦", "Revision plan", "A day-by-day plan to your exam date that adapts to what you find hard. Add it to your calendar."],
  ["◔", "Focus timer", "A Pomodoro timer linked to today's sessions, with study time tracked per day."],
  ["⇪", "Scans and photos", "Scanned PDFs and phone photos are read with on-device OCR."],
];
