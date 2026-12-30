// The mini bosses in files of their own (prototype adv_minibosses, advminiboss.js MORE): each one's own trick, on foot and
// with a jump. What all mini bosses share is in advminiboss.test.mjs.
import { RING } from "../../web/js/game/advring.js";
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { moveById } from "../../web/js/game/data.js";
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
/** Beaten all the way, as a player does it: worn down first, then the finishing move with its cards (adv_finishers). */
function finish(a, f) {
  for (let i = 0; i < 600 && !f.leave; i++) {
    for (const c of a.inst.mine) c.hp = c.max;
    if (!f.worn) { a.paid = { foe: f.id, till: 1e9 }; AB.hurtFoe(a, f, 99999, []); } // (a paid blow: advtrick.js)
    else { Object.assign(me(a), { x: f.x + 26, y: f.y }); const id = me(a).moves.find((m) => moveById(m).kind === "attack" && !LB.whyNot(a.inst, "me", m)); if (id && !a.inst.quiz && !a.inst.aiming) AB.input(a, { attack: id }); }
    answerCard(AB, a, { rand: () => 0.5 }); if (a.inst.aiming) AB.fire(a); AB.step(a, DT);
  }
  assert.ok(f.leave, "the finishing move beats it"); for (let i = 0; i < 90; i++) AB.step(a, DT);
}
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
    const boss = def.bosses[def.id], signed = (m) => m.a.things.some((t) => t.kind === boss.sign.kind); let m = meet(def); for (let seed = 6; seed < 14 && !signed(m); seed++) m = meet(def, { seed }); // (a winding level may have no straight way for its trail)
    const { a, f } = m; assert.ok(signed(m), boss.sign.kind);
    const x = f.x, y = f.y, ev = run(a, f, 3, () => at(a, f, 260));
    assert.ok(!ev.some((e) => e.kind === "foe-move") && f.x === x && f.y === y, def.id);
    wake(a, f); assert.notEqual(f.adv.mode, "rest", def.id);
    run(a, f, 0.2, () => Object.assign(me(a), { x: f.home.x + 900, y: f.home.y }));
    assert.equal(f.adv.mode, "rest", def.id);
    finish(a, f);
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
  assert.ok(until(a, f, () => f.adv.mode === "lap", 4)); f.adv.slipped = true;
  const spot = { x: me(a).x, y: me(a).y }; let th = f.adv.th, stops = 0, was = false;
  until(a, f, () => f.adv.mode !== "lap", 12, () => { Object.assign(me(a), spot); if (f.adv.mode === "lap") { assert.ok(f.adv.th >= th - 1e-9); th = f.adv.th; if (!!f.adv.stop && !was) stops++; was = !!f.adv.stop; } });
  assert.equal(stops, DAHU_TUNE.legs); assert.equal(f.adv.mode, "charge");
  assert.ok(DAHU_TUNE.w * DAHU_TUNE.r < 115 && DAHU_TUNE.quick * DAHU_TUNE.r < 130);
});

test("the Dahu: once, by itself, it tries to turn and slips, for a moment", () => {
  const { a, f } = meet(DAHU); wake(a, f); const spot = { x: me(a).x, y: me(a).y }, stay = () => Object.assign(me(a), spot);
  assert.ok(until(a, f, () => f.adv.mode === "down", 5, stay), "it slipped"); const t = a.inst.time;
  assert.ok(until(a, f, () => f.adv.mode !== "down", 3, stay)); assert.ok(a.inst.time - t < DAHU_TUNE.downS / 2, "up again soon");
  let again = false; run(a, f, 8, () => { stay(); again ||= f.adv.mode === "down"; }); assert.ok(!again, "only once");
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
  assert.ok(PACE * (KUI.walkWarn - REACT + 0.8 * (60 - 14) / (140 - 14)) >= ((RING.edge[1] * Math.PI) / 180) * 60 + 9, "the open side of the Kui's ring, from 60 px off");
  assert.ok(DAHU_TUNE.drift < 57 / 2, "out of the Dahu's ring, on snow");
});

/** The Karkadann set 110 px from a stone, and you before it: you step off its line. True: the stone came down on it. */
function charged(a, f, T, B = KARKADANN_TUNE) {
  Object.assign(f.adv, { mode: "up", n: 2, again: true, shown: true }); f.act = null; a.zones = []; f.nextAt = 0; f.dizzy = 0; f.keepAt = 1; f.hp = f.max;
  const u = Math.hypot(f.home.x - T.x, f.home.y - T.y), out = { x: (f.home.x - T.x) / u, y: (f.home.y - T.y) / u };
  Object.assign(f, { x: T.x + out.x * 110, y: T.y + out.y * 110, slide: null });
  const ok = until(a, f, () => f.adv.mode === "broken", 4, () => { const z = a.zones.find((q) => q.move === "karkadann_charge" && !q.landed), k = z ? 40 : 0; Object.assign(me(a), { x: T.x + out.x * 28 + out.y * k, y: T.y + out.y * 28 - out.x * k }); });
  return ok && T.hits === 2 && Math.abs((f.max - f.hp) / f.max - B.stone) < 0.01;
}
test("the Karkadann: a stone it charges into breaks and comes down on it; its hide is broken: down on its knees, every blow counts double, then it closes again", () => {
  const { a, f } = meet(KARKADANN); wake(a, f);
  const all = a.things.filter((t) => t.kind === "horn_stone"); assert.ok(all.length >= 3);
  const closed = blow(a, f); let n = 0;
  for (const T of all) if (charged(a, f, T)) { n++; assert.ok(blow(a, f) >= closed * 2 - 1e-6, "double"); run(a, f, DT); assert.equal(f.show.pose, "broken"); assert.ok(f.dizzy > 0, "stars"); assert.ok(until(a, f, () => f.adv.mode === "up", KARKADANN_TUNE.openS + KARKADANN_TUNE.riseS + 0.2)); assert.ok(blow(a, f) <= closed + 1e-6, "closed again"); }
  assert.ok(n >= 2, `${n} stones came down on it`);
});

test("the Karkadann: its first charge is at a stone, not at you, and its line shows it", () => {
  const { a, f } = meet(KARKADANN); wake(a, f); f.keepAt = 1; f.hp = f.max;
  const spot = { x: me(a).x, y: me(a).y }, stay = () => Object.assign(me(a), spot);
  assert.ok(until(a, f, () => a.zones.some((q) => q.move === "karkadann_charge"), 5, stay));
  const z = a.zones.find((q) => q.move === "karkadann_charge"), T = a.things.find((t) => t.id === f.adv.lead); assert.ok(T, "a stone");
  assert.ok(Math.abs((T.x - z.x) * z.dy - (T.y - 4 - z.y) * z.dx) < 2, "on its line");
  assert.ok(until(a, f, () => f.adv.mode === "broken", 3, stay)); assert.equal(T.hits, 2); assert.ok(Math.abs((f.max - f.hp) / f.max - KARKADANN_TUNE.first) < 0.01);
});

test("the Karkadann: with nothing in its way it runs through, and is as hard as ever", () => {
  const { a, f } = meet(KARKADANN); wake(a, f);
  a.things = a.things.filter((t) => t.kind !== "horn_stone");
  const ev = run(a, f, 8, () => { if (!a.zones.some((z) => !z.landed)) at(a, f, 90); });
  assert.ok(ev.some((e) => e.kind === "foe-move" && e.move === "karkadann_charge")); assert.ok(!f.adv.stone && !(f.adv.stones > 0)); assert.ok(until(a, f, () => f.adv.mode === "skid", 8, () => { if (!a.zones.some((z) => !z.landed)) at(a, f, 90); }), "it skids and looks round"); assert.ok(!(f.dizzy > 0));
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

/** You beside the Amphisbaena's middle: `way` 1 past the waking head, -1 past the sleeping one. */
const side = (a, f, way) => Object.assign(me(a), { x: f.adv.c.x + Math.cos(f.adv.ang) * 80 * way, y: f.adv.c.y + Math.sin(f.adv.ang) * 80 * way });
test("the Amphisbaena: hit the sleeper and it wakes and bites the other, which takes a piece of their health; then that one sleeps", () => {
  const { a, f } = meet(AMPHISBAENA), B = AMPHISBAENA_TUNE; wake(a, f); f.keepAt = 1; f.hp = f.max;
  assert.ok(until(a, f, () => f.adv.mode === "up", 2)); f.adv.rollAt = 1e9;
  for (let k = 0; k < 3; k++) {
    const s = f.adv, end = s.end;
    run(a, f, DT * 2, () => { side(a, f, 1); a.zones = []; f.act = null; }); assert.equal(s.on, 1, "aimed at by the head you are at"); const front = blow(a, f); assert.ok(front > 0 && !s.struck, "the waking one: less, and nothing more");
    run(a, f, DT * 2, () => { side(a, f, -1); a.zones = []; f.act = null; }); assert.equal(s.on, -1); assert.ok(blow(a, f) >= front * 2);
    f.hp = f.max; assert.ok(until(a, f, () => s.mode === "swap", 1)); assert.ok(until(a, f, () => s.mode === "up", 2)); f.keepAt = 1;
    assert.ok(Math.abs((f.max - f.hp) / f.max - B.bite) < 0.01, "the bite"); assert.equal(s.end, -end, "and they have changed places");
  }
  assert.ok(B.swapS < 1);
});

test("the Amphisbaena: slower to turn than you are to run round it; when it has rolled, its sleeping head lies on your side", () => {
  assert.ok((57 / 72) > AMPHISBAENA_TUNE.quick, "the slowest creature on snow still gets round it");
  const { a, f } = meet(AMPHISBAENA); wake(a, f); f.hp = f.keepAt = Math.round(f.max * 0.4); f.adv.rollAt = 0; let spot = null;
  assert.ok(until(a, f, () => f.adv.mode === "roll", 20, () => { if (f.adv.c && !a.zones.length) Object.assign(me(a), { x: f.adv.c.x + 80, y: f.adv.c.y }); spot = { x: me(a).x, y: me(a).y }; }), "it rolled");
  assert.ok(until(a, f, () => f.adv.mode === "up" && f.show.sleeper, 4, () => Object.assign(me(a), spot))); const s = f.adv; assert.equal(s.on, -1);
  assert.ok(Math.hypot(f.show.sleeper ? f.show.sleeper.x - me(a).x : f.x - me(a).x, (f.show.sleeper || f).y - me(a).y) < Math.hypot(2 * s.c.x - f.x - me(a).x, 2 * s.c.y - f.y - me(a).y), `the sleeper is nearer you ${JSON.stringify([s.c, s.ang, f.x, f.y, me(a).x, me(a).y, spot])}`);
});

test("what a boss's own trick does to it is shown: one event with the health it cost; and a blow on the Karkadann's hide glances off, till the hide is broken", () => {
  const { a, f } = meet(KARKADANN); wake(a, f); const T = a.things.find((t) => t.kind === "horn_stone"), seen = [], step = AB.step;
  const m = me(a), hit = () => { const ev = []; AB.hurtFoe(a, f, 40, ev); return ev.find((e) => e.kind === "glance"); };
  const g = hit(); assert.ok(g && g.dmg === 20 && g.boss === "karkadann", JSON.stringify(g));
  Object.assign(f.adv, { mode: "struck", until: a.inst.time, stone: T.id, lead1: false }); f.hp = f.max; for (let i = 0; i < 4; i++) seen.push(...step(a, DT));
  const e = seen.find((q) => q.kind === "trick-hit"); assert.ok(e && Math.abs(e.from - e.to - KARKADANN_TUNE.stone) < 0.01 && e.dmg > 0 && m, JSON.stringify(e)); assert.equal(f.adv.mode, "broken"); assert.ok(!hit());
});
