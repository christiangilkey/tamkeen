// Nobody is ever shut in (Chris, 2026-12-30, in a cave of Cíbola: "There's no way to leave this cave right now."): every inside
// place and every other floor of every area is walked out of, on many maps, from every side, the way a finger does it.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as AR from "../../web/js/game/advareas.js";
import * as FL from "../../web/js/game/advfloors.js";
import { leaveAndBack, make as makeRun, newStart, ON } from "./helpers-advresume.mjs";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const make = (area, seed, more = {}) => { const rand = rng(seed); return still(AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true, v2: true, cardMode: true, roles: true, jump: true, floors: true, ...more })); };
const me = (a) => a.inst.mine[a.inst.me];
const still = (a) => { Object.assign(a, { points: -1e12, dirPoints: -1e12, nextLog: 1e9, popUntil: 0 }); a.inst.ai.me = null; return a; };
const CALM = (a) => { a.foes.length = 0; a.zones.length = 0; if (a.pits) a.pits.length = 0; for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; } };
const at = (a) => FL.floorAt(a.map, me(a).y);
/** Puts it at `p`, just come in if `cool`, and does `f(tick)` until it is on another floor than `floor`, or `s` seconds are over. */
function leaves(a, p, floor, f, { s = 9, cool = null, calm = CALM } = {}) {
  AB.input(a, { goTo: null, move: null });
  Object.assign(a.floors, { cool, dwell: 0, coming: null }); a.jump = null;
  Object.assign(me(a), { x: p.x, y: p.y, vx: 0, vy: 0, air: null, dash: null, stun: 0 });
  for (let i = 0; i < s * 30; i++) { calm(a); if (at(a) !== floor) return true; f(i); AB.step(a, 1 / 30); }
  return at(a) !== floor;
}
const SIDES = [[0, -1], [1, -1], [-1, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [0, 1]];
const around = (a, end, r) => SIDES.map(([x, y]) => ({ x: end.x + x * r, y: end.y + y * r })).filter((p) => a.ground.canStand(a.map, p.x, p.y, { type: me(a).type, species: null }) && FL.floorAt(a.map, p.y) === FL.floorAt(a.map, end.y));

test("a cave, a temple: a tap on the light, under it or beside it, a drag down, a jump, all walk out; 40 maps, slow and quick creatures", () => {
  const wrong = [];
  for (let seed = 1; seed <= 40; seed++) {
    const a = make("wells", seed);
    me(a).spd = seed % 3 === 0 ? 4 : seed % 3 === 1 ? 20 : 60; me(a).type = ["grove", "tide", "wing", "stone"][seed % 4];
    for (const l of a.floors.links) {
      const tap = (dx, dy) => (i) => { if (i % 90 === 0) AB.input(a, { goTo: { x: l.down.x + dx, y: l.down.y + dy } }); };
      const ways = { light: tap(0, 16), under: tap(4, 40), beside: tap(-26, 18), far: tap(20, 90), hold: (i) => AB.input(a, { goTo: { x: l.down.x, y: l.down.y + 24 } }), stick: () => AB.input(a, { move: { x: 0, y: 1 } }),
        slant: () => AB.input(a, { move: { x: me(a).x < l.down.x - 2 ? 0.5 : me(a).x > l.down.x + 2 ? -0.5 : 0, y: 0.8 } }), step: tap(0, 0), jumps: (i) => AB.input(a, { move: { x: 0, y: 1 }, ...(i % 25 === 0 ? { jump: true } : {}) }) };
      for (const [way, f] of Object.entries(ways)) {
        if (!leaves(a, l.down, 1, f, { cool: { x: l.down.x, y: l.down.y } })) wrong.push(`${seed} ${l.name} ${way}, just come in`);
        if (way === "stick" || way === "jumps") continue; // (straight down leads there only from over it)
        for (const p of around(a, l.down, 40)) if (!leaves(a, p, 1, f)) wrong.push(`${seed} ${l.name} ${way} from ${Math.round(p.x - l.down.x)},${Math.round(p.y - l.down.y)}`);
      }
    }
  }
  assert.deepEqual(wrong.slice(0, 12), [], `${wrong.length} shut in`);
});

test("every other floor of every area: a tap on its stairs goes back up, from every side, whichever way the stairs are made", () => {
  const areas = AR.AREA_IDS.filter((id) => FL.FLOOR_AREAS[id]), wrong = [];
  assert.ok(areas.length >= 4);
  for (const area of areas) for (const walkStairs of [true, false]) for (let seed = 1; seed <= (walkStairs ? 40 : 12); seed++) { // (as everyone plays them; the old stairs on fewer)
    const a = make(area, seed, { walkStairs });
    me(a).spd = seed % 2 ? 6 : 50;
    const ends = a.floors.links.filter((l) => l.kind === "stairs");
    assert.ok(ends.length, `${area} ${seed}: a second floor without stairs`);
    for (const l of ends) {
      const f = l.walk ? a.floors.flights.find((o) => o.link === l.id && o.floor === 1) : null, end = f ? { x: (f.x0 + f.x1) / 2, y: (f.mouth + f.end) / 2 } : l.down;
      const foot = f ? { x: end.x, y: f.mouth } : end, from = [48, 32, 20, 10].map((r) => around(a, foot, r)).find((q) => q.length) || [];
      if (!from.length) wrong.push(`${area} ${seed}: no way to the stairs`);
      for (const p of from) if (!leaves(a, p, 1, (i) => { if (i % 90 === 0) AB.input(a, { goTo: { x: end.x, y: end.y } }); })) wrong.push(`${area} ${seed} ${walkStairs ? "walked" : "stairs"} from ${Math.round(p.x - end.x)},${Math.round(p.y - end.y)}`);
    }
  }
  assert.deepEqual(wrong.slice(0, 12), [], `${wrong.length} shut in`);
});

test("a run saved inside a cave gets out as it is taken up again; so does one inside while the guardian is up outside", () => {
  const start = newStart("wells", 7), w = makeRun(start, ON);
  still(w.a);
  const l = w.a.floors.links.find((q) => q.name === "west");
  Object.assign(me(w.a), { x: l.down.x, y: l.down.y + 16 }); // (as in Chris's picture: standing in the light)
  const { a } = leaveAndBack(w, start, ON);
  still(a);
  assert.equal(at(a), 1);
  const L = a.floors.links.find((q) => q.name === "west");
  assert.ok(leaves(a, { x: me(a).x, y: me(a).y }, 1, (i) => { if (i === 0) AB.input(a, { goTo: { x: L.down.x, y: L.down.y + 16 } }); }));
  const b = make("wells", 9), q = b.floors.links[1];
  b.phase = "guardian"; b.foes = [{ ...(b.foes[0] || {}), id: 999, guardian: true, kind: "guardian", x: q.up.x, y: q.up.y + 60, hp: 1, max: 1 }]; b.guardian = 999;
  AB.input(b, { goTo: null });
  assert.equal(FL.outAt(b.floors.links, 1, { x: q.down.x, y: q.down.y + 16 }).to, q.up);
  const src = AB.guardianShuts;
  Object.assign(me(b), { x: q.down.x, y: q.down.y + 16 });
  assert.equal(src(b, me(b)), false, "inside, with the guardian outdoors: the way out is open");
  Object.assign(me(b), { x: q.up.x, y: q.up.y });
  assert.equal(src(b, me(b)), true, "on the guardian's own floor it is shut");
});

test("told \"Way out\" once as one comes near it, never as one comes in", () => {
  const a = make("wells", 3), l = a.floors.links.find((q) => q.name === "west"), said = [];
  Object.assign(me(a), { x: l.up.x, y: l.up.y });
  for (let i = 0; i < 60 && at(a) === 0; i++) { CALM(a); said.push(...AB.step(a, 1 / 30)); }
  assert.equal(at(a), 1);
  for (let i = 0; i < 30; i++) { CALM(a); said.push(...AB.step(a, 1 / 30)); }
  assert.equal(said.filter((e) => e.kind === "way-out").length, 0);
  Object.assign(me(a), { x: l.down.x, y: l.down.y - 95 }); CALM(a); AB.step(a, 1 / 30);
  Object.assign(me(a), { x: l.down.x, y: l.down.y - 50 });
  for (let i = 0; i < 30; i++) { CALM(a); said.push(...AB.step(a, 1 / 30)); }
  assert.equal(said.filter((e) => e.kind === "way-out").length, 1);
});
