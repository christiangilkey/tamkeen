// Favourites (prototype "favourites"; the owner, 2026-11-28: "mark some of the reels as my favorites ... a separate
// favorites folder. Same with podcasts, videos, books, all that stuff, and files"): web/js/favourites.js keeps the marks
// on the device, listensync.js sends them with the listening records, listening.js / app/listening.py merge them
// (tests/fixtures/listening_cases.json has the shared cases), and the Library lists them (pages/library.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

class Storage {
  constructor() { this.m = new Map(); }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
globalThis.localStorage = new Storage();
globalThis.window = new EventTarget();
globalThis.CustomEvent ??= class extends Event { constructor(type, o = {}) { super(type); this.detail = o.detail; } };

const F = await import("../../web/js/favourites.js");
const P = await import("../../web/js/progress.js");
const L = await import("../../web/js/listening.js");
const S = await import("../../web/js/listensync.js");
const { PROTOTYPES } = await import("../../web/js/prototype.js");

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const useDevice = () => { globalThis.localStorage = new Storage(); };

test("a tap marks, another takes it out; the one marked last comes first; each change is noted to be sent", () => {
  useDevice();
  let said = 0;
  const hear = () => said++;
  window.addEventListener(F.EVENT, hear);
  assert.equal(F.isFavourite("r1"), false);
  assert.equal(F.toggleFavourite("r1"), true);
  assert.equal(F.isFavourite("r1"), true);
  F.setFavourite(7, true); // (the computer's ids are numbers)
  assert.deepEqual(F.favouriteIds().sort(), ["7", "r1"]);
  assert.equal(F.toggleFavourite("r1"), false);
  assert.deepEqual(F.favouriteIds(), ["7"]);
  F.setFavourite("7", true); // already one: nothing changes
  assert.equal(said, 3);
  assert.deepEqual(P.changedIds().sort(), ["7", "r1"]);
  // A mark taken out is kept (fav 0), so another device learns it was taken out.
  assert.equal(F.markOf("r1").fav, 0);
  assert.ok(F.markOf("r1").fts > 0);
  assert.equal(F.markOf("never"), null);
  window.removeEventListener(F.EVENT, hear);
});

test("the order is when each was marked, newest first", () => {
  useDevice();
  localStorage.setItem("favourites", JSON.stringify({ a: { fav: 1, fts: 10 }, b: { fav: 1, fts: 30 }, c: { fav: 0, fts: 40 }, d: { fav: 1, fts: 20 } }));
  assert.deepEqual(F.favouriteIds(), ["b", "d", "a"]);
});

test("a mark from another device replaces this one's only when it was made later, and isn't sent back", () => {
  useDevice();
  localStorage.setItem("favourites", JSON.stringify({ a: { fav: 1, fts: 100 } }));
  assert.equal(F.takeFavourites([{ id: "a", fav: 0, fts: 50 }]), 0);   // older: kept as it is
  assert.equal(F.isFavourite("a"), true);
  assert.equal(F.takeFavourites([{ id: "a", fav: 0, fts: 200 }, { id: "b", fav: 1, fts: 5 }, { id: "c", fts: 0, fav: 1 }, null]), 2);
  assert.equal(F.isFavourite("a"), false);
  assert.equal(F.isFavourite("b"), true);
  assert.equal(F.isFavourite("c"), false); // (no time: no mark)
  assert.deepEqual(P.changedIds(), []);
});

test("a new mark is later than the one before it, even when this device's clock is behind", () => {
  useDevice();
  const ahead = Date.now() + 3600000;
  F.takeFavourites([{ id: "x", fav: 1, fts: ahead }]);
  F.setFavourite("x", false);
  assert.ok(F.markOf("x").fts > ahead);
});

// ----- two devices and one phone-style app between them (as tests/js/listening.test.mjs) -----
function server(known) {
  const box = { state: {} };
  box.api = async (path, { method = "GET", body } = {}) => {
    if (path !== "/listening") throw new Error(path);
    if (method === "POST") { const r = L.takeItems(box.state, body.items, known); box.state = r.state; return { saved: r.saved }; }
    return { items: L.listItems(box.state, known) };
  };
  return box;
}

test("marked on the phone, it is a favourite on the computer; taken out on the computer, it goes on the phone", async () => {
  const app = server(new Set(["reel1", "ep2", "page3"]));
  S.useApi(app.api);
  const phone = new Storage(), computer = new Storage();
  globalThis.localStorage = phone;
  P.saveProgress({ id: "ep2", kind: "audio", title: "Episode 2", pos: 300, dur: 1200 });
  F.setFavourite("reel1", true);
  F.setFavourite("ep2", true);
  await S.sendListening();
  assert.equal(app.state.reel1.fav, 1);
  assert.equal(app.state.ep2.pos, 300); // (its record keeps how far it got, as before)
  globalThis.localStorage = computer;
  await S.takeListening();
  assert.deepEqual(F.favouriteIds().sort(), ["ep2", "reel1"]);
  assert.deepEqual(P.changedIds(), []); // nothing to send back
  F.setFavourite("reel1", false);
  await S.sendListening();
  assert.equal(app.state.reel1.fav, 0);
  globalThis.localStorage = phone;
  await S.takeListening();
  assert.deepEqual(F.favouriteIds(), ["ep2"]);
});

test("a favourite never played is kept by the sync, and kept past the newest 1000 unfinished", () => {
  const state = { fav: { fav: 1, fts: 5 } };
  for (let i = 0; i < 1500; i++) state[`u${i}`] = { ts: 10000 + i, pos: 30, dur: 900 };
  const kept = L.cleanState(state);
  assert.equal(kept.fav.fav, 1);
  assert.equal(Object.values(kept).filter((r) => !r.done && !r.fav).length, L.UNFINISHED_KEPT);
});

test("it is a prototype, and every player and reader has the heart", () => {
  assert.equal(PROTOTYPES.favourites.released, true);
  for (const p of ["web/js/pages/player.js", "web/js/pages/reader.js", "web/js/pages/book.js", "web/js/pages/reels.js", "web/js/components/lessonview.js"]) {
    assert.match(read(p), /favButton\(/, p);
  }
  const button = read("web/js/components/favbutton.js");
  assert.match(button, /if \(!feature\("favourites"\)\) return null;/);
  assert.match(button, /icon\("heart", size\)/);
  assert.match(read("web/js/icons.js"), /\n {2}heart: `/);
  // The phone's copy of the shared files has them.
  const www = read("mobile/scripts/build-www.mjs");
  for (const f of ["js/favourites.js", "js/components/favbutton.js"]) assert.ok(www.includes(`"${f}"`), f);
});

test("the Library's Favourites: right after Home, only in prototype mode, asked for by id, a lesson opens its lesson", () => {
  const lib = read("web/js/pages/library.js");
  assert.match(lib, /\{ key: "favourites", label: "Favourites", icon: "heart", href: "#\/library\?show=favourites", when: \(\) => feature\("favourites"\) \}/);
  assert.match(lib, /if \(kind === "favourites"\) \{ await loadFavourites\(append\); return; \}/);
  assert.match(lib, /\/episodes\?\$\{new URLSearchParams\(\{ ids: chunk\.join\(","\)/);
  assert.match(lib, /show: "lessons", lesson: rec\.id/);
  assert.match(read("web/js/components/lessonpanel.js"), /export function lessonPanel\(el, language, \{ openId = ""[,} ]/);
  // Both apps' episode lists take the ids (the computer: app/api/episodes.py; the phone and web app: backend.js).
  assert.match(read("mobile/src/js/backend.js"), /if \(q\.get\("ids"\) !== null\) \{ const want = new Set\(q\.get\("ids"\)\.split\(","\)\.slice\(0, 2000\)\); eps = eps\.filter\(\(e\) => want\.has\(String\(e\.uid\)\)\); \}/);
  assert.match(read("app/api/episodes.py"), /channel: str \| None = None, ids: str \| None = None\)/);
});

test("An empty list's message spans the card grid, so it is centred on the page (the owner, 2026-12-19)", () => {
  const css = read("web/css/app.css");
  assert.match(css, /\.episodes\.yt-feed > \.lib-empty, \.episodes\.yt-feed > \.empty \{ grid-column: 1 \/ -1; \}/);
  // No favourites: no filter box, Select all or Transcribe selected; Refresh stays.
  assert.match(css, /\.library\.favourites-kind:has\(#episodes > \.lib-empty\) \.lib-bar :is\(\.filter-row, \.toolbar > :not\(#refresh, \.spacer\)\) \{ display: none; \}/);
  assert.match(css, /\.library\.desk\.favourites-kind:has\(#episodes > \.lib-empty\) \.lib-bar \{ display: none; \}/);
});
