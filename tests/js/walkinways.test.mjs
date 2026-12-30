// One simply walks into an open way to a boss (prototype walk_in_ways): no button, no sign, its light and an arrow; never by accident.
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as PL from "../../web/js/game/bossplaces.js";
import { AREAS, ON, make, newStart } from "./helpers-advresume.mjs";

const DT = 1 / 30, me = (a) => a.inst.mine[a.inst.me];
/** The area `area` with its way in open and waiting, the creature a little way before it; null where the boss comes by himself or the sea opens. */
function opened(area, how = {}) {
  const a = make(newStart(area, 5), { ...ON, ...how }).a, p = a.place; if (!p || p.walks || !PL.STEPS[p.row.enter]) return null;
  a.foes = []; a.points = -1e9; const w = a.things.find((t) => t.kind === "waystone"), m = me(a); m.x = w.x; m.y = w.y + 22; if (a.world) a.world.seen = true;
  AB.openSeal(a, w.id); for (let k = 0, now = 1e6; k < 40 && a.seal; k++) { AB.sealAnswer(a, { remembered: true }, (now += 9000)); if (a.seal && a.seal.got >= a.seal.need) AB.closeSeal(a); } // (card by card: each one cools a row of the bridge to the crater)
  for (let k = 0; k < 400 && !(p.state === "open" && p.ready); k++) { a.foes = []; AB.step(a, DT); }
  if (p.state !== "open") return null;
  const d = [[0, 60], [0, 48], [40, 40], [-40, 40], [60, 0], [-60, 0]].map(([x, y]) => ({ x: p.mouth.x + x, y: p.mouth.y + y })).find((q) => a.ground.canStand(a.map, q.x, q.y, { type: m.type, species: m.species }));
  if (d) Object.assign(m, d); if (p.guide) Object.assign(m, p.breach ? { x: p.breach.edge - p.breach.side * 20, y: p.mouth.y } : { x: p.mouth.x, y: p.mouth.y + 40 }); AB.input(a, { goTo: null }); if (p.row.enter === "fall") p.broke = true; p.away = true; return { a, p, m, w, far: !!d };
}
const steps = (o, s) => { for (let k = 0; k < s / DT && !o.a.over; k++) { o.a.foes = o.a.foes.filter((f) => f.id === o.a.guardian); AB.step(o.a, DT); } };

test("everywhere: no button, an arrow and a light instead, and a step into it leads in", () => {
  let n = 0;
  for (const area of AREAS) {
    const o = opened(area); if (!o || !o.far) continue; n++;
    AB.step(o.a, DT); const v = AB.view(o.a); assert.ok(!v.adv.near || v.adv.near.kind !== "enter", `${area}: no button`); assert.deepEqual(v.adv.place.arrow, { x: o.p.mouth.x, y: o.p.mouth.y }, area); assert.ok(v.adv.place.lit, area);
    steps(o, 2); assert.equal(o.p.state, "open", `${area}: it waits as long as one likes`);
    AB.input(o.a, { goTo: { x: o.p.mouth.x, y: o.p.mouth.y } }); steps(o, 4); assert.notEqual(o.p.state, "open", `${area}: walked in`);
  }
  assert.ok(n >= 7, `${n} ways in walked`);
});
test("a chest open beside it: nobody goes in, nor in the second after; the next step does", () => {
  const area = AREAS.find((x) => { const o = opened(x); return o && o.far; }), o = opened(area), z = o.p.mouth;
  Object.assign(o.m, { x: z.x, y: z.y }); o.a.picking = { thing: 1 }; steps(o, 1.5); assert.equal(o.p.state, "open"); o.a.picking = null; steps(o, 0.8); assert.equal(o.p.state, "open");
  steps(o, 2); assert.equal(o.p.state, "open", "standing still leads nowhere"); AB.input(o.a, { goTo: { x: z.x, y: z.y - 2 } }); steps(o, 1.5); assert.notEqual(o.p.state, "open");
});
test("off: the button is there as before, and no arrow", () => {
  const area = AREAS.find((x) => { const o = opened(x, { walkIn: false }); return o && o.far; }), o = opened(area, { walkIn: false }); Object.assign(o.m, { x: o.w.x, y: o.w.y + 24 }); AB.step(o.a, DT);
  if (o.p.state === "open") { const v = AB.view(o.a); assert.equal(v.adv.near && v.adv.near.kind, "enter"); assert.equal(v.adv.place.arrow, null); assert.equal(v.adv.place.lit, false); }
});
