import type { PlanDay } from "../engine/plan";
import { sessionKey } from "../state/store";

interface Props {
  plan: PlanDay[];
  examDate: string;
  setExamDate: (s: string) => void;
  hoursPerDay: number;
  setHoursPerDay: (n: number) => void;
  done: Set<string>;
  toggleDone: (key: string) => void;
  onExport: () => void;
  onCalendar: () => void;
  weakCount: number;
}

const fmt = (d: Date) => new Date(d).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

export function PlanView({
  plan,
  examDate,
  setExamDate,
  hoursPerDay,
  setHoursPerDay,
  done,
  toggleDone,
  onExport,
  onCalendar,
  weakCount,
}: Props) {
  const totalItems = plan.reduce((s, d) => s + d.items.length, 0);
  const doneCount = plan.reduce((s, d) => s + d.items.filter((it) => done.has(sessionKey(d, it))).length, 0);

  return (
    <div>
      <div className="toolbar plan-controls">
        <label className="small">
          Exam date{" "}
          <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
        </label>
        <label className="small">
          Hours a day{" "}
          <input
            type="range"
            min={1}
            max={10}
            step={0.5}
            value={hoursPerDay}
            onChange={(e) => setHoursPerDay(Number(e.target.value))}
          />{" "}
          <strong>{hoursPerDay} h</strong>
        </label>
        <div className="spacer" />
        <button className="btn" onClick={onCalendar}>
          Add to calendar (.ics)
        </button>
        <button className="btn" onClick={onExport}>
          Download (.md)
        </button>
        <button className="btn" onClick={() => window.print()}>
          Print
        </button>
      </div>
      {plan.length === 0 ? (
        <p className="muted">Pick an exam date in the future to build a plan.</p>
      ) : (
        <>
          <p className="muted small">
            {plan.length} days · {doneCount}/{totalItems} sessions done. Time is split by expected marks; the top third of
            topics get a second, spaced revision pass, and the last day is a timed mock.
            {weakCount > 0 ? ` Your ${weakCount} weak topics from Practice get extra time.` : " Rate topics in Practice to put your weak ones first."}
          </p>
          <div className="plan-grid">
            {plan.map((day) => (
              <article key={day.index} className="day">
                <header>
                  <span className="day-num">Day {day.index + 1}</span>
                  <span className="muted small">
                    {fmt(day.date)} · {day.hours} h
                  </span>
                </header>
                {day.items.length === 0 && <p className="muted small">Buffer day — catch up or rest.</p>}
                <ul>
                  {day.items.map((item) => {
                    const key = sessionKey(day, item);
                    return (
                      <li key={key} className={`plan-item kind-${item.kind} ${done.has(key) ? "is-done" : ""}`}>
                        <label>
                          <input type="checkbox" checked={done.has(key)} onChange={() => toggleDone(key)} />
                          <span>
                            <span className="plan-label">
                              {item.kind === "revise" ? "Revise · " : ""}
                              {item.label}
                            </span>
                            <span className="muted small"> {item.hours} h</span>
                          </span>
                        </label>
                        {item.practice.length > 0 && (
                          <details>
                            <summary className="small">Practise {item.practice.length} past question{item.practice.length === 1 ? "" : "s"}</summary>
                            <ul className="practice">
                              {item.practice.map((p, j) => (
                                <li key={j}>{p}</li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
