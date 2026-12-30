// Run with: node --test tests/js/
// Creatures move as they attack (prototype "battle_motion", game/attackmotion.js; the owner, 2026-12-23: "many of the
// moves in the battle mode are just like too static and boring. Like the player just stays still and shoots a thing at
// somebody, or maybe lunges for them directly"): a back flip with a bolt, a jump and a stamp with a strike from above,
// a spin with a ring wave, a roll through a body slam; then every other kind of attack (a beam's recoil, a cone's
// sweep, a slash's streak, an orb's heave), differing by body plan and element, and a sky dive and a burrow that look
// like what they are ("one where they burrow in the ground then shoot through the ground to attack the enemy, one
// where they launch into the sky then dive into the enemy"). Only the drawing moves: the battle itself is untouched.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { LIVE_V2, MOVES, liveMove, moveById } from "../../web/js/game/data.js";
import { rng } from "../../web/js/game/genome.js";
import { TILE, newLiveBattle, step, useNow } from "../../web/js/game/livebattle.js";
import {
  BEAM_HOLD_S, BOLT_S, BURST_S, DIG_DEEP, DIG_S, DIVE_DOWN, DIVE_UP, FAR, FLIP_S, LUNGE_BACK_S, LUNGE_OUT_S, LUNGE_REACH, MAX_LIFT, MAX_SHIFT, MOTIONS, ROLL_END_S, ROLL_MAX_S,
  ROLL_TURN_S, SETTLE_S, SKID_S, STILL, SWING_S,
  crackLine, digPose, divePose, leapPose, motionFor, motionLength, motionPose, startMotion, HEAVE_S,
} from "../../web/js/game/attackmotion.js";
import { AWAY, CRACK_FADE_S, HOME_ALPHA, motionDrawer } from "../../web/js/game/motiondraw.js";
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
/** The motion a move starts, from the events the battle really sends (`bare`: without its element's accent). */
function motionOf(move, secs, { bare = false } = {}) {
  for (const ev of eventsOf(move, secs)) { const m = startMotion(bare ? { ...ev, element: null } : ev, 10); if (m) return { m, ev }; }
  return null;
}
/** Every motion a move starts, in order. */
const motionsOf = (move, secs = 1.7) => eventsOf(move, secs).map((ev) => startMotion(ev, 10)).filter(Boolean).map((m) => m.id);
/** An event of the kind that starts each motion, as the battle sends it (no element: no accent). */
const EVENT = {
  lunge: [{ kind: "projectile", form: "shot", element: "plain", id: 7, x: 108, y: 200, dir: { x: 1, y: 0 } }, {}],
  whip_shot: [{ kind: "projectile", form: "shot", element: "grove", dir: { x: 1, y: 0 } }, {}], stomp_shot: [{ kind: "projectile", form: "shot", element: "stone" }, {}],
  jolt_shot: [{ kind: "projectile", form: "shot", element: "spark" }, {}], surf_shot: [{ kind: "projectile", form: "shot", element: "tide" }, {}],
  fade_shot: [{ kind: "projectile", form: "shot", element: "dusk" }, {}],
  flip_shot: [{ kind: "projectile", form: "shot" }, {}], hop_shot: [{ kind: "projectile", form: "shot" }, { species: "blob" }],
  drift_shot: [{ kind: "projectile", form: "shot" }, { species: "floater" }], twirl_toss: [{ kind: "projectile", form: "homing" }, {}],
  orb_gather: [{ kind: "charge", form: "orb", total: 0.35 }, {}], orb_heave: [{ kind: "projectile", form: "orb" }, {}],
  stomp_call: [{ kind: "area", form: "drop", warn: 0.47 }, {}], sky_call: [{ kind: "area", form: "drop", warn: 0.47 }, { element: "spark" }],
  whirl: [{ kind: "area", form: "ring", warn: 0.45 }, {}], ground_pound: [{ kind: "area", form: "ring", warn: 0.45 }, { element: "stone" }],
  recoil: [{ kind: "beam", warn: 0.38 }, {}], fan_sweep: [{ kind: "cone", warn: 0.38 }, {}], puff_sweep: [{ kind: "cone", warn: 0.38 }, { species: "floater" }],
  cannon_roll: [{ kind: "dash", form: "slam" }, {}], streak: [{ kind: "dash", form: "slash" }, {}], wind_up: [{ kind: "charge", form: "slam", total: 0.5 }, {}],
  burst_up: [{ kind: "erupt" }, {}], touch_down: [{ kind: "crash" }, {}],
};
/** That motion, started at 10 s, with no accent (the element only chooses which motion). */
function made(id, extra = {}) {
  const [ev, who] = EVENT[id];
  const m = startMotion(ev, 10, { ...who, ...extra });
  assert.equal(m.id, id);
  return extra.keepEl ? m : { ...m, el: null };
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
  assert.equal(ON.battle_motion, true, "hidden until the owner says so");
  assert.equal(row.since, "2026-12-23");
  assert.match(row.name, /the owner, 2026-12-23: "many of the moves in the battle mode are just like too static and boring/);
  assert.equal(feature("battle_motion"), false, "off for everyone");
});

test("every kind of attack gets its motion from the battle's own events", () => {
  // (the test creature is an Ember biped: a move with no element of its own takes Ember)
  const want = { lunge: ["tackle", "quick_jab", "trip"], flip_shot: ["cinder"], whip_shot: ["vine"], stomp_shot: ["pebble"], jolt_shot: ["zap"], surf_shot: ["splash"], fade_shot: ["shade"],
                 twirl_toss: ["seeker", "startle"],
                 recoil: ["dawn_ray", "focus_beam"], stomp_call: ["rockslide", "call_down"], sky_call: ["thunderclap", "nightfall", "night_strike"],
                 fan_sweep: ["wildfire", "overgrowth", "cone_wave"], whirl: ["riptide", "resonance", "shockwave"], cannon_roll: ["body_slam"],
                 streak: ["slash_through", "pounce"] };
  for (const [id, moves] of Object.entries(want)) for (const move of moves) assert.deepEqual(motionsOf(move), [id], move);
  // the ones in two parts: a wind-up or a gathering, then the attack itself; a burrow and the jumps end with theirs
  assert.deepEqual(motionsOf("charge"), ["wind_up", "cannon_roll"]);
  assert.deepEqual(motionsOf("thunderhead"), ["wind_up", "recoil"]);
  assert.deepEqual(motionsOf("meteor"), ["wind_up", "stomp_call"]);
  assert.deepEqual(motionsOf("energy_orb"), ["orb_gather", "orb_heave"]);
  assert.deepEqual(motionsOf("sky_orb"), ["orb_heave"], "thrown from the top of its hop");
  assert.deepEqual(motionsOf("burrow"), ["burst_up"]);
  assert.deepEqual(motionsOf("sky_dive"), ["touch_down"]);
  assert.deepEqual(motionsOf("leap"), ["touch_down"]);
  assert.equal(motionOf("charge", 0.2).m.id, "wind_up", "Charge: winding up first");
  // an attack that already travels a path of its own keeps it (pathmoves.js), and a grab is a grab
  for (const move of ["grapple_toss", "blink_strike", "boomerang_dash", "zigzag_rush", "ring_around", "slingshot", "triple_hop"]) assert.deepEqual(motionsOf(move), [], move);
  // every attack there is has been looked at here
  const seen = new Set([...Object.values(want).flat(), "charge", "thunderhead", "meteor", "energy_orb", "sky_orb", "burrow", "sky_dive", "leap", "grapple_toss",
    "blink_strike", "boomerang_dash", "zigzag_rush", "ring_around", "slingshot", "triple_hop"]);
  for (const id of Object.keys(LIVE_V2)) assert.ok(seen.has(id), `${id} has a look of its own, or is known to need none`);
  for (const ev of [null, {}, { kind: "attack", form: "shot" }, { kind: "area", form: "burst" }, { kind: "hit", form: "drop" }, { kind: "dash", form: "zigzag" }, { kind: "skydive" }]) assert.equal(motionFor(ev), null);
  assert.equal(startMotion({ kind: "projectile", form: "shot" }, undefined), null, "no clock, no motion");
});

test("attacks of one shape differ by body plan and by element", () => {
  const shot = { kind: "projectile", form: "shot" };
  assert.equal(motionFor(shot, { species: "biped" }), "flip_shot");
  assert.equal(motionFor(shot, { species: "quad" }), "flip_shot");
  // a bolt goes by its element first: the starters' own attacks are what a new player sees every fight
  const byEl = { plain: "lunge", ember: "flip_shot", grove: "whip_shot", stone: "stomp_shot", spark: "jolt_shot", tide: "surf_shot", dusk: "fade_shot" };
  for (const [el, id] of Object.entries(byEl)) assert.equal(motionFor({ ...shot, element: el }, { species: "quad" }), id, el);
  assert.equal(new Set(Object.values(byEl)).size, 7, "no two elements' bolts look alike");
  assert.equal(motionFor({ ...shot, element: "ember" }, { species: "blob" }), "hop_shot", "a round Ember body cannot flip: it springs");
  assert.equal(motionFor({ ...shot, element: "plain" }, { species: "floater" }), "lunge");
  assert.equal(motionFor(shot, { species: "blob" }), "hop_shot", "a round body springs up");
  assert.equal(motionFor(shot, { species: "floater" }), "drift_shot", "a floater swings back");
  assert.equal(motionFor({ kind: "cone" }, { species: "quad" }), "fan_sweep");
  for (const species of ["floater", "blob"]) assert.equal(motionFor({ kind: "cone" }, { species }), "puff_sweep", species);
  for (const el of ["spark", "dusk", "tide"]) assert.equal(motionFor({ kind: "area", form: "drop", element: el }), "sky_call", el);
  for (const el of ["stone", "ember", "grove", "plain", undefined]) assert.equal(motionFor({ kind: "area", form: "drop", element: el }), "stomp_call", String(el));
  for (const el of ["stone", "grove"]) assert.equal(motionFor({ kind: "area", form: "ring", element: el }), "ground_pound", el);
  for (const el of ["tide", "ember", "spark", "dusk", "plain"]) assert.equal(motionFor({ kind: "area", form: "ring", element: el }), "whirl", el);
  // every motion can be reached, and each has a name to show the owner
  for (const id of Object.keys(MOTIONS)) { assert.ok(EVENT[id], id); made(id); assert.ok(MOTIONS[id].name && MOTIONS[id].on === EVENT[id][0].kind, id); }
  assert.equal(Object.keys(MOTIONS).length, 24);
  // the element's own touch changes how the body is held, never where it is: same shift, same lift, with or without
  for (const el of ["ember", "spark", "tide", "grove", "dusk", "stone", "plain"]) {
    for (const id of Object.keys(MOTIONS)) {
      const plain = poses(made(id)), tinted = poses({ ...made(id), el });
      assert.equal(tinted.length, plain.length, `${id}/${el}: as long`);
      for (let i = 0; i < plain.length; i++) {
        assert.ok(tinted[i].dx === plain[i].dx && tinted[i].lift === plain[i].lift && (tinted[i].fwd || 0) === (plain[i].fwd || 0), `${id}/${el}: where it is`);
        assert.ok(Math.abs(tinted[i].turn - plain[i].turn) <= 0.08 && Math.abs(tinted[i].sy / plain[i].sy - 1) <= (el === "stone" && plain[i].landed ? 0.15 : 0.05) && (tinted[i].alpha ?? 1) >= Math.min(0.7, plain[i].alpha ?? 1), `${id}/${el}: a touch, no more (Stone lands a little heavier)`);
      }
    }
  }
});

test("every motion starts at rest, ends at rest, and never goes far from its spot", () => {
  const cases = Object.keys(MOTIONS).flatMap((id) => [[id, {}], [id, { winged: true }]]);
  cases.push(["cannon_roll", { rush: 0 }], ["cannon_roll", { rush: 0.39 }], ["streak", { rush: 0 }], ["streak", { rush: 0.5 }]);
  for (const [id, opts] of cases) {
    const m = made(id);
    const ps = poses(m, opts);
    assert.ok(ps.length >= 9, `${id}: it moves (${ps.length} frames)`);
    const first = ps[0], last = ps[ps.length - 1];
    // (these begin part way: a roll already tucked, a burst still underground, a heave from where the gathering hung, a jolt already elsewhere)
    if (["cannon_roll", "streak", "burst_up", "touch_down", "jolt_shot", "lunge"].includes(id)) assert.ok(first.dx === 0 && first.lift === 0, `${id}: from its spot`);
    else if (id !== "orb_heave") assert.ok(atRest(first) && first.sx === 1 && first.sy === 1 && !first.fwd, `${id}: from rest`);
    assert.ok(Math.abs(last.dx) < 1.01 && Math.abs(last.fwd || 0) < 1.5 && Math.abs(last.lift) < 1.5 && Math.abs(Math.sin(last.turn)) < 0.06 && Math.cos(last.turn) > 0.99 && Math.abs(last.flip - 1) < 0.01,
      `${id}: back at rest on its spot (${JSON.stringify(last)})`);
    assert.ok(Math.abs(last.sx - 1) < 0.04 && Math.abs(last.sy - 1) < 0.04 && !last.sink && (last.alpha ?? 1) > 0.95, `${id}: its own shape again`);
    if (!["orb_gather", "wind_up"].includes(id)) assert.equal(last.landed, true, `${id}: feet on the ground at the end`);
    for (const p of ps) {
      assert.ok(Math.abs(p.dx) <= MAX_SHIFT && p.lift >= 0 && p.lift <= MAX_LIFT, `${id}: a wobble at most sideways, and no higher than a jump (${p.dx}, ${p.lift})`);
      assert.ok(Math.abs(p.fwd || 0) <= FAR, `${id}: no further along its line than FAR (${p.fwd})`);
      assert.ok(Math.abs(p.flip) >= 0.15 && p.sx >= 0.6 && p.sy >= 0.6 && p.sx <= 1.42 && p.sy <= 1.34, `${id}: never a sliver, never a balloon (${p.sx}, ${p.sy})`);
      assert.ok((p.sink || 0) >= 0 && (p.sink || 0) <= DIG_DEEP && (p.alpha ?? 1) >= 0.5);
    }
    assert.equal(motionPose(m, m.t0 + 3, { dashing: false }), null, `${id}: over`);
    assert.ok(Math.abs(ps.length * DT - (id === "cannon_roll" || id === "streak" ? ps.length * DT : motionLength(m))) < 2 * DT, `${id}: as long as it says`);
    // off its spot along its line for half a second at most
    const away = ps.filter((p) => Math.abs(p.fwd || 0) > 14).length * DT;
    assert.ok(away <= 0.62, `${id}: away from its spot for ${away.toFixed(2)} s`);
  }
  assert.deepEqual({ ...STILL }, { dx: 0, lift: 0, turn: 0, flip: 1, sx: 1, sy: 1, fly: false, landed: false });
  assert.ok(FAR <= 40 && MAX_LIFT <= 46 && LUNGE_REACH <= 96, "the limits themselves");
});

test("at a glance: every everyday attack moves the body a long way, not a nudge", () => {
  // how far the body travels in all (along its line, up and down, and turning), each well past what a still creature shows
  const travel = (id, opts) => {
    const ps = poses(made(id), opts);
    return { reach: Math.max(...ps.map((p) => Math.max(Math.abs(p.fwd || 0), p.lift))), spins: ps.filter((p, i) => i > 0 && Math.sign(p.flip) !== Math.sign(ps[i - 1].flip)).length,
             turn: Math.max(...ps.map((p) => Math.abs(p.turn))) };
  };
  for (const id of ["flip_shot", "whip_shot", "stomp_shot", "jolt_shot", "surf_shot", "fade_shot", "hop_shot", "drift_shot", "twirl_toss", "orb_heave", "recoil", "fan_sweep", "puff_sweep", "whirl", "ground_pound", "stomp_call"]) {
    const t = travel(id);
    assert.ok(t.reach >= 14, `${id}: it goes somewhere (${t.reach.toFixed(0)} px)`);
    assert.ok(t.reach >= 22 || t.spins >= 2 || t.turn > 3, `${id}: far, or spinning, or head over heels (${JSON.stringify(t)})`);
  }
  for (const id of ["recoil", "fan_sweep", "whip_shot", "surf_shot", "fade_shot", "orb_heave", "puff_sweep"]) assert.ok(poses(made(id)).some((p) => Math.abs(p.fwd || 0) >= 24), `${id}: well off its spot along its line`);
});

test("a turn takes no longer: each motion is over with its own attack, well before the move is ready again", () => {
  for (const move of ["cinder", "quick_jab", "seeker", "rockslide", "thunderclap", "riptide", "body_slam", "slash_through", "pounce", "focus_beam", "wildfire", "energy_orb"]) {
    const { m, ev } = motionOf(move);
    const lm = liveMove(moveById(move), { v2: true });
    const secs = poses(m).length * DT;
    assert.ok(secs <= 1.02, `${move}: ${secs.toFixed(2)} s`);
    assert.ok(secs < lm.cooldown / 2, `${move}: over long before it can be used again (${secs.toFixed(2)} of ${lm.cooldown} s)`);
    if (m.id === "stomp_call" || m.id === "sky_call" || m.id === "whirl") {
      assert.ok(ev.warn > 0.3 && Math.abs(m.warn - ev.warn) < 1e-9, "timed to the battle's own warning");
      assert.ok(Math.abs(motionLength(m) - (ev.warn + SETTLE_S)) < 1e-9, "it lands as the strike does, then settles");
    }
    if (m.id === "recoil" || m.id === "fan_sweep") assert.ok(Math.abs(m.warn - ev.warn) < 1e-9, "braced or wound back for exactly as long as the battle warns");
  }
  // a wind-up lasts exactly as long as the battle's own, and what follows starts as it ends
  for (const move of ["charge", "thunderhead", "meteor", "energy_orb"]) {
    const evs = eventsOf(move, 1.7), wind = evs.find((e) => e.kind === "charge");
    const m = startMotion(wind, 0);
    assert.ok(Math.abs(m.warn - wind.total) < 1e-9 && Math.abs(motionLength(m) - (wind.total + 0.15)) < 1e-9, move);
  }
  assert.ok(Math.abs(motionLength(startMotion({ kind: "projectile", form: "shot" }, 0)) - (FLIP_S + SETTLE_S)) < 1e-9);
  // a roll or a streak ends a moment after its rush does, however long the rush was, and never goes on for ever
  for (const [form, tail] of [["slam", ROLL_END_S + SETTLE_S], ["slash", SKID_S]]) {
    for (const rush of [0, 0.1, 0.28, 0.39]) {
      const m = startMotion({ kind: "dash", form }, 0);
      const secs = poses(m, { rush }).length * DT;
      assert.ok(secs <= rush + tail + 2 * DT, `${form}, a ${rush} s rush: ${secs.toFixed(2)} s`);
    }
    const stuck = startMotion({ kind: "dash", form }, 0);
    assert.ok(poses(stuck, { rush: 99 }).length * DT <= ROLL_MAX_S + tail + 2 * DT, "a rush that never ended");
  }
});

test("the flip shot: up and back in an arc with one whole back flip; a winged creature leans on its wings instead", () => {
  const ps = poses(motionOf("cinder", 0.1, { bare: true }).m).filter((p) => !p.landed);
  const mid = ps[Math.floor(ps.length / 2)];
  assert.ok(mid.lift > 20 && mid.fwd < -12, "highest and furthest back half way");
  assert.ok(ps.every((p, i) => i === 0 || p.turn <= ps[i - 1].turn), "it only ever turns backward");
  assert.ok(Math.abs(mid.turn + Math.PI) < 0.2, "upside down half way");
  assert.ok(ps[ps.length - 1].turn < -TAU * 0.97, "a whole turn by the time it lands");
  assert.ok(ps.every((p) => p.fly), "in the air");
  const wing = poses(motionOf("cinder", 0.1, { bare: true }).m, { winged: true }).filter((p) => !p.landed);
  assert.ok(wing.every((p) => Math.abs(p.turn) <= 0.35 + 1e-9), "no flip: a lean back");
  assert.ok(wing[Math.floor(wing.length / 2)].lift > 22, "a little higher on its wings");
});

test("the stomp call: up fast, a moment at the top, down on the ground as the strike lands", () => {
  const { m } = motionOf("rockslide");
  const ps = poses(m).filter((p) => !p.landed);
  const top = Math.max(...ps.map((p) => p.lift));
  assert.ok(top > 28 && top <= 32, `it jumps (${top})`);
  const peak = ps.find((p) => p.lift === top);
  assert.ok(Math.abs(peak.u / m.warn - 0.5) < 0.1, "the top is in the middle");
  assert.ok(ps[Math.floor(ps.length * 0.25)].lift > top * 0.7, "up fast");
  assert.ok(ps[Math.floor(ps.length * 0.75)].lift > top * 0.8, "it hangs before it drops");
  const landing = motionPose(m, m.t0 + m.warn + 0.001);
  assert.ok(landing.landed && landing.lift === 0 && landing.sy < 0.8 && landing.sx > 1.1, "squashed flat as it stamps down");
  // a strike that lands almost at once (a wound-up Meteor) gets a small hop, not a big jump
  const quick = startMotion({ kind: "area", form: "drop", warn: 0.15 }, 0);
  assert.ok(Math.max(...poses(quick).map((p) => p.lift)) <= 12.01);
});

test("the whirl: up off the ground in three spins like a top, faster and faster, and down as the ring goes out", () => {
  const { m } = motionOf("riptide", 0.1, { bare: true });
  const ps = poses(m).filter((p) => !p.landed);
  let crossings = 0;
  for (let i = 1; i < ps.length; i++) if (Math.sign(ps[i].flip) !== Math.sign(ps[i - 1].flip)) crossings++;
  assert.equal(crossings, 6, "front, back, three times over");
  const firstTurn = ps.findIndex((p, i) => i > 0 && p.flip > 0 && ps[i - 1].flip < 0);
  assert.ok(firstTurn > ps.length * 0.4, "the later spins are quicker than the first");
  assert.ok(ps.every((p) => p.turn === 0 && p.dx === 0 && !p.fwd), "over its own spot");
  const top = Math.max(...ps.map((p) => p.lift));
  assert.ok(top > 22 && top <= 26 && ps.findIndex((p) => p.lift === top) > ps.length * 0.6, `it rises as it spins (${top})`);
  const down = motionPose(m, m.t0 + m.warn + 0.001);
  assert.ok(down.flip === 1 && down.landed && down.thud > 0 && down.sy < 0.8, "down hard, facing as it began, as the ring goes out");
  // a ring that goes out almost at once: one spin, a small rise
  const quick = startMotion({ kind: "area", form: "ring", warn: 0.2 }, 0);
  assert.ok(Math.max(...poses(quick).map((p) => p.lift)) <= 14.01);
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
  // (movegift-ui.js and movepreview.js: the free pick's small moving pictures, prototype "move_meet", which show an attack as the battle would;
  // creatures-lively.js: the Creatures page, prototype "creatures_lively", where a creature now and then shows off with its element's own flourish)
  assert.deepEqual(users.sort(), ["attackmotion.js", "creatures-lively.js", "livebattle-ui.js", "motiondraw.js", "movegift-ui.js", "movepreview.js"], "the battle screen, its drawing helper, the small previews and the Creatures page alone use it");
  for (const file of ["livebattle.js", "data.js", "advbattle.js", "crowdbattle.js", "rankedlive.js", "partylive.js", "pathmoves.js"]) assert.ok(!/attackmotion|battle_motion/.test(src(file)), file);
  assert.ok(!/^import /m.test(src("attackmotion.js")), "it needs nothing: no rules, no screen");
  const ui = src("livebattle-ui.js"), md = src("motiondraw.js");
  assert.match(ui, /const MOTION = feature\("battle_motion"\);/);
  assert.match(ui, /const MD = MOTION \|\| NEWMOVES \? motionDrawer\(\{ looks: MOTION, /, "the helper exists only with a switch on, and is told which");
  assert.match(ui, /if \(MD\) MD\.on\(ev\);/, "nothing starts with the switches off");
  assert.match(ui, /const body = MD \? MD\.pose\(side, c, \{[^}]*\}\) : null;/, "nothing is drawn differently with the switches off");
  assert.match(ui, /const winged = !!MD && /);
  // every other use of the pose is behind `body`, which is null with the switches off
  const uses = ui.split("\n").filter((l) => /\bbody\.(wx|wy|bx|by|dx|lift|turn|flip|sx|sy|fly|alpha|sink|shade|face|own|hide|dig|ghosts)\b/.test(l));
  assert.ok(uses.length >= 6 && uses.every((l) => /if \(body\b|body && |body \? body\.|^\s+(ctx\.translate\(Math\.round\(body\.dx\)|if \(body\.)/.test(l)), uses.join("\n"));
  // today's attacks move only with "battle_motion" on (`looks`), and never with "reduce motion"
  assert.match(md, /if \(!looks\) return;\n(    (else )?if \(ev\.kind === [^\n]+\n)+    const m = calm\(\) \? null : startMotion\(/);
  assert.match(md, /const live = m\.index === index\(side\) && !c\.air && !c\.thrown && !c\.fainted && !calm\(\);/);
  assert.match(md, /const pose = live \? motionPose\(/);
  assert.match(ui, /if \(body && \(body\.bx \|\| body\.by\)\) ctx\.translate\(/, "the body alone leaves its spot: the line comes after the shadow is drawn");
  const draw = ui.slice(ui.indexOf("const body = MD ? MD.pose("));
  assert.ok(draw.indexOf("ctx.drawImage(shadow,") > 0 && draw.indexOf("ctx.drawImage(shadow,") < draw.indexOf("if (body && (body.bx || body.by))"), "its shadow stays where it can be hit");
  assert.match(md, /\|\| \(looks \? tripPose\(side, c, winged\) \|\| lookPose\(side, c, winged\) : null\)/);
  assert.match(md, /function tripPose\(side, c, winged\) \{\n    const trip = trips\[side\];\n    if \(calm\(\)\) return null;/, "no dive or dig with reduce motion");
  assert.match(md, /function ground\(v\) \{\n    if \(!looks \|\| !ctx\) return;/);
  assert.match(ui, /if \(MD\) MD\.ground\(v\);/);
  assert.match(ui, /if \(!\(body && body\.dig\)\) return;/, "underground it is still not drawn, but for its dig down");
  // the moves themselves are as they were: none added, none taken away, none re-tuned for it
  assert.ok(!MOVES.some((mv) => mv.proto === "battle_motion"));
});

// ---------- the other kinds of attack ----------

test("the recoil skid: rears up as the beam gathers, down braced as it fires, driven back along the ground with dust at its heels", () => {
  const { m, ev } = motionOf("focus_beam", 0.1, { bare: true });
  const w = ev.warn;
  assert.deepEqual(m.dir, { x: 1, y: 0 }, "it knows its beam's line");
  const up = motionPose(m, m.t0 + w * 0.5), fired = motionPose(m, m.t0 + w + 0.14), held = motionPose(m, m.t0 + w + BEAM_HOLD_S * 0.8);
  assert.ok(up.lift > 15 && up.turn < -0.3, "reared up, off the ground, while it gathers");
  assert.ok(motionPose(m, m.t0 + w - 0.005).lift < 1.5, "down exactly as it fires");
  assert.ok(fired.fwd <= -24 && fired.turn < -0.2 && fired.lift === 0, `driven back (${fired.fwd})`);
  assert.ok(held.fwd <= -24 && held.puff === 3, "held back for as long as the beam lasts, three puffs of dust behind it");
  const puffs = poses(m).filter((p) => p.puff).map((p) => p.puff);
  assert.deepEqual([...new Set(puffs)], [1, 2, 3], "one after another as it skids");
  const shudder = new Set(poses(m).filter((p) => p.u > w + 0.14 && p.u < w + BEAM_HOLD_S).map((p) => p.dx));
  assert.equal(shudder.size, 2, "one pixel back and forth, no more");
  assert.ok(motionPose(m, m.t0 + w + 0.02).push > 6 && motionPose(m, m.t0 + w + 0.02).thud <= 0.05, "the view leans a little along the beam; a small tremble, no more");
  const wing = motionPose(m, m.t0 + w + 0.2, { winged: true });
  assert.ok(wing.fly && wing.lift > 4 && !wing.puff, "a winged creature is blown back in the air: no dust");
  // a beam that fires almost at once (Thunderhead's, after its long wind-up): no time to rear up, the skid all the same
  const quick = startMotion({ kind: "beam", warn: 0.05, dir: { x: 0, y: 1 } }, 0);
  assert.ok(Math.max(...poses(quick).filter((p) => p.u < 0.05).map((p) => p.lift)) < 4 && poses(quick).some((p) => p.fwd <= -24));
});

test("the fan sweep winds back and is thrown forward through the cone in a spin; a floater puffs up and shoots forward flat", () => {
  const { m, ev } = motionOf("wildfire", 0.1, { bare: true });
  const back = motionPose(m, m.t0 + ev.warn - 0.01), mid = motionPose(m, m.t0 + ev.warn + SWING_S / 2), through = motionPose(m, m.t0 + ev.warn + SWING_S - 0.005);
  assert.ok(back.turn < -0.55 && back.fwd < -13, "wound back like a spring");
  assert.ok(mid.flip < 0 && mid.trail === 3 && mid.fwd > 0, "half way through: its back to us, afterimages behind");
  assert.ok(through.fwd > 28 && through.flip > 0.9, "thrown right through, facing forward again");
  assert.ok(poses(m, { winged: true }).every((p) => p.flip === 1), "a winged creature swoops through without the spin");
  const puff = made("puff_sweep");
  const full = motionPose(puff, puff.t0 + puff.warn - 0.01), flat = motionPose(puff, puff.t0 + puff.warn + 0.07);
  assert.ok(full.sx > 1.25 && full.sy > 1.2 && full.turn === 0 && full.fwd < -6, "swollen, drawn back");
  assert.ok(flat.sx > 1.3 && flat.sy < 0.8 && flat.fwd > 22, "shot forward flat and wide");
  const ps = poses(puff);
  for (let i = 1; i < ps.length; i++) assert.ok(Math.abs(ps[i].sx - ps[i - 1].sx) < 0.2 && Math.abs(ps[i].fwd - ps[i - 1].fwd) < 16, "no jump from one frame to the next");
});

test("the streak: stretched low with afterimages for as long as it rushes, then a skid leaning back", () => {
  const m = startMotion({ kind: "dash", form: "slash" }, 5);
  const a = motionPose(m, 5.1, { dashing: true });
  assert.ok(a.sx > 1.2 && a.sy < 0.9 && a.turn > 0.2 && a.trail === 3 && a.fly, "stretched, nose down, three afterimages");
  assert.equal(m.end, null);
  const skid = motionPose(m, 5.2, { dashing: false });
  assert.equal(m.end, 5.2, "the rush is over");
  assert.ok(skid.turn < -0.25 && skid.landed && !skid.trail, "heels dug in");
  assert.equal(motionPose(m, 5.2 + SKID_S + 0.001, { dashing: false }), null);
});

test("the smaller ones: a twirl, a hop, a drift, an orb gathered and heaved, a call to the sky, a ground pound, a wind-up", () => {
  const twirl = poses(made("twirl_toss")).filter((p) => !p.landed);
  let crossings = 0;
  for (let i = 1; i < twirl.length; i++) if (Math.sign(twirl[i].flip) !== Math.sign(twirl[i - 1].flip)) crossings++;
  assert.equal(crossings, 4, "two whole spins");
  assert.ok(Math.max(...twirl.map((p) => p.lift)) > 20, "well off the ground");
  assert.ok(poses(made("twirl_toss"), { winged: true }).every((p) => p.flip === 1), "a winged creature banks instead");
  const hop = poses(made("hop_shot"));
  assert.ok(hop[4].sy < 0.85 && hop[4].lift === 0, "squashed down first");
  assert.ok(Math.max(...hop.map((p) => p.lift)) > 22 && hop.every((p) => p.turn === 0), "then straight up, never turning over");
  const drift = poses(made("drift_shot"));
  assert.ok(drift.every((p) => Math.abs(p.turn) <= 0.25 + 1e-9) && Math.min(...drift.map((p) => p.fwd || 0)) < -22, "back and up, level");
  const gather = made("orb_gather"), heave = made("orb_heave");
  const g = motionPose(gather, gather.t0 + gather.warn - 0.01);
  assert.ok(g.turn < -0.45 && g.sy > 1.17 && g.lift > 18 && g.fwd < -6, "well off the ground, leaning far back, stretched tall, as the orb grows");
  assert.ok(g.trail >= 2 && g.fly === true, "afterimages under it as it hangs");
  assert.ok(new Set(poses(gather).slice(0, Math.floor(gather.warn / DT)).map((p) => p.dx)).size > 1, "trembling");
  const hs = poses(heave);
  assert.ok(Math.abs(hs[0].lift - g.lift) < 1 && Math.abs(hs[0].turn - g.turn) < 0.05 && Math.abs(hs[0].fwd - g.fwd) < 1, "the heave begins where the gathering hung");
  assert.ok(Math.max(...hs.map((p) => p.fwd)) >= FAR - 2 && Math.max(...hs.map((p) => p.turn)) > 5.5, "thrown with its whole body: right out to the limit, head over heels");
  assert.ok(Math.max(...poses(heave, { winged: true }).map((p) => Math.abs(p.turn))) < 0.7, "a winged one swoops, nose down, and never turns over");
  const skid = hs.filter((p) => p.landed && p.fwd >= FAR - 2);
  assert.ok(skid.length >= 3 && Math.max(...skid.map((p) => p.sx)) > 1.2 && skid.some((p) => p.puff) && skid.some((p) => p.thud), "down hard: flattened, dust, a small shake");
  assert.ok(hs.slice(-6).some((p) => p.lift > 4) && hs[hs.length - 1].fwd < 1.5, "and a hop back to its spot");
  assert.ok(HEAVE_S <= 0.5, "all of it inside half a second");
  const call = made("sky_call"), reach = motionPose(call, call.t0 + call.warn * 0.9), down = motionPose(call, call.t0 + call.warn + 0.001);
  assert.ok(reach.sy > 1.15 && reach.lift <= 9 && down.landed && down.sy < 0.85, "up on its toes, then flat");
  const pound = made("ground_pound");
  const crouch = motionPose(pound, pound.t0 + pound.warn * 0.15), land = motionPose(pound, pound.t0 + pound.warn + 0.001);
  assert.ok(crouch.sy < 0.9 && crouch.lift === 0 && Math.max(...poses(pound).map((p) => p.lift)) > 34 && land.sy < 0.72 && land.thud >= 0.12, "a crouch, a high jump, its whole weight down");
  assert.ok(poses(pound).some((p) => Math.abs(p.turn - Math.PI) < 0.5) && poses(pound, { winged: true }).every((p) => p.turn === 0), "head over heels on the way (a winged creature keeps level)");
  const wind = made("wind_up");
  const lows = poses(wind).filter((p) => p.u < wind.warn).map((p) => p.sy);
  assert.ok(lows.every((sy, i) => i === 0 || sy <= lows[i - 1]) && lows[lows.length - 1] < 0.88, "lower and lower");
});

// ---------- a sky dive and a burrow ----------

const air = (t, { rise = 0.5, from = { x: 100, y: 200 }, to = { x: 260, y: 180 } } = {}) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, air: { t, rise, from, to, r: 30 } });

test("the sky dive: straight up off the top of the view, a shadow growing on the target, a nose-down dive onto it", () => {
  const SKY = 300;
  const frames = [];
  for (let t = 0; t <= 1.0001; t += 0.02) frames.push({ t, c: air(Math.min(1, t)), p: divePose(air(Math.min(1, t)), { sky: SKY }) });
  const up = frames.filter((f) => f.t < DIVE_UP), wait = frames.filter((f) => f.t >= DIVE_UP && f.t < DIVE_DOWN), down = frames.filter((f) => f.t >= DIVE_DOWN);
  for (const f of wait) assert.ok(f.p.lift >= SKY && f.p.spot && f.p.spot.k < 0.2 && !f.p.trail, "out of sight for a moment: only its shadow, small, on the target");
  for (const f of up) {
    assert.ok(f.p.own && Math.abs(f.c.x + f.p.wx - 100) < 1e-9 && Math.abs(f.c.y + f.p.wy - 200) < 1e-9, "it rises over the spot it left, wherever the battle has it");
    assert.equal(f.p.spot ?? null, null, "no shadow on the target yet");
  }
  assert.ok(up.every((f, i) => i === 0 || f.p.lift >= up[i - 1].p.lift), "only ever up");
  assert.ok(up[up.length - 1].p.lift >= SKY * 0.9, `off the top of the view by the end of its rise (${up[up.length - 1].p.lift})`);
  assert.ok(up[1].p.sy < 1 && up[1].p.lift === 0, "a crouch before it goes");
  assert.ok(up[up.length - 1].p.shade < 0.3 && up[0].p.shade === 1, "its shadow shrinks under it as it goes");
  assert.ok(up[10].p.sy > 1.1 && up[10].p.trail === 3, "stretched, with afterimages");
  for (const f of down) {
    assert.ok(Math.abs(f.c.x + f.p.wx - 260) < 1e-9 && Math.abs(f.c.y + f.p.wy - 180) < 1e-9, "it comes down over the spot it will hit");
    assert.ok(f.p.spot && f.p.spot.x === 260 && f.p.spot.y === 180 && f.p.shade === 0, "the shadow is on the ground at the target");
    assert.ok(f.p.turn > 0.8 && f.p.dx <= 0, "nose down, coming in from behind");
  }
  assert.ok(down.every((f, i) => i === 0 || (f.p.lift <= down[i - 1].p.lift && f.p.spot.k >= down[i - 1].p.spot.k)), "down all the way, the shadow growing");
  assert.ok(down[0].p.lift >= SKY * 0.99 && down[0].p.spot.k < 0.2, "it starts from off the top, the shadow small");
  assert.ok(DIVE_UP < DIVE_DOWN && DIVE_DOWN <= 0.5, "half its time in the air, at least, is the dive itself");
  assert.deepEqual(divePose(air(0.3, { rise: 0.7 }), { sky: SKY }), divePose(air(0.3, { rise: 0.4 }), { sky: SKY }), "the same whatever the battle's own split");
  const end = down[down.length - 1].p;
  assert.ok(end.lift < 1 && Math.abs(end.dx) < 1 && end.spot.k > 0.99, "and ends on the creature itself");
  assert.ok(down[down.length - 2].p.lift - end.lift > down[1].p.lift * 0 + 5, "fastest at the end");
  assert.ok(divePose(air(0.75), { sky: 300, winged: true }).turn < divePose(air(0.75), { sky: 300 }).turn, "a winged creature dives a little flatter");
  assert.ok(divePose(air(0.4), { sky: 20 }).lift > 80, "a view cut short still sends it well up");
  assert.equal(divePose(air(1), { sky: SKY }).lift, 0, "down exactly when the battle says it lands");
});

test("the leap turns one somersault on its way; a winged creature keeps level", () => {
  const turns = [0, 0.25, 0.5, 0.75, 1].map((t) => leapPose(air(t)).turn);
  assert.ok(turns[0] === 0 && Math.abs(turns[2] - Math.PI) < 1e-9 && Math.abs(turns[4] - TAU) < 1e-9 && turns.every((x, i) => i === 0 || x > turns[i - 1]), "one whole turn forward");
  assert.ok(!leapPose(air(0.5)).own, "the battle's own arc carries it");
  assert.ok(leapPose(air(0.5)).shade < 0.7 && leapPose(air(0)).shade === 1, "a smaller shadow at the top");
  assert.equal(leapPose(air(0.5), { winged: true }).turn, 0);
});

test("the burrow: down into the ground where it stood, a crack racing to where it is, and out head first", () => {
  const from = { x: 100, y: 200 }, c = { x: 130, y: 200, under: true };
  const a = digPose(c, from, 0), mid = digPose(c, from, DIG_S / 2), late = digPose(c, from, DIG_S - 0.001);
  for (const p of [a, mid, late]) assert.ok(p.own && p.dig && c.x + p.wx === 100 && c.y + p.wy === 200, "drawn where it went down, not where the battle has it");
  assert.ok(a.sink === 0 && mid.sink > 15 && late.sink > DIG_DEEP * 0.98 && late.turn > 0.4 && late.shade < 0.01, "nose first, all the way under, its shadow going with it");
  assert.equal(digPose(c, from, DIG_S), null, "then only the earth shows");
  assert.equal(digPose(c, from, -1), null);
  // the crack: from the start to the head, jagged, a few px apart, and the same every frame
  const line = crackLine(from, { x: 220, y: 200 });
  assert.deepEqual(line[line.length - 1], { x: 220, y: 200 });
  assert.ok(line.length >= 20 && Math.abs(line[0].x - 100) < 3 && line.every((p) => Math.abs(p.y - 200) <= 3 && p.x >= 97 && p.x <= 223), "it follows the way");
  assert.ok(new Set(line.map((p) => p.y.toFixed(1))).size > 5, "jagged");
  assert.deepEqual(crackLine(from, { x: 220, y: 200 }), line, "no shimmer");
  assert.deepEqual(crackLine(from, { x: 160, y: 200 }), line.slice(0, 11).concat([{ x: 160, y: 200 }]), "it grows from the end: what is drawn stays put");
  assert.deepEqual(crackLine(from, from), []);
  // out of the ground
  const burst = made("burst_up"), ps = poses(burst);
  assert.ok(ps[0].sink > DIG_DEEP * 0.9 && ps.find((p) => p.u > BURST_S * 0.3).sink === 0, "up through the ground line in its first moments");
  assert.ok(Math.max(...ps.map((p) => p.lift)) > 18 && ps[ps.length - 1].landed, "into the air, and down on its feet");
});

test("the drawing helper: a dive, a dig and a crack on the battle's own events; none with reduce motion, none with the switch off", () => {
  const made2 = ({ looks = true, calm = false } = {}) => {
    const drawn = [], state = { time: 0 };
    const ctx = { fillStyle: "", fillRect: (x, y, w, h) => drawn.push({ kind: "rect", x, y, w, h, style: ctx.fillStyle }), beginPath() {}, fill() {}, ellipse: (x, y, rx, ry) => drawn.push({ kind: "spot", x, y, rx, ry, style: ctx.fillStyle }) };
    const md = motionDrawer({ looks, calm: () => calm, time: () => state.time, index: () => 0, species: () => "quad", ctx, surface: (x) => (x >= 180 && x < 200 ? "water" : "ground"), sky: () => 300 });
    return { md, drawn, state };
  };
  // a sky dive
  let { md, drawn, state } = made2();
  md.on({ kind: "attack", side: "me", move: "sky_dive", heavy: false });
  md.on({ kind: "skydive", side: "me", move: "sky_dive", x: 260, y: 180, r: 30, warn: 1 });
  let p = md.pose("me", air(0.3), { winged: false, face: 1 });
  assert.ok(p.own && p.lift > 50 && p.wx < 0, "rising over where it left");
  state.time = 0.45;
  p = md.pose("me", air(0.45), { winged: false, face: 1 });
  md.ground({ me: air(0.45), foe: {} });
  assert.ok(p.spot && drawn.some((d) => d.kind === "spot" && d.x === 260), "out of sight: its shadow is already on the target");
  drawn.length = 0;
  for (let t = 0.52; t <= 0.7001; t += 0.02) { state.time = t; p = md.pose("me", air(t), { winged: false, face: 1 }); }
  assert.ok(p.spot && p.lift > 100 && p.ghosts.length >= 1, "diving, with afterimages");
  md.ground({ me: air(0.7), foe: {} });
  const spot = drawn.find((d) => d.kind === "spot");
  assert.ok(spot && spot.x === 260 && spot.y === 180 && spot.rx > 5 && spot.ry < spot.rx, "its shadow on the ground at the target");
  state.time = 1;
  md.on({ kind: "crash", side: "me", x: 260, y: 180 });
  state.time = 1.02;
  p = md.pose("me", { x: 260, y: 180 }, { winged: false, face: 1 });
  assert.ok(p && p.landed && p.sy < 0.9, "flat as it lands");
  drawn.length = 0;
  md.ground({ me: { x: 260, y: 180 }, foe: {} });
  assert.equal(drawn.length, 0, "the shadow goes when it is down");
  // a leap keeps the battle's arc; a hop of Triple Hop and Adventure's own jump are not ours
  ({ md, state } = made2());
  md.on({ kind: "skydive", side: "me", move: "leap", x: 260, y: 180 });
  p = md.pose("me", air(0.5), { winged: false, face: 1 });
  assert.ok(p && !p.own && Math.abs(p.turn - Math.PI) < 1e-9);
  ({ md } = made2());
  md.on({ kind: "skydive", side: "me", move: "triple_hop", hop: 1, x: 260, y: 180 });
  assert.equal(md.pose("me", { ...air(0.5), air: { ...air(0.5).air, hop: true } }, { winged: false, face: 1 }), null);
  ({ md } = made2());
  md.on({ kind: "skydive", side: "me", move: "sky_dive", x: 260, y: 180 });
  assert.equal(md.pose("me", { ...air(0.5), air: { ...air(0.5).air, h: 40 } }, { winged: false, face: 1 }), null, "Adventure's jump");

  // a burrow
  ({ md, drawn, state } = made2());
  // (pressed while the answer still shows: the battle has it under, its clock held, and nothing shown yet: it stands and waits)
  p = md.pose("me", { x: 100, y: 200, under: true }, { winged: false, face: 1 });
  assert.ok(p && p.dig && p.sink === 0 && p.wx === 0 && p.alpha === 1, "not gone before it has been seen to dig");
  assert.ok(md.pose("me", { x: 100, y: 200, under: true }, { winged: false, face: 1 }), "for as long as the clock is held");
  md.on({ kind: "burrow", side: "me", move: "burrow", x: 100, y: 200 });
  state.time = 0.1;
  p = md.pose("me", { x: 120, y: 200, under: true }, { winged: false, face: 1 });
  assert.ok(p.dig && p.sink > 10 && p.wx === -20, "still going down where it stood");
  state.time = 0.5;
  assert.equal(md.pose("me", { x: 240, y: 200, under: true }, { winged: false, face: 1 }), null, "under: nothing of it shows");
  md.ground({ me: { x: 240, y: 200, under: true }, foe: {} });
  const rects = drawn.filter((d) => d.kind === "rect");
  assert.ok(rects.length > 100 && rects.length < 400 && new Set(drawn.map((d) => d.style)).size <= 3 && Math.min(...rects.map((d) => d.x)) <= 102 && Math.max(...rects.map((d) => d.x)) >= 236, "the crack runs from where it went down to where it is");
  assert.ok(!rects.some((d) => d.x >= 180 && d.x < 200), "never across water");
  assert.ok(rects.every((d) => /^rgba\((36, 22, 30|82, 48, 44|136, 88, 60), /.test(d.style)), "in the ground tiles' own dirt colours");
  md.on({ kind: "erupt", side: "me", x: 250, y: 200, r: 30 });
  state.time = 0.52;
  p = md.pose("me", { x: 250, y: 200 }, { winged: false, face: 1 });
  assert.ok(p && p.sink > 0 && p.fly, "bursting up out of the ground");
  const alphaAt = (t) => { state.time = t; drawn.length = 0; md.ground({ me: { x: 250, y: 200 }, foe: {} }); return drawn.length ? Number(/, ([\d.]+)\)$/.exec(drawn.find((d) => d.kind === "rect" && d.style.startsWith("rgba(36")).style)[1]) : 0; };
  const a1 = alphaAt(0.55), a2 = alphaAt(0.5 + CRACK_FADE_S * 0.8);
  assert.ok(a1 > a2 && a2 > 0, "the crack closes again");
  assert.equal(alphaAt(0.5 + CRACK_FADE_S + 0.05), 0, "and is gone");

  // reduce motion: no dive, no dig, no body motion; the crack (which does not move a body) still shows the way
  ({ md, drawn, state } = made2({ calm: true }));
  md.on({ kind: "skydive", side: "me", move: "sky_dive", x: 260, y: 180 });
  assert.equal(md.pose("me", air(0.3), { winged: false, face: 1 }), null);
  md.on({ kind: "burrow", side: "me", move: "burrow", x: 100, y: 200 });
  assert.equal(md.pose("me", { x: 120, y: 200, under: true }, { winged: false, face: 1 }), null);
  md.on({ kind: "beam", side: "me", warn: 0.38 });
  assert.equal(md.pose("me", { x: 120, y: 200 }, { winged: false, face: 1 }), null);
  // underground with the clock running and no burrow shown (its event lost on the way): as the screen always drew it, not left standing
  ({ md, state } = made2());
  assert.ok(md.pose("me", { x: 100, y: 200, under: true }, { winged: false, face: 1 }));
  state.time = 0.05;
  assert.equal(md.pose("me", { x: 103, y: 200, under: true }, { winged: false, face: 1 }), null);
  // the switch off (only the new shop attacks on): none of it
  ({ md, drawn, state } = made2({ looks: false }));
  md.on({ kind: "skydive", side: "me", move: "sky_dive", x: 260, y: 180 });
  assert.equal(md.pose("me", air(0.3), { winged: false, face: 1 }), null);
  md.on({ kind: "burrow", side: "me", move: "burrow", x: 100, y: 200 });
  md.ground({ me: { x: 240, y: 200, under: true }, foe: {} });
  assert.equal(drawn.length, 0);
});

test("a creature's body plan reaches the motion: a round body hops, a floater drifts", () => {
  for (const [species, id] of [["blob", "hop_shot"], ["floater", "drift_shot"], ["quad", "flip_shot"]]) {
    const md = motionDrawer({ looks: true, time: () => 0, species: () => species });
    md.on({ kind: "projectile", side: "me", form: "shot", element: "plain" });
    const p = md.pose("me", { x: 0, y: 0 }, { winged: false, face: 1 });
    const want = motionPose(startMotion({ kind: "projectile", form: "shot", element: "plain" }, 0, { species }), 0);
    assert.equal(motionFor({ kind: "projectile", form: "shot" }, { species }), id);
    assert.ok(p && p.dx === want.dx && p.lift === want.lift && p.sy === want.sy, species);
  }
});

// ---------- the starters' own bolts ----------

test("the lunge (Ram): out with its own blow as far as LUNGE_REACH, a faint copy left on its spot, and a spring back", () => {
  const run = (hitAt, { speed = 257.4, face = { x: 1, y: 0 } } = {}) => {
    const m = made("lunge"), at = { x: 100, y: 200 }, out = [];
    for (let u = 0; u < 2; u += DT) {
      const far = 8 + speed * u, shot = far < hitAt ? { x: at.x + face.x * far, y: at.y + face.y * far } : null; // (the bolt is gone once it lands)
      const p = motionPose(m, m.t0 + u, { shot, at });
      if (!p) break;
      out.push({ u, ...p, far: p.off ? Math.hypot(p.off.x, p.off.y) : 0 });
    }
    return out;
  };
  // the other creature within reach: the body really crosses to it and comes back
  const near = run(64);
  const top = Math.max(...near.map((p) => p.far));
  assert.ok(top > 58 && top <= 64, `as far as the blow went (${top.toFixed(0)} px)`);
  const outward = near.filter((p) => p.trail === 3);
  assert.ok(outward.every((p, i) => i === 0 || p.far >= outward[i - 1].far) && outward.every((p) => p.off.y === 0 && p.sx > 1.1), "straight out, stretched, afterimages behind");
  assert.ok(near.filter((p) => p.far > AWAY).every((p) => p.mark === true), "a copy of it stays on its spot for as long as it is away");
  const last = near[near.length - 1];
  assert.ok(last.landed && !last.off, "back on its spot");
  assert.ok(near.length * DT <= 64 / 257.4 + LUNGE_BACK_S + SETTLE_S + 3 * DT, "there and back in under half a second");
  // further away: it goes as far as LUNGE_REACH with its blow, which flies on alone
  const far = run(200);
  assert.ok(Math.max(...far.map((p) => p.far)) <= LUNGE_REACH && Math.max(...far.map((p) => p.far)) > LUNGE_REACH - 14, "no further than its reach");
  assert.ok(far.length * DT <= LUNGE_OUT_S + LUNGE_BACK_S + SETTLE_S + 3 * DT && far.length * DT < 0.7, `back within its own moment (${(far.length * DT).toFixed(2)} s)`);
  assert.ok(far.filter((p) => p.far > AWAY).length * DT <= 0.5, "away from its spot for half a second at most");
  // any direction, and a slow blow (a heavy one) is not waited for
  assert.ok(run(64, { face: { x: 0, y: -1 } }).some((p) => p.off && p.off.y < -50 && Math.abs(p.off.x) < 1e-9), "up the screen as well as across");
  assert.ok(run(300, { speed: 60 }).length * DT <= LUNGE_OUT_S + LUNGE_BACK_S + SETTLE_S + 3 * DT);
  // quick enough for the quickest of them (Jab can be used again after 1.4 s)
  assert.ok(LUNGE_OUT_S + LUNGE_BACK_S + SETTLE_S < liveMove(moveById("quick_jab"), { v2: true }).cooldown / 2);
  // nothing known of its blow: no lunge, a small spring in place
  assert.ok(poses(made("lunge")).every((p) => !p.off || (p.off.x === 0 && p.off.y === 0)));
});

test("each element's bolt has a way of its own", () => {
  const whip = poses(made("whip_shot"));
  const lash = whip.findIndex((p) => p.fwd >= 34), backPast = whip.findIndex((p) => p.fwd <= -10);
  assert.ok(lash > 0 && lash * DT < 0.1 && backPast > lash && whip[lash].turn > 0.45, "Grove: lashed forward in an instant, nose down, then back past its spot");
  assert.ok(Math.abs(motionLength(made("whip_shot")) - (BOLT_S + SETTLE_S)) < 1e-9);
  const stomp = poses(made("stomp_shot"));
  assert.ok(Math.max(...stomp.map((p) => p.lift)) > 24 && stomp.every((p) => !p.fwd) && stomp.find((p) => p.landed).thud > 0 && stomp.find((p) => p.landed).sy < 0.72, "Stone: straight up, and down hard");
  const jolt = poses(made("jolt_shot")).filter((p) => !p.landed);
  const places = [...new Set(jolt.map((p) => p.fwd))];
  assert.ok(places.length === 6 && places[0] < -20 && places.some((x) => x > 20) && jolt.every((p) => p.trail === 3 && p.turn === 0), "Spark: six places along its line, afterimages between");
  const surf = poses(made("surf_shot"));
  const peak = surf.reduce((a, b) => (b.lift > a.lift ? b : a));
  assert.ok(peak.lift > 22 && peak.fwd > 8 && surf.find((p) => p.landed).sy < 0.76 && surf.find((p) => p.landed).fwd > 20 && surf.some((p) => p.puff === 2), "Tide: a leap forward, flat on its belly, a slide back");
  const fade = poses(made("fade_shot"));
  const deep = fade.reduce((a, b) => (b.fwd < a.fwd ? b : a));
  assert.ok(deep.fwd < -26 && deep.alpha < 0.55 && deep.alpha >= 0.5 && fade.every((p) => p.lift === 0 && p.turn === 0), "Dusk: back along its line as a shadow of itself, never off the ground");
  // the creature's real bolts start them, with the line each was fired along
  for (const [move, id] of [["vine", "whip_shot"], ["pebble", "stomp_shot"], ["zap", "jolt_shot"], ["splash", "surf_shot"], ["shade", "fade_shot"], ["tackle", "lunge"]]) {
    const { m, ev } = motionOf(move);
    assert.equal(m.id, id);
    assert.ok(m.dir && Math.abs(Math.hypot(m.dir.x, m.dir.y) - 1) < 1e-6 && m.shot === ev.id, `${move}: its line and its bolt`);
  }
});

test("the drawing helper: the body alone leaves its spot, a copy stays there, the view leans, and a hit brings it home", () => {
  const made3 = ({ fx = [], calm = false } = {}) => {
    const state = { time: 0 }, played = [], shakes = [];
    const md = motionDrawer({ looks: true, calm: () => calm, time: () => state.time, index: () => 0, species: () => "quad", fx: () => fx,
      play: (kind, el, x, y) => played.push({ kind, x, y }), shakeBy: (k) => shakes.push(k) });
    return { md, state, played, shakes, fx };
  };
  const c = { side: "me", x: 100, y: 200, face: 1 };
  // a beam fired straight down the screen: the skid is straight up it, whatever way the creature faces
  let { md, state, played, shakes } = made3();
  md.on({ kind: "beam", side: "me", warn: 0.3, dir: { x: 0, y: 1 }, element: "plain" });
  state.time = 0.32;
  md.pose("me", c, { winged: false, face: 1 });
  assert.ok(md.eye(c).y > 200 && md.eye(c).y <= 208 && md.eye(c).x === 100, "the view leans a little along the beam as it fires");
  state.time = 0.5;
  let p = md.pose("me", c, { winged: false, face: 1 });
  assert.ok(p.bx === 0 && p.by <= -24 && p.wx === 0 && p.wy === 0, "back along the beam's own line; the drawing's anchor, and so its shadow, stays");
  assert.ok(p.ghosts[0].x === 100 && p.ghosts[0].y === 200 && p.ghosts[0].alpha === HOME_ALPHA && p.ghosts[0].lift === 0, "a faint copy on its spot while it is away");
  assert.ok(played.some((d) => d.kind === "dust" && d.y < 190), "dust where its heels are, not where its shadow is");
  assert.ok(shakes.length === 1 && shakes[0] <= 0.05);
  const other = { ...c, side: "foe" };
  assert.equal(md.eye(other), other, "(only after the creature it belongs to)");
  // hit while away: on its spot at once
  state.time = 0.5;
  md.pose("me", c, { winged: false, face: 1 });
  md.on({ kind: "hit", side: "foe", target: "me", x: 100, y: 200 });
  assert.equal(md.pose("me", c, { winged: false, face: 1 }), null, "what is hit is what is seen");
  assert.equal(md.eye(c), c);
  // hit while only hopping in place: the motion goes on
  ({ md, state } = made3());
  md.on({ kind: "projectile", side: "me", form: "shot", element: "stone", id: 3, x: 108, y: 200, dir: { x: 1, y: 0 } });
  state.time = 0.1;
  assert.ok(md.pose("me", c, { winged: false, face: 1 }).lift > 10);
  md.on({ kind: "hit", side: "foe", target: "me", x: 100, y: 200 });
  assert.ok(md.pose("me", c, { winged: false, face: 1 }));
  // a lunge reads its own bolt from the battle's effects
  const fx = [{ kind: "projectile", id: 9, side: "foe", x: 400, y: 200 }, { kind: "projectile", id: 9, side: "me", x: 160, y: 200 }];
  ({ md, state } = made3({ fx }));
  md.on({ kind: "projectile", side: "me", form: "shot", element: "plain", id: 9, x: 108, y: 200, dir: { x: 1, y: 0 } });
  state.time = 0.2;
  p = md.pose("me", c, { winged: false, face: 1 });
  assert.ok(p.bx === 60 && p.by === 0 && p.ghosts.some((g) => g.x === 100 && g.alpha === HOME_ALPHA), "where its own blow is (not the other side's with the same number)");
  assert.ok(md.eye(c).x > 110 && md.eye(c).x < 130, "the view goes a little of the way with it");
  fx.length = 0; // (the blow has landed)
  state.time = 0.25;
  md.pose("me", c, { winged: false, face: 1 });
  state.time = 0.3;
  p = md.pose("me", c, { winged: false, face: 1 });
  assert.ok(p.bx < 60 && p.bx > 0 && p.lift > 0, "springing back");
  state.time = 0.6;
  assert.equal(md.pose("me", c, { winged: false, face: 1 }), null);
  // reduce motion: none of it
  ({ md, state } = made3({ fx: [{ kind: "projectile", id: 9, side: "me", x: 160, y: 200 }], calm: true }));
  md.on({ kind: "projectile", side: "me", form: "shot", element: "plain", id: 9, x: 108, y: 200, dir: { x: 1, y: 0 } });
  assert.equal(md.pose("me", c, { winged: false, face: 1 }), null);
  assert.equal(md.eye(c), c);
});
