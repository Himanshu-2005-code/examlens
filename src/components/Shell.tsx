import { useEffect, useState, type ReactNode } from "react";
import { shareUrl } from "../lib/share";
import { Link, navigate } from "../state/router";
import { ErrorBoundary } from "./ErrorBoundary";
import { SavedChip } from "./SavedChip";
import { TimerChip } from "./TimerChip";
import { AiChip } from "./AiChip";
import { ThemeToggle } from "./ThemeToggle";
import { useStore } from "../state/store";

interface NavItem {
  id: string;
  label: string;
  icon: string;
  to: string;
}

export const NAV: Array<{ group: string; items: NavItem[] }> = [
  {
    group: "Start",
    items: [{ id: "dashboard", label: "Home", icon: "◎", to: "/dashboard" }],
  },
  {
    group: "1 · Learn what matters",
    items: [
      { id: "topics", label: "Topics", icon: "≡", to: "/topics" },
      { id: "ask", label: "Ask your papers", icon: "✦", to: "/ask" },
      { id: "repeats", label: "Repeated questions", icon: "↻", to: "/repeats" },
      { id: "syllabus", label: "Syllabus check", icon: "☑", to: "/syllabus" },
      { id: "accuracy", label: "Accuracy check", icon: "✓", to: "/accuracy" },
    ],
  },
  {
    group: "2 · Prepare",
    items: [
      { id: "practice", label: "Practice", icon: "✎", to: "/practice" },
      { id: "exam", label: "Mock exam", icon: "⏱", to: "/exam" },
      { id: "plan", label: "Revision plan", icon: "▦", to: "/plan" },
      { id: "focus", label: "Focus timer", icon: "◔", to: "/focus" },
    ],
  },
  {
    group: "Library",
    items: [
      { id: "papers", label: "Past papers", icon: "▤", to: "/papers" },
      { id: "courses", label: "My courses", icon: "▣", to: "/courses" },
    ],
  },
];

/** The order a student moves through the app; each page offers the next one. */
export const JOURNEY: Array<{ id: string; why: string }> = [
  { id: "dashboard", why: "See every topic and its past questions" },
  { id: "topics", why: "Ask in your own words and find every past version" },
  { id: "ask", why: "Learn the questions that keep coming back" },
  { id: "repeats", why: "Check which syllabus units were never asked" },
  { id: "syllabus", why: "See how accurate the prediction is" },
  { id: "accuracy", why: "Now rate how well you know each topic" },
  { id: "practice", why: "Test yourself on the predicted paper" },
  { id: "exam", why: "Turn it into a day-by-day plan" },
  { id: "plan", why: "Start today's first session" },
  { id: "focus", why: "Back to your home page" },
];

const MOBILE_TABS = ["dashboard", "topics", "practice", "plan"];

export function Shell({ page, children, minimal }: { page: string; children: ReactNode; minimal?: boolean }) {
  const { state, course, setActive, saveError } = useStore();
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [now] = useState(() => Date.now());

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Count from today's midnight, the same way the dashboard and plan do.
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const daysLeft = course ? Math.round((new Date(`${course.examDate}T00:00:00`).getTime() - midnight.getTime()) / 86400000) : 0;

  async function share() {
    if (!course) return;
    const url = shareUrl({
      course: course.name,
      syllabus: course.syllabus,
      papers: course.papers.map(({ name, year, text }) => ({ name, year, text })),
    });
    try {
      await navigator.clipboard.writeText(url);
      setToast("Share link copied. The papers travel inside the link, not through a server.");
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  if (minimal) {
    return (
      <div className="app-minimal">
        <header className="masthead">
          <Link to="/welcome" className="brand">
            <span className="logo" aria-hidden>
              ◎
            </span>
            ExamLens
          </Link>
          <nav className="mini-nav" aria-label="Main menu">
            <Link to="/help">Help</Link>
            <Link to="/settings">Settings</Link>
          </nav>
        </header>
        <main className="content">
          <div className="page-enter" key={page}>
            <ErrorBoundary>{children}</ErrorBoundary>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const hasPapers = Boolean(course?.papers.length);
  const allItems = NAV.flatMap((g) => g.items);
  const current = allItems.find((i) => i.id === page);

  return (
    <div className={`shell ${open ? "nav-open" : ""}`}>
      <aside className="sidebar" aria-label="Main menu">
        <Link to={hasPapers ? "/dashboard" : "/welcome"} className="brand" onClick={() => setOpen(false)}>
          <span className="logo" aria-hidden>
            ◎
          </span>
          ExamLens
        </Link>

        {state.courses.length === 0 && (
          <Link to="/new" className="btn btn-small btn-primary new-course" onClick={() => setOpen(false)}>
            + Add your first course
          </Link>
        )}
        {state.courses.length > 0 && (
          <div className="course-switch">
            <label className="label" htmlFor="course-select">
              Course
            </label>
            <select
              id="course-select"
              value={course?.id ?? ""}
              onChange={(e) => {
                if (e.target.value === "__new") {
                  navigate("/new");
                  return;
                }
                setActive(e.target.value);
              }}
            >
              {state.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value="__new">+ New course…</option>
            </select>
          </div>
        )}

        <nav>
          {NAV.map((g) => (
            <div key={g.group} className="nav-group">
              <p className="nav-title">{g.group}</p>
              {g.items.map((item) => (
                <Link
                  key={item.id}
                  to={item.to}
                  className={`nav-item ${page === item.id ? "active" : ""}`}
                  aria-current={page === item.id ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  <span className="nav-icon" aria-hidden>
                    {item.icon}
                  </span>
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="nav-bottom">
          <Link to="/settings" className={`nav-item ${page === "settings" ? "active" : ""}`} onClick={() => setOpen(false)}>
            <span className="nav-icon" aria-hidden>
              ⚙
            </span>
            Settings
          </Link>
          <Link to="/help" className={`nav-item ${page === "help" ? "active" : ""}`} onClick={() => setOpen(false)}>
            <span className="nav-icon" aria-hidden>
              ?
            </span>
            Help & FAQ
          </Link>
          <p className="privacy-note">🔒 Everything stays on this device</p>
        </div>
      </aside>
      <div className="scrim" onClick={() => setOpen(false)} aria-hidden />

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen((o) => !o)} aria-label="Open menu" aria-expanded={open}>
            ☰
          </button>
          <div className="topbar-title">
            <span className="crumb">{course?.name ?? "ExamLens"}</span>
            {current && <span className="crumb-page"> / {current.label}</span>}
          </div>
          <div className="topbar-actions">
            <AiChip />
            <SavedChip />
            {page !== "focus" && <TimerChip />}
            {course && hasPapers && (
              <Link to="/settings" className={`countdown ${daysLeft <= 3 ? "urgent" : ""}`} title="Change the exam date">
                {daysLeft > 0 ? `${daysLeft} day${daysLeft === 1 ? "" : "s"} to exam` : daysLeft === 0 ? "Exam today" : "Set exam date"}
              </Link>
            )}
            {hasPapers && (
              <button className="btn btn-small" onClick={() => void share()}>
                Share
              </button>
            )}
            <ThemeToggle />
          </div>
        </header>
        {saveError && (
          <p className="errors banner" role="alert">
            {saveError}
          </p>
        )}
        <main className="content">
          <div className="page-enter" key={page}>
            <ErrorBoundary>{children}</ErrorBoundary>
          </div>
          {hasPapers && <NextStep page={page} />}
        </main>
        <Footer />
      </div>

      <nav className="tabbar" aria-label="Quick menu">
          {MOBILE_TABS.map((id) => {
            const item = allItems.find((i) => i.id === id)!;
            return (
              <Link key={id} to={item.to} className={`tab-item ${page === id ? "active" : ""}`}>
                <span aria-hidden>{item.icon}</span>
                {item.label.split(" ")[0]}
              </Link>
            );
          })}
          <button className={`tab-item ${open ? "active" : ""}`} onClick={() => setOpen(true)}>
            <span aria-hidden>☰</span>
            More
          </button>
        </nav>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

/** "Next →" at the foot of each page, so the way forward is always clear. */
function NextStep({ page }: { page: string }) {
  const i = JOURNEY.findIndex((j) => j.id === page);
  if (i < 0) return null;
  const nextId = JOURNEY[(i + 1) % JOURNEY.length].id;
  const item = NAV.flatMap((g) => g.items).find((x) => x.id === nextId);
  if (!item) return null;
  return (
    <nav className="next-step" aria-label="Next step">
      <span className="muted small">Next step</span>
      <Link to={item.to} className="next-link">
        <span className="next-label">{item.label} →</span>
        <span className="muted small">{JOURNEY[i].why}</span>
      </Link>
    </nav>
  );
}

function Footer() {
  return (
    <footer className="footer muted small">
      ExamLens · built by Himanshu for Arbiter Hacks V1 · open source on{" "}
      <a href="https://github.com/Himanshu-2005-code/examlens" target="_blank" rel="noreferrer">
        GitHub
      </a>
    </footer>
  );
}

export function PageHeader({ title, lede, children }: { title: string; lede?: ReactNode; children?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1 className="page-title">{title}</h1>
        {lede && <p className="muted page-lede">{lede}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

export function Loading({ what = "Analysing your papers…" }: { what?: string }) {
  return (
    <div className="loading" role="status">
      <span className="spinner" aria-hidden />
      {what}
    </div>
  );
}
