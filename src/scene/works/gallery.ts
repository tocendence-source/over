import * as T from "three";
import { buildWork } from "./work";
import { onTiltChange, siteTilt } from "../tilt";

export type Gallery = { show: (id: string) => void };
const { clamp, damp, smoothstep } = T.MathUtils;

function dispose(scene: T.Scene) {
  scene.traverse((model) => {
    if (model instanceof T.Mesh || model instanceof T.Points) {
      model.geometry.dispose();
      model.material.dispose();
    }
  });
  scene.clear();
}

export function createGallery(
  canvas: HTMLCanvasElement,
  button: HTMLButtonElement,
  signal: AbortSignal,
  fallback: () => void,
): Gallery {
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!context) throw new Error("WebGL unavailable");
  const renderer = new T.WebGLRenderer({ canvas, context });
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 14);
  camera.position.z = 5;
  const textures = new Map<string, T.Texture>();
  const scene = new T.Scene();
  const cursor = new T.Vector2();
  const tiltAim = new T.Vector2();
  const state = {
    uMouse: { value: new T.Vector2() },
    uTilt: { value: new T.Vector2() },
    uTime: { value: 0 },
    uPhase: { value: 0 },
    uPower: { value: 0 },
    uHover: { value: 0 },
    uWidth: { value: 512 },
  };
  let update: ReturnType<typeof buildWork> | undefined;
  let id = "",
    visible = false,
    playing = false,
    held = false,
    hovering = false;
  let frame = 0,
    previous = 0,
    elapsed = 0,
    release = 0,
    spin = 0,
    targetSpin = 0;
  let lastX = 0,
    dragged = false,
    turn = 0;
  let preview = false,
    inFrame = false;
  const seen = new Set<string>();
  function beginPreview() {
    if (!inFrame || !update || seen.has(id)) return;
    seen.add(id);
    preview = true;
    elapsed = 0;
    wake();
  }
  function draw(now: number) {
    frame = 0;
    if (!visible || !update || signal.aborted || document.hidden) return;
    const dt = Math.min(0.05, (now - previous) * 0.001);
    if (dt < 0.015) {
      wake();
      return;
    }
    previous = now;
    elapsed += dt;
    // One short demonstration as a project enters the viewport. Real input wins.
    if (preview && elapsed > 1.23) preview = false;
    if (playing && !held && elapsed >= release) {
      playing = false;
      button.classList.remove("playing");
    }
    const mouse = state.uMouse.value;
    mouse.lerp(cursor, 1 - Math.exp(-10 * dt));
    sampleTilt();
    const tilt = state.uTilt.value;
    tilt.lerp(tiltAim, 1 - Math.exp(-11 * dt));
    const settlingTilt = tilt.distanceToSquared(tiltAim) > 0.000004;
    if (!settlingTilt) tilt.copy(tiltAim);
    const intro = preview ? smoothstep(elapsed, 0.05, 0.34) * (1 - smoothstep(elapsed, 0.82, 1.22)) : 0;
    const target = playing ? 1 : intro * (id === "cislog" ? 0.61 : 0.94);
    state.uPower.value = damp(state.uPower.value, target, playing ? 8 : 5.5, dt);
    state.uHover.value = damp(state.uHover.value, hovering ? 1 : 0, 8, dt);
    state.uTime.value += dt;
    state.uPhase.value = elapsed;
    if (turn > 0) {
      const previousTurn = turn;
      turn = Math.max(0, turn - dt / 1.3);
      targetSpin += 2 * Math.PI * (smoothstep(previousTurn, 0, 1) - smoothstep(turn, 0, 1));
    }
    spin = damp(spin, targetSpin, held ? 11 : 8, dt);
    update(spin);
    renderer.render(scene, camera);
    button.classList.add("ready");
    if (
      preview ||
      settlingTilt ||
      turn > 0 ||
      playing ||
      state.uPower.value > 0.001 ||
      mouse.distanceTo(cursor) > 0.001 ||
      Math.abs(targetSpin - spin) > 0.001 ||
      Math.abs(state.uHover.value - Number(hovering)) > 0.001 ||
      elapsed < 1.1
    ) {
      wake();
    }
  }
  function wake() {
    if (!frame && visible && update && !signal.aborted && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function sampleTilt() {
    const active = inFrame && siteTilt.enabled;
    tiltAim.set(active ? siteTilt.x : 0, active ? siteTilt.y : 0);
  }
  const stopTilt = onTiltChange(() => {
    if (!visible || !inFrame || document.hidden) return;
    sampleTilt();
    const tilt = state.uTilt.value;
    if (tilt.distanceToSquared(tiltAim) > 0.000036 || (!siteTilt.enabled && tilt.lengthSq() > 0)) wake();
  });
  document.addEventListener("visibilitychange", wake, { signal });
  function reset() {
    preview = held = playing = hovering = false;
    turn = 0;
    button.classList.remove("playing", "tracking");
    cursor.set(0, 0);
  }
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      inFrame = entry.intersectionRatio >= 0.35;
      if (visible) {
        beginPreview();
        wake();
      } else reset();
    },
    { threshold: [0, 0.35] },
  );
  observer.observe(button);
  const size = new ResizeObserver(() => {
    const width = Math.min(1024, Math.round(button.clientWidth * Math.min(devicePixelRatio, 2)));
    if (!width) return;
    state.uWidth.value = width;
    renderer.setSize(width, width, false);
    wake();
  });
  size.observe(button);

  function point(e: PointerEvent) {
    if (!e.isPrimary) return;
    const bounds = button.getBoundingClientRect();
    const x = e.clientX - bounds.left,
      y = e.clientY - bounds.top;
    cursor.set(clamp((2 * x) / bounds.width - 1, -1, 1), clamp(1 - (2 * y) / bounds.height, -1, 1));
    button.style.setProperty("--x", x + "px");
    button.style.setProperty("--y", y + "px");
    button.classList.toggle(
      "tracking",
      e.pointerType === "mouse" && x >= 0 && y >= 0 && x <= bounds.width && y <= bounds.height,
    );
    hovering = true;
    if (held && id === "over-adapter") {
      const dx = e.clientX - lastX;
      targetSpin += (dx * 7) / bounds.width;
      if (Math.abs(dx) > 1) dragged = true;
    }
    lastX = e.clientX;
    wake();
  }
  function activate() {
    elapsed = 0;
    preview = false;
    seen.add(id);
    release = 1.12;
    playing = true;
    button.classList.add("playing");
    wake();
  }
  function finish() {
    if (!held) return;
    held = false;
    if (id === "over-adapter" && !dragged) turn = 1;
    release = Math.max(release, elapsed + 0.22);
    wake();
  }
  button.addEventListener("pointermove", point, { signal });
  button.addEventListener(
    "pointerleave",
    () => {
      button.classList.remove("tracking");
      if (!held) {
        hovering = false;
        cursor.set(0, 0);
        wake();
      }
    },
    { signal },
  );
  button.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      point(e);
      button.setPointerCapture(e.pointerId);
      turn = 0;
      held = true;
      dragged = false;
      activate();
    },
    { signal },
  );
  button.addEventListener("pointerup", finish, { signal });
  button.addEventListener("lostpointercapture", finish, { signal });
  button.addEventListener(
    "pointercancel",
    () => {
      reset();
      wake();
    },
    { signal },
  );
  button.addEventListener(
    "click",
    (e) => {
      if (e.detail === 0) {
        if (id === "over-adapter") turn = 1;
        activate();
      }
    },
    { signal },
  );
  button.addEventListener(
    "keydown",
    (e) => {
      if (id !== "over-adapter" || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      targetSpin += e.key === "ArrowLeft" ? -0.48 : 0.48;
      activate();
    },
    { signal },
  );
  button.addEventListener("blur", finish, { signal });

  function show(next: string) {
    if (id === next) return;
    id = next;
    reset();
    button.classList.remove("ready");
    dispose(scene);
    update = undefined;
    elapsed = spin = targetSpin = 0;
    state.uPower.value = state.uHover.value = state.uTime.value = 0;
    state.uMouse.value.set(0, 0);
    state.uTilt.value.set(0, 0);
    function install(map: T.Texture) {
      if (signal.aborted || id !== next || update) return;
      update = buildWork(scene, id, { ...state, uArt: { value: map } });
      beginPreview();
      wake();
    }
    const cached = textures.get(id);
    if (cached) {
      if (cached.image) install(cached);
      return;
    }
    const url = id === "over-adapter" ? "/scene/basalt.webp" : "/images/" + id + ".webp";
    const texture = new T.TextureLoader().load(url, install, undefined, () => {
      textures.delete(next);
      if (id === next) fallback();
    });
    if (id === "over-adapter") {
      texture.wrapS = texture.wrapT = T.RepeatWrapping;
      texture.flipY = false;
    }
    textures.set(id, texture);
  }
  signal.addEventListener(
    "abort",
    () => {
      stopTilt();
      observer.disconnect();
      size.disconnect();
      cancelAnimationFrame(frame);
      dispose(scene);
      for (const texture of textures.values()) texture.dispose();
      renderer.dispose();
    },
    { once: true },
  );
  return { show };
}

export type ArtState = {
  uMouse: T.IUniform<T.Vector2>;
  uTilt: T.IUniform<T.Vector2>;
  uTime: T.IUniform<number>;
  uPhase: T.IUniform<number>;
  uPower: T.IUniform<number>;
  uHover: T.IUniform<number>;
  uWidth: T.IUniform<number>;
  uArt: T.IUniform<T.Texture>;
};
