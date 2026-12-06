// v0.88.2 (the main chat, 2026-12-05): the owner's phone, v0.88.1, the Content tab showed "Something went wrong /
// error loading dynamically imported module: …/js/components/pageview.js", and tapping it again showed the same: a
// browser keeps a module file that failed as failed until the page loads again. Now: asked for once more, then the web
// app loads itself again once (its kept code let go), then a card in plain words with a Reload button.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RELOAD_GAP_MS, RELOAD_KEY, importAgain, isLoadFailure, reloadOnce, showLoadFailure } from "../../web/js/pageretry.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
function memory() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m };
}

test("each browser's words for a module file that didn't load, and nothing else", () => {
  for (const m of ["error loading dynamically imported module: https://christiangilkey.github.io/tamkeen/app/js/components/pageview.js",
    "Failed to fetch dynamically imported module: https://learntamkeen.com/app/js/pages/library.js",
    "Importing a module script failed."]) assert.ok(isLoadFailure(new TypeError(m)), m);
  assert.equal(isLoadFailure(new TypeError("Cannot read properties of undefined (reading 'x')")), false, "a mistake in the page's code shows as before");
  assert.equal(isLoadFailure(null), false);
});

test("a page whose files didn't arrive is asked for once more; other errors aren't", async () => {
  let n = 0;
  const mod = await importAgain(() => (++n === 1 ? Promise.reject(new TypeError("error loading dynamically imported module: x")) : Promise.resolve({ ok: 1 })), 1);
  assert.deepEqual(mod, { ok: 1 });
  assert.equal(n, 2);
  n = 0;
  await assert.rejects(importAgain(() => { n++; return Promise.reject(new TypeError("error loading dynamically imported module: x")); }, 1), /dynamically/);
  assert.equal(n, 2, "only once more");
  n = 0;
  await assert.rejects(importAgain(() => { n++; return Promise.reject(new SyntaxError("bad")); }, 1), /bad/);
  assert.equal(n, 1);
});

test("the app loads itself again once, its kept code let go first; never twice within half a minute", async () => {
  const store = memory();
  const done = [];
  const go = (now) => reloadOnce({ store, now, reload: () => done.push("reload"), forget: async () => { done.push("forget"); } });
  const T = Date.parse("2026-12-05T12:00:00Z");
  assert.equal(await go(T), true);
  assert.deepEqual(done, ["forget", "reload"]);
  assert.equal(store.getItem(RELOAD_KEY), String(T));
  assert.equal(await go(T + RELOAD_GAP_MS - 1), false, "came back still failing: the card, not another reload");
  assert.equal(done.length, 2);
  assert.equal(await go(T + RELOAD_GAP_MS), true, "a later failure may reload again");
  assert.equal(await reloadOnce({ store: { getItem() { throw new Error("off"); } }, reload: () => assert.fail("no guard, no reload") }), false);
});

test("the card: plain words, a Reload button that lets the kept code go, never the browser's error", async () => {
  const button = { disabled: false, onclick: null };
  const view = { innerHTML: "", querySelector: (s) => (s === "button" ? button : null) };
  const done = [];
  showLoadFailure(view, { forget: async () => { done.push("forget"); }, reload: () => done.push("reload") });
  assert.match(view.innerHTML, /<h2>Something went wrong<\/h2>/);
  assert.match(view.innerHTML, /This page didn't load\. Check your connection, then reload\./);
  assert.match(view.innerHTML, /<button type="button" class="btn primary">Reload<\/button>/);
  assert.doesNotMatch(view.innerHTML, /module/);
  await button.onclick();
  assert.deepEqual(done, ["forget", "reload"]);
  assert.equal(button.disabled, true);
  // (the browser's own reason, when given, in small print under the button: the main chat, 2026-12-06, v0.88.3)
  const small = { textContent: "" };
  showLoadFailure({ innerHTML: "", querySelector: (s) => (s === "button" ? { onclick: null } : s === "p.small" ? small : null) }, { detail: "error loading dynamically imported module: x.js" });
  assert.equal(small.textContent, "error loading dynamically imported module: x.js");
  for (const l of ["ar", "es", "zh", "fa", "ja"]) assert.ok(JSON.parse(read(`web/i18n/${l}.json`))["This page didn't load. Check your connection, then reload."], l);
});

test("both shells use it; the web app reloads, the computer only shows the card", () => {
  const phone = read("mobile/src/js/app.js");
  assert.match(phone, /const mod = await importAgain\(PAGES\[page\]\);/);
  assert.match(phone, /if \(isLoadFailure\(e\)\) \{\n.*\n\s+if \(isWeb && await reloadOnce\(\)\) return;\n\s+showLoadFailure\(view, \{ detail: String\(\(e && e\.message\) \|\| e\) \}\);/);
  assert.match(phone, /await onScreen\(\);\n\s+preloadPage\(page\);/, "other pages fetched quietly only while the app is on screen");
  const desk = read("web/js/app.js");
  assert.match(desk, /const mod = await importAgain\(PAGES\[key\]\);/);
  assert.match(desk, /if \(isLoadFailure\(e\)\) \{ showLoadFailure\(view, \{ forget: async \(\) => \{\}, detail: String\(\(e && e\.message\) \|\| e\) \}\); return; \}/);
});

test("a newer build's file that doesn't fit the older ones running counts too (a reload puts it right)", () => {
  for (const m of ["The requested module './pagelayout.js' does not provide an export named 'fitLine'",
    "import not found: fitLine", "Importing binding name 'fitLine' is not found."]) assert.ok(isLoadFailure(new SyntaxError(m)), m);
  assert.equal(isLoadFailure(new SyntaxError("Unexpected token '}'")), false);
});

// The owner's phones, 2026-12-05 (Android and iPhone, the farm and the pond: answers moved nothing, the review clock
// stood at 0:00, a spot check never closed): pages opened before v0.88.1 came out still ran v0.88.0, whose clocks wait
// for a "shown" their phones never sent; v0.88.0 looked for a new version only while the page said "visible", so it
// never did. tests: farmtest.py (notes) reproduced the stopped clock with v0.88.0 and not with v0.88.1.
test("the web app looks for a new version while it is in front by any sign, and at once when a new build takes charge", () => {
  const src = read("web/js/webupdate.js");
  assert.match(src, /import \{ appAway \} from "\.\/game\/away\.js";/);
  assert.match(src, /setInterval\(\(\) => \{ if \(document\.visibilityState === "visible" \|\| !appAway\(\)\) updater\.check\(\); \}, CHECK_GAP_MS\);/);
  assert.match(src, /if \(sw && sw\.controller\) sw\.addEventListener\("controllerchange", \(\) => updater\.check\(\{ front: true, force: true \}\)\);/);
});
