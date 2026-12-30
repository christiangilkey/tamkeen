// What the boss hints draw (web/js/game/bosshints-draw.js): the "open to attack" sign from its picture, and the light on the
// thing to use, which must never look like a warning.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
let less = false;
globalThis.matchMedia = () => ({ get matches() { return less; } });
const { CHEVRON, chevrons, clearOf, hintArrow, hintGround, hintLights, lightNow, openSign, warnSign } = await import("../../web/js/game/bosshints-draw.js");
const { SLABS } = await import("../../web/js/game/bosshints.js");
const { GUARDIAN_HINTS } = await import("../../web/js/game/bosshints-rows.js");
const { artSwitches } = await import("../../web/js/game/artgate.js");

/** A canvas that only notes what is asked of it. */
function board() {
  const log = [], stops = [];
  return { log, stops, ctx: new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === "createRadialGradient" ? () => ({ addColorStop: (at, c) => stops.push([at, c]) }) : (...a) => { log.push([k, ...a]); }), set: (o, k, v) => { o[k] = v; return true; } }) };
}

test("the sign: two frames of 25 x 18, behind the switch, nothing until its picture is in", () => {
  const b = readFileSync(new URL("../../web/game-art/adventure/fx/open_sign.png", import.meta.url));
  assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [50, 18]); assert.deepEqual(artSwitches("adventure/fx/open_sign.png"), ["boss_hints"]);
  const at = (now) => { const B = board(); openSign(B.ctx, 100, 100, () => "img", now); return B.log[0]; };
  assert.deepEqual(at(0), ["drawImage", "img", 0, 0, 25, 18, 88, 64, 25, 18]); assert.equal(at(600)[2], 25);
  const under = (top) => { const B = board(); openSign(B.ctx, 100, 100, () => "img", 0, top); return B.log[0].slice(6); };
  assert.deepEqual(under(60), [88, 64, 25, 18]); assert.deepEqual(under(80), [126, 91, 25, 18], "no room over the bar: beside it, whole");
  const B = board(); openSign(B.ctx, 100, 100, () => null, 0); assert.equal(B.log.length, 0);
});

test("the light: comes up slowly, swells a little, fades to nothing at its rim, with no line or point; in the dark a light of the game's own", () => {
  assert.equal(lightNow(1000), 0);
  let k = 0; for (let now = 1016; now <= 2400; now += 16) { const n = lightNow(now); assert.ok(n >= k - 0.02 && n - k < 0.03, `${now}`); k = n; }
  for (let now = 2416; now < 12000; now += 16) { k = lightNow(now); assert.ok(k >= 0.69 && k <= 1); }
  const B = board(), hint = { use: [{ x: 50, y: 60, r: 20 }], clue: null }; hintGround(B.ctx, hint, 12000);
  assert.ok(!B.log.some(([w]) => ["stroke", "arc", "ellipse", "fill"].includes(w)) && B.log.filter(([w]) => w === "fillRect").length === 2);
  assert.match(B.stops.at(-1)[1], /, 0\.000\)$/); assert.deepEqual(B.stops.map(([at]) => at), [0, 0.3, 0.55, 0.8, 1]);
  const [l] = hintLights(hint, 12016, 1); assert.deepEqual(l.slice(0, 3), [50, 60, 42]); assert.ok(l[3] > 0.55 && l[3] <= 0.9); assert.deepEqual(hintLights(null, 0, 1), []);
  assert.equal(lightNow(20000), 0, "gone a while: it comes up again");
});

test("the carved slabs: each in its own size, behind the switch, laid by their middle", () => {
  assert.deepEqual(Object.keys(SLABS).sort(), Object.keys(GUARDIAN_HINTS).sort());
  for (const [boss, [file, w, h]] of Object.entries(SLABS)) {
    const f = `adventure/things/slab_${file}.png`, b = readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url));
    assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [w, h], boss); assert.ok(w <= 80 && h <= 56); assert.deepEqual(artSwitches(f), ["boss_hints"]);
    const B = board(); hintGround(B.ctx, { clue: { x: 200, y: 100, boss }, use: [] }, 0, (q) => q); assert.deepEqual(B.log, [["drawImage", f, Math.round(200 - w / 2), Math.round(100 - h / 2), w, h]]);
  }
});

const HEX = readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").split("\n").map((l) => l.trim().split(/\s+/).slice(0, 3).map(Number)).filter((c) => c.length === 3 && c.every(Number.isFinite)).map((c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""));
const VIEW = { w: 240, h: 190 }, AT = { x: 0, y: 0 }, high = (id, x, y, more = {}) => ({ id, kind: "circle", high: true, x, y, r: 20, ...more });

test("the double chevron: whole pixels, half see-through, in the game's colours, eleven wide whichever way it points", () => {
  for (const c of [CHEVRON.warn, CHEVRON.hint]) assert.ok(HEX.includes(c), c); assert.ok(CHEVRON.see >= 0.45 && CHEVRON.see <= 0.55);
  for (const turn of [0, 1, 2, 3]) {
    const B = board(); chevrons(B.ctx, 100.4, 50.7, CHEVRON.hint, turn); const r = B.log.filter(([w]) => w === "fillRect"); assert.equal(r.length, 22); assert.ok(r.flat().filter((n) => typeof n === "number").every(Number.isInteger)); assert.equal(B.ctx.globalAlpha, CHEVRON.see);
    const x0 = Math.min(...r.map((q) => q[1])), x1 = Math.max(...r.map((q) => q[1] + q[3])), y0 = Math.min(...r.map((q) => q[2])), y1 = Math.max(...r.map((q) => q[2] + q[4])); assert.equal(turn % 2 ? y1 - y0 : x1 - x0, 11); assert.ok(Math.max(x1 - x0, y1 - y0) <= 16);
  }
});

test("never two at once: one warning wears it, the nearest to you; the hint waits meanwhile", () => {
  const me = { x: 100, y: 100 }, zones = [high(1, 40, 60), high(2, 110, 90), high(3, 200, 150), high(4, 100, 100, { heal: true }), high(5, 100, 100, { landed: true }), high(6, 100, 100, { waiting: true }), high(7, 100, 100, { high: false }), high(8, 100, 100, { kind: "ring" })];
  assert.equal(warnSign(zones, me).id, 2); assert.equal(warnSign(zones, me, (x) => x > 150).id, 3, "one that can be seen"); assert.equal(warnSign([zones[6]], me), null); assert.equal(warnSign(null, me), null);
  const hint = { point: { x: 60, y: 120 } }, B = board(); assert.equal(hintArrow(B.ctx, hint, AT, VIEW, 0, me, !!warnSign(zones, me)), null); assert.equal(B.log.length, 0);
  assert.ok(hintArrow(B.ctx, hint, AT, VIEW, 0, me, false)); assert.equal(B.log.filter(([w]) => w === "save").length, 1, "one sign");
});

test("neither lies over the creature, and the hint's stays in the picture, wherever the thing is", () => {
  const over = (q, m) => Math.abs(q.x - m.x) < 16 && q.y + 7 > m.y - 40 && q.y - 7 < m.y; let near = 0;
  for (let x = -100; x <= 340; x += 10) for (let y = -100; y <= 290; y += 10) for (const m of [{ x: 120, y: 95 }, { x: 60, y: 130 }]) for (const now of [0, 400, 1200]) {
    const q = hintArrow(board().ctx, { point: { x, y } }, AT, VIEW, now, m); assert.ok(q.x >= 6 && q.x <= VIEW.w - 6 && q.y >= 6 && q.y <= VIEW.h - 2, `${[x, y, q.x, q.y]}`);
    if (x > 14 && x < 226 && y > 34 && y < 186) { near++; assert.ok(!over(q, m), `thing ${[x, y]} me ${[m.x, m.y]} sign ${[q.x, q.y, q.turn]}`); }
  }
  assert.ok(near > 500);
  for (let dy = -30; dy <= 40; dy += 5) { const m = { x: 100, y: 100 }, w = warnSign([high(1, 100, 100 + dy)], m); assert.ok(!over(clearOf(w, m), m), `${dy}`); }
});
