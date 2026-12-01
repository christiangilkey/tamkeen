// Run with: node --test tests/js/
// The rebalanced battle moves (prototype "battle_moves_v2", livebattle.js `v2`): every attack has only its own cooldown,
// a heavy version of each attack (hold the button), at most three attacks and one other move, a full beam, quicker drops,
// a cone that pushes back, jumps that aim until the top, Leap and Sky Orb. Switched off, battles work exactly as before
// (the other battle tests).
import { test } from "node:test";
import assert from "node:assert/strict";
import { LIVE_V2, MAX_HIT_POWER, MOVES, VERSIONS, liveMove, moveById } from "../../web/js/game/data.js";
import { newGenome, rng } from "../../web/js/game/genome.js";
import { knownMoves, loadout } from "../../web/js/game/battle.js";
import { useMove, whyNot as slotWhy } from "../../web/js/game/movepick.js";
import { HOLD_S, RECOVER_S, TILE, V2_RECOVER, current, fitMoves, input, newLiveBattle, step, useNow, view, whyNot } from "../../web/js/game/livebattle.js";

const DT = 1 / 60;
const at = (c, r) => ({ x: c * TILE + 8, y: r * TILE + 8 });
const mk = (type, moves) => ({ name: "", look: { species: "biped", beast: "test", type }, type, max: 400, hp: 400, atk: 20, def: 20, spd: 20, moves, heals: 2 });
function field(cols = 34, rows = 13, me = at(4, 6), foe = at(12, 6)) {
  const tiles = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) tiles.push("grass");
  return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles, props: [], propTiles: tiles.map(() => null), starts: { me, foe } };
}
function duel(moves, { foeAt = at(12, 6), foeMoves = ["tackle"], v2 = true } = {}) {
  const b = newLiveBattle({ mine: [mk("ember", moves)], theirs: [mk("grove", foeMoves)], map: field(34, 13, at(4, 6), foeAt), rand: rng(5), v2 });
  b.ai.foe = null; // the rival stands still unless a test moves it
  return b;
}
function run(b, secs) {
  const out = [];
  for (let t = 0; t < secs; t += DT) out.push(...step(b, DT));
  return out;
}
const kinds = (events, kind) => events.filter((e) => e.kind === kind);

test("every attack has a rebalanced shape, power and cooldown; the two jumps are new moves", () => {
  for (const m of MOVES.filter((x) => x.kind === "attack")) {
    const t = LIVE_V2[m.id];
    assert.ok(t && t.form && t.power > 0 && t.cooldown > 0, m.id);
    const l = liveMove(m, { v2: true });
    assert.equal(l.power, t.power, m.id);
    assert.ok(l.power <= MAX_HIT_POWER, `${m.id}: no hit stronger than the cap`);
  }
  for (const id of ["leap", "sky_orb"]) {
    const m = moveById(id);
    assert.equal(m.id, id);
    assert.ok(m.price > 0 && m.own && m.proto === "battle_moves_v2", id);
  }
  assert.equal(liveMove(moveById("leap"), { v2: true }).form, "leap");
  assert.equal(liveMove(moveById("sky_orb"), { v2: true }).form, "skyorb");
});

test("two versions: the heavy one hits about twice as hard and waits about twice as long; none hits past the cap", () => {
  const m = moveById("cinder");
  const [n, h] = ["normal", "heavy"].map((version) => liveMove(m, { v2: true, version }));
  assert.ok(n.power < h.power && n.cooldown < h.cooldown);
  assert.equal(h.power, Math.round(n.power * VERSIONS.heavy.power));
  // about the same damage a second, a long way off
  assert.ok(Math.abs(h.power / h.cooldown - n.power / n.cooldown) / (n.power / n.cooldown) < 0.1);
  for (const x of MOVES.filter((mm) => mm.kind === "attack")) assert.ok(liveMove(x, { v2: true, version: "heavy" }).power <= MAX_HIT_POWER, x.id);
  // any other version is the normal one
  for (const other of ["light", "huge", null]) assert.equal(liveMove(m, { v2: true, version: other }).power, n.power);
});

test("each attack has only its own cooldown: another ready attack can go almost at once", () => {
  const b = duel(["cinder", "wildfire"]);
  assert.equal(useNow(b, "me", "cinder")[0].kind, "attack");
  const f = current(b, "me");
  assert.equal(f.recover, V2_RECOVER);
  assert.equal(whyNot(b, "me", "cinder"), "busy");
  run(b, V2_RECOVER + 0.05);
  assert.equal(whyNot(b, "me", "wildfire"), null, "the other move is ready");
  assert.equal(whyNot(b, "me", "cinder"), "cooldown", "the one used is cooling down");
  // without the rebalanced moves, every move still waits RECOVER_S after any move
  const old = duel(["cinder", "wildfire"], { v2: false });
  useNow(old, "me", "cinder");
  assert.equal(current(old, "me").recover, RECOVER_S);
});

test("holding a move's button makes it heavy: it shows on the creature, and the move waits its heavy cooldown", () => {
  const b = duel(["cinder", "guard"]);
  const f = current(b, "me");
  input(b, { hold: "cinder" });
  assert.equal(view(b).me.hold.move, "cinder");
  run(b, HOLD_S);
  assert.equal(view(b).me.hold.t, 1, "held long enough");
  input(b, { attack: "cinder", heavy: true });
  const ev = run(b, DT);
  assert.equal(kinds(ev, "attack")[0].heavy, true);
  assert.equal(f.hold, null, "let go");
  const heavyCd = liveMove(moveById("cinder"), { v2: true, version: "heavy" }).cooldown;
  assert.ok(Math.abs(f.cd.cinder - heavyCd) < 0.05, "it waits the heavy cooldown");
  assert.equal(view(b).moves.find((m) => m.id === "cinder").total, heavyCd, "the button's clock runs from the heavy cooldown");
  const hit = kinds(run(b, 1.5), "hit")[0];
  // a tap: the normal version
  const n = duel(["cinder", "guard"]);
  input(n, { attack: "cinder" });
  assert.equal(kinds(run(n, DT), "attack")[0].heavy, undefined);
  assert.ok(Math.abs(current(n, "me").cd.cinder - liveMove(moveById("cinder"), { v2: true }).cooldown) < 0.05);
  const nHit = kinds(run(n, 1.5), "hit")[0];
  assert.ok(hit.dmg > nHit.dmg * 1.6, `heavy ${hit.dmg} against ${nHit.dmg}`);
  // only attacks have a heavy version, and only with the rebalanced moves
  input(b, { hold: "guard" });
  assert.equal(f.hold, null);
  const old = duel(["cinder"], { v2: false });
  input(old, { hold: "cinder" });
  assert.equal(current(old, "me").hold, null);
  input(old, { attack: "cinder", heavy: true });
  run(old, DT);
  assert.ok(Math.abs(current(old, "me").cd.cinder - liveMove(moveById("cinder")).cooldown) < 0.05);
});

test("the computer holds now and then for a heavy hit, and waits the hold out first", () => {
  const b = newLiveBattle({ mine: [mk("ember", ["tackle"])], theirs: [mk("grove", ["cinder"])], map: field(34, 13, at(4, 6), at(12, 6)), rand: rng(9), v2: true,
    brain: { heavy: 1, eager: 1, dodge: 0 } });
  b.ai.me = null;
  let held = 0, heavy = 0, normal = 0;
  for (let t = 0; t < 8; t += DT) {
    if (current(b, "foe").hold) held += DT;
    for (const e of step(b, DT)) if (e.kind === "attack" && e.side === "foe") { if (e.heavy) heavy++; else normal++; }
  }
  assert.ok(heavy >= 1, "it went heavy");
  assert.equal(normal, 0, "every time, with heavy always chosen");
  assert.ok(held >= heavy * HOLD_S - 0.05, `held ${held.toFixed(2)} s for ${heavy}`);
});

test("a creature brings at most three attacks and one other move", () => {
  assert.deepEqual(fitMoves(["guard", "cinder", "wildfire", "zap", "tackle"]), ["guard", "cinder", "wildfire", "zap"]);
  assert.deepEqual(fitMoves(["cinder", "guard", "mend", "zap"]), ["cinder", "guard", "zap"]);
  assert.deepEqual(fitMoves(["cinder", "zap", "tackle", "wildfire"]), ["cinder", "zap", "tackle"]);
  const b = duel(["cinder", "zap", "tackle", "wildfire"]);
  assert.deepEqual(current(b, "me").moves, ["cinder", "zap", "tackle"]);
  assert.deepEqual(view(b).moves.map((m) => m.id), ["cinder", "zap", "tackle"]);
  // switched off: four attacks, as before
  assert.deepEqual(current(duel(["cinder", "zap", "tackle", "wildfire"], { v2: false }), "me").moves, ["cinder", "zap", "tackle", "wildfire"]);
});

test("a beam is a full beam held for a moment: stepping into it while it lasts still gets hit", () => {
  const b = duel(["dawn_ray"], { foeAt: at(12, 9) }); // off the line at first
  const foe = current(b, "foe");
  useNow(b, "me", "dawn_ray");
  const beam = b.fx.find((p) => p.kind === "beam");
  assert.ok(beam && beam.last > 0, "held");
  beam.dx = 1; beam.dy = 0; // aimed straight across, along row 6
  run(b, beam.warn + 0.05);
  assert.equal(foe.hp, foe.max, "not in the line yet");
  Object.assign(foe, { x: at(12, 6).x, y: at(12, 6).y });
  const ev = run(b, 0.2);
  assert.equal(kinds(ev, "hit").length, 1, "walked into it while it was held");
  run(b, 1);
  assert.equal(b.fx.filter((p) => p.kind === "beam").length, 0, "then it is gone");
});

test("a drop lands 1.5 times quicker than before", () => {
  const m = moveById("rockslide");
  assert.ok(Math.abs(liveMove(m).warn / liveMove(m, { v2: true }).warn - 1.5) < 0.05);
});

test("a cone pushes the other creature back and dazes it", () => {
  const b = duel(["wildfire"], { foeAt: at(8, 6) });
  const foe = current(b, "foe");
  const x0 = foe.x;
  useNow(b, "me", "wildfire");
  const ev = run(b, 0.8);
  assert.equal(kinds(ev, "hit").length, 1);
  assert.equal(kinds(ev, "push").length, 1);
  assert.ok(foe.x - x0 > 12, `pushed away (${(foe.x - x0).toFixed(1)} px)`);
});

test("a leap goes up out of reach of a shot and comes down on the rival", () => {
  const b = duel(["leap"], { foeAt: at(11, 6), foeMoves: ["cinder"] });
  const me = current(b, "me"), foe = current(b, "foe");
  useNow(b, "foe", "cinder"); // a shot on its way
  useNow(b, "me", "leap");
  assert.ok(me.air, "up in the air");
  const ev = run(b, 1.2);
  assert.equal(kinds(ev, "hit").filter((e) => e.target === "me").length, 0, "the shot passed under it");
  assert.equal(kinds(ev, "hit").filter((e) => e.target === "foe").length, 1, "it landed on the rival");
  assert.equal(me.air, null);
  assert.ok(foe.hp < foe.max);
});

test("a jump aims at the rival while it rises, then the spot is set", () => {
  const b = duel(["sky_dive"], { foeAt: at(12, 6) });
  const me = current(b, "me"), foe = current(b, "foe");
  useNow(b, "me", "sky_dive");
  Object.assign(foe, { y: at(12, 4).y }); // the rival steps aside while it rises
  run(b, me.air.rise / 2);
  assert.ok(Math.abs(me.air.to.y - foe.y) < 4, "the landing spot followed it");
  run(b, me.air.rise / 2 + 0.05);
  const set = { ...me.air.to };
  Object.assign(foe, { y: at(12, 9).y }); // once it falls, moving away gets out of it
  const ev = run(b, 1);
  assert.ok(Math.abs(me.y - set.y) < 2, "came down where it was set");
  assert.equal(kinds(ev, "hit").length, 0, "the rival got out from under it");
});

test("a sky orb hops straight up, throws an orb at the top and lands where it was", () => {
  const b = duel(["sky_orb"], { foeAt: at(11, 6) });
  const me = current(b, "me"), foe = current(b, "foe");
  const x0 = me.x, y0 = me.y;
  useNow(b, "me", "sky_orb");
  assert.ok(me.air && me.air.hop, "a hop");
  const ev = run(b, 2.2);
  assert.equal(me.air, null);
  assert.ok(Math.abs(me.x - x0) < 1 && Math.abs(me.y - y0) < 1, "landed where it was");
  assert.equal(kinds(ev, "projectile").length, 1, "one orb");
  assert.equal(kinds(ev, "projectile")[0].form, "orb");
  assert.equal(kinds(ev, "hit").length, 1, "the orb hit the rival standing still");
  assert.ok(foe.hp < foe.max);
});

test("without the switch, the new moves and versions change nothing", () => {
  const b = duel(["cinder"], { v2: false });
  useNow(b, "me", "cinder", 1, "heavy");
  assert.equal(current(b, "me").cd.cinder, liveMove(moveById("cinder")).cooldown);
  assert.equal(b.v2, false);
});

test("the move list keeps three attacks and one other move", () => {
  const slots = ["cinder", "zap", "tackle", "guard"];
  const v2 = { v2: true };
  assert.equal(slotWhy(slots, "wildfire", null, v2), "full", "no free place: ask which to replace");
  assert.equal(slotWhy(slots, "wildfire", 3, v2), "attacks", "in the guard's place it would make four attacks");
  assert.equal(slotWhy(slots, "wildfire", 0, v2), "", "an attack for an attack");
  assert.equal(slotWhy(slots, "mend", 0, v2), "other", "two moves that aren't attacks");
  assert.equal(slotWhy(slots, "mend", 3, v2), "", "one other for another");
  assert.equal(slotWhy(["cinder", "zap", "guard"], "tackle", null, v2), "", "room for a third attack");
  assert.equal(slotWhy(["cinder", "zap", "guard"], "mend", null, v2), "full", "but not a second other move");
  assert.deepEqual(useMove(slots, "wildfire", 3, v2).slots, slots, "refused: nothing changes");
  assert.equal(slotWhy(slots, "wildfire", 3), "", "without the rebalanced moves, any mix");
});

test("a creature's set is filled in the new shape: its picks that fit, its strongest attacks, then a guard or heal", () => {
  const v2 = { v2: true };
  const state = { tags: [], attacks: ["quick_jab", "seeker", "mend", "leap"] };
  const g = { ...newGenome(5, "ember"), growth: 1 };
  const known = knownMoves(state, g).map((m) => m.id);
  g.moves = ["cinder", "wildfire", "leap", "seeker"]; // four attacks: the fourth stays behind, and a guard or heal takes its place
  const set = loadout(state, g, null, v2);
  assert.deepEqual(set.slice(0, 3), ["cinder", "wildfire", "leap"]);
  assert.equal(set.length, 4);
  assert.ok(["guard", "mend"].includes(set[3]), set[3]);
  g.moves = ["guard", "mend"]; // two others: one stays, and three attacks come in (the first into Mend's place)
  const set2 = loadout(state, g, null, v2);
  assert.equal(set2[0], "guard");
  assert.equal(moveById(set2[1]).kind, "attack");
  assert.equal(set2.filter((id) => moveById(id).kind === "attack").length, 3);
  assert.ok(!set2.includes("mend"));
  g.moves = ["cinder", "mend", "guard", "wildfire"]; // a second other move: its place goes to an attack, the rest keep theirs
  const set3 = loadout(state, g, null, v2);
  assert.deepEqual([set3[0], set3[1], set3[3]], ["cinder", "mend", "wildfire"]);
  assert.equal(moveById(set3[2]).kind, "attack");
  for (const id of [...set, ...set2, ...set3]) assert.ok(known.includes(id), `${id} is one it knows`);
  // the old rule: four moves, any mix
  g.moves = ["cinder", "wildfire", "leap", "seeker"];
  assert.deepEqual(loadout(state, g, null, { v2: false }), ["cinder", "wildfire", "leap", "seeker"]);
});
