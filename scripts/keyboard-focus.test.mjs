import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const require = createRequire(import.meta.url);
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { build } = require("esbuild");
const project = resolve(fileURLToPath(new URL("..", import.meta.url)));

function globals(mapping, callback) {
  const before = Object.fromEntries(Object.keys(mapping).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(mapping))
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
  try { return callback(); } finally {
    for (const [key, value] of Object.entries(before))
      if (value) Object.defineProperty(globalThis, key, value);
      else delete globalThis[key];
  }
}

async function sourceExports(contents, mockHooks = false) {
  const plugins = mockHooks ? [{
    name: "test-controlled-react-hooks",
    setup(plugin) {
      plugin.onResolve({ filter: /^react$/ }, args => {
        if (/\/(Header|Observatory)\.tsx$/.test(args.importer))
          return { path: "hooks", namespace: "actual-element-test" };
      });
      plugin.onLoad({ filter: /^hooks$/, namespace: "actual-element-test" }, () => ({
        loader: "js",
        contents: `export const useRef = (...args) => globalThis.__keyboardHooks.useRef(...args);
                   export const useState = (...args) => globalThis.__keyboardHooks.useState(...args);
                   export const useEffect = (...args) => globalThis.__keyboardHooks.useEffect(...args);`,
      }));
    },
  }] : [];
  const result = await build({
    stdin: { contents, resolveDir: project, sourcefile: "keyboard-entry.tsx", loader: "tsx" },
    alias: { "@": join(project, "src") }, loader: { ".css": "empty", ".vert": "text", ".frag": "text" },
    bundle: true, write: false, platform: "node", format: "cjs", target: "node22",
    external: ["react", "react-dom", "three"], jsx: "automatic", plugins, logLevel: "silent",
  });
  const module = { exports: {} };
  new Function("module", "exports", "require", result.outputFiles[0].text)(module, module.exports, require);
  return module.exports;
}

const { Observatory, Header, Link } = await sourceExports(`
  export { Observatory } from "@/pages/shkolodrive/Observatory";
  export { Header } from "@/components/Header";
  export { Link } from "@/lib/router";
`, true);
const { App, MotionProvider } = await sourceExports(`
  export { default as App } from "@/App";
  export { MotionProvider } from "@/components/Motion";
`);

function children(element, predicate) {
  if (Array.isArray(element)) return element.flatMap(child => children(child, predicate));
  if (!React.isValidElement(element)) return [];
  return [...(predicate(element) ? [element] : []), ...children(element.props.children, predicate)];
}

function hookHost(renderComponent) {
  const refs = [];
  const state = [];
  const effects = [];
  let cursor = 0;
  const hooks = {
    useRef(initial) { const i = cursor++; return refs[i] ??= { current: initial }; },
    useState(initial) {
      const i = cursor++;
      if (!(i in state)) state[i] = typeof initial === "function" ? initial() : initial;
      return [state[i], value => { state[i] = typeof value === "function" ? value(state[i]) : value; }];
    },
    useEffect(fn, deps) {
      const i = cursor++;
      const old = effects[i];
      if (!old || old.deps.length !== deps.length || deps.some((item, n) => !Object.is(item, old.deps[n])))
        effects[i] = { fn, deps, cleanup: old?.cleanup };
    },
  };
  return {
    render() {
      cursor = 0;
      const tree = globals({ __keyboardHooks: hooks }, renderComponent);
      for (const effect of effects) {
        if (effect?.fn) { effect.cleanup?.(); effect.cleanup = effect.fn(); effect.fn = null; }
      }
      return tree;
    },
    dispose() { for (const effect of effects) effect?.cleanup?.(); },
  };
}

// The native mock restores whatever held focus when showModal() ran. This
// matters when clicking/tapping an opener does not focus it first.
function dialogSession() {
  let scrollY = 625, focused = "prior-link", nativeReturn, savedClose;
  let year = 2025;
  const focusCalls = [];
  const built = hookHost(() => Observatory({
    years: [2023, 2024, 2025], year, ru: true, select: index => { year = 2023 + index; },
  }));
  let tree = built.render();
  let opener, dialog;
  const trigger = {
    isConnected: true,
    focus(options) {
      focusCalls.push(options);
      if (!options?.preventScroll) scrollY = 0;
      focused = "opener";
    },
  };
  const native = {
    open: false,
    showModal() { nativeReturn = focused; this.open = true; focused = "close-button"; },
    close() {
      if (!this.open) return;
      this.open = false;
      focused = nativeReturn;
      const listener = dialog.props.onClose;
      if (savedClose) savedClose.push(listener);
      else listener?.({ target: this, currentTarget: this });
    },
  };
  function bind() {
    tree = built.render();
    opener = children(tree, el => el.props.className === "polar-expand")[0];
    dialog = children(tree, el => el.type === "dialog")[0];
    if (opener.props.ref) opener.props.ref.current = trigger;
    dialog.props.ref.current = native;
  }
  bind();
  return {
    get focused() { return focused; },
    get scrollY() { return scrollY; },
    get year() { return year; },
    get nativeOpen() { return native.open; },
    get imageSources() {
      return children(tree, el => el.type === "img").map(el => el.props.src);
    },
    get focusCalls() { return focusCalls; },
    open(preFocused = false) { if (preFocused) focused = "opener"; opener.props.onClick({ currentTarget: trigger }); },
    dismiss(method) {
      if (method === "button") {
        const close = children(dialog, el => el.type === "button" && el.props["aria-label"] === "Закрыть")[0];
        close.props.onClick();
      } else if (method === "escape") {
        let cancel = false;
        dialog.props.onCancel?.({ preventDefault() { cancel = true; } });
        if (!cancel) native.close();
      } else {
        dialog.props.onClick({ target: native, currentTarget: native });
      }
    },
    clickInside() { dialog.props.onClick({ target: {}, currentTarget: native }); },
    choose(year) {
      const date = children(dialog, el => el.type === "button" && el.props.children === year)[0];
      date.props.onClick();
      focused = "date-" + year;
      bind();
    },
    disconnect() { trigger.isConnected = false; },
    deferClose() { savedClose = []; },
    flushClose() {
      const pending = savedClose;
      savedClose = null;
      for (const cb of pending) cb?.({ target: native, currentTarget: native });
    },
  };
}

for (const method of ["button", "escape", "backdrop"]) {
  test("gallery " + method + " restores its own opener when opening did not focus it", () => {
    const dialog = dialogSession();
    dialog.open();
    assert.equal(dialog.focused, "close-button");
    dialog.clickInside();
    assert.equal(dialog.nativeOpen, true);
    dialog.choose(2023);
    assert.equal(dialog.year, 2023);
    assert.equal(dialog.nativeOpen, true);
    assert.equal(dialog.focused, "date-2023");
    dialog.dismiss(method);
    assert.equal(dialog.nativeOpen, false);
    assert.equal(dialog.focused, "opener");
    assert.equal(dialog.scrollY, 625);
    assert.deepEqual(dialog.focusCalls, [{ preventScroll: true }]);
  });
}

test("keyboard-open Escape keeps native focus restoration and does not scroll", () => {
  const dialog = dialogSession();
  dialog.open(true);
  dialog.dismiss("escape");
  assert.equal(dialog.focused, "opener");
  assert.equal(dialog.scrollY, 625);
});

test("queued close from a previous dialog opening cannot move focus out of its new opening", () => {
  const dialog = dialogSession();
  dialog.deferClose();
  dialog.open();
  dialog.dismiss("escape");
  dialog.open();
  dialog.flushClose();
  assert.equal(dialog.focused, "close-button");
  assert.equal(dialog.nativeOpen, true);
});

test("queued close never focuses an opener disconnected by route navigation", () => {
  const dialog = dialogSession();
  dialog.deferClose();
  dialog.open();
  dialog.dismiss("escape");
  const previousCalls = dialog.focusCalls.slice();
  dialog.disconnect();
  dialog.flushClose();
  assert.deepEqual(dialog.focusCalls, previousCalls);
});

test("mobile header disclosure handles Escape by closing and restoring the menu control", () => {
  const listeners = new Map();
  const window = {
    addEventListener(type, cb) { listeners.set(type, cb); },
    removeEventListener(type, cb) { if (listeners.get(type) === cb) listeners.delete(type); },
  };
  globals({ window }, () => {
    const hooks = hookHost(() => Header({ active: "/systems" }));
    const findMenu = node => children(node, el => el.props.className === "menu-button")[0];
    let focus = 0;
    findMenu(hooks.render()).props.onClick();
    const opened = findMenu(hooks.render());
    opened.props.ref.current = { focus() { focus++; } };
    assert.equal(opened.props["aria-expanded"], true);
    listeners.get("keydown")({ key: "Escape" });
    assert.equal(findMenu(hooks.render()).props["aria-expanded"], false);
    assert.equal(focus, 1);
    assert.equal(listeners.has("keydown"), false);
    hooks.dispose();
  });
});

test("same-section Projects activation focuses and scrolls the actual anchor in a controlled order", () => {
  const changes = [];
  const target = {
    focus(options) { changes.push(["focus", options]); },
    scrollIntoView(options) { changes.push(["scroll", options]); },
  };
  globals({ location: { hash: "#/systems" }, document: { getElementById: id => (id === "systems" ? target : null) } }, () => {
    const link = Link({ to: "/systems", children: "Projects" });
    link.props.onClick({ preventDefault() { changes.push(["default prevented"]); } });
  });
  assert.deepEqual(changes, [["default prevented"], ["focus", { preventScroll: true }], ["scroll", { block: "start" }]]);
});

test("reduced-motion real post route keeps skip/main and named modal controls in reading order", () => {
  const html = globals({
    window: { isSecureContext: false },
    location: { hash: "#/systems/shkolodrive/posts" },
    matchMedia: query => ({ matches: query === "(prefers-reduced-motion: reduce)" }),
    localStorage: { getItem: () => null },
  }, () => renderToStaticMarkup(React.createElement(MotionProvider, {}, React.createElement(App))));
  const markers = [
    'class="skip"', '<main id="main" tabindex="-1"', 'aria-label="Рассмотреть обсерваторию"',
    '<dialog class="polar-view" aria-label="Обсерватория POLAR"',
    'aria-label="Закрыть"', 'class="polar-panorama" tabindex="0"', 'class="polar-dates"',
  ];
  const indexes = markers.map(key => html.indexOf(key));
  assert.ok(indexes.every((index, i) => index >= 0 && (i === 0 || index > indexes[i - 1])), markers + " " + indexes);
  assert.doesNotMatch(html, /<canvas\b/);
  assert.match(fs.readFileSync(join(project, "src/pages/shkolodrive/exercises.css"), "utf8"),
               /html:has\(\.polar-view\[open\]\)\s*\{\s*overflow:\s*hidden/);
});

test("integrated POLAR: picking a year swaps only the selected asset and Escape restores the opener", () => {
  const viewer = dialogSession();
  const activeImage = year => "/images/shkolodrive/polar-" + year + ".webp";
  // The inline preview and the dialog use the same selected filename.
  assert.deepEqual(viewer.imageSources, [activeImage(2025), activeImage(2025)]);
  viewer.open();
  viewer.choose(2024);
  assert.equal(viewer.nativeOpen, true);
  assert.equal(viewer.focused, "date-2024");
  assert.deepEqual(viewer.imageSources, [activeImage(2024), activeImage(2024)]);
  viewer.dismiss("escape");
  assert.equal(viewer.focused, "opener");
  assert.equal(viewer.scrollY, 625);
  assert.deepEqual(viewer.focusCalls, [{ preventScroll: true }]);
});
