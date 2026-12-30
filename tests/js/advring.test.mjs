// The rings (advring.js; Chris, 2026-12-29): a wave to jump early or late, or a quarter of the circle open a few steps off.
import test from "node:test";
import assert from "node:assert/strict";
import { measure } from "../../tools/game_sim/ring-dodge.mjs";
import { RING, WAVES, arrives, biteAt, biteOf, meets, rollOf } from "../../web/js/game/advring.js";
import { FOE_MOVES } from "../../web/js/game/advfoemoves.js";
import { BOSS_MOVES } from "../../web/js/game/raid.js";
import { gapHalf } from "../../web/js/game/ringshape.js";
import { rng } from "../../web/js/game/genome.js";

const rings = [...FOE_MOVES, ...BOSS_MOVES].filter((m) => m.zone && m.zone.kind === "ring");
test("a bite: a quarter of the circle and more all along, its near edge a few steps from whom it is aimed at, on ground", () => {
  for (const m of rings.filter((x) => x.zone.gap)) {
    const z = m.zone, gap = biteOf(z), lo = Math.min(z.r0, z.r1), hi = Math.max(z.r0, z.r1);
    for (let r = Math.max(lo, 10); r <= hi; r += 10) assert.ok(gapHalf(gap, r) * 2 >= Math.PI / 2 - 1e-9, `${m.id} at ${r}`);
    for (let s = 1; s < 40; s++) { const rand = rng(s), d = 30 + rand() * (hi - 30), ang = rand() * 6 - 3, at = biteAt(z, gap, { ang, d }, rand); const off = Math.abs(Math.atan2(Math.sin(at - ang), Math.cos(at - ang))) - gapHalf(gap, d); assert.ok(off <= (RING.edge[1] * Math.PI) / 180 + 1e-9, `${m.id}: ${off}`); }
  }
  const z = { r0: 24, r1: 150 }; // (a wall on one side: it opens on the other)
  for (let s = 1; s < 20; s++) assert.ok(biteAt(z, biteOf(z), { ang: 0, d: 100 }, rng(s), { ok: (x, y) => y < 0 }) < 0);
});
test("a wave under a jump: in the air, just down again, or pressed a moment after it came; else it strikes, once", () => {
  assert.equal(meets({}, 1, { touch: false, up: true, down: Infinity }), null);
  assert.equal(meets({}, 1, { touch: true, up: true, down: Infinity }), "over");
  assert.equal(meets({ first: true }, 1, { touch: true, up: false, down: 0.14 }), "over");
  const z = { first: true }; assert.equal(meets(z, 1, { touch: true, up: false, down: 9 }), "wait"); assert.equal(meets(z, 1.05, { touch: false, up: true, down: 9 }), "over"); assert.equal(meets(z, 2, { touch: true, up: false, down: 9 }), "over");
  const y = { first: true }; meets(y, 1, { touch: true, up: false, down: 9 }); assert.equal(meets(y, 1.2, { touch: false, up: false, down: 9 }), "hit");
  assert.equal(arrives({ r0: 10, r1: 110, warn: 1, t: 0 }, 69, 1), 1.5); assert.equal(arrives({ r0: 10, r1: 110, warn: 1, t: 0 }, 130, 1), null);
  assert.ok(rollOf({ r0: 20, r1: 170 }) > 1.1 && rollOf({ r0: 8, r1: 40 }) === 0.8);
});
test("0.35 s late, give or take 0.1: the first ring of a fight is always jumped, later ones about 8 or 9 in 10; tapping without looking is caught; and with no jump at all 8 of 10 with an open side walked out of", () => {
  for (const id of [...WAVES, "flare", "crystal_ring"]) assert.ok(measure(id, "jump", 20, true).past >= 0.95, id);
  for (const id of ["kui_ring", "thunder_ring", "mumble_wave"]) { const late = measure(id, "jump", 60).past, taps = measure(id, "mash", 60).past; assert.ok(late >= 0.75, `${id} ${late}`); assert.ok(taps <= 0.65, `${id} ${taps}`); }
  for (const id of [...WAVES, "chain_sweep", "flare", "thicket_ring", "babble_wave", "bottle_undertow"]) assert.ok(measure(id, "walk0", 20).past >= 0.8, id);
});
