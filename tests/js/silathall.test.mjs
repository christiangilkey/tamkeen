// The Si'lat's clearing with the ring of roots: it is the way out (prototype silat_hall; bossplace-exits.js, bossplace-hall-draw.js).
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
import { tried } from "../../tools/game_sim/walkout.mjs";
import { walkIn } from "./helpers-places.mjs";

const T = 16, DT = 1 / 30, ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const make = (seed, o = {}, dice = rng(seed)) => AB.newArea({ area: "willow", team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: dice, seed, auto: false, roads: () => [{ area: "market" }, { area: "shore" }],
  run: { v: 1, seed, level: 1, area: "willow", seen: ["willow"], cleared: 0, minutes: 0, letters: 50, items: {}, kills: 0, opened: 0 }, places: true, bossesNew: true, bossIdeas: true, jump: true, high: true, crew: true, levelArt: true, silatHall: true, ...o });
const me = (a) => a.inst.mine[a.inst.me], boss = (a) => a.foes.find((f) => f.id === a.guardian && !f.leave), run = (a, s, ev = []) => { for (let t = 0; t < s && !a.over; t += DT) ev.push(...AB.step(a, DT)); return ev; };
let clock = 1e6;
function toFight(a) {
  const w = a.things.find((t) => t.kind === "waystone"), m = me(a); a.foes = []; Object.assign(m, { x: w.x, y: w.y + 26 }); a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, {}, (clock += 9000)); a.seal = null;
  walkIn(a); for (let k = 0; k < 400 && a.place.state !== "arena"; k++) AB.step(a, DT); assert.equal(a.place.state, "arena");
}
const beat = (a) => { const g = boss(a), ev = [], fin = a.finish; a.finish = false; for (let k = 0; k < 5 && boss(a); k++) AB.hurtFoe(a, g, g.max * 90, ev, { self: k > 0 }); a.finish = fin; assert.equal(a.place.state, "won"); for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; } };

test("the drawn clearing: a floor round enough to fight on, open before the path, she and you well inside it", () => {
  for (const seed of [1, 5, 9]) {
    const floor = (o) => { const a = make(seed, o), p = a.place.arena.p; return p.adv.filter((g, i) => g !== p.fill && !(a.place.arena.gate || []).some(([x, y]) => y * p.cols + x === i)).length; }, on = floor({}), off = floor({ silatHall: false });
    assert.ok(on > off * 0.72, `${on} ${off}`);
    const a = make(seed); toFight(a); const h = AB.view(a).adv.place.hall, S = { type: "grove", species: null }; for (const [dx, dy] of [[0, 8], [-40, 20], [40, 20], [-200, 154], [200, 154], [0, 290]]) assert.ok(a.ground.canStand(a.map, h.x + dx, h.y + dy, S), `${dx} ${dy}`);
    for (const [dx, dy] of [[-250, 154], [250, 154], [-200, 20], [200, 20], [0, 320]]) assert.ok(!a.ground.canStand(a.map, h.x + dx, h.y + dy, S), `${dx} ${dy}`);
  }
});
test("shut all through the fight and nobody passes; beaten, it opens over the steps, one walks up and out, by tap, button or stick", () => {
  for (const how of ["tap", "button", "stick"]) {
    const a = make(4); toFight(a); const h = AB.view(a).adv.place.hall; assert.ok(h); assert.equal(AB.view(a).adv.place.stair, null);
    for (const q of a.map.props) if (/stalactite|glow_thread|singing/.test(q.adv || q.id)) assert.ok(Math.abs(q.x * T + 8 - h.x) > 104 || Math.abs(q.y * T - h.y) > 200, "nothing before the steps"); for (const dx of [-24, 0, 24]) assert.ok(!a.ground.canStand(a.map, h.x + dx, h.y - 12, { type: "grove", species: null }), "a wall");
    beat(a); run(a, ST.RISES.quiet + ST.timesOf("wood").ends + 0.3); const s = a.place.stair, m = me(a); assert.equal(s.st, "up"); assert.deepEqual([s.x, s.y], [h.x, h.y]);
    Object.assign(m, { x: s.x + 20, y: s.y + 24 }); run(a, 0.2); let least = 1; const walked = new Set();
    if (how === "tap") AB.input(a, { goTo: { x: s.x, y: s.top - 30 } }); else if (how === "stick") AB.input(a, { move: { x: 0, y: -1 } }); else { const near = AB.view(a).adv.near; assert.equal(near && near.kind, "climb"); AB.usePlaceThing(a, near.thing); }
    for (let k = 0; k < 400 && a.place.state === "won"; k++) { AB.step(a, DT); const c = AB.view(a).adv.place.climb; assert.ok(!(c && c.into), "the old way out moves nobody"); const v = AB.view(a).me; if (a.place.state === "won") { const up = s.y - m.y; if (up > 4 && v.shrink) walked.add(v.shrink.k.toFixed(2)); } if (v.shrink) { assert.ok(v.shrink.k <= least + 1e-9, "only ever smaller on the way up"); least = v.shrink.k; } }
    run(a, 3); assert.equal(a.place.state, "road", how); assert.ok(least > 0.6 && least < 0.68, `${least}`); assert.ok(walked.size >= 4, `it gets smaller step by step as it walks, not at the end: ${[...walked]}`);
  }
});
test("less movement: open at once; left while it opens: open when one comes back; the switch off: the heap of crystal steps", () => {
  const a = make(2); a.stillPicture = true; toFight(a); beat(a); run(a, 1.7); assert.equal(a.place.stair.st, "up");
  const fresh = () => { const d = RS.seededBuild(21), b = make(21, {}, d.rand); d.free(); return b; }, b = fresh(), base = RS.remember(b); toFight(b); beat(b); run(b, 3);
  const saved = JSON.parse(JSON.stringify(RS.midRun(b, base, { start: A.cleanRun(b.run) || { ...b.run }, team: [] }))), c = fresh(); RS.restore(c, RS.remember(c), saved.mid); run(c, 5); assert.equal(c.place.stair.st, "up");
  const o = make(2, { silatHall: false }); toFight(o); beat(o); run(o, 2); assert.equal(o.things.find((t) => t.kind === "way_out").look, "true_path"); assert.ok(!AB.view(o).adv.place.hall);
});
test("its pictures are there, all on one canvas; it opens slowly and all the way, and every moment can be drawn", () => {
  const H = EXITS.wood.art.hall, size = (f) => { const b = fs.readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  for (const f of hallFiles(H)) assert.deepEqual(size(f), /leaf/.test(f) ? [32, 8] : /firefly/.test(f) ? [16, 4] : /ground/.test(f) ? [640, 416] : [H.w, H.h], f);
  const how = ST.timesOf("wood"); let was = 0; for (let t = 0; t <= how.roof + 1e-9; t += 0.02) { const k = stageOf(H.stages.length, t, how); assert.ok(k === was || k === was + 1, "never a stage left out"); was = k; } assert.equal(stageOf(H.stages.length, -1, how), 0); assert.equal(stageOf(H.stages.length, how.roof, how), H.stages.length - 1);
  for (const s of [null, ...Array.from({ length: 40 }, (_, i) => ({ st: "rises", t: i / 10 })), { st: "up" }]) { const n = []; drawHall({ drawImage: (f, ...q) => { assert.ok(q.every(Number.isInteger), `${f} ${q}`); n.push(f); } }, H, { x: 500, y: 300 }, s, 1234, (f) => f); assert.ok(n.length >= 1 && /wood_(wall|ground)/.test(n[0])); if (!s) assert.ok(n.some((f) => /shut/.test(f))); if (s && s.st === "up") assert.ok(n.some((f) => /open/.test(f))); }
});
test("once the dark has lifted the shut wall is looked at, then the fight begins; skipped, or with less movement, at once", () => {
  const time = (o) => { const a = make(4); Object.assign(a, o); const w = a.things.find((t) => t.kind === "waystone"), m = me(a); a.foes = []; Object.assign(m, { x: w.x, y: w.y + 26 }); a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, {}, (clock += 9000)); a.seal = null; walkIn(a); let t = 0, in0 = 0; for (let k = 0; k < 400 && a.place.state !== "arena"; k++) { AB.step(a, DT); if (a.place.down) in0 += DT; t += DT; } assert.equal(a.place.state, "arena"); return in0; };
  const long = time({}), calm = time({ stillPicture: true }); assert.ok(Math.abs(long - calm - ST.HALL_LOOK) < 0.15, `${long} ${calm}`);
  const hall = { x: 500, y: 300, look: "geode" }, mine = { x: 480, y: 500 }; assert.deepEqual(ST.hallEye(hall, mine, 0), mine); assert.deepEqual(ST.hallEye(hall, mine, 1), mine); assert.equal(ST.hallEye(hall, mine, 0.5).x, 500);
});
test("a tap goes straight to its end, but not one in the first second (the last blow's own), and never leaves anything half done", () => {
  const a = make(4); toFight(a); beat(a); const s = () => a.place.stair; run(a, ST.RISES.quiet + 0.3); assert.equal(s().st, "rises"); assert.equal(PL.skip(a), false); run(a, 0.3); assert.equal(s().st, "rises");
  run(a, ST.TAP_S); assert.equal(s().st, "rises"); assert.equal(PL.skip(a), true); const ev = run(a, 0.1); assert.equal(s().st, "up"); assert.ok(ev.filter((e) => e.kind === "place-thud").length === 0); assert.ok(ev.some((e) => e.kind === "place-stairs"));
  Object.assign(me(a), { x: s().x, y: s().y + 24 }); AB.input(a, { goTo: { x: s().x, y: s().top - 30 } }); run(a, 14); assert.equal(a.place.state, "road");
});
test("in the drawn clearing every attack of hers can be walked out of as well as in the old one", () => {
  const all = (o) => { const out = {}; for (let s = 1; s <= 4; s++) { const a = make(s, { jump: false, fairWarn: true, ...o }); toFight(a); tried(a, boss(a), 90, out, { start: s, reach: 100 }); } return out; }, bad = (out) => Object.values(out).reduce((n, t) => n + t.hit + t.shut, 0) / Object.values(out).reduce((n, t) => n + t.n, 0);
  const on = all({}), off = all({ silatHall: false }); assert.ok(Object.keys(on).length >= 2, Object.keys(on).join()); assert.ok(bad(on) <= bad(off) + 0.03, JSON.stringify([on, off]));
});
