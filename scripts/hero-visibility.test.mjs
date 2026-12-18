import assert from "node:assert/strict";
import { test } from "node:test";
import { observeCover } from "../src/scene/visibility.ts";

// Implements the relevant Intersection Observer steps: threshold index,
// isIntersecting can be true with zero area, and queued records survive a
// disconnect. Explicit delivery lets the test model cleanup before a task.
function browser(t) {
  const header = { offsetHeight: 56 };
  const cover = {};
  const observers = [];
  const resizeObservers = [];
  class IntersectionObserver {
    constructor(callback, options) {
      this.callback = callback;
      this.options = options;
      this.thresholds = [options.threshold ?? 0].flat().sort((a,b) => a-b);
      this.queue = [];
      this.index = -1;
      this.intersecting = false;
      observers.push(this);
    }
    observe(target) { this.target = target; }
    disconnect() { this.target = null; }
    record(isIntersecting, intersectionRatio, width, height) {
      assert.equal(this.target, cover, "simulate a geometry observation only while attached");
      let index = this.thresholds.findIndex((threshold) => threshold > intersectionRatio);
      if (index < 0) index = this.thresholds.length;
      if (index !== this.index || isIntersecting !== this.intersecting) {
        this.queue.push({ isIntersecting, intersectionRatio, intersectionRect: { width, height } });
      }
      this.index = index;
      this.intersecting = isIntersecting;
    }
    deliver() {
      if (this.queue.length) this.callback(this.queue.splice(0), this);
    }
    sample(...args) { this.record(...args); this.deliver(); }
  }
  class ResizeObserver {
    constructor(callback) {
      this.callback = callback;
      resizeObservers.push(this);
    }
    observe(target) { assert.equal(target, header); }
    disconnect() { this.disconnected = true; }
    deliver() { this.callback([], this); }
  }
  const saved = Object.fromEntries(["document","IntersectionObserver","ResizeObserver"].map(name => [name, globalThis[name]]));
  Object.assign(globalThis, {
    document: { querySelector: (selector) => selector === "header" ? header : null },
    IntersectionObserver, ResizeObserver,
  });
  t.after(() => {
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[name];
      else globalThis[name] = value;
    }
  });
  return { header, cover, observers, resizeObservers };
}

test("mobile cover touching the header edge does not run; one visible pixel resumes", t => {
  const {cover, observers, resizeObservers} = browser(t);
  const transitions = [];
  let pendingFrame = false;
  const stop = observeCover(cover, (visible) => {
    transitions.push(visible);
    pendingFrame = visible;
  });
  t.after(stop);
  resizeObservers[0].deliver();
  const current = observers[0];
  assert.equal(current.options.rootMargin, "-57px 0px 0px");
  current.sample(true, 0, 320, 0);
  assert.equal(pendingFrame, false, "edge contact has no visible pixels");
  current.sample(true, 1 / 640, 320, 1);
  assert.equal(pendingFrame, true, "positive threshold must update even with isIntersecting still true");
  current.sample(true, 0, 320, 0);
  assert.equal(pendingFrame, false);
  assert.deepEqual(transitions, [false, true, false]);
});

test("delayed entry cannot restart a renderer after the motion control tears it down", t => {
  const {cover, observers, resizeObservers} = browser(t);
  let requests = 0;
  const stop = observeCover(cover, (visible) => { if (visible) requests++; });
  const resize = resizeObservers[0];
  resize.deliver();
  observers[0].record(true, 0.5, 320, 320); // queued before effect cleanup
  stop();
  observers[0].deliver();
  assert.equal(requests, 0, "a queued notification must not revive the disposed scene");
  resize.deliver();
  assert.equal(observers.length, 1, "a recycled resize callback must not recreate monitoring");
});

test("a late entry based on an old mobile header height cannot overwrite current state", t => {
  const {header, cover, observers, resizeObservers} = browser(t);
  const seen = [];
  const stop = observeCover(cover, visible => seen.push(visible));
  t.after(stop);
  const resize = resizeObservers[0];
  resize.deliver();
  const stale = observers[0];
  stale.record(true, 0.1, 320, 64);
  header.offsetHeight = 72;
  resize.deliver();
  const current = observers[1];
  assert.equal(current.options.rootMargin, "-73px 0px 0px");
  current.sample(false, 0, 0, 0);
  stale.deliver();
  assert.deepEqual(seen, [false]);
});

test("a valid visible cover is still monitored and ordinary scrolling offscreen pauses", t => {
  const {cover, observers, resizeObservers} = browser(t);
  const changes = [];
  const stop = observeCover(cover, visible => changes.push(visible));
  t.after(stop);
  resizeObservers[0].deliver();
  observers[0].sample(true, 0.8, 360, 620);
  observers[0].sample(false, 0, 0, 0);
  assert.deepEqual(changes, [true, false]);
});

test("when several observations queue together only the latest geometry is applied", t => {
  const {cover, observers, resizeObservers} = browser(t);
  const changes = [];
  const stop = observeCover(cover, visible => changes.push(visible));
  t.after(stop);
  resizeObservers[0].deliver();
  const observer = observers[0];
  observer.record(true, 0.2, 360, 128);
  observer.record(false, 0, 0, 0);
  observer.deliver();
  assert.deepEqual(changes, [false]);
});
