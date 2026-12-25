// The guardians with one idea each, in the levels as they are with every hidden switch on (hills, second floors, the new
// ground): what they put down, and where they stand, is on the ground of the fight (web/js/game/advreach.js). The maps
// named here are the ones where, before that, a rod stood up on a hill or a vent lay where nobody could walk.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as HG from "../../web/js/game/advheight.js";
import * as HZ from "../../web/js/game/advhazards.js";
import { joined, walksFrom } from "../../web/js/game/advreach.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { guardian } from "../../tools/game_sim/walkout.mjs";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const ALL = { v2: true, breakProps: true, roles: true, jump: true, high: true, floors: true, levelArt: true, bossIdeas: true };
const area = (id, seed, o = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: rng(seed * 31 + 7), seed, auto: false, ...ALL, ...o });
const foot = { type: "grove", species: null };

test("the walk to a spot: round a wall is far, through one there is none", () => {
  const rows = ["..........", "....#.....", "....#.....", "....#.....", "..........", "##########", ".........."], map = { cols: 10, rows: 7 };
  const w = walksFrom(map, 24, 40, (x, y) => rows[Math.floor(y / 16)][Math.floor(x / 16)] === ".");
  assert.ok(w.far(56, 40) < 40, "along open ground: about the straight way");
  assert.ok(w.far(104, 40) > 90, "behind the wall: the way round it");
  assert.equal(w.far(24, 104), Infinity, "past a wall with no gap: no way at all");
});

test("whatever a guardian puts down, one can walk to it, on its own level and floor", () => {
  const things = (f) => { const s = f.adv || {}; return [...(s.rods || []), ...(s.lights || []), ...(s.lying || []), ...(s.bars || []), ...(s.chains || [])]; };
  for (const [id, seeds] of Object.entries({ storm: [17, 32], ember: [11, 23], fort: [3, 38], shore: [8, 26], grotto: [3, 8], dungeon: [1, 2], mines: [23], mistmere: [4], archive: [5, 26] })) for (const seed of seeds) {
    const a = area(id, seed), f = guardian(a), m = a.inst.mine[a.inst.me], seen = new Set();
    assert.ok(f && a.bossIdeas, id);
    let n = 0;
    for (let t = 0; t < 14 && !a.over && f.hp > 0; t += 1 / 30) {
      a.foes = a.foes.filter((o) => o === f || o.of === f.id || o.jarOf === f.id);
      for (const c of a.inst.mine) { c.hp = c.max; c.fainted = false; }
      if (t > 5 && t < 5.05) f.hp = f.max * 0.45; // (and its second half)
      AB.step(a, 1 / 30);
      assert.equal(AB.floorOf(a, f), AB.floorOf(a, m), `${id}, seed ${seed}: the guardian is on the fight's floor`);
      const vents = ((a.hazard && a.hazard.parts.vents && a.hazard.parts.vents.list) || []).filter((v) => v.boss);
      for (const p of [...things(f), ...vents]) {
        const key = `${Math.round(p.x)},${Math.round(p.y)}`;
        if (seen.has(key)) continue;
        seen.add(key); n++;
        const at = { inst: a.inst, map: a.map, high: a.high };
        assert.equal(AB.floorOf(a, p), AB.floorOf(a, f), `${id}, seed ${seed}: on this floor`);
        assert.ok(HG.reaches(HG.levelAt(a.high, f.x, f.y), HG.rampAt(a.high, f.x, f.y), HG.levelAt(a.high, p.x, p.y), HG.rampAt(a.high, p.x, p.y)), `${id}, seed ${seed}: at ${key}, on its level`);
        assert.ok(joined(at, { x: m.x, y: m.y }, p.x, p.y, (x, y) => a.ground.canStand(a.map, x, y, foot)), `${id}, seed ${seed}: the player can walk to ${key}`);
      }
    }
    if (["storm", "ember"].includes(id)) assert.ok(n >= 3, `${id}, seed ${seed}: ${n} things to use`);
  }
});

/** One mini boss's fight, the player going round it, every hit point given back; `each(a, f, m)` at every step. */
function bout(id, areaId, seed, each, secs = 26) {
  const a = area(areaId, seed, { minibosses: true, bossesNew: true, foesNew: true }), f = id === "witness" ? guardian(a) : a.foes.find((q) => q.kind === id), can = (x, y) => a.ground.canStand(a.map, x, y, foot);
  assert.ok(f, `${id} is in ${areaId}, seed ${seed}`);
  each(a, f, null, can);
  const me = () => a.inst.mine[a.inst.me], at = { inst: a.inst, map: a.map, high: a.high }, spot = Array.from({ length: 64 }, (_, k) => ({ x: f.x + Math.cos(k * 0.785) * (88 + (k >> 3) * 8), y: f.y + Math.sin(k * 0.785) * (88 + (k >> 3) * 8) })).find((q) => can(q.x, q.y) && joined({ ...at }, { x: f.x, y: f.y }, q.x, q.y, can));
  assert.ok(spot, `${id}, seed ${seed}: room to stand by it`);
  Object.assign(me(), spot, { vx: 0, vy: 0 });
  let hit = 0, n = 0;
  for (let t = 0; t < secs && !a.over && f.hp > 0; t += 1 / 30) {
    a.foes = a.foes.filter((o) => o === f || o.of === f.id);
    for (const c of a.inst.mine) { c.hp = c.max; c.fainted = false; }
    if (t > secs * 0.5 && t < secs * 0.5 + 0.05) f.hp = Math.min(f.hp, f.max * 0.45);
    if (a.inst.quiz && a.inst.quiz.card) AB.cardAnswer(a, { remembered: true, ms: 2000, word: "word" });
    else if (a.inst.aiming) AB.fire(a);
    else {
      const m = me(), z = a.zones.find((q) => q.foe === f.id && !q.landed && q.r && Math.hypot(q.x - m.x, q.y - m.y) < q.r + 12), away = z ? Math.atan2(m.y - z.y, m.x - z.x) : t * 0.9, r = z ? z.r + 30 : 40, c = z || f;
      AB.input(a, { goTo: { x: c.x + Math.cos(away) * r, y: c.y + Math.sin(away) * r } });
      if (t - hit > 2.2 && !f.hidden) { hit = t; AB.input(a, { attack: m.moves[n++ % m.moves.length] }); }
    }
    AB.step(a, 1 / 30);
    each(a, f, me(), can);
  }
}
const WANTED = { gold_lump: 1, horn_stone: 1, miner_lamp: 1, magic_hat: 1, bait_fish: 1, stone: 1 }; // (what a fight asks you to use; the trail that leads there is only looked at)
test("El Testigo and the eight mini bosses, in the levels as they are with every switch on: the gold, stones, lamps, hats, fish and prints can be walked to", () => {
  const found = {};
  for (const [id, where] of Object.entries({ witness: { wells: [1, 4] }, alicanto: { wells: [1, 5] }, dokkaebi: { willow: [1, 8, 10] }, dahu: { pass: [2, 6, 10, 12] }, karkadann: { ember: [1, 9] }, kui: { storm: [3] }, bluecap: { grotto: [1, 4], mines: [2] }, berberoka: { mistmere: [4, 9] }, amphisbaena: { dungeon: [4, 11], fort: [1, 8] } })) for (const [areaId, seeds] of Object.entries(where)) for (const seed of seeds) {
    const seen = new Set(); let fell = false;
    bout(id, areaId, seed, (a, f, m, can) => {
      const list = [...a.things.filter((t) => t.of === f.id && WANTED[t.kind]), ...(m && id === "dokkaebi" ? ((f.show && f.show.prints) || []).filter((p) => p.last).map((p) => ({ kind: "print", x: p.x, y: p.y })) : [])];
      for (const p of list) {
        const key = `${p.kind} ${Math.round(p.x)},${Math.round(p.y)}`;
        if (seen.has(key)) continue;
        seen.add(key); found[p.kind] = (found[p.kind] || 0) + 1;
        assert.equal(AB.floorOf(a, p), AB.floorOf(a, f), `${id}, ${areaId}, seed ${seed}: ${key} on its floor`);
        const by = (q) => joined({ inst: a.inst, map: a.map, high: a.high }, { x: q.x, y: q.y }, p.x, p.y, can);
        assert.ok(by(f) || (m && by(m)), `${id}, ${areaId}, seed ${seed}: one can walk to ${key}`);
      }
      if (m && id === "dahu") { // (it leaps over rocks and hills, but goes down only where the player can walk up to it)
        const down = f.adv.mode === "down";
        if (down && !fell) { found.falls = (found.falls || 0) + 1; assert.ok(joined({ inst: a.inst, map: a.map, high: a.high }, { x: m.x, y: m.y }, f.x, f.y, can), `${areaId}, seed ${seed}: it fell where one can walk to it`); }
        fell = down;
      }
      if (m && id === "amphisbaena") assert.ok([[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]].some(([x, y]) => can(f.x + x, f.y + y)), `${areaId}, seed ${seed}: its head is not in a wall`);
    });
  }
  for (const k of ["gold_lump", "horn_stone", "miner_lamp", "magic_hat", "bait_fish", "print", "stone", "falls"]) assert.ok(found[k] >= 3, `${k}: ${found[k]} seen`);
});

test("the Tide leviathan's water never climbs a hill, at the bay or in High pass, and washes a sandbar away as before", () => {
  for (const [id, seeds] of Object.entries({ shore: [2, 19], pass: [5, 11] })) for (const seed of seeds) {
    const a = area(id, seed), f = guardian(a), top = HG.levelAt(a.high, f.home.x, f.home.y);
    let wet = 0, drawn = 0, shown = 0;
    for (let t = 0; t < 14; t += 1 / 30) {
      for (const c of a.inst.mine) c.hp = c.max;
      if (t > 6 && t < 6.05) f.hp = f.max * 0.45;
      AB.step(a, 1 / 30);
      const s = f.adv || {}, hv = AB.view(a).adv.hazard;
      if (s.set && s.set.size && !s.next) { drawn++; assert.ok(hv && hv.tide, `${id}, seed ${seed}: its water is on the screen too`); shown += hv.tide.state === "flood" && hv.tide.low.size === s.set.size ? 1 : 0; }
      for (const i of [...(s.next || []), ...(s.set || []), ...(s.washed || []).flatMap((q) => [...q.tiles])]) { wet++; assert.ok(!(a.high.level[i] > top), `${id}, seed ${seed}: water on the hill at ${i}`); }
    }
    assert.ok(wet > 0 && drawn > 100 && shown > drawn * 0.98, `${shown} of ${drawn}: ${id}, seed ${seed}: there is water`);
    if (id === "pass") { // (a tide lent for the fight: gone with it, and no other ever comes)
      HZ.letTide(a.hazard);
      for (let t = 0; t < 600; t += 0.5) { HZ.stepHazard(a.hazard, 0.5, []); assert.ok(!a.hazard.cues.length && a.hazard.parts.tide.state !== "flood"); }
    }
  }
});

test("with the prototype off a guardian stands by today's rule alone", () => {
  const a = area("storm", 17, { bossIdeas: false }), f = guardian(a);
  for (let k = 0; k < 90; k++) AB.step(a, 1 / 30);
  assert.equal(f.walks, undefined, "the walks are never counted");
});

test("the Amphisbaena never lies across a doorway: it hauls itself to open floor, so one can run round it", () => {
  for (const [areaId, seed] of [["fort", 15], ["fort", 3], ["dungeon", 12]]) {
    const a = area(areaId, seed, { minibosses: true }), f = a.foes.find((q) => q.kind === "amphisbaena"), m = a.inst.mine[a.inst.me], can = (x, y) => a.ground.canStand(a.map, x, y, foot);
    assert.ok(f, `${areaId}, seed ${seed}`);
    const round = (c) => Array.from({ length: 12 }, (_, i) => can(c.x + Math.cos(i * 0.5236) * 44, c.y + Math.sin(i * 0.5236) * 37)).filter(Boolean).length;
    const near = Array.from({ length: 48 }, (_, k) => ({ x: f.x + Math.cos(k * 0.785) * (60 + (k >> 3) * 8), y: f.y + Math.sin(k * 0.785) * (60 + (k >> 3) * 8) })).find((q) => can(q.x, q.y));
    const go = (secs) => { for (let t = 0; t < secs; t += 1 / 30) { a.foes = [f]; for (const c of a.inst.mine) { c.hp = c.max; c.fainted = false; } AB.step(a, 1 / 30); } };
    Object.assign(m, near, { vx: 0, vy: 0 }); go(1.5);
    assert.equal(f.adv.mode, "up", "awake");
    // the tightest spot near it where its middle fits, the player close by
    const tight = Array.from({ length: 400 }, (_, k) => ({ x: f.x + ((k % 20) - 10) * 12, y: f.y + (Math.floor(k / 20) - 10) * 12 })).filter((q) => can(q.x, q.y) && joined({ inst: a.inst, map: a.map, high: a.high }, { x: f.x, y: f.y }, q.x, q.y, can)).sort((p, q) => round(p) - round(q))[0];
    assert.ok(round(tight) <= 7, `${areaId}, seed ${seed}: a tight spot to begin with (${round(tight)} of 12)`);
    f.adv.c = { ...tight }; go(7);
    assert.ok(round(f.adv.c) >= 9, `${areaId}, seed ${seed}: open floor round it, ${round(f.adv.c)} of 12 (it began with ${round(tight)})`);
  }
});
