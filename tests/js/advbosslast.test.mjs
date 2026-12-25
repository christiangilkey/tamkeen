// Two guardians with one idea each (prototype adv_boss_ideas), neither with a stunned moment to wait for: the Mumbler, who
// hears and can't see; Static, taken apart piece by piece.
import test from "node:test";
import assert from "node:assert/strict";
import { ROUND } from "./roundcanvas.mjs";
import * as AB from "../../web/js/game/advbattle.js";
import { HEAR, unheard } from "../../web/js/game/advboss-mumbler.js";
import { JUNK, PIECES, sideOf } from "../../web/js/game/advboss-static.js";
import { bossDress, dressOf } from "../../web/js/game/advboss-dress.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";
import { DT, guardian, tried } from "../../tools/game_sim/walkout.mjs";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const areaOf = (area, s, o = {}) => { const rand = rng(s); return AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed: s, auto: false, ...realRules({ jump: false, bossIdeas: true, ...o }), met: o.met || [], ...(o.run ? { run: o.run } : {}) }); };
const me = (a) => a.inst.mine[a.inst.me];
const put = (a, x, y) => { AB.input(a, { move: null }); Object.assign(me(a), { x, y, vx: 0, vy: 0 }); if (a.inst.ctl.me) Object.assign(a.inst.ctl.me, { dest: null, path: null }); };
const run = (a, secs, each = () => {}) => { const ev = []; for (let i = 0; i < secs / DT; i++) { for (const c of a.inst.mine) { c.hp = c.max; c.slow = 0; c.stun = 0; } ev.push(...AB.step(a, DT)); if (each(i * DT) === true) break; } return ev; };
const open = (area, seed, o) => { const a = areaOf(area, seed, o), f = guardian(a); a.foes = [f]; return { a, f }; };
/** An attack of yours, made where you stand, landing at once. What it took off. */
const blow = (a, f, move, dmg = 10) => { a.myLast = { id: move, n: ((a.myLast && a.myLast.n) || 0) + 1 }; const hp = f.hp; AB.hurtFoe(a, f, dmg, []); return hp - f.hp; };
const stand = (a, x, y) => a.ground.canStand(a.map, x, y, { type: me(a).type, species: me(a).species });
/** A place the creature can stand, `r` px from `p` and at least `off` from `q`. */
function spot(a, p, r, q = null, off = 0) { for (const d of [r, r + 8, r - 8, r + 16]) for (let k = 0; k < 24; k++) { const x = p.x + Math.cos(k * 0.2618) * d, y = p.y + Math.sin(k * 0.2618) * d; if (stand(a, x, y) && (!q || Math.hypot(x - q.x, y - q.y) > off)) return { x, y }; } return null; }
const near = (x, y, e = 1e-6) => Math.abs(x - y) < e;

test("every attack of theirs can be walked out of, with no jump, the area's own dangers on", () => {
  for (const [area, ids] of Object.entries({ dungeon: ["mumbler_slam", "mumbler_rush", "mumbler_ring"], fort: ["junk_door", "junk_barrel", "junk_horn", "junk_shove"]})) {
    const out = {};
    for (let s = 1; s <= 3; s++) { const { a, f } = open(area, s); tried(a, f, 60, out, { start: s, reach: 142, cues: true }); }
    if (process.env.SHOW) console.log(area, out);
    for (const id of ids) assert.ok(out[id], `${area}: ${id} was tried`);
    for (const [id, t] of Object.entries(out)) { assert.ok(t.shut <= Math.max(1, t.n * 0.1), `${area} ${id}: no way out, ${t.shut} of ${t.n}`); assert.ok(t.hit <= Math.max(2, t.n * 0.2), `${area} ${id}: hit ${t.hit} of ${t.n}`); }
  }
});

test("none of them is ever stunned by its own idea: there is no moment to wait for", () => {
  for (const area of ["dungeon", "fort"]) { const { a, f } = open(area, 4); let i = 0; run(a, 50, (t) => { if (t > i * 1.5) { i++; const p = spot(a, f, 48); if (p) put(a, p.x, p.y); if (f.hp > f.max * 0.2) blow(a, f, i % 2 ? "tackle" : "ember", 10); } assert.ok(!(f.dizzy > 0), `${area} at ${t.toFixed(1)} s`); }); assert.ok(f.hp < f.max * 0.6, area); }
});

// ---------- the Mumbler ----------
test("a blow it never heard counts for more, and more again; one made where it listens counts for less and ends that", () => {
  const { a, f } = open("dungeon", 2); run(a, 1.5);
  const moves = ["tackle", "ember", "tackle", "ember", "tackle"], took = [];
  for (const m of moves) { const p = spot(a, f, 50, f.adv.ear, HEAR.off + 6); put(a, p.x, p.y); took.push(blow(a, f, m)); AB.step(a, DT); }
  for (let k = 1; k < took.length; k++) assert.ok(took[k] > took[k - 1], took.join()); assert.ok(near(took[0], 10 * HEAR.unheard));
  assert.ok(near(blow(a, f, "ember"), 10 * HEAR.heard)); assert.equal(f.adv.streak, 0); // (still standing where the last one was made)
  const p = spot(a, f, 50, f.adv.ear, HEAR.off + 6); put(a, p.x, p.y); assert.ok(near(blow(a, f, "ember"), 10 * HEAR.known), "a sound it has just heard it knows, wherever it comes from");
});
test("it strikes at the place it heard, never at you; found by it, the run of blows is over", () => {
  const { a, f } = open("dungeon", 3); run(a, 1.5); let seen = 0, last = null;
  run(a, 40, () => {
    const z = a.zones.find((q) => q.foe === f.id && !q.landed && q.move !== "mumbler_ring" && q.t < DT * 1.5);
    if (z && z.id !== last) { last = z.id; seen++; const e = f.adv.ear; if (z.kind === "circle") assert.ok(Math.hypot(z.x - e.x, z.y + 4 - e.y) < 1); else assert.ok(Math.abs((e.x - z.x) * z.dy - (e.y - 4 - z.y) * z.dx) < 1.5); }
    if (z && z.t > DT) { const p = spot(a, f, 60, f.adv.ear, 60); if (p) put(a, p.x, p.y); }
  });
  assert.ok(seen >= 6, String(seen));
  f.adv.streak = 3; f.adv.ear = { x: me(a).x, y: me(a).y, at: 0 }; let hit = false; run(a, 12, () => { put(a, f.adv.ear.x, f.adv.ear.y); if (a.zones.some((z) => z.foe === f.id && z.hit)) hit = true; return hit && f.adv.streak === 0; }); assert.ok(hit); assert.equal(f.adv.streak, 0);
});
test("staying quiet hides you only for a moment: it feels for you with a ring, and keeps attacking", () => {
  const { a, f } = open("dungeon", 5); const p = spot(a, f, 90); put(a, p.x, p.y); let rings = 0, all = 0; const ids = new Set();
  run(a, 30, () => { for (const z of a.zones) if (z.foe === f.id && !ids.has(z.id)) { ids.add(z.id); all++; if (z.move === "mumbler_ring") rings++; } });
  assert.ok(rings >= 3 && all >= 8, `${rings} rings of ${all}`);
});
test("a chain rattles over every other sound; later on it hears steps, and a chain by its ears hurts it", () => {
  const { a, f } = open("dungeon", 2); run(a, 1.5); const s = f.adv; assert.ok(s.chains.length >= 3); for (const c of s.chains) assert.ok(stand(a, c.x, c.y));
  const brush = (c) => { put(a, c.x + 24, c.y); AB.step(a, DT); put(a, c.x + 4, c.y); AB.step(a, DT); AB.step(a, DT); };
  const c = s.chains.sort((p, q) => Math.hypot(q.x - f.x, q.y - f.y) - Math.hypot(p.x - f.x, p.y - f.y))[0]; brush(c);
  assert.equal(s.ear.what, "chain"); assert.ok(near(s.ear.x, c.x)); const p = spot(a, f, 50, c, 60); put(a, p.x, p.y); blow(a, f, "tackle"); AB.step(a, DT); assert.ok(near(s.ear.x, c.x), "your blow is lost in the noise"); assert.ok(unheard(s, p));
  f.hp = f.max * 0.5; run(a, 4); assert.ok(s.two); const q = spot(a, f, 90); put(a, q.x, q.y); run(a, 1.4); assert.ok(Math.hypot(s.ear.x - me(a).x, s.ear.y - me(a).y) < 12, "it hears where you walked");
  const d = s.chains.find((o) => o.state === "hangs" && a.inst.time > o.at + HEAR.restS && spot(a, o, 40)); const at = spot(a, d, 40); f.x = at.x; f.y = at.y; const hp = f.hp; brush(d);
  assert.ok(near(hp - f.hp, f.max * HEAR.hurt, 0.01), `${hp - f.hp}`); assert.notEqual(d.state, "hangs"); assert.ok(!f.dizzy);
});

// ---------- Static ----------
const beside = (a, f, id, r = 40) => { const p = PIECES.find((q) => q.id === id); Object.assign(me(a), { x: f.x + Math.cos(p.at) * r, y: f.y + Math.sin(p.at) * r }); };
const off = (a, f, id) => { let n = 0; while (f.adv.on.some((p) => p.id === id) && n++ < 60) { beside(a, f, id); blow(a, f, n % 2 ? "tackle" : "ember", 20); } };
test("a blow lands on the piece on your side; a bare side only shakes it, and the same blow twice does less", () => {
  const { a, f } = open("fort", 2); run(a, 0.2); const s = f.adv; assert.equal(s.on.length, 4); assert.equal(sideOf(f, f.x - 40, f.y + 3), "door"); assert.equal(sideOf(f, f.x + 2, f.y - 40), "horn");
  beside(a, f, "barrel"); assert.ok(near(blow(a, f, "tackle"), 10 * JUNK.on)); assert.ok(s.on.find((p) => p.id === "barrel").left < f.max * JUNK.piece); assert.ok(near(s.on.find((p) => p.id === "door").left, f.max * JUNK.piece));
  assert.ok(near(blow(a, f, "tackle"), 10 * JUNK.on * JUNK.same)); off(a, f, "barrel"); beside(a, f, "barrel"); assert.ok(near(blow(a, f, "shot"), 10 * JUNK.bare)); assert.ok(near(blow(a, f, "shot"), 10 * JUNK.least));
  assert.ok(near(f.hp, f.max * (1 - JUNK.piece * 4) + s.on.reduce((n, p) => n + p.left, 0), 0.01), "its health is its pieces and the spark");
});
test("a piece off stays off, takes its attack with it, and leaves it quicker", () => {
  const { a, f } = open("fort", 3); run(a, 0.2); off(a, f, "horn"); off(a, f, "door"); const s = f.adv; assert.deepEqual(s.on.map((p) => p.id).sort(), ["barrel", "shield"]); assert.equal(s.lying.length, 2);
  const used = new Set(); run(a, 40, () => { for (const z of a.zones) if (z.foe === f.id) used.add(z.move); }); assert.ok(!used.has("junk_horn") && !used.has("junk_door"), [...used].join()); assert.ok(used.has("junk_barrel") && used.has("spark_spits")); assert.equal(s.on.length, 2);
});
test("the last piece off, the spark runs from junk to junk; found in one, that one is smashed, until there is nowhere left", () => {
  const { a, f } = open("fort", 4); run(a, 0.2); for (const p of PIECES) off(a, f, p.id); const s = f.adv; assert.ok(near(f.hp, f.max * (1 - JUNK.piece * 4), 0.5), `${f.hp / f.max}`);
  run(a, JUNK.fallS + 0.3); assert.equal(s.mode, "spark"); assert.equal(s.lying.length, 4); let smashed = 0;
  for (let k = 4; k > 0; k--) { assert.equal(s.lying.length, k); run(a, 12, () => !!s.hid); assert.ok(s.hid, `it hides (${k} left)`); const e = blow(a, f, k % 2 ? "tackle" : "ember", 4); assert.ok(near(e, 4 * JUNK.found)); smashed++; AB.step(a, DT); assert.ok(!s.hid); }
  assert.equal(s.lying.length, 0); assert.equal(smashed, 4); let went = 0, still = 0, was = { x: f.x, y: f.y }; run(a, 6, () => { const d = Math.hypot(f.x - was.x, f.y - was.y); if (d > 0.5) went++; else still++; was = { x: f.x, y: f.y }; }); assert.ok(went > 20 && still > 20, `${went} ${still}`); // (dashes, and stops for breath)
  for (const at of [1, 2]) assert.ok(stand(a, f.x, f.y), String(at));
});

test("small and frightened, its attacks can still be walked out of", () => {
  const out = {}; for (const seed of [1, 2]) { const { a, f } = open("fort", seed); run(a, 0.2); for (const p of PIECES) off(a, f, p.id); run(a, JUNK.fallS + 0.5); tried(a, f, 50, out, { start: seed, reach: 100, cues: true }); tried(a, f, 40, out, { start: seed, reach: 42, cues: true }); }
  if (process.env.SHOW) console.log(out); for (const id of ["spark_spits", "spark_pop"]) { assert.ok(out[id], id); assert.ok(out[id].shut <= Math.max(1, out[id].n * 0.1), `${id}: shut ${out[id].shut} of ${out[id].n}`); }
});

test("each is drawn at every moment of its fight without a hitch, on a bare canvas", () => {
  const ctx = new Proxy({ ...ROUND }, { get: (t, k) => (k in t ? t[k] : k === "measureText" ? () => ({ width: 10 }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  const strip = () => ({ img: {}, n: 6, size: 96 }), D = bossDress({ ctx, strip, want: () => null });
  for (const area of ["dungeon", "fort"]) {
    const { a, f } = open(area, 6); let n = 0;
    run(a, 24, (t) => { n++; const p = n % 60 === 1 && spot(a, f, 46); if (p) { put(a, p.x, p.y); if (f.hp > f.max * 0.15) blow(a, f, n % 120 === 1 ? "tackle" : "ember", 40); }
      const v = { adv: { foes: a.foes.map((o) => ({ ...o, boss: o.guardian ? "x" : null, hurt: o.hurt > 0 })) }, zones: a.zones }, o = v.adv.foes[0]; assert.ok(dressOf(o), area);
      D.ground(v, t * 1000); D.fx(v, t * 1000); D.things(v, (y, l, th) => { assert.ok(D.thing(th, t * 1000)); }, () => true); const fr = D.frame(o, t * 1000) || { img: {}, sx: 0, size: 96 }; if (D.picture(o, t * 1000, fr, o.x, o.y) == null) D.body(o, t * 1000, o.x, o.y); });
  }
});
