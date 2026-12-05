// The published web app's code and styles made smaller, each with a source map (webapp/minify.mjs, the performance
// pass 2026-12-05; the owner: "Yes, minify", the web build only, never the source).
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { AS_WRITTEN, minifyBuild } from "../../webapp/minify.mjs";
import { codeList } from "../../webapp/artlist.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const read = (f) => readFileSync(join(ROOT, f), "utf8");
let esbuild = null;
try { esbuild = createRequire(join(ROOT, "mobile", "package.json"))("esbuild"); } catch { /* not installed here (the release's test job) */ }

test("every script the app reads as text is kept as written", () => {
  // (a shrunk copy would lose what they look for: "export {…}" on its own line, APP_VERSION = "…")
  const found = new Set();
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      if (!name.endsWith(".js")) continue;
      for (const m of readFileSync(p, "utf8").matchAll(/fetch\(new URL\(["']([^"']+\.m?js)["']/g)) found.add(m[1]);
    }
  };
  walk(join(ROOT, "web", "js"));
  walk(join(ROOT, "mobile", "src", "js"));
  assert.ok(found.size >= 4);
  for (const f of found) {
    if (/\.min\.m?js$/.test(f)) continue; // (left alone anyway: made small by their makers)
    const rel = `js/${f.replace(/^\.\//, "").replace(/^js\//, "")}`;
    assert.ok(AS_WRITTEN.includes(rel), `${rel} is read as text: add it to AS_WRITTEN in webapp/minify.mjs`);
  }
});

test("the web build shrinks after the preload plan and before the service worker's fingerprints; esbuild is a development tool", () => {
  const build = read("webapp/build-web.mjs");
  const at = (s) => { const i = build.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at("const plan = preloadPlan(out);") < at("minifyBuild(out, root)"), "the plan reads the files as written");
  assert.ok(at("minifyBuild(out, root)") < at(`.replace('"__CODE__"'`), "the fingerprints are of the files as served");
  assert.ok(!/minify/i.test(read("mobile/scripts/build-www.mjs")), "the phones' apps stay as written");
  const pkg = JSON.parse(read("mobile/package.json"));
  assert.match(pkg.devDependencies.esbuild, /^\d+\.\d+\.\d+$/, "a fixed version");
  assert.ok(!pkg.dependencies.esbuild);
});

test("the service worker doesn't list the source maps", () => {
  const root = mkdtempSync(join(tmpdir(), "tk-codelist-"));
  try {
    mkdirSync(join(root, "js"), { recursive: true });
    writeFileSync(join(root, "js", "a.js"), "x");
    writeFileSync(join(root, "js", "a.js.map"), "{}");
    assert.deepEqual(Object.keys(codeList(root)), ["js/a.js"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("code and styles shrunk with a map each; files read as text and ones already small left alone", { skip: !esbuild && "esbuild isn't installed (npm install in mobile/)" }, async () => {
  const out = mkdtempSync(join(tmpdir(), "tk-minify-"));
  const put = (rel, text) => { mkdirSync(dirname(join(out, rel)), { recursive: true }); writeFileSync(join(out, rel), text); };
  try {
    put("js/lib.js", "/*! keep this licence */\n// a comment\nexport function addTogether(first, second) {\n  const total = first + second;\n  return total;\n}\n");
    put("js/app.js", `import { addTogether } from "./lib.js";\nexport const answer = addTogether(40, 2);\n`);
    put("css/app.css", ".card {\n  color: #ffffff;\n  corner-shape: squircle;\n}\n@supports (corner-shape: squircle) {\n  * { corner-shape: squircle; }\n}\n");
    const version = `export const APP_VERSION = "1.2.3";\n`;
    put("js/version.js", version);
    const injected = "function grab() {\n  return 1;\n}\nexport { grab };\n";
    put("js/extract.js", injected);
    put("js/vendor/x/thing.min.js", "var  a = 1 ;\n");
    put("i18n/es.json", `{ "a": "b" }\n`);
    const stats = minifyBuild(out, ROOT);
    assert.equal(stats.files, 3);
    assert.ok(stats.after < stats.before);
    const lib = readFileSync(join(out, "js", "lib.js"), "utf8");
    assert.ok(!lib.includes("a comment") && !lib.includes("const total"), "shrunk");
    assert.match(lib, /keep this licence/, "licence comments stay");
    assert.match(lib, /\/\/# sourceMappingURL=lib\.js\.map\n$/);
    const map = JSON.parse(readFileSync(join(out, "js", "lib.js.map"), "utf8"));
    assert.deepEqual(map.sources, ["tamkeen:///js/lib.js"]);
    assert.match(map.sourcesContent[0], /const total = first \+ second;/, "the map carries the code as written");
    const app = readFileSync(join(out, "js", "app.js"), "utf8");
    assert.match(app, /from"\.\/lib\.js"/, "the same imports, the same files");
    assert.equal((await import(pathToFileURL(join(out, "js", "app.js")).href)).answer, 42, "and it still runs");
    const css = readFileSync(join(out, "css", "app.css"), "utf8");
    assert.match(css, /corner-shape:squircle/);
    assert.match(css, /@supports \(corner-shape: ?squircle\)/);
    assert.match(css, /\/\*# sourceMappingURL=app\.css\.map \*\/\n$/);
    assert.equal(readFileSync(join(out, "js", "version.js"), "utf8"), version, "the update check's file as written");
    assert.equal(readFileSync(join(out, "js", "extract.js"), "utf8"), injected);
    assert.equal(readFileSync(join(out, "js", "vendor", "x", "thing.min.js"), "utf8"), "var  a = 1 ;\n");
    assert.equal(readFileSync(join(out, "i18n", "es.json"), "utf8"), `{ "a": "b" }\n`, "the words: nothing to gain");
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
