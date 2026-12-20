import { useEffect, useState, type MouseEvent, type ReactNode } from "react";

/** Hash routes like "#/topics/t3". A "#s=…" share fragment is not a route. */
function currentPath(): string {
  const h = location.hash;
  if (!h.startsWith("#/")) return "/";
  return h.slice(1);
}

export function navigate(path: string) {
  if (currentPath() === path) return;
  location.hash = path;
  window.scrollTo({ top: 0 });
}

export function useRoute(): { path: string; parts: string[]; query: URLSearchParams } {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const on = () => setPath(currentPath());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const [route, search = ""] = path.split("?");
  return { path: route, parts: route.split("/").filter(Boolean), query: new URLSearchParams(search) };
}

export function Link({
  to,
  children,
  className,
  onClick,
  ...rest
}: {
  to: string;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  "aria-current"?: "page" | undefined;
  title?: string;
}) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={(e: MouseEvent) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        onClick?.();
        navigate(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
