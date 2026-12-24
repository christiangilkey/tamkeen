// The Dokkaebi and the Kui (prototype adv_minibosses, advmini2.js): each one's own trick, with a jump in the game and
// without one. What all mini bosses share (off means none, one to an area, the key) is in advminiboss.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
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
const blow = (a, f, dx) => { at(a, f, dx); const h = f.hp; AB.hurtFoe(a, f, 10, []); const d = h - f.hp; f.hp = h; return d; };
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

test("the Dokkaebi: only its right side gives, and it turns to guard it", () => {
  const { a, f } = meet("dokkaebi");
  run(a, f, 0.2, () => at(a, f, 70));
  const side = f.adv.side, right = blow(a, f, side * 30), left = blow(a, f, -side * 30);
  assert.ok(right > left * 2, `${right} against ${left}`);
  run(a, f, 0.1); assert.equal(f.show.laugh, true); // (it only laughs)
  assert.ok(until(a, f, () => f.adv.side === -side, 6, () => { f.nextAt = a.inst.time + 5; at(a, f, side * 30); }), "it turned");
  assert.ok(blow(a, f, -side * 30) > blow(a, f, side * 30) * 2, "and its right side with it");
});

test("the Dokkaebi: its club sticks after a slam, and it can't turn till it is out", () => {
  const { a, f } = meet("dokkaebi");
  run(a, f, 0.2, () => at(a, f, 70));
  assert.ok(until(a, f, () => f.adv.stuck > a.inst.time, 8, () => at(a, f, 40)), "it slammed");
  const side = f.adv.side;
  run(a, f, DOKKAEBI.stuckS - 0.2, () => { at(a, f, side * 30); assert.equal(f.adv.side, side); });
});

test("the Dokkaebi: hurt enough it puts on its hat; only prints come; missed, it falls over", () => {
  for (const jump of [false, true]) {
    const { a, f } = meet("dokkaebi", { jump });
    run(a, f, 0.2, () => at(a, f, 70));
    f.hp = f.keepAt = Math.round(f.max * 0.4); f.adv.hatAt = -99;
    assert.ok(until(a, f, () => f.adv.mode === "hat", 6, () => at(a, f, 90)));
    assert.ok(f.hidden);
    assert.ok(Math.hypot(f.x - me(a).x, f.y - me(a).y) > 80, "it starts far enough off to be watched coming");
    const spot = { x: me(a).x, y: me(a).y }, stay = () => Object.assign(me(a), spot);
    assert.ok(until(a, f, () => f.adv.mode === "grab", DOKKAEBI.hatS + 1, stay), "it came and grabbed");
    assert.ok(f.show.prints.length >= 4 && f.show.prints.some((p) => p.limp) && f.show.prints.some((p) => !p.limp));
    const z = a.zones.find((q) => q.move === "dokkaebi_grab");
    assert.ok(z && z.warn >= 0.5);
    let hopped = false;
    if (jump) assert.ok(until(a, f, () => f.adv.mode === "down", 2, () => { stay(); if (!hopped && z.warn - z.t < 0.18) { AB.input(a, { jump: true }); hopped = true; } }), "over its arms");
    else { // walking away at its own pace is enough
      AB.input(a, { goTo: { x: spot.x + (spot.x - f.x) * 6, y: spot.y + (spot.y - f.y) * 6 } });
      assert.ok(until(a, f, () => f.adv.mode === "down", 2), "out of the ring on foot");
    }
    assert.ok(!f.hidden && f.show.pose === "down");
    assert.ok(Math.abs(blow(a, f, 30) - blow(a, f, -30)) < 3, "down, it gives from every side");
    assert.ok(until(a, f, () => f.adv.mode === "match", DOKKAEBI.downS + 1, () => at(a, f, 90)));
  }
});

test("the Dokkaebi: stand and be caught, and it does not fall", () => {
  const { a, f } = meet("dokkaebi");
  run(a, f, 0.2, () => at(a, f, 70));
  f.hp = f.keepAt = Math.round(f.max * 0.4); f.adv.hatAt = -99;
  assert.ok(until(a, f, () => f.adv.mode === "hat", 6, () => at(a, f, 90)));
  const spot = { x: me(a).x, y: me(a).y }, stay = () => Object.assign(me(a), spot);
  assert.ok(until(a, f, () => f.adv.mode === "grab", 6, stay)); assert.ok(until(a, f, () => f.adv.mode !== "grab", 2, stay));
  assert.equal(f.adv.mode, "match"); assert.ok(!f.hidden);
});

test("the Kui: three leaps to a bar, a ring from each landing, then it wobbles, wide open", () => {
  const { a, f } = meet("kui", { jump: true });
  run(a, f, 0.2, () => at(a, f, 80));
  const closed = blow(a, f, 40), ev = [];
  for (let i = 0; i < 14 / DT && f.adv.mode !== "wobble"; i++) ev.push(...run(a, f, DT, () => at(a, f, 70)));
  const count = (id) => ev.filter((e) => e.kind === "foe-move" && e.move === id).length;
  assert.deepEqual([count("kui_hop"), count("kui_ring")], [KUI.beats, KUI.beats]);
  assert.ok(blow(a, f, 40) > closed * 3, "off balance it gives");
  assert.equal(f.show.pose, "wobble");
});

test("the Kui: every beat kept makes the wobble longer; jumped, the ring is whole; without a jump it has a gap within reach", () => {
  const wobble = (jump, keep) => {
    const { a, f } = meet("kui", { jump }), rings = new Set();
    run(a, f, 0.2, () => at(a, f, 80));
    let hopped = null;
    until(a, f, () => f.adv.mode === "wobble", 16, () => {
      const z = a.zones.find((q) => q.move === "kui_ring"); let ang = 0;
      if (z) { rings.add(z); if (jump) assert.equal(z.gap, 0); else { const off = Math.abs(Math.atan2(Math.sin(z.gapAt - (z.was ??= Math.atan2(me(a).y - f.y, me(a).x - f.x))), Math.cos(z.gapAt - z.was))); assert.ok(off * 60 < 60, "a few steps"); if (keep) ang = z.gapAt; } }
      if (!f.adv.up) at(a, f, Math.cos(ang) * 60, Math.sin(ang) * 60);
      if (jump && keep && z && hopped !== z && z.t > z.warn + 0.8 * (60 - z.r0) / (z.r1 - z.r0) - 0.2) { hopped = z; AB.input(a, { jump: true }); }
    });
    assert.equal(rings.size, KUI.beats);
    return { kept: f.adv.kept, secs: f.adv.until - a.inst.time };
  };
  for (const jump of [true, false]) {
    const good = wobble(jump, true), bad = wobble(jump, false);
    assert.equal(good.kept, KUI.beats, `jump ${jump}: ${JSON.stringify(good)}`); assert.equal(bad.kept, 0, `jump ${jump}`);
    assert.ok(good.secs > bad.secs + KUI.keptS * 2);
  }
});

test("each gives its key, once", () => {
  for (const [kind, key] of [["dokkaebi", "odd_hat"], ["kui", "hide_drum"]]) {
    const { a, f } = meet(kind);
    f.adv = null; AB.hurtFoe(a, f, 99999, []);
    const ev = []; for (let i = 0; i < 90; i++) { answerCard(AB, a, { rand: () => 0.5 }); if (a.inst.aiming) AB.fire(a); if (!f.leave) AB.hurtFoe(a, f, 99999, ev); ev.push(...AB.step(a, DT)); }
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
