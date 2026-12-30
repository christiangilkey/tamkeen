// The hidden places without a boss (bossplaces.js CALM, prototype adv_boss_places): what stands there instead of the Waystone takes
// the same cards, opens, waits, and whoever steps in is on the way on: the area ends as it always did there.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as PL from "../../web/js/game/bossplaces.js";
import * as SD from "../../web/js/game/advsealed.js";
import { AREAS } from "../../web/js/game/advareas.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { device, newStart, json } from "./helpers-return.mjs";

const DT = 1 / 30, W = { type: "grove", species: null }, IDS = Object.keys(PL.CALM);
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const make = (area, seed, o = {}) => { const rand = rng(seed); return AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, places: true, levelArt: true, floors: true, jump: true, bossesNew: true, bossIdeas: true, ...o }); };
const me = (a) => a.inst.mine[a.inst.me], way = (a) => a.things.find((t) => t.kind === "waystone");
const run = (a, s, out = []) => { for (let t = 0; t < s - 1e-9; t += DT) out.push(...AB.step(a, DT)); return out; };
let clock = Date.now() + 1e5;
function cards(a) {
  const w = way(a); Object.assign(me(a), { x: w.x, y: w.y + 26, vx: 0, vy: 0 }); assert.ok(AB.openSeal(a, w.id).ok);
  for (let k = 0; k < A.WAYSTONE_CARDS; k++) AB.sealAnswer(a, { remembered: k % 2 > 0 }, (clock += 9000));
  AB.closeSeal(a);
}
const open = (a) => { cards(a); for (let k = 0; k < 200 && !a.place.ready; k++) AB.step(a, DT); a.things = a.things.filter((t) => t.kind === "waystone"); return a; };

test("only hidden places have one, each with an area and an entrance of its own; off, the Waystone is as ever", () => {
  for (const [id, r] of Object.entries(PL.CALM)) {
    assert.ok(AREAS[id] && r.area === id && PL.STEPS[r.enter] && !PL.PLACES[id]);
    const off = make(id, 3, { places: false }); assert.equal(off.place, undefined); cards(off); run(off, 0.1); assert.ok(off.over && off.won, "the stone opens the road at once");
  }
});
for (const id of IDS) {
  test(`${id}: 120 maps: the way on can be reached, stands on clear ground and cuts nothing off`, () => {
    let shut = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const a = make(id, seed * 7919), w = way(a), T = 16, off = make(id, seed * 7919, { places: false });
      const got = (b) => SD.reachable(b.map.cols, b.map.rows, T, (x, y) => b.ground.canStand(b.map, x, y, W), b.inst.starts.me), r = got(a);
      assert.ok(a.place && a.place.slim, `${seed}`); assert.equal(w.need, way(off).need); assert.equal(w.way, PL.CALM[id].way.look);
      assert.ok(r[Math.floor((w.y + 18) / T) * a.map.cols + Math.floor(w.x / T)], `${seed}: its front`); if (a.place.shut) shut++;
      const n = (l) => l.reduce((k, v) => k + v, 0); assert.ok(n(got(off)) - n(r) < 40, `${seed}: ${n(got(off)) - n(r)}`);
      assert.ok(!(a.map.props || []).some((q) => q.adv === PL.CALM[id].way.clear), "never two of it");
    }
    assert.ok(shut >= 114, `${shut} of 120 stand solid`);
  });
  test(`${id}: opens with the last card and waits; in by the button, by the stick and by a tap; then the area ends, won`, () => {
    for (const seed of [2, 5, 9]) for (const by of ["button", "stick", "tap"]) {
      const a = open(make(id, seed)), z = a.place.mouth; assert.equal(a.over, false); assert.equal(a.place.state, "open");
      Object.assign(me(a), { x: z.x, y: z.y2 + 24 }); run(a, 8); assert.equal(a.place.state, "open", "it waits"); assert.equal(AB.view(a).adv.near.kind, "enter");
      const ev = [];
      if (by === "button") ev.push(...AB.usePlaceThing(a, way(a).id)); else for (let k = 0; k < 200 && a.place.state === "open"; k++) { AB.input(a, by === "stick" ? { move: { x: 0, y: -1 } } : k ? {} : { goTo: { x: z.x, y: z.y } }); ev.push(...AB.step(a, DT)); }
      if (by === "button") for (let k = 0; k < 90 && a.place.state === "open"; k++) ev.push(...AB.step(a, DT));
      assert.equal(a.place.state, "enter", by); AB.view(a); run(a, 0.8, ev); assert.equal(a.over, false); run(a, 2.4, ev);
      assert.ok(a.over && AB.result(a).won); assert.equal(ev.filter((e) => e.kind === "over" || e.kind === "end").length <= 1, true); assert.ok(!ev.some((e) => e.kind === "guardian")); AB.view(a);
    }
  });
  test(`${id}: seen before, any press skips it; leaving on the way keeps the area as it is`, () => {
    const a = open(make(id, 4)); a.place.seen = true; PL.stepIn(a, []); run(a, 0.1); assert.equal(a.over, false); assert.ok(PL.skip(a)); run(a, 2 * DT); assert.ok(a.over && AB.result(a).won);
  });
  test(`${id}: left with the way on open, one comes back beside it, on the same map and on one made afresh`, () => {
    for (const afresh of [false, true]) {
      const d = device({ advRun: A.endedRun() }).open(newStart(id, 91, { letters: 60 })); assert.ok(d.a.place, id); cards(d.a);
      for (let k = 0; k < 60; k++) { d.keep.heard(AB.step(d.a, DT)); d.keep.tick(); }
      d.keep.stop(); const g = json(d.game); assert.equal(g.advRun.mid.door, id); assert.equal(PL.rowOf(id), PL.rowIn(id)); if (afresh) g.advRun.mid.print = "1.1";
      const e = device(g).goOn(); assert.equal(e.a.place.state, "open", String(afresh)); assert.ok(PL.openNow(e.a)); assert.ok(Math.hypot(me(e.a).x - e.a.place.mouth.x, me(e.a).y - e.a.place.mouth.y) < 140);
    }
  });
}
