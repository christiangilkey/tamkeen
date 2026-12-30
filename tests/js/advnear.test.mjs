// Enemies come in round the player, as many as the run is far on and the player can handle, never by the clock
// (web/js/game/advnear.js; Chris, 2026-12-29). And runs saved before finds took one flashcard.
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as NR from "../../web/js/game/advnear.js";
import * as PL from "../../web/js/game/bossplaces.js";
import { WATERY, TILE } from "../../web/js/game/battlemap.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules, answerCard } from "../../tools/game_sim/real-rules.mjs";

const DT = 1 / 30, dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (id, seed, run = {}, o = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: rng(seed), seed, auto: true, run: { cleared: 0, minutes: 0, ...run }, ...realRules(), ...o });
const me = (a) => a.inst.mine[a.inst.me];
/** The computer plays for `secs`; `each(a)` after every step. `think`: seconds over a card, `idle`: calls of step while it is open. */
function play(a, secs, { each = () => {}, think = 0, idle = 0, heal = true } = {}) {
  const r = rng(5);
  for (let i = 0; i < secs / DT && !a.over; i++) {
    if (heal) for (const c of a.inst.mine) c.hp = c.max;
    const m = me(a), f = a.foes.filter((x) => !x.leave).sort((p, q) => dist(p, m) - dist(q, m))[0];
    if (f && i % 30 === 0) AB.input(a, { goTo: { x: f.x, y: f.y } });
    if (i % 20 === 0) AB.input(a, { attack: m.moves[0] });
    if (a.inst.quiz && a.inst.quiz.card) for (let k = 0; k < idle; k++) AB.step(a, DT);
    answerCard(AB, a, { rand: r, think });
    if (a.inst.aiming) AB.fire(a);
    AB.step(a, DT);
    each(a);
  }
}
const AREAS = ["shore", "willow", "wells", "pass", "ember", "storm", "grotto", "mistmere", "dungeon", "fort", "mines", "archive"];

test("the first enemies stand a short walk from the start, never on top of it", () => {
  for (const id of AREAS) {
    const a = area(id, 11), s = a.inst.starts.me, own = a.foes.filter((f) => !f.guard && !f.show && !f.of);
    assert.ok(own.every((f) => dist(f, s) > 230), `${id}: nobody on top of the start`);
    assert.ok(own.filter((f) => dist(f, s) < 440).length >= 1, `${id}: somebody within a short walk`);
  }
});

test("whoever comes in is out of view, on dry open ground, and never one that keeps its place", () => {
  let came = 0;
  for (const id of AREAS) {
    const a = area(id, 23), at = new Map(), keep = a.foes.filter((f) => f.guard || f.hidden || f.perch || f.show).map((f) => f.id);
    play(a, 40, { each: () => {
      for (const f of a.foes) if (f.cameAt && at.get(f.id) !== f.cameAt) {
        at.set(f.id, f.cameAt); came++;
        assert.ok(dist(f, me(a)) > 325, `${id}: ${f.kind} came in at ${Math.round(dist(f, me(a)))} px`);
        const t = Math.floor(f.y / TILE) * a.map.cols + Math.floor(f.x / TILE);
        assert.ok(!WATERY.has(a.map.tiles[t]), `${id}: ${f.kind} came in in water`);
        assert.ok(!keep.includes(f.id), `${id}: ${f.kind} was to stay where it was`);
      }
    } });
  }
  assert.ok(came > 20, `${came} came in`);
});

test("how many come goes by how far the run is, never by the clock", () => {
  const at = (cleared, minutes) => { const a = area("shore", 3, { cleared, minutes }); return [NR.wantOf(a), NR.rateOf(a)]; };
  for (const n of [0, 2, 5]) assert.deepEqual(at(n, 0), at(n, 90));
  assert.deepEqual([0, 2, 4].map((n) => at(n, 0)[0]), [3, 3, 4]);
  assert.ok(at(30, 0)[0] <= AB.MAX_FOES);
  // the director's points, half an hour of clock apart: the same
  const pts = [0, 30].map((minutes) => { const a = area("shore", 3, { minutes }); a.points = -1000; for (let i = 0; i < 300; i++) AB.step(a, DT); return a.points; });
  assert.ok(Math.abs(pts[0] - pts[1]) < 1e-6, pts.join(" "));
});

test("nobody is left alone for long, not even with the points spent", () => {
  assert.ok(NR.longOf({ run: { cleared: 0 } }) > NR.longOf({ run: { cleared: 3 } }), "later areas: sooner");
  assert.equal(NR.longOf({ run: { cleared: 40 } }), NR.NEAR.long[2]);
  for (const id of AREAS) {
    const a = area(id, 23), s = a.inst.starts.me; let at = null;
    a.foes = []; a.hazard = null; Object.assign(me(a), { x: s.x, y: s.y });
    for (let i = 0; i < 20 / DT && at == null; i++) { a.points = -40; for (const c of a.inst.mine) c.hp = c.max; AB.step(a, DT); if (a.foes.some((f) => f.cameAt)) at = i * DT; }
    assert.ok(at != null && at > NR.longOf(a) - 1 && at < NR.longOf(a) + 3, `${id}: somebody after ${at} s`);
    assert.ok(a.points >= -NR.NEAR.debt * 2, `${id}: ${a.points} points owed at most`);
  }
});

test("a slow reader meets exactly as many as a quick one", () => {
  const run = (o) => { const a = area("shore", 31), log = []; let n = 0; play(a, 60, { ...o, each: () => { const c = a.foes.filter((f) => f.cameAt).length; if (c !== n) { n = c; log.push([Math.round(a.inst.time * 100), c]); } } }); return { log, hand: a.run.hand, beaten: a.run.beaten, time: a.inst.time }; };
  assert.deepEqual(run({ think: 40, idle: 90 }), run({ think: 1.2, idle: 0 }));
});

test("what a player can handle moves slowly, within its range, and never up for one who is nearly down", () => {
  const a = area("shore", 7), api = { stand: () => false, room: () => false, floor: () => 0, may: () => false, most: 8 }, m = me(a);
  a.foes = [];
  const beat = () => { a.run.beaten.thornhog = (a.run.beaten.thornhog || 0) + 1; NR.comeIn(a, m, DT, api); return NR.handOf(a); };
  NR.comeIn(a, m, DT, api);
  const h0 = NR.handOf(a), h1 = beat();
  assert.ok(h1 > h0 && h1 - h0 < 0.06, "one quick fight: a small step");
  for (let i = 0; i < 60; i++) beat();
  assert.ok(NR.handOf(a) > 1.2 && NR.handOf(a) <= NR.HAND.high);
  const top = NR.handOf(a), want = NR.wantOf(a);
  for (const c of a.inst.mine) c.hp = c.max * 0.2;
  beat();
  assert.ok(NR.handOf(a) <= top && NR.wantOf(a) < want, "little health left: one fewer comes");
  for (const c of a.inst.mine) c.hp = c.max;
  NR.comeIn(a, m, DT, api);
  for (let i = 0; i < 80; i++) { for (const c of a.inst.mine) c.hp = c.max; NR.comeIn(a, m, DT, api); for (const c of a.inst.mine) c.hp = c.max * 0.5; beat(); }
  assert.ok(NR.handOf(a) >= NR.HAND.low && NR.handOf(a) < 1, "hard fights: fewer");
});

test("while the boss waits in his own place a few still come, but none by his door", () => {
  const a = area("shore", 7100);
  assert.ok(a.place);
  a.phase = "guardian"; a.foes = []; PL.arm(a);
  for (let i = 0; i < 60; i++) AB.step(a, DT);
  assert.equal(a.place.state, "open");
  let most = 0;
  play(a, 60, { each: () => { const c = a.foes.filter((f) => f.cameAt && !f.leave && !f.of); most = Math.max(most, c.length); for (const f of c) if (f.cameAt === a.inst.time) assert.ok(dist(f, a.place.mouth) > 200); } });
  assert.ok(most >= 1 && most <= NR.NEAR.bossMost, `${most}`);
});
