// The web app asks for a screen's files all at once (webapp/modgraph.mjs, the performance pass 2026-12-04).
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { closure, lateGame, lateImports, lazyPages, preloadPlan, staticImports } from "../../webapp/modgraph.mjs";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");

function site(files) {
  const root = mkdtempSync(join(tmpdir(), "tk-modgraph-"));
  for (const [rel, text] of Object.entries(files)) { mkdirSync(dirname(join(root, rel)), { recursive: true }); writeFileSync(join(root, rel), text); }
  return root;
}

test("the start and each page's files, nearest first, each once", () => {
  const root = site({
    "js/app.js": `// import nothing from "./not-this.js"\nimport "./side.js";\nimport { a } from "./core.js";\nexport { b } from "./core2.js";
const lazy = (f) => f;
const PAGES = {
  home: lazy(() => import("./pages/home.js")),
  vocab: lazy(() => import("./pages/vocab.js")),
};`,
    "js/side.js": "export const s = 1;",
    "js/core.js": `import {\n  x,\n  y,\n} from "./deep/x.js";\nexport const a = 1;`,
    "js/core2.js": "export const b = 2;",
    "js/deep/x.js": `import "../core.js"; export const x = 1, y = 2;`,
    "js/pages/home.js": `import { a } from "../core.js"; import { g } from "../game/g.js"; const later = () => import("../game/later.js");`,
    "js/game/g.js": `import "./h.js"; import "./missing.js"; export const g = 1;`,
    "js/game/h.js": "export {};",
    "js/game/later.js": "export {};",
    "js/pages/vocab.js": `import { g } from "../game/g.js";`,
  });
  try {
    assert.deepEqual(staticImports(root, "js/app.js"), ["js/side.js", "js/core.js", "js/core2.js"], "comments and the lazy pages left out");
    assert.deepEqual(staticImports(root, "js/core.js"), ["js/deep/x.js"], "an import over several lines");
    assert.deepEqual(staticImports(root, "js/game/g.js"), ["js/game/h.js"], "a file that isn't there is not asked for");
    assert.deepEqual(closure(root, "js/app.js"), ["js/app.js", "js/side.js", "js/core.js", "js/core2.js", "js/deep/x.js"]);
    assert.deepEqual(lazyPages(root), { home: "js/pages/home.js", vocab: "js/pages/vocab.js" });
    const plan = preloadPlan(root);
    assert.deepEqual(plan.start, ["js/side.js", "js/core.js", "js/core2.js", "js/deep/x.js"], "app.js itself is the page's own script");
    assert.deepEqual(plan.pages.home, ["js/pages/home.js", "js/game/g.js", "js/game/h.js"], "only what the start hasn't loaded; import() left to its time");
    assert.deepEqual(plan.pages.vocab, ["js/pages/vocab.js", "js/game/g.js", "js/game/h.js"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the version the code was built as comes with the start, so it is the same build's as the code", () => {
  // (after a release the new service worker takes over a page already open: a version.js fetched later came from the
  // new build while the code was the old one's, so the old code thought itself new and never reloaded; notes
  // game-freeze/updatetest.py, 2026-12-05)
  const root = site({ "js/app.js": `import "./a.js";\nconst v = () => import("./version.js");\n`, "js/a.js": "", "js/version.js": `export const APP_VERSION = "1.0.0";\n` });
  try {
    assert.deepEqual(preloadPlan(root).start, ["js/version.js", "js/a.js"], "first, so it is asked for before any takeover");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  assert.match(read("mobile/src/js/app.js"), /import\("\.\/version\.js"\)\]\)\.then\(\(\[m, v\]\) => m\.startWebUpdates\(v\.APP_VERSION\)\)/,
    "the update check still reads it by import(), which takes the preloaded copy");
});

test("the web build writes the plan into the page, and the app asks for a page's files before importing it", () => {
  const build = read("webapp/build-web.mjs");
  assert.match(build, /const plan = preloadPlan\(out\);/);
  assert.match(build, /<script>window\.__tkPages = \$\{JSON\.stringify\(plan\.pages\)\};<\/script>/);
  assert.match(build, /<link rel="modulepreload" href="\$\{f\}">/);
  assert.ok(build.indexOf("preloadPlan(out)") < build.indexOf('"__CODE__"'), "planned on the files the service worker lists");
  // (the service worker keeps these once the game shows: Chrome may serve preloaded files from its memory without
  // asking the worker, and a file never kept made the next visit check it with the server, webapp/sw.js keepAllCode)
  assert.ok(build.includes(`const warm = new Set(["js/app.js", ...plan.start, ...Object.values(plan.pages).flat()]);`));
  assert.ok(build.includes(`.replace('"__WARM__"', () => JSON.stringify([...warm, ...lateGame(out, warm)]))`), "and the game's files opened later");
  assert.equal(read("webapp/sw.js").split('"__WARM__"').length, 2);
  const app = read("mobile/src/js/app.js");
  assert.match(app, /preloadPage\(page\);\n\s+const mod = await importAgain\(PAGES\[page\]\);/);
  assert.match(app, /for \(const \[page, load\] of Object\.entries\(PAGES\)\) \{\n(\s+\/\/.*\n)*\s+await onScreen\(\);\n\s+preloadPage\(page\);/);
  assert.match(app, /window\.__tkPages && window\.__tkPages\[page\]/, "the phones' apps have no list: nothing changes there");
});

test("every game file opened later is kept ahead, so the game opens offline straight after an update", () => {
  const root = site({
    "js/game/g.js": `// import("./not-this.js")\nconst a = () => import("./late.js"), b = () => import("../review/here.js"), c = () => import("./gone.js");`,
    "js/game/late.js": `import "./helper.js";`, "js/game/helper.js": "", "js/game/not-this.js": "",
    "js/review/here.js": `import "./deep.js"; import "../known.js";`, "js/review/deep.js": "", "js/known.js": "",
  });
  try {
    assert.deepEqual(lateImports(root, "js/game/g.js"), ["js/game/late.js", "js/review/here.js"], "a comment and a file that isn't there left out");
    assert.deepEqual(lateGame(root, new Set(["js/game/g.js", "js/known.js"])).sort(),
      ["js/game/helper.js", "js/game/late.js", "js/game/not-this.js", "js/review/deep.js", "js/review/here.js"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the real game: no import() in js/game is missing from what the service worker keeps", () => {
  const web = fileURLToPath(new URL("../../web", import.meta.url));
  const plan = preloadPlan(web);
  const warm = new Set(["js/app.js", ...plan.start, ...Object.values(plan.pages).flat()]);
  for (const f of lateGame(web, warm)) warm.add(f);
  const files = readdirSync(join(web, "js", "game"), { recursive: true }).map((f) => String(f).replaceAll("\\", "/")).filter((f) => f.endsWith(".js"));
  let seen = 0;
  for (const f of files) {
    const src = read(`web/js/game/${f}`).replace(/^\s*(?:\/\/|\/?\*)[^\n]*/gm, "");
    for (const m of src.matchAll(/\bimport\(([^)]*)\)/g)) {
      const name = /^\s*["'](\.{1,2}\/[^"']+)["']\s*$/.exec(m[1]);
      assert.ok(name, `js/game/${f}: import(${m[1]}) isn't a plain file name, so the build can't tell what to keep`);
      const to = posix.normalize(posix.join("js/game", posix.dirname(f), name[1]));
      if (to === "js/version.js") continue; // (made by the build, which asks for it at the start: START_TOO)
      assert.ok(warm.has(to), `${to} (js/game/${f}) isn't kept: it would be missing offline after an update`);
      seen++;
    }
  }
  assert.ok(seen > 20, `${seen} looked at`);
  for (const f of ["advdoors-ui", "roadfork-ui", "changewords", "quests-ui", "raidlive", "partylive", "tavern"]) assert.ok(warm.has(`js/game/${f}.js`), f);
});
