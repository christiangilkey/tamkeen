// The Word Collector's look changes with his act (prototype adv_collector_look; game/ADVENTURE-COLLECTOR-LOOK.md):
// from his second act on the drawing asks for boss/<id>/act<n>/<anim>.png, and as an act begins its change<n>.png
// plays once. With the flag off, in the first act, or until an act is drawn, the usual picture is drawn as before.
import { test } from "node:test";
import assert from "node:assert/strict";
import { advDrawer } from "../../web/js/game/adventure-draw.js";

const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
const img = (n) => ({ width: 128 * n, height: 128 });
const boss = (stage) => ({ id: 7, kind: "word_collector", boss: "word_collector", stage, size: 128, x: 200, y: 200, face: 1, hp: 50, max: 100, act: null });

/** A drawer with prototype mode `on`, pictures `have` (file -> frames), and the ids bossFrame was asked for. */
function drawer(on, have) {
  globalThis.localStorage = { getItem: (k) => (on && k === "tamkeenPrototype" ? "1" : null) };
  const asked = [], wanted = [];
  const want = (file) => { wanted.push(file); return have[file] ? img(have[file]) : null; };
  const bossFrame = (bv) => { asked.push(bv.id); return have[`boss/${bv.id}/idle.png`] ? { img: img(4), sx: 0, size: 128 } : null; };
  const D = advDrawer({ ctx, want, bossFrame });
  delete globalThis.localStorage;
  return { D, asked, wanted };
}
const draw = (d, f, now) => d.D.drawThing(10, f, now, { adv: { target: false } });

test("flag off: his usual picture, whatever the act", () => {
  const d = drawer(false, { "boss/word_collector/idle.png": 4, "boss/word_collector/act2/idle.png": 4 });
  draw(d, boss(1), 1000);
  assert.deepEqual(d.asked, ["word_collector"]);
});

test("flag on, first act: his usual picture", () => {
  const d = drawer(true, { "boss/word_collector/idle.png": 4 });
  draw(d, boss(0), 1000);
  assert.deepEqual(d.asked, ["word_collector"]);
});

test("flag on: an act's change plays once as it begins, then the act's own picture", () => {
  const d = drawer(true, { "boss/word_collector/idle.png": 4, "boss/word_collector/act2/idle.png": 4, "boss/word_collector/change2.png": 6 });
  draw(d, boss(0), 1000);
  d.asked.length = 0;
  draw(d, boss(1), 2000); // (the act changes: its change strip, not a boss frame)
  assert.deepEqual(d.asked, []);
  assert.ok(d.wanted.includes("boss/word_collector/change2.png"));
  draw(d, boss(1), 2000 + 800); // (the change is over)
  assert.deepEqual(d.asked, ["word_collector/act2"]);
});

test("flag on: met already in an act, no change strip plays", () => {
  const d = drawer(true, { "boss/word_collector/act3/idle.png": 4, "boss/word_collector/change3.png": 6 });
  draw(d, boss(2), 1000);
  assert.deepEqual(d.asked, ["word_collector/act3"]);
});

test("flag on: an act not drawn yet falls back to his usual picture", () => {
  const d = drawer(true, { "boss/word_collector/idle.png": 4 });
  draw(d, boss(2), 1000);
  assert.deepEqual(d.asked, ["word_collector/act3", "word_collector"]);
});

test("flag on: leaving, the usual flee", () => {
  const d = drawer(true, { "boss/word_collector/act3/idle.png": 4 });
  draw(d, { ...boss(2), leaving: true, leaveT: 0.2 }, 1000);
  assert.deepEqual(d.asked, ["word_collector"]);
});
