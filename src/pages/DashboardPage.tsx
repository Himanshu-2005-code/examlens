import { useState } from "react";
import type { PageProps } from "../App";
import { Gate } from "../components/Gate";
import { Findings } from "../components/Findings";
import { Guide } from "../components/Guide";
import { Overview } from "../components/Overview";
import { PageHeader } from "../components/Shell";
import { isoDate, sessionKey, useStore } from "../state/store";
import { Link, navigate, useRoute } from "../state/router";

export function DashboardPage({ course, result, plan, daysLeft }: PageProps) {
  const { state, updateCourse } = useStore();
  const [now] = useState(() => new Date());
  const { query } = useRoute();
  const today = plan[0];
  const doneSet = new Set(course.done);
  const totalSessions = plan.reduce((s, d) => s + d.items.length, 0);
  const planKeys = new Set(plan.flatMap((d) => d.items.map((it) => sessionKey(d, it))));
  const doneSessions = course.done.filter((k) => planKeys.has(k)).length;
  const lastAttempt = course.attempts.at(-1);
  const todayKey = isoDate(now);
  const weekFocus = Object.entries(course.focus)
    .filter(([d]) => (now.getTime() - new Date(d).getTime()) / 86400000 < 7)
    .reduce((s, [, m]) => s + m, 0);
  const rated = Object.keys(course.confidence).length;

  const toggle = (key: string) =>
    updateCourse(course.id, (c) => ({ done: c.done.includes(key) ? c.done.filter((k) => k !== key) : [...c.done, key] }));

  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <Gate result={result}>
      {(analysis) => (
        <div>
          <PageHeader
            title={state.settings.name.trim() ? `${greeting}, ${state.settings.name.trim()}` : greeting}
            lede={
              daysLeft > 0
                ? `${daysLeft} day${daysLeft === 1 ? "" : "s"} until your ${course.name} exam. Here's what matters most.`
                : "Set your exam date in Settings to get a day-by-day plan."
            }
          />

          {query.get("welcome") && <Findings analysis={analysis} backtest={result.backtest} />}
          <Guide course={course} />

          <div className="dash-grid">
            <section className="panel-card today-card">
              <header className="card-head">
                <h2>Today's sessions</h2>
                <Link to="/plan">Full plan →</Link>
              </header>
              {!today ? (
                <p className="muted small">
                  Pick an exam date in <Link to="/settings">Settings</Link> to get a plan.
                </p>
              ) : (
                <ul className="today-list">
                  {today.items.map((item) => {
                    const key = sessionKey(today, item);
                    return (
                      <li key={key} className={doneSet.has(key) ? "is-done" : ""}>
                        <label>
                          <input type="checkbox" checked={doneSet.has(key)} onChange={() => toggle(key)} />
                          <span>
                            <span className="plan-label">
                              {item.kind === "revise" ? "Revise · " : ""}
                              {item.label}
                            </span>
                            <span className="muted small"> {item.hours} h</span>
                          </span>
                        </label>
                        <button className="link-btn small" onClick={() => navigate(`/focus?topic=${encodeURIComponent(item.label)}`)}>
                          Focus
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="panel-card">
              <header className="card-head">
                <h2>Your progress</h2>
              </header>
              <div className="mini-stats">
                <MiniStat value={`${doneSessions}/${totalSessions}`} label="plan sessions done" to="/plan" />
                <MiniStat value={`${rated}/${analysis.topics.length}`} label="topics practised" to="/practice" />
                <MiniStat
                  value={lastAttempt ? `${Math.round((lastAttempt.score / Math.max(1, lastAttempt.total)) * 100)}%` : "—"}
                  label={lastAttempt ? "last mock exam" : "no mock exam yet"}
                  to="/exam"
                />
                <MiniStat
                  value={`${Math.round(weekFocus / 6) / 10} h`}
                  label={`focused this week · ${course.focus[todayKey] ?? 0} min today`}
                  to="/focus"
                />
              </div>
            </section>
          </div>

          <Overview analysis={analysis} onOpenTopic={(id) => navigate(`/topics/${id}`)} />
        </div>
      )}
    </Gate>
  );
}

function MiniStat({ value, label, to }: { value: string; label: string; to: string }) {
  return (
    <Link to={to} className="mini-stat">
      <span className="mini-value">{value}</span>
      <span className="muted small">{label}</span>
    </Link>
  );
}
