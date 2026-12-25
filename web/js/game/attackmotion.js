// How a creature's body moves while it attacks (prototype "battle_motion"). The owner, 2026-12-23: "many of the moves
// in the battle mode are just like too static and boring. Like the player just stays still and shoots a thing at
// somebody, or maybe lunges for them directly." Then, of the ones we had: "one where they burrow in the ground then
// shoot through the ground to attack the enemy, one where they launch into the sky then dive into the enemy", and
// "some we currently have should be more visually interesting".
//
// Every kind of attack has a way of moving, each made by moving the drawings a creature already has (no new art),
// and attacks of one shape differ by the attack's element or the creature's body plan (motionFor):
//   a bolt           by its element, since these are what a new player sees every fight:
//                    plain (Tackle, Quick Jab, Trip)   lunge: the body goes out with its own blow, as far as
//                                                      LUNGE_REACH, and springs back
//                    Ember   flip_shot: a back flip (a round body springs up, a floater swings back: hop_shot, drift_shot)
//                    Grove   whip_shot: lashes forward like the end of a whip and springs back past its spot
//                    Stone   stomp_shot: straight up and down hard
//                    Spark   jolt_shot: from place to place along its line, too quick to follow
//                    Tide    surf_shot: a leap forward, flat on its belly, a slide back
//                    Dusk    fade_shot: slips back as a shadow of itself and glides in again
//   a homing shot    twirl_toss: a leap with two quick spins as it lets go
//   an orb           orb_gather (up off the ground, leaning far back, stretched tall, afterimages under it) then
//                    orb_heave (thrown head over heels out along its line, down hard, a skid, a hop back)
//   a strike from above   stomp_call (a jump and a stamp) or, for Spark, Dusk and Tide, sky_call (stretched up on
//                    its toes, shaking, and down as the strike lands)
//   a ring wave      whirl (up off the ground spinning like a top, and down as the ring goes out) or, for Stone and
//                    Grove, ground_pound (a crouch, a high jump and a heavy landing)
//   a beam           recoil: rears up as it gathers, comes down braced as it fires, and is driven back along the
//                    ground by its own beam, dust at its heels
//   a cone wave      fan_sweep (wound back, then thrown forward through it in a spin) or, for floaters and blobs,
//                    puff_sweep (swelling, then shot forward flat)
//   a body slam      cannon_roll: tucked in and rolling for as long as it rushes
//   a slash          streak: stretched out low with afterimages, then a skid
//   a long wind-up   wind_up: crouched lower and lower, trembling (Charge, Thunderhead, Meteor)
//   a burrow         a dig down into the ground (digPose) and burst_up: out of the ground, up and down again
//   a sky dive       divePose: straight up off the top of the view, then a nose-down dive onto the spot, and
//                    touch_down; a Leap turns a somersault on the way
//
// Only the drawing moves. Where the creature stands, what it hits and when are the battle's own (livebattle.js),
// untouched: the moves' numbers, and the balance simulated from them, are as they were, and a turn is no longer.
// Where it can be hit stays plain: its shadow never leaves its spot, the body goes no further than FAR along its
// attack's line (a lunge: LUNGE_REACH, with a faint copy of itself left on the spot) and is back within half a
// second, and the screen puts it back on its spot the moment it is hit while away (motiondraw.js). In a sky dive and
// a burrow it cannot be hit at all. No screen code here: motiondraw.js asks for the pose and livebattle-ui.js draws
// it, and never with "reduce motion".

const TAU = Math.PI * 2;
const smooth = (p) => p * p * (3 - 2 * p);
const clamp01 = (p) => Math.max(0, Math.min(1, p));

/** The motions: what the owner sees them called, and the battle event that starts each. */
export const MOTIONS = {
  lunge: { name: "Lunge", on: "projectile" },
  flip_shot: { name: "Flip shot", on: "projectile" },
  whip_shot: { name: "Whip shot", on: "projectile" },
  stomp_shot: { name: "Stomp shot", on: "projectile" },
  jolt_shot: { name: "Jolt shot", on: "projectile" },
  surf_shot: { name: "Surf shot", on: "projectile" },
  fade_shot: { name: "Fade shot", on: "projectile" },
  hop_shot: { name: "Hop shot", on: "projectile" },
  drift_shot: { name: "Drift shot", on: "projectile" },
  twirl_toss: { name: "Twirl toss", on: "projectile" },
  orb_gather: { name: "Orb gather", on: "charge" },
  orb_heave: { name: "Orb heave", on: "projectile" },
  stomp_call: { name: "Stomp call", on: "area" },
  sky_call: { name: "Sky call", on: "area" },
  whirl: { name: "Whirl", on: "area" },
  ground_pound: { name: "Ground pound", on: "area" },
  recoil: { name: "Recoil skid", on: "beam" },
  fan_sweep: { name: "Fan sweep", on: "cone" },
  puff_sweep: { name: "Puff sweep", on: "cone" },
  cannon_roll: { name: "Cannonball", on: "dash" },
  streak: { name: "Streak", on: "dash" },
  wind_up: { name: "Wind-up", on: "charge" },
  burst_up: { name: "Burst up", on: "erupt" },
  touch_down: { name: "Touch down", on: "crash" },
};
const SKYWARD = new Set(["spark", "dusk", "tide"]); // elements that call a strike down with a reach, not a stamp
const WEIGHTY = new Set(["stone", "grove"]);        // elements whose ring wave is a jump and a heavy landing
const BOLTS = { plain: "lunge", grove: "whip_shot", stone: "stomp_shot", spark: "jolt_shot", tide: "surf_shot", dusk: "fade_shot" }; // a bolt's way by its element (Ember and any other: the flip)

export const FLIP_S = 0.4;      // a flip shot's time in the air
export const HOP_S = 0.36;      // a hop shot, from its squash to its landing
export const ROLL_TURN_S = 0.3; // a cannonball's time for one whole turn
export const ROLL_END_S = 0.14; // ...and to finish its turn once the rush is over
export const ROLL_MAX_S = 1.2;  // (no rush lasts this long: a roll or a streak never goes on for ever)
export const SETTLE_S = 0.12;   // every motion's landing: squashed, then back to its own shape
export const MAX_LIFT = 46;     // px off the ground at most (a sky dive, which can't be hit, goes off the top)
export const MAX_SHIFT = 10;    // px from its spot at most, sideways as it faces (a wobble, a tremble)
export const FAR = 40;          // px from its spot at most along its attack's line, for a moment (`fwd`: its shadow stays)
export const LUNGE_REACH = 96;  // px a lunging body goes out with its own blow
export const LUNGE_OUT_S = 0.34; // ...and the longest it is on its way out
export const LUNGE_BACK_S = 0.18; // ...and its spring back
export const BOLT_S = 0.42;     // a whip shot, from the lash to its spot again
export const BEAM_HOLD_S = 0.4; // how long a beam holds its user back
export const SWING_S = 0.22;    // a fan sweep's throw through
export const SKID_S = 0.18;     // a streak's skid to a stop
export const TOSS_S = 0.4;      // a twirl toss
export const HEAVE_S = 0.46;    // an orb heave: out, a skid, and back
export const ORB_HANG = 20;     // px off the ground an orb's user hangs as it gathers
export const ORB_LEAN = 0.5;    // ...leaning back this far (radians)
export const ORB_BACK = 8;      // ...and drawn back this far
export const BURST_S = 0.3;     // out of the ground and down again
export const DIVE_UP = 0.42;    // a sky dive: the part of its time in the air spent going up and out of sight...
export const DIVE_DOWN = 0.5;   // ...and the moment it comes back into sight (between the two, only its shadow on the target)
export const DIG_S = 0.2;       // down into the ground
export const DIG_DEEP = 66;     // px: the whole body under the ground line

/** A body at rest: what every motion starts from and comes back to. */
export const STILL = Object.freeze({ dx: 0, lift: 0, turn: 0, flip: 1, sx: 1, sy: 1, fly: false, landed: false });

/**
 * The motion a battle event starts (livebattle.js: a "projectile", "area", "beam", "cone", "dash", "charge", "erupt"
 * or "crash" event), or null. `species` is the creature's body plan and `element` the attack's (the event's own when
 * not given): they pick between the ways one shape of attack can look.
 */
export function motionFor(ev, { species = null, element = null } = {}) {
  if (!ev) return null;
  const el = element || ev.element || null;
  switch (ev.kind) {
    case "projectile":
      if (ev.form === "shot") return BOLTS[el] || (species === "blob" ? "hop_shot" : species === "floater" ? "drift_shot" : "flip_shot");
      return ev.form === "homing" ? "twirl_toss" : ev.form === "orb" ? "orb_heave" : null;
    case "charge": return ev.form === "orb" ? "orb_gather" : "wind_up";
    case "area": return ev.form === "drop" ? (SKYWARD.has(el) ? "sky_call" : "stomp_call") : ev.form === "ring" ? (WEIGHTY.has(el) ? "ground_pound" : "whirl") : null;
    case "beam": return "recoil";
    case "cone": return species === "floater" || species === "blob" ? "puff_sweep" : "fan_sweep";
    case "dash": return ev.form === "slam" || ev.form === "dash" ? "cannon_roll" : ev.form === "slash" ? "streak" : null;
    case "erupt": return "burst_up";
    case "crash": return "touch_down";
    default: return null;
  }
}

/**
 * A motion beginning at the battle's own time `time` (seconds; it stops while a question is open, and so does the
 * motion): {id, t0, warn, heavy, el, end, dir, shot}. `warn` is how long the event's area, beam or cone warns before
 * it lands, or how long a wind-up lasts (the jump, the spin, the brace are timed to it); `dir` the attack's line (a
 * unit vector, when the event has one: `fwd` in a pose is along it); `shot` a bolt's id among the battle's effects (a
 * lunge goes where it goes). Null for an event that moves nobody.
 */
export function startMotion(ev, time, { heavy = false, species = null, element = null } = {}) {
  const id = motionFor(ev, { species, element });
  if (!id || !Number.isFinite(time)) return null;
  const warn = Number.isFinite(ev.warn) && ev.warn > 0 ? ev.warn : Number.isFinite(ev.total) && ev.total > 0 ? ev.total : 0;
  const dir = ev.dir && Number.isFinite(ev.dir.x) && Number.isFinite(ev.dir.y) && Math.hypot(ev.dir.x, ev.dir.y) > 0.5 ? { x: ev.dir.x, y: ev.dir.y } : null;
  return { id, t0: time, warn, heavy: !!heavy, el: element || ev.element || null, end: null, dir, shot: ev.kind === "projectile" && ev.id != null ? ev.id : null };
}

const stompWarn = (m) => Math.max(0.12, m.warn || 0.45);
const whirlWarn = (m) => Math.max(0.15, m.warn || 0.45);
const beamWarn = (m) => Math.max(0.05, m.warn || 0.3);
const coneWarn = (m) => Math.max(0.12, m.warn || 0.3);
const windWarn = (m) => Math.max(0.15, m.warn || 0.5);

/** How long a motion lasts, in seconds (a cannonball or a streak: once its rush has ended; before that, its longest). */
export function motionLength(m) {
  switch (m.id) {
    case "lunge": return (m.end == null ? LUNGE_OUT_S : m.end - m.t0) + LUNGE_BACK_S + SETTLE_S;
    case "flip_shot": case "drift_shot": return FLIP_S + SETTLE_S;
    case "hop_shot": return HOP_S + SETTLE_S;
    case "whip_shot": return BOLT_S + SETTLE_S;
    case "stomp_shot": return 0.3 + SETTLE_S * 1.5;
    case "jolt_shot": return 0.36 + SETTLE_S;
    case "surf_shot": return 0.24 + 0.2;
    case "fade_shot": return 0.4;
    case "twirl_toss": return TOSS_S + SETTLE_S;
    case "orb_gather": case "wind_up": return windWarn(m) + 0.15;
    case "orb_heave": return HEAVE_S;
    case "stomp_call": case "sky_call": return stompWarn(m) + SETTLE_S;
    case "whirl": return whirlWarn(m) + SETTLE_S;
    case "ground_pound": return whirlWarn(m) + SETTLE_S * 1.5;
    case "recoil": return beamWarn(m) + BEAM_HOLD_S + 0.2;
    case "fan_sweep": return coneWarn(m) + SWING_S + 0.2;
    case "puff_sweep": return coneWarn(m) + 0.3;
    case "streak": return (m.end == null ? ROLL_MAX_S : m.end - m.t0) + SKID_S;
    case "burst_up": return BURST_S + SETTLE_S;
    case "touch_down": return 0.16;
    default: return (m.end == null ? ROLL_MAX_S : m.end - m.t0) + ROLL_END_S + SETTLE_S;
  }
}

/** Landed: squashed flat by `deep`, easing back over SETTLE_S (`s` 0..1 through it); `thud`: how hard the view trembles. */
function settle(s, deep, thud = 0) {
  const k = deep * (1 - clamp01(s)) ** 2;
  return thud ? { ...STILL, sx: 1 + k * 0.8, sy: 1 - k, landed: true, thud } : { ...STILL, sx: 1 + k * 0.8, sy: 1 - k, landed: true };
}

/** A little of the attack's element in how the body moves (never where it is: no shift, no lift). */
function accent(pose, el, u) {
  if (!el || pose.landed) return pose;
  if (el === "ember") return { ...pose, sy: pose.sy * (1 + 0.04 * Math.sin(u * 26)) };                  // flickers taller and shorter
  if (el === "spark") return { ...pose, turn: pose.turn + (Math.floor(u * 24) % 2 ? 0.06 : 0) };           // jitters
  if (el === "tide") return { ...pose, turn: pose.turn + 0.07 * Math.sin(u * 12) };                      // sways
  if (el === "grove") return { ...pose, sx: pose.sx * (1 + 0.03 * Math.sin(u * 10)), sy: pose.sy * (1 - 0.03 * Math.sin(u * 10)) }; // springs
  if (el === "dusk") return { ...pose, alpha: Math.min(pose.alpha ?? 1, 0.78) };                                                    // half a shadow while it moves
  return pose;
}

/**
 * The body's pose at the battle's time `time`: {dx, lift, turn, flip, sx, sy, fly, landed, ...}, or null once the
 * motion is over. All of it is in the creature's own space, facing right: `dx` px forward (negative: back), `lift`
 * px up, `turn` radians clockwise round the middle of its body, `flip` its width as it turns like a top (1, through
 * 0, to -1 and back), `sx`/`sy` a squash or stretch from its feet. `fly`: in the air (a winged creature shows its
 * flying drawing; `winged` also swaps a back flip for a lean). `landed`: its feet are back on the ground (the screen
 * puts dust there once). `dashing`: whether its rush is still going (a cannonball rolls and a streak stretches until
 * it isn't). Some poses add `trail` (afterimages), `alpha` (how solid), `sink` (px sunk into the ground), `fwd` (px
 * off its spot along the attack's line, world px: negative is back; its shadow stays), `off` ({x, y} world px off
 * its spot, a lunge), `mark` (a faint copy of it is left on its spot), `puff` (how many puffs of dust its feet have
 * thrown up so far), `thud` (a tremble of the view as it lands) or `push` (px the view leans along the line).
 * `shot`: where the motion's own bolt is now ({x, y}, or null once it is gone) and `at` where the creature stands:
 * a lunge goes out with its blow.
 */
export function motionPose(m, time, { dashing = false, winged = false, shot = null, at = null } = {}) {
  if (!m || !Number.isFinite(time)) return null;
  const u = time - m.t0;
  if (u < 0) return { ...STILL };
  const pose = rawPose(m, time, u, dashing, winged, shot, at);
  return pose ? accent(pose, m.el, u) : null;
}

function rawPose(m, time, u, dashing, winged, shot, at) {
  const big = m.heavy ? 1.2 : 1;
  const deep = m.el === "stone" ? 1.4 : 1; // (Stone lands heavier)
  switch (m.id) {
    case "lunge": { // out with its own blow, wherever that is, as far as LUNGE_REACH; then a spring back to its spot
      if (m.end == null) {
        const s = shot && at ? { x: shot.x - at.x, y: shot.y - at.y } : null;
        const far = s ? Math.hypot(s.x, s.y) : 0;
        if (s && far <= LUNGE_REACH && u <= LUNGE_OUT_S) {
          m.off = s;
          return { ...STILL, off: s, turn: 0.3, sx: 1.2, sy: 0.86, trail: 3, fly: true, mark: far > 14, push: far * 0.3 };
        }
        m.end = time; // (the blow has landed, gone further than the body follows, or been at it long enough)
        m.off = m.off || { x: 0, y: 0 };
      }
      const q = (time - m.end) / LUNGE_BACK_S;
      if (q >= 1 + SETTLE_S / LUNGE_BACK_S) return null;
      if (q >= 1) return settle((time - m.end - LUNGE_BACK_S) / SETTLE_S, 0.16);
      const k = 1 - smooth(q), far = Math.hypot(m.off.x, m.off.y);
      return { ...STILL, off: { x: m.off.x * k, y: m.off.y * k }, lift: Math.min(14, far * 0.2) * Math.sin(Math.PI * q), turn: -0.3 * (1 - q), fly: true, mark: far * k > 14, push: far * 0.3 * k };
    }
    case "whip_shot": { // lashes forward after its bolt like the end of a whip, and springs back past its spot
      if (u >= BOLT_S + SETTLE_S) return null;
      if (u >= BOLT_S) return settle((u - BOLT_S) / SETTLE_S, 0.12);
      const p = u / BOLT_S;
      if (p < 0.2) { const k = smooth(p / 0.2); return { ...STILL, fwd: 36 * k, turn: 0.5 * k, sx: 1 + 0.25 * k, sy: 1 - 0.12 * k, trail: 3, fly: winged }; }
      if (p < 0.6) { const k = smooth((p - 0.2) / 0.4); return { ...STILL, fwd: 36 - 48 * k, turn: 0.5 - 0.8 * k, sx: 1.25 - 0.25 * k, sy: 0.88 + 0.12 * k, lift: 8 * Math.sin(Math.PI * k), trail: 2, fly: winged }; }
      const k = smooth((p - 0.6) / 0.4);
      return { ...STILL, fwd: -12 * (1 - k), turn: -0.3 * (1 - k), fly: winged };
    }
    case "stomp_shot": { // straight up and down hard: the bolt is kicked out by the stamp
      const UP = 0.3, S = SETTLE_S * 1.5;
      if (u >= UP + S) return null;
      if (u >= UP) return settle((u - UP) / S, 0.32, 0.07);
      const p = u / UP, top = Math.min(MAX_LIFT, 26 * big);
      const lift = p < 0.45 ? top * (1 - (1 - p / 0.45) ** 2) : top * (1 - ((p - 0.45) / 0.55) ** 3);
      return { ...STILL, lift, turn: -0.25 * Math.sin(Math.PI * p), sx: p > 0.6 ? 0.92 : 1, sy: p > 0.6 ? 1.12 : 1, fly: true };
    }
    case "jolt_shot": { // from place to place along its line, too quick to follow, afterimages behind it
      const T = 0.36;
      if (u >= T + SETTLE_S) return null;
      if (u >= T) return settle((u - T) / SETTLE_S, 0.1);
      const step = Math.min(5, Math.floor(u / 0.06));
      return { ...STILL, fwd: [-22, 16, -16, 22, -8, 0][step], lift: step % 2 ? 7 : 0, sx: 1.1, sy: 0.92, trail: 3, fly: winged };
    }
    case "surf_shot": { // a leap forward in an arc, flat on its belly, and a slide back
      const UP = 0.24, SLIDE = 0.2;
      if (u >= UP + SLIDE) return null;
      if (u < UP) { const p = u / UP; return { ...STILL, fwd: 26 * smooth(p), lift: Math.min(MAX_LIFT, 24 * big) * Math.sin(Math.PI * p), turn: -0.5 * Math.sin(TAU * p), trail: 2, fly: true }; }
      const q = (u - UP) / SLIDE, k = (1 - q) ** 2;
      return { ...STILL, fwd: 26 * k, sx: 1 + 0.3 * k, sy: 1 - 0.28 * k, landed: true, puff: q > 0.4 ? 2 : 1 };
    }
    case "fade_shot": { // slips back along its line as a shadow of itself, and glides in again
      const T = 0.4;
      if (u >= T) return null;
      const p = u / T, out = p < 0.35 ? smooth(p / 0.35) : 1 - smooth((p - 0.35) / 0.65);
      return { ...STILL, fwd: -28 * out, alpha: 1 - 0.5 * out, sx: 1 + 0.12 * out, sy: 1 - 0.06 * out, trail: 3, fly: winged, landed: p > 0.92 };
    }
    case "flip_shot": {
      if (u >= FLIP_S + SETTLE_S) return null;
      if (u >= FLIP_S) return settle((u - FLIP_S) / SETTLE_S, 0.16 * deep);
      const p = u / FLIP_S, arc = Math.sin(Math.PI * p);
      return { ...STILL, fwd: -14 * arc, lift: Math.min(MAX_LIFT, (winged ? 24 : 22) * big) * arc, turn: winged ? -0.35 * arc : -TAU * smooth(p), fly: true };
    }
    case "hop_shot": { // squashes down like a spring, pops straight up as the bolt goes, and lands with a wobble
      if (u >= HOP_S + SETTLE_S) return null;
      if (u >= HOP_S) return settle((u - HOP_S) / SETTLE_S, 0.24 * deep);
      const p = u / HOP_S;
      if (p < 0.25) { const k = smooth(p / 0.25); return { ...STILL, sx: 1 + 0.2 * k, sy: 1 - 0.25 * k }; }
      const arc = Math.sin(Math.PI * ((p - 0.25) / 0.75));
      return { ...STILL, lift: Math.min(MAX_LIFT, 24 * big) * arc, fwd: -8 * arc, sx: 1 - 0.1 * arc, sy: 1 + 0.16 * arc, fly: true };
    }
    case "drift_shot": { // swings back and up, level, and drifts down again
      if (u >= FLIP_S + SETTLE_S) return null;
      if (u >= FLIP_S) return settle((u - FLIP_S) / SETTLE_S, 0.08);
      const arc = Math.sin(Math.PI * (u / FLIP_S));
      return { ...STILL, fwd: -24 * arc, lift: 16 * big * arc, turn: -0.25 * arc, trail: 2, fly: true };
    }
    case "twirl_toss": { // a leap with two quick spins like a top as the shot is let go
      if (u >= TOSS_S + SETTLE_S) return null;
      if (u >= TOSS_S) return settle((u - TOSS_S) / SETTLE_S, 0.16 * deep);
      const p = u / TOSS_S, c = Math.cos(TAU * 2 * p), arc = Math.sin(Math.PI * p);
      if (winged) return { ...STILL, lift: 22 * arc, turn: -0.35 * arc, fwd: -8 * arc, fly: true };
      return { ...STILL, flip: Math.abs(c) < 0.15 ? (c < 0 ? -0.15 : 0.15) : c, lift: Math.min(MAX_LIFT, 22 * big) * arc, fly: true };
    }
    case "orb_gather": { // up off the ground, leaning far back, stretched tall and trembling, afterimages under it, as the orb grows
      const w = windWarn(m);
      if (u >= w + 0.15) return null;
      const p = u < w ? smooth(u / w) : (1 - (u - w) / 0.15) ** 2; // (let go of, if nothing follows it)
      return { ...STILL, turn: -ORB_LEAN * p, sy: 1 + 0.2 * p, sx: 1 - 0.08 * p, lift: ORB_HANG * p, fwd: -ORB_BACK * p, dx: u < w && p > 0.4 && Math.floor(u * 30) % 2 ? 1 : 0,
               trail: u < w && p > 0.15 ? 2 : 0, fly: winged || p > 0.3 };
    }
    case "orb_heave": { // thrown with its whole body: head over heels out along its line, down hard, a skid, and a hop back
      if (u >= HEAVE_S) return null;
      const p = u / HEAVE_S, OUT = 0.46, SKID = 0.64, far = FAR - 2;
      if (p < OUT) { // from where it hung: forward and over (a winged creature swoops, nose down)
        const q = p / OUT, k = smooth(q);
        return { ...STILL, fwd: -ORB_BACK + (far + ORB_BACK) * k, lift: ORB_HANG * (1 - q) + 10 * Math.sin(Math.PI * q) * (1 - q), turn: winged ? -ORB_LEAN + (ORB_LEAN + 0.6) * k : -ORB_LEAN * (1 - k) + TAU * k,
                 sx: 1 + 0.1 * k, sy: 1 - 0.06 * k, trail: 3, fly: true, push: 8 * k };
      }
      if (p < SKID) { const q = (p - OUT) / (SKID - OUT), k = (1 - q) ** 2; return { ...STILL, fwd: far, turn: winged ? 0.6 * (1 - q) : 0, sx: 1 + 0.28 * k, sy: 1 - 0.26 * k, landed: true, thud: 0.06, puff: q > 0.5 ? 2 : 1, push: 8 * (1 - q) }; }
      const q = (p - SKID) / (1 - SKID);
      return { ...STILL, fwd: far * (1 - smooth(q)), lift: 9 * Math.sin(Math.PI * Math.min(1, q / 0.9)), fly: q < 0.9, landed: q > 0.9, puff: 2 };
    }
    case "stomp_call": {
      const w = stompWarn(m);
      if (u >= w + SETTLE_S) return null;
      if (u >= w) return settle((u - w) / SETTLE_S, 0.24 * deep, 0.08);
      const p = u / w, top = Math.min(MAX_LIFT, 80 * w, 32 * big);
      // up fast, a moment at the top, then down harder and harder, stretched as it falls
      const lift = p < 0.5 ? top * (1 - (1 - p / 0.5) ** 2) : top * (1 - ((p - 0.5) / 0.5) ** 3);
      const stretch = p > 0.7 ? ((p - 0.7) / 0.3) * 0.12 : 0;
      return { ...STILL, lift, sx: 1 - stretch * 0.6, sy: 1 + stretch, fly: true };
    }
    case "sky_call": { // up on its toes, stretched thin and shaking, and down flat as the strike lands
      const w = stompWarn(m);
      if (u >= w + SETTLE_S) return null;
      if (u >= w) return settle((u - w) / SETTLE_S, 0.2);
      const p = u / w, up = smooth(clamp01(p / 0.6));
      return { ...STILL, sy: 1 + 0.22 * up, sx: 1 - 0.1 * up, lift: Math.min(MAX_LIFT, 9 * big) * up, dx: p > 0.6 ? (Math.floor(u * 36) % 2 ? 1 : -1) : 0, fly: winged };
    }
    case "whirl": { // up off the ground spinning like a top, faster and faster, and down as the ring goes out
      const w = whirlWarn(m);
      if (u >= w + SETTLE_S) return null;
      if (u >= w) return settle((u - w) / SETTLE_S, 0.26, 0.08);
      const p = u / w, turns = w < 0.25 ? 1 : 3, top = Math.min(MAX_LIFT, 70 * w, 26 * big);
      const c = Math.cos(TAU * turns * p ** 1.5); // (whole turns: it ends facing as it began)
      const lift = p < 0.8 ? top * smooth(p / 0.8) : top * (1 - ((p - 0.8) / 0.2) ** 2);
      return { ...STILL, flip: Math.abs(c) < 0.15 ? (c < 0 ? -0.15 : 0.15) : c, lift, sy: 1 + 0.08 * p, trail: p > 0.4 ? 2 : 0, fly: true };
    }
    case "ground_pound": { // a crouch, a high jump, and its whole weight down as the ring goes out
      const w = whirlWarn(m), S = SETTLE_S * 1.5;
      if (u >= w + S) return null;
      if (u >= w) return settle((u - w) / S, 0.36, 0.14);
      const p = u / w, top = Math.min(MAX_LIFT, 100 * w, 38 * big);
      if (p < 0.2) { const k = p / 0.2; return { ...STILL, sx: 1 + 0.14 * k, sy: 1 - 0.2 * k }; }
      const q = (p - 0.2) / 0.8;
      const lift = q < 0.55 ? top * (1 - (1 - q / 0.55) ** 2) : top * (1 - ((q - 0.55) / 0.45) ** 3);
      return { ...STILL, lift, turn: winged ? 0 : TAU * smooth(clamp01(q / 0.8)), sx: q > 0.8 ? 0.92 : 1, sy: q > 0.8 ? 1.12 : 1, fly: true };
    }
    case "recoil": { // rears up as the beam gathers, comes down braced as it fires, and is driven back along the ground by it
      const w = beamWarn(m), OUT = 0.2, hop = Math.min(1, w / 0.3); // (a beam that fires almost at once: no time to rear up)
      if (u >= w + BEAM_HOLD_S + OUT) return null;
      if (u < w) {
        const p = u / w;
        return { ...STILL, lift: 18 * hop * Math.sin(Math.PI * p), turn: -0.4 * hop * Math.sin(Math.PI * Math.min(1, p * 1.15)), fwd: 6 * hop * p, fly: hop > 0.5 };
      }
      const back = winged ? 20 : 26;
      if (u < w + BEAM_HOLD_S) {
        const q = (u - w) / BEAM_HOLD_S, kick = 1 - (1 - clamp01(q / 0.3)) ** 2;
        return { ...STILL, fwd: 6 * hop - (back + 6 * hop) * kick, dx: kick >= 1 && Math.floor(u * 40) % 2 ? 1 : 0, turn: -0.28 * kick, sy: 0.92, sx: 1.06, lift: winged ? 6 * kick : 0,
                 fly: winged, puff: winged ? 0 : kick < 0.5 ? 1 : kick < 1 ? 2 : 3, push: 8 * (1 - q), thud: q < 0.2 ? 0.05 : 0 };
      }
      const q = (u - w - BEAM_HOLD_S) / OUT;
      return { ...STILL, fwd: -back * (1 - smooth(q)), lift: 8 * Math.sin(Math.PI * Math.min(1, q / 0.9)), turn: -0.28 * (1 - q), fly: winged || q < 0.9, landed: q > 0.9 };
    }
    case "fan_sweep": { // wound back like a spring while the cone warns, then thrown forward through it in a spin, and a hop back
      const w = coneWarn(m), R = 0.2;
      if (u >= w + SWING_S + R) return null;
      if (u < w) { const p = smooth(u / w); return { ...STILL, fwd: -14 * p, turn: -0.6 * p, sy: 1 - 0.1 * p, sx: 1 + 0.06 * p }; }
      if (u < w + SWING_S) {
        const q = (u - w) / SWING_S, k = smooth(q), c = Math.cos(TAU * q);
        return { ...STILL, fwd: -14 + 44 * k, flip: winged ? 1 : Math.abs(c) < 0.15 ? (c < 0 ? -0.15 : 0.15) : c, turn: winged ? -0.6 + 1.1 * k : -0.6 * (1 - k), lift: 6 * Math.sin(Math.PI * q), trail: 3, fly: true };
      }
      const q = (u - w - SWING_S) / R;
      return { ...STILL, fwd: 30 * (1 - smooth(q)), turn: winged ? 0.5 * (1 - q) : 0, lift: 10 * Math.sin(Math.PI * Math.min(1, q / 0.9)), fly: q < 0.9, landed: q > 0.9 };
    }
    case "puff_sweep": { // swelling up and drawing back while the cone warns, then shot forward flat and wide, and a wobble back
      const w = coneWarn(m), R = 0.3;
      if (u >= w + R) return null;
      if (u < w) { const p = smooth(u / w); return { ...STILL, sx: 1 + 0.32 * p, sy: 1 + 0.24 * p, lift: 6 * p, fwd: -8 * p }; }
      const q = (u - w) / R;
      if (q < 0.2) { const k = smooth(q / 0.2); return { ...STILL, fwd: -8 + 34 * k, sx: 1.32 + 0.08 * k, sy: 1.24 - 0.54 * k, lift: 6 * (1 - k), trail: 2 }; }
      const k = 1 - smooth((q - 0.2) / 0.8);
      return { ...STILL, fwd: 26 * k, sx: 1 + 0.4 * k * Math.cos((1 - k) * 5), sy: 1 - 0.3 * k * Math.cos((1 - k) * 5), landed: true };
    }
    case "streak": { // stretched out low for as long as it rushes, afterimages behind it, then a skid
      if (m.end == null && (!dashing || u >= ROLL_MAX_S)) m.end = time;
      if (m.end == null) return { ...STILL, turn: 0.22, sx: 1.28, sy: 0.82, fly: true, trail: 3 };
      const q = (time - m.end) / SKID_S;
      if (q >= 1) return null;
      const k = (1 - q) ** 2;
      return { ...STILL, turn: -0.3 * k, sx: 1 + 0.12 * k, sy: 1 - 0.1 * k, landed: true };
    }
    case "wind_up": { // lower and lower, wider, trembling harder
      const w = windWarn(m);
      if (u >= w + 0.15) return null;
      const p = u < w ? u / w : 1 - (u - w) / 0.15; // (let go of, if nothing follows it)
      return { ...STILL, sy: 1 - 0.2 * p, sx: 1 + 0.14 * p, dx: -4 * p + (u < w && p > 0.3 && Math.floor(u * 30) % 2 ? 1 : 0) };
    }
    case "burst_up": { // out of the ground head first, into the air, and down on its feet
      if (u >= BURST_S + SETTLE_S) return null;
      if (u >= BURST_S) return settle((u - BURST_S) / SETTLE_S, 0.22 * deep);
      const q = u / BURST_S;
      return { ...STILL, sink: DIG_DEEP * (1 - clamp01(q / 0.25)) ** 2, lift: 20 * Math.sin(Math.PI * q), sy: 1 + 0.16 * (1 - q), sx: 1 - 0.08 * (1 - q), fly: true };
    }
    case "touch_down": { // the end of a dive or a leap: flat, then up
      if (u >= 0.16) return null;
      return settle(u / 0.16, 0.26 * deep);
    }
    case "cannon_roll": {
      if (m.end == null && (!dashing || u >= ROLL_MAX_S)) m.end = time; // the rush is over: finish the turn
      const speed = TAU / ROLL_TURN_S;
      const up = (s) => 4 * Math.min(1, s / 0.05); // (just off the ground, from its first moment)
      if (m.end == null) return { ...STILL, turn: speed * u, lift: up(u), sx: 0.9, sy: 0.9, fly: true };
      const a0 = speed * (m.end - m.t0), whole = Math.max(1, Math.ceil(a0 / TAU - 0.1)) * TAU;
      const q = (time - m.end) / ROLL_END_S;
      if (q >= 1 + SETTLE_S / ROLL_END_S) return null;
      if (q >= 1) return settle((time - m.end - ROLL_END_S) / SETTLE_S, 0.2);
      const k = 1 - (1 - q) ** 2;
      return { ...STILL, turn: a0 + (whole - a0) * k, lift: Math.max(up(m.end - m.t0), 4 * Math.sin(Math.PI * Math.min(1, q * 2))) * (1 - q), sx: 0.9 + 0.1 * q, sy: 0.9 + 0.1 * q, fly: true };
    }
    default: return null;
  }
}

// ---------- a sky dive and a burrow: where the body is drawn while the battle has it out of reach ----------
// Read off the battle's own picture of the creature (livebattle.js view: `c.air`, `c.x`, `c.y`). `wx`/`wy` move the
// whole drawing (shadow and body) off the battle's point, in world px: `own` says the pose gives the whole lift.

/**
 * A sky dive: straight up from where it stood until it is off the top of the view (`sky` px above its feet clears it),
 * its shadow shrinking under it; then, over the spot it comes down on, a shadow grows on the ground (`spot`) and the
 * body dives in nose first on a slant. `air` is the view's ({t 0..1, from, to}); `c` the creature ({x, y}). The time
 * is the battle's own, shared out our way (DIVE_UP, DIVE_DOWN): it lands exactly when the battle says it does.
 */
export function divePose(c, { sky = 240, winged = false } = {}) {
  const a = c.air;
  const top = Math.max(120, sky);
  if (a.t < DIVE_UP) {
    const u = a.t / DIVE_UP;
    const crouch = clamp01(u / 0.15), go = clamp01((u - 0.15) / 0.85);
    const lift = top * go ** 1.5;
    return { ...STILL, own: true, wx: a.from.x - c.x, wy: a.from.y - c.y, lift, sx: go > 0 ? 0.88 : 1 + 0.14 * crouch, sy: go > 0 ? 1.2 : 1 - 0.2 * crouch,
             shade: 1 - 0.8 * (lift / top), fly: go > 0, trail: go > 0 ? 3 : 0 };
  }
  const v = clamp01((a.t - DIVE_DOWN) / (1 - DIVE_DOWN));
  const lift = top * (1 - v ** 1.6); // (faster and faster, but in sight for most of the way down)
  return { ...STILL, own: true, wx: a.to.x - c.x, wy: a.to.y - c.y, lift, dx: -0.3 * lift, turn: winged ? 0.95 : 1.15, sx: 1.15, sy: 0.9,
           shade: 0, spot: { x: a.to.x, y: a.to.y, k: clamp01((a.t - DIVE_UP) / (1 - DIVE_UP)) }, fly: true, trail: v > 0 ? 3 : 0 }; // (`spot`: its shadow, growing on the ground where it will land)
}

/** A Leap: its own jump, with a somersault on the way (a winged creature keeps level) and a smaller shadow at the top. */
export function leapPose(c, { winged = false } = {}) {
  const t = c.air.t;
  return { ...STILL, turn: winged ? 0 : TAU * smooth(t), shade: 1 - 0.4 * Math.sin(Math.PI * t), fly: true };
}

/**
 * A burrow's first moment, `u` seconds after it began at `from`: the body goes down into the ground where it stood,
 * nose first and shaking, cut off at the ground line. Null once it is under (DIG_S): then only the earth shows.
 */
export function digPose(c, from, u) {
  if (!(u >= 0) || u >= DIG_S) return null;
  const k = u / DIG_S;
  return { ...STILL, own: true, dig: true, wx: from.x - c.x, wy: from.y - c.y, sink: DIG_DEEP * k ** 1.2, turn: 0.45 * k, dx: Math.floor(u * 40) % 2 ? 1 : -1, shade: 1 - k };
}

/**
 * The crack a burrowing creature leaves in the ground, from where it went down to where it is now: the points of a
 * jagged line, a few px apart ({x, y}), the same every frame for the same start (so it does not shimmer).
 */
export function crackLine(from, to, step = 6) {
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  if (len < 1) return [];
  const ux = (to.x - from.x) / len, uy = (to.y - from.y) / len;
  const seed = Math.abs(Math.round(from.x * 7 + from.y * 13));
  const out = [];
  for (let i = 0, s = 0; s <= len; i++, s += step) {
    const n = Math.sin((seed + i) * 12.9898) * 43758.5453, j = ((n - Math.floor(n)) - 0.5) * 5; // (a made-up but fixed wobble)
    out.push({ x: from.x + ux * s - uy * j, y: from.y + uy * s + ux * j * 0.6 });
  }
  out.push({ x: to.x, y: to.y });
  return out;
}
