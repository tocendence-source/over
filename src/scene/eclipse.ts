import { siteTilt as tilt } from "./tilt";
import { observeCover } from "./visibility";
import { debris } from "./shards";
import * as T from "three";
import vertexShader from "./stone.vert?raw";
import fragmentShader from "./stone.frag?raw";
import haloShader from "./halo.frag?raw";
import dustShader from "./dust.vert?raw";

const { sin, cos, PI } = Math;
const { damp, smoothstep, clamp } = T.MathUtils;

function sculpture(buffer: ArrayBuffer) {
  const [size, tip] = new Uint16Array(buffer, 0, 2);
  const vertices = new Int16Array(buffer, 4, size * 6);
  const shading = new Uint8Array(buffer, 4 + size * 12, size * 4);
  const faces = new Uint16Array(buffer, 4 + size * 16);
  const poses = [0, 1].map((pose) => {
    const geometry = new T.BufferGeometry();
    const data = vertices.subarray(pose * size * 3, (pose + 1) * size * 3);
    const attribute = new T.BufferAttribute(
      Float32Array.from(data, (v) => v / 16384),
      3,
    );
    geometry.setAttribute("position", attribute);
    geometry.setIndex(new T.BufferAttribute(faces, 1));
    geometry.computeVertexNormals();
    return { geometry, top: new T.Vector3().fromBufferAttribute(attribute, tip) };
  });
  const [rest, open] = poses;
  rest.geometry.setAttribute("sculpt", new T.BufferAttribute(shading, 4, true));
  rest.geometry.setAttribute("extended", open.geometry.getAttribute("position"));
  rest.geometry.setAttribute("extendedNormal", open.geometry.getAttribute("normal"));
  return { geometry: rest.geometry, from: rest.top, to: open.top };
}

function orbit() {
  const geometry = new T.BufferGeometry();
  const rand = T.MathUtils.seededRandom;
  rand(703);
  const count = 14000;
  const points = [],
    sizes = [];
  for (let i = 0; i < count; ++i) {
    const spread = rand() ** 4;
    points.push(
      rand() * PI * 2,
      0.91 + (rand() - 0.5) * (0.105 + 0.5 * spread),
      (rand() - 0.5) * (0.012 + 0.38 * spread),
    );
    sizes.push(0.4 + rand() ** 8 * 2.3);
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("size", new T.Float32BufferAttribute(sizes, 1));
  return geometry;
}

export async function startScene(canvas: HTMLCanvasElement, button: HTMLButtonElement, signal: AbortSignal) {
  // Leave the poster in place when WebGL is unavailable without fetching 3D data.
  signal.throwIfAborted();
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!context) throw new Error("WebGL unavailable");
  const [model, map, relief] = await Promise.all([
    fetch("/scene/sculpt.bin", { signal }).then((r) => {
      if (!r.ok) throw new Error("Hand unavailable");
      return r.arrayBuffer();
    }),
    new T.TextureLoader().loadAsync("/scene/basalt.webp"),
    new T.TextureLoader().loadAsync("/scene/impact.webp"),
  ]);
  signal.throwIfAborted();
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.flipY = false;
  relief.wrapS = T.RepeatWrapping;
  const renderer = new T.WebGLRenderer({ canvas, context });
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 15);
  camera.position.z = 6;
  const world = new T.Scene();
  const stage = new T.Group();
  world.add(stage);
  const radius = 0.55;
  const light = new T.Vector3();
  const uniforms = {
    uTime: { value: 0 },
    uEnergy: { value: 0 },
    uWidth: { value: 800 },
    uReach: { value: 0 },
    uLight: { value: light },
    uOffset: { value: new T.Vector2() },
    uBasalt: { value: map },
    uRelief: { value: relief },
  };
  const poses = sculpture(model);
  const hand = new T.Mesh(
    poses.geometry,
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      defines: { HAND: 1 },
    }),
  );
  const orb = new T.Mesh(
    new T.SphereGeometry(radius, 240, 152),
    new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader }),
  );
  const additive = { uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending };
  function glow(size: number, flare: boolean) {
    return new T.Mesh(
      new T.PlaneGeometry(size, size),
      new T.ShaderMaterial({
        ...additive,
        defines: flare ? { FLARE: 1 } : {},
        vertexShader:
          "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: haloShader,
      }),
    );
  }
  const halo = glow(radius * 3.8, false);
  const flare = glow(0.99, true);
  const belt = new T.Points(
    orbit(),
    new T.ShaderMaterial({
      ...additive,
      vertexShader: dustShader,
      fragmentShader:
        "varying float intensity; void main(){gl_FragColor=vec4(1.,.79,.04,intensity*(1.-smoothstep(.16,.5,length(gl_PointCoord-.5))));}",
    }),
  );
  const fragments = debris(uniforms);
  stage.add(fragments, orb, halo, belt, hand, flare);

  const cover = button.closest<HTMLElement>(".cover")!;
  let pointerX = 0,
    pointerY = 0,
    tx = 0,
    ty = 0,
    x = 0,
    y = 0,
    target = 0,
    charge = 0,
    spin = 0,
    turn = 0;
  let lastX = 0,
    down = false,
    release = 0;
  const hold = () => {
    target = 1;
    button.classList.add("lit");
    clearTimeout(release);
  };
  const lift = () => {
    down = false;
    clearTimeout(release);
    release = window.setTimeout(() => {
      target = 0;
      button.classList.remove("lit");
    }, 580);
  };
  const pulse = () => {
    hold();
    lift();
  };
  button.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      button.setPointerCapture(e.pointerId);
      down = true;
      lastX = e.clientX;
      hold();
    },
    { signal },
  );
  button.addEventListener("lostpointercapture", lift, { signal });
  button.addEventListener(
    "keydown",
    (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!e.repeat) hold();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        spin += e.key === "ArrowLeft" ? -0.4 : 0.4;
      }
    },
    { signal },
  );
  button.addEventListener(
    "keyup",
    (e) => {
      if (e.key === " " || e.key === "Enter") lift();
    },
    { signal },
  );
  button.addEventListener("blur", lift, { signal });
  button.addEventListener(
    "click",
    (e) => {
      if (!e.detail) pulse();
    },
    { signal },
  );
  window.addEventListener(
    "pointermove",
    (e) => {
      if (!visible || !e.isPrimary) return;
      const rect = button.getBoundingClientRect();
      pointerX = clamp((2 * (e.clientX - rect.left)) / rect.width - 1, -1, 1);
      pointerY = clamp(1 - (2 * (e.clientY - rect.top)) / rect.height, -1, 1);
      if (down) spin += ((e.clientX - lastX) * 7) / rect.width;
      lastX = e.clientX;
    },
    { signal, passive: true },
  );
  const track = cover.parentElement!;
  let visible = false,
    distance = 1,
    center = 0,
    rise = 0;
  // Match the poster framing, then follow the finger across the full cover.
  const resize = new ResizeObserver(() => {
    const rect = button.getBoundingClientRect();
    const bounds = cover.getBoundingClientRect();
    const width = bounds.width,
      height = bounds.height;
    const left = bounds.left - rect.left,
      top = bounds.top - rect.top;
    const unit = 2 / rect.width;
    center = (width * 0.5 + left) * unit - 1;
    rise = 1 - (0.5 * height + top) * unit;
    camera.left = left * unit - 1;
    camera.right = camera.left + width * unit;
    camera.top = 1 - top * unit;
    camera.bottom = camera.top - height * unit;
    camera.updateProjectionMatrix();
    Object.assign(canvas.style, {
      left: left + "px",
      top: top + "px",
      width: width + "px",
      height: height + "px",
    });
    const ratio = Math.min(devicePixelRatio, 1.65, Math.sqrt(1950000 / (width * height)));
    renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false);
    uniforms.uWidth.value = rect.width * ratio;
    cover.style.setProperty("--height", height + "px");
    distance = Math.max(1, track.offsetHeight - height);
  });
  resize.observe(cover);
  resize.observe(button);
  const tip = new T.Vector3();
  let now = 0,
    frame = 0,
    lastTravel = -1,
    t = 0;
  const draw = (stamp: number) => {
    frame = requestAnimationFrame(draw);
    // Keep high refresh displays from spending a full GPU frame on every tick.
    if (stamp - now < 1000 / 60 - 1) return;
    const dt = Math.min(0.07, (stamp - now) / 1000);
    now = stamp;
    t += dt;
    const progress = clamp(
      (cover.getBoundingClientRect().top - track.getBoundingClientRect().top) / distance,
      0,
      1,
    );
    if (progress !== lastTravel) {
      cover.style.setProperty("--travel", progress.toFixed(4));
      cover.classList.toggle("close-up", progress >= 0.55);
      lastTravel = progress;
    }
    const scroll = smoothstep(progress, 0, 0.8);
    x = damp(x, pointerX, 5, dt);
    y = damp(y, pointerY, 5, dt);
    // One render loop for touch + sensors. The text and scroll track stay fixed.
    tx = damp(tx, tilt.x, 9, dt);
    ty = damp(ty, tilt.y, 9, dt);
    turn = damp(turn, spin, 8, dt);
    charge = damp(charge, target, target ? 6 : 3.4, dt);
    const reach = Math.max(charge, scroll);
    const energy = smoothstep(reach, 0.4, 1);
    const pose = 0.37 + 0.15 * sin(t * 1.53) + y * 0.2;
    uniforms.uTime.value = t + turn * 2;
    uniforms.uEnergy.value = energy;
    uniforms.uReach.value = pose + (1 - pose) * reach;
    const angle = -2.34 + tx * 0.095 - ty * 0.045 + x * 0.19 + 0.06 * sin(t * 0.74) + scroll * 0.43 + charge * 0.24;
    const ox = cos(angle),
      oy = sin(angle);
    uniforms.uOffset.value.set(ox, oy);
    orb.position.set(-0.06 + 0.036 * x, 0.376 + 0.026 * y + 0.013 * sin(t * 1.4), 0);
    orb.position.x += tx * 0.054;
    orb.position.y += ty * 0.042;
    orb.rotation.set(
      0.19 + y * 0.35 + scroll * 0.66 - ty * 0.38,
      0.8 + t * 0.076 + turn + scroll * 1.4 + x * 0.34 + tx * 0.49,
      -0.39 + charge * 0.29 + tx * 0.095,
    );
    halo.position.copy(orb.position);
    halo.position.z = -0.04;
    belt.position.copy(orb.position);
    belt.rotation.set(0.18 - y * 0.14 - energy * 0.51 + ty * 0.21, tx * 0.11, 0.39 + x * 0.17 + scroll * 0.52 + tx * 0.18, "ZXY");
    fragments.position.copy(orb.position);
    fragments.rotation.copy(belt.rotation);
    flare.position.set(orb.position.x + ox * radius, orb.position.y + oy * radius, 0.075);
    flare.scale.setScalar(1 + energy * 0.52);
    const gap = (0.102 + 0.024 * sin(t * 1.52) - y * 0.035) * (1 - reach);
    hand.rotation.set(
      0.13 + y * 0.18 + ty * 0.115,
      1.06 + x * 0.185 - charge * 0.085 + tx * 0.15,
      1.06 + 0.085 * x - 0.14 * reach + tx * 0.06,
      "ZXY",
    );
    hand.scale.setScalar(1.08);
    tip
      .lerpVectors(poses.from, poses.to, uniforms.uReach.value)
      .applyQuaternion(hand.quaternion)
      .multiplyScalar(hand.scale.x);
    hand.position.copy(flare.position);
    // Let the foreground travel farther, but keep the fingertip attached
    // to its light source when dragging, holding or scrolling in close.
    hand.position.x += tx * 0.103 * (1 - reach);
    hand.position.y += ty * 0.066 * (1 - reach) - gap;
    hand.position.z -= 0.09;
    hand.position.sub(tip);
    const zoom = 1 + smoothstep(progress, 0.1, 1) * 0.7;
    stage.scale.setScalar(zoom);
    const pan = smoothstep(progress, 0.08, 0.98);
    stage.position.set(
      -pan * (zoom * flare.position.x - center + 0.17),
      pan * (rise - zoom * flare.position.y + 0.04),
      0,
    );
    light.copy(flare.position).multiplyScalar(zoom).add(stage.position);
    renderer.render(world, camera);
  };
  const stop = observeCover(cover, (inView) => {
    cancelAnimationFrame(frame);
    visible = inView;
    if (visible) frame = requestAnimationFrame(draw);
  });
  signal.addEventListener(
    "abort",
    () => {
      clearTimeout(release);
      cancelAnimationFrame(frame);
      stop();
      resize.disconnect();
      cover.classList.remove("close-up");
      cover.style.removeProperty("--travel");
      cover.style.removeProperty("--height");
      for (const obj of [orb, hand, belt, halo, flare, fragments]) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
      map.dispose();
      relief.dispose();
      renderer.dispose();
    },
    { once: true },
  );
}
