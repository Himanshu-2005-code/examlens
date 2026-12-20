import { useEffect, useState } from "react";

/** The script this page is running, e.g. "assets/index-abc123.js". */
function currentBundle(): string | null {
  const s = [...document.scripts].map((x) => x.src).find((src) => /\/assets\/index-[^/]+\.js$/.test(src));
  return s ? s.slice(s.indexOf("assets/")) : null;
}

/**
 * The app is one page, so an open tab can keep running an old version after
 * a new deploy. This checks now and then, and offers a one-click reload.
 */
export function UpdateBanner() {
  const [stale, setStale] = useState(false);
  useEffect(() => {
    const mine = currentBundle();
    if (!mine || !import.meta.env.PROD) return;
    const check = async () => {
      try {
        const html = await (await fetch(`${import.meta.env.BASE_URL}index.html`, { cache: "no-store" })).text();
        const latest = html.match(/assets\/index-[^"']+\.js/)?.[0];
        if (latest && latest !== mine) setStale(true);
      } catch {
        /* offline: keep using this version */
      }
    };
    const onVisible = () => document.visibilityState === "visible" && void check();
    const id = setInterval(check, 5 * 60_000);
    document.addEventListener("visibilitychange", onVisible);
    void check();
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  if (!stale) return null;
  return (
    <div className="update-banner" role="status">
      A new version of ExamLens is ready.
      <button className="btn btn-small btn-primary" onClick={() => location.reload()}>
        Reload
      </button>
    </div>
  );
}
