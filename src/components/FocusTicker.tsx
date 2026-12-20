import { useEffect } from "react";
import { isoDate, useStore } from "../state/store";
import { timer, useTimer } from "../state/focusTimer";

function beep() {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 660;
    g.gain.setValueAtTime(0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.8);
  } catch {
    /* sound is optional */
  }
}

/** Always mounted: ends focus sessions on time and logs the minutes. */
export function FocusTicker() {
  const { state, updateCourse } = useStore();
  const t = useTimer();
  const { focusMinutes, breakMinutes } = state.settings;

  useEffect(() => {
    if (!t.running) return;
    const id = setInterval(() => {
      const finished = timer.check(Date.now(), { focus: focusMinutes, break: breakMinutes });
      if (!finished) return;
      beep();
      if (finished.mode === "focus" && finished.courseId) {
        const day = isoDate(new Date());
        updateCourse(finished.courseId, (c) => ({ focus: { ...c.focus, [day]: (c.focus[day] ?? 0) + focusMinutes } }));
      }
    }, 500);
    return () => clearInterval(id);
  }, [t.running, focusMinutes, breakMinutes, updateCourse]);

  return null;
}
