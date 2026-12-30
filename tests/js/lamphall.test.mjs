// The Marid's lamp with its mouth in the back wall: his back wall is the way out (prototype lamp_hall; bossplace-exits.js, bossplace-hall-draw.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as PL from "../../web/js/game/bossplaces.js";
import * as ST from "../../web/js/game/bossplace-stair.js";
import * as RS from "../../web/js/game/advresume.js";
import { coneAt, coneOpen } from "../../web/js/game/bossplace-cone.js";
import { EXITS } from "../../web/js/game/bossplace-exits.js";
import { drawHall, hallFiles, stageOf } from "../../web/js/game/bossplace-hall-draw.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { walkIn } from "./helpers-places.mjs";

const T = 16, DT = 1 / 30, ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const make = (seed, o = {}, dice = rng(seed)) => AB.newArea({ area: "storm", team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: dice, seed, auto: false, roads: () => [{ area: "market" }, { area: "shore" }],
  run: { v: 1, seed, level: 1, area: "storm", seen: ["storm"], cleared: 0, minutes: 0, letters: 50, items: {}, kills: 0, opened: 0 }, places: true, bossesNew: true, bossIdeas: true, jump: true, high: true, crew: true, levelArt: true, lampHall: true, ...o });
const me = (a) => a.inst.mine[a.inst.me], boss = (a) => a.foes.find((f) => f.id === a.guardian && !f.leave), run = (a, s, ev = []) => { for (let t = 0; t < s && !a.over; t += DT) ev.push(...AB.step(a, DT)); return ev; };
let clock = 1e6;
function toFight(a) {
  const w = a.things.find((t) => t.kind === "waystone"), m = me(a); a.foes = []; Object.assign(m, { x: w.x, y: w.y + 26 }); a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, {}, (clock += 9000)); a.seal = null;
  walkIn(a); for (let k = 0; k < 400 && a.place.state !== "arena"; k++) AB.step(a, DT); assert.equal(a.place.state, "arena");
}
const beat = (a) => { const g = boss(a), ev = [], fin = a.finish; a.finish = false; for (let k = 0; k < 5 && boss(a); k++) AB.hurtFoe(a, g, g.max * 90, ev, { self: k > 0 }); a.finish = fin; assert.equal(a.place.state, "won"); for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; } };

test("the floor is the drawn circle, whole, with a way from it to the steps; he, the player and the four pillars stand about its middle as before", () => {
  const cut = (seed, o) => { const { p, boss: b, land, mid } = make(seed, o).place.arena; return { n: p.adv.filter((g) => g !== p.fill).length, all: p.adv.join(), posts: p.props.filter((q) => q.id === "carved_post").map((q) => [q.x * T - mid.x, q.y * T - mid.y]), b: [b.x - mid.x, b.y - mid.y], land: [land.x - mid.x, land.y - mid.y] }; };
  const on = cut(1), off = cut(1, { lampHall: false }); assert.deepEqual([on.posts, on.b, on.land], [off.posts, off.b, off.land]); assert.ok(on.n >= off.n - 60, `as much room as before: ${on.n}, ${off.n}`);
  for (const seed of [5, 9]) assert.equal(cut(seed).all, on.all); const R = EXITS.lamp.room, G = EXITS.lamp.art.hall.ground; assert.ok(Math.abs(-G.at[0] - 304) <= 4); assert.equal(R.down - G.at[1], 184, "the circle's middle on the picture");
});
test("the light comes out as the lid opens, with no edge to it, and never before", () => {
  const how = ST.timesOf("lamp"), a = ST.stageAt(1, 4, how), b = ST.stageAt(4, 4, how); assert.equal(coneOpen(a, a, b), 0); assert.equal(coneOpen(-1, a, b), 0); assert.equal(coneOpen(how.ends, a, b), 1); assert.ok(coneOpen((a + b) / 2, a, b) > 0.1);
  for (let u = 0; u <= 1; u += 0.05) { assert.equal(coneAt(u, 1), 0); assert.ok(coneAt(u, 0.97) < 0.02); } assert.equal(coneAt(0, 0), 0); assert.equal(coneAt(1, 0), 0); assert.ok(coneAt(0.2, 0) > 0.7);
});
test("shut all through the fight and nobody passes; beaten, it opens over the steps, one walks up and out, by tap, button or stick", () => {
  for (const how of ["tap", "button", "stick"]) {
    const a = make(4); toFight(a); const h = AB.view(a).adv.place.hall; assert.ok(h); assert.equal(AB.view(a).adv.place.stair, null);
    for (const q of a.map.props) if (/stalactite|glow_thread|singing/.test(q.adv || q.id)) assert.ok(Math.abs(q.x * T + 8 - h.x) > 104 || Math.abs(q.y * T - h.y) > 200, "nothing before the steps"); for (const dx of [-24, 0, 24]) assert.ok(!a.ground.canStand(a.map, h.x + dx, h.y - 12, { type: "grove", species: null }), "a wall");
    beat(a); run(a, ST.RISES.quiet + ST.timesOf("lamp").ends + 0.3); const s = a.place.stair, m = me(a); assert.equal(s.st, "up"); assert.deepEqual([s.x, s.y], [h.x, h.y]);
    Object.assign(m, { x: s.x + 20, y: s.y + 24 }); run(a, 0.2); let least = 1; const walked = new Set();
    if (how === "tap") AB.input(a, { goTo: { x: s.x, y: s.top - 30 } }); else if (how === "stick") AB.input(a, { move: { x: 0, y: -1 } }); else { const near = AB.view(a).adv.near; assert.equal(near && near.kind, "climb"); AB.usePlaceThing(a, near.thing); }
    for (let k = 0; k < 400 && a.place.state === "won"; k++) { AB.step(a, DT); const c = AB.view(a).adv.place.climb; assert.ok(!(c && c.into), "the old way out moves nobody"); const v = AB.view(a).me; if (a.place.state === "won") { const up = s.y - m.y; if (up > 4 && v.shrink) walked.add(v.shrink.k.toFixed(2)); } if (v.shrink) { assert.ok(v.shrink.k <= least + 1e-9, "only ever smaller on the way up"); least = v.shrink.k; } }
    run(a, 3); assert.equal(a.place.state, "road", how); assert.ok(least > 0.55 && least < 0.65, `${least}`); assert.ok(walked.size >= 5, `it gets smaller step by step as it walks, not at the end: ${[...walked]}`);
  }
});
test("less movement: open at once; left while it opens: open when one comes back; the switch off: the heap of crystal steps", () => {
  const a = make(2); a.stillPicture = true; toFight(a); beat(a); run(a, 1.7); assert.equal(a.place.stair.st, "up");
  const fresh = () => { const d = RS.seededBuild(21), b = make(21, {}, d.rand); d.free(); return b; }, b = fresh(), base = RS.remember(b); toFight(b); beat(b); run(b, 3);
  const saved = JSON.parse(JSON.stringify(RS.midRun(b, base, { start: A.cleanRun(b.run) || { ...b.run }, team: [] }))), c = fresh(); RS.restore(c, RS.remember(c), saved.mid); run(c, 5); assert.equal(c.place.stair.st, "up");
  const o = make(2, { lampHall: false }); toFight(o); beat(o); run(o, 2); assert.equal(o.things.find((t) => t.kind === "way_out").look, "spout_light"); assert.ok(!AB.view(o).adv.place.hall);
});
test("its pictures are there, all on one canvas; it opens slowly and all the way, and every moment can be drawn", () => {
  const H = EXITS.lamp.art.hall, size = (f) => { const b = fs.readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  for (const f of hallFiles(H)) assert.deepEqual(size(f), /dome/.test(f) ? [544, 106] : /ground/.test(f) ? [608, 368] : /sky/.test(f) ? [256, 80] : [H.w, H.h], f);
  const how = ST.timesOf("lamp"); let was = 0; for (let t = 0; t <= how.roof + 1e-9; t += 0.02) { const k = stageOf(H.stages.length, t, how); assert.ok(k === was || k === was + 1, "never a stage left out"); was = k; } assert.equal(stageOf(H.stages.length, -1, how), 0); assert.equal(stageOf(H.stages.length, how.roof, how), H.stages.length - 1);
  for (const s of [null, ...Array.from({ length: 40 }, (_, i) => ({ st: "rises", t: i / 10 })), { st: "up" }]) { const n = []; drawHall({ drawImage: (f, ...q) => { assert.ok(q.every(Number.isInteger), `${f} ${q}`); n.push(f); } }, H, { x: 500, y: 300 }, s, 1234, (f) => f); assert.ok(n.length >= 1 && /lamp_(wall|sky)/.test(n[0])); if (!s) assert.match(n[0], /shut/); if (s && s.st === "up") assert.ok(n.some((f) => /open/.test(f))); }
});
test("once the dark has lifted the shut wall is looked at, then the fight begins; skipped, or with less movement, at once", () => {
  const time = (o) => { const a = make(4); Object.assign(a, o); const w = a.things.find((t) => t.kind === "waystone"), m = me(a); a.foes = []; Object.assign(m, { x: w.x, y: w.y + 26 }); a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, {}, (clock += 9000)); a.seal = null; walkIn(a); let t = 0, in0 = 0; for (let k = 0; k < 400 && a.place.state !== "arena"; k++) { AB.step(a, DT); if (a.place.down) in0 += DT; t += DT; } assert.equal(a.place.state, "arena"); return in0; };
  const long = time({}), calm = time({ stillPicture: true }); assert.ok(Math.abs(long - calm - ST.HALL_LOOK) < 0.15, `${long} ${calm}`);
  const hall = { x: 500, y: 300, look: "geode" }, mine = { x: 480, y: 500 }; assert.deepEqual(ST.hallEye(hall, mine, 0), mine); assert.deepEqual(ST.hallEye(hall, mine, 1), mine); assert.equal(ST.hallEye(hall, mine, 0.5).x, 500);
});
