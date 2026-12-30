// The way in before its flashcards: solid, with a button anywhere before it or at its sides, and a tap on it does the same (Chris, 2026-12-30:
// "it should be a solid thing that you can't walk through, and it should be a button that you press").
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as PL from "../../web/js/game/bossplaces.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";

const DT = 1 / 30, W = { type: "grove", species: null };
const ON = { ...realRules(), places: true, walkIn: true, bossIdeas: true, bossesNew: true, floors: true, levelArt: true, minibosses: true, wagon: true, big: true, jump: true };
const make = (id, seed) => { const a = AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask: null, rand: rng(seed), seed, v2: true, roads: () => [], ...ON }); a.points = -1e9; a.foes = a.foes.filter((f) => f.show && f.show.asleep); return a; };
const ZONES = ["fort", "archive", "dungeon", "storm", "pass", "mines", "willow", "ember", "mistmere", "grotto", "shore", "wells", "market", "steps"];
const me = (a) => a.inst.mine[a.inst.me], way = (a) => a.things.find((t) => t.kind === "waystone"), step = (a, n, ev = []) => { for (let k = 0; k < n; k++) { a.foes = []; a.points = -1e9; ev.push(...AB.step(a, DT)); } return ev; };
/** Where one can stand round it: before it, and at both sides, up to 30 px off its edge. */
function spots(a) {
  const w = way(a), out = []; for (let y = w.y - 20; y <= w.y + 60; y += 6) for (let x = w.x - 140; x <= w.x + 140; x += 6) { const r = PL.reachOf(a, w, { x, y }); if (r !== null && r > 2 && r < 30 && a.ground.canStand(a.map, x, y, W)) out.push({ x, y }); }
  return out;
}
test("the button is there everywhere before it and at its sides, in every zone; a nearer chest or bell keeps its own", () => {
  for (const id of ZONES) for (const seed of [7, 21]) {
    const a = make(id, seed), w = way(a); a.things = [w, ...a.things.filter((t) => t.kind === "sleeping_boss")]; const all = spots(a); assert.ok(all.length > 20, `${id}: ${all.length} spots`);
    for (const p of all) { Object.assign(me(a), p); a.nearKeep = null; const n = AB.nearThing(a); assert.ok(n && n.thing === w.id && n.kind === "waystone" && n.can, `${id} ${seed}: at ${p.x - w.x},${p.y - w.y}`); }
    assert.ok(all.some((p) => p.x < w.x - 20) && all.some((p) => p.x > w.x + 20), `${id}: left and right of it`); a.nearKeep = null; Object.assign(me(a), { x: w.x, y: w.y + 120 }); assert.ok(!AB.nearThing(a) || AB.nearThing(a).kind !== "waystone", `${id}: not from afar`);
  }
});
test("a tap on the thing itself walks over and opens its flashcards, wherever on it; a tap elsewhere calls that off", () => {
  for (const id of ZONES) for (const dy of [-4, -30, -60]) {
    const a = make(id, 7), w = way(a); a.things = [w, ...a.things.filter((t) => t.kind === "sleeping_boss")]; const s = a.ground.safeSpotNear(a.map, w.x + 10, w.y + 90, W, { from: { x: w.x, y: w.y + 26 } }); if (!s) continue; Object.assign(me(a), { x: s.x, y: s.y });
    AB.input(a, { goTo: { x: w.x + 6, y: w.y + dy } }); const ev = step(a, 300); assert.equal(ev.filter((e) => e.kind === "way-press").length, 1, `${id} ${dy}: ${Math.round(me(a).x - w.x)},${Math.round(me(a).y - w.y)}`); assert.ok(AB.openSeal(a, w.id).ok, id);
  }
  const a = make("fort", 7), w = way(a); Object.assign(me(a), { x: w.x, y: w.y + 70 }); AB.input(a, { goTo: { x: w.x, y: w.y - 20 } }); step(a, 3); AB.input(a, { goTo: { x: w.x, y: w.y + 60 } }); assert.equal(step(a, 200).filter((e) => e.kind === "way-press").length, 0);
});
test("one can't walk through it: pushed at from the front and the sides it holds", () => {
  for (const id of ZONES) {
    const a = make(id, 7), w = way(a); for (const [x, y, mx, my] of [[0, 40, 0, -1], [-14, 40, 0, -1], [14, 40, 0, -1]]) { const s = a.ground.canStand(a.map, w.x + x, w.y + y, W); if (!s) continue; Object.assign(me(a), { x: w.x + x, y: w.y + y, vx: 0, vy: 0 }); AB.input(a, { goTo: null, move: { x: mx, y: my } }); step(a, 60); AB.input(a, { move: null }); assert.ok(me(a).y > w.y - 22, `${id}: from ${x} it came to ${Math.round(me(a).x - w.x)},${Math.round(me(a).y - w.y)}`); }
  }
});
test("no find lies beside a way in, and where a secret's own button is near, the way in wins before it", () => {
  for (const id of ZONES) for (let seed = 1; seed <= 12; seed++) { // (100 maps of each looked at once, 2026-12-30)
    const a = make(id, seed), w = way(a), at = `${id} ${seed}`;
    for (const t of a.things) { if (t === w || t.secret || t.marks || t.patches || t.crate || t.slab || t.kind === "sleeping_boss" || t.kind === "stone_guide") continue; const r = PL.reachOf(a, w, t); assert.ok(r === null || r >= PL.FREE, `${at}: ${t.kind} ${Math.round(r)} px beside it`); }
    const s = a.ground.safeSpotNear(a.map, w.x, w.y + 20, W, { from: { x: w.x, y: w.y + 26 } }); if (!s || PL.reachOf(a, w, s) > 24) continue; Object.assign(me(a), { x: s.x, y: s.y }); a.nearKeep = null; const n = AB.nearThing(a); assert.ok(n && n.thing === w.id, `${at}: ${JSON.stringify(n)}`);
  }
});
