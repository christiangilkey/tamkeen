// learntamkeen.com/dli, the DLI students' link (prototype "dli_link"; the owner, 2026-12-20): the app opens with "I'm a DLI
// student" ticked and goes on to choosing the DLI language. Hidden until released; never signs in, never unlocks, changes
// no other setting (webapp/site/dli/, siteDli in mobile/src/js/app.js, components/onboarding.js quick).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { dliState } from "../../web/js/dli.js";
import { stampKeys } from "../../web/js/aikeys.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const app = read("mobile/src/js/app.js");
const page = read("webapp/site/dli/dli.js");

/** Opens the site's page: where it sends the visit, and what it leaves in the site's storage. */
function visit(on) {
  const out = { to: "", left: {} };
  const src = page.replace(/^import .*$/m, "").replace("export const", "const");
  vm.runInNewContext(src, { feature: (id) => id === "dli_link" && on, Date, JSON,
    localStorage: { setItem: (k, v) => { out.left[k] = v; } }, location: { replace: (u) => { out.to = u; } } });
  return out;
}

/** The app opened at "#/dli" with these settings and this note. */
async function arrive({ on = true, note = null, settings = {} } = {}) {
  const at = app.indexOf("export const SITE_DLI_KEY");
  const end = app.indexOf("// ---------- the refresh button (components/refreshbutton.js)");
  const src = app.slice(at, end).replace(/export /g, "").replace('await import("./prototype.js")', "proto");
  const store = new Map(note === null ? [] : [["tk_site_dli", note]]);
  const out = { settings: { ...settings }, saved: [], url: null, store };
  const ctx = { proto: { feature: (id) => id === "dli_link" && on }, settings: out.settings, Date, JSON, Number,
    localStorage: { getItem: (k) => store.get(k) ?? null, removeItem: (k) => store.delete(k) },
    saveSettingsPatch: async (p) => { out.saved.push({ ...p }); Object.assign(out.settings, stampKeys(out.settings, p)); },
    location: { pathname: "/app/", search: "" }, history: { replaceState: (a, b, u) => { out.url = u; } } };
  await vm.runInNewContext(`${src}; siteDli()`, ctx);
  return out;
}
const fresh = (ago = 0) => JSON.stringify({ at: Date.now() - ago });

test("hidden from the public: the prototype is off, and the address goes to the front page as before", () => {
  assert.equal(PROTOTYPES.dli_link.released, false);
  const v = visit(false);
  assert.equal(v.to, "../");
  assert.deepEqual(v.left, {});
});

test("with the prototype on, the page leaves its note and opens the app, with nothing in the address", () => {
  const v = visit(true);
  assert.equal(v.to, "../app/#/dli");
  assert.deepEqual(Object.keys(v.left), [/SITE_DLI_KEY = "([^"]+)"/.exec(app)[1]]);
  assert.match(page, /from "\.\.\/app\/js\/prototype\.js"/, "the app's own switch, not a copy");
});

test("the app ticks the box, opens the DLI settings and uses the note once", async () => {
  const r = await arrive({ note: fresh() });
  assert.deepEqual(r.saved, [{ dli_student: "on" }], "that one setting only");
  assert.equal(r.url, "/app/#/settings?s=dli");
  assert.equal(r.store.size, 0);
  const st = dliState(r.settings);
  assert.deepEqual([st.student, st.unlocked, st.ready], [true, false, false], "ticked, still locked");
  assert.ok(r.settings.key_times.dli_student > 0, "stamped, so it reaches the learner's other devices");
});

test("someone already set up keeps everything as it was", async () => {
  const mine = { dli_student: "on", dli_language: "ko", dli_key: `${"A".repeat(43)}=`, study_language: "es", onboarded: true, game_state: { xp: 5 } };
  const r = await arrive({ note: fresh(), settings: mine });
  assert.deepEqual(r.saved, []);
  assert.deepEqual(r.settings, mine);
  const s = await arrive({ note: fresh(), settings: { study_language: "es", learning_languages: ["es"], game_state: { xp: 5 } } });
  assert.deepEqual(s.saved, [{ dli_student: "on" }]);
  assert.deepEqual([s.settings.study_language, s.settings.learning_languages, s.settings.game_state], ["es", ["es"], { xp: 5 }]);
});

test("an old, broken or missing note ticks nothing; the prototype off does nothing at all", async () => {
  for (const note of [fresh(16 * 60 * 1000), fresh(-60 * 1000), "not json", "null", null]) {
    assert.deepEqual((await arrive({ note })).saved, [], String(note));
  }
  const off = await arrive({ on: false, note: fresh() });
  assert.deepEqual([off.saved, off.url], [[], null]);
});

test("it comes before the first-run screens, and never goes to Google or touches the password", () => {
  const boot = app.slice(app.indexOf("async function boot()"));
  const at = boot.indexOf("await siteDli();");
  assert.ok(at > 0 && at < boot.indexOf('location.hash = "#/welcome"'));
  const fn = app.slice(app.indexOf("async function siteDli()"), app.indexOf("// ---------- the refresh button (components"));
  assert.doesNotMatch(fn, /goToGoogleSignIn|dli_key|signIn\(/);
});

test("someone new is asked one question: their DLI language, for both settings, with a way out", () => {
  const ob = read("web/js/components/onboarding.js");
  const quick = ob.slice(ob.indexOf("function quick("), ob.indexOf("function ask("));
  assert.match(quick, /feature\("dli_link"\) && dliState\(settings\(\)\)\.student && !settings\(\)\.onboarded/);
  assert.match(quick, /only: dli \? DLI_LANGUAGES : null/);
  assert.match(quick, /study_language: code, onboarded: true, \.\.\.\(dli \? \{ dli_language: code \} : \{\}\)/);
  assert.match(quick, /saveSettings\(\{ dli_student: "" \}\)/);
  assert.match(quick, /Terms of Service/, "the terms line stays");
  assert.match(read("mobile/src/js/pages/welcome.js"), /r && r\.dli \? "#\/settings\?s=dli" : "#\/"/);
});
