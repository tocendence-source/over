import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";

const MotionContext = createContext({ moving: false, reduced: false, toggle: () => {} });
export const useMotion = () => useContext(MotionContext);

export function MotionProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem("over.scene") !== "off";
    } catch {
      return true;
    }
  });
  const [reduced, setReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const moving = enabled && !reduced;

  useLayoutEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.motion = moving ? "full" : "reduced";
  }, [moving]);

  function toggle() {
    setEnabled(!enabled);
    try {
      localStorage.setItem("over.scene", enabled ? "off" : "on");
    } catch {
      // Private storage can be blocked.
    }
  }

  return <MotionContext.Provider value={{ moving, reduced, toggle }}>{children}</MotionContext.Provider>;
}
