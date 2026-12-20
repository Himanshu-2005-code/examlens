import { useAiStatus, useRefining } from "../lib/ai";
import { Link } from "../state/router";

/** Shows what the on-device AI is doing; links to Settings to switch it. */
export function AiChip() {
  const s = useAiStatus();
  const refining = useRefining();
  if (s.state === "off") return null;
  let text = "AI ready";
  let cls = "ok";
  let title = "On-device AI (Hugging Face Transformers.js) groups questions by meaning. Nothing leaves your device.";
  if (s.state === "loading") {
    const pct = s.total ? Math.round((s.loaded / s.total) * 100) : 0;
    text = s.total ? `AI loading ${pct}%` : "AI starting…";
    cls = "busy";
    title = "Downloading the AI model once (about 23 MB). The app works meanwhile.";
  } else if (s.state === "error") {
    text = "AI paused";
    cls = "warn";
    title = s.message;
  } else if (s.state === "idle") {
    return null;
  } else if (refining) {
    text = "AI refining…";
    cls = "busy";
  }
  return (
    <Link to="/settings" className={`ai-chip ${cls}`} title={title} aria-label={`${text}. ${title}`}>
      <span className="ai-dot" aria-hidden />
      {text}
    </Link>
  );
}
