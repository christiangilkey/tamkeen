// How far a boss's way in lies from the start, on every zone's maps (web/js/game/bossplace-far.js; Chris, 2026-12-30: "I spawned
// really close to it, so I found it immediately, and I skipped the entire level").
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import { FOES } from "../../web/js/game/advfoes.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { FARAWAY, walks } from "../../web/js/game/bossplace-far.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";

const T = 16, W = { type: "grove", species: null }, SCREEN = 330;
const ON = { ...realRules(), places: true, walkIn: true, bossIdeas: true, bossesNew: true, floors: true, levelArt: true, minibosses: true, wagon: true, big: true };
const area = (id, seed) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask: null, rand: rng(seed), seed, v2: true, roads: () => [], ...ON });
const ZONES = ["fort", "archive", "dungeon", "storm", "pass", "mines", "willow", "ember", "mistmere", "grotto", "shore", "wells"], SMALL = ["market", "steps"];
function walkOf(a) {
  const w = a.things.find((t) => t.kind === "waystone"), F = walks(a, Math.floor(a.place.h0 / T), W), tx = Math.floor(w.x / T), ty = Math.floor(w.y / T); let d = Infinity;
  for (let y = ty - 2; y <= ty + 4; y++) for (let x = tx - 3; x <= tx + 3; x++) d = Math.min(d, F.far(x, y));
  return { w, d, longest: F.longest };
}
test("no way in is found within a screen of the start, and in the middle it's more than two away", () => {
  for (const id of [...ZONES, ...SMALL]) {
    const all = []; for (let s = 1; s <= 12; s++) { const a = area(id, s * 7919); assert.ok(a.place, id); const { d } = walkOf(a); if (d < Infinity) all.push(d); }
    assert.ok(all.length >= 11, `${id}: one can walk there`); all.sort((p, q) => p - q);
    assert.ok(all[SMALL.includes(id) ? 1 : 0] > SCREEN * 0.9, `${id}: ${Math.round(all[0])}`); assert.ok(all[Math.floor(all.length / 2)] > (SMALL.includes(id) ? SCREEN * 1.3 : SCREEN * 2), `${id}: ${Math.round(all[Math.floor(all.length / 2)])}`);
  }
});
test("the same map every time; the creature stands on its start; nobody on top of it; no mini boss's lair beside the way in", () => {
  for (const id of ZONES) for (const s of [3, 8]) {
    const a = area(id, s * 7919), b = area(id, s * 7919), me = a.inst.mine[a.inst.me], at = a.inst.starts.me, look = (q) => JSON.stringify([q.inst.starts.me, q.things.map((t) => [t.kind, t.x, t.y]), q.foes.map((f) => [f.kind, f.x, f.y])]);
    assert.equal(look(a), look(b), id); assert.ok(Math.hypot(me.x - at.x, me.y - at.y) < 40 && a.ground.canStand(a.map, me.x, me.y, W), id);
    assert.ok(a.foes.every((f) => Math.hypot(f.x - at.x, f.y - at.y) > 90), `${id}: nobody beside the start`);
    const { w } = walkOf(a); if (w.way !== "bell" && id !== "wells") for (const f of a.foes) if (FOES[f.kind].mini) assert.ok(Math.hypot(f.x - w.x, f.y - w.y) > 200, `${id}: ${f.kind}`);
  }
  assert.ok(FARAWAY.least >= 2 * SCREEN);
});
test("nobody is shut in at the start: map 152 of Mistmere began in the middle of a black pond", () => {
  for (const [id, s] of [["mistmere", 152], ["mistmere", 5], ["storm", 5], ["ember", 5]]) {
    const a = area(id, s * 7919), { w, d } = walkOf(a), F = walks(a, Math.floor(a.place.h0 / T), W); assert.ok(d < Infinity && w, `${id} ${s}: a walk to the way in`);
    assert.ok(F.field.reduce((n, v) => n + (v < Infinity ? 1 : 0), 0) > 400, `${id} ${s}: and round about`); assert.ok(a.things.some((t) => t.kind === "satchel" && F.far(Math.floor(t.x / T), Math.floor(t.y / T)) < Infinity), `${id} ${s}: and to a satchel`);
  }
});
test("one never starts beside a mini boss's lair: two screens of walk from it, on a few narrow maps a little less, and always over a screen", () => {
  for (const id of ZONES) {
    const all = [], close = [];
    for (let seed = 1; seed <= 20; seed++) {
      const a = area(id, seed), m = a.inst.mine[a.inst.me], F = walks(a, Math.floor(a.place.h0 / T), W, m);
      for (const f of a.foes) {
        const d = Math.hypot(f.x - m.x, f.y - m.y); if (!f.guardian && d < 200) close.push(`${id} ${seed}: ${f.kind} ${Math.round(d)}`);
        if (!(FOES[f.kind] || {}).mini) continue;
        assert.ok(d >= SCREEN - 1, `${id} ${seed}: ${f.kind} ${Math.round(d)} px off`);
        let w = Infinity; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) w = Math.min(w, F.far(Math.floor(f.x / T) + dx, Math.floor(f.y / T) + dy)); if (w < Infinity) all.push(w);
      }
    }
    assert.deepEqual(close, []); all.sort((p, q) => p - q);
    if (all.length) assert.ok(all[Math.floor(all.length * 0.2)] >= SCREEN * 2 - 90, `${id}: ${all.slice(0, 6).map(Math.round)}`); // (measured to the ground round it: up to 60 px short)
  }
});
