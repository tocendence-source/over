import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { calibrateTilt, publishTilt } from "@/scene/tilt";
import { useMotion } from "./Motion";

type PermissionAPI = { requestPermission?: () => Promise<string> };
type Mode = "idle" | "asking" | "starting" | "active" | "denied" | "unavailable";
const labels: Record<Mode, string> = {
  idle: "Enable tilt", asking: "Allow tilt", starting: "Starting…",
  active: "Tilt on", denied: "Tilt blocked", unavailable: "No sensor",
};

const TiltContext = createContext<{ mode: Mode; toggle: () => void } | null>(null);

// Mounted once, above the route switch. Controls share one iOS permission
// gesture and all the renderers read one calibrated, local-only sample.
export function TiltProvider({ children, view }: { children: ReactNode; view: string }) {
  const { moving } = useMotion();
  const [mode, setMode] = useState<Mode>("idle");
  const [inView, setInView] = useState(false);
  const generation = useRef(0);
  const calibration = useRef(calibrateTilt());
  const supported = window.isSecureContext && typeof DeviceOrientationEvent !== "undefined" &&
    (navigator.maxTouchPoints > 0 || matchMedia("(pointer: coarse)").matches);
  const enabled = moving && (mode === "starting" || mode === "active");

  async function toggle() {
    if (enabled) return setMode("idle");
    if (!supported || !moving || mode === "asking") return;
    const id = ++generation.current;
    const sensor = DeviceOrientationEvent as PermissionAPI;
    try {
      setMode("asking");
      const result = sensor.requestPermission ? await sensor.requestPermission() : "granted";
      if (id !== generation.current) return;
      if (result !== "granted") return setMode("denied");
      calibration.current = calibrateTilt();
      setMode("starting");
    } catch {
      if (id === generation.current) setMode("denied");
    }
  }

  useEffect(() => {
    if (!moving) {
      generation.current++;
      setMode("idle");
    }
  }, [moving]);

  useEffect(() => {
    if (!enabled) return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setInView(visible.size > 0);
    });
    // Observe the art, not whole sections of text. Include the switches so an
    // opt-in can calibrate immediately even before its model enters the frame.
    document.querySelectorAll(".cover, button.artwork, .tilt-control").forEach(el => observer.observe(el));
    return () => {
      observer.disconnect();
      setInView(false);
    };
  }, [enabled, view]);

  useEffect(() => {
    if (!enabled || !inView) return;
    const sample = { x: 0, y: 0 };
    const angleOfScreen = () => screen.orientation?.angle ?? window.orientation ?? 0;
    let lastAngle = angleOfScreen();
    let timeout = 0;
    const read = (event: DeviceOrientationEvent) => {
      const angle = angleOfScreen();
      if (!calibration.current(event, angle, sample)) return;
      lastAngle = angle;
      if (timeout) {
        clearTimeout(timeout);
        timeout = 0;
        setMode("active");
      }
      publishTilt(sample);
    };
    const stop = () => {
      clearTimeout(timeout);
      timeout = 0;
      window.removeEventListener("deviceorientation", read);
      publishTilt(null);
    };
    const sync = () => {
      stop();
      if (document.hidden) {
        calibration.current = calibrateTilt();
        return;
      }
      timeout = window.setTimeout(() => setMode("unavailable"), 3500);
      window.addEventListener("deviceorientation", read);
    };
    // Clear the last screen-relative vector as soon as the screen rotates.
    // WebKit may deliver the next valid motion sample later; that sample sets
    // the new neutral pose without requiring another permission request.
    const orientation = screen.orientation;
    const resetOrientation = () => {
      const angle = angleOfScreen();
      if (angle === lastAngle) return; // Both rotation events may describe the same change.
      lastAngle = angle;
      calibration.current = calibrateTilt();
      publishTilt(null);
    };
    orientation?.addEventListener?.("change", resetOrientation);
    window.addEventListener("orientationchange", resetOrientation);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      orientation?.removeEventListener?.("change", resetOrientation);
      window.removeEventListener("orientationchange", resetOrientation);
      document.removeEventListener("visibilitychange", sync);
      stop();
    };
  }, [enabled, inView]);

  return (
    <TiltContext.Provider value={supported && moving ? { mode, toggle } : null}>
      {children}
    </TiltContext.Provider>
  );
}

export function TiltControl({ inline = false }: { inline?: boolean }) {
  const state = useContext(TiltContext);
  if (!state) return null;
  const { mode, toggle } = state;
  return (
    <button type="button" className={inline ? "motion tilt-control tilt-inline" : "motion tilt-control"}
      aria-pressed={mode === "starting" || mode === "active"} disabled={mode === "asking"} onClick={toggle}>
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor"
        strokeWidth="1.55" strokeLinecap="round" aria-hidden="true">
        <g transform="rotate(22 10 10)">
          <rect x="5" y="2" width="10" height="16" rx="2.2" />
          <path d="M9 15.2h2" />
        </g>
      </svg>
      <span aria-live="polite">{labels[mode]}</span>
    </button>
  );
}
