// The mini bosses in files of their own (prototype adv_minibosses, advminiboss.js MORE): each one's own trick, on foot and
// with a jump. What all mini bosses share is in advminiboss.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import { FOE_MOVES } from "../../web/js/game/advfoemoves.js";
import { hasKey } from "../../web/js/game/advminiboss.js";
import { newRig, solveRig, stepRig } from "../../web/js/game/bossrig.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { answerCard, realRules } from "../../tools/game_sim/real-rules.mjs";
import DAHU, { DAHU as DAHU_TUNE } from "../../web/js/game/advmini-dahu-fight.js";
import DAHU_BODY from "../../web/js/game/advmini-dahu.js";

const DT = 1 / 30, PAIRS = [[DAHU, DAHU_BODY]];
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
