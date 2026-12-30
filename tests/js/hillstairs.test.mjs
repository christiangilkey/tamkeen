// The stone stairs up High pass's hills (prototype hill_stairs; advhillstairs.js): still pictures, the snow set only.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as HS from "../../web/js/game/advhillstairs.js";
import { clueSpot } from "../../web/js/game/bosshints.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const make = (area, seed, o = {}) => AB.newArea({ area, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: rng(seed + 1), seed: seed * 977, jump: true, high: true, hillStairs: true, crew: true, big: true, minibosses: true, finds: true, secrets2: true, shops: true, levelArt: true, foesNew: true, bossesNew: true, places: true, bossIdeas: true, roles: true, ...o });
const W = { type: "grove", species: null };

test("in the snow every way up is a stair with a picture, and nothing stands on it, at its foot or at its head", () => {
  let n = 0;
  for (let s = 1; s <= 10; s++) {
    const a = make("pass", s), S = a.hillStairs, ramps = a.map.high.hills.reduce((k, h) => k + (h.ramps || []).length, 0);
    assert.equal(S.length, ramps, "all of them"); n += S.length;
    for (const p of a.map.props) for (let k = 0; k < (p.w || 1); k++) assert.ok(!HS.inKeep(S, p.x + k, p.y), `${p.adv || p.id} at a stair`);
    for (const t of a.things) if (t.kind !== "satchel" && t.kind !== "big") assert.ok(!HS.nearStair(S, t.x, t.y), t.kind);
    for (const q of S) for (let y = q.y0 - 14; y < q.y1 + 20; y += 8) for (const x of [q.x0 + 8, q.x1 - 8]) assert.ok(a.ground.canStand(a.map, x, y, W), `${q.look}: walked`);
  }
  for (let s = 1; s <= 8; s++) { // (the carved stone that hints at the boss)
    const a = make("pass", s), p = clueSpot(a, a.things.find((t) => t.kind === "waystone"), a.inst.mine[a.inst.me]); assert.ok(p, "it still finds room");
    for (const dx of [-30, 0, 30]) for (const dy of [-16, 0, 16]) assert.ok(!HS.nearStair(a.hillStairs, p.x + dx, p.y + dy));
  }
  assert.ok(n > 40);
  for (const f of HS.stairFiles()) { const b = fs.readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [48, /s3/.test(f) ? 48 : 32], f); }
});

test("one goes up step by step: shown a few px higher on each, never with a jump, and flat again at both ends", () => {
  const a = make("pass", 3);
  for (const s of a.hillStairs) {
    const x = (s.x0 + s.x1) / 2; let was = 0, top = 0;
    for (let y = s.y1 + 4; y > s.y0 - 4; y -= 0.5) { const h = HS.heightAt(a.hillStairs, { x, y }); assert.ok(Math.abs(h - was) <= 0.8, `${s.look} ${y}: ${was} -> ${h}`); was = h; top = Math.max(top, h); }
    assert.ok(top > 2 && top <= HS.LIFT); assert.equal(was, 0);
  }
  const s = a.hillStairs[0], m = a.inst.mine[a.inst.me]; Object.assign(m, { x: (s.x0 + s.x1) / 2, y: s.y1 - 3 }); const v = AB.view(a); assert.equal(v.me.sortY, m.y); assert.ok(v.me.y < m.y);
});

test("the other zones keep their ramps, and with the switch off the snow does too", () => {
  for (const area of ["shore", "ember", "willow", "mistmere"]) assert.equal(make(area, 2).hillStairs, null, area);
  const a = make("pass", 2, { hillStairs: false }); assert.equal(a.hillStairs, null); assert.equal(a.map.high.stairs, undefined);
});
