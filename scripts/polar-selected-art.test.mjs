import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// Runs with the lockfile's React and Vite's pinned compiler. No browser,
// network session, CSS resource evaluation, photo fetch or WebGL is involved.
const require = createRequire(import.meta.url);
const { build } = require("esbuild");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const projectRoot = resolve(process.env.OVER_SOURCE_DIR ?? join(dirname(fileURLToPath(import.meta.url)), ".."));
const postRoute = "#/systems/shkolodrive/posts";
const detailRoute = "#/systems/shkolodrive";
const asset = year => "/images/shkolodrive/polar-" + year + ".webp";

function assetCandidates(html) {
  return [...new Set([...html.matchAll(/\bsrc="(\/images\/shkolodrive\/polar-\d{4}\.webp)"/g)]
                         .map(match => match[1]))].sort();
}

async function exportsFor(contents, instrumentExercise = false) {
  const plugins = instrumentExercise ? [{
    name: "only-exercise-controlled-state",
    setup(plugin) {
      plugin.onResolve({filter: /^react$/}, args => {
        if (args.importer.endsWith("/pages/shkolodrive/Exercises.tsx")) {
          return {path: "state", namespace: "selected-exercise-hooks"};
        }
      });
      plugin.onLoad({filter: /^state$/, namespace:"selected-exercise-hooks"}, () => ({
        loader: "js", contents: "export const useState = value => globalThis.__polarTestState.useState(value);",
      }));
    },
  }] : [];
  const result = await build({
    stdin: {contents, resolveDir: projectRoot, sourcefile: "polar-tests-entry.tsx", loader: "tsx"},
    alias: {"@": join(projectRoot,"src")},
    loader: {".css": "empty", ".vert": "text", ".frag": "text"},
    bundle: true, write: false, platform:"node", format:"cjs", target:"node22",
    external: ["react", "react-dom", "three"],
    jsx: "automatic", keepNames: true, plugins, logLevel:"silent",
  });
  const module = {exports:{}};
  new Function("module","exports","require",result.outputFiles[0].text)(module,module.exports,require);
  return module.exports;
}

const { App, MotionProvider } = await exportsFor(`
  export { default as App } from "@/App";
  export { MotionProvider } from "@/components/Motion";
`);
const { SnapshotArchive } = await exportsFor(`
  export { SnapshotArchive } from "@/pages/shkolodrive/Exercises";
`, true);

function appMarkup(hash, reduced) {
  const saved = Object.getOwnPropertyDescriptors(globalThis);
  const state = {
    window: {isSecureContext: false},
    location: {hash},
    matchMedia: query => ({matches: query === "(prefers-reduced-motion: reduce)" && reduced}),
    localStorage: {getItem: () => null},
  };
  try {
    for (const [name,value] of Object.entries(state)) {
      Object.defineProperty(globalThis,name,{value,configurable:true,writable:true});
    }
    return renderToStaticMarkup(React.createElement(MotionProvider,{},React.createElement(App)));
  } finally {
    for (const name of Object.keys(state)) {
      if (saved[name]) Object.defineProperty(globalThis,name,saved[name]);
      else delete globalThis[name];
    }
  }
}

function descend(element, accept) {
  if (Array.isArray(element)) return element.flatMap(child => descend(child,accept));
  if (!React.isValidElement(element)) return [];
  return [...(accept(element) ? [element] : []), ...descend(element.props.children, accept)];
}

function archiveSession(ru = true) {
  const values = [];
  let cursor = 0;
  const registry = {useState(initial) {
    const position = cursor++;
    if (!(position in values)) values[position] = typeof initial === "function" ? initial() : initial;
    return [values[position], next => {
      values[position] = typeof next === "function" ? next(values[position]) : next;
    }];
  }};
  const render = () => {
    const saved = globalThis.__polarTestState;
    cursor = 0;
    globalThis.__polarTestState = registry;
    try { return SnapshotArchive({ru}); }
    finally {
      if (saved === undefined) delete globalThis.__polarTestState;
      else globalThis.__polarTestState = saved;
    }
  };
  return {render};
}

function verifyYear(tree, localizedYear, year, description) {
  const html = renderToStaticMarkup(tree);
  assert.deepEqual(assetCandidates(html),[asset(year)]);
  assert.match(html, new RegExp('aria-label="' + localizedYear + '" aria-valuetext="' + year + '"'));
  assert.match(html, new RegExp('aria-pressed="true">' + year + '</button>'));
  assert.ok(html.includes(`aria-label="${description}"`));
  assert.ok(html.includes(`alt="${description}"`));
}

test("actual route rendering emits only the selected 2025 art URL initially", () => {
  const html = appMarkup(postRoute,false);
  assert.deepEqual(assetCandidates(html),[asset(2025)]);
  assert.match(html, /aria-valuetext="2025"/);
  assert.match(html, /aria-label="Обсерватория POLAR"/);
  assert.match(html, /alt="Новый телескоп на закате"/);
});

test("real exercise timeline and slider switch year, retain labels, and reset to default", () => {
  const exercise = archiveSession(false);
  const old = exercise.render();
  const yearButton = descend(old, element => element.type === "button" && element.props.children === 2024)[0];
  assert.ok(yearButton);
  yearButton.props.onClick();
  const middle = exercise.render();
  verifyYear(middle,"Snapshot year",2024,"The first telescope in moonlight");
  assert.match(renderToStaticMarkup(middle),/Report · PDF/);
  const slider = descend(middle, element => element.type === "input" && element.props.type === "range")[0];
  slider.props.onChange({currentTarget:{valueAsNumber:0}});
  const first = exercise.render();
  verifyYear(first,"Snapshot year",2023,"A crane lifting the dome frame");
  assert.doesNotMatch(renderToStaticMarkup(first),/Report · PDF/);
  const reset = descend(first, element => typeof element.props.onReset === "function")[0];
  reset.props.onReset();
  verifyYear(exercise.render(),"Snapshot year",2025,"The new telescope at sunset");
});

test("Reduce Motion still emits one selected art URL and keeps the accessible dialog", async () => {
  const html = appMarkup(postRoute,true);
  assert.deepEqual(assetCandidates(html),[asset(2025)]);
  assert.match(html, /aria-haspopup="dialog"/);
  assert.match(html, /aria-label="Обсерватория POLAR"/);
  assert.doesNotMatch(html, /<canvas\b/);
  const css = await readFile(join(projectRoot,"src/pages/shkolodrive/exercises.css"),"utf8");
  assert.match(css, /\[data-motion=full\]\s+\.observatory \.present\s*\{\s*animation:/);
});

test("route away/return snapshots keep no POLAR mount on detail and default year on remount", () => {
  // Static route snapshots: not a native browser or scroll-restoration test.
  const steps = [postRoute, detailRoute, postRoute, detailRoute, postRoute];
  assert.deepEqual(steps.map(hash => assetCandidates(appMarkup(hash,false))),
                   [[asset(2025)], [], [asset(2025)], [], [asset(2025)]]);
});
