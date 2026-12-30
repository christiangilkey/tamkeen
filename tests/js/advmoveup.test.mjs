// Adventure's move upgrades (prototype "adv_move_ups", the owner 2026-12-23: "certain items can affect moves. Like make
// one of your moves better or whatever by a percentage basis"; web/js/game/advmoveup.js).
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as IT from "../../web/js/game/advitems.js";
import * as CO from "../../web/js/game/advcombo.js";
import * as MU from "../../web/js/game/advmoveup.js";
import * as LB from "../../web/js/game/livebattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";
import { PROTOTYPES } from "../../web/js/prototype.js";

const area = (over = {}, seed = 7) => {
  const rand = rng(seed);
  return AB.newArea({ team: fighters(null, wildTeam(rand, 3)), cards: 400, ask: null, rand, seed, ...realRules({ moveUps: true, combos: true, cardMode: true, finish: true, v2: true, ...over }) });
};
const meOf = (a) => LB.current(a.inst, "me");
function row(a, spots) {
  const m = meOf(a), from = a.foes.find((f) => !f.fly && !f.guardian);
  const out = spots.map(([x, y]) => ({ ...structuredClone({ ...from, guard: undefined, path: null }), id: ++a.seq, x: m.x + x, y: m.y + y, nextAt: 1e9, max: 5000, hp: 5000, hidden: false }));
  a.foes.length = 0; a.foes.push(...out); a.points = -1e9; a.engaged = out[0].id;
  a.ground = { ...a.ground, terrainAt: () => null, canStand: () => true };
  return out;
}
/** Use `move` on the foe aimed at and give what it lost. */
function strike(a, f, move) {
  AB.input(a, { aimMoment: false, attack: move });
  const hp = f.hp;
  for (let i = 0; i < 120 && f.hp === hp; i++) AB.step(a, 1 / 60);
  return hp - f.hp;
}

test("off for everyone: nothing in the pools, the book or the saved run", () => {
  assert.equal(ON.adv_move_ups, true);
  assert.equal(realRules().moveUps, false);
  for (const id of MU.UP_IDS) assert.ok(!IT.itemsOfTier(IT.itemById(id).tier).some((i) => i.id === id), id);
  const a = area({ moveUps: false });
  const ev = AB.addItem(a, "lead_sinker");
  assert.ok(!ev[0].place && !a.run.ups);
  assert.ok(AB.view(a).moves.every((m) => !m.ups));
  assert.ok(!("ups" in AB.result(a)) && !("ups" in A.cleanRun(A.newRun())));
});

test("on, the first four are in the pools; the Lamp oil only with the chain effects", () => {
  IT.forceProto("adv_move_ups", true); IT.forceProto("adv_combos", false);
  const inPools = () => MU.UP_IDS.filter((id) => IT.itemsOfTier(IT.itemById(id).tier).some((i) => i.id === id)).sort();
  assert.deepEqual(inPools(), ["coiled_spring", "fish_hook", "lead_sinker"]);
  IT.forceProto("adv_combos", true);
  assert.deepEqual(inPools(), ["coiled_spring", "fish_hook", "lamp_oil", "lead_sinker"]);
  IT.forceProto("adv_move_ups", null); IT.forceProto("adv_combos", null);
});

test("an upgrade sits on one attack, by place: the player's pick, kept when creatures swap; more copies join it", () => {
  const a = area(), m = meOf(a), list = MU.attacksOf(m);
  assert.ok(AB.addItem(a, "lead_sinker").find((e) => e.kind === "item").place, "the screen asks");
  assert.ok(AB.putUp(a, "lead_sinker", list[1]));
  assert.ok(!AB.addItem(a, "lead_sinker").find((e) => e.kind === "item").place, "asked once");
  assert.deepEqual(AB.view(a).moves.filter((x) => x.ups).map((x) => x.id), [list[1]]);
  const other = a.inst.mine.find((f) => f !== m);
  assert.deepEqual(MU.upsOn(a, other, MU.attacksOf(other)[1]), ["lead_sinker"]);
  assert.ok(!AB.putUp(a, "lead_sinker", "guard") && !AB.putUp(a, "fish_hook", list[0]), "never on a guard, nor one not held");
});

test("the Lead sinker: 25% harder a copy, on its attack alone", () => {
  const hit = (n, at) => {
    const a = area(), m = meOf(a), [f] = row(a, [[30, 0]]), list = MU.attacksOf(m);
    a.combos = null;
    for (let i = 0; i < n; i++) AB.addItem(a, "lead_sinker");
    if (n) AB.putUp(a, "lead_sinker", list[at]);
    return strike(a, f, list[0]);
  };
  const plain = hit(0, 0);
  assert.ok(plain > 0);
  assert.ok(Math.abs(hit(1, 0) / plain - 1.25) < 0.01 && Math.abs(hit(2, 0) / plain - 1.5) < 0.01);
  assert.equal(hit(2, 1), plain);
});

test("the Coiled spring: its attack is ready 25% sooner, the others as before", () => {
  const wait = (at) => {
    const a = area(), m = meOf(a), list = MU.attacksOf(m);
    row(a, [[30, 0]]);
    if (at !== null) { AB.addItem(a, "coiled_spring"); AB.putUp(a, "coiled_spring", list[at]); }
    m.cd[list[0]] = 3;
    let t = 0;
    while (m.cd[list[0]] > 0 && t < 5) { AB.step(a, 1 / 60); t += 1 / 60; }
    return t;
  };
  assert.ok(Math.abs(wait(0) / wait(null) - 0.75) < 0.03);
  assert.ok(Math.abs(wait(1) - wait(null)) < 0.03);
});

test("the Lamp oil leaves oil instead of the creature's own coat; the Fish hook pulls the others in", () => {
  const a = area(), m = meOf(a), fs = row(a, [[30, 0], [100, 0], [30, 160]]), list = MU.attacksOf(m);
  AB.addItem(a, "lamp_oil"); AB.addItem(a, "fish_hook");
  AB.putUp(a, "lamp_oil", list[0]); AB.putUp(a, "fish_hook", list[0]);
  const gap = Math.hypot(fs[1].x - fs[0].x, fs[1].y - fs[0].y), far = [fs[2].x, fs[2].y];
  assert.ok(strike(a, fs[0], list[0]) > 0);
  assert.equal(CO.coatNow(a, fs[0]), "oil");
  assert.ok(Math.hypot(fs[1].x - fs[0].x, fs[1].y - fs[0].y) < gap - 20, "pulled in");
  assert.ok(Math.hypot(fs[2].x - far[0], fs[2].y - far[1]) < 12, "one out of its reach stays");
});

test("the places last the run and nothing unknown gets in", () => {
  const a = area(), list = MU.attacksOf(meOf(a));
  AB.addItem(a, "coiled_spring"); AB.putUp(a, "coiled_spring", list[2] || list[0]);
  const run = A.areaDone(A.newRun(), { ...AB.result(a), won: true });
  const kept = A.cleanRun(JSON.parse(JSON.stringify(run)));
  assert.deepEqual(kept.ups, { coiled_spring: list[2] ? 2 : 0 });
  assert.deepEqual(MU.cleanUps({ coiled_spring: 7, rope: 1, lead_sinker: 1 }), { lead_sinker: 1 });
});
