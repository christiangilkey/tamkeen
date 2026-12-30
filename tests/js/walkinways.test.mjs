// The open ways in and on (prototype walk_in_ways; Chris, 2026-12-30: "I'm standing in this portal and it does absolutely nothing. There's
// not a button"): a tap anywhere on the opening, its button, or a push into it leads in, from where the cards were answered too; never by accident.
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as PL from "../../web/js/game/bossplaces.js";
import * as WAYS from "../../web/js/game/bossplace-ways.js";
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

test("everywhere: an arrow, a light and a button, and a step into it leads in", () => {
  let n = 0;
  for (const area of AREAS) {
    const o = opened(area); if (!o || !o.far) continue; n++;
    AB.step(o.a, DT); const v = AB.view(o.a); assert.deepEqual(v.adv.place.arrow, { x: o.p.mouth.x, y: o.p.mouth.y }, area); assert.ok(v.adv.place.lit, area);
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
/** The way in opened by the cards just answered `at` px before it, and nobody moved since. */
function answered(area, at = [0, 22], seed = 5) {
  const a = make(newStart(area, seed), ON).a, p = a.place; if (!p || p.walks || !PL.STEPS[p.row.enter]) return null;
  a.foes = []; a.points = -1e9; const w = a.things.find((t) => t.kind === "waystone"), m = me(a); a.things = a.things.filter((t) => !["satchel", "big", "vault", "cart", "shrine", "crew"].includes(t.kind) || Math.hypot(t.x - w.x, t.y - w.y) > 120); m.x = w.x + at[0]; m.y = w.y + at[1]; if (a.world) a.world.seen = true;
  AB.openSeal(a, w.id); for (let k = 0, now = 1e6; k < 40 && a.seal; k++) { AB.sealAnswer(a, { remembered: true }, (now += 9000)); if (a.seal && a.seal.got >= a.seal.need) AB.closeSeal(a); }
  for (let k = 0; k < 400 && !(p.state === "open" && p.ready); k++) { a.foes = []; AB.step(a, DT); } steps({ a }, 0.7);
  return p.state === "open" ? { a, p, m, w } : null;
}
const faceOf = (o) => WAYS.faceOf(o.p.row.enter, o.w, o.p.mouth, o.p.breach), goesIn = (o, s = 9) => { for (let k = 0; k < s / DT && o.p.state === "open"; k++) { o.a.foes = []; AB.step(o.a, DT); } return o.p.state !== "open"; };
test("from where the cards were answered: a tap on the middle, the top, the sides or the steps of every opening, a drag into it, and its button lead in", () => {
  let n = 0;
  for (const area of AREAS) for (const at of [[0, 22], [-20, 20], [22, 18]]) {
    if (!answered(area, at)) continue; n++;
    const f = faceOf(answered(area, at)), x = (f.x0 + f.x1) / 2, h = f.y1 - f.y0, w = f.x1 - f.x0;
    for (const [name, q] of Object.entries({ middle: [x, f.y0 + h / 2], top: [x, f.y0 + 4], left: [f.x0 + 3, f.y0 + h * 0.6], right: [f.x0 + w - 3, f.y0 + h * 0.6], steps: [x, f.y1 - 8] })) {
      const o = answered(area, at); AB.input(o.a, { goTo: { x: q[0], y: q[1] } }); assert.ok(goesIn(o), `${area} from ${at}: tapped at its ${name}`);
    }
    const b = answered(area, at); if (!b.p.breach) assert.equal((AB.nearThing(b.a) || {}).kind, "enter", `${area} from ${at}: its button is there at once`);
    if (b.p.breach) Object.assign(b.m, { x: b.p.breach.edge - b.p.breach.side * 14, y: b.p.mouth.y });
    AB.step(b.a, DT); const near = AB.nearThing(b.a); assert.equal(near && near.kind, "enter", `${area}: its button`); assert.ok(b.p.row.way.go, area); AB.usePlaceThing(b.a, near.thing); assert.ok(goesIn(b), `${area} from ${at}: the button`);
    const d = answered(area, at), z = d.p.mouth; if (d.p.breach) Object.assign(d.m, { x: d.p.breach.edge - d.p.breach.side * 14, y: z.y });
    for (let k = 0; k < (d.p.lake && d.p.lake.big ? 420 : 200) && d.p.state === "open"; k++) { const len = Math.hypot(z.x - d.m.x, z.y - d.m.y) || 1; AB.input(d.a, { move: len < 3 && z.to ? z.to : { x: (z.x - d.m.x) / len, y: (z.y - d.m.y) / len } }); d.a.foes = []; AB.step(d.a, DT); }
    assert.notEqual(d.p.state, "open", `${area} from ${at}: dragged in`);
  }
  assert.ok(n >= 30, `${n} ways and spots`);
});
test("an \"in\" is forgotten as soon as one walks elsewhere, and standing in the opening leads nowhere", () => {
  for (const area of AREAS) {
    const o = answered(area); if (!o || o.p.row.enter === "fall" || o.p.breach) continue;
    AB.input(o.a, { goTo: { x: o.p.mouth.x, y: faceOf(o).y0 + 10 } }); AB.input(o.a, { goTo: { x: o.w.x, y: o.w.y + 60 } }); steps(o, 3); assert.equal(o.p.state, "open", area);
    Object.assign(o.m, { x: o.p.mouth.x, y: (o.p.mouth.y1 + o.p.mouth.y2) / 2 }); AB.input(o.a, { goTo: null }); steps(o, 3); assert.equal(o.p.state, "open", `${area}: only stood in`);
  }
});
test("the Lost Steps' arch is solid from every side, shut and open, on foot and in a jump; whoever is behind it is covered", () => {
  let n = 0;
  for (const seed of [3, 5, 8, 13]) for (const open of [false, true]) {
    const fresh = () => { if (open) return answered("steps", [0, 22], seed); const a = make(newStart("steps", seed), ON).a; return { a, p: a.place, m: me(a), w: a.things.find((t) => t.kind === "waystone") }; };
    const o0 = fresh(), tx = Math.floor(o0.w.x / 16), ty = Math.floor((o0.w.y - 6) / 16), shut = new Set(WAYS.ARCH.solid.filter(([dx, dy]) => !(open && dy === 0 && (dx === -1 || dx === 0))).map(([dx, dy]) => `${tx + dx},${ty + dy}`));
    assert.equal(o0.w.sortY, o0.w.y - WAYS.ARCH.sort);
    for (const [fx, fy, mx, my] of [[-8, 34, 0, -1], [-40, 34, 0, -1], [24, 34, 0, -1], [-80, 34, 0, -1], [76, 34, 0, -1], [-80, -46, 0, 1], [76, -46, 0, 1], [-8, -46, 0, 1], [-40, -46, 0, 1], [24, -46, 0, 1], [-124, 0, 1, 0], [124, 0, -1, 0], [-124, -14, 1, 0], [124, -14, -1, 0]]) for (const jump of [false, true]) {
      const o = fresh(); Object.assign(o.m, { x: o.w.x + fx, y: o.w.y + fy }); if (!o.a.ground.canStand(o.a.map, o.m.x, o.m.y, { type: o.m.type, species: o.m.species })) continue; n++;
      AB.input(o.a, { goTo: null, move: { x: mx, y: my } });
      for (let k = 0; k < 60 && o.p.state !== "enter"; k++) { o.a.foes = []; o.a.points = -1e9; if (jump && k % 14 === 3) AB.jump(o.a); AB.step(o.a, DT); const at = `${Math.floor(o.m.x / 16)},${Math.floor(o.m.y / 16)}`; assert.ok(!shut.has(at), `seed ${seed}, ${open ? "open" : "shut"}, from ${fx},${fy}${jump ? " jumping" : ""}: stands in its stone at ${at}`); }
    }
  }
  assert.ok(n > 80, `${n} runs at it`);
});
test("into the arch: to the foot, up its steps, into the mist, about 1.5 to 2.4 s, never a leap", () => {
  for (const at of [[0, 22], [-30, 20], [30, 22], [-8, 34]]) {
    const o = answered("steps", at); o.a.things = o.a.things.filter((t) => t === o.w); AB.usePlaceThing(o.a, o.w.id); if (o.p.state === "open") { if (!AB.nearThing(o.a)) AB.input(o.a, { goTo: { x: o.w.x - 8, y: o.w.y - 40 } }); }
    let x = o.m.x, y = o.m.y, s = 0, far = 0, seen = new Set();
    for (let k = 0; k < 400 && !o.a.over; k++) { o.a.foes = []; AB.step(o.a, DT); far = Math.max(far, Math.hypot(o.m.x - x, o.m.y - y)); x = o.m.x; y = o.m.y; if (o.p.march) { s += DT; seen.add(AB.view(o.a).adv.place ? WAYS.archAt(o.p.march, o.p.t).step : 0); } }
    assert.ok(o.a.over && o.a.won, `from ${at}`); assert.ok(far < 9, `from ${at}: ${far.toFixed(1)} px in one picture`); assert.ok(s > 1.4 && s < 2.5, `${s.toFixed(2)} s`); assert.deepEqual([...seen].sort(), [0, 1, 2, 3, 4]);
  }
});
