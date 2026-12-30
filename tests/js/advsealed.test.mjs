// Adventure mode's sealed door in the world (advsealed.js; the owner, 2026-12-12): when the guardian falls with the run's
// sealed door due, the door rises near it, always on ground the player can walk to, with room for its picture; three
// real cards there open it and the area ends through it, or the player walks on to the doors.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as AR from "../../web/js/game/advareas.js";
import * as A from "../../web/js/game/adventure.js";
import * as SD from "../../web/js/game/advsealed.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const newArea = (area, seed, sealed) => { const rand = rng(seed); return AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true, sealed }); };
const GUARDED = AR.AREA_IDS.filter((id) => !AR.AREAS[id].hidden && !AR.AREAS[id].clockStops && AR.AREAS[id].guardian !== null);
let clock = Date.now() + 10000;
const card = (a) => AB.sealAnswer(a, { remembered: true }, (clock += 9000));

/** Wake the Waystone, then fell the guardian at once: the events of its fall. */
function fellGuardian(a) {
  const m = a.inst.mine[a.inst.me], way = a.things.find((t) => t.kind === "waystone");
  Object.assign(m, { x: way.x, y: way.y });
  AB.openSeal(a, way.id);
  for (let k = 0; k < A.WAYSTONE_CARDS; k++) card(a);
  AB.closeSeal(a);
  const g = a.foes.find((f) => f.guardian && !f.leave);
  assert.ok(g, `${a.area}: the guardian came`);
  const ev = [];
  AB.hurtFoe(a, g, g.max * 50, ev);
  return { ev, g };
}

test("doorSpot: only on ground reachable from the player, with room for the door; never on an island across water", () => {
  const cols = 24, rows = 16, tile = 16;
  const water = (tx, ty) => tx >= 12 && tx <= 13; // (a river from top to bottom: the east half is across it)
  const stand = (x, y) => !water(Math.floor(x / tile), Math.floor(y / tile));
  const near = { x: 16 * tile, y: 8 * tile }; // (the guardian fell on the far side)
  const at = SD.doorSpot({ cols, rows, tile, stand, starts: [{ x: 3 * tile, y: 8 * tile }], near });
  assert.ok(at, "a spot on the player's side");
  assert.ok(at.x < 12 * tile, `the door stays on the player's side of the river (${at.x})`);
  const R = SD.reachable(cols, rows, tile, stand, { x: 3 * tile, y: 8 * tile });
  const tx = Math.floor(at.x / tile), ty = Math.floor(at.y / tile);
  for (let y = ty - 2; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) if (y <= ty || x === tx) assert.equal(R[y * cols + x], 1, `tile ${x},${y} reachable`);
  // nothing reachable at all: no door
  assert.equal(SD.doorSpot({ cols, rows, tile, stand: () => false, starts: [{ x: 40, y: 40 }], near }), null);
  // a pocket of ground walled in all round: not reachable from the player, so never used
  const wall = (x, y) => { const X = Math.floor(x / tile), Y = Math.floor(y / tile); return (X === 16 || X === 22) && Y >= 3 && Y <= 12 || (Y === 3 || Y === 12) && X >= 16 && X <= 22; };
  const inPocket = (p) => p.x > 16 * tile && p.x < 22 * tile && p.y > 3 * tile && p.y < 12 * tile;
  const at2 = SD.doorSpot({ cols, rows, tile, stand: (x, y) => !wall(x, y), starts: [{ x: 3 * tile, y: 8 * tile }], near: { x: 19 * tile, y: 8 * tile } });
  assert.ok(at2 && !inPocket(at2), "not inside the walled pocket");
});

test("in every area with a guardian: its fall raises the sealed door on walkable ground the player can reach, and three cards there lead through it", () => {
  for (const id of GUARDED) {
    for (const seed of [3, 8, 21]) {
      const a = newArea(id, seed, { area: "market", cards: 3 });
      const { ev, g } = fellGuardian(a);
      const door = a.things.find((t) => t.kind === "sealed_door");
      assert.ok(door, `${id}/${seed}: the door stands`);
      assert.ok(ev.some((e) => e.kind === "sealed-door"), `${id}/${seed}: told`);
      assert.equal(a.over, false, `${id}/${seed}: the area stays open`);
      assert.ok(a.foes.every((f) => f.leave), `${id}/${seed}: the foes are gone`);
      if (seed === 3) { // (nothing hurts on the way to the door: no foes, no hazard)
        const me0 = a.inst.mine[a.inst.me], hp0 = me0.hp;
        for (let k = 0; k < 60 * 40; k++) AB.step(a, 1 / 60);
        assert.ok(me0.hp >= hp0 && !me0.fainted, `${id}: unhurt while the door stands (${hp0} -> ${me0.hp})`);
        assert.equal(a.over, false, `${id}: still open`);
      }
      assert.ok(Math.hypot(door.x - g.x, door.y - g.y) <= SD.DOOR_NEAR.max, `${id}/${seed}: near where the guardian fell`);
      // room for its picture: 3 x 3 tiles of ground a creature can stand on, and the tile in front
      const T = battlemap.TILE, tx = Math.floor(door.x / T), ty = Math.floor(door.y / T), w = { type: "grove", species: null };
      for (let y = ty - 2; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) if (y <= ty || x === tx) assert.ok(battlemap.canStand(a.map, x * T + 8, y * T + 8, w), `${id}/${seed}: tile ${x},${y} under the door is open ground`);
      // reachable on foot: a path from the player's creature ends at the door
      const m = a.inst.mine[a.inst.me];
      const path = battlemap.findPath(a.map, { x: m.x, y: m.y }, { x: door.x, y: door.y + T }, w);
      assert.ok(path, `${id}/${seed}: a way`);
      const end = path.length ? path[path.length - 1] : m;
      assert.ok(Math.hypot(end.x - door.x, end.y - door.y) < AB.TOUCH_R + T, `${id}/${seed}: the way reaches the door (${Math.round(end.x)},${Math.round(end.y)} vs ${door.x},${door.y})`);
      // walk up to it: three real cards
      Object.assign(m, { x: door.x, y: door.y + 6 });
      const near = AB.nearThing(a);
      assert.equal(near.kind, "sealed");
      assert.equal(near.cards, 3);
      assert.equal(AB.openSeal(a, door.id).ok, true);
      card(a); card(a);
      assert.equal(a.things.find((t) => t.id === door.id).got, 2, "a seal breaks per card");
      const last = card(a);
      assert.ok(last.some((e) => e.kind === "sealed-open"));
      assert.equal(a.over, false, "the door swings open first");
      for (let k = 0; k < 90 && !a.over; k++) AB.step(a, 1 / 60);
      assert.equal(a.over, true);
      assert.equal(a.won, true);
      const r = AB.result(a);
      assert.equal(r.sealed, "market");
      assert.equal(r.sealedShown, true);
    }
  }
});

test("walking on past the sealed door ends the area as before (on to the doors); no door due, the guardian's fall ends it at once", () => {
  const a = newArea("shore", 5, { area: "steps", cards: 3 });
  fellGuardian(a);
  const door = a.things.find((t) => t.kind === "sealed_door");
  const m = a.inst.mine[a.inst.me];
  const far = a.things.find((t) => t.kind !== "sealed_door" && Math.hypot(t.x - door.x, t.y - door.y) > 200) || { x: door.x + 300, y: door.y };
  Object.assign(m, { x: far.x + 60, y: far.y + 60 });
  const near = AB.nearThing(a);
  assert.equal(near && near.kind, "walkon", "away from the door: walk on");
  assert.equal(AB.openSeal(a, 0).ok, false);
  const ev = AB.walkOn(a);
  assert.ok(ev.some((e) => e.kind === "end"));
  const r = AB.result(a);
  assert.equal(r.won, true);
  assert.equal(r.sealed, null);
  assert.equal(r.sealedShown, true, "seen: not offered again this run");

  const b = newArea("shore", 5, null);
  const { ev: ev2 } = fellGuardian(b);
  assert.equal(b.over, true);
  assert.ok(!ev2.some((e) => e.kind === "sealed-door"));
  assert.equal(b.things.some((t) => t.kind === "sealed_door"), false);
  assert.deepEqual(AB.walkOn(b), []);
});

// Every road on standing in the world (the owner's decision 15 B, 2026-12-12): the arches of the next areas, a road
// under fog, a fog portal's road and the sealed door when due all rise where the guardian fell, each on reachable
// ground with room, DOOR_GAP apart so their labels read; the player walks into the one they want.
const ROADS = (here) => AR.AREA_IDS.filter((id) => id !== here && AR.AREAS[id].tier >= 1 && !AR.AREAS[id].hidden);
const roadsOf = (n, here) => Array.from({ length: n }, (_, i) => ROADS(here)[i % ROADS(here).length])
  .map((area, i) => ({ area, word: AR.AREAS[area].word, element: AR.AREAS[area].element, chests: 2, fogged: i === 1, portal: i === 2,
    label: { kind: i === 1 ? "fog" : i === 2 ? "portal" : "arch", title: `road ${i}`, word: false, ar: false, sub: null, element: AR.AREAS[area].element, chests: 2 } }));
const roadArea = (area, seed, n, sealed = null) => {
  const rand = rng(seed);
  let asked = null;
  const a = AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true, sealed,
    roads: (o) => { asked = o; return roadsOf(n, area); } });
  return { a, asked: () => asked };
};

test("every road on rises in the world where the guardian fell: reachable, with room, spaced apart; walking into one ends the area through it", () => {
  const T = battlemap.TILE, w = { type: "grove", species: null };
  for (const id of GUARDED) {
    for (const [seed, n, sealed] of [[3, 2, null], [8, 2, { area: "market", cards: 3, label: { title: "A sealed door" } }], [21, 3, null]]) {
      const { a, asked } = roadArea(id, seed, n, sealed);
      const { ev, g } = fellGuardian(a);
      assert.ok(asked(), `${id}/${seed}: the roads were asked for when the guardian fell`);
      const doors = a.things.filter((t) => t.kind === "road" || t.kind === "sealed_door");
      assert.equal(doors.length, n + (sealed ? 1 : 0), `${id}/${seed}: every road stands`);
      assert.ok(ev.some((e) => e.kind === "roads" && e.sealed === !!sealed), `${id}/${seed}: told`);
      assert.equal(a.over, false, `${id}/${seed}: the area stays open`);
      assert.ok(a.foes.every((f) => f.leave), `${id}/${seed}: the foes are gone`);
      const m = a.inst.mine[a.inst.me];
      for (const d of doors) {
        assert.ok(d.label, `${id}/${seed}: a label over each door`);
        assert.ok(Math.hypot(d.x - g.x, d.y - g.y) <= SD.DOORS_MAX, `${id}/${seed}: near the fall`);
        for (const o of doors) if (o !== d) assert.ok(Math.hypot(o.x - d.x, o.y - d.y) >= SD.DOOR_GAP, `${id}/${seed}: doors apart`);
        const tx = Math.floor(d.x / T), ty = Math.floor(d.y / T);
        for (let y = ty - 2; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) if (y <= ty || x === tx) assert.ok(battlemap.canStand(a.map, x * T + 8, y * T + 8, w), `${id}/${seed}: room at ${x},${y}`);
        const path = battlemap.findPath(a.map, { x: m.x, y: m.y }, { x: d.x, y: d.y + T }, w);
        const end = path && path.length ? path[path.length - 1] : m;
        assert.ok(path && Math.hypot(end.x - d.x, end.y - d.y) < AB.TOUCH_R + T, `${id}/${seed}: a way to the door at ${d.x},${d.y}`);
      }
      // nowhere near a door: no button (no "walk on": the roads are the way on)
      // walk up to the second road and into it
      const pick = doors.find((t) => t.kind === "road" && t.door.fogged) || doors.find((t) => t.kind === "road");
      Object.assign(m, { x: pick.x, y: pick.y + 6 });
      const near = AB.nearThing(a);
      assert.equal(near.kind, "road");
      assert.equal(near.road, pick.door.fogged ? "fog" : "arch");
      assert.equal(AB.openSeal(a, pick.id).ok, false, "no cards for a road");
      const taken = AB.takeRoad(a, pick.id);
      assert.ok(taken.some((e) => e.kind === "road-taken" && e.area === pick.door.area));
      assert.equal(AB.nearThing(a), null, "nothing else once taken");
      assert.equal(a.over, false, "the door takes the player first");
      for (let k = 0; k < 60 && !a.over; k++) AB.step(a, 1 / 60);
      assert.equal(a.over, true);
      const r = AB.result(a);
      assert.equal(r.won, true);
      assert.deepEqual(r.road, { area: pick.door.area, portal: !!pick.door.portal, fogged: !!pick.door.fogged });
      assert.equal(r.roadsLeft, null);
      if (sealed) assert.equal(r.sealedShown, true);
    }
  }
});

test("roads: the sealed door among them still takes three cards; leaving before picking keeps the area won and the same roads for the door screen; no room or no road, it ends at once", () => {
  const { a } = roadArea("ember", 11, 2, { area: "steps", cards: 3, label: { title: "A sealed door" } });
  fellGuardian(a);
  const door = a.things.find((t) => t.kind === "sealed_door");
  const m = a.inst.mine[a.inst.me];
  Object.assign(m, { x: door.x, y: door.y + 6 });
  assert.equal(AB.nearThing(a).kind, "sealed");
  AB.openSeal(a, door.id); card(a); card(a); card(a);
  for (let k = 0; k < 90 && !a.over; k++) AB.step(a, 1 / 60);
  assert.equal(AB.result(a).sealed, "steps");
  assert.equal(AB.result(a).road, null);

  const { a: b } = roadArea("willow", 4, 2);
  fellGuardian(b);
  const m2 = b.inst.mine[b.inst.me];
  Object.assign(m2, { x: m2.x + 1, y: m2.y });
  const left = AB.quit(b);
  assert.ok(left.some((e) => e.kind === "end"));
  const rb = AB.result(b);
  assert.equal(rb.won, true, "the guardian was beaten: leaving now doesn't lose the run");
  assert.equal(rb.road, null);
  assert.deepEqual(rb.roadsLeft.doors.map((d) => d.area), roadsOf(2, "willow").map((d) => d.area), "the same roads for the door screen");

  const { a: c } = roadArea("shore", 6, 40); // (more roads than any ground has room for)
  fellGuardian(c);
  assert.equal(c.over, true);
  assert.equal(c.things.some((t) => t.kind === "road"), false);
  assert.equal(AB.result(c).roadsLeft.doors.length, 40);

  const { a: d } = roadArea("shore", 6, 0); // (the run's last area: no road on)
  fellGuardian(d);
  assert.equal(d.over, true);
  assert.equal(AB.result(d).roadsLeft, null);
});

test("the sealed door asks five (Chris, 2026-12-30); stepped away from in the middle, the cards answered stay counted", () => {
  assert.equal(AR.DOORS.sealedCards, 5);
  const a = newArea("shore", 7919, { area: "market", cards: AR.DOORS.sealedCards }); fellGuardian(a);
  const d = a.things.find((t) => t.kind === "sealed_door"), m = a.inst.mine[a.inst.me], to = () => Object.assign(m, { x: d.x, y: d.y + 10 });
  to(); assert.equal(AB.nearThing(a).cards, 5); assert.ok(AB.openSeal(a, d.id).ok); card(a); AB.sealAnswer(a, { remembered: false }, (clock += 9000)); AB.closeSeal(a);
  assert.equal(d.open, false); Object.assign(m, { x: d.x + 90, y: d.y + 40 }); for (let k = 0; k < 60; k++) AB.step(a, 1 / 30);
  to(); assert.equal(AB.nearThing(a).cards, 3, "right or wrong, two are done"); assert.ok(AB.openSeal(a, d.id).ok); card(a); card(a); assert.equal(d.open, false); card(a); assert.equal(d.open, true); assert.equal(a.sealedTaken, "market");
});
