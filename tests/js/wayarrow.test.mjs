// The arrow to the boss's way in (web/js/game/wayarrow.js, prototype way_arrow; Chris, 2026-12-30), in all fourteen zones.
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as RS from "../../web/js/game/advresume.js";
import * as WA from "../../web/js/game/wayarrow.js";
import { PLACES, rowIn } from "../../web/js/game/bossplaces.js";
import { MARKS, edgeAt, turnTo } from "../../web/js/game/wayarrow-draw.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { walks } from "../../web/js/game/bossplace-far.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";

const T = 16, DT = 0.25, W = { type: "grove", species: null };
const ON = { ...realRules(), places: true, walkIn: true, bossIdeas: true, bossesNew: true, floors: true, levelArt: true, minibosses: true, wagon: true, big: true, sign: true };
const make = (id, seed, o = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask: null, rand: rng(seed), seed, v2: true, roads: () => [], ...ON, ...o });
const ZONES = ["fort", "archive", "dungeon", "storm", "pass", "mines", "willow", "ember", "mistmere", "grotto", "shore", "wells", "market", "steps"];
const me = (a) => a.inst.mine[a.inst.me], way = (a) => a.things.find((t) => t.kind === "waystone");
const go = (a, s, out = []) => { for (let t = 0; t < s - 1e-9; t += DT) { a.foes = []; a.points = -1e9; for (const c of a.inst.mine) { c.hp = c.max; c.fainted = false; } out.push(...AB.step(a, DT)); } return out; };

test("in every zone it comes two minutes after one arrives, once with its line; the maps show its mark from the first moment, with the boss's name", () => {
  assert.equal(WA.COMES, 120);
  for (const id of ZONES) {
    const a = make(id, 7), v0 = AB.view(a).adv.sign; assert.ok(v0 && v0.map && !v0.on && v0.mark === id && MARKS.order.includes(id) && !!v0.name === !["market", "steps"].includes(id), `${id}: on the map at once`); const ev = go(a, WA.COMES - 2); assert.ok(!AB.view(a).adv.sign.on, `${id}: no arrow yet`); go(a, 4, ev); const s = AB.view(a).adv.sign;
    assert.ok(s && s.on && s.map && s.to, `${id}: there it is`); assert.equal(!!s.boss, !["market", "steps"].includes(id)); go(a, 3, ev);
    assert.equal(ev.filter((e) => e.kind === "way-arrow").length, 1, `${id}: said once`); assert.ok(a.place.row.way.find, `${id}: its line`);
  }
});
test("followed from where it points to where it points next it leads to the way in, on many maps", () => {
  for (const id of ZONES) for (const seed of [3, 11, 19]) {
    const a = make(id, seed * 7919), F = walks(a, Math.floor(a.place.h0 / T), W, { ...me(a) }); a.sign.t = WA.COMES; go(a, DT); const w = way(a);
    let n = 0; for (; n < 60 && Math.hypot(me(a).x - w.x, me(a).y - w.y) >= WA.NEAR.at; n++) { const to = WA.aim(a); assert.ok(to, id); if (to.x === w.x && to.y === w.y) break; assert.ok(F.far(Math.floor(to.x / T), Math.floor(to.y / T)) < Infinity, `${id} ${seed}: ground one can walk to`); Object.assign(me(a), { x: to.x, y: to.y }); a.inst.time += 1; }
    assert.ok(n < 40, `${id} ${seed}: there after ${n} looks`);
  }
});
test("its clock: on through a flashcard, still while nothing steps, kept with a saved run", () => {
  const a = make("mistmere", 7); go(a, 60); assert.ok(Math.abs(a.sign.t - 60) < 0.3);
  a.inst.quiz = { card: { uid: "u" } }; for (let k = 0; k < 40; k++) AB.step(a, DT); a.inst.quiz = null; assert.ok(Math.abs(a.sign.t - 70) < 0.3, `${a.sign.t}`);
  const start = { v: 1, area: "mistmere", cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, hp: [1, 1, 1], at: 1 }, b = make("mistmere", 7), base = RS.remember(b); go(b, 90); const run = RS.midRun(b, base, { start, team: [1, 2, 3] });
  const c = make("mistmere", 7), again = RS.remember(c); RS.restore(c, again, JSON.parse(JSON.stringify(run.mid))); assert.ok(Math.abs(c.sign.t - 90) < 0.3, `kept: ${c.sign.t}`); const ev = go(c, 92); assert.equal(ev.filter((e) => e.kind === "way-arrow").length, 1);
});
test("not in a fight with a boss or a mini boss; gone once one has been at the way in, but the maps keep the sign", () => {
  const a = make("mistmere", 7); a.sign.t = WA.COMES + (WA.SHOWS + WA.RESTS) * 3; WA.tick(a, 0.1, [], true); assert.ok(!WA.view(a).on && WA.view(a).map); const ev = []; WA.tick(a, 0.1, ev, false); assert.ok(WA.view(a).on && ev.length === 1);
  WA.tick(a, 0.1, ev, true); assert.ok(!WA.view(a).on && WA.view(a).map); const w = way(a); Object.assign(me(a), { x: w.x, y: w.y + 30 }); WA.tick(a, 0.1, ev); Object.assign(me(a), { x: w.x + 400, y: w.y }); WA.tick(a, 0.1, ev); assert.ok(!WA.view(a).on && WA.view(a).map); assert.equal(ev.length, 1);
  const b = make("grotto", 7), q = way(b); Object.assign(me(b), { x: q.x + 60, y: q.y + 50 }); WA.tick(b, 0.1, []); assert.ok(WA.view(b).map && !WA.view(b).on, "found early: on the maps at once, no arrow");
});
test("with the switch off there is none of it", () => { const a = make("mistmere", 7, { sign: false }); go(a, 200); assert.equal(a.sign, undefined); assert.equal(AB.view(a).adv.sign, undefined); });
test("on the picture's edge: whole, off the small map, apart from the enemy's arrow; it turns only when it must", () => {
  const view = { w: 224, h: 178 }, box = { x: 0.7, y: 0.02, w: 0.28, h: 0.22 };
  for (let k = 0; k < 8; k++) { const p = edgeAt((k * Math.PI) / 4, view, { box, others: [{ x: 208, y: 89 }, { x: 112, y: 89 }] }); assert.ok(p.x >= 16 && p.x <= 208 && p.y >= 16 && p.y <= 162, JSON.stringify([k, p])); assert.ok(!(p.x > 157 && p.y < 43), `${k}: not on the map`); assert.ok(Math.hypot(p.x - 208, p.y - 89) > 44, `${k}: apart`); }
  assert.equal(turnTo(0.45, 0), 0); assert.equal(turnTo(0.45, null), 1); assert.equal(turnTo(0.7, 0), 1);
  for (const row of [...Object.values(PLACES), rowIn("market"), rowIn("steps")].filter(Boolean)) assert.ok(row.way.find, "every row has its line");
});
