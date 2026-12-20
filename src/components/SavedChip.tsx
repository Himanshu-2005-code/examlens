import { useEffect, useState } from "react";
import { useStore } from "../state/store";

/** A quiet "Saved" sign after each change, so students can see nothing is lost. */
export function SavedChip() {
  const { savedAt, saveError } = useStore();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!savedAt) return;
    queueMicrotask(() => setShow(true));
    const t = setTimeout(() => setShow(false), 1800);
    return () => clearTimeout(t);
  }, [savedAt]);
  if (saveError) return <span className="saved-chip error">Not saved</span>;
  return (
    <span className={`saved-chip ${show ? "on" : ""}`} aria-live="polite" title="Saved in this browser">
      {show ? "✓ Saved" : ""}
    </span>
  );
}
