import { useStore } from "../state/store";

/** One-click light / dark switch, always in the top bar. */
export function ThemeToggle() {
  const { state, updateSettings } = useStore();
  const dark = document.documentElement.dataset.theme === "dark";
  const next = dark ? "light" : "dark";
  return (
    <button
      className="icon-btn theme-toggle"
      onClick={() => updateSettings({ theme: next })}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode (now: ${state.settings.theme === "system" ? "matching your device" : state.settings.theme})`}
    >
      <span aria-hidden>{dark ? "☀" : "☾"}</span>
    </button>
  );
}
