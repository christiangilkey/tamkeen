// The great ways in (prototype grand_ways): the willow and the arch stand whole and clear on every map, one goes up their steps getting
// smaller, and a run left before them comes back to them.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as PL from "../../web/js/game/bossplaces.js";
import { GRAND, LANES, laneOf } from "../../web/js/game/bossplace-grand.js";
import { PICS, STONES, upInto } from "../../web/js/game/bossplace-grand-draw.js";
import { artSwitches } from "../../web/js/game/artgate.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";

const DT = 1 / 30, T = 16, W = { type: "grove", species: null };
const ON = { ...realRules(), places: true, walkIn: true, bossIdeas: true, bossesNew: true, floors: true, levelArt: true, minibosses: true, wagon: true, big: true, jump: true, grand: true };
const make = (id, seed, more = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask: null, rand: rng(seed), seed, v2: true, roads: () => [], ...ON, ...more });
const me = (a) => a.inst.mine[a.inst.me], way = (a) => a.things.find((t) => t.kind === "waystone"), HOME = { willow: "big_willow", mistmere: "big_arch" };
const run = (a, s, out = []) => { for (let t = 0; t < s - 1e-9; t += DT) { for (const f of a.inst.mine) f.hp = f.max; out.push(...AB.step(a, DT)); } return out; };

test("on many maps nothing stands in the picture's foot or on the ground before it, and it is solid", () => {
  for (const [area, look] of Object.entries(HOME)) for (let seed = 1; seed <= 40; seed++) {
    const a = make(area, seed * 131), w = way(a), tx = Math.floor(w.x / T), ty = Math.floor((w.y - 6) / T), at = `${area} ${seed * 131}`; assert.equal(w.way, look, at);
    const [half, up] = a.place.row.way.room, near = a.map.props.filter((q) => q.x + (q.w || 1) > tx - half && q.x <= tx + half && q.y >= ty - up && q.y <= ty + 2); assert.deepEqual(near.map((q) => q.id || q.adv), [], at);
    for (const t of a.things) if (t !== w && t.kind !== "satchel") assert.ok(!(Math.abs(t.x - w.x) < (half + 0.5) * T && t.y > w.y - up * T && t.y < w.y + 40), `${at}: ${t.kind}`);
    for (const [dx, dy] of a.place.row.way.solid) assert.ok(!a.ground.canStand(a.map, (tx + dx) * T + 8, (ty + dy) * T + 8, W), `${at}: solid at ${dx},${dy}`);
    for (const s of w.stones || []) assert.ok(Math.abs(s.x - w.x) >= 100, `${at}: a stone too near`);
  }
});
test("the cards open it, a tap high up on it walks up its steps, smaller with each, and to the boss", () => {
  for (const area of Object.keys(HOME)) for (const seed of [7, 8]) {
    const a = make(area, seed), w = way(a); a.foes = a.foes.filter((f) => f.show && f.show.asleep); a.points = -1e9; Object.assign(me(a), { x: w.x, y: w.y + 18 });
    assert.ok(AB.openSeal(a, w.id).ok); let now = Date.now(); for (let k = 0; k < 40 && !w.awake; k++) AB.sealAnswer(a, { remembered: true }, (now += 9000)); AB.closeSeal(a); run(a, 2.2); assert.ok(PL.openNow(a), area);
    const face = GRAND[a.place.boss].tall; AB.input(a, { goTo: { x: w.x + 6, y: w.y - face + 20 } }); let least = 1, top = 1e9, faded = 1;
    for (let k = 0; k < 200 && a.place.state !== "arena"; k++) { AB.step(a, DT); const v = AB.view(a), q = v.adv.place && upInto(v.adv.place, v.me); if (q) { least = Math.min(least, q.shrink.k); faded = Math.min(faded, q.shrink.a); top = Math.min(top, q.y); assert.ok(Math.abs(q.x - w.x) < 60); } }
    assert.equal(a.place.state, "arena", area); const l = laneOf(a.place.row.enter, w); assert.ok(top <= l.top + 3 && least < 0.8 && least >= 0.55 && faded < 0.2, `${area}: ${top - w.y} ${least} ${faded}`);
  }
});
test("its pictures are there, as large as said, and wait for the switch; off, everything is as it was", () => {
  const size = (f) => { const b = fs.readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  for (const a of Object.values(PICS)) { assert.deepEqual(size(a.shut), [a.w, a.h]); assert.deepEqual(size(a.open), [a.w, a.h]); assert.deepEqual(size(a.light.file), [a.light.w * a.light.n, a.light.h]); for (const f of [a.shut, a.open, a.light.file]) assert.deepEqual(artSwitches(f), ["grand_ways"]); }
  for (const s of STONES) assert.deepEqual(size(s.file), [s.w, s.h]);
  assert.equal(Object.keys(LANES).length, 2); assert.equal(way(make("willow", 7, { grand: false })).way, "calling_trees"); assert.equal(way(make("mistmere", 7, { grand: false })).way, "half_arch");
});
