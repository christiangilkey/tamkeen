// What the boss hints draw (web/js/game/bosshints-draw.js): the "open to attack" sign from its picture, and the light on the
// thing to use, which must never look like a warning.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
let less = false;
globalThis.matchMedia = () => ({ get matches() { return less; } });
const { hintGround, hintLights, lightNow, openSign } = await import("../../web/js/game/bosshints-draw.js");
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
