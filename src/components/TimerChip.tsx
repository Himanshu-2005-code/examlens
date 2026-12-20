import { useEffect, useState } from "react";
import { secondsLeft, useTimer } from "../state/focusTimer";
import { Link } from "../state/router";

/** Shows a running focus timer in the top bar on other pages. */
export function TimerChip() {
  const t = useTimer();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!t.running) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [t.running]);
  if (!t.running) return null;
  const left = secondsLeft(t, now);
  return (
    <Link to="/focus" className="countdown timer-chip" title="Open the focus timer">
      ◔ {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")} {t.mode === "focus" ? "focus" : "break"}
    </Link>
  );
}
