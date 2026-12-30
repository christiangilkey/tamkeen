// Every look an Adventure area has comes up (prototype adv_looks). A run's area seeds are always a multiple of 8, so an
// area with two looks only ever wore the first one. Off, that stays exactly as it was.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as AR from "../../web/js/game/advareas.js";
import { lookOf } from "../../web/js/game/advlight.js";
import { walkField } from "../../web/js/game/advworld.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";

const day = (id) => AR.AREAS[id].variants.filter((v) => !v.loop);
/** The seeds real runs give their first, second, third and fourth areas. */
const runSeeds = (n) => { const out = []; for (let s = 1; s <= n; s++) for (let c = 0; c < 4; c++) out.push(A.areaSeed({ seed: Math.imul(s, 2654435761) >>> 0, cleared: c, seen: Array(c + 1).fill("shore") })); return out; };
const TWO = Object.keys(AR.AREAS).filter((id) => day(id).length === 2);

test("off for players: the look is picked as it always was, the first of two every time", () => {
  assert.equal(ON.adv_looks, true);
  assert.equal(realRules().looks, false);
  assert.ok(TWO.includes("shore") && TWO.includes("willow"));
  const seeds = runSeeds(50);
  assert.ok(seeds.every((s) => s % 8 === 0));
  for (const id of TWO) for (const s of seeds) { assert.equal(AR.pickVariant(id, s, 0).id, day(id)[0].id); assert.equal(lookOf(id, s, 0).id, day(id)[0].id); }
});

test("on, each look has its turn, about as often as the others, and the light goes by the same one", () => {
  const seeds = runSeeds(300);
  for (const id of Object.keys(AR.AREAS)) {
    const n = {}, all = day(id);
    for (const s of seeds) { const v = AR.pickVariant(id, s, 0, true); n[v.id] = (n[v.id] || 0) + 1; assert.equal(lookOf(id, s, 0, { mixed: true }).id, v.id); }
    if (all.length > 1) for (const v of all) assert.ok(Math.abs(n[v.id] / seeds.length - 1 / all.length) < 0.06, `${id} ${v.id}: ${n[v.id]} of ${seeds.length}`);
    for (const s of seeds.slice(0, 40)) assert.ok(AR.pickVariant(id, s, 1, true).loop || AR.pickVariant(id, s, 1, true).light === "night" || !AR.AREAS[id].variants.some((v) => v.loop || v.light === "night"), `${id}: the deeper loops keep their own looks`);
  }
});

test("the map wears it, the same on any device, and the Waystone can still be walked to in every look", () => {
  const W = { type: "grove", species: "bunny" };
  for (const id of Object.keys(AR.AREAS).filter((x) => day(x).length > 1)) {
    const left = new Set(day(id).map((v) => v.id));
    for (const seed of runSeeds(12)) {
      const make = () => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(7), 3)), cards: 400, ask: null, rand: rng(seed), seed, ...realRules({ looks: true }) });
      const want = AR.pickVariant(id, seed, 0, true).id;
      if (!left.delete(want)) continue; // (one map of each look is enough)
      const a = make();
      if (!AR.AREAS[id].built) { assert.equal(a.map.variant, want); assert.equal(make().map.variant, want); } // (Willow falls' map is never dressed: its looks are its light alone, prototype adv_light)
      const w = a.things.find((t) => t.kind === "waystone");
      if (!w) continue; // (a hidden place)
      const f = walkField(a.map.cols, a.map.rows, (x, y) => a.ground.canStand(a.map, x, y, W), a.inst.starts.me), T = 16, cx = Math.floor(w.x / T), cy = Math.floor(w.y / T);
      let ok = false; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (f[(cy + dy) * a.map.cols + cx + dx] < Infinity) ok = true;
      assert.ok(ok, `${id} ${want}: the Waystone is within a walk`);
    }
    assert.equal(left.size, 0, `${id}: ${[...left]} never came up`);
  }
});
