import { useStore } from "../state/store";

/** One-click light / dark switch, always in the top bar. */
export function ThemeToggle() {
  const { state, updateSettings } = useStore();
  const t = state.settings.theme;
  const dark = t === "dark" || (t === "system" && Boolean(window.matchMedia?.("(prefers-color-scheme: dark)").matches));
  const next = dark ? "light" : "dark";
  return (
    <button
      className="icon-btn theme-toggle"
      onClick={() => updateSettings({ theme: next })}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
    >
      <span aria-hidden>{dark ? "☀" : "☾"}</span>
    </button>
  );
}
