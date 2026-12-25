// The mini bosses in files of their own (prototype adv_minibosses, advminiboss.js MORE): each one's own trick, on foot and
// with a jump. What all mini bosses share is in advminiboss.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import { FOE_MOVES } from "../../web/js/game/advfoemoves.js";
import { MINI_MOVES, hasKey } from "../../web/js/game/advminiboss.js";
import { KUI } from "../../web/js/game/advmini2.js";
import { newRig, solveRig, stepRig } from "../../web/js/game/bossrig.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { answerCard, realRules } from "../../tools/game_sim/real-rules.mjs";
import DAHU, { DAHU as DAHU_TUNE } from "../../web/js/game/advmini-dahu-fight.js";
import DAHU_BODY from "../../web/js/game/advmini-dahu.js";
import KARKADANN, { KARKADANN as KARKADANN_TUNE } from "../../web/js/game/advmini-karkadann-fight.js";
import KARKADANN_BODY from "../../web/js/game/advmini-karkadann.js";
import BLUECAP, { BLUECAP as BLUECAP_TUNE } from "../../web/js/game/advmini-bluecap-fight.js";
import BLUECAP_BODY from "../../web/js/game/advmini-bluecap.js";
import BERBEROKA, { BERBEROKA as BERBEROKA_TUNE } from "../../web/js/game/advmini-berberoka-fight.js";
import BERBEROKA_BODY from "../../web/js/game/advmini-berberoka.js";
import AMPHISBAENA, { AMPHISBAENA as AMPHISBAENA_TUNE } from "../../web/js/game/advmini-amphisbaena-fight.js";
import AMPHISBAENA_BODY from "../../web/js/game/advmini-amphisbaena.js";

const DT = 1 / 30, PAIRS = [[DAHU, DAHU_BODY], [KARKADANN, KARKADANN_BODY], [BLUECAP, BLUECAP_BODY], [BERBEROKA, BERBEROKA_BODY], [AMPHISBAENA, AMPHISBAENA_BODY]];
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const me = (a) => a.inst.mine[a.inst.me];
/** An area with this mini boss alone in it; nothing attacks by itself. */
function meet(def, { jump = false, seed = 5 } = {}) {
  const boss = def.bosses[def.id];
  for (let s = seed; s < seed + 14; s++) {
    const rand = rng(s), a = AB.newArea({ area: boss.area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed: s, auto: false, ...realRules({ minibosses: true, jump }) });
    const f = a.foes.find((x) => x.kind === def.id);
    if (!f) continue;
    a.foes = [f]; a.points = -1e9; a.hazard = null;
    return { a, f };
  }
  assert.fail(`no ${def.id} in fourteen areas`);
}
/** Steps on, everybody kept whole; `each` runs before every step. */
function run(a, f, secs, each = () => {}) {
  const out = [];
  for (let i = 0; i < secs / DT && !a.over; i++) { for (const c of a.inst.mine) c.hp = c.max; f.hp = Math.max(f.hp, f.keepAt || f.max); each(i); out.push(...AB.step(a, DT)); }
  return out;
}
const at = (a, f, dx, dy = 0) => Object.assign(me(a), { x: f.x + dx, y: f.y + dy });
const blow = (a, f) => { const h = f.hp; AB.hurtFoe(a, f, 10, []); const d = h - f.hp; f.hp = h; return d; };
const until = (a, f, want, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (want()) return true; run(a, f, DT, each); } return want(); };
const wake = (a, f) => run(a, f, 0.2, () => at(a, f, 70));

test("each: rests by its sign till someone comes near, goes home when they leave, gives its key once", () => {
  for (const [def] of PAIRS) {
    const { a, f } = meet(def), boss = def.bosses[def.id];
    assert.ok(a.things.some((t) => t.kind === boss.sign.kind), boss.sign.kind);
    const x = f.x, y = f.y, ev = run(a, f, 3, () => at(a, f, 260));
    assert.ok(!ev.some((e) => e.kind === "foe-move") && f.x === x && f.y === y, def.id);
    wake(a, f); assert.notEqual(f.adv.mode, "rest", def.id);
    run(a, f, 0.2, () => Object.assign(me(a), { x: f.home.x + 900, y: f.home.y }));
    assert.equal(f.adv.mode, "rest", def.id);
    for (let i = 0; i < 90; i++) { answerCard(AB, a, { rand: () => 0.5 }); if (a.inst.aiming) AB.fire(a); if (!f.leave) AB.hurtFoe(a, f, 99999, []); AB.step(a, DT); }
    assert.ok(hasKey(a.run, boss.drops), boss.drops);
  }
});

test("each: every pose solves, every part, attack and thing has a picture", () => {
  for (const [def, body] of PAIRS) {
    assert.equal(def.id, body.id);
    for (const pose of Object.keys(body.def.poses)) for (const dir of [-1, 1]) {
      const rig = newRig(body.def, { x: 0, y: 0, seed: 2 });
      for (let i = 0; i < 40; i++) stepRig(rig, { x: i * 0.5 * dir, y: 0, pose, t: i / 40, at: 0.5, side: dir, dir, target: { x: 30 * dir, y: 20 }, air: -1, show: {} }, DT);
      for (const it of solveRig(rig)) { assert.ok(Number.isFinite(it.x) && Number.isFinite(it.y), `${def.id} ${pose} ${it.part}`); const p = body.pic(it, { side: dir, show: {} }); assert.ok(p.w > 2 && p.h > 2 && p.data.some((v) => v), `${def.id} ${pose} ${it.part}`); }
    }
    for (const b of Object.values(def.bosses)) assert.ok(body.things[b.sign.kind], b.sign.kind);
    for (const m of def.moves) assert.ok(FOE_MOVES.some((q) => q.id === m.id) && m.warn >= 0.7, `${m.id}: warned long enough to walk out of`);
  }
});

test("the Dahu: it runs its ring one way only, and stops to kick, never moving faster than you walk by much", () => {
  const { a, f } = meet(DAHU); wake(a, f);
  assert.ok(until(a, f, () => f.adv.mode === "lap", 4));
  const spot = { x: me(a).x, y: me(a).y }; let th = f.adv.th, stops = 0, was = false;
  until(a, f, () => f.adv.mode !== "lap", 12, () => { Object.assign(me(a), spot); if (f.adv.mode === "lap") { assert.ok(f.adv.th >= th - 1e-9); th = f.adv.th; if (!!f.adv.stop && !was) stops++; was = !!f.adv.stop; } });
  assert.equal(stops, DAHU_TUNE.legs); assert.equal(f.adv.mode, "charge");
  assert.ok(DAHU_TUNE.w * DAHU_TUNE.r < 115 && DAHU_TUNE.quick * DAHU_TUNE.r < 130);
});

test("the Dahu: run out of its ring, on your own feet, and it topples, wide open; stay in and it doesn't", () => {
  const { a, f } = meet(DAHU); wake(a, f);
  let out = false; const closed = blow(a, f);
  for (let k = 0; k < 8 && !out; k++) { // (some ways out are blocked by a tree: it is tried another way)
    assert.ok(until(a, f, () => f.adv.mode === "lap", 12));
    const ang = k * 0.8;
    out = until(a, f, () => f.adv.mode === "down", 3.4, (i) => { if (i === 0) AB.input(a, { goTo: { x: me(a).x + Math.cos(ang) * 60, y: me(a).y + Math.sin(ang) * 60 } }); });
  }
  assert.ok(out, "walked out"); assert.ok(blow(a, f) > closed * 2);
  run(a, f, DT);
  assert.equal(f.show.pose, "down");
  assert.ok(until(a, f, () => f.adv.mode !== "down", DAHU_TUNE.downS + 0.5));
});

// Measured over 60 creatures in five areas: in the first second of walking the slowest tenth cover 57 px, the middle one 72.
const PACE = 70, REACT = 0.3;
test("every mini boss's every attack can be walked out of, with no jump in the game", () => {
  for (const m of MINI_MOVES) {
    if (m.id === "kui_ring") continue; // (its way out is its gap: the next test)
    const z = m.zone, need = z.kind === "line" ? z.w / 2 + 9 : z.kind === "cone" ? Math.min(45 * Math.sin((z.deg * Math.PI) / 360), z.r - 45) + 9 : z.at === "self" ? z.r + 9 - 12 : z.r + 9; // (9: a creature's half width. Aimed at your feet; beside it when it is round itself; a cone from 45 px off, round the side or straight back)
    assert.ok(PACE * (m.warn - REACT) >= need, `${m.id}: ${Math.round(need)} px to go, ${Math.round(PACE * (m.warn - REACT))} px of walking`);
  }
  assert.ok(PACE * (KUI.walkWarn - REACT + 0.8 * (60 - 14) / (140 - 14)) >= KUI.gapOff * 60 - KUI.gapPx / 2 + 9, "the Kui's gap, from 60 px off");
  assert.ok(DAHU_TUNE.drift < 57 / 2, "out of the Dahu's ring, on snow");
});

test("the Karkadann: its charge ends in a standing stone: the horn sticks and its back is soft; twice, and the stone breaks", () => {
  const { a, f } = meet(KARKADANN); wake(a, f);
  const stones = a.things.filter((t) => t.kind === "horn_stone"); assert.ok(stones.length >= 3);
  const closed = blow(a, f), T = stones[0]; let n = 0;
  for (let k = 0; k < 2; k++) {
    f.adv.mode = "up"; f.act = null; a.zones = []; f.adv.n = 2; f.nextAt = 0; f.dizzy = 0;
    const u = Math.hypot(f.home.x - T.x, f.home.y - T.y), out = { x: (f.home.x - T.x) / u, y: (f.home.y - T.y) / u };
    Object.assign(f, { x: T.x + out.x * 110, y: T.y + out.y * 110, slide: null });
    const stuck = until(a, f, () => f.adv.mode === "stuck", 4, () => { const z = a.zones.find((q) => q.move === "karkadann_charge" && !q.landed); if (z) Object.assign(me(a), { x: T.x + out.x * 28 + out.y * 40, y: T.y + out.y * 28 - out.x * 40 }); else Object.assign(me(a), { x: T.x + out.x * 28, y: T.y + out.y * 28 }); });
    if (stuck && f.adv.stone === T.id) { n++; assert.equal(T.hits, n); run(a, f, DT); assert.equal(f.show.pose, "stuck"); assert.ok(blow(a, f) > closed * 2); }
  }
  assert.ok(n >= 1, "it stuck in the stone behind the player");
});

test("the Karkadann: with nothing in its way it runs through, and is as hard as ever", () => {
  const { a, f } = meet(KARKADANN); wake(a, f);
  a.things = a.things.filter((t) => t.kind !== "horn_stone");
  const ev = run(a, f, 8, () => { if (!a.zones.some((z) => !z.landed)) at(a, f, 90); });
  assert.ok(ev.some((e) => e.kind === "foe-move" && e.move === "karkadann_charge")); assert.ok(!f.adv.stone);
});

test("the Bluecap: hit the blue lamp and it goes dark; with one left the flame is caught, wide open; then all are lit again", () => {
  const { a, f } = meet(BLUECAP); wake(a, f);
  const lamps = () => a.things.filter((t) => t.kind === "miner_lamp"), n = lamps().length; assert.ok(n >= 3);
  let first = 0;
  for (let k = 0; k < n - 1; k++) {
    assert.ok(until(a, f, () => f.adv.mode === "in", 3, () => at(a, f, 0, 60)), `lamp ${k + 1}`);
    const blue = lamps().filter((t) => t.blue); assert.equal(blue.length, 1); assert.ok(Math.hypot(blue[0].x - f.x, blue[0].y - f.y) < 2, "it is where the blue light is");
    first ||= blow(a, f); f.adv.struck = true; run(a, f, DT);
    assert.equal(blue[0].lit, false); assert.ok(f.hidden, "and it is off to another");
  }
  assert.ok(until(a, f, () => f.adv.mode === "caught", 3)); assert.ok(blow(a, f) > first * 1.8);
  assert.ok(until(a, f, () => f.adv.mode === "in", BLUECAP_TUNE.caughtS + 2)); assert.equal(lamps().filter((t) => t.lit).length, n);
});

test("the Bluecap: left alone it moves by itself, and lights a dark lamp again", () => {
  const { a, f } = meet(BLUECAP); wake(a, f);
  const dark = () => a.things.filter((t) => t.kind === "miner_lamp" && !t.lit).length;
  assert.ok(until(a, f, () => f.adv.mode === "in", 3)); f.adv.struck = true; run(a, f, DT); assert.equal(dark(), 1);
  assert.ok(until(a, f, () => f.adv.mode === "in", 3));
  assert.ok(until(a, f, () => dark() === 0, BLUECAP_TUNE.staySlow + 4));
});

test("the Berberoka: it drinks at once, draws you in, and always pours; each fish kicked into its mouth hurts it and shrinks the flood", () => {
  const flood = (n) => {
    const { a, f } = meet(BERBEROKA), B = BERBEROKA_TUNE, fish = () => a.things.filter((t) => t.kind === "bait_fish" && t.of === f.id); wake(a, f);
    assert.equal(f.adv.mode, "drink"); assert.ok(fish().length >= 2 && fish().every((t) => t.secret), "on its bed, nothing to press");
    f.keepAt = 1; f.hp = f.max;
    at(a, f, 100); const x0 = Math.hypot(me(a).x - f.x, me(a).y - f.y); run(a, f, 1); const got = x0 - Math.hypot(me(a).x - f.x, me(a).y - f.y);
    assert.ok(got <= B.pull * 1.1, "never faster than that"); assert.ok(B.pull < 57 / 2);
    for (let i = 0; i < n; i++) { const t = fish().find((q) => !q.fed); Object.assign(me(a), { x: t.x, y: t.y }); run(a, f, 0.1); Object.assign(me(a), { x: f.x + 130, y: f.y }); }
    assert.ok(until(a, f, () => f.adv.mode === "pour", 6, () => at(a, f, 130))); const z = a.zones.find((q) => q.move === "berberoka_flood"); assert.ok(z);
    assert.equal(fish().length, 0, "the flood takes the rest");
    const lost = (f.max - f.hp) / f.max;
    assert.ok(until(a, f, () => f.adv.mode === "empty", 3, () => at(a, f, 130))); assert.ok(until(a, f, () => f.adv.mode === "up", 3));
    return { r: z.r, got, lost };
  };
  const all = flood(0), less = flood(2);
  assert.ok(all.got > 8, `it draws you in: ${all.got}`); assert.equal(all.r, BERBEROKA_TUNE.flood); assert.equal(all.lost, 0);
  assert.equal(less.r, BERBEROKA_TUNE.flood - 2 * BERBEROKA_TUNE.less); assert.ok(Math.abs(less.lost - 2 * BERBEROKA_TUNE.fish) < 0.01, `${less.lost}`);
});

test("the Berberoka: stand still and the flood washes you away", () => {
  const { a, f } = meet(BERBEROKA); wake(a, f); let hit = false;
  at(a, f, 60); const m = me(a);
  for (let i = 0; i < 9 / DT && !hit; i++) { f.hp = f.max; const h = m.hp; AB.step(a, DT); if (f.adv.mode === "empty" && m.hp < h) hit = true; if (a.zones.some((z) => z.move === "berberoka_flood" && z.hit)) hit = true; }
  assert.ok(hit);
});

test("the Amphisbaena: aimed at by its sleeping head; hit, that one wakes and the other sleeps, at the far end", () => {
  const { a, f } = meet(AMPHISBAENA); wake(a, f);
  assert.ok(until(a, f, () => f.adv.mode === "up", 2));
  for (let k = 0; k < 3; k++) {
    const s = f.adv, c = { ...s.c }, end = s.end, was = { x: f.x, y: f.y };
    assert.ok((f.x - c.x) * Math.cos(s.ang) + (f.y - c.y) * Math.sin(s.ang) < 0, "the game has it at the sleeping end");
    const by = (way) => { Object.assign(me(a), { x: c.x + Math.cos(s.ang) * 80 * way, y: c.y + Math.sin(s.ang) * 80 * way }); return blow(a, f); };
    const front = by(1); assert.ok(!s.struck, "from the waking side it glances off"); assert.ok(by(-1) > front * 2);
    assert.ok(until(a, f, () => f.adv.mode === "swap", 1)); assert.ok(until(a, f, () => f.adv.mode === "up", 2));
    assert.equal(f.adv.end, -end); assert.ok(Math.hypot(f.x - was.x, f.y - was.y) > 40, "the other end");
  }
});

test("the Amphisbaena: slower to turn than you are to run round it, and dizzy when it has rolled", () => {
  assert.ok((57 / 72) > AMPHISBAENA_TUNE.quick, "the slowest creature on snow still gets round it");
  const { a, f } = meet(AMPHISBAENA); wake(a, f); f.hp = f.keepAt = Math.round(f.max * 0.4); f.adv.rollAt = 0;
  assert.ok(until(a, f, () => f.adv.mode === "dizzy", 20, () => { if (f.adv.c && !a.zones.length) Object.assign(me(a), { x: f.adv.c.x + 80, y: f.adv.c.y }); }), "it rolled");
  run(a, f, DT); assert.equal(f.show.pose, "dizzy"); assert.ok(until(a, f, () => f.adv.mode === "up", AMPHISBAENA_TUNE.dizzyS + 1));
});
