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

test("in every zone it comes two and a half minutes after one arrives and stays, once with its line; the maps show its mark from the first moment, with the boss's name", () => {
  assert.equal(WA.COMES, 150);
  for (const id of ZONES) {
    const a = make(id, 7), v0 = AB.view(a).adv.sign; assert.ok(v0 && v0.map && !v0.on && v0.mark === id && MARKS.order.includes(id) && !!v0.name === !["market", "steps"].includes(id), `${id}: on the map at once`); const ev = go(a, WA.COMES - 2); assert.ok(!AB.view(a).adv.sign.on, `${id}: no arrow yet`); go(a, 4, ev); const s = AB.view(a).adv.sign;
    assert.ok(s && s.on && s.map && s.to, `${id}: there it is`); assert.equal(!!s.boss, !["market", "steps"].includes(id)); go(a, 3, ev);
    assert.equal(ev.filter((e) => e.kind === "way-arrow").length, 1, `${id}: said once`); assert.ok(a.place.row.way.find, `${id}: its line`);
  }
});
test("followed from where it points to where it points next it leads to the way in, on many maps", () => {
  for (const id of ZONES) for (const seed of [3, 11, 19]) {
    const a = make(id, seed * 7919), F = walks(a, Math.floor(a.place.h0 / T), W, { ...me(a) }); a.sign.t = WA.COMES; go(a, DT); const w = way(a);
    let n = 0; for (; n < 60 && Math.hypot(me(a).x - w.x, me(a).y - w.y) >= 64; n++) { const to = WA.aim(a); assert.ok(to, id); if (to.x === w.x && to.y === w.y) break; assert.ok(F.far(Math.floor(to.x / T), Math.floor(to.y / T)) < Infinity, `${id} ${seed}: ground one can walk to`); Object.assign(me(a), { x: to.x, y: to.y }); a.inst.time += 1; }
    assert.ok(n < 40, `${id} ${seed}: there after ${n} looks`);
  }
});
test("its clock: on through a flashcard, still while nothing steps, kept with a saved run", () => {
  const a = make("mistmere", 7); go(a, 60); assert.ok(Math.abs(a.sign.t - 60) < 0.3);
  a.inst.quiz = { card: { uid: "u" } }; for (let k = 0; k < 40; k++) AB.step(a, DT); a.inst.quiz = null; assert.ok(Math.abs(a.sign.t - 70) < 0.3, `${a.sign.t}`);
  const start = { v: 1, area: "mistmere", cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, hp: [1, 1, 1], at: 1 }, b = make("mistmere", 7), base = RS.remember(b); go(b, 90); const run = RS.midRun(b, base, { start, team: [1, 2, 3] });
  const c = make("mistmere", 7), again = RS.remember(c); RS.restore(c, again, JSON.parse(JSON.stringify(run.mid))); assert.ok(Math.abs(c.sign.t - 90) < 0.3, `kept: ${c.sign.t}`); const ev = go(c, 64); assert.equal(ev.filter((e) => e.kind === "way-arrow").length, 1);
});
test("it stays, minute after minute, until one goes in; by the way in it is away, and it is back a few seconds after one left again", () => {
  const a = make("mistmere", 7), w = way(a), ev = []; a.sign.t = WA.COMES; a.sign.on = false; const far = { x: w.x + 400, y: w.y };
  const run = (s, at, fight = null) => { let on = 0, n = 0; Object.assign(me(a), at); for (let t = 0; t < s - 1e-9; t += 0.1, n++) { WA.tick(a, 0.1, ev, fight); if (WA.view(a).on) on++; } return on / n; };
  assert.equal(run(120, far), 1, "no rests"); assert.equal(run(2, { x: w.x, y: w.y + 30 }), 0, "it is in the picture");
  assert.equal(run(WA.BACK - 0.3, far), 0); assert.ok(run(1, far) > 0.5, "come and gone again: it is back"); assert.equal(run(60, far), 1);
  assert.equal(ev.length, 1, "its line once"); assert.ok(WA.view(a).map);
  const b = make("grotto", 7), q = way(b); Object.assign(me(b), { x: q.x + 60, y: q.y + 50 }); go(b, 2); Object.assign(me(b), { x: q.x + 400, y: q.y }); b.sign.t = WA.COMES; for (let t = 0; t < WA.BACK + 1; t += DT) WA.tick(b, DT, []);
  assert.ok(WA.view(b).on, "found by accident in the first minute: it still comes");
});
test("not in a fight with a boss, nor with a mini boss near by that one has just hurt; one that merely runs along doesn't hide it", () => {
  const a = make("pass", 7), w = way(a), m = me(a), f = { id: 990001, kind: "dahu", hp: 100, max: 100, x: 0, y: 0 }; Object.assign(m, { x: w.x + 500, y: w.y }); a.foes = [f]; a.sign.t = WA.COMES;
  const on = (s, fight) => { for (let t = 0; t < s - 1e-9; t += 0.1) WA.tick(a, 0.1, [], fight); return WA.view(a).on; }, mini = { mini: "dahu", foe: f.id };
  Object.assign(f, { x: m.x + 60, y: m.y }); assert.ok(on(20, mini), "it circles: the arrow stays");
  f.hp -= 5; assert.ok(!on(0.1, mini) && !on(WA.FIGHT.s - 1, mini), "a blow: a fight"); assert.ok(on(2, mini), "given up");
  f.hp -= 5; assert.ok(!on(0.1, mini)); f.x = m.x + WA.FIGHT.near + 40; assert.ok(on(0.1, mini), "left behind");
  assert.ok(!on(0.1, { boss: "x", foe: 1 }) && !on(30, { boss: "x", foe: 1 }), "a boss: all through"); assert.ok(on(0.1, null));
});
test("the clock is a real one once the screen tells it: a card, a window or slow motion doesn't stop it, the player's pause and the app away do", () => {
  const a = make("shore", 7); for (let k = 0; k < 600; k++) WA.watch(a, 1 / 60); assert.ok(Math.abs(a.sign.t - 10) < 0.01, "while nothing steps");
  AB.step(a, DT); AB.step(a, DT); assert.ok(Math.abs(a.sign.t - 10) < 0.01, "not counted twice");
  for (let k = 0; k < 600; k++) WA.watch(a, 1 / 60, true); WA.watch(a, 3600); assert.ok(Math.abs(a.sign.t - 10) < 0.01, "paused, away"); WA.watch(a, 0.5); assert.ok(Math.abs(a.sign.t - 10.5) < 0.01);
  a.sign.t = WA.COMES; AB.step(a, DT); assert.ok(AB.view(a).adv.sign.on); const off = make("shore", 7, { sign: false }); WA.watch(off, 5); assert.equal(off.sign, undefined);
});
test("El Testigo gone through the wall: it points to where he went, and any way in standing open is still pointed to", () => {
  const a = make("wells", 7), m = me(a); a.place.state = "open"; a.place.ready = false; a.sign.t = WA.COMES; WA.tick(a, 0.1, []); assert.ok(!WA.view(a) || !WA.view(a).on, "while it opens: nothing");
  a.place.ready = true; const w = way(a); Object.assign(m, { x: w.x + 500, y: w.y }); WA.tick(a, WA.BACK + 1, []); const s = WA.view(a); assert.ok(s && s.on && s.to);
  a.place.crossed = true; WA.tick(a, 0.1, []); const v = WA.view(a); assert.ok(!v || !v.on || v.out);
});
test("the way in open: the marked arrow at once, without the clock and without its line again, to where one walks in (Chris's lava zone: not the crater's rim)", () => {
  for (const id of ZONES) {
    const a = make(id, 7); AB.toBoss(a, { door: true }); if (a.place.state !== "open" || a.place.walks) continue;
    const w = way(a), ev = []; Object.assign(me(a), { x: w.x > 700 ? w.x - 420 : w.x + 420, y: w.y }); a.sign.t = 1; WA.tick(a, 0.1, ev, null); const s = WA.view(a);
    assert.ok(s && s.on && s.to && s.mark === id, id); assert.equal(ev.length, 0); assert.ok(Math.hypot(s.way.x - w.x, s.way.y - w.y) < 24, id);
  }
  const a = make("ember", 7); AB.toBoss(a, { door: true }); const w = way(a); assert.ok(w.y - a.place.mouth.y > 150); Object.assign(me(a), { x: w.x + 160, y: w.y - 10 }); WA.tick(a, 0.1, [], null);
  const to = WA.view(a).to; assert.ok(to.y > w.y - 80, `to the foot: ${JSON.stringify(to)} ${w.y}`);
});
test("the shore's parted sea: to the bell from afar, to the island once one is on the path", () => {
  const a = make("shore", 7, { tideWalk: true }); AB.toBoss(a, { door: true }); assert.ok(a.place.walks && a.place.state === "open"); const w = way(a); a.place.nearIt = false; Object.assign(me(a), { x: w.x - 500, y: w.y }); WA.tick(a, 0.1, [], null); assert.ok(WA.view(a).on); assert.equal(WA.view(a).way.y, w.y);
  a.place.nearIt = true; WA.tick(a, 0.1, [], null); const s = WA.view(a), v = AB.view(a).adv.place; assert.ok(s.on && s.way.y === s.to.y && s.way.y > w.y + 300); a.place.stoodAt = null; const old = AB.view(a).adv.place.arrow; assert.deepEqual([s.to.x, s.to.y], [old.x, old.y]);
});
test("with the switch off there is none of it", () => { const a = make("mistmere", 7, { sign: false }); go(a, 200); assert.equal(a.sign, undefined); assert.equal(AB.view(a).adv.sign, undefined); });
test("on the picture's edge: whole, off the small map, apart from the enemy's arrow; it turns only when it must", () => {
  const view = { w: 224, h: 178 }, box = { x: 0.7, y: 0.02, w: 0.28, h: 0.22 };
  for (let k = 0; k < 8; k++) { const p = edgeAt((k * Math.PI) / 4, view, { box, others: [{ x: 208, y: 89 }, { x: 112, y: 89 }] }); assert.ok(p.x >= 16 && p.x <= 208 && p.y >= 16 && p.y <= 162, JSON.stringify([k, p])); assert.ok(!(p.x > 157 && p.y < 43), `${k}: not on the map`); assert.ok(Math.hypot(p.x - 208, p.y - 89) > 44, `${k}: apart`); }
  assert.equal(turnTo(0.45, 0), 0); assert.equal(turnTo(0.45, null), 1); assert.equal(turnTo(0.7, 0), 1);
  for (const row of [...Object.values(PLACES), rowIn("market"), rowIn("steps")].filter(Boolean)) assert.ok(row.way.find, "every row has its line");
});
