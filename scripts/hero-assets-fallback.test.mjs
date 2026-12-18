import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

const subject = new URL("../src/scene/eclipse.ts", import.meta.url).href;
const stubs = new Map([
  ["three", `
    export const MathUtils = {};
    export class TextureLoader {
      loadAsync(path) { return globalThis.__heroProbe.texture(path); }
    }
    export class WebGLRenderer {
      constructor(options) { globalThis.__heroProbe.renderer(options); }
    }
  `],
  ["./tilt", "export const siteTilt = { x: 0, y: 0, enabled: false };"],
  ["./visibility", "export const observeCover = () => () => {};"],
  ["./shards", "export const debris = () => {};"],
  ...["./stone.vert?raw", "./stone.frag?raw", "./halo.frag?raw", "./dust.vert?raw"]
    .map((path) => [path, 'export default "";']),
]);
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL === subject && stubs.has(specifier)) {
      return { url: "data:text/javascript," + encodeURIComponent(stubs.get(specifier)), shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
const { startScene } = await import(subject);
hooks.deregister();

const paths = ["/scene/sculpt.bin", "/scene/basalt.webp", "/scene/impact.webp"];

function mock(t, { supported, pending }) {
  const originalFetch = globalThis.fetch;
  const log = [];
  const context = supported ? {} : null;
  const rendererReached = new Error("test stops at renderer initialization");
  const canvas = { getContext(kind, options) {
    assert.equal(kind, "webgl2");
    assert.equal(options.powerPreference, "low-power");
    log.push("probe");
    return context;
  } };
  const button = {};
  globalThis.__heroProbe = {
    texture(path) {
      log.push(path);
      return Promise.resolve({});
    },
    renderer(options) {
      assert.equal(options.context, context);
      assert.equal(options.canvas, canvas);
      log.push("renderer");
      throw rendererReached; // texture/model downloads completed; skip unrelated scene construction.
    },
  };
  globalThis.fetch = async (url, { signal }) => {
    signal.throwIfAborted();
    log.push(url);
    if (pending) await pending;
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) };
  };
  t.after(() => { globalThis.fetch = originalFetch; delete globalThis.__heroProbe; });
  return {log, canvas, button, rendererReached};
}

test("unsupported WebGL keeps the poster path without requesting three heavy scene assets", async t => {
  const {log, canvas, button} = mock(t, {supported: false});
  await assert.rejects(startScene(canvas, button, new AbortController().signal), /WebGL unavailable/);
  assert.deepEqual(log, ["probe"]);
});

test("already reduced/stopped route does not probe WebGL or fetch model/texture assets", async t => {
  const {log, canvas, button} = mock(t, {supported: true});
  const stopped = new AbortController();
  const reason = new Error("component already stopped");
  stopped.abort(reason);
  await assert.rejects(startScene(canvas, button, stopped.signal), (error) => error === reason);
  assert.deepEqual(log, []);
});

test("supported WebGL still requests all existing scene assets and uses the probed context", async t => {
  const {log, canvas, button, rendererReached} = mock(t, {supported: true});
  await assert.rejects(startScene(canvas, button, new AbortController().signal), (error) => error === rendererReached);
  assert.deepEqual(log, ["probe", ...paths, "renderer"]);
});

test("stopping while bytes are pending still prevents creating a renderer", async t => {
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  const {log, canvas, button} = mock(t, {supported: true, pending});
  const control = new AbortController();
  const reason = new Error("motion was switched off during transfer");
  const task = startScene(canvas, button, control.signal);
  control.abort(reason);
  finish();
  await assert.rejects(task, (error) => error === reason);
  assert.ok(!log.includes("renderer"));
});
