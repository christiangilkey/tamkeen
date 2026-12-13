// Mark as watched by hand, and Mark as not watched (prototype "mark_watched"; the owner, 2026-11-28: "mark videos,
// reels, and podcasts as watched manually as well, so that way it goes down to the bottom of my list ... Maybe as a
// long press"): watched.js keeps when each was marked either way, listensync.js sends it as done / undone, the merge
// (listening.js / app/listening.py: tests/fixtures/listening_cases.json) keeps the later of each, and libsort.js
// puts it among the finished ones or back up. The hold menu is components/itemmenu.js.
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

const W = await import("../../web/js/watched.js");
const P = await import("../../web/js/progress.js");
const L = await import("../../web/js/listening.js");
const S = await import("../../web/js/listensync.js");
const { arrange, stateOf, DEFAULT_CHOICE } = await import("../../web/js/libsort.js");
const { PROTOTYPES } = await import("../../web/js/prototype.js");
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const useDevice = () => { globalThis.localStorage = new Storage(); };

test("marked by hand it is finished; marked as not watched it isn't, even played to its end", () => {
  useDevice();
  const ep = { id: "v1", duration: 600, audio_type: "video/youtube" };
  assert.equal(stateOf(ep, null, W.watchedIds()), "new");
  W.markWatched("v1");
  assert.equal(stateOf(ep, null, W.watchedIds()), "done");
  assert.ok(W.watchTimes("v1").done > 0);
  W.unmarkWatched("v1");
  assert.equal(stateOf(ep, null, W.watchedIds()), "new");
  assert.ok(W.watchTimes("v1").undone > W.watchTimes("v1").done);
  assert.deepEqual(P.changedIds(), ["v1"]); // (noted to be sent, both times)
  // Played to its end before the un-marking: still not finished; part way: in progress again.
  P.saveProgress({ id: "v2", kind: "video", pos: 599, dur: 600 });
  const v2 = { id: "v2", duration: 600, audio_type: "video/youtube" };
  const p2 = () => P.allProgress().find((x) => x.id === "v2");
  assert.equal(stateOf(v2, p2(), W.watchedIds()), "done");
  W.unmarkWatched("v2");
  assert.equal(stateOf(v2, p2(), W.watchedIds()), "new");
  P.saveProgress({ id: "v3", kind: "video", pos: 200, dur: 600 });
  W.markWatched("v3");
  W.unmarkWatched("v3");
  assert.equal(stateOf({ id: "v3", duration: 600 }, P.allProgress().find((x) => x.id === "v3"), W.watchedIds()), "progress");
});

test("played again after being marked as not watched, the usual rules count again", () => {
  useDevice();
  W.unmarkWatched("e1");
  const later = { id: "e1", kind: "audio", pos: 1195, dur: 1200, ts: Date.now() + 5000 };
  assert.equal(stateOf({ id: "e1" }, later, W.watchedIds()), "done");
});

test("the list: marked as watched goes down among the finished; not watched comes back up", () => {
  useDevice();
  const eps = ["a", "b", "c"].map((id, i) => ({ id, published: 1000 - i, duration: 300 }));
  const order = () => arrange(eps, DEFAULT_CHOICE, new Map(), W.watchedIds()).map((e) => e.id);
  assert.deepEqual(order(), ["a", "b", "c"]);
  W.markWatched("a");
  assert.deepEqual(order(), ["b", "c", "a"]);
  W.unmarkWatched("a");
  assert.deepEqual(order(), ["a", "b", "c"]);
});

function server(known) {
  const box = { state: {} };
  box.api = async (path, { method = "GET", body } = {}) => {
    if (method === "POST") { const r = L.takeItems(box.state, body.items, known); box.state = r.state; return { saved: r.saved }; }
    return { items: L.listItems(box.state, known) };
  };
  return box;
}

test("marked as not watched on one device, it is not watched on the other; marked again, it is again", async () => {
  const app = server(new Set(["r1", "p1"]));
  S.useApi(app.api);
  const phone = new Storage(), computer = new Storage();
  globalThis.localStorage = phone;
  W.markWatched("r1");
  P.saveProgress({ id: "p1", kind: "audio", pos: 1199, dur: 1200 });
  W.markWatched("p1"); // (a podcast played to its end)
  await S.sendListening();
  globalThis.localStorage = computer;
  await S.takeListening();
  assert.ok(W.watchedIds().has("r1") && W.watchedIds().has("p1"));
  W.unmarkWatched("p1");
  await S.sendListening();
  assert.ok(app.state.p1.undone > app.state.p1.done);
  globalThis.localStorage = phone;
  await S.takeListening();
  assert.equal(W.watchedIds().has("p1"), false);
  assert.equal(stateOf({ id: "p1", duration: 1200 }, P.allProgress().find((x) => x.id === "p1"), W.watchedIds()), "new");
  assert.ok(W.watchedIds().has("r1"));
  W.markWatched("p1");
  await S.sendListening();
  globalThis.localStorage = computer;
  await S.takeListening();
  assert.ok(W.watchedIds().has("p1"));
});

test("a mark made here since is not undone by an older one from elsewhere", () => {
  useDevice();
  W.unmarkWatched("x");
  const mine = W.watchTimes("x").undone;
  assert.equal(W.takeWatchMarks([{ id: "x", done: mine - 1000 }]), 0);
  assert.equal(W.watchedIds().has("x"), false);
  W.markWatched("y");
  assert.equal(W.takeWatchMarks([{ id: "y", done: 5, undone: W.watchTimes("y").done - 1000 }]), 0);
  assert.ok(W.watchedIds().has("y"));
  assert.equal(W.takeWatchMarks([{ id: "y", done: 5, undone: W.watchTimes("y").done + 1000 }]), 1);
  assert.equal(W.watchedIds().has("y"), false);
  assert.deepEqual(P.changedIds().sort(), ["x", "y"]); // (only this device's own marks are to be sent)
});

test("the hold menu: a prototype; held or right-clicked on Library rows and cards and on the Reels page; nothing on the rows", () => {
  assert.equal(PROTOTYPES.mark_watched.released, true);
  const menu = read("web/js/components/itemmenu.js");
  assert.match(menu, /if \(!feature\("mark_watched"\) \|\| !el \|\| el\.__holdMenu\) return;/);
  assert.match(menu, /export const HOLD_MS = 500;/);
  assert.match(menu, /el\.addEventListener\("contextmenu"/, "a computer's right-click opens it");
  assert.match(menu, /if \(e\.pointerType === "mouse"/, "a mouse right-clicks instead of holding");
  assert.match(menu, /if \(Date\.now\(\) - openedAt < 800\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); \}/, "the hold's tap doesn't open the item");
  assert.match(menu, /main: true, run: \(\) => setFinished\(ep, !done, onChange\)/, "Mark as watched first, the main one");
  assert.match(menu, /action: \{ label: t\("Undo"\)/);
  for (const w of ["Mark as watched", "Mark as not watched", "Mark as listened to", "Mark as read"]) assert.ok(menu.includes(`"${w}"`), w);
  const lib = read("web/js/pages/library.js");
  assert.equal((lib.match(/holdMenu\(row, \(\) => row\._ep, \{ onChange: \(\) => loadEpisodes\(\), canDelete, onDelete: \(\) => deleteItem\(row\), more: \(\) => moreActions\(row\),\s+lift: \(p, openMenu\) => !!row\.__lift && row\.__lift\(p, openMenu\) \}\)/g) || []).length, 2, "cards and rows");
  // (held, a file in My files waits for the finger: slid, it is carried onto a folder; let go, the menu opens)
  assert.match(menu, /if \(lift && lift\(p, \(\) => open\(true\)\)\) \{ liftedAt = Date\.now\(\); return; \}/);
  assert.match(lib, /<h3 class="lib-done-head"><\/h3>/);
  assert.doesNotMatch(read("web/js/pages/reels.js"), /holdMenu\(/); // (no list there now: Content's Reels tab has the menu)
  // Delete is in the menu, red and last, where the list allows it; it still asks first (deleteItem's confirmBox).
  assert.match(menu, /if \(onDelete\) out\.push\(\{ label: t\("Delete"\), icon: "trash", danger: true/);
  assert.match(lib, /async function deleteItem\(row\) \{[\s\S]{0,1200}if \(!\(await confirmBox\(ask\[0\], ask\[1\], \{ ok: ask\[2\], danger: true \}\)\)\) return;/);
  // On Favourites, the card's Delete is "Take out of favourites" (the Main Chat, 2026-11-28: nobody deletes a whole item
  // meaning only to leave Favourites).
  assert.match(lib, /if \(kind === "favourites"\) btn\(t\("Take out of favourites"\), "ghost", \(\) => \{ setFavourite\(ep\.id, false\); sayFavourite\(false\); \}\);\n(?:\s*else if \(row\._file[^\n]*\n)?\s*else if \(canDelete\(ep\)\) btn\("Delete", "ghost danger", \(\) => deleteItem\(row\)\);/);
  assert.match(read("web/css/app.css"), /\.is-act\.main \{ color: var\(--teal\); font-weight: 600; \}/);
  assert.ok(read("mobile/scripts/build-www.mjs").includes('"js/components/itemmenu.js"'));
});
