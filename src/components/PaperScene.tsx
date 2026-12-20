import { useRef } from "react";

const CHIPS: Array<[string, string]> = [
  ["ER diagram", "5 of 5 years"],
  ["ACID properties", "5 of 5 years"],
  ["B+ tree", "due this year"],
  ["BCNF", "asked 4×"],
  ["2PL", "rising ↑"],
];

/**
 * The welcome page's 3D scene: a stack of past papers in perspective that
 * tilts toward the pointer, with the lens floating above it and the topics
 * it found drifting around. Pure CSS 3D; decorative only.
 */
export function PaperScene() {
  const ref = useRef<HTMLDivElement>(null);
  function tilt(e: React.PointerEvent) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--tx", `${(x * 18).toFixed(1)}deg`);
    el.style.setProperty("--ty", `${(-y * 14).toFixed(1)}deg`);
  }
  function reset() {
    ref.current?.style.setProperty("--tx", "0deg");
    ref.current?.style.setProperty("--ty", "0deg");
  }
  return (
    <div className="scene" ref={ref} onPointerMove={tilt} onPointerLeave={reset} aria-hidden>
      <div className="orb orb-a" />
      <div className="orb orb-b" />
      <div className="stack">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="sheet" style={{ ["--i" as string]: i }}>
            <div className="sheet-head">
              <span>End-Sem {2021 + i}</span>
              <span>Max. 60</span>
            </div>
            {[86, 64, 92, 58, 78, 70, 50].map((w, j) => (
              <span key={j} className={`sheet-line ${(j === 1 && i > 0) || (j === 4 && i % 2 === 0) ? "hit" : ""}`} style={{ width: `${w}%` }} />
            ))}
          </div>
        ))}
      </div>
      <div className="lens3d">
        <span>5×</span>
      </div>
      {CHIPS.map(([t, s], i) => (
        <div key={t} className={`float-chip fc-${i}`}>
          <strong>{t}</strong>
          <span>{s}</span>
        </div>
      ))}
    </div>
  );
}
