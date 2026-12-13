import { useEffect, useState, type ReactNode } from "react";
import { EXTERNAL_REL, safeHref } from "./security";

function readHash() {
  const path = "/" + location.hash.replace(/^#\/?/, "").replace(/\/$/, "");
  if (path === "/access") return "/contact";
  if (path === "/hero" || path === "/main") return "/";
  if (path === "/about") return "/operator";
  if (path === "/projects") return "/systems";
  return path;
}

export function useRoute() {
  const [path, setPath] = useState(readHash);
  useEffect(() => {
    const onChange = () => setPath(readHash());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return path;
}

type LinkProps = {
  to: string;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
  onNavigate?: () => void;
  current?: boolean;
};

export function Link({ to, children, className, ariaLabel, onNavigate, current }: LinkProps) {
  const external = to.startsWith("https:");
  return (
    <a
      className={className}
      aria-label={ariaLabel}
      aria-current={current ? "location" : undefined}
      href={external ? safeHref(to) : "#" + to}
      {...(external && { target: "_blank", rel: EXTERNAL_REL })}
      onClick={(event) => {
        if (external || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        onNavigate?.();
        if (readHash() !== to) return;
        event.preventDefault();
        const target = document.getElementById(to === "/" ? "main" : to.slice(1));
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: "start" });
      }}
    >
      {children}
    </a>
  );
}
