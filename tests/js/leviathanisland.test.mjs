// The Tide leviathan round its island (prototype adv_leviathan_island, advboss-isle.js): a dry place to stand at every
// moment, a leap that strands on dry sand only, nobody stuck or lost at sea, the fight won and begun again.
import { test } from "node:test";
import assert from "node:assert/strict";
import { AB, ON, make, newStart } from "./helpers-advresume.mjs";
import { walkIn } from "./helpers-places.mjs";
import * as SD from "../../web/js/game/advsealed.js";
import { wetAt } from "../../web/js/game/advboss-tide.js";
import { ISLE, drySide } from "../../web/js/game/advboss-isle.js";

const DT = 1 / 30, T = 16, SEEDS = [77, 3 * 7919, 7919, 5]; // (its sea on either side of the shore)
let clock = 1e6;
const me = (a) => a.inst.mine[a.inst.me], boss = (a) => a.foes.find((f) => f.id === a.guardian && !f.leave), way = (a) => a.things.find((t) => t.kind === "waystone");
const stand = (a, x, y) => a.ground.canStand(a.map, x, y, { type: me(a).type, species: me(a).species });
const run = (a, s, each = () => {}) => { const ev = []; for (let t = 0; t < s - 1e-9; t += DT) { ev.push(...AB.step(a, DT)); each(ev); } return ev; };
function wake(a) {
  const w = way(a); a.foes = []; a.points = -1e9; Object.assign(me(a), { x: w.x, y: w.y + 18, vx: 0, vy: 0 }); assert.ok(AB.openSeal(a, w.id).ok);
  for (let k = 0; k < 40 && a.seal; k++) { AB.sealAnswer(a, { remembered: true }, (clock += 9000)); if (a.seal && a.seal.got >= a.seal.need) AB.closeSeal(a); }
}
const ROADS = () => [{ area: "mistmere", label: { title: "moon" } }];
function fight(seed, how = ON) {
  const a = make(newStart("shore", seed), how, { roads: ROADS }).a; wake(a); walkIn(a);
  for (let k = 0; k < 400 && a.place.state !== "arena"; k++) AB.step(a, DT);
  run(a, 1.4); assert.ok(boss(a)); return a;
}
const whole = (a) => { for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; } };
/** Stays at `spot(f)` and does nothing else, until `done`; the creatures are kept whole. */
function stay(a, spot, done, most = 60) {
  for (let t = 0; t < most; t += DT) { const f = boss(a); if (!f || done(f)) return t; whole(a); Object.assign(me(a), { ...spot(f), vx: 0, vy: 0 }); AB.step(a, DT); }
  return null;
}
const dryTiles = (a, s) => { const o = s.isle, out = []; for (let y = Math.floor((o.y - o.ry) / T) - 2; y < (o.y + o.ry) / T + 2; y++) for (let x = Math.floor((o.x - o.rx) / T) - 2; x < (o.x + o.rx) / T + 2; x++) { const p = { x: x * T + 8, y: y * T + 8 }; if (!wetAt(a, s, p.x, p.y) && stand(a, p.x, p.y)) out.push(p); } return out; };

test("the leap strands it on dry sand, and only there", () => {
  for (const seed of SEEDS) {
    const a = fight(seed), s = () => boss(a).adv, o = s().isle; assert.ok(o);
    assert.ok(stay(a, () => ({ x: o.x, y: o.y }), (f) => f.adv.mode === "dry", 25) != null, `${seed}: strands on the sand`);
    assert.ok(stay(a, () => ({ x: o.x, y: o.y }), (f) => f.adv.mode === "swim", 10) != null);
    const wade = [0, Math.PI, 1.5, -1.5].map((g) => { for (let d = 0.9; d < 1.3; d += 0.02) { const p = { x: o.x + Math.cos(g) * o.rx * d, y: o.y + Math.sin(g) * o.ry * d }; if (wetAt(a, s(), p.x, p.y)) return stand(a, p.x, p.y) ? p : null; } return null; }).find(Boolean); assert.ok(wade);
    let leaps = 0, was = false; stay(a, () => wade, (f) => { const now = f.adv.mode === "leaps"; if (was && !now) leaps++; was = now; assert.notEqual(f.adv.mode, "dry", `${seed}: not in the water`); return leaps >= 2; }, 40); assert.equal(leaps, 2);
  }
});

test("the second half: the foam warns three seconds, one side stays dry, and the other is up before that one goes", () => {
  for (const seed of SEEDS) {
    const a = fight(seed), g = boss(a), o = g.adv.isle, P = a.hazard.parts.tide; run(a, 1); const all = dryTiles(a, g.adv).length; assert.ok(all > 40);
    g.hp = g.max * 0.45; const mid = () => drySide(g.adv) || { x: o.x, y: o.y };
    let warned = 0, least = 1e9, sides = new Set(), strands = 0, was = null;
    const look = (f) => {
      const n = dryTiles(a, f.adv).length; least = Math.min(least, n); if (f.adv.act2 && P.coming && !f.adv.set) warned += DT;
      if (f.adv.act2) { sides.add(f.adv.dry); if (f.adv.set) assert.ok(f.adv.next || !wetAt(a, f.adv, mid().x, mid().y), `${seed}: the dry side is dry`); }
      if (f.adv.mode === "dry" && was !== "dry") strands++; was = f.adv.mode; return strands >= 3;
    };
    assert.ok(stay(a, mid, look, 90) != null, `${seed}: three strandings on the dry side`);
    assert.ok(warned >= ISLE.comes - 0.1, `${seed}: warned ${warned}`); assert.equal(sides.size, 2); assert.ok(least >= 12, `${seed}: never fewer than ${least} dry tiles`); assert.ok(least < all / 2);
  }
});

test("a window open while the tide comes: nothing moves on, and nobody is hurt", () => {
  const a = fight(77), g = boss(a); run(a, 1); g.hp = g.max * 0.45; stay(a, () => ({ x: g.adv.isle.x, y: g.adv.isle.y }), (f) => f.adv.act2, 20);
  run(a, 1); const hp = me(a).hp; const left = a.hazard.cues.find((c) => c.part === "tide"); assert.ok(left);
  a.popUntil = a.inst.time + 2; const t0 = left.t; run(a, 2); assert.equal(me(a).hp, hp, "shielded behind a window"); assert.ok(left.t >= t0);
  run(a, ISLE.comes); assert.ok(g.adv.set && !g.adv.next && a.hazard.parts.tide.low === g.adv.set, "drawn and ruled by the same water");
});

test("every creature stays on the island and can walk to every dry spot of it; the rocks shut nobody in", () => {
  for (const seed of SEEDS) for (const [type, species] of [["grove", null], ["tide", "selkie"], ["spark", null], ["tide", "leviathan"], ["ember", null]]) {
    const a = fight(seed), s = boss(a).adv, o = s.isle, ok = (x, y) => a.ground.canStand(a.map, x, y, { type, species }), r = SD.reachable(a.map.cols, a.map.rows, T, ok, { x: o.x, y: o.y });
    for (const p of dryTiles(a, s)) assert.equal(r[Math.floor(p.y / T) * a.map.cols + Math.floor(p.x / T)], 1, `${seed} ${species || type}`);
    if (!species) for (let i = 0; i < r.length; i++) if (r[i] === 1) assert.ok(Math.hypot(((i % a.map.cols) * T + 8 - o.x) / o.rx, (Math.floor(i / a.map.cols) * T + 8 - o.y) / o.ry) < 1.5, `${seed} ${type}: no way off`);
  }
});

test("won: the sea lets the sandbar go, the water goes off the sand, and the way on is there", () => {
  for (const seed of SEEDS) for (const half of [0.9, 0.4]) {
    const a = fight(seed), g = boss(a); g.hp = g.max * half; stay(a, () => ({ x: g.adv.isle.x, y: g.adv.isle.y }), (f) => (half > 0.5 ? f.adv.mode === "swim" : !!f.adv.set), 20);
    a.finish = false; const ev = []; for (let k = 0; k < 4 && boss(a); k++) { g.under = false; AB.hurtFoe(a, g, g.max * 50, ev, { self: k > 0 }); } assert.ok(!boss(a), `${seed} ${half}`);
    run(a, 6); assert.equal(a.place.state, "won"); const out = a.things.find((t) => t.kind === "way_out"); assert.ok(out);
    const o = a.place.arena.isle, r = SD.reachable(a.map.cols, a.map.rows, T, (x, y) => stand(a, x, y), me(a)); assert.equal(r[Math.floor(out.y / T) * a.map.cols + Math.floor(out.x / T)], 1, `${seed} ${half}: the way on can be reached`);
    assert.ok(!a.hazard.parts.tide.own || a.hazard.parts.tide.letting, "its water lets go"); assert.ok(o);
  }
});

test("no letter capsule on the island; and with the switch off the fight is the one on the beach", () => {
  const a = fight(77); run(a, 0.2); a.capAt = a.inst.time; a.capsules = 0; const n = a.things.length; run(a, 1, () => whole(a)); assert.equal(a.things.filter((t) => t.kind === "capsule").length, 0); assert.ok(a.things.length <= n);
  const b = fight(77, { ...ON, isle: false }); run(b, 0.5); assert.ok(!boss(b).adv || !boss(b).adv.isle); assert.equal(b.place.arena.isle, undefined);
});

test("a creature that falls is followed by the next one on the island, wherever the leviathan is, in both halves", () => {
  for (const seed of SEEDS) for (const half of [1, 0.45]) {
    const a = fight(seed), g = boss(a), o = g.adv.isle; run(a, 1); g.hp = g.max * half; if (half < 1) stay(a, () => ({ x: o.x, y: o.y }), (f) => !!f.adv.set, 20);
    for (let k = 0; k < 2; k++) {
      const m = me(a); m.hp = 0.5; m.grace = 0; let t = 0; for (; t < 60 && me(a) === m; t += DT) { if (!m.fainted) { m.hp = Math.min(m.hp, 0.5); Object.assign(m, { x: o.x, y: o.y }); } else { const i = a.inst.mine.findIndex((c) => !c.fainted); AB.input(a, { swap: i }); } AB.step(a, DT); }
      assert.notEqual(me(a), m, `${seed}: the next one`); const n = me(a); assert.ok(Math.hypot((n.x - o.x) / o.rx, (n.y - o.y) / o.ry) <= 1.3 && stand(a, n.x, n.y), `${seed} ${half}: ${Math.round(n.x - o.x)}, ${Math.round(n.y - o.y)}`);
    }
  }
});

test("it rises behind the island before the fight: until that picture is gone nothing else of it is drawn, and it is never worn down in the air", () => {
  const a = make(newStart("shore", 77), ON, { roads: ROADS }).a; wake(a); walkIn(a); for (let k = 0; k < 400 && a.place.state !== "arena"; k++) AB.step(a, DT);
  let seen = 0; for (let t = 0; t < 1.6; t += DT) { AB.step(a, DT); const f = boss(a); if (f && a.inst.time - a.place.fightAt < 1.15) { assert.ok(f.hidden, "hidden"); seen++; } } assert.ok(seen > 10 && !boss(a).hidden && boss(a).adv.isle);
  let air = 0; const o = boss(a).adv.isle; stay(a, () => ({ x: o.x, y: o.y }), (f) => { if (f.adv.mode === "leaps") { air++; const hp = f.hp; AB.hurtFoe(a, f, f.max, []); assert.equal(f.hp, hp); } return f.adv.mode === "dry"; }, 25);
  assert.ok(air > 3); AB.step(a, DT); const f = boss(a); assert.ok(!f.under); const hp = f.hp; AB.hurtFoe(a, f, 20, []); assert.ok(f.hp < hp, "and on the sand it can be hit");
});

test("half its health gone while it lies there: it goes back into the sea and the tide comes, never skipped", () => {
  const a = fight(77), o = boss(a).adv.isle, mid = () => ({ x: o.x, y: o.y }); assert.ok(stay(a, mid, (f) => f.adv.mode === "dry", 25) != null);
  const g = boss(a); g.hp = g.max * 0.5; const t = stay(a, mid, (f) => f.adv.mode === "back", 5); assert.ok(t != null && t < 0.2); assert.ok(stay(a, mid, (f) => !!f.adv.act2 && !!f.adv.set, 12) != null);
});
