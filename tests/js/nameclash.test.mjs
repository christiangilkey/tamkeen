// Two functions of the same name inside one function: the later one silently replaces the earlier everywhere in it.
// The pond's "Where to cast" and bait choices did nothing for that reason (the owner, 2026-11-30: "This doesnt seem to
// do anything"): fishing-ui.js had choose(field, id) for them and choose(i) for the quiz's answers, so a pick ran the
// quiz's choose, which found no question and returned.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../web/js", import.meta.url));
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith(".js") ? [join(d, e.name)] : []));

/** For each top-level function of `src`, the names of the functions declared directly inside it (two spaces in). */
export function clashes(src) {
  const out = [];
  let outer = "(top)", names = new Map();
  const done = () => { for (const [n, k] of names) if (k > 1) out.push(`${outer}: ${n} ×${k}`); };
  for (const line of src.split("\n")) {
    const top = /^(?:export )?(?:default )?(?:async )?function\*? ?([\w$]*)\s*\(/.exec(line);
    if (top) { done(); outer = top[1] || "(anonymous)"; names = new Map(); continue; }
    const inner = /^ {2}(?:async )?function\*? ?([\w$]+)\s*\(/.exec(line);
    if (inner) names.set(inner[1], (names.get(inner[1]) || 0) + 1);
  }
  done();
  return out;
}

test("the check finds a clash like the pond's, and not two functions' own helpers", () => {
  assert.deepEqual(clashes("export function openPond() {\n  function choose(field, id) {}\n  function choose(i) {}\n}\n"), ["openPond: choose ×2"]);
  assert.deepEqual(clashes("function a() {\n  function paint() {}\n}\nfunction b() {\n  function paint() {}\n}\n"), []);
});

test("no function declares two inner functions of the same name (the pond's spot and bait choices, v0.84.1)", () => {
  const found = walk(root).flatMap((f) => clashes(readFileSync(f, "utf8")).map((c) => `${f.slice(root.length + 1)} ${c}`));
  assert.deepEqual(found, []);
  const ui = readFileSync(join(root, "game", "fishing-ui.js"), "utf8");
  assert.equal((ui.match(/run: \(\) => setChoice\("(spot|bait)"/g) || []).length, 3, "where to cast, a bait, any bait");
});
