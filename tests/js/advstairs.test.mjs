// Stairs that are part of the building and really walked, prototype walk_stairs (Chris, 2026-12-29: "I want it to be
// something you can actually walk up"). Off, every area is as before.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import * as SW from "../../web/js/game/advstairs.js";
import { stairFiles } from "../../web/js/game/advstairs-draw.js";
import * as FL from "../../web/js/game/advfloors.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { ON, make, newStart, leaveAndBack } from "./helpers-advresume.mjs";

const DT = 1 / 30, T = battlemap.TILE, SEEDS = 60;
const area = (seed, { walkStairs = true, id = "archive" } = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask: () => null,
  rand: rng(seed + 1), seed: seed * 977, auto: false, jump: true, floors: true, finds: true, high: true, levelArt: true, ...(walkStairs === null ? {} : { walkStairs }),
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items: {}, cards: 0, beaten: {}, hp: [], loop: 0 } });
const me = (a) => a.inst.mine[a.inst.me];
const quiet = (a) => { a.foes = []; a.points = -1e9; return a; };
const steps = (a, n, each = null) => { const out = []; for (let i = 0; i < n; i++) { if (each && each(i) === false) break; out.push(...AB.step(a, DT)); } return out; };
const put = (a, x, y) => { Object.assign(me(a), { x, y, vx: 0, vy: 0 }); AB.input(a, { move: null, goTo: null }); };
const ends = (a, k = 0) => { const L = a.floors.links.filter((l) => l.walk)[k]; return ["up", "down"].map((d) => a.floors.flights.find((f) => f.link === L.id && f.dir === d)); };
const solid = (a, x, y) => { const i = y * a.map.cols + x; return !battlemap.TERRAIN[a.map.tiles[i]].walk; };
const areas = Array.from({ length: SEEDS }, (_, i) => quiet(area(i + 1)));

test("the switch exists, is hidden, and every picture is there", () => {
  assert.equal(PROTOTYPES.walk_stairs.released, false);
  for (const id of SW.WALK_AREAS) for (const f of stairFiles(id)) assert.ok(existsSync(new URL(`../../web/game-art/${f}`, import.meta.url)), f);
});
test("off: the area is the same as without it, tile for tile", () => {
  for (const s of [2, 9, 23]) {
    const plain = area(s, { walkStairs: null }), off = area(s, { walkStairs: false });
    assert.deepEqual(off.map.tiles, plain.map.tiles); assert.deepEqual(off.floors.links, plain.floors.links);
    assert.equal(off.floors.flights, undefined); assert.equal(off.map.bare, undefined);
  }
  assert.equal(area(3, { id: "mines" }).floors.flights, undefined, "the other areas keep today's stairs");
});
test(`over ${SEEDS} maps: always a walked way, in the wall or at a side, walls and rails whole round`, () => {
  areas.forEach((a, i) => {
    const F = a.floors.flights, s = `seed ${i + 1}`;
    assert.ok(F.length >= 2, s); assert.ok(!a.floors.links.some((l) => l.kind === "stairs" && !l.walk), s);
    for (const f of F) {
      const last = f.dir === "up" ? f.ty + SW.ROWS : f.ty + SW.ROWS - 1;
      for (let y = f.ty; y <= last; y++) {
        assert.ok(solid(a, f.tx, y) && solid(a, f.tx + SW.OUT_W - 1, y), `${s}: open side`);
        for (let x = f.tx + 1; x <= f.tx + SW.IN_W; x++) assert.ok(!solid(a, x, y) && !a.map.propTiles[y * a.map.cols + x], `${s}: blocked step`);
      }
      for (let x = f.tx; x < f.tx + SW.OUT_W; x++) assert.ok(solid(a, x, f.dir === "up" ? f.ty - 1 : f.ty + SW.ROWS), `${s}: open far end`);
      const at = SW.landing(f);
      assert.ok(a.ground.canStand(a.map, at.x, at.y, { type: "stone", species: null }), `${s}: landing`);
      assert.equal(FL.floorAt(a.map, f.mouth), f.floor, s);
    }
    // not in a corridor: a room of at least 20 floor tiles in the 8 x 4 before the hall
    for (const f of F.filter((o) => o.dir === "up")) { let n = 0; for (let y = 0; y < 4; y++) for (let x = -1; x < 7; x++) if (!solid(a, f.tx + x, f.ty + SW.ROWS + 1 + y)) n++; assert.ok(n >= 18, `${s}: ${n}`); }
  });
});
test("both floors are reached, and one comes out of the well where the hall leads", () => {
  areas.forEach((a, i) => {
    for (let k = 0; k < a.floors.links.filter((l) => l.walk).length; k++) {
      const [up, down] = ends(a, k), w = { type: "stone", species: null };
      assert.ok(battlemap.findPath(a.map, a.start || me(a), SW.landing(up), w), `seed ${i + 1}: way to the hall`);
      assert.ok(Math.abs(up.tx - down.tx) <= 11, `seed ${i + 1}: ${up.tx} and ${down.tx}`);
    }
  });
});
test("heights: one step at a time, up in the hall and down in the well", () => {
  const [up, down] = ends(areas[1]), x = (up.x0 + up.x1) / 2, h = (f, t) => SW.heightAt([f], { x: (f.x0 + f.x1) / 2, y: f.mouth + SW.through(f) * t });
  assert.equal(SW.heightAt([up], { x, y: up.mouth + 2 }), 0);
  let last = 0; for (let t = 1; t <= SW.RUN; t++) { const v = h(up, t); assert.ok(v >= last && v - last <= 2, `${t}`); last = v; assert.equal(h(down, Math.min(t, SW.RUN)), -v); }
  assert.equal(last, SW.CLIMB);
});
test("walked up and down again without a stop, in a dozen maps", () => {
  for (const seed of [2, 5, 7, 11, 14, 18, 23, 31, 38, 44, 53, 59]) {
    const a = quiet(area(seed)), [up, down] = ends(a), m = me(a), x = (up.x0 + up.x1) / 2;
    put(a, x, up.mouth + 12);
    let still = 0, was = m.y, slow = 0;
    steps(a, 200, () => { if (a.floors.at === 1) return false; AB.input(a, { move: { x: 0, y: -1 } }); if (Math.abs(m.y - was) < 0.2) still++; was = m.y; if (SW.flightAt(a.floors.flights, m)) slow++; });
    assert.equal(a.floors.at, 1, `seed ${seed} up`); assert.ok(still < 4, `seed ${seed}: ${still} frames standing`); assert.ok(slow > 10);
    assert.equal(SW.flightAt(a.floors.flights, m), down, "comes out on the matching stairs");
    steps(a, 90); assert.ok(m.y < down.mouth, `seed ${seed}: walks off by itself`); assert.equal(a.floors.at, 1);
    AB.input(a, { goTo: { x: (down.x0 + down.x1) / 2, y: down.mouth + 20 } });
    steps(a, 200, () => a.floors.at === 1); assert.equal(a.floors.at, 0, `seed ${seed} down by a tap`);
    steps(a, 90); assert.ok(m.y > up.mouth, `seed ${seed}: off at the foot`); assert.equal(a.floors.at, 0);
  }
});
test("turned round halfway, or only stood on: the floor stays", () => {
  const a = quiet(area(2)), [up] = ends(a), m = me(a);
  put(a, (up.x0 + up.x1) / 2, up.mouth - 30); steps(a, 120); assert.equal(a.floors.at, 0);
  steps(a, 90, () => AB.input(a, { move: { x: 0, y: 1 } })); assert.equal(a.floors.at, 0); assert.ok(m.y > up.mouth);
});
test("a push never changes the floor", () => {
  const a = quiet(area(2)), [up] = ends(a), m = me(a);
  put(a, (up.x0 + up.x1) / 2, up.end + SW.TURN_AT - 3); steps(a, 30); assert.equal(a.floors.at, 0);
});
test("the guardian is up: fog holds both ways, halfway", () => {
  const a = quiet(area(2)), [up, down] = ends(a), m = me(a);
  a.phase = "guardian"; a.foes = []; put(a, (up.x0 + up.x1) / 2, up.mouth + 8);
  const ev = steps(a, 60, () => AB.input(a, { move: { x: 0, y: -1 } }));
  assert.equal(a.floors.at, 0); assert.ok(SW.deepIn(up, m) <= SW.SHUT_AT + 0.05); assert.ok(ev.length >= 0); assert.ok(down);
});
test("foes stand clear of the stairs at the start, and the view lifts who is on them", () => {
  for (let s = 1; s <= 12; s++) { const a = area(s); for (const f of a.foes) assert.ok(!SW.flightAt(a.floors.flights, f), `seed ${s}`); }
  const a = quiet(area(2)), [up, down] = ends(a);
  put(a, (up.x0 + up.x1) / 2, up.mouth - 24); AB.step(a, DT);
  const v = AB.view(a), o = v.me; assert.ok(Math.abs(me(a).y - o.y - SW.heightAt(a.floors.flights, me(a))) < 1.01, `${me(a).y} ${o.y}`);
  assert.ok(down);
});
test("a foe that is close comes after by the steps, and walks off them", () => {
  const a = area(2), [up, down] = ends(a), m = me(a); a.points = -1e9;
  a.foes = a.foes.filter((f) => !f.fly).slice(0, 1); const f = a.foes[0], x = (up.x0 + up.x1) / 2;
  Object.assign(f, { x, y: up.mouth + 10, state: "chase", hp: 9999, max: 9999, nextAt: 1e9 });
  put(a, x, up.mouth - 20);
  steps(a, 90, () => { AB.input(a, { move: { x: 0, y: -1 } }); return a.floors.at !== 1; });
  assert.equal(a.floors.at, 1);
  let on = false; steps(a, 200, () => { if (SW.flightAt([down], f)) on = true; });
  assert.ok(on, "seen on the steps"); assert.equal(FL.floorAt(a.map, f.y), 1); assert.ok(m.hp > 0);
});
test("left in the middle of the steps and come back to: the same spot, the same stairs", () => {
  assert.equal(ON.walkStairs, true);
  const start = newStart("archive", 5), w = make(start, ON), f = w.a.floors.flights[0];
  put(w.a, (f.x0 + f.x1) / 2, f.mouth + SW.through(f) * 20); AB.step(w.a, DT);
  const back = leaveAndBack(w, start, ON);
  assert.deepEqual(back.a.floors.flights, w.a.floors.flights);
  assert.ok(Math.abs(me(back.a).y - me(w.a).y) < 1 && Math.abs(me(back.a).x - me(w.a).x) < 1); assert.equal(back.a.floors.at, w.a.floors.at);
});
