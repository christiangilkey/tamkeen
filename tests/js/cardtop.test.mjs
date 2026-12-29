// The card over a creature's head is the hand's own, turned over (web/js/game/cardtop.js; the owner, 2026-12-29).
import { test } from "node:test";
import assert from "node:assert/strict";
import { TOP, backName, turnOver, wholeTo } from "../../web/js/game/cardtop.js";
import { OVER, drawOver, flownTo, lastsMs } from "../../web/js/game/overcard.js";
import { SHEET } from "../../web/js/game/cardsheet.js";
import { FINE } from "../../web/js/game/stonesheet.js";

test("one back for each kind of card, the same in the hand and over the head", () => {
  assert.deepEqual(backName("ember", "", "ember", {}), ["card_blank_resting", "ember"]);
  assert.deepEqual(backName("ember", "", "ember", { card_back_ember: [] }), ["card_back_ember", ""]);
  assert.deepEqual(backName("", "", "grove", { card_back_plain: [] }), ["card_back_plain", ""]);
  assert.deepEqual(backName("tide", "leaves", "tide", { card_back_tide: [] }), ["card_back_leaves", "tide"], "the player's own goes before it");
  for (const n of ["card_blank_resting", "card_blank_ready"]) assert.deepEqual(SHEET[n].slice(2, 4), [TOP.w, TOP.h]);
  assert.equal(TOP.low, OVER.low);
  for (const e of ["ember", "tide", "grove", "spark", "stone", "dusk", "plain"]) assert.deepEqual([SHEET[`card_back_${e}`].slice(2), FINE[`card_back_${e}`].slice(2)], [[33, 46], [50, 69]], e);
  assert.deepEqual(backName("spark"), ["card_back_spark", ""]); assert.deepEqual(backName("", "", "grove"), ["card_back_plain", ""], "a move without an element: the plain one");
});

test("it turns over once on its way up, and back on its way home, in whole pixels", () => {
  assert.deepEqual([turnOver(0), turnOver(1)], [{ wide: 33, face: true }, { wide: 33, face: false }]);
  let last = 34, edge = 0;
  for (let p = 0; p <= 1; p += 0.02) { const t = turnOver(p); assert.ok(Number.isInteger(t.wide) && t.wide >= 1); if (t.face) { assert.ok(t.wide <= last); last = t.wide; } else edge = 1; }
  assert.equal(edge, 1);
  const seen = [], ctx = { save() {}, restore() {}, translate() {}, scale() {} }, paint = (...a) => { seen.push(a[8]); return true; };
  for (const t of [0, lastsMs("up") / 2, 5000]) drawOver(ctx, { at: 0 }, t, { at: { x: 0, y: 0 }, k: 1, element: "ember", paint, card: { pic: "x" } });
  assert.deepEqual(seen.map((c) => [c.stage, c.p, c.pic]), [["up", 0, "x"], ["up", 0.5, "x"], ["hover", 1, "x"]]);
});

test("it comes from the hand and goes back there; where nobody knows the hand it turns where it stands", () => {
  const from = { x: 0, y: 200 }, at = { x: 50, y: 60 };
  assert.deepEqual(flownTo({ at: 100 }, 100, from, at), from); assert.deepEqual(flownTo({ at: 100 }, 9000, from, at), at);
  assert.deepEqual(flownTo({ at: 0, back: 1000 }, 1000 + lastsMs("back"), from, at), from); assert.deepEqual(flownTo({ at: 0, lit: 900 }, 950, from, at), at);
  assert.deepEqual(flownTo({ at: 100 }, 100, null, at), at);
});

test("the back burns where the artist's card does: whole above the fire", () => {
  const w = 5, h = 6, px = new Uint8ClampedArray(w * h * 4), put = (x, y, c) => px.set([c >> 16, (c >> 8) & 255, c & 255, 255], (y * w + x) * 4);
  for (let x = 1; x < 4; x++) for (let y = 1; y < 3 + (x === 2); y++) put(x, y, 0xd4ac6a);
  put(0, 1, 0x2e222f); put(2, 5, 0x91db69);
  assert.deepEqual(wholeTo(px, w, 0, 0, w, h), [2, 2, 3, 2, 2]);
  assert.deepEqual(wholeTo(new Uint8ClampedArray(w * h * 4), w, 0, 0, w, h), [-1, -1, -1, -1, -1]);
});
