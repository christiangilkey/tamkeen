// The great ways in (prototype grand_ways): the willow and the arch stand whole and clear on every map, one goes up their steps getting
// smaller, and a run left before them comes back to them.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as PL from "../../web/js/game/bossplaces.js";
import { GRAND, LANES, VOLCANO, laneOf } from "../../web/js/game/bossplace-grand.js";
import { HILL, PICS, STONES, upInto } from "../../web/js/game/bossplace-grand-draw.js";
import { artSwitches } from "../../web/js/game/artgate.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";

const DT = 1 / 30, T = 16, W = { type: "grove", species: null };
const ON = { ...realRules(), places: true, walkIn: true, bossIdeas: true, bossesNew: true, floors: true, levelArt: true, minibosses: true, wagon: true, big: true, jump: true, grand: true };
const make = (id, seed, more = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask: null, rand: rng(seed), seed, v2: true, roads: () => [], ...ON, ...more });
const me = (a) => a.inst.mine[a.inst.me], way = (a) => a.things.find((t) => t.kind === "waystone"), HOME = { willow: "big_willow", mistmere: "big_arch", fort: "big_keep", dungeon: "big_gate" };
const run = (a, s, out = []) => { for (let t = 0; t < s - 1e-9; t += DT) { for (const f of a.inst.mine) f.hp = f.max; out.push(...AB.step(a, DT)); } return out; };

test("on many maps nothing stands in the picture's foot or on the ground before it, and it is solid", () => {
  let old = 0; for (const [area, look] of Object.entries(HOME)) for (let seed = 1; seed <= 30; seed++) {
    const a = make(area, seed * 131), w = way(a), tx = Math.floor(w.x / T), ty = Math.floor((w.y - 6) / T), at = `${area} ${seed * 131}`; if (area === "dungeon" && w.way !== look) { old++; continue; } assert.equal(w.way, look, at);
    const [half, up] = a.place.row.way.room, near = a.map.props.filter((q) => q.x + (q.w || 1) > tx - half && q.x <= tx + half && q.y >= ty - up && q.y <= ty + 2); assert.deepEqual(near.map((q) => q.id || q.adv), [], at);
    for (const t of a.things) if (t !== w && t.kind !== "satchel") assert.ok(!(Math.abs(t.x - w.x) < (area === "dungeon" && t.y > w.y ? 56 : (half + 0.5) * T) && t.y > w.y - up * T && t.y < w.y + 40), `${at}: ${t.kind}`);
    for (const [dx, dy] of a.place.row.way.solid) assert.ok(!a.ground.canStand(a.map, (tx + dx) * T + 8, (ty + dy) * T + 8, W), `${at}: solid at ${dx},${dy}`);
    for (const s of w.stones || []) assert.ok(Math.abs(s.x - w.x) >= 100, `${at}: a stone too near`);
  }
  assert.ok(old <= 3, `${old} dungeons with no wall for the gate: the stair, as ever`);
});
test("the cards open it, a tap high up on it walks up its steps, smaller with each, and to the boss", () => {
  for (const area of Object.keys(HOME)) for (const seed of [7, 8]) {
    const a = make(area, seed), w = way(a); a.foes = a.foes.filter((f) => f.show && f.show.asleep); a.points = -1e9; Object.assign(me(a), { x: w.x, y: w.y + 18 });
    assert.ok(AB.openSeal(a, w.id).ok); let now = Date.now(); for (let k = 0; k < 40 && !w.awake; k++) AB.sealAnswer(a, { remembered: true }, (now += 9000)); AB.closeSeal(a); run(a, 2.2); assert.ok(PL.openNow(a), area);
    const face = GRAND[a.place.boss].tall; AB.input(a, { goTo: { x: w.x + 6, y: w.y - face + 20 } }); let least = 1, top = 1e9, faded = 1;
    for (let k = 0; k < 200 && a.place.state !== "arena"; k++) { AB.step(a, DT); const v = AB.view(a), q = v.adv.place && upInto(v.adv.place, v.me); if (q) { least = Math.min(least, q.shrink.k); faded = Math.min(faded, q.shrink.a); top = Math.min(top, q.y); assert.ok(Math.abs(q.x - w.x) < 60); } }
    assert.equal(a.place.state, "arena", area); const l = laneOf(a.place.row.enter, w); assert.ok(top <= l.top + 3 && least < 0.96 && least >= 0.55 && faded < 0.2, `${area}: ${top - w.y} ${least} ${faded}`);
  }
});
test("the volcano: on every map, solid but for its stair, which one walks up over the cooled lava, smaller and slower, into its mouth", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const a = make("ember", seed * 7919), w = way(a), l = a.place.lake, at = `ember ${seed * 7919}`; assert.ok(l && l.big, at); const tx = Math.floor(w.x / T), ty = Math.floor((w.y - 6) / T);
    for (const [k, [x0, x1]] of VOLCANO.solid.entries()) for (let x = x0; x <= x1; x++) assert.ok(!a.ground.canStand(a.map, (tx + x) * T + 8, (ty - VOLCANO.bridge - 1 - k) * T + 8, W), `${at}: ${x},${k}`);
    for (const t of [...a.things, ...a.foes]) if (t !== w && !t.guardian) assert.ok(!(Math.abs(t.x - w.x) < 60 && t.y < l.foot && t.y > l.foot - 170), `${at}: ${t.kind || t.id} on it`);
  }
  for (const seed of [7, 8, 9]) {
    const a = make("ember", seed), w = way(a), l = a.place.lake; a.foes = a.foes.filter((f) => f.show && f.show.asleep); a.points = -1e9; Object.assign(me(a), { x: w.x, y: w.y + 18 });
    assert.ok(AB.openSeal(a, w.id).ok); let now = Date.now(); for (let k = 0; k < 40 && !w.awake; k++) AB.sealAnswer(a, { remembered: true }, (now += 9000)); AB.closeSeal(a); run(a, 1.5); assert.ok(PL.openNow(a));
    AB.input(a, { goTo: { x: w.x + 4, y: l.foot - 90 } }); const sizes = new Set(); let walked = 0; for (let k = 0; k < 400 && a.place.state === "open"; k++) { AB.step(a, DT); a.foes = a.foes.filter((f) => f.guardian); const q = AB.view(a).me; if (q.shrink) sizes.add(q.shrink.k); if (q.y < l.foot) walked += DT; }
    assert.equal(a.place.state, "enter", `seed ${seed}: ${Math.round(me(a).x - w.x)},${Math.round(me(a).y - l.foot)}`); assert.ok(sizes.size >= 6 && walked > 0.8 && walked < 4, `${sizes.size} ${walked}`); run(a, 5); assert.equal(a.place.state, "arena");
  }
  assert.ok(!make("ember", 7, { grand: false }).place.lake.big);
});
test("its pictures are there, as large as said, and wait for the switch; off, everything is as it was", () => {
  const size = (f) => { const b = fs.readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  for (const a of Object.values(PICS)) { assert.deepEqual(size(a.shut), [a.w, a.h]); assert.deepEqual(size(a.open), [a.w, a.h]); const more = a.light || a.torches || a.water; if (a.bars) assert.deepEqual(size(a.bars.file), [a.bars.w, a.bars.h]); assert.deepEqual(size(more.file), [more.w * more.n, more.h]); for (const f of [a.shut, a.open, more.file]) assert.deepEqual(artSwitches(f), ["grand_ways"]); }
  assert.deepEqual([size(HILL.file), size(HILL.fire), size(HILL.smoke)], [[256, 192], [1024, 192], [192, 32]]); for (const f of Object.values(HILL)) assert.deepEqual(artSwitches(f), ["grand_ways"]);
  for (const s of STONES) assert.deepEqual(size(s.file), [s.w, s.h]);
  assert.equal(Object.keys(LANES).length, 4); assert.equal(way(make("dungeon", 7, { grand: false })).way, "stair"); assert.equal(way(make("fort", 7, { grand: false })).way, "fort_gate"); assert.equal(way(make("willow", 7, { grand: false })).way, "calling_trees"); assert.equal(way(make("mistmere", 7, { grand: false })).way, "half_arch");
});

test("what a run's line says to find is what stands there: the sunken gate, the keep; the old stair on a map without room for the gate, and in a saved run's line too", () => {
  let old = 0, gate = 0; for (let seed = 1; seed <= 60; seed++) { const a = make("dungeon", seed * 131), w = a.place.row.way; if (way(a).way === "big_gate") { gate++; assert.deepEqual([w.find, w.line], ["Find the sunken gate", "The gate {0}/{1}"]); } else { old++; assert.deepEqual([w.find, w.line], ["Find the whispering stair", "The stair {0}/{1}"]); } }
  assert.ok(gate > old); assert.equal(make("fort", 131).place.row.way.find, "Find the keep"); assert.equal(make("fort", 131, { grand: false }).place.row.way.find, "Find the yard gate");
  assert.equal(PL.rowSaid("dungeon", { grand: true }).way.find, "Find the sunken gate"); for (const o of [{}, { grand: true, plain: true }]) assert.equal(PL.rowSaid("dungeon", o).way.find, "Find the whispering stair");
  assert.equal(PL.rowSaid("market", { grand: true }).way.find, "Find Hollin's wagon"); assert.equal(PL.rowSaid("shore", { grand: true }), PL.rowIn("shore")); assert.equal(PL.rowSaid("nowhere", { grand: true }), null);
});

test("the fort's doors are pulled open and close behind one, and the sunken gate's steps go up; the old ways in keep their words", () => {
  const w = (id, more) => make(id, 131, more).place.row.way, keep = w("fort"), old = w("fort", { grand: false });
  assert.deepEqual([keep.wake, keep.open, keep.woke], ["Pull the doors open · {0} cards", "The doors are open.", "The doors are closing. Run!"]); assert.deepEqual([old.open, old.woke], ["The gate is up.", "The gate is slipping. Run!"]);
  for (const k of ["title", "wake", "wake1", "shield", "shield1", "open", "woke", "tell", "tellChests"]) assert.doesNotMatch(keep[k], /gate|rope|wind/i, k);
  assert.equal(PL.rowSaid("dungeon", { grand: true }).way.woke, "Up the steps. Quietly!"); assert.equal(PL.rowSaid("dungeon").way.woke, "Down the stair. Quietly!");
});
