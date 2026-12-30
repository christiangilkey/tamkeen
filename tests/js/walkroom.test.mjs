// Room before every way in, and a wide way through it (Chris, 2026-12-30: "I don't want it to block the path"; "the area that you walk to
// enter it is like big enough to where it encompasses the places the player is likely to walk into. Like not just a specific small point").
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as PL from "../../web/js/game/bossplaces.js";
import * as WAYS from "../../web/js/game/bossplace-ways.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";
import { ON, make, newStart } from "./helpers-advresume.mjs";

const T = 16, DT = 1 / 30, W = { type: "grove", species: null }, me = (a) => a.inst.mine[a.inst.me], way = (a) => a.things.find((t) => t.kind === "waystone");
const RULES = { ...realRules(), places: true, walkIn: true, grand: true, bossIdeas: true, bossesNew: true, floors: true, levelArt: true, minibosses: true, wagon: true, big: true, jump: true };
const ZONES = ["fort", "archive", "dungeon", "storm", "pass", "mines", "willow", "ember", "mistmere", "grotto", "shore", "wells", "market", "steps"];

test("room before it in every zone: nearly always six rows, six tiles wide", () => {
  for (const id of ZONES) {
    let few = 0; for (let seed = 1; seed <= 8; seed++) {
      const a = AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask: null, rand: rng(seed), seed, v2: true, roads: () => [], ...RULES }), w = way(a), tx = Math.floor(w.x / T), ty = Math.floor((w.y - 6) / T), on = (x, y) => a.ground.canStand(a.map, x * T + 8, y * T + 8, W);
      let rows = 0; for (let r = 1; r <= 6; r++) { let l = 0, q = 0; while (l < 9 && on(tx - l - 1, ty + r)) l++; while (q < 9 && on(tx + q + 1, ty + r)) q++; if (on(tx, ty + r) && l + q + 1 >= 6) rows++; }
      if (rows < 4) few++; assert.ok(rows >= 2, `${id} ${seed}: ${rows}`);
    }
    assert.ok(few <= 2, `${id}: ${few} of 8 are tight`);
  }
});
/** The way in of `area`, open; null where the boss comes by himself or the sea opens. */
function opened(area) {
  const a = make(newStart(area, 5), { ...ON, grand: true }).a, p = a.place; a.foes = []; a.points = -1e9; const w = way(a), m = me(a); m.x = w.x; m.y = w.y + 22; if (a.world) a.world.seen = true;
  AB.openSeal(a, w.id); for (let k = 0, now = 1e6; k < 40 && a.seal; k++) { AB.sealAnswer(a, { remembered: true }, (now += 9000)); if (a.seal && a.seal.got >= a.seal.need) AB.closeSeal(a); }
  for (let k = 0; k < 400 && !(p.state === "open" && p.ready); k++) { a.foes = []; AB.step(a, DT); }
  if (p.state !== "open" || p.walks || p.breach) return null; p.away = true; if (p.row.enter === "fall") p.broke = true; return { a, p, m, w };
}
test("open: walking roughly at it leads in from twelve sides, by stick, keys and tap, small and wide; walking along beside it never does", () => {
  let n = 0, shut = 0;
  for (const area of ZONES) {
    const base = opened(area); if (!base) continue; n++; const f = WAYS.faceOf(base.p.row.enter, base.w, base.p.mouth, null), mid = { x: (f.x0 + f.x1) / 2, y: Math.min(base.p.mouth.y1 ?? base.p.mouth.y, f.y1 - 24) }, foot = f.y1;
    const at = (o, x, y) => { const s = o.a.ground.safeSpotNear(o.a.map, x, y, { type: o.m.type, species: o.m.species }, { from: { x: mid.x, y: foot + 20 } }); Object.assign(o.m, { x: s.x, y: s.y, vx: 0, vy: 0 }); AB.input(o.a, { goTo: null }); };
    for (let i = 0; i < 12; i++) { // (by turns: each side with one way to steer and one size)
      const how = ["stick", "keys", "tap"][i % 3], o = opened(area), an = ((8 + (i * 164) / 11) * Math.PI) / 180; if (i % 2) o.m.species = "leviathan"; at(o, mid.x + Math.cos(an) * 90, foot + Math.sin(an) * 90);
      const walled = [0.2, 0.35, 0.5].some((k) => !o.a.ground.canStand(o.a.map, o.m.x + (mid.x - o.m.x) * k, o.m.y + (foot + 6 - o.m.y) * k, W)); if (walled) { shut++; continue; } // (a house or a fence of the village stands between: nobody walks straight there)
      for (let k = 0; k < 240 && o.p.state === "open"; k++) {
        const dx = mid.x - o.m.x, dy = mid.y - o.m.y, d = Math.hypot(dx, dy) || 1; o.a.foes = [];
        if (how === "tap") { if (!k) AB.input(o.a, { goTo: { ...mid } }); } else AB.input(o.a, { move: how === "stick" ? { x: dx / d, y: dy / d } : { x: Math.abs(dx) > 10 ? Math.sign(dx) * 0.7 : 0, y: Math.abs(dy) > 6 ? Math.sign(dy) * 0.7 : 0 } }); AB.step(o.a, DT);
      }
      assert.notEqual(o.p.state, "open", `${area}: side ${i} by ${how}`);
    }
    for (const dy of [4, 24]) { const o = opened(area); at(o, mid.x - 90, foot + dy); for (let k = 0; k < 120 && o.m.x < mid.x + 80; k++) { o.a.foes = []; AB.input(o.a, { move: { x: 1, y: 0 } }); AB.step(o.a, DT); } if (base.p.row.enter !== "fall") assert.equal(o.p.state, "open", `${area}: along, ${dy} px before it`); }
  }
  assert.ok(n >= 10 && shut <= 10, `${n} ${shut}`);
});
test("shut: the button in a wide half circle before it", () => {
  for (const id of ZONES) { const a = AB.newArea({ area: id, team: fighters(null, wildTeam(rng(7), 3)), cards: 400, ask: null, rand: rng(7), seed: 7, v2: true, roads: () => [], ...RULES }), w = way(a); a.foes = []; a.things = [w]; Object.assign(me(a), a.ground.safeSpotNear(a.map, w.x + 12, w.y + 50, W, { from: { x: w.x, y: w.y + 24 } })); if (PL.reachOf(a, w, me(a)) < PL.REACH.front) assert.equal((AB.nearThing(a) || {}).kind, "waystone", id); }
});
