import { TiltControl } from "./TiltControl";
import { useMotion } from "./Motion";
import { observeCover } from "@/scene/visibility";
import { useEffect, useRef, useState } from "react";

export function Eclipse() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const control = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const { moving: allowed, reduced, toggle } = useMotion();
  const moving = allowed && !failed;
  useEffect(() => {
    setReady(false);
    if (!moving || !canvas.current || !control.current) return;
    const surface = canvas.current;
    const interaction = control.current;
    const aborter = new AbortController();
    const { signal } = aborter;
    const fallback = () => {
      aborter.abort();
      setFailed(true);
      setReady(false);
    };
    surface.addEventListener("webglcontextlost", fallback, { signal });
    // Deep links can go straight to a project without downloading WebGL.
    const stop = observeCover(surface.closest<HTMLElement>(".cover")!, (visible) => {
      if (!visible || signal.aborted) return;
      stop();
      import("@/scene/eclipse")
        .then(({ startScene }) => (signal.aborted ? undefined : startScene(surface, interaction, signal)))
        .then(() => {
          if (!signal.aborted) setReady(true);
        })
        .catch(() => {
          if (!signal.aborted) fallback();
        });
    });
    return () => {
      stop();
      aborter.abort();
    };
  }, [moving]);
  return (
    <>
      <div className={ready ? "eclipse live" : "eclipse"}>
        <img src="/images/eclipse.webp" width="1254" height="1254" fetchPriority="high" alt="" />
        {moving && (
          <button
            className="ignite"
            ref={control}
            disabled={!ready}
            aria-hidden={!ready}
            aria-label="Hold to ignite the eclipse or drag to rotate it"
          >
            <canvas ref={canvas} aria-hidden="true" />
            <span>Hold to ignite</span>
          </button>
        )}
      </div>
      {moving && ready && <TiltControl />}
      {!reduced && !failed && (
        <button className="motion" aria-pressed={moving} onClick={toggle}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
            <path d={moving ? "M4 2h3v14H4zM11 2h3v14h-3z" : "M4 2v14l12-7z"} />
          </svg>
          Motion {moving ? "on" : "off"}
        </button>
      )}
    </>
  );
}
