// El Testigo's court with the great door: his back wall is the way out (prototype testigo_hall; bossplace-exits.js, bossplace-hall-draw.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as PL from "../../web/js/game/bossplaces.js";
import * as ST from "../../web/js/game/bossplace-stair.js";
import * as RS from "../../web/js/game/advresume.js";
import { WITNESS_TUNE } from "../../web/js/game/advboss-moves.js";
import { tried } from "../../tools/game_sim/walkout.mjs";
import { EXITS } from "../../web/js/game/bossplace-exits.js";
import { drawHall, hallFiles, stageOf } from "../../web/js/game/bossplace-hall-draw.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { walkIn } from "./helpers-places.mjs";

const T = 16, DT = 1 / 30, ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const make = (seed, o = {}, dice = rng(seed)) => AB.newArea({ area: "wells", team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: dice, seed, auto: false, roads: () => [{ area: "market" }, { area: "shore" }],
  run: { v: 1, seed, level: 1, area: "wells", seen: ["wells"], cleared: 0, minutes: 0, letters: 50, items: {}, kills: 0, opened: 0 }, places: true, bossesNew: true, bossIdeas: true, jump: true, high: true, crew: true, levelArt: true, testigoHall: true, ...o });
const me = (a) => a.inst.mine[a.inst.me], boss = (a) => a.foes.find((f) => f.id === a.guardian && !f.leave), run = (a, s, ev = []) => { for (let t = 0; t < s && !a.over; t += DT) ev.push(...AB.step(a, DT)); return ev; };
let clock = 1e6;
function toFight(a) {
  const w = a.things.find((t) => t.kind === "waystone"), m = me(a); a.foes = []; Object.assign(m, { x: w.x, y: w.y + 26 }); a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, {}, (clock += 9000)); a.seal = null;
  walkIn(a); for (let k = 0; k < 400 && a.place.state !== "arena"; k++) AB.step(a, DT); assert.equal(a.place.state, "arena");
}
const beat = (a) => { const g = boss(a), ev = [], fin = a.finish; a.finish = false; for (let k = 0; k < 5 && boss(a); k++) AB.hurtFoe(a, g, g.max * 90, ev, { self: k > 0 }); a.finish = fin; assert.equal(a.place.state, "won"); for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; } };

test("the court is the drawn ground's: rocks at the wall's foot, open before the steps; he stands on the worn ring with his stones about him, and room below him", () => {
  for (const seed of [1, 5, 9]) {
    const a = make(seed); toFight(a); const h = AB.view(a).adv.place.hall, f = boss(a), G = EXITS.court.art.hall.ground, on = (x, y) => a.ground.canStand(a.map, x, y, { type: "grove", species: null });
    assert.deepEqual([f.home.x - h.x - G.at[0], f.home.y - h.y - G.at[1]], [280, 184], "on the ring of the picture"); assert.equal(a.things.filter((t) => t.slab).length, 4); assert.ok(h.y + 240 - (f.home.y + WITNESS_TUNE.roam) > 55, "room below him, wherever he walks");
    for (const dx of [-72, 0, 72]) assert.ok(on(h.x + dx, h.y + 8)); for (const dx of [-150, 150]) { assert.ok(!on(h.x + dx, h.y + 8), "rocks"); assert.ok(on(h.x + dx, h.y + 24)); }
    assert.equal(a.place.arena.p.props.filter((q) => q.id === "carved_post").length, 6);
  }
});
test("shut all through the fight and nobody passes; beaten, it opens over the steps, one walks up and out, by tap, button or stick", () => {
  for (const how of ["tap", "button", "stick"]) {
    const a = make(4); toFight(a); const h = AB.view(a).adv.place.hall; assert.ok(h); assert.equal(AB.view(a).adv.place.stair, null);
    for (const q of a.map.props) if (/stalactite|glow_thread|singing/.test(q.adv || q.id)) assert.ok(Math.abs(q.x * T + 8 - h.x) > 104 || Math.abs(q.y * T - h.y) > 200, "nothing before the steps"); for (const dx of [-24, 0, 24]) assert.ok(!a.ground.canStand(a.map, h.x + dx, h.y - 12, { type: "grove", species: null }), "a wall");
    beat(a); run(a, ST.RISES.quiet + ST.timesOf("court").ends + 0.3); const s = a.place.stair, m = me(a); assert.equal(s.st, "up"); assert.deepEqual([s.x, s.y], [h.x, h.y]);
    Object.assign(m, { x: s.x + 20, y: s.y + 24 }); run(a, 0.2); let least = 1; const walked = new Set();
    if (how === "tap") AB.input(a, { goTo: { x: s.x, y: s.top - 30 } }); else if (how === "stick") AB.input(a, { move: { x: 0, y: -1 } }); else { const near = AB.view(a).adv.near; assert.equal(near && near.kind, "climb"); AB.usePlaceThing(a, near.thing); }
    for (let k = 0; k < 400 && a.place.state === "won"; k++) { AB.step(a, DT); const c = AB.view(a).adv.place.climb; assert.ok(!(c && c.into), "the old way out moves nobody"); const v = AB.view(a).me; if (a.place.state === "won") { const up = s.y - m.y; if (up > 4 && v.shrink) walked.add(v.shrink.k.toFixed(2)); } if (v.shrink) { assert.ok(v.shrink.k <= least + 1e-9, "only ever smaller on the way up"); least = v.shrink.k; } }
    run(a, 3); assert.equal(a.place.state, "road", how); assert.ok(least > 0.54 && least < 0.6, `${least}`); assert.ok(walked.size >= 4, `it gets smaller step by step as it walks, not at the end: ${[...walked]}`);
  }
});
test("less movement: open at once; left while it opens: open when one comes back; the switch off: the heap of crystal steps", () => {
  const a = make(2); a.stillPicture = true; toFight(a); beat(a); run(a, 1.7); assert.equal(a.place.stair.st, "up");
  const fresh = () => { const d = RS.seededBuild(21), b = make(21, {}, d.rand); d.free(); return b; }, b = fresh(), base = RS.remember(b); toFight(b); beat(b); run(b, 3);
  const saved = JSON.parse(JSON.stringify(RS.midRun(b, base, { start: A.cleanRun(b.run) || { ...b.run }, team: [] }))), c = fresh(); RS.restore(c, RS.remember(c), saved.mid); run(c, 5); assert.equal(c.place.stair.st, "up");
  const o = make(2, { testigoHall: false }); toFight(o); beat(o); run(o, 2); assert.equal(o.things.find((t) => t.kind === "way_out").look, "court_door"); assert.ok(!AB.view(o).adv.place.hall);
});
test("its pictures are there, all on one canvas; it opens slowly and all the way, and every moment can be drawn", () => {
  const H = EXITS.court.art.hall, size = (f) => { const b = fs.readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  for (const f of hallFiles(H)) assert.deepEqual(size(f), /ground/.test(f) ? [560, 304] : [H.w, H.h], f);
  const how = ST.timesOf("court"); let was = 0; for (let t = 0; t <= how.roof + 1e-9; t += 0.02) { const k = stageOf(H.stages.length, t, how); assert.ok(k === was || k === was + 1, "never a stage left out"); was = k; } assert.equal(stageOf(H.stages.length, -1, how), 0); assert.equal(stageOf(H.stages.length, how.roof, how), H.stages.length - 1);
  for (const s of [null, ...Array.from({ length: 40 }, (_, i) => ({ st: "rises", t: i / 10 })), { st: "up" }]) { const n = []; drawHall({ drawImage: (f, ...q) => { assert.ok(q.every(Number.isInteger), `${f} ${q}`); n.push(f); } }, H, { x: 500, y: 300 }, s, 1234, (f) => f); assert.ok(n.length >= 1 && /court_(wall|pillar|ground)/.test(n[0])); if (!s) assert.ok(n.some((f) => /shut/.test(f))); if (s && s.st === "up") assert.ok(n.some((f) => /open/.test(f))); }
});
test("once the dark has lifted the shut wall is looked at, then the fight begins; skipped, or with less movement, at once", () => {
  const time = (o) => { const a = make(4); Object.assign(a, o); const w = a.things.find((t) => t.kind === "waystone"), m = me(a); a.foes = []; Object.assign(m, { x: w.x, y: w.y + 26 }); a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, {}, (clock += 9000)); a.seal = null; walkIn(a); let t = 0, in0 = 0; for (let k = 0; k < 400 && a.place.state !== "arena"; k++) { AB.step(a, DT); if (a.place.down) in0 += DT; t += DT; } assert.equal(a.place.state, "arena"); return in0; };
  const long = time({}), calm = time({ stillPicture: true }); assert.ok(Math.abs(long - calm - ST.HALL_LOOK) < 0.15, `${long} ${calm}`);
  const hall = { x: 500, y: 300, look: "geode" }, mine = { x: 480, y: 500 }; assert.deepEqual(ST.hallEye(hall, mine, 0), mine); assert.deepEqual(ST.hallEye(hall, mine, 1), mine); assert.equal(ST.hallEye(hall, mine, 0.5).x, 500);
});
test("below him, between him and the court's edge, every attack can be walked out of, jump or not", () => {
  const out = {}; for (let s = 1; s <= 4; s++) { const a = make(s, { jump: false, fairWarn: true }); toFight(a); tried(a, boss(a), 90, out, { start: s, reach: 100, only: (x, y, c) => y > c.y + 10 && Math.abs(x - c.x) < 70 }); }
  assert.ok(Object.keys(out).length >= 5, Object.keys(out).join()); for (const [id, t] of Object.entries(out)) assert.ok(t.hit + t.shut <= Math.max(2, t.n * 0.06), `${id}: ${JSON.stringify(t)}`);
});
test("beaten, he turns to stone where he stands: he doesn't drift away from the figure left there, so there are never two of him", () => {
  const a = make(6); toFight(a); const f = boss(a); f.x += 20; const at = { x: f.x, y: f.y }; Object.assign(me(a), { x: f.x + 40, y: f.y + 30 }); beat(a);
  const left = a.things.filter((t) => t.kind === "sleeping_boss").pop(); assert.deepEqual([left.x, left.y], [Math.round(at.x), Math.round(at.y)]);
  let n = 0; for (let k = 0; k < 60 && a.foes.includes(f); k++, n++) { AB.step(a, DT); assert.ok(Math.hypot(f.x - at.x, f.y - at.y) < 1, `after ${k}`); } assert.ok(n > 20);
});
test("his four writing stones lie clear of the ring carved into the floor", () => {
  const a = make(4); toFight(a); const h = AB.view(a).adv.place.hall, all = a.things.filter((t) => t.slab); assert.equal(all.length, 4);
  for (const t of all) { const x = Math.max(0, Math.abs(t.x - h.x - 8) - 20), y = Math.max(0, Math.abs(t.y - h.y - 155) - 14); assert.ok(Math.hypot(x / 101, y / 67) >= 1, `${t.x - h.x} ${t.y - h.y}`); assert.ok(a.ground.canStand(a.map, t.x, t.y + 14, { type: "stone", species: null }), "one can stand by it"); }
});
