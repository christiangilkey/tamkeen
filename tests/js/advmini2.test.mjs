// The Dokkaebi and the Kui (prototype adv_minibosses, advmini2.js): each one's own trick, with a jump in the game and
// without one. What all mini bosses share (off means none, one to an area, the key) is in advminiboss.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { moveById } from "../../web/js/game/data.js";
import { DOKKAEBI, KUI } from "../../web/js/game/advmini2.js";
import { DOKKAEBI_RIG, dokkaebiPicture } from "../../web/js/game/advmini-dokkaebi.js";
import { KUI_RIG, kuiPicture } from "../../web/js/game/advmini-kui.js";
import { newRig, solveRig, stepRig } from "../../web/js/game/bossrig.js";
import { hasKey } from "../../web/js/game/advminiboss.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { answerCard, realRules } from "../../tools/game_sim/real-rules.mjs";

const DT = 1 / 30, HOME = { dokkaebi: "willow", kui: "storm" };
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const me = (a) => a.inst.mine[a.inst.me];
/** Beaten all the way, as a player does it: worn down first, then the finishing move with its cards (adv_finishers). */
function finish(a, f) {
  for (let i = 0; i < 600 && !f.leave; i++) {
    for (const c of a.inst.mine) c.hp = c.max;
    if (!f.worn) AB.hurtFoe(a, f, 99999, []);
    else { Object.assign(me(a), { x: f.x + 26, y: f.y }); const id = me(a).moves.find((m) => moveById(m).kind === "attack" && !LB.whyNot(a.inst, "me", m)); if (id && !a.inst.quiz && !a.inst.aiming) AB.input(a, { attack: id }); }
    answerCard(AB, a, { rand: () => 0.5 }); if (a.inst.aiming) AB.fire(a); AB.step(a, DT);
  }
  assert.ok(f.leave, "the finishing move beats it"); for (let i = 0; i < 90; i++) AB.step(a, DT);
}
function meet(kind, { jump = false, seed = 5, run = null } = {}) { // an area with it alone, and nothing attacking it by itself
  for (let s = seed; s < seed + 12; s++) {
    const rand = rng(s), a = AB.newArea({ area: HOME[kind], team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed: s, auto: false, run, ...realRules({ minibosses: true, jump }) });
    const f = a.foes.find((x) => x.kind === kind);
    if (!f) continue;
    a.foes = [f]; a.points = -1e9; a.hazard = null;
    return { a, f };
  }
  assert.fail(`no ${kind} in twelve areas`);
}
/** Steps on; `each` runs before every step. Everybody kept whole. */
function run(a, f, secs, each = () => {}) {
  const out = [];
  for (let i = 0; i < secs / DT && !a.over; i++) { for (const c of a.inst.mine) c.hp = c.max; f.hp = Math.max(f.hp, f.keepAt || f.max); each(i); out.push(...AB.step(a, DT)); }
  return out;
}
const at = (a, f, dx, dy = 0) => Object.assign(me(a), { x: f.x + dx, y: f.y + dy });
const until = (a, f, want, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (want()) return true; run(a, f, DT, each); } return want(); };

test("both rest at their own place till someone comes near, with their sign on the way", () => {
  for (const [kind, sign] of [["dokkaebi", "jelly_bowl"], ["kui", "one_print"]]) {
    const { a, f } = meet(kind);
    assert.ok(a.things.filter((t) => t.kind === sign).length >= 2, sign);
    assert.ok(!a.things.some((t) => /^gold_/.test(t.kind)), "the Alicanto's gold is the Alicanto's");
    const x = f.x, y = f.y, ev = run(a, f, 4, () => at(a, f, 260));
    assert.ok(!ev.some((e) => e.kind === "foe-move") && f.x === x && f.y === y, kind);
    run(a, f, 0.2, () => at(a, f, 70));
    assert.notEqual(f.adv.mode, "rest");
    run(a, f, 0.2, () => at(a, f, 700));
    assert.equal(f.adv.mode, "rest");
  }
});

const hatOf = (a, f) => a.things.find((t) => t.kind === "magic_hat" && t.of === f.id);
/** Stands still till it grabs, then walks out of its arms: it falls over and its hat rolls off. */
function missed(a, f, secs = 8) {
  assert.ok(until(a, f, () => f.adv.mode === "grab", secs, () => {}), "it came and grabbed");
  const m = me(a), n = Math.hypot(m.x - f.x, m.y - f.y) || 1;
  AB.input(a, { goTo: { x: m.x + ((m.x - f.x) / n) * 60, y: m.y + ((m.y - f.y) / n) * 60 } });
  assert.ok(until(a, f, () => f.adv.mode === "race", 2), "out of the ring on foot");
}

test("the Dokkaebi: under its hat only its prints come, one deep, one light, and close by a blow finds it", () => {
  const { a, f } = meet("dokkaebi");
  run(a, f, 0.2, () => at(a, f, 70));
  assert.ok(f.adv.mode === "hat" && f.hidden && f.show.unseen, "gone at once: the hat is the whole fight");
  assert.ok(Math.hypot(f.x - me(a).x, f.y - me(a).y) > 60, "it starts far enough off to be watched coming");
  const far = f.hp; AB.hurtFoe(a, f, 10, []); assert.equal(f.hp, far);
  assert.ok(until(a, f, () => !f.hidden, 5), "near, it can be hit");
  const h = f.hp; AB.hurtFoe(a, f, 10, []); assert.ok(Math.abs(h - f.hp - 10 * DOKKAEBI.unseen) < 1e-6 && f.show.flash === a.inst.time);
  assert.ok(until(a, f, () => f.adv.mode === "grab", 5));
  assert.ok(f.show.prints.length >= 4 && f.show.prints.some((p) => p.limp) && f.show.prints.some((p) => !p.limp));
  assert.ok(a.zones.find((q) => q.move === "dokkaebi_grab").warn >= 0.8);
});

test("the Dokkaebi: it grabs and misses, falls over, and its hat rolls off: take three and it is beaten", () => {
  for (const jump of [false, true]) {
    const { a, f } = meet("dokkaebi", { jump });
    run(a, f, 0.2, () => at(a, f, 70));
    f.keepAt = 1; let hp = f.hp;
    for (let n = 1; n <= DOKKAEBI.hats; n++) {
      if (n > 1) assert.ok(until(a, f, () => f.adv.mode === "hat", 3), "it had another up its sleeve");
      missed(a, f);
      assert.ok(!f.hidden && !f.show.unseen);
      const t = hatOf(a, f); assert.equal(t.n, n - 1); assert.ok(Math.hypot(t.x - f.x, t.y - f.y) > 10);
      AB.input(a, { goTo: { x: t.x, y: t.y } });
      assert.ok(until(a, f, () => f.adv.hats === n, 3), `hat ${n} is reached on foot before it has crawled there`);
      assert.ok(!hatOf(a, f));
      if (n < DOKKAEBI.hats) { assert.ok(Math.abs(hp - f.hp - f.max * DOKKAEBI.hat) < 2); hp = f.hp; }
    }
    assert.ok(f.leave > 0 || f.worn, "nowhere left to hide");
  }
});

test("the Dokkaebi: stand and be caught, and it keeps its hat; leave the hat lying, and it has it back", () => {
  const { a, f } = meet("dokkaebi");
  run(a, f, 0.2, () => at(a, f, 70));
  const spot = { x: me(a).x, y: me(a).y }, stay = () => Object.assign(me(a), spot);
  assert.ok(until(a, f, () => f.adv.mode === "grab", 6, stay)); assert.ok(until(a, f, () => f.adv.mode !== "grab", 2, stay));
  assert.ok(f.adv.mode === "hat" && f.adv.hats === 0 && !hatOf(a, f));
  missed(a, f);
  assert.ok(until(a, f, () => f.adv.mode === "hat", 6, () => { const t = hatOf(a, f); if (t) at(a, f, (f.x - t.x) * 2, (f.y - t.y) * 2); }));
  assert.ok(f.adv.hats === 0 && !hatOf(a, f));
});

test("the Dokkaebi: tread on its newest print and it grabs at once; on the false row's, and that row is gone", () => {
  const grabs = (tread) => { const { a, f } = meet("dokkaebi"); run(a, f, 0.2, () => at(a, f, 70)); const spot = { x: me(a).x, y: me(a).y }, T = a.inst.time;
    assert.ok(until(a, f, () => f.adv.mode === "grab", 6, () => { const p = tread && f.show.prints.find((q) => q.last && q.row === 0); Object.assign(me(a), p ? { x: p.x, y: p.y } : spot); })); return a.inst.time - T; };
  const led = grabs(true), left = grabs(false); assert.ok(led < 1 && left > led * 1.5, `${led.toFixed(1)} s against ${left.toFixed(1)} s`);
  const { a, f } = meet("dokkaebi"); run(a, f, 0.2, () => at(a, f, 70)); f.adv.hats = 2; missed(a, f); f.adv.hats = 2; const spot = { x: me(a).x, y: me(a).y };
  assert.ok(until(a, f, () => f.adv.mode === "hat" && f.adv.fake && f.show.prints.some((p) => p.last && p.row === 1), 9, () => Object.assign(me(a), spot)));
  assert.ok(until(a, f, () => !f.adv.fake && f.adv.mode === "hat", 3, () => { const p = f.show.prints.find((q) => q.last && q.row === 1); if (p) Object.assign(me(a), { x: p.x, y: p.y }); }));
});

test("the Dokkaebi: its hat out of its reach, it still has it back: it never crawls on for ever", () => {
  const { a, f } = meet("dokkaebi"); run(a, f, 0.2, () => at(a, f, 70)); missed(a, f); const p = { x: f.x, y: f.y };
  assert.ok(until(a, f, () => f.adv.mode === "hat", DOKKAEBI.raceS + 0.5, () => { if (f.adv.mode === "race") { Object.assign(f, p); at(a, f, -60); } }));
});

test("the Dokkaebi: hurt, it sends a second row of prints from your other side, and those never limp", () => {
  const { a, f } = meet("dokkaebi");
  run(a, f, 0.2, () => at(a, f, 70)); f.adv.hats = 2;
  missed(a, f); f.adv.hats = 2; const spot = { x: me(a).x, y: me(a).y };
  assert.ok(until(a, f, () => f.adv.mode === "hat" && f.adv.fake && f.show.prints.length > 6, 9, () => Object.assign(me(a), spot)));
  const side = (p) => Math.sign((p.x - spot.x) * (f.x - spot.x) + (p.y - spot.y) * (f.y - spot.y)), ps = f.show.prints;
  assert.ok(ps.some((p) => side(p) < 0) && ps.every((p) => side(p) > 0 || !p.limp));
});

test("the Kui: three leaps to a bar, a ring from each landing; a ring that goes by you rolls back into it", () => {
  const bar = (jump, keep) => {
    const { a, f } = meet("kui", { jump }), rings = new Set();
    run(a, f, 0.2, () => at(a, f, 80));
    let hopped = null, back = 0, was = null; f.keepAt = 1; const h0 = f.hp;
    until(a, f, () => f.adv.mode === "breath", 16, () => {
      const z = a.zones.find((q) => q.move === "kui_ring"); let ang = 0;
      if (z) { rings.add(z); if (jump) assert.equal(z.gap, 0); else { const d = Math.hypot(me(a).x - f.x, me(a).y - f.y), off = Math.abs(Math.atan2(Math.sin(z.gapAt - (z.was ??= Math.atan2(me(a).y - f.y, me(a).x - f.x))), Math.cos(z.gapAt - z.was))); if (!z.told) { z.told = true; assert.ok(off * d - z.gap / 2 < 60, "a few steps"); } ang = keep ? z.gapAt : z.gapAt + Math.PI; } }
      if (!f.adv.up) at(a, f, Math.cos(ang) * 60, Math.sin(ang) * 60);
      if (jump && keep && z && hopped !== z && z.t > z.warn + z.roll * (60 - z.r0) / (z.r1 - z.r0) - 0.2) { hopped = z; AB.input(a, { jump: true }); }
      if (f.show.back && f.show.back !== was) { was = f.show.back; back++; }
    });
    assert.equal(rings.size, KUI.beats);
    run(a, f, 0.5); // (the last one gets home)
    return { kept: f.adv.kept, back, lost: (h0 - f.hp) / f.max };
  };
  for (const jump of [true, false]) {
    const good = bar(jump, true), bad = bar(jump, false);
    assert.deepEqual([good.kept, good.back], [KUI.beats, KUI.beats], `jump ${jump}: ${JSON.stringify(good)}`); assert.deepEqual([bad.kept, bad.back, bad.lost], [0, 0, 0], `jump ${jump}`);
    assert.ok(Math.abs(good.lost - KUI.beats * KUI.beat) < 0.01, `${good.lost}`);
  }
});

test("the Kui: its hide is a drum, blows count for less, and there is no moment when it is wide open", () => {
  const { a, f } = meet("kui");
  run(a, f, 0.2, () => at(a, f, 80));
  const all = new Set(); until(a, f, () => false, 12, (i) => { at(a, f, 60); if (i % 10 === 0) { const h = f.hp; AB.hurtFoe(a, f, 10, []); all.add((h - f.hp).toFixed(3)); f.hp = h; } });
  assert.deepEqual([...all], [(10 * KUI.drum).toFixed(3)]);
});

test("each gives its key, once", () => {
  for (const [kind, key] of [["dokkaebi", "odd_hat"], ["kui", "hide_drum"]]) {
    const { a, f } = meet(kind);
    f.adv = null; AB.hurtFoe(a, f, 99999, []);
    finish(a, f);
    assert.ok(hasKey(a.run, key), key);
  }
});

test("their bodies: every pose solves, every part has a picture, the bandaged leg is on its right", () => {
  for (const [def, pic] of [[DOKKAEBI_RIG, dokkaebiPicture], [KUI_RIG, kuiPicture]]) for (const pose of Object.keys(def.poses)) for (const side of [-1, 1]) {
    const rig = newRig(def, { x: 0, y: 0, seed: 2 });
    for (let i = 0; i < 40; i++) stepRig(rig, { x: i * 0.5, y: 0, pose, t: i / 40, at: 0.5, side, dir: side, target: { x: 30, y: 20 }, air: pose === "hop" ? i / 40 : -1 }, DT);
    for (const it of solveRig(rig)) { assert.ok(Number.isFinite(it.x) && Number.isFinite(it.y), `${pose} ${it.part}`); const p = pic(it, { side }); assert.ok(p.w > 2 && p.h > 2 && p.data.some((v) => v), `${pose} ${it.part}`); }
  }
  const leg = (flip, side) => dokkaebiPicture({ limb: "l", part: "shin", ang: 90, flip }, { side });
  const orange = (p) => { let n = 0; for (let i = 0; i < p.data.length; i += 4) if (p.data[i] === 0xe6 && p.data[i + 1] === 0x90) n++; return n; }; // (its bandage)
  for (const side of [-1, 1]) { assert.ok(orange(leg(side < 0, side)) > 5); assert.equal(orange(leg(side > 0, side)), 0); }
});
