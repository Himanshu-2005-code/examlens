import { useState } from "react";
import { PageHeader } from "../components/Shell";
import { Link, navigate } from "../state/router";
import { useStore } from "../state/store";

export function CoursesPage() {
  const { state, course, setActive, updateCourse, deleteCourse } = useStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [now] = useState(() => Date.now());

  return (
    <div>
      <PageHeader title="My courses" lede="Keep a separate analysis, plan and progress for each subject.">
        <Link to="/welcome" className="btn btn-primary">
          + New course
        </Link>
      </PageHeader>
      {state.courses.length === 0 && (
        <div className="empty-state">
          <p>No courses yet.</p>
          <Link to="/welcome">Add your first course</Link>
        </div>
      )}
      <div className="course-grid">
        {state.courses.map((c) => {
          const days = Math.round((new Date(`${c.examDate}T00:00:00`).getTime() - now) / 86400000) + 1;
          const years = [...new Set(c.papers.map((p) => p.year))].sort();
          const active = c.id === course?.id;
          return (
            <article key={c.id} className={`course-card ${active ? "is-active" : ""}`}>
              {editing === c.id ? (
                <form
                  className="row-left"
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateCourse(c.id, { name: name.trim() || c.name });
                    setEditing(null);
                  }}
                >
                  <input autoFocus value={name} onChange={(e) => setName(e.target.value)} aria-label="Course name" />
                  <button className="btn btn-small">Save</button>
                </form>
              ) : (
                <h2 className="course-name">{c.name}</h2>
              )}
              <p className="muted small">
                {c.papers.length} papers{years.length ? ` · ${years[0]}–${years.at(-1)}` : ""} ·{" "}
                {days > 0 ? `exam in ${days} days` : "exam date passed"}
              </p>
              <p className="muted small">
                {Object.keys(c.confidence).length} topics practised · {c.attempts.length} mock exams
              </p>
              <div className="row-left">
                <button
                  className="btn btn-small btn-primary"
                  onClick={() => {
                    setActive(c.id);
                    navigate(c.papers.length ? "/dashboard" : "/welcome");
                  }}
                >
                  {active ? "Open" : "Switch to this"}
                </button>
                <button
                  className="btn btn-small"
                  onClick={() => {
                    setEditing(c.id);
                    setName(c.name);
                  }}
                >
                  Rename
                </button>
                <button
                  className="btn btn-small btn-danger"
                  onClick={() => {
                    if (window.confirm(`Delete “${c.name}” and all its papers, notes and progress from this device? This can't be undone.`))
                      deleteCourse(c.id);
                  }}
                >
                  Delete
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
