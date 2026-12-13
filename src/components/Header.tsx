import { useEffect, useRef, useState } from "react";
import { Link } from "@/lib/router";
import { Arrow } from "./Icons";

const menu = [
  ["/systems", "Projects"],
  ["/methodology", "Method"],
  ["/operator", "About me"],
];

export function Header({ active }: { active: string }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        button.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("hashchange", close);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("hashchange", close);
    };
  }, [open]);
  return (
    <header
      className="header"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <div className="wrap bar">
        <Link to="/" className="brand" ariaLabel="OVER home" onNavigate={close}>
          <img src="/favicon.svg" alt="" width="27" height="27" />
          OVER
        </Link>
        <button
          className="menu-button"
          aria-controls="primary"
          aria-expanded={open}
          ref={button}
          onClick={() => setOpen(!open)}
        >
          <span className="menu-text">{open ? "Close" : "Menu"}</span>
          <span aria-hidden="true" />
        </button>
        <nav id="primary" aria-label="Main" className={open ? "open" : ""}>
          {menu.map(([to, label]) => (
            <Link key={to} to={to} onNavigate={close} current={active === to}>
              {label}
            </Link>
          ))}
        </nav>
        <Link to="/contact" className="contact-button" onNavigate={close}>
          Get in touch <Arrow />
        </Link>
      </div>
    </header>
  );
}
