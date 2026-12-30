// The staircase out of the lake under High pass (prototype ice_stairs; bossplace-stair.js, bossplaces.js stairTick).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as PL from "../../web/js/game/bossplaces.js";
import * as IC from "../../web/js/game/bossplace-stair.js";
import * as RS from "../../web/js/game/advresume.js";
import { reachable } from "../../web/js/game/advsealed.js";
import { eye } from "../../web/js/game/bossplace-stair.js";
import fs from "node:fs";
import { drawStairs, stairFiles, stepName } from "../../web/js/game/bossplace-stair-draw.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { walkIn } from "./helpers-places.mjs";

const T = 16, DT = 1 / 30, W = { type: "grove", species: null };
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const OPTS = { places: true, bossesNew: true, bossIdeas: true, jump: true, high: true, finds: true, roles: true, cardMode: true, finish: true, crew: true, levelArt: true, iceStairs: true };
const make = (seed, o = {}, dice = rng(seed)) => AB.newArea({ area: "pass", team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: dice, seed, auto: false, roads: () => [{ area: "market" }, { area: "shore" }], run: { v: 1, seed, level: 1, area: "pass", seen: ["pass"], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 }, ...OPTS, ...o });
const me = (a) => a.inst.mine[a.inst.me], boss = (a) => a.foes.find((f) => f.id === a.guardian && !f.leave);
const run = (a, s, ev = [], each = null) => { for (let t = 0; t < s && !a.over; t += DT) { if (each) each(); ev.push(...AB.step(a, DT)); } return ev; };
let clock = 1e6;
function toFight(a) {
  const w = a.things.find((t) => t.kind === "waystone"), m = me(a); a.foes = [];
  Object.assign(m, { x: w.x, y: w.y + 26 }); a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, {}, (clock += 9000)); a.seal = null;
  walkIn(a); for (let k = 0; k < 400 && a.place.state !== "arena"; k++) AB.step(a, DT);
  assert.equal(a.place.state, "arena");
}
/** Beaten at `at`, the creature at `mine`. */
function beat(a, at, mine) {
  const g = boss(a), p = a.place; if (at) Object.assign(g, at); if (mine) Object.assign(me(a), mine);
  const ev = [], fin = a.finish; a.finish = false; for (let k = 0; k < 5 && boss(a); k++) { g.under = false; AB.hurtFoe(a, g, g.max * 90, ev, { self: k > 0 }); } a.finish = fin;
  assert.ok(!boss(a)); assert.equal(p.state, "won"); for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; }
  return ev;
}
const mid = (a) => ({ x: a.place.arena.mid.x, y: a.place.arena.mid.y + a.place.ya * T });
const flood = (a) => { const r = reachable(a.map.cols, a.map.rows, T, (x, y) => a.ground.canStand(a.map, x, y, W), me(a)); return (p) => !!r[Math.floor(p.y / T) * a.map.cols + Math.floor(p.x / T)]; };

test("wherever it falls, on the snow or out in the water: a staircase from the nearest floor, never on the player, its foot to be reached, nothing shut in", () => {
  let far = 0;
  for (const seed of [3, 11]) for (const [dx, dy, mx, my] of [[0, 0, 0, 20], [0, 0, 0, 0], [-150, -120, 100, 60], [200, -140, -90, 30], [0, -150, 0, -20], [90, 60, 90, 62], [-220, 60, -200, 60], [0, 90, 10, -40], [0, 0, 0, -60]]) {
    const a = make(seed); toFight(a); const c = mid(a), spot = { x: c.x + dx, y: c.y + dy }, mine = { x: c.x + mx, y: c.y + my };
    if (!a.ground.canStand(a.map, mine.x, mine.y, W)) continue;
    beat(a, spot, mine); const before = flood(a), n = a.map.tiles.length, was = { ...mine };
    a.drops = []; const ev = run(a, 1.6), s = a.place.stair, name = `${seed} ${dx},${dy}`; assert.ok(s && s.n, name); assert.equal(s.st, "rises", name);
    assert.ok(s.n >= 8 && s.n <= 9, `${name}: ${s.n} steps`); assert.ok(Math.hypot(me(a).x - was.x, me(a).y - was.y) < 24, "not pushed");
    assert.ok(!IC.under(s, me(a), 6), `${name}: not on the player`); far = Math.max(far, Math.hypot(s.x - spot.x, Math.max(0, s.y - spot.y)));
    run(a, IC.RISES.ends + 0.2, ev); assert.equal(s === a.place.stair && s.st, "up", name);
    const kinds = ev.map((e) => e.kind); for (const [k, m] of [["place-roof", 1], ["place-thud", s.n], ["place-glint", 1], ["place-stairs", 1]]) assert.equal(kinds.filter((q) => q === k).length, m, `${name} ${k}`);
    const now = flood(a), shut = new Set(IC.shut(s).map(([x, y]) => y * a.map.cols + x)); let lost = 0;
    for (let i = 0; i < n; i++) { const q = { x: (i % a.map.cols) * T + 8, y: Math.floor(i / a.map.cols) * T + 8 }; if (before(q) && !now(q) && !shut.has(i)) lost++; }
    assert.ok(lost <= 8, `${name}: ${lost} tiles cut off`); assert.ok(now({ x: s.x, y: s.y - 8 }) && now({ x: s.x, y: s.y - 40 }), `${name}: up the steps`);
    assert.equal(AB.view(a).adv.near, null, "no button");
  }
  assert.ok(far < 170, `${far}`);
});

test("all the steps are ground: walked up and down as one likes, no way on or off at the sides; through the opening, anywhere across it, one is out", () => {
  const a = make(7); toFight(a); const c = mid(a); beat(a, { x: c.x, y: c.y - 30 }, { x: c.x + 90, y: c.y + 40 }); run(a, 6); const s = a.place.stair, m = me(a), line = s.top;
  const walk = (x, y, secs, stop = () => false) => { AB.input(a, { move: { x, y } }); for (let t = 0; t < secs && !stop(); t += DT) AB.step(a, DT); AB.input(a, { move: { x: 0, y: 0 } }); };
  Object.assign(m, { x: s.x + 6, y: s.y + 10 });
  walk(0, -1, 4, () => m.y < line + 24); assert.ok(m.y < line + 24 && m.y > line + 10, "up nearly all of the steps, on its own feet"); assert.equal(a.place.state, "won");
  run(a, 1); assert.equal(a.place.state, "won", "and stands there"); const at = m.y; walk(0, 1, 0.4); assert.ok(m.y > at + 14, "a step down"); assert.equal(a.place.state, "won");
  for (const side of [-1, 1]) { walk(side, 0, 2); assert.ok(Math.abs(m.x - s.x) < 32 && IC.stepOf(s, m) >= 0, "not off its side"); }
  for (const side of [-1, 1]) { Object.assign(m, { x: s.x + side * 60, y: s.y - 24 }); if (!a.ground.canStand(a.map, m.x, m.y, W)) continue; walk(-side, 0, 2); assert.ok(Math.abs(m.x - s.x) >= 48, "nor on from beside it"); assert.equal(a.place.state, "won"); }
  Object.assign(m, { x: s.x - 40, y: s.y + 20 }); AB.input(a, { goTo: { x: s.x + 12, y: s.y - 30 } }); run(a, 3); assert.ok(Math.abs(m.y - (s.y - 30)) < 6 && a.place.state === "won", "a tap on a step leads to that step");
  AB.input(a, { goTo: { x: s.x + 10, y: s.top - 20 } }); // (a tap on the hole)
  const ev = []; run(a, 9, ev); assert.ok(ev.some((e) => e.kind === "place-climb") && ev.some((e) => e.kind === "place-road")); assert.equal(a.place.state, "road"); assert.equal(a.things.filter((t) => t.kind === "road").length, 2);
  assert.ok(flood(a)(a.things.find((t) => t.kind === "road")));
});

test("whoever shines through takes you: from every foot of the opening's width, and with a tap on it", () => {
  for (const dx of [-26, -14, 0, 14, 26]) for (const tap of [false, true]) {
    const a = make(7); toFight(a); const c = mid(a); beat(a, { x: c.x, y: c.y - 30 }, { x: c.x + 90, y: c.y + 40 }); run(a, 6); const s = a.place.stair, m = me(a);
    Object.assign(m, { x: s.x + dx, y: s.y + 6 }); let top = m.y; AB.input(a, tap ? { goTo: { x: s.x + dx, y: s.top - 30 } } : { move: { x: 0, y: -1 } });
    run(a, 9, [], () => { if (a.place.state === "won") top = Math.min(top, m.y); }); assert.ok(top < s.top + 6, `${dx} ${tap}: on its own feet to the top (${top - s.top})`); assert.equal(a.place.state, "road", `${dx} ${tap}`);
  }
});

test("what lies about: put before the foot when a step comes up under it, said on the first step, and not lost", () => {
  const a = make(9); toFight(a); const c = mid(a); beat(a, { x: c.x, y: c.y }, { x: c.x - 130, y: c.y + 50 });
  a.drops = [{ id: 9001, kind: "letters", n: 3, x: c.x, y: c.y - 30, t: 1, shape: 0 }, { id: 9002, kind: "letters", n: 2, x: c.x + 6, y: c.y - 60, t: 1, shape: 0 }];
  run(a, 6); const s = a.place.stair, ok = flood(a); assert.ok(a.drops.length > 0); for (const d of a.drops) assert.ok(!IC.under(s, d) && ok(d), `${d.x},${d.y}`);
  const had = a.run.letters, lying = a.drops.reduce((k, d) => k + d.n, 0); a.drops.forEach((d, i) => { d.x = c.x - 170 + i * 6; d.y = c.y + 60; });
  Object.assign(me(a), { x: s.x, y: s.y - 6 }); const ev = run(a, 0.5); assert.deepEqual(ev.filter((e) => e.kind === "place-left").map((e) => e.what), ["letters"]);
  AB.input(a, { move: { x: 0, y: -1 } }); run(a, 9); assert.equal(a.place.state, "road"); assert.ok(a.run.letters >= had + lying, "in the pocket");
});

test("less movement: simply there; the switch off: the heap of snow and its button", () => {
  const a = make(5); a.stillPicture = true; toFight(a); beat(a); const ev = run(a, 1.7); assert.equal(a.place.stair.st, "up"); assert.ok(!ev.some((e) => e.kind === "place-thud" || e.kind === "place-roof")); assert.ok(!PL.holding(a));
  const b = make(5, { iceStairs: false }); toFight(b); beat(b); run(b, 2); assert.equal(b.place.stair, undefined); const out = b.things.find((t) => t.kind === "way_out"); assert.equal(out.look, "roof_hole");
  Object.assign(me(b), { x: out.x, y: out.y + 8 }); AB.usePlaceThing(b, out.id); run(b, PL.CLIMB.end + 0.1); assert.equal(b.place.state, "road");
});

test("left while they rise, or once they stand: they stand when one comes back, and lead out", () => {
  for (const wait of [0.6, 3, 7]) {
    const fresh = () => { const d = RS.seededBuild(21), a = make(21, {}, d.rand); d.free(); return a; };
    const a = fresh(), base = RS.remember(a); toFight(a); const c = mid(a); beat(a, { x: c.x + 40, y: c.y }, { x: c.x - 80, y: c.y + 40 }); run(a, wait);
    if (wait === 7) { const s = a.place.stair; Object.assign(me(a), { x: s.x, y: s.top - 6 }); run(a, 0.3); assert.equal(a.place.state, "climb"); } // (left in the light itself)
    const saved = JSON.parse(JSON.stringify(RS.midRun(a, base, { start: A.cleanRun(a.run) || { ...a.run }, team: [] }))); assert.ok(saved.mid);
    const b = fresh(); RS.restore(b, RS.remember(b), saved.mid); if (wait === 7) { run(b, 3); assert.equal(b.place.state, "road"); continue; }
    assert.equal(b.place.state, "won"); if (wait > 2) assert.equal(b.place.stair.st, "up"); run(b, 6); assert.equal(b.place.stair.st, "up");
    const s = b.place.stair; assert.equal(b.things.filter((t) => t.kind === "way_out").length, 1); Object.assign(me(b), { x: s.x, y: s.y - 6 }); AB.input(b, { move: { x: 0, y: -1 } }); run(b, 9); assert.equal(b.place.state, "road", `${wait}`);
  }
});

test("a run saved with the narrowing staircase of before: the old way out at its foot, and out", () => {
  const a = make(7); toFight(a); beat(a); run(a, 6); const s = a.place.stair; s.top -= 19; s.n = 13; PL.settled(a);
  const out = a.things.filter((t) => t.kind === "way_out"); assert.equal(a.place.stair, null); assert.deepEqual(out.map((t) => t.look), ["roof_hole"]);
  Object.assign(me(a), { x: out[0].x, y: out[0].y + 8 }); AB.usePlaceThing(a, out[0].id); run(a, PL.CLIMB.end + 0.1); assert.equal(a.place.state, "road");
});

test("the timing: about three seconds, later steps faster; the picture starts and ends where it should", () => {
  const n = 9, at = Array.from({ length: n }, (_, k) => IC.beginsAt(k, n)), gaps = at.slice(1).map((t, i) => t - at[i]);
  for (let i = 1; i < gaps.length; i++) assert.ok(gaps[i] < gaps[i - 1]); assert.ok(IC.RISES.ends <= 3.6 && at[n - 1] + IC.RISES.each < IC.RISES.roof && IC.RISES.roof < IC.RISES.glint, "the steps from the ground up, then the wall breaks open");
  const s = { st: "rises", x: 100, y: 300, top: 100, n, t: IC.RISES.ends }, m = { x: 180, y: 320 }; for (const t of [0, IC.RISES.ends]) { const e = eye({ ...s, t }, m); assert.ok(Math.hypot(e.x - m.x, e.y - m.y) < 0.01); }
  let last = eye({ ...s, t: 0 }, m); for (let t = 0; t <= IC.RISES.ends; t += 1 / 60) { const q = eye({ ...s, t }, m); assert.ok(Math.hypot(q.x - last.x, q.y - last.y) < 14, `${t}`); last = q; }
  const q = { x: 100, y: 48 + 8 * 16, top: 48, n: 8 }; let high = 0; for (let k = 0; k < 8; k++) { const e2 = IC.stepAt(q, k); assert.equal(e2.low, high); high += e2.deep; assert.ok(IC.liftAt(q, { x: 100, y: q.y - e2.low - 0.01 }) < 0.1); } assert.equal(high, q.y - q.top, "the last one ends at the hole");
  const names = (m) => Array.from({ length: m }, (_, k) => stepName(m - 1 - k, m)).join("").replace(/ /g, ""); assert.deepEqual([names(8), names(9)], ["aaabbbcc", "aaabbbccc"]);
  const size = (f) => { const b = fs.readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  for (const f of stairFiles("ice")) assert.ok(size(f)[0] === (/chunk/.test(f) ? 16 : 112), f);
});

test("every moment of it can be drawn, and the drawing is left as it was found", () => {
  let depth = 0, pics = 0;
  const g = new Proxy({ globalAlpha: 1, save: () => depth++, restore: () => depth--, drawImage: () => pics++, createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  const seen = new Set(), want = (f) => { seen.add(f); return { width: /chunk/.test(f) ? 16 : 112, height: 24 }; }, s = { x: 100, y: 300, top: 172, n: 8, at: 0, now: 5, high: 0.5 };
  for (let t = 0; t <= IC.RISES.ends; t += 1 / 30) { drawStairs(g, { ...s, st: "rises", t }, t * 1000, want, {}); assert.equal(depth, 0, `${t}`); }
  drawStairs(g, { ...s, st: "up", t: 9 }, 9000, want, {}); assert.equal(depth, 0); assert.ok(pics > 0);
  for (const f of stairFiles("ice")) if (!/ice_step_[abc]/.test(f)) assert.ok(seen.has(f), f);
});
test("on the steps nobody is told of a wall: the ground's line says nothing of what one can't stand in", async () => {
  const { TERRAIN } = await import("../../web/js/game/battlemap.js"), { readFileSync } = await import("node:fs");
  assert.match(readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8"), /here = under && under\.walk === false && under\.shots === false \? null : under/);
  const quiet = Object.values(TERRAIN).filter((t) => t.walk === false && t.shots === false);
  assert.ok(quiet.some((t) => t.id === "dungeon_wall")); assert.ok(quiet.every((t) => !/water|ice|grass|sand|floor$/.test(t.id)), quiet.map((t) => t.id).join());
});
