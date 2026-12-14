import { useEffect, useRef, useState } from "react";
import type { System } from "@/types/content";
import { useMotion } from "./Motion";
import type { Gallery } from "@/scene/works/gallery";
import "./ProjectArt.css";

const actions: Record<string, string> = {
  overnetting: "Pulse the print",
  shkolodrive: "Open the eye",
  "over-adapter": "Spin the links",
  cislog: "Split the mask",
};

export function ProjectArt({
  system,
  className,
  action = actions[system.id],
}: {
  system: System;
  className: string;
  action?: string;
}) {
  const { moving } = useMotion();
  const [failed, setFailed] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const gallery = useRef<Gallery | null>(null);
  const pending = useRef<string | null>(null);
  const active = moving && !failed && typeof actions[system.id] === "string";
  const { id } = system;

  useEffect(() => {
    const surface = canvas.current;
    const control = button.current;
    if (!active || !surface || !control) return;
    const controller = new AbortController();
    const { signal } = controller;
    const fallback = () => {
      if (!signal.aborted) setFailed(true);
    };
    surface.addEventListener("webglcontextlost", fallback, { signal });
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || signal.aborted) return;
        observer.disconnect();
        import("@/scene/works/gallery")
          .then(({ createGallery }) => {
            if (signal.aborted) return;
            gallery.current = createGallery(surface, control, signal, fallback);
            gallery.current.show(control.dataset.project!);
            if (pending.current === control.dataset.project) control.click();
            pending.current = null;
          })
          .catch(fallback);
      },
      { rootMargin: "140px 0px" },
    );
    observer.observe(control);
    return () => {
      controller.abort();
      observer.disconnect();
      gallery.current = null;
      pending.current = null;
      control.classList.remove("ready", "playing", "tracking");
    };
  }, [active]);

  useEffect(() => {
    gallery.current?.show(id);
  }, [id]);

  const image = (
    <img src={"/images/" + id + ".webp"} loading="lazy" draggable={false} width="627" height="627" alt="" />
  );
  if (!active) return <div className={"artwork " + className}>{image}</div>;

  return (
    <button
      ref={button}
      type="button"
      className={"artwork " + className}
      data-project={id}
      onClick={() => {
        if (!gallery.current) pending.current = id;
      }}
      aria-label={action + " — " + system.name}
    >
      {image}
      <canvas ref={canvas} aria-hidden="true" />
      {id === "overnetting" && (
        <span className="lens" aria-hidden="true">
          {image}
        </span>
      )}
      <span className="art-action">
        <span aria-hidden="true" />
        {action}
      </span>
    </button>
  );
}
