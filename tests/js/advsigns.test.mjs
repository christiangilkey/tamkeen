// Run with: node --test tests/js/advsigns.test.mjs
// The signs over the ways out of an area (game/advsigns.js): the full one only by the nearest, none over the creature or another.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SEAL_STEP, SWITCH, nearestWay, placeSigns, sealFrame, wrap } from "../../web/js/game/advsigns.js";

const way = (id, x, y) => ({ id, x, y, full: { w: 124, h: 58 }, small: { w: 90, h: 17 } });
const view = { x: 0, y: 0, w: 262, h: 206 };
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test("the full sign is the nearest way's, and it doesn't flicker between two as near", () => {
  const A = way("a", 0, 0), B = way("b", 100, 0);
  assert.equal(nearestWay([A, B], { x: 40, y: 0 }).id, "a");
  assert.equal(nearestWay([A, B], { x: 50 + SWITCH / 2 - 1, y: 0 }, "a").id, "a");
  assert.equal(nearestWay([A, B], { x: 50 + SWITCH, y: 0 }, "a").id, "b");
});

test("at 360 x 680, three ways about the creature: no sign over it, over another or over the map", () => {
  const map = { x: 178, y: 6, w: 80, h: 46 }, me = { x: 131, y: 110 };
  let full = 0, small = 0;
  for (let k = 0; k < 400; k++) {
    const r = (n) => { const x = Math.sin((k + 1) * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
    const ways = [0, 1, 2].map((i) => way(String(i), 10 + r(i) * 240, 60 + r(i + 9) * 150));
    const nearest = nearestWay(ways, me), signs = placeSigns({ ways, nearest, me, view, keep: [map] });
    assert.equal(signs[0].id, nearest.id);
    assert.equal(signs[0].full, true);
    const body = { x: me.x - 14, y: me.y - 34, w: 28, h: 36 };
    if (ways.some((w) => Math.hypot(w.x - me.x, w.y - me.y) < 30)) continue; // (it stands in one: nothing to read any more)
    full += hit(signs[0], body) ? 1 : 0;
    for (const s of signs) assert.ok(s.x >= 0 && s.y >= 0 && s.x + s.w <= view.w && s.y + s.h <= view.h, "whole on the picture");
    for (let i = 1; i < signs.length; i++) { small++; assert.ok(!signs[i].full); assert.ok(!hit(signs[i], body)); assert.ok(!hit(signs[i], map)); for (let j = 0; j < i; j++) assert.ok(!hit(signs[i], signs[j])); }
  }
  assert.ok(full <= 40, `over the creature only where there is no room at all: ${full} of 400`);
  assert.ok(small > 100);
});

test("what the signs say: nothing that isn't so, and the number from the rules", () => { // (advdoors-ui.js needs a page to run in: its text)
  const ui = readFileSync(new URL("../../web/js/game/advdoors-ui.js", import.meta.url), "utf8");
  assert.match(ui, /title: t\("Road under fog"\), sub: t\("You can't see where it leads"\), chests: chestsIn\(/);
  assert.match(ui, /title: t\("Sealed door"\), sub: sealedSub\(sealed\.cards\)/);
  assert.doesNotMatch(ui, /harder guardian"/);
  for (const f of ["advdoors-ui", "adventure-ui", "advitems"]) assert.doesNotMatch(readFileSync(new URL(`../../web/js/game/${f}.js`, import.meta.url), "utf8"), /"[^"\n]*\breal cards?\b[^"\n]*"/i, f);
});

test("three seals break one after the other, then the door opens", () => {
  assert.deepEqual([0, SEAL_STEP, 2 * SEAL_STEP, 3 * SEAL_STEP, 3 * SEAL_STEP + 300].map(sealFrame), [1, 2, 3, 4, 5]);
});

test("a long line goes on in the next one, whole", () => {
  const g = { measureText: (s) => ({ width: s.length * 6 }) };
  assert.deepEqual(wrap(g, "You can't see where it leads", 118), ["You can't see where", "it leads"]);
  assert.deepEqual(wrap(g, "Secret place · 1 flashcard", 118), ["Secret place", "1 flashcard"]);
  assert.deepEqual(wrap(g, "Geheimnisumwobenheitswort", 60), ["Geheimnisumwobenheitswort"]);
});
