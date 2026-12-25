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
