import { useEffect, useState } from "react";

/** Counts a number up from zero once on mount; keeps any suffix ("%", "×"). */
export function CountUp({ value, duration = 700 }: { value: string | number; duration?: number }) {
  const text = String(value);
  const m = text.match(/^(\d+(?:\.\d+)?)(.*)$/);
  const target = m ? Number(m[1]) : 0;
  const decimals = m && m[1].includes(".") ? m[1].split(".")[1].length : 0;
  const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const valid = Boolean(m);
  const [shown, setShown] = useState(valid && !reduce ? 0 : target);

  useEffect(() => {
    if (!valid || reduce) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / duration);
      setShown(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, reduce, valid]);

  if (!m) return <>{text}</>;
  return (
    <>
      {shown.toFixed(decimals)}
      {m[2]}
    </>
  );
}
