import { useEffect, useState } from "react";

/**
 * A short opening animation, once per visit: past papers drop into a stack,
 * the lens sweeps across and highlights the repeated lines, then the app
 * appears. It never blocks clicks and is skipped when animations are reduced.
 */
const INTRO_KEY = "examlens.introAt";
const INTRO_GAP_MS = 30 * 60 * 1000;

/** Play the opening animation again, ending on the welcome page (Settings → Replay). */
export function replayIntro() {
  try {
    localStorage.removeItem(INTRO_KEY);
  } catch {
    /* ignore */
  }
  location.hash = "#/welcome";
  location.reload();
}

export function Intro() {
  const [show, setShow] = useState(() => {
    let saved = "";
    let last = 0;
    try {
      saved = JSON.parse(localStorage.getItem("examlens.v2") ?? "{}")?.settings?.motion ?? "";
      last = Number(localStorage.getItem(INTRO_KEY) ?? 0);
    } catch {
      /* storage blocked: show it */
    }
    const reduced = saved === "reduced" || Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    if (reduced || navigator.webdriver) return false;
    // Once per visit: again after 30 minutes away, however the browser was reopened.
    if (Date.now() - last < INTRO_GAP_MS) return false;
    try {
      localStorage.setItem(INTRO_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    return true;
  });
  useEffect(() => {
    if (!show) return;
    const t = setTimeout(() => setShow(false), 2100);
    return () => clearTimeout(t);
  }, [show]);
  if (!show) return null;
  return (
    <div className="intro" aria-hidden>
      <div className="intro-stage">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="intro-sheet" style={{ ["--i" as string]: i }}>
            <span className="intro-year">{2021 + i}</span>
            {[70, 90, 55, 80, 65].map((w, j) => (
              <span key={j} className={`intro-line ${j === 1 || j === 3 ? "hit" : ""}`} style={{ width: `${w}%` }} />
            ))}
          </div>
        ))}
        <div className="intro-lens" />
      </div>
      <p className="intro-word">
        Exam<span>Lens</span>
      </p>
    </div>
  );
}
