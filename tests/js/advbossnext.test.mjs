// The Marid, the Geode warden and the Nasnas, each with one idea (prototype adv_boss_ideas; web/js/game/advboss-marid.js,
// advboss-geode.js, advboss-nasnas.js): what each promises, in the real engine.
import "./fixtures/boss-alone.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { ROUND } from "./roundcanvas.mjs";
import * as AB from "../../web/js/game/advbattle.js";
import { STORM, catcher } from "../../web/js/game/advboss-marid.js";
import { GEODE, litSpots, toLight } from "../../web/js/game/advboss-geode.js";
import { TALE, TRICKS } from "../../web/js/game/advboss-collector.js";
import { HALVES } from "../../web/js/game/advboss-nasnas.js";
import { HIT_R, inside } from "../../web/js/game/crowdbattle.js";
import { attackPath } from "../../web/js/game/hurtshape.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";
import { bossDress, dressOf } from "../../web/js/game/advboss-dress.js";
import { doorSpots } from "../../web/js/game/advsealed.js";
import { DT, guardian, tried } from "../../tools/game_sim/walkout.mjs";

const areaOf = (area, s, o = {}) => { const rand = rng(s); return AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask: () => null, rand, seed: s, auto: false, ...realRules({ jump: false, bossIdeas: true, ...o }), met: o.met || [] }); };
const me = (a) => a.inst.mine[a.inst.me];
const put = (a, x, y) => { AB.input(a, { move: null }); Object.assign(me(a), { x, y, vx: 0, vy: 0 }); if (a.inst.ctl.me) Object.assign(a.inst.ctl.me, { dest: null, path: null }); };
const run = (a, secs, each = () => {}) => { const ev = []; for (let i = 0; i < secs / DT; i++) { for (const c of a.inst.mine) { c.hp = c.max; c.slow = 0; c.stun = 0; } ev.push(...AB.step(a, DT)); if (each(i * DT) === true) break; } return ev; };
const strike = (a, f, dmg = 10) => { const hp = f.hp; AB.hurtFoe(a, f, dmg, []); return hp - f.hp; };
const open = (area, seed, o) => { const a = areaOf(area, seed, o), f = guardian(a); a.foes = [f]; return { a, f }; };
const stand = (a, x, y) => a.ground.canStand(a.map, x, y, { type: me(a).type, species: me(a).species });
const until = (a, secs, ok) => { let got = false; run(a, secs, () => (got = !!ok())); return got; };

test("no road rises just below the lamp a beaten Marid leaves, where its label would hide it", () => {
  const all = { cols: 80, rows: 80, tile: 16, stand: () => true, starts: [{ x: 640, y: 700 }], near: { x: 640, y: 640 }, count: 3 }, hid = (d) => Math.abs(640 - d.x) < 100 && d.y > 616 && d.y < 770;
  const at = doorSpots({ ...all, things: [{ kind: "boss_rest", x: 640, y: 640 }] }); assert.equal(at.length, 3); assert.ok(!at.some(hid));
  assert.deepEqual(doorSpots({ ...all, things: [{ kind: "satchel", x: 100, y: 100 }] }), doorSpots({ ...all, things: [] }), "without one, as before");
});
test("the Marid's own rods: none of them stands on his lamp; beaten, he leaves it behind", () => {
  for (let seed = 1; seed <= 12; seed++) {
    const { a, f } = open("storm", seed); run(a, 0.3); const own = f.adv.rods.slice(-STORM.rods);
    assert.ok(f.adv.rods.length >= 3); assert.ok(f.show.came >= 0);
    const levels = new Set((f.adv.levels || []).map((r) => `${r.x},${r.y}`));
    for (const r of own) if (!levels.has(`${r.x},${r.y}`)) assert.ok(!(Math.abs(r.x - f.home.x) < 44 && r.y > f.home.y - 30 && r.y < f.home.y + 14), `seed ${seed}: a rod at ${r.x - f.home.x},${r.y - f.home.y}`);
    if (seed === 1) { strike(a, f, 1e5); const t = a.things.filter((q) => q.kind === "boss_rest"); assert.equal(t.length, 1); assert.ok(t[0].secret && t[0].x === Math.round(f.x) && t[0].y === Math.round(f.y)); }
  }
});
test("every attack of theirs can be walked out of, with no jump, the area's own dangers on", () => {
  for (const area of ["storm", "grotto", "mistmere"]) {
    const out = {};
    for (let s = 1; s <= 3; s++) { const { a, f } = open(area, s); tried(a, f, 60, out, { start: s, reach: 142, cues: true, parts: area === "mistmere" }); }
    for (const [id, t] of Object.entries(out)) { assert.ok(t.shut <= Math.max(1, t.n * 0.1), `${area} ${id}: no way out, ${t.shut} of ${t.n}`); assert.ok(t.hit <= Math.max(2, t.n * 0.2), `${area} ${id}: struck ${t.hit} of ${t.n}`); }
    for (const id of { storm: ["marid_bolt", "marid_call", "marid_throw"], grotto: ["geode_slam", "geode_sprout", "geode_dark"], mistmere: ["nas_leap", "nas_claw", "nas_drops"] }[area]) assert.ok(out[id], `${area}: ${id} was tried`);
  }
});

// ---------- the Marid ----------
test("a rod catches a bolt only between him and you; the first one on the line", () => {
  const rods = [{ id: 1, x: 60, y: 4, state: "up" }, { id: 2, x: 90, y: 4, state: "up" }, { id: 3, x: 30, y: 4, state: "bent" }];
  assert.equal(catcher(rods, 0, 0, 1, 0, 100).rod.id, 1); assert.equal(catcher(rods, 0, 0, 1, 0, 40), null); assert.equal(catcher(rods, 0, 0, 0, 1, 100), null);
});
test("his first bolt goes into a rod by itself; behind a rod you are safe and it takes a big piece of him, with no stun; a used rod bends and stands up again", () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const { a, f } = open("storm", seed); run(a, 0.2);
    assert.ok(f.adv.rods.length >= 3, `rods: ${f.adv.rods.length}`); const full = f.hp; assert.ok(until(a, 8, () => f.adv.back === 1), "the first bolt");
    assert.ok(Math.abs((full - f.hp) / f.max - STORM.back1) < 0.005); assert.ok(!(f.dizzy > 0)); const [a0, b0] = [strike(a, f), strike(a, f)]; assert.ok(a0 === b0 && a0 < 10 && a0 > 5, "a hit counts the same as ever");
    assert.ok(until(a, 4, () => a.zones.some((q) => q.foe === f.id && !q.landed)), "and he attacks again at once");
    let z = null, hits = 0, was = 0;
    assert.ok(until(a, 40, () => {
      const r = f.adv.rods.filter((o) => o.state === "up").sort((p, q) => Math.hypot(p.x - f.x, p.y - f.y) - Math.hypot(q.x - f.x, q.y - f.y))[0]; if (!r) return false;
      const n = Math.hypot(r.x - f.x, r.y - f.y), x = r.x + ((r.x - f.x) / n) * 24, y = r.y + ((r.y - f.y) / n) * 24;
      if (!z && stand(a, x, y)) put(a, x, y);
      z = a.zones.find((q) => q.move === "marid_bolt" && !q.landed) || z; if (z && z.hit) hits++;
      if (f.adv.back === 1) was = f.hp; assert.ok(!(f.dizzy > 0)); return f.adv.back === 2;
    }), `seed ${seed}: struck by his own bolt`); assert.ok(Math.abs((was - f.hp) / f.max - STORM.back) < 0.005, "one big piece, there and then");
    assert.equal(hits, 0); const bent = f.adv.rods.find((o) => o.state === "bent"); assert.ok(bent); assert.ok(until(a, STORM.bentS + 1, () => bent.state === "up"));
  }
});
test("the Marid looks where his thrown rod will come down, even while you run past him", () => {
  let throws = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const { a, f } = open("storm", seed); run(a, 1); f.hp = f.max * 0.45; let side = 1, k = 0, was = null;
    until(a, 25, () => {
      if (++k % 40 === 0) { side = -side; AB.input(a, { goTo: { x: f.x + side * 60, y: f.y + 20 } }); } // (to and fro in front of him)
      const z = a.zones.find((q) => q.move === "marid_throw" && !q.landed);
      if (z && z !== was) { was = z; throws++; if (Math.abs(z.x - f.x) > 2) assert.equal(f.face, z.x < f.x ? -1 : 1, `seed ${seed}`); }
      return false;
    });
  }
  assert.ok(throws >= 10, `${throws} throws`);
});

test("half beaten he tears them all out; each one he throws stands where it stuck, and is good for one bolt", () => {
  const { a, f } = open("storm", 2); run(a, 1); f.hp = f.max * 0.45; assert.ok(until(a, 12, () => f.adv.act2)); assert.equal(f.adv.rods.length, 0);
  const n0 = f.adv.back; let spot = null; assert.ok(until(a, 20, () => { const z = a.zones.find((q) => q.move === "marid_throw"); if (z) { spot = { x: z.x, y: z.y + 4 }; if (z.t > 0.4 && !z.landed) put(a, spot.x + 40, spot.y); } return f.adv.rods.length > 0; }));
  assert.ok(Math.hypot(f.adv.rods[0].x - spot.x, f.adv.rods[0].y - spot.y) < 3); const id = f.adv.rods[0].id;
  assert.ok(until(a, 40, () => { const r = f.adv.rods.find((o) => o.id === id); if (r && r.state === "up") { const n = Math.hypot(r.x - f.x, r.y - f.y); const x = r.x + ((r.x - f.x) / n) * 24, y = r.y + ((r.y - f.y) / n) * 24; if (stand(a, x, y)) put(a, x, y); } return f.adv.back > n0; })); assert.ok(!f.adv.rods.some((o) => o.id === id));
});
test("his first bolt shows the trick even when he has just walked up to a rod: into another, or the next bolt does it", () => {
  for (let seed = 1; seed <= 6; seed++) {
    const { a, f } = open("storm", seed); run(a, 0.3); const r = f.adv.rods[0]; f.home = { x: r.x + 6, y: r.y - 8 }; let near = 0;
    assert.ok(until(a, 14, () => { if (f.adv.wild) return f.adv.back >= 1; Object.assign(f, f.home); put(a, f.x - 14, f.y + 30); if (a.zones.some((z) => z.move === "marid_bolt" && z.rod === r.id)) near++; return false; }), `seed ${seed}`);
    assert.equal(near, 0);
  }
});
test("his own bolt never lands the last blow, and the Word Collector's borrowed one pays the same way: a piece of health, no stun", () => {
  const { a, f } = open("storm", 1); run(a, 0.2); f.hp = 5; assert.ok(until(a, 8, () => f.adv.back === 1)); assert.equal(f.hp, 1); assert.ok(!f.leave);
  assert.equal(TRICKS.marid.land({}, { caught: {} }), "home"); assert.equal(TRICKS.geode_warden.land({ me: { x: 0, y: 0 } }, { lights: [{ x: 0, y: 0, r: 42 }] }, {}, { hit: false }), "home"); assert.ok(TALE.word > 0 && TALE.first > TALE.word);
});
test("while he fights the sky is quiet, and every rod in sight is one of his; beaten, the level has its own back", () => {
  for (let seed = 1; seed <= 6; seed++) {
    const { a, f } = open("storm", seed), own = a.hazard.parts.lightning.rods.length; run(a, 6, () => { assert.ok(!a.hazard.cues.some((c) => c.part === "lightning" && !c.acted)); }); assert.ok(a.hazard.parts.lightning.rods.every((r) => Math.hypot(r.x - f.home.x, r.y - f.home.y) >= 320));
    strike(a, f, 1e6); assert.equal(a.hazard.parts.lightning.rods.length, own); assert.ok(a.hazard.calmUntil < 60);
  }
});

// ---------- the Geode warden ----------
test("the first hit breaks a piece off, it lights the cave, and the cave only grows lighter", () => {
  const { a, f } = open("grotto", 1); run(a, 0.2); const v0 = AB.view(a).adv.hazard.dark, before = v0.lights.length; assert.ok(v0.see >= 100 && v0.veil <= 0.65, "dim, not blind, from the first moment");
  strike(a, f, 12); run(a, 0.2); assert.equal(f.adv.lights.length, 1); const v1 = AB.view(a).adv.hazard.dark; assert.ok(v1.veil < v0.veil && v1.lights.length === before + 1);
  for (let i = 0; i < 40 && f.adv.lights.length < 4; i++) { strike(a, f, 12); run(a, 0.1); } assert.ok(f.adv.lights.length >= 3); for (const l of f.adv.lights) for (const o of f.adv.lights) assert.ok(l === o || Math.hypot(l.x - o.x, l.y - o.y) >= GEODE.r * 2, "the clear grounds never overlap");
});
test("its dark comes only when a light is near enough; in the light you are safe and two crystals crack off for good, with no stun; outside you are struck", () => {
  for (const seed of [1, 2, 3, 4]) for (const inLight of [true, false]) {
    const { a, f } = open("grotto", seed); run(a, 0.3); strike(a, f, 12); let z = null; run(a, 0.1);
    assert.ok(until(a, 60, () => { const q = a.zones.find((o) => o.move === "geode_dark" && !o.landed); if (q && !z) { z = q; assert.ok(toLight(f.adv, me(a).x, me(a).y) <= GEODE.near); const l = litSpots(f.adv)[0]; if (inLight) put(a, l.x, l.y); else { let k = 0; while (k < 32 && !(stand(a, l.x + Math.cos(k) * 60, l.y + Math.sin(k) * 60))) k++; put(a, l.x + Math.cos(k) * 60, l.y + Math.sin(k) * 60); } } return z && z.landed; }), `seed ${seed}: the dark`);
    const off = f.adv.off, hp = f.hp, each = strike(a, f, 1); f.hp = hp; run(a, 0.3); assert.equal(!!z.hit, !inLight); assert.equal(f.adv.off - off, inLight ? GEODE.cracks : 0); assert.ok(!(f.dizzy > 0));
    if (inLight) { assert.ok(Math.abs((hp - f.hp) / f.max - GEODE.crack * GEODE.cracks) < 0.005); assert.ok(strike(a, f, 1) > each + 0.15, "barer, so every hit counts for more"); run(a, 20, () => { assert.ok(f.adv.off >= off + GEODE.cracks, "for good"); }); }
  }
});
test("several clear spots: the rule and the drawing agree", () => {
  const z = { kind: "safe", x: 0, y: 0, r: 30, spots: [{ x: 0, y: 0, r: 30 }, { x: 100, y: 0, r: 30 }] };
  for (const [x, safe] of [[0, true], [24, true], [27, false], [50, false], [76, true], [100, true], [140, false]]) assert.equal(!inside(z, { x, y: 4 }, null), safe, `x ${x}`);
  const arcs = []; assert.ok(attackPath({ moveTo() {}, lineTo() {}, closePath() {}, arc: (x, y, r) => arcs.push([x, r]) }, z)); assert.deepEqual(arcs, [[0, 30 - HIT_R], [100, 30 - HIT_R]]);
});
test("half beaten it goes for a light: two hits knock it off, one more crystal cracks, and it fights on; left alone, the light goes out", () => {
  for (const leave of [false, true]) {
    const { a, f } = open("grotto", 1); run(a, 0.3); for (let i = 0; i < 60 && f.adv.lights.length < 3; i++) { strike(a, f, 12); run(a, 0.1); } f.hp = f.max * 0.495; run(a, 0.2);
    assert.ok(until(a, 40, () => f.adv.mode === "curls")); const l = f.adv.after; assert.ok(l && !litSpots(f.adv).includes(l));
    if (!leave) { const off = f.adv.off; strike(a, f, 1); strike(a, f, 1); run(a, 0.1); assert.equal(f.adv.mode, "stands"); assert.equal(f.adv.off, off + 1); assert.ok(!(f.dizzy > 0)); assert.ok(litSpots(f.adv).includes(l)); } else { run(a, GEODE.curlS + 0.3); assert.ok(!f.adv.lights.includes(l)); }
  }
});

// ---------- the Nasnas ----------
test("the two halves never attack together, and take turns", () => {
  for (const [seed, hp] of [[1, 1], [2, 1], [3, 0.4], [4, 0.4]]) {
    const { a, f } = open("mistmere", seed), who = []; let seen = new Set();
    run(a, 40, () => { f.hp = f.max * hp; const w = [...new Set(a.zones.filter((z) => !z.landed).map((z) => z.foe))]; assert.ok(w.length <= 1, "one at a time"); for (const z of a.zones) if (!seen.has(z.id)) { seen.add(z.id); if (who.at(-1) !== z.foe) who.push(z.foe); } });
    assert.ok(new Set(who).size >= 2 && who.length >= 6, `turns: ${who}`);
  }
});
test("step out from between them and they run into each other: whole, and each hit counts for more; alone a hit still does some", () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const { a, f } = open("mistmere", seed); run(a, 1.2); const b = a.foes.find((o) => o.of === f.id); assert.ok(b);
    const p = strike(a, f), hp = f.hp; AB.hurtFoe(a, b, 10, []); assert.ok(p > 4 && p < 10); assert.ok(Math.abs(hp - f.hp - p) < 1e-6, "a hit on either is felt by both");
    let z = null; assert.ok(until(a, 60, () => { const q = a.zones.find((o) => o.move === "nas_leap" && !o.landed); if (q && q !== z && q.t > 0.4) { z = q; put(a, me(a).x - q.dy * 34, me(a).y + q.dx * 34); } return f.adv.mode === "whole"; }), `seed ${seed}: they met`);
    assert.equal(a.foes.filter((o) => o.of === f.id).length, 0); const [m, n] = [strike(a, f), strike(a, f)]; assert.ok(n > m && m > 10); assert.ok(until(a, 8, () => a.foes.some((o) => o.of === f.id)));
  }
});
test("stay between them and it stops at you: they don't meet", () => {
  const { a, f } = open("mistmere", 2); let hit = 0; run(a, 25, () => { if (a.zones.some((z) => z.move === "nas_leap" && z.hit)) hit++; assert.notEqual(f.adv.mode, "whole"); }); assert.ok(hit > 0);
});
test("half beaten the fog half keeps its distance, and the hunter can still be led into it", () => {
  const { a, f } = open("mistmere", 3); run(a, 1.2); f.hp = f.max * 0.45; run(a, 6); const b = a.foes.find((o) => o.of === f.id); assert.ok(f.adv.act2 && Math.hypot(b.x - me(a).x, b.y - me(a).y) > 55);
  assert.ok(until(a, 80, () => { const q = a.foes.find((o) => o.of === f.id), z = a.zones.find((o) => o.move === "nas_leap"); if (!q) return f.adv.mode === "whole"; if (z) { if (z.t > 0.4 && !z.moved) { z.moved = true; put(a, me(a).x - z.dy * 34, me(a).y + z.dx * 34); } return false; } const n = Math.hypot(f.x - q.x, f.y - q.y) || 1, x = q.x + ((f.x - q.x) / n) * 42, y = q.y + ((f.y - q.y) / n) * 42; if (stand(a, x, y)) put(a, x, y); return f.adv.mode === "whole"; }));
});
test("no fog lies near the player while it fights, and it comes back after", () => {
  for (let seed = 1; seed <= 5; seed++) {
    const { a, f } = open("mistmere", seed), h = a.hazard; run(a, 3); for (const b of h.parts.fog.banks) Object.assign(b, { x: me(a).x + 20, y: me(a).y }); run(a, 0.2); assert.equal(AB.view(a).adv.hazard.banks.length, 0);
    strike(a, f, 1e6); assert.ok(AB.view(a).adv.hazard.banks.length > 0);
  }
});

// ---------- all of them ----------
test("each says one short line, the first time a player ever sees its trick, and never again", () => {
  for (const [area, boss] of [["storm", "marid"], ["grotto", "geode_warden"], ["mistmere", "nasnas"]]) for (const met of [[], [boss]]) {
    const { a, f } = open(area, 2, { met }), says = [];
    says.push(...run(a, 50, (t) => {
      if (area === "grotto") { if (!f.adv || !f.adv.lights.length) { if (t > 0.2) strike(a, f, 12); } else { const l = litSpots(f.adv)[0]; if (l) put(a, l.x, l.y); } }
      if (area === "mistmere") { const z = a.zones.find((o) => o.move === "nas_leap" && !o.landed && o.t > 0.4 && !o.moved); if (z) { z.moved = true; put(a, me(a).x - z.dy * 34, me(a).y + z.dx * 34); } }
    }));
    const said = says.filter((e) => e.kind === "say"); assert.equal(said.length, met.length ? 0 : 1, `${area}: ${said.map((e) => e.text)}`); for (const e of said) assert.ok(e.text.length <= 48);
  }
});
test("with finishing moves on (adv_finishers) each can be worn down and beaten, and nothing breaks", () => {
  for (const area of ["storm", "grotto", "mistmere"]) {
    const { a, f } = open(area, 2, { finish: true }); run(a, 3); a.paid = { foe: f.id, till: 1e9 }; let n = 0; // (a paid blow: advtrick.js)
    for (let i = 0; i < 120 && !f.leave; i++) { if (f.worn) { n++; run(a, 0.2); assert.ok(!a.foes.some((o) => o.of === f.id)); f.worn = null; f.hp = Math.max(1, f.hp - f.max * 0.2); } AB.hurtFoe(a, f, f.max * 0.12, []); run(a, 0.6); }
    assert.ok(n > 0, `${area}: worn ${n} times`);
  }
});
test("every moment of each can be drawn", () => {
  const g = new Proxy({ ...ROUND, canvas: {} }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } }), fr = { img: {}, sx: 0, size: 96 }, seen = new Set();
  const D = bossDress({ ctx: g, want: () => null, strip: () => ({ img: {}, n: 6, size: 96 }) });
  for (const [area, key] of [["storm", "storm"], ["grotto", "geode"], ["mistmere", "halves"]]) {
    const { a, f } = open(area, 2);
    run(a, 60, (t) => {
      if (t > 25) f.hp = Math.min(f.hp, f.max * 0.45);
      if (area === "grotto" && Math.floor(t * 30) % 60 === 0) strike(a, f, 6);
      if (area === "grotto" && f.adv && f.adv.mode === "stands") { const l = litSpots(f.adv)[0]; if (l) put(a, l.x, l.y); }
      const z = a.zones.find((o) => o.move === "nas_leap" && !o.landed && o.t > 0.4 && !o.moved); if (z && t < 25) { z.moved = true; put(a, me(a).x - z.dy * 34, me(a).y + z.dx * 34); }
      const v = AB.view(a), T = t * 1000; D.ground(v, T); D.fx(v, T); D.things(v, (y, k, o) => assert.ok(D.thing(o, T)), () => true);
      for (const q of v.adv.foes) { if (!q.show) continue; assert.equal(dressOf(q), key); D.frame(q, T); D.picture(q, T, fr, Math.round(q.x), Math.round(q.y)); const tall = D.body(q, T, 0, 0); assert.equal(tall != null, key === "geode"); D.noShadow(q); D.bar(q); seen.add(`${key} ${q.show[key]}`); }
    });
  }
  for (const k of ["storm well", "storm jolt", "geode stands", "geode curls", "halves flesh", "halves fog", "halves whole", "halves splits"]) assert.ok(seen.has(k), k);
});
