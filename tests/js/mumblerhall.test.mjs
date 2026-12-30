// The Mumbler's hall with the grate: his back wall is the way out (prototype mumbler_hall; bossplace-exits.js, bossplace-hall-draw.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as PL from "../../web/js/game/bossplaces.js";
import * as ST from "../../web/js/game/bossplace-stair.js";
import * as RS from "../../web/js/game/advresume.js";
import { EXITS } from "../../web/js/game/bossplace-exits.js";
import { drawHall, hallFiles, stageOf } from "../../web/js/game/bossplace-hall-draw.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { walkIn } from "./helpers-places.mjs";

const T = 16, DT = 1 / 30, ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const make = (seed, o = {}, dice = rng(seed)) => AB.newArea({ area: "dungeon", team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: dice, seed, auto: false, roads: () => [{ area: "market" }, { area: "shore" }],
  run: { v: 1, seed, level: 1, area: "dungeon", seen: ["dungeon"], cleared: 0, minutes: 0, letters: 50, items: {}, kills: 0, opened: 0 }, places: true, bossesNew: true, bossIdeas: true, jump: true, high: true, crew: true, levelArt: true, mumblerHall: true, ...o });
const me = (a) => a.inst.mine[a.inst.me], boss = (a) => a.foes.find((f) => f.id === a.guardian && !f.leave), run = (a, s, ev = []) => { for (let t = 0; t < s && !a.over; t += DT) ev.push(...AB.step(a, DT)); return ev; };
let clock = 1e6;
function toFight(a) {
  const w = a.things.find((t) => t.kind === "waystone"), m = me(a); a.foes = []; Object.assign(m, { x: w.x, y: w.y + 26 }); a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, {}, (clock += 9000)); a.seal = null;
  walkIn(a); for (let k = 0; k < 400 && a.place.state !== "arena"; k++) AB.step(a, DT); assert.equal(a.place.state, "arena");
}
const beat = (a) => { const g = boss(a), ev = [], fin = a.finish; a.finish = false; for (let k = 0; k < 5 && boss(a); k++) AB.hurtFoe(a, g, g.max * 90, ev, { self: k > 0 }); a.finish = fin; assert.equal(a.place.state, "won"); for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; } };

test("the floor he is fought on is the very same with the wall and without it", () => {
  for (const seed of [1, 5, 9]) {
    const cut = (o) => { const a = make(seed, o), p = a.place.arena.p, gate = new Set((a.place.arena.gate || []).map(([x, y]) => y * p.cols + x)), all = p.adv.map((g, i) => [i, g]).filter(([i, g]) => g !== p.fill && !gate.has(i)) /* (the side spout: stopped up through the whole fight) */, y0 = Math.floor(all[0][0] / p.cols); return { ground: all.map(([i, g]) => `${i - y0 * p.cols}${g}`).join(), posts: p.props.filter((q) => /^(pillar|mossy_column)/.test(q.id)).map((q) => [q.x, q.y - y0]) , land: a.place.arena.land.y - y0 * T, boss: a.place.arena.boss.y - y0 * T }; };
    const on = cut({}), off = cut({ mumblerHall: false }); assert.equal(on.ground, off.ground); assert.deepEqual([on.posts, on.land, on.boss], [off.posts, off.land, off.boss]);
  }
});
test("shut all through the fight and nobody passes; beaten, it opens over the steps, one walks up and out, by tap, button or stick", () => {
  for (const how of ["tap", "button", "stick"]) {
    const a = make(4); toFight(a); const h = AB.view(a).adv.place.hall; assert.ok(h); assert.equal(AB.view(a).adv.place.stair, null);
    for (const q of a.map.props) if (/stalactite|glow_thread|singing/.test(q.adv || q.id)) assert.ok(Math.abs(q.x * T + 8 - h.x) > 104 || Math.abs(q.y * T - h.y) > 200, "nothing before the steps"); for (const dx of [-24, 0, 24]) assert.ok(!a.ground.canStand(a.map, h.x + dx, h.y - 12, { type: "grove", species: null }), "a wall");
    beat(a); run(a, ST.RISES.quiet + ST.timesOf("names").ends + 0.3); const s = a.place.stair, m = me(a); assert.equal(s.st, "up"); assert.deepEqual([s.x, s.y], [h.x, h.y]);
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
  const o = make(2, { mumblerHall: false }); toFight(o); beat(o); run(o, 2); assert.equal(o.things.find((t) => t.kind === "way_out").look, "drain"); assert.ok(!AB.view(o).adv.place.hall);
});
test("its pictures are there, all on one canvas; it opens slowly and all the way, and every moment can be drawn", () => {
  const H = EXITS.names.art.hall, size = (f) => { const b = fs.readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  for (const f of hallFiles(H)) assert.deepEqual(size(f), /foot/.test(f) ? [208, 32] : /ground/.test(f) ? [592, 320] : /basins|shine/.test(f) ? [592 * 8, 320] : /falls|spill|river/.test(f) ? (({ w, h, n }) => [w * n, h])(H.layers.find((l) => l.file === f)) : [H.w, H.h], f);
  const how = ST.timesOf("names"); let was = 0; for (let t = 0; t <= how.roof + 1e-9; t += 0.02) { const k = stageOf(H.stages.length, t, how); assert.ok(k === was || k === was + 1, "never a stage left out"); was = k; } assert.equal(stageOf(H.stages.length, -1, how), 0); assert.equal(stageOf(H.stages.length, how.roof, how), H.stages.length - 1);
  for (const s of [null, ...Array.from({ length: 40 }, (_, i) => ({ st: "rises", t: i / 10 })), { st: "up" }]) { const n = []; drawHall({ drawImage: (f, ...q) => { assert.ok(q.every(Number.isInteger), `${f} ${q}`); n.push(f); } }, H, { x: 500, y: 300 }, s, 1234, (f) => f); assert.ok(n.length >= 1 && /names_(wall|foot|ground|basins|shine)/.test(n[0])); if (!s) assert.ok(n.some((f) => /shut/.test(f))); if (s && s.st === "up") assert.ok(n.some((f) => /open/.test(f))); }
});
test("once the dark has lifted the shut wall is looked at, then the fight begins; skipped, or with less movement, at once", () => {
  const time = (o) => { const a = make(4); Object.assign(a, o); const w = a.things.find((t) => t.kind === "waystone"), m = me(a); a.foes = []; Object.assign(m, { x: w.x, y: w.y + 26 }); a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, {}, (clock += 9000)); a.seal = null; walkIn(a); let t = 0, in0 = 0; for (let k = 0; k < 400 && a.place.state !== "arena"; k++) { AB.step(a, DT); if (a.place.down) in0 += DT; t += DT; } assert.equal(a.place.state, "arena"); return in0; };
  const long = time({}), calm = time({ stillPicture: true }); assert.ok(Math.abs(long - calm - ST.HALL_LOOK) < 0.15, `${long} ${calm}`);
  const hall = { x: 500, y: 300, look: "geode" }, mine = { x: 480, y: 500 }; assert.deepEqual(ST.hallEye(hall, mine, 0), mine); assert.deepEqual(ST.hallEye(hall, mine, 1), mine); assert.equal(ST.hallEye(hall, mine, 0.5).x, 500);
});
test("the drawn floor lies exactly on the floor one walks, and the basins where one's steps splash", () => {
  const a = make(4), { p, hall } = a.place.arena, G = EXITS.names.art.hall.ground, x0 = hall.x + G.at[0], floor = p.adv.map((g, i) => [i % p.cols * T, Math.floor(i / p.cols) * T, g]).filter(([, , g]) => g !== p.fill);
  assert.deepEqual([Math.min(...floor.map((q) => q[0])), Math.max(...floor.map((q) => q[0])) + T, Math.min(...floor.map((q) => q[1])), Math.max(...floor.map((q) => q[1])) + T], [x0, x0 + G.pieces[0].w, hall.y, hall.y + 320]);
  const wet = floor.filter((q) => q[2] === "flooded_floor").map(([x, y]) => [x - x0, y - hall.y]); assert.ok(wet.length && wet.every(([x, y]) => ((x >= 32 && x < 128) || (x >= 464 && x < 560)) && ((y >= 64 && y < 128) || (y >= 208 && y < 272))));
  assert.equal(G.at[1], 0); assert.equal(EXITS.names.art.hall.at[1], EXITS.names.art.hall.h, "the ground begins where the wall ends");
});
test("the falls run from the start; no water is seen behind the grate until it is open", () => {
  const H = EXITS.names.art.hall, drawn = (s) => { const n = []; drawHall({ drawImage: (f) => n.push(f) }, H, { x: 500, y: 300 }, s, 1234, (f) => f); return n; };
  const shut = drawn(null), open = drawn({ st: "up" }); assert.equal(shut.filter((f) => /falls|spill/.test(f)).length, 3); assert.ok(!shut.some((f) => /river/.test(f))); assert.equal(open.filter((f) => /river/.test(f)).length, 1);
});
