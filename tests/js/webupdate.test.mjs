// The web app puts a new build in place while it stays open (web/js/webupdate.js). The main chat, 2026-12-01: the owner's
// phone still ran an older version though 0.85.0 was live (a phone brings the app back from memory: it never loads again).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHECK_GAP_MS, busyReason, newer, versionIn, webUpdater } from "../../web/js/webupdate.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("the version is read from js/version.js as the build writes it, and compared by number", () => {
  const build = read("mobile/scripts/build-www.mjs");
  assert.match(build, /export const APP_VERSION = \$\{JSON\.stringify\(version\)\};/, "the file it reads");
  assert.equal(versionIn('export const APP_VERSION = "0.86.0";\n'), "0.86.0");
  assert.equal(versionIn("<!doctype html><title>Not found</title>"), "", "a page that isn't it (a 404, a sign-in page)");
  assert.ok(newer("0.86.0", "0.85.0"));
  assert.ok(newer("0.85.10", "0.85.9"), "by number, not by letter");
  assert.ok(!newer("0.85.0", "0.85.0"));
  assert.ok(!newer("0.84.9", "0.85.0"), "never back to an older one (a cache on the way)");
  assert.ok(!newer("0.0.0-web", "0.85.0"), "a test build");
});

/** An updater on a stand-in clock, server and page. */
function setUp({ server = "0.86.0", busy = false, current = "0.85.0" } = {}) {
  const s = { t: 0, server, busy, asked: 0, sw: 0, reloads: 0, notices: [] };
  const store = new Map();
  s.store = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
  s.u = webUpdater({
    current,
    getVersion: async () => { s.asked++; if (s.server === null) throw new TypeError("offline"); return s.server; },
    swUpdate: async () => { s.sw++; },
    reload: () => { s.reloads++; },
    notify: (v) => s.notices.push(v),
    isBusy: () => s.busy,
    now: () => s.t,
    store: s.store,
  });
  return s;
}

test("back to the front with a new version and nothing under way: reloaded quietly, the service worker asked too", async () => {
  const s = setUp();
  assert.equal(await s.u.check({ front: true }), "reloaded");
  assert.equal(s.reloads, 1);
  assert.equal(s.sw, 1, "registration.update()");
  assert.deepEqual(s.notices, []);
});

test("in the middle of something (a review, a battle, a recording, playing): the notice, never a reload", async () => {
  const s = setUp({ busy: true });
  assert.equal(await s.u.check({ front: true }), "notice");
  assert.equal(s.reloads, 0);
  assert.deepEqual(s.notices, ["0.86.0"]);
  // later, back to the front with nothing under way: put in place then (no need to ask the server again)
  s.busy = false; s.t += 1000;
  assert.equal(await s.u.check({ front: true }), "reloaded");
  assert.equal(s.asked, 1);
});

test("while the app stays on screen a new version is only offered (no reload under the learner's hands)", async () => {
  const s = setUp();
  assert.equal(await s.u.check(), "notice");
  assert.equal(s.reloads, 0);
});

test("a reload that brought the old version again isn't tried again in that tab: the notice instead, no loop", async () => {
  const first = setUp();
  await first.u.check({ front: true });
  assert.equal(first.reloads, 1);
  // the page after the reload: still 0.85.0 (the files didn't come), the same tab's storage
  const after = setUp();
  after.store = first.store;
  const u = webUpdater({ current: "0.85.0", getVersion: async () => "0.86.0", reload: () => after.reloads++, notify: (v) => after.notices.push(v), store: first.store, now: () => 0 });
  assert.equal(await u.check({ front: true }), "notice");
  assert.equal(after.reloads, 0);
});

test("asked at most every 10 minutes; nothing new, offline or the same version: nothing happens", async () => {
  const s = setUp({ server: "0.85.0" });
  assert.equal(await s.u.check({ front: true }), "");
  s.t += CHECK_GAP_MS - 1;
  await s.u.check({ front: true });
  assert.equal(s.asked, 1, "within 10 minutes: not asked again");
  s.t += 1;
  await s.u.check({ front: true });
  assert.equal(s.asked, 2);
  s.server = null; s.t += CHECK_GAP_MS;
  assert.equal(await s.u.check({ front: true }), "", "offline");
  assert.equal(s.reloads + s.notices.length, 0);
  assert.equal(CHECK_GAP_MS, 600000);
});

test("what counts as under way: the busy screens, playing media, typed text, a recording", () => {
  const doc = (over = {}) => ({
    querySelector: (sel) => (over.screen && sel.includes(over.screen) ? {} : null),
    querySelectorAll: (sel) => (sel === "audio, video" ? over.media || [] : over.boxes || []),
    activeElement: null,
  });
  assert.equal(busyReason(doc()), "");
  for (const s of [".rv-wrap", ".live-wrap", ".game-sheet-wrap", ".modal-back"]) assert.equal(busyReason(doc({ screen: s })), "screen", s);
  assert.equal(busyReason(doc({ media: [{ paused: false, ended: false }] })), "playing");
  assert.equal(busyReason(doc({ media: [{ paused: true, ended: false }] })), "");
  assert.equal(busyReason(doc({ boxes: [{ tagName: "TEXTAREA", value: "half a message", defaultValue: "" }] })), "typing");
  assert.equal(busyReason(doc({ boxes: [{ tagName: "INPUT", type: "text", value: "as the page set it", defaultValue: "as the page set it" }] })), "");
  assert.equal(busyReason(doc({ boxes: [{ tagName: "INPUT", type: "checkbox", value: "on", defaultValue: "" }] })), "", "not text");
  assert.equal(busyReason(doc(), { recording: true }), "recording");
});

test("started by the web app only, checked when it comes back to the front and every 10 minutes, past every copy", () => {
  const app = read("mobile/src/js/app.js");
  assert.match(app, /if \(isWeb\) Promise\.all\(\[import\("\.\/webupdate\.js"\), import\("\.\/version\.js"\)\]\)\.then\(\(\[m, v\]\) => m\.startWebUpdates\(v\.APP_VERSION\)\)/);
  const js = read("web/js/webupdate.js");
  assert.match(js, /fetch\(new URL\("js\/version\.js", document\.baseURI\), \{ cache: "no-store" \}\)/);
  assert.match(js, /addEventListener\("visibilitychange", \(\) => \{ if \(document\.visibilityState === "visible"\) updater\.check\(\{ front: true \}\); \}\)/);
  assert.match(js, /setInterval\(\(\) => \{ if \(document\.visibilityState === "visible" \|\| !appAway\(\)\) updater\.check\(\); \}, CHECK_GAP_MS\)/);
  assert.match(js, /await reg\.update\(\)/);
  // the notice is the "Updated to version …" notice's style, and translated
  assert.match(js, /el\.className = "version-banner web-update";/);
  for (const code of ["ar", "es", "zh"]) assert.ok(JSON.parse(read(`web/i18n/${code}.json`))["Version {0} is ready"], code);
});
