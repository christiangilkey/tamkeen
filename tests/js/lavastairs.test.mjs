// The way out of the Ifrit's crater (prototype lava_stairs; bossplace-exits.js, bossplace-cool.js, bossplace-stair.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as PL from "../../web/js/game/bossplaces.js";
import * as ST from "../../web/js/game/bossplace-stair.js";
import * as RS from "../../web/js/game/advresume.js";
import { EXITS } from "../../web/js/game/bossplace-exits.js";
import { COLD_S, coolsAt } from "../../web/js/game/bossplace-cool.js";
import { drawStairs, stairFiles } from "../../web/js/game/bossplace-stair-draw.js";
import { reachable } from "../../web/js/game/advsealed.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { walkIn } from "./helpers-places.mjs";

const T = 16, DT = 1 / 30, W = { type: "grove", species: null };
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const OPTS = { places: true, bossesNew: true, bossIdeas: true, jump: true, high: true, finds: true, roles: true, cardMode: true, finish: true, crew: true, levelArt: true, iceStairs: true, lavaStairs: true };
const make = (seed, o = {}, dice = rng(seed)) => AB.newArea({ area: "ember", team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: dice, seed, auto: false, roads: () => [{ area: "market" }, { area: "shore" }], run: { v: 1, seed, level: 1, area: "ember", seen: ["ember"], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 }, ...OPTS, ...o });
const me = (a) => a.inst.mine[a.inst.me], boss = (a) => a.foes.find((f) => f.id === a.guardian && !f.leave);
const run = (a, s, ev = [], each = null) => { for (let t = 0; t < s && !a.over; t += DT) { if (each) each(); ev.push(...AB.step(a, DT)); } return ev; };
let clock = 1e6;
function toFight(a) {
  const w = a.things.find((t) => t.kind === "waystone"), m = me(a); a.foes = [];
  Object.assign(m, { x: w.x, y: w.y + 26 }); a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, {}, (clock += 9000)); a.seal = null;
  walkIn(a); for (let k = 0; k < 400 && a.place.state !== "arena"; k++) AB.step(a, DT);
  assert.equal(a.place.state, "arena");
}
function beat(a, at, mine) {
  const g = boss(a), p = a.place; if (at) Object.assign(g, at); if (mine) Object.assign(me(a), mine);
  const ev = [], fin = a.finish; a.finish = false; for (let k = 0; k < 5 && boss(a); k++) { g.under = false; AB.hurtFoe(a, g, g.max * 90, ev, { self: k > 0 }); } a.finish = fin;
  assert.ok(!boss(a)); assert.equal(p.state, "won"); for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; }
  return ev;
}
const mid = (a) => ({ x: a.place.arena.mid.x, y: a.place.arena.mid.y + a.place.ya * T });
const flood = (a) => { const r = reachable(a.map.cols, a.map.rows, T, (x, y) => a.ground.canStand(a.map, x, y, W), me(a)); return (p) => !!r[Math.floor(p.y / T) * a.map.cols + Math.floor(p.x / T)]; };
const lava = (a) => { let n = 0; for (let i = a.place.ya * a.map.cols; i < (a.place.ya + 30) * a.map.cols; i++) if ((a.map.advTiles || a.map.tiles)[i] === "lava") n++; return n; };

test("wherever he falls: all his lava goes hard, steps stand up to the rim, never on the player, to be reached; nothing left shining", () => {
  for (const seed of [3, 11, 29]) for (const [dx, dy, mx, my] of [[0, 0, 0, 20], [0, 0, 0, 0], [-150, -60, 100, 60], [180, 90, -90, 30], [0, -110, 0, -20], [90, 60, 90, 62], [0, 0, 0, -60]]) {
    const a = make(seed); toFight(a); assert.ok(lava(a) > 100); const c = mid(a), mine = { x: c.x + mx, y: c.y + my }, name = `${seed} ${dx},${dy}`; if (!a.ground.canStand(a.map, mine.x, mine.y, W)) continue;
    beat(a, { x: c.x + dx, y: c.y + dy }, mine); const ev = run(a, 1.6), s = a.place.stair; assert.ok(s && s.n, name); assert.equal(s.st, "rises", name); assert.ok(!ST.under(s, me(a), 6), name); assert.ok(lava(a) > 0, "under its cover it is lava till the steps stand");
    run(a, ST.RISES.ends + 0.2, ev); assert.equal(s.st, "up", name); assert.equal(lava(a), 0, name);
    const kinds = ev.map((e) => e.kind); for (const [k, m] of [["place-cool", 1], ["place-roof", 1], ["place-thud", s.n], ["place-stairs", 1]]) assert.equal(kinds.filter((q) => q === k).length, m, `${name} ${k}`);
    const ok = flood(a); assert.ok(ok({ x: s.x, y: s.y - 8 }) && ok({ x: s.x, y: s.top + 8 }), `${name}: up the steps`);
    assert.ok(!(a.hazard.lights || []).some((l) => l.hot != null), `${name}: its lights are out`);
    if (Math.abs(me(a).x - s.x) > 80) { const to = AB.view(a).adv.place.arrow; assert.ok(Math.abs(to.x - s.x) < 1, "an arrow can point there"); }
  }
});
test("the button walks up them, a tap on a step or the opening as well; its sides are solid; out over the rim, the road is there", () => {
  for (const how of ["button", "tap", "stick"]) {
    const a = make(7); toFight(a); const c = mid(a); beat(a, { x: c.x, y: c.y }, { x: c.x + 90, y: c.y + 40 }); run(a, 6); const s = a.place.stair, m = me(a);
    Object.assign(m, { x: s.x + 60, y: s.y - 24 }); if (a.ground.canStand(a.map, m.x, m.y, W)) { AB.input(a, { move: { x: -1, y: 0 } }); run(a, 2); assert.ok(m.x - s.x >= 48, "not on from beside them"); AB.input(a, { move: { x: 0, y: 0 } }); }
    Object.assign(m, { x: s.x + 10, y: s.y + 14 }); run(a, 0.2);
    const near = AB.view(a).adv.near; assert.equal(near && near.kind, "climb"); let top = m.y;
    if (how === "button") AB.usePlaceThing(a, near.thing); else if (how === "tap") AB.input(a, { goTo: { x: s.x - 12, y: s.top - 30 } }); else AB.input(a, { move: { x: 0, y: -1 } });
    const ev = run(a, 9, [], () => { if (a.place.state === "won") top = Math.min(top, m.y); }); assert.ok(top < s.top + 6, `${how}: on its own feet`); assert.ok(ev.some((e) => e.kind === "place-climb")); assert.equal(a.place.state, "road", how);
  }
});
test("less movement: they stand there, the ground is hard; the switch off: the old way out, and it still leads out", () => {
  const a = make(5); a.stillPicture = true; toFight(a); beat(a); const ev = run(a, 1.7); assert.equal(a.place.stair.st, "up"); assert.equal(lava(a), 0); assert.ok(!ev.some((e) => e.kind === "place-thud")); assert.equal(AB.view(a).adv.place.cooling, null);
  const b = make(5, { lavaStairs: false }); toFight(b); beat(b); run(b, 2); assert.equal(b.place.stair, undefined); const out = b.things.find((t) => t.kind === "way_out"); assert.equal(out.look, "cooled_way"); assert.ok(flood(b)(out));
  Object.assign(me(b), { x: out.x, y: out.y + 8 }); AB.usePlaceThing(b, out.id); run(b, PL.CLIMB.end + 0.1); assert.equal(b.place.state, "road");
});
test("no room for steps: the notch in the wall opens after all, over hard lava", () => {
  const a = make(5); toFight(a); beat(a); const c = mid(a); a.map.propTiles = a.map.propTiles.slice();
  for (let x = 0; x < a.map.cols; x++) for (let y = 9; y < 15; y++) a.map.propTiles[(a.place.ya + y) * a.map.cols + x] = "pillar"; // (rows its foot may stand in: all built up)
  Object.assign(me(a), { x: c.x, y: c.y + 20 }); run(a, 2.5); assert.equal(a.place.stair, null); const out = a.things.find((t) => t.kind === "way_out"); assert.equal(out.look, "cooled_way"); assert.equal(lava(a), 0); assert.ok(flood(a)(out), "to be reached");
});
test("left while the lava cools, while they rise, or once they stand: they stand when one comes back, and lead out", () => {
  for (const wait of [0.8, 3, 7]) {
    const fresh = () => { const d = RS.seededBuild(21), a = make(21, {}, d.rand); d.free(); return a; };
    const a = fresh(), base = RS.remember(a); toFight(a); const c = mid(a); beat(a, { x: c.x + 40, y: c.y }, { x: c.x - 80, y: c.y + 40 }); run(a, wait);
    const saved = JSON.parse(JSON.stringify(RS.midRun(a, base, { start: A.cleanRun(a.run) || { ...a.run }, team: [] }))); assert.ok(saved.mid);
    const b = fresh(); RS.restore(b, RS.remember(b), saved.mid); run(b, 6); const s = b.place.stair; assert.equal(s.st, "up", `${wait}`); assert.equal(lava(b), 0, `${wait}`);
    Object.assign(me(b), { x: s.x, y: s.y - 6 }); AB.input(b, { move: { x: 0, y: -1 } }); run(b, 9); assert.equal(b.place.state, "road", `${wait}`);
  }
});
test("the lava is hard before the rim breaks; every moment can be drawn; every way out's row is whole and its pictures have their measures", () => {
  assert.ok(coolsAt(0, 0, 300) < coolsAt(150, 0, 300) && COLD_S < ST.RISES.quiet + ST.RISES.ends);
  const size = (f) => { const b = fs.readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; };
  for (const [look, e] of Object.entries(EXITS)) { if (e.art.hall) continue; // (its wall has a canvas and a test of its own: geodehall.test.mjs)
    const S = ST.shapeOf({ look }), dims = (f) => size(f).split("x").map(Number);
    for (const f of stairFiles(look)) { const [w, h] = dims(f); if (/chunk/.test(f)) assert.equal(size(f), "16x16"); else assert.ok(w >= 2 * S.half + 32 && w <= 160 && w % 2 === 0, `${f} ${w}`); if (e.art.steps && !/chunk/.test(f)) { assert.equal(size(f), size(stairFiles(look)[0]), `${f}: all on one canvas`); assert.ok(h >= e.art.at[1]); } }
    if (e.art.steps) for (const l of [e.art.steps, e.art.rows, S.edges.slice(1)]) assert.equal(l.length, S.n);
    let depth = 0; const g = new Proxy({ globalAlpha: 1, save: () => depth++, restore: () => depth--, drawImage() {}, createLinearGradient: () => ({ addColorStop(k, c) { assert.ok(!/NaN|undefined/.test(c), c); } }), createRadialGradient: () => ({ addColorStop(k, c) { assert.ok(!/NaN|undefined/.test(c), c); } }) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { assert.ok(v !== undefined, String(k)); o[k] = v; return true; } });
    for (let t = 0; t <= ST.RISES.ends + 0.1; t += 1 / 20) { drawStairs(g, { look, x: 100, y: 300, top: 172, n: 8, at: 0, now: 5, high: 0.5, st: t > ST.RISES.ends ? "up" : "rises", t }, t * 1000, (f) => ({ width: /chunk/.test(f) ? 16 : 112, height: 24 }), {}); assert.equal(depth, 0); }
  }
});
test("after the last blow the picture goes to him and stays till he is down, then on to the steps without a jump", () => {
  const mine = { x: 100, y: 400 }, from = { x: 260, y: 300 }, s = { look: "lava", st: "rises", x: 180, y: 320, top: 182, n: 8, saw: from }, all = [];
  for (let t = 0; t <= ST.RISES.quiet; t += 1 / 30) all.push(ST.fallEye({ ...from, t }, mine));
  assert.deepEqual(all[0], mine); assert.deepEqual(all.at(-1), { x: from.x, y: from.y - 16 }); assert.ok(all.filter((q) => q.x === from.x).length > 20, "it rests on him");
  for (let t = 0; t <= ST.RISES.ends; t += 1 / 30) all.push(ST.eye({ ...s, t }, mine));
  for (let i = 1; i < all.length; i++) assert.ok(Math.hypot(all[i].x - all[i - 1].x, all[i].y - all[i - 1].y) < 26, `${i}`);
});
