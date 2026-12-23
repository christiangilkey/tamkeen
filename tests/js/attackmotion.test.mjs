// Run with: node --test tests/js/
// Creatures move as they attack (prototype "battle_motion", game/attackmotion.js; the owner, 2026-12-23: "many of the
// moves in the battle mode are just like too static and boring. Like the player just stays still and shoots a thing at
// somebody, or maybe lunges for them directly"): a back flip with a bolt, a jump and a stamp with a strike from above,
// a spin with a ring wave, a roll through a body slam. Only the drawing moves: the battle itself is untouched.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { LIVE_V2, MOVES, liveMove, moveById } from "../../web/js/game/data.js";
import { rng } from "../../web/js/game/genome.js";
import { TILE, newLiveBattle, step, useNow } from "../../web/js/game/livebattle.js";
import {
  FLIP_S, MAX_LIFT, MAX_SHIFT, MOTIONS, ROLL_END_S, ROLL_MAX_S, ROLL_TURN_S, SETTLE_S, STILL, motionFor, motionLength, motionPose, startMotion,
} from "../../web/js/game/attackmotion.js";
import { PROTOTYPES, feature } from "../../web/js/prototype.js";

const src = (file) => readFileSync(new URL(`../../web/js/game/${file}`, import.meta.url), "utf8");
const TAU = Math.PI * 2;
const DT = 1 / 60;
const at = (c, r) => ({ x: c * TILE + 8, y: r * TILE + 8 });
const mk = (type, moves) => ({ name: "", look: { species: "biped", beast: "test", type }, type, max: 400, hp: 400, atk: 20, def: 20, spd: 20, moves, heals: 2 });
function field(cols = 30, rows = 11) {
  const tiles = Array.from({ length: cols * rows }, () => "grass");
  return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles, props: [], propTiles: tiles.map(() => null), starts: { me: at(4, 5), foe: at(8, 5) } };
}
/** The battle's own events when `move` is used (the rebalanced moves, as everyone plays them), for `secs` seconds. */
function eventsOf(move, secs = 0.1) {
  const b = newLiveBattle({ mine: [mk("ember", [move])], theirs: [mk("grove", ["tackle"])], map: field(), rand: rng(3), v2: true });
  b.ai.foe = null; // the rival stands still
  const out = [...useNow(b, "me", move)]; // (what goes off at once comes back from the press itself)
  for (let t = 0; t < secs; t += DT) out.push(...step(b, DT));
  return out.filter((e) => e.side === "me");
}
/** The motion a move starts, from the events the battle really sends. */
function motionOf(move, secs) {
  for (const ev of eventsOf(move, secs)) { const m = startMotion(ev, 10); if (m) return { m, ev }; }
  return null;
}
/** A motion's poses, a sixtieth of a second apart, until it is over (a rush lasting `rush` seconds for a roll). */
function poses(m, { rush = 0.28, winged = false } = {}) {
  const out = [];
  for (let u = 0; u < 3; u += DT) {
    const p = motionPose(m, m.t0 + u, { dashing: u < rush, winged });
    if (!p) break;
    out.push({ u, ...p });
  }
  return out;
}
const atRest = (p) => Math.abs(p.dx) < 0.01 && Math.abs(p.lift) < 0.01 && Math.abs(Math.sin(p.turn)) < 0.01 && Math.cos(p.turn) > 0.99 && Math.abs(p.flip - 1) < 0.01;

test("the switch: one hidden row that quotes the owner, on only in prototype mode", () => {
  const row = PROTOTYPES.battle_motion;
  assert.ok(row, "the row is there");
  assert.equal(row.released, false, "hidden until the owner says so");
  assert.equal(row.since, "2026-12-23");
  assert.match(row.name, /the owner, 2026-12-23: "many of the moves in the battle mode are just like too static and boring/);
  assert.equal(feature("battle_motion"), false, "off for everyone");
});

test("each static kind of attack gets its motion from the battle's own events, and the others are left alone", () => {
  const want = { flip_shot: ["tackle", "cinder", "vine", "pebble", "zap", "splash", "shade", "quick_jab", "trip"],
                 stomp_call: ["rockslide", "thunderclap", "nightfall", "night_strike", "call_down"],
                 whirl: ["riptide", "resonance", "shockwave"], cannon_roll: ["body_slam"] };
  for (const [id, moves] of Object.entries(want)) for (const move of moves) assert.equal(motionOf(move)?.m.id, id, move);
  // the two that wind up first move when they go off, not when they start winding up
  assert.equal(motionOf("charge", 0.2), null, "Charge: still winding up");
  assert.equal(motionOf("charge", 0.6)?.m.id, "cannon_roll", "Charge: its rush is the roll");
  assert.equal(motionOf("meteor", 1.4)?.m.id, "stomp_call", "Meteor: the jump as it falls");
  // every attack whose form has a motion is covered, and no other form is touched
  const forms = new Set(Object.values(MOTIONS).flatMap((m) => m.forms));
  for (const [id, t] of Object.entries(LIVE_V2)) assert.equal(!!motionFor({ kind: MOTIONS[Object.keys(MOTIONS).find((k) => MOTIONS[k].forms.includes(t.form))]?.on, form: t.form }), forms.has(t.form), id);
  for (const move of ["seeker", "focus_beam", "wildfire", "energy_orb", "slash_through", "grapple_toss", "sky_dive", "burrow", "leap", "sky_orb"]) assert.equal(motionOf(move, 0.6), null, `${move} moves as before`);
  for (const ev of [null, {}, { kind: "attack", form: "shot" }, { kind: "area", form: "burst" }, { kind: "projectile", form: "homing" }, { kind: "hit", form: "drop" }]) assert.equal(motionFor(ev), null);
  assert.equal(startMotion({ kind: "projectile", form: "shot" }, undefined), null, "no clock, no motion");
});

test("every motion starts at rest, ends at rest on a whole turn, and stays close to its spot", () => {
  for (const [move, opts] of [["cinder", {}], ["cinder", { winged: true }], ["rockslide", {}], ["riptide", {}], ["body_slam", {}], ["body_slam", { rush: 0 }], ["body_slam", { rush: 0.39 }]]) {
    const { m } = motionOf(move);
    const ps = poses(m, opts);
    assert.ok(ps.length > 10, `${move}: it moves`);
    assert.ok(atRest(ps[0]) && ps[0].sx === (m.id === "cannon_roll" ? 0.9 : 1), `${move}: from rest`);
    const last = ps[ps.length - 1];
    assert.ok(atRest(last) && Math.abs(last.sx - 1) < 0.03 && Math.abs(last.sy - 1) < 0.03, `${move}: back at rest, its own shape`);
    assert.equal(last.landed, true, `${move}: feet on the ground at the end`);
    for (const p of ps) {
      assert.ok(Math.abs(p.dx) <= MAX_SHIFT && p.lift >= 0 && p.lift <= MAX_LIFT, `${move}: within reach of its spot (${p.dx}, ${p.lift})`);
      assert.ok(Math.abs(p.flip) >= 0.15 && p.sx > 0.6 && p.sy > 0.6 && p.sx < 1.3 && p.sy < 1.3, `${move}: never thinner than a sliver`);
    }
    assert.equal(motionPose(m, m.t0 + 3, { dashing: false }), null, `${move}: over`);
  }
  assert.deepEqual({ ...STILL }, { dx: 0, lift: 0, turn: 0, flip: 1, sx: 1, sy: 1, fly: false, landed: false });
});

test("a turn takes no longer: each motion is over with its own attack, well before the move is ready again", () => {
  for (const move of ["cinder", "quick_jab", "rockslide", "riptide", "body_slam"]) {
    const { m, ev } = motionOf(move);
    const lm = liveMove(moveById(move), { v2: true });
    const secs = poses(m).length * DT;
    assert.ok(secs <= 0.7, `${move}: ${secs.toFixed(2)} s`);
    assert.ok(secs < lm.cooldown / 2, `${move}: over long before it can be used again (${lm.cooldown} s)`);
    if (m.id === "stomp_call" || m.id === "whirl") {
      assert.ok(ev.warn > 0.3 && Math.abs(m.warn - ev.warn) < 1e-9, "timed to the battle's own warning");
      assert.ok(Math.abs(motionLength(m) - (ev.warn + SETTLE_S)) < 1e-9, "it lands as the strike does, then settles");
    }
  }
  assert.ok(Math.abs(motionLength(startMotion({ kind: "projectile", form: "shot" }, 0)) - (FLIP_S + SETTLE_S)) < 1e-9);
  // a roll ends a moment after its rush does, however long the rush was, and never goes on for ever
  for (const rush of [0, 0.1, 0.28, 0.39]) {
    const m = startMotion({ kind: "dash", form: "slam" }, 0);
    const secs = poses(m, { rush }).length * DT;
    assert.ok(secs <= rush + ROLL_END_S + SETTLE_S + 2 * DT, `a ${rush} s rush: ${secs.toFixed(2)} s`);
  }
  const stuck = startMotion({ kind: "dash", form: "slam" }, 0);
  assert.ok(poses(stuck, { rush: 99 }).length * DT <= ROLL_MAX_S + ROLL_END_S + SETTLE_S + 2 * DT, "a rush that never ended");
});

test("the flip shot: up and back in an arc with one whole back flip; a winged creature leans on its wings instead", () => {
  const ps = poses(motionOf("cinder").m).filter((p) => !p.landed);
  const mid = ps[Math.floor(ps.length / 2)];
  assert.ok(mid.lift > 14 && mid.dx < -7, "highest and furthest back half way");
  assert.ok(ps.every((p, i) => i === 0 || p.turn <= ps[i - 1].turn), "it only ever turns backward");
  assert.ok(Math.abs(mid.turn + Math.PI) < 0.2, "upside down half way");
  assert.ok(ps[ps.length - 1].turn < -TAU * 0.97, "a whole turn by the time it lands");
  assert.ok(ps.every((p) => p.fly), "in the air");
  const wing = poses(motionOf("cinder").m, { winged: true }).filter((p) => !p.landed);
  assert.ok(wing.every((p) => Math.abs(p.turn) <= 0.3 + 1e-9), "no flip: a lean back");
  assert.ok(wing[Math.floor(wing.length / 2)].lift > 16, "a little higher on its wings");
});

test("the stomp call: up fast, a moment at the top, down on the ground as the strike lands", () => {
  const { m } = motionOf("rockslide");
  const ps = poses(m).filter((p) => !p.landed);
  const top = Math.max(...ps.map((p) => p.lift));
  assert.ok(top > 20 && top <= 24, `it jumps (${top})`);
  const peak = ps.find((p) => p.lift === top);
  assert.ok(Math.abs(peak.u / m.warn - 0.5) < 0.1, "the top is in the middle");
  assert.ok(ps[Math.floor(ps.length * 0.25)].lift > top * 0.7, "up fast");
  assert.ok(ps[Math.floor(ps.length * 0.75)].lift > top * 0.8, "it hangs before it drops");
  const landing = motionPose(m, m.t0 + m.warn + 0.001);
  assert.ok(landing.landed && landing.lift === 0 && landing.sy < 0.8 && landing.sx > 1.1, "squashed flat as it stamps down");
  // a strike that lands almost at once (a wound-up Meteor) gets a small hop, not a big jump
  const quick = startMotion({ kind: "area", form: "drop", warn: 0.15 }, 0);
  assert.ok(Math.max(...poses(quick).map((p) => p.lift)) <= 9.01);
});

test("the whirl: two whole spins like a top, faster and faster, facing as it began when the ring goes out", () => {
  const { m } = motionOf("riptide");
  const ps = poses(m).filter((p) => !p.landed);
  let crossings = 0;
  for (let i = 1; i < ps.length; i++) if (Math.sign(ps[i].flip) !== Math.sign(ps[i - 1].flip)) crossings++;
  assert.equal(crossings, 4, "front, back, front, back, front");
  const firstTurn = ps.findIndex((p, i) => i > 0 && p.flip > 0 && ps[i - 1].flip < 0);
  assert.ok(firstTurn > ps.length * 0.55, "the second spin is quicker than the first");
  assert.ok(ps.every((p) => p.turn === 0 && p.dx === 0 && !p.fly), "on its feet, on its spot");
  assert.equal(motionPose(m, m.t0 + m.warn + 0.001).flip, 1);
});

test("the cannonball: it rolls forward for as long as it rushes, then finishes the turn on its feet", () => {
  const m = startMotion({ kind: "dash", form: "slam" }, 5);
  const a = motionPose(m, 5.1, { dashing: true }), b2 = motionPose(m, 5.2, { dashing: true });
  assert.ok(a.turn > 0 && b2.turn > a.turn, "forward (clockwise when it faces right)");
  assert.ok(Math.abs(b2.turn - a.turn - TAU * (0.1 / ROLL_TURN_S)) < 1e-9, "one turn every 0.3 s");
  assert.ok(a.sx === 0.9 && a.sy === 0.9 && a.lift === 4, "tucked in, just off the ground");
  assert.equal(m.end, null);
  motionPose(m, 5.25, { dashing: false });
  assert.equal(m.end, 5.25, "the rush is over");
  const done = motionPose(m, 5.25 + ROLL_END_S + 0.001, { dashing: false });
  assert.ok(done.landed && done.turn === 0, "on its feet");
  // whatever the rush's length, it ends on a whole number of turns (never left tilted)
  for (const rush of [0, 0.05, 0.2, 0.31, 0.39, 0.6]) {
    const r = startMotion({ kind: "dash", form: "slam" }, 0);
    const last = poses(r, { rush }).filter((p) => !p.landed).pop();
    assert.ok(Math.abs(last.turn / TAU - Math.round(last.turn / TAU)) < 0.02 && last.turn > TAU * 0.98, `a ${rush} s rush ends upright (${(last.turn / TAU).toFixed(2)} turns)`);
  }
});

test("a held (heavy) move jumps a little higher, never past the limit", () => {
  const ev = eventsOf("rockslide").find((e) => e.kind === "area");
  const top = (m) => Math.max(...poses(m).map((p) => p.lift));
  assert.ok(top(startMotion(ev, 0, { heavy: true })) > top(startMotion(ev, 0)));
  assert.ok(top(startMotion(ev, 0, { heavy: true })) <= MAX_LIFT);
  assert.ok(top(startMotion({ kind: "projectile", form: "shot" }, 0, { heavy: true })) <= MAX_LIFT);
});

test("only the drawing moves: the battle's rules and numbers never see it, and the screen asks the switch first", () => {
  const dir = new URL("../../web/js/game/", import.meta.url);
  const users = readdirSync(dir).filter((f) => f.endsWith(".js") && /attackmotion|battle_motion/.test(readFileSync(new URL(f, dir), "utf8")));
  assert.deepEqual(users.sort(), ["attackmotion.js", "livebattle-ui.js", "motiondraw.js"], "the battle screen and its drawing helper alone use it");
  for (const file of ["livebattle.js", "data.js", "advbattle.js", "crowdbattle.js", "rankedlive.js", "partylive.js", "pathmoves.js"]) assert.ok(!/attackmotion|battle_motion/.test(src(file)), file);
  assert.ok(!/^import /m.test(src("attackmotion.js")), "it needs nothing: no rules, no screen");
  const ui = src("livebattle-ui.js"), md = src("motiondraw.js");
  assert.match(ui, /const MOTION = feature\("battle_motion"\);/);
  assert.match(ui, /const MD = MOTION \|\| NEWMOVES \? motionDrawer\(\{ looks: MOTION, /, "the helper exists only with a switch on, and is told which");
  assert.match(ui, /if \(MD\) MD\.on\(ev\);/, "nothing starts with the switches off");
  assert.match(ui, /const body = MD \? MD\.pose\(side, c, \{[^}]*\}\) : null;/, "nothing is drawn differently with the switches off");
  assert.match(ui, /const winged = !!MD && /);
  // every other use of the pose is behind `body`, which is null with the switches off
  const uses = ui.split("\n").filter((l) => /\bbody\.(wx|wy|dx|lift|turn|flip|sx|sy|fly|alpha|sink|shade|face|own|hide|ghosts)\b/.test(l));
  assert.ok(uses.length >= 6 && uses.every((l) => /if \(body\b|body && |body \? body\.|^\s+(ctx\.translate\(Math\.round\(body\.dx\)|if \(body\.)/.test(l)), uses.join("\n"));
  // today's attacks move only with "battle_motion" on (`looks`), and never with "reduce motion"
  assert.match(md, /if \(!looks\) return;\n    const m = calm\(\) \? null : startMotion\(/);
  assert.match(md, /c\.fainted \|\| calm\(\) \? null : motionPose\(/);
  assert.match(md, /\|\| \(looks \? lookPose\(side, c, winged\) : null\)/);
  // the moves themselves are as they were: none added, none taken away, none re-tuned for it
  assert.ok(!MOVES.some((mv) => mv.proto === "battle_motion"));
});
