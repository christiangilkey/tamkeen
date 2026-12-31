// The web app's modules, read from the built files as plain text (no running of the code): what js/app.js loads at the
// start, and what each page adds when it is first opened (app.js PAGES). The build writes these into index.html, so
// the browser asks for a screen's files all at once (modulepreload) instead of one import level at a time: a page's
// files are found only as the files that import them arrive, and the game's first screen was 14 levels deep, each a
// round trip to the server (170 ms on a phone's 4G, 560 ms on a slow one).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, normalize, sep } from "node:path";

const slash = (p) => p.split(sep).join("/");

/** The files a module imports statically (import ... from, export ... from, import "..."), as paths under root. */
export function staticImports(root, rel) {
  let src;
  try { src = readFileSync(join(root, rel), "utf8"); } catch { return []; }
  src = src.replace(/^\s*(?:\/\/|\/?\*)[^\n]*/gm, ""); // (comment lines, which may say "import ... from")
  const out = [];
  const re = /(?:^|[\s;}])(?:import|export)\s*(?:[\w$*{}\s,]+?\s*from\s*)?["'](\.{1,2}\/[^"']+)["']/g;
  for (const m of src.matchAll(re)) {
    const file = slash(normalize(join(dirname(rel), m[1])));
    if (!file.startsWith("..") && existsSync(join(root, file)) && !out.includes(file)) out.push(file);
  }
  return out;
}

/** Everything `start` loads, nearest first (breadth first), leaving out what `known` already has. */
export function closure(root, start, known = new Set()) {
  const seen = new Set(known);
  const order = [];
  let level = [start].filter((f) => !seen.has(f));
  for (const f of level) seen.add(f);
  while (level.length) {
    order.push(...level);
    const next = [];
    for (const f of level) for (const d of staticImports(root, f)) if (!seen.has(d)) { seen.add(d); next.push(d); }
    level = next;
  }
  return order;
}

/** The pages app.js fetches when first opened: { key: "js/pages/home.js", ... } from its PAGES list. */
export function lazyPages(root, app = "js/app.js") {
  const src = readFileSync(join(root, app), "utf8");
  const pages = {};
  for (const m of src.matchAll(/^\s*(\w+): lazy\(\(\) => import\("(\.{1,2}\/[^"]+)"\)\)/gm)) {
    pages[m[1]] = slash(normalize(join(dirname(app), m[2])));
  }
  return pages;
}

/** Asked for with the start though app.js imports it later: the version the running code was built as. The update check
 * (web/js/webupdate.js) compares it with the server's. Fetched late, after a release, it could come from the new build
 * while the code came from the old one (the new service worker takes over a page already open), and the old code,
 * told it was the new version, would never reload into the new one (2026-12-05, notes game-freeze/updatetest.py). */
export const START_TOO = ["js/version.js"];

/** What to ask for at once: `start` (app.js's own files, without app.js) and each page's files beyond those. */
export function preloadPlan(root, app = "js/app.js") {
  const startAll = closure(root, app);
  const known = new Set(startAll);
  const pages = {};
  for (const [key, file] of Object.entries(lazyPages(root, app))) pages[key] = closure(root, file, known);
  const too = START_TOO.filter((f) => !known.has(f) && existsSync(join(root, f)));
  return { start: [...too, ...startAll.filter((f) => f !== app)], pages };
}

/** The files a module fetches later (import("./x.js")), as paths under root. */
export function lateImports(root, rel) {
  const src = readFileSync(join(root, rel), "utf8").replace(/^\s*(?:\/\/|\/?\*)[^\n]*/gm, "");
  const files = [...src.matchAll(/\bimport\(\s*["'](\.{1,2}\/[^"']+)["']\s*\)/g)].map((m) => slash(normalize(join(dirname(rel), m[1]))));
  return [...new Set(files)].filter((f) => !f.startsWith("..") && existsSync(join(root, f)));
}

/** The game's files no page asks for at once (Adventure's doors and wagon, quests, raids...), and what the game's files
 * fetch later from elsewhere, beyond `known`. The service worker keeps them ahead too (build-web.mjs "__WARM__"): fetched
 * only when first opened, they were missing without a connection after every update, and Adventure didn't open at all. */
export function lateGame(root, known = new Set(), dir = "js/game") {
  const seen = new Set(known), out = [];
  const game = readdirSync(join(root, dir), { recursive: true }).map((f) => `${dir}/${slash(String(f))}`).filter((f) => f.endsWith(".js")).sort();
  for (const f of [...game, ...game.flatMap((g) => lateImports(root, g))]) {
    for (const d of closure(root, f, seen)) { seen.add(d); out.push(d); }
  }
  return out;
}
