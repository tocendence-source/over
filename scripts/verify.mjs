import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const read = (path) => readFileSync(path, "utf8");
const requireFile = (path) => assert(existsSync(path), "Missing " + path);

const projects = read("src/data/systems.ts");
for (const id of ["overnetting", "shkolodrive", "over-adapter", "cislog"]) {
  assert(projects.includes('id: "' + id + '"'));
  assert(projects.includes('href: "/systems/' + id + '"'));
  requireFile("public/images/" + id + ".webp");
}

const contacts = read("src/data/contacts.ts");
for (const name of [
  "over_adpt",
  "overnetting_bot",
  "+OI5UGXchMRg1NDY6",
  "ShkoloDrive",
  "cislog",
  "New_Over",
  "cisinter_4",
]) {
  assert(contacts.includes('"https://t.me/' + name + '"'), "Missing Telegram destination " + name);
}

const method = read("src/data/methodology.ts");
for (const id of ["input", "extraction", "correlation", "validation", "evidence"])
  assert(method.includes('id: "' + id + '"'));
for (const tier of ["LOW", "MED", "HIGH", "CONFIRMED"]) assert(method.includes('label: "' + tier + '"'));

const html = read("index.html");
const policies = [...html.matchAll(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/g)];
assert.equal(policies.length, 1);
const policy = policies[0][1];
const directives = policy.split(";").map((s) => s.trim());
assert.equal(new Set(directives.map((d) => d.split(" ")[0])).size, directives.length);
for (const rule of [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "upgrade-insecure-requests",
]) {
  assert(directives.includes(rule), "Missing policy directive " + rule);
}
assert(!/unsafe-|frame-ancestors/.test(policy));
const data = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
assert(data);
const profile = JSON.parse(data[1]);
assert.equal(profile["@type"], "Person");
assert.equal(new URL(profile.url).hostname, read("public/CNAME").trim());
assert(!/<script(?![^>]*\bsrc="\/src\/main\.tsx")/.test(html.replace(data[0], "")));
assert(!/\s(?:style|on\w+)="/i.test(html));
const headers = read("public/_headers");
assert(headers.includes("Content-Security-Policy: " + policy + "; frame-ancestors 'none'"));
for (const rule of [
  "X-Content-Type-Options: nosniff",
  "X-Frame-Options: DENY",
  "Referrer-Policy: no-referrer",
  "Cross-Origin-Opener-Policy: same-origin",
  "Cross-Origin-Embedder-Policy: credentialless",
  "Cross-Origin-Resource-Policy: same-origin",
]) {
  assert(headers.includes(rule), "Missing header " + rule);
}
for (const path of [
  "images/og.jpg",
  "images/eclipse.webp",
  "scene/basalt.webp",
  "scene/impact.webp",
  ...[2023, 2024, 2025].map((year) => "images/shkolodrive/polar-" + year + ".webp"),
  "scene/hand-license.txt",
  "scene/three-license.txt",
  "images/new-over.jpg",
  "favicon.svg",
  ".well-known/security.txt",
])
  requireFile("public/" + path);
console.log("Verified projects, contacts, method, assets, profile and security policies.");

// Hand stream: count and fingertip index, two XYZ poses, four shading bytes per vertex, then shared triangles.
const hand = readFileSync("public/scene/sculpt.bin");
const vertexCount = hand.readUInt16LE(0);
const indicesOffset = 4 + vertexCount * 16;
assert(hand.readUInt16LE(2) < vertexCount && hand.length > indicesOffset);
assert.equal((hand.length - indicesOffset) % 6, 0);
for (let i = indicesOffset; i < hand.length; i += 2) assert(hand.readUInt16LE(i) < vertexCount);
console.log("Verified both hand poses and " + (hand.length - indicesOffset) / 6 + " triangles.");
