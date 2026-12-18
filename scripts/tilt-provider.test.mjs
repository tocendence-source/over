import assert from "node:assert/strict";
import fs from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";
import { calibrateTilt, publishTilt, siteTilt } from "../src/scene/tilt.ts";
import { observeCover } from "../src/scene/visibility.ts";

// Run the published provider logic, not a second reimplementation. Replace
// only its final JSX return with accessible hook state; Node does not render JSX.
const source = fs.readFileSync(
  process.env.OVER_TILT_PROVIDER_SOURCE ?? new URL("../src/components/TiltControl.tsx", import.meta.url),
  "utf8",
);
const begin = source.indexOf("export function TiltProvider(");
const jsx = source.indexOf("\n  return (\n    <TiltContext.Provider", begin);
const next = source.indexOf("\nexport function TiltControl(", jsx);
assert.ok(begin >= 0 && jsx > begin && next > jsx);
assert.match(source.slice(jsx, next), /<TiltContext.Provider value={supported && moving \? { mode, toggle } : null}/);
const provider = stripTypeScriptTypes(
  'type PermissionAPI = { requestPermission?: () => Promise<string> };\n' +
  'type Mode = "idle" | "asking" | "starting" | "active" | "denied" | "unavailable";\n' +
  source.slice(begin, jsx).replace("export function TiltProvider", "function TiltProvider") +
  "\nreturn { mode, toggle, supported, enabled, inView };\n}",
);
const makeProvider = new Function(
  "useMotion", "useEffect", "useRef", "useState", "window", "navigator", "screen",
  "IntersectionObserver", "document", "matchMedia", "DeviceOrientationEvent",
  "calibrateTilt", "publishTilt", "clearTimeout", "fetch", "XMLHttpRequest", provider + "\nreturn TiltProvider;",
);

class MockTarget {
  constructor() { this.events = new Map(); }
  addEventListener(name, callback) {
    if (!this.events.has(name)) this.events.set(name, new Set());
    this.events.get(name).add(callback);
  }
  removeEventListener(name, callback) { this.events.get(name)?.delete(callback); }
  send(name, data = {}) {
    for (const callback of [...(this.events.get(name) ?? [])]) callback(data);
  }
  count(name) { return this.events.get(name)?.size ?? 0; }
}

function harness(t, options = {}) {
  publishTilt(null);
  t.after(() => publishTilt(null));
  const state = [];
  const effects = [];
  const observers = [];
  const scheduled = new Map();
  let cursor = 0, dirty = true, moving = options.moving ?? true, now = 0, timerId = 0, calls = 0;
  let network = 0;
  let rendered;
  const forbidden = () => { network++; throw new Error("tilt may not send data"); };
  const window = new MockTarget();
  window.isSecureContext = options.secure ?? true;
  window.orientation = 0;
  window.setTimeout = (callback, delay) => {
    const id = ++timerId;
    scheduled.set(id, { callback, deadline: now + delay });
    return id;
  };
  const doc = new MockTarget();
  doc.hidden = false;
  const art = {};
  doc.querySelectorAll = () => [art];
  const orientation = options.legacy ? undefined : Object.assign(new MockTarget(), { angle: 0 });
  const screen = { orientation };
  const sensor = options.noApi ? undefined : class Sensor {};
  if (sensor && !options.noRequest) sensor.requestPermission = () => {
    calls++;
    return options.permission?.() ?? Promise.resolve("granted");
  };
  class FakeObserver {
    constructor(callback, options) { this.callback = callback; this.options = options; observers.push(this); }
    observe(target) { this.target = target; }
    disconnect() { this.target = null; }
    show() { this.callback([{ target: this.target, isIntersecting: true }], this); }
    record(visible, width, height) {
      assert.ok(this.target, "must queue an observation while attached");
      this.recorded = [{ target: this.target, isIntersecting: visible, intersectionRect: { width, height } }];
    }
    deliver() {
      assert.ok(this.recorded);
      this.callback(this.recorded, this); // browsers can deliver tasks queued before disconnect.
      this.recorded = null;
    }
  }

  const useState = (initial) => {
    const index = cursor++;
    if (!(index in state)) state[index] = typeof initial === "function" ? initial() : initial;
    return [state[index], (value) => {
      if (!Object.is(state[index], value)) { state[index] = value; dirty = true; }
    }];
  };
  const useRef = (initial) => {
    const index = cursor++;
    return state[index] ??= { current: initial };
  };
  const useEffect = (run, deps) => {
    const index = cursor++;
    const previous = effects[index];
    if (previous?.deps.length === deps.length && deps.every((d, i) => Object.is(d, previous.deps[i]))) return;
    effects[index] = { deps, run, dispose: previous?.dispose };
  };
  const TiltProvider = makeProvider(
    () => ({ moving }), useEffect, useRef, useState, window,
    { maxTouchPoints: options.touch ?? 5, sendBeacon: forbidden }, screen, FakeObserver, doc,
    () => ({ matches: !!options.coarse }), sensor, calibrateTilt, publishTilt,
    id => scheduled.delete(id), forbidden, forbidden,
  );
  function flush() {
    for (let renders = 0; dirty; renders++) {
      if (renders === 30) throw new Error("test harness failed to settle");
      dirty = false;
      cursor = 0;
      rendered = TiltProvider({ children: null, view: "home" });
      for (const effect of effects) {
        if (effect?.run) { effect.dispose?.(); effect.dispose = effect.run(); effect.run = null; }
      }
    }
  }
  t.after(() => { for (const effect of effects) effect?.dispose?.(); });
  flush();
  return {
    window, doc, orientation, observers, art, FakeObserver,
    get state() { return rendered; },
    get requests() { return calls; },
    get uploads() { return network; },
    flush,
    moving(value) { moving = value; dirty = true; flush(); },
    sample(gamma, beta = 30, alpha = 0) { window.send("deviceorientation", { gamma, beta, alpha }); flush(); },
    show() { observers.at(-1).show(); flush(); },
    rotate(angle) {
      if (orientation) { orientation.angle = angle; orientation.send("change"); }
      else { window.orientation = angle; window.send("orientationchange"); }
      flush();
    },
    advance(ms) {
      now += ms;
      for (const [id, task] of [...scheduled]) {
        if (task.deadline <= now) { scheduled.delete(id); task.callback(); }
      }
      flush();
    },
  };
}

async function activate(h) {
  const promise = h.state.toggle();
  assert.equal(h.requests, 1, "permission called before the click task yields");
  await promise;
  h.flush(); h.show();
  h.sample(0); h.sample(10);
  assert.equal(h.state.mode, "active");
  assert.ok(Math.abs(siteTilt.x) + Math.abs(siteTilt.y) > 0.1);
}

for (const legacy of [false, true]) {
  test(`rotation clears stale shared tilt before any new sample (${legacy ? "legacy iOS event" : "screen orientation event"})`, async t => {
    const h = harness(t, { legacy });
    await activate(h);
    h.rotate(90);
    // Do not deliver a sensor sample first; this is the failing real-source
    // state. A browser can delay or emit null data during this interval.
    assert.deepEqual({ ...siteTilt }, { x: 0, y: 0, enabled: false });
    h.sample(null, null);
    assert.deepEqual({ ...siteTilt }, { x: 0, y: 0, enabled: false });
    h.sample(18);
    assert.equal(siteTilt.enabled, true);
    assert.equal(Math.abs(siteTilt.x), 0);
    assert.equal(Math.abs(siteTilt.y), 0);
    h.sample(7);
    assert.ok(Math.abs(siteTilt.x) + Math.abs(siteTilt.y) > 0.1);
    assert.equal(h.state.mode, "active");
    assert.equal(h.requests, 1);
    assert.equal(h.uploads, 0);
    h.moving(false);
    assert.equal(h.window.count("deviceorientation"), 0);
    assert.equal(h.window.count("orientationchange"), 0);
    assert.equal(h.orientation?.count("change") ?? 0, 0);
    assert.deepEqual({ ...siteTilt }, { x: 0, y: 0, enabled: false });
  });
}

test("permission denial does not subscribe or publish tilt; normal artwork remains independent", async t => {
  const h = harness(t, { permission: () => Promise.resolve("denied") });
  await h.state.toggle();
  h.flush();
  assert.equal(h.state.mode, "denied");
  assert.equal(h.requests, 1);
  assert.equal(h.window.count("deviceorientation"), 0);
  assert.deepEqual({ ...siteTilt }, { x: 0, y: 0, enabled: false });
  assert.equal(h.uploads, 0);
});

test("unsupported/insecure/desktop-only mode never asks permission", async t => {
  for (const options of [{ noApi: true }, { secure: false }, { touch: 0 }]) {
    const h = harness(t, options);
    assert.equal(h.state.supported, false);
    await h.state.toggle();
    assert.equal(h.requests, 0);
    assert.equal(h.window.count("deviceorientation"), 0);
  }
});

test("a browser without requestPermission stops after no usable samples", async t => {
  const h = harness(t, { noRequest: true });
  await h.state.toggle();
  h.flush(); h.show();
  assert.equal(h.state.mode, "starting");
  assert.equal(h.requests, 0);
  h.sample(null, null);
  h.advance(3500);
  assert.equal(h.state.mode, "unavailable");
  assert.equal(h.window.count("deviceorientation"), 0);
  assert.equal(h.uploads, 0);
});

test("reduced motion or Motion off invalidates a still-pending permission request", async t => {
  let resolve;
  const h = harness(t, { permission: () => new Promise(handler => { resolve = handler; }) });
  const pending = h.state.toggle();
  h.flush();
  assert.equal(h.state.mode, "asking");
  h.moving(false);
  resolve("granted");
  await pending;
  h.flush();
  assert.equal(h.state.mode, "idle");
  assert.equal(h.window.count("deviceorientation"), 0);
  h.moving(true);
  assert.equal(h.state.mode, "idle");
  assert.deepEqual({ ...siteTilt }, { x: 0, y: 0, enabled: false });
});

test("duplicate native orientation notifications do not drop current calibrated samples", async t => {
  const h = harness(t);
  await activate(h);
  h.rotate(90);
  h.sample(20);
  h.sample(10);
  assert.ok(Math.abs(siteTilt.x) + Math.abs(siteTilt.y) > 0.1);
  const current = { ...siteTilt };
  h.window.send("orientationchange");
  h.orientation.send("change");
  assert.deepEqual({ ...siteTilt }, current);
  assert.equal(h.requests, 1);
});

test("hiding stops orientation reads, and the first valid sample on return recenters", async t => {
  const h = harness(t);
  await activate(h);
  h.doc.hidden = true;
  h.doc.send("visibilitychange");
  h.flush();
  assert.equal(h.window.count("deviceorientation"), 0);
  assert.deepEqual({ ...siteTilt }, { x: 0, y: 0, enabled: false });
  h.doc.hidden = false;
  h.doc.send("visibilitychange");
  h.flush();
  h.sample(24);
  assert.equal(siteTilt.enabled, true);
  assert.equal(Math.abs(siteTilt.x), 0);
  assert.equal(Math.abs(siteTilt.y), 0);
  assert.equal(h.uploads, 0);
});

// Execute the actual Eclipse startup/teardown hook body. Only its dynamic
// import is substituted by a counted local loader; independent source tests
// execute the real startScene no-WebGL and interrupted-request paths.
const eclipse = fs.readFileSync(new URL("../src/components/Eclipse.tsx", import.meta.url), "utf8");
const setup = "  useEffect(() => {\n    setReady(false);";
const hookStart = eclipse.indexOf(setup);
const hookEnd = eclipse.indexOf("\n  }, [moving]);", hookStart);
assert.ok(hookStart >= 0 && hookEnd > hookStart);
const hook = eclipse.slice(hookStart + "  useEffect(() => {".length, hookEnd);
assert.equal(hook.split('import("@/scene/eclipse")').length, 2);
const body = stripTypeScriptTypes("function handleEclipse() {\n" +
  hook.replace('import("@/scene/eclipse")', "loadScene()") + "\n}");
const mountEclipse = new Function(
  "moving", "canvas", "control", "setReady", "setFailed", "observeCover", "loadScene",
  body + "\nreturn handleEclipse();",
);

test("combined Eclipse and TiltProvider: queued visibility + rotation + reduced motion cannot restart disabled work", async t => {
  const h = harness(t);
  const header = { offsetHeight: 56 };
  h.doc.querySelector = selector => selector === "header" ? header : null;
  const resize = [];
  class FakeResize {
    constructor(callback) { this.callback = callback; resize.push(this); }
    observe(element) { assert.equal(element, header); }
    disconnect() { this.disconnected = true; }
    deliver() { this.callback([], this); }
  }
  const globals = { document: h.doc, IntersectionObserver: h.FakeObserver, ResizeObserver: FakeResize };
  const originals = Object.fromEntries(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals))
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
  t.after(() => { for (const [key, value] of Object.entries(originals)) {
    if (value) Object.defineProperty(globalThis, key, value);
    else delete globalThis[key];
  } });

  const surface = new MockTarget();
  surface.closest = () => h.art;
  const canvas = { current: surface }, control = { current: {} };
  const ready = [], failures = [], calls = [];
  const loadScene = async () => {
    calls.push("load");
    return { startScene: (_canvas, _button, signal) => { signal.throwIfAborted(); calls.push("start"); } };
  };

  // An inline project's tilt switch can be active before the hero becomes visible.
  await activate(h);
  const stopOldHero = mountEclipse(true, canvas, control, value => ready.push(value),
                                  value => failures.push(value), observeCover, loadScene);
  resize.at(-1).deliver();
  const oldObserver = h.observers.at(-1);
  assert.ok(oldObserver.options.rootMargin.includes("-57px"));
  oldObserver.record(true, 320, 0);
  oldObserver.deliver();
  assert.deepEqual(calls, [], "zero visible height doesn't import a scene");
  oldObserver.record(true, 320, 1);
  h.rotate(90);
  assert.deepEqual({ ...siteTilt }, { x: 0, y: 0, enabled: false });

  // Reduced motion triggers real provider cleanup and Eclipse's extracted
  // effect cleanup while the previous positive geometry callback is pending.
  h.moving(false);
  stopOldHero();
  oldObserver.deliver();
  h.sample(15);
  assert.deepEqual(calls, []);
  assert.deepEqual({ ...siteTilt }, { x: 0, y: 0, enabled: false });
  assert.equal(h.window.count("deviceorientation"), 0);

  h.moving(true);
  assert.equal(h.state.mode, "idle");
  assert.equal(h.requests, 1, "lifting reduced motion never requests permission on its own");
  const stopNewHero = mountEclipse(true, canvas, control, value => ready.push(value),
                                  value => failures.push(value), observeCover, loadScene);
  t.after(stopNewHero);
  resize.at(-1).deliver();
  const newObserver = h.observers.at(-1);
  newObserver.record(true, 320, 1);
  newObserver.deliver();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls, ["load", "start"]);
  assert.equal(ready.at(-1), true);
  assert.deepEqual(failures, []);
  assert.equal(h.uploads, 0);
});
