// How a creature's body moves while it attacks (prototype "battle_motion"). The owner, 2026-12-23: "many of the moves
// in the battle mode are just like too static and boring. Like the player just stays still and shoots a thing at
// somebody, or maybe lunges for them directly."
//
// Four ways of moving, each made by moving the drawings a creature already has (no new art):
//   flip_shot    a bolt (Tackle, Cinder, Zap, Quick Jab...): it kicks off the ground and turns a back flip as the bolt
//                leaves, landing where it stood; a winged creature beats up and back on its wings instead.
//   stomp_call   a strike from above (Rockslide, Thunderclap, Meteor...): it jumps while the circle warns and stamps
//                down as the strike lands.
//   whirl        a ring wave (Riptide, Resonance, Shockwave): it spins like a top, faster and faster, and the ring
//                goes out as it stops.
//   cannon_roll  a body slam (Body Slam, Charge): it tucks in and rolls through its rush, and comes out of the roll
//                on its feet.
//
// Only the drawing moves. Where the creature stands, what it hits and when are the battle's own (livebattle.js),
// untouched: the moves' numbers, and the balance simulated from them, are as they were, and a turn is no longer.
// The body leaves its spot for half a second at most and its shadow stays on the spot, so what can be hit is still
// plain. No screen code here: livebattle-ui.js asks for the pose and draws it, and never with "reduce motion".

const TAU = Math.PI * 2;
const smooth = (p) => p * p * (3 - 2 * p);

/** The four motions: what the owner sees them called, the battle event that starts each, and the forms it is for. */
export const MOTIONS = {
  flip_shot: { name: "Flip shot", on: "projectile", forms: ["shot"] },
  stomp_call: { name: "Stomp call", on: "area", forms: ["drop"] },
  whirl: { name: "Whirl", on: "area", forms: ["ring"] },
  cannon_roll: { name: "Cannonball", on: "dash", forms: ["slam", "dash"] },
};

export const FLIP_S = 0.4;      // a flip shot's time in the air
export const ROLL_TURN_S = 0.3; // a cannonball's time for one whole turn
export const ROLL_END_S = 0.14; // ...and to finish its turn once the rush is over
export const ROLL_MAX_S = 1.2;  // (no rush lasts this long: a roll never goes on for ever)
export const SETTLE_S = 0.12;   // every motion's landing: squashed, then back to its own shape
export const MAX_LIFT = 28;     // px off the ground at most (a sky dive, which can't be hit, rises 70)
export const MAX_SHIFT = 10;    // px from its spot at most, sideways

/** A body at rest: what every motion starts from and comes back to. */
export const STILL = Object.freeze({ dx: 0, lift: 0, turn: 0, flip: 1, sx: 1, sy: 1, fly: false, landed: false });

/** The motion a battle event starts (livebattle.js: a "projectile", "area" or "dash" event with its form), or null. */
export function motionFor(ev) {
  if (!ev) return null;
  for (const [id, m] of Object.entries(MOTIONS)) if (m.on === ev.kind && m.forms.includes(ev.form)) return id;
  return null;
}

/**
 * A motion beginning at the battle's own time `time` (seconds; it stops while a question is open, and so does the
 * motion): {id, t0, warn, heavy, end}. `warn` is how long the event's area warns before it lands (the jump and the
 * spin are timed to it). Null for an event that moves nobody.
 */
export function startMotion(ev, time, { heavy = false } = {}) {
  const id = motionFor(ev);
  if (!id || !Number.isFinite(time)) return null;
  return { id, t0: time, warn: Number.isFinite(ev.warn) && ev.warn > 0 ? ev.warn : 0, heavy: !!heavy, end: null };
}

/** How long a motion lasts, in seconds (a cannonball: once its rush has ended; before that, its longest). */
export function motionLength(m) {
  if (m.id === "flip_shot") return FLIP_S + SETTLE_S;
  if (m.id === "stomp_call") return stompWarn(m) + SETTLE_S;
  if (m.id === "whirl") return whirlWarn(m) + SETTLE_S;
  return (m.end == null ? ROLL_MAX_S : m.end - m.t0) + ROLL_END_S + SETTLE_S;
}
const stompWarn = (m) => Math.max(0.12, m.warn || 0.45);
const whirlWarn = (m) => Math.max(0.15, m.warn || 0.45);

/** Landed: squashed flat by `deep`, easing back over SETTLE_S (`s` 0..1 through it). */
function settle(s, deep) {
  const k = deep * (1 - Math.min(1, Math.max(0, s))) ** 2;
  return { ...STILL, sx: 1 + k * 0.8, sy: 1 - k, landed: true };
}

/**
 * The body's pose at the battle's time `time`: {dx, lift, turn, flip, sx, sy, fly, landed}, or null once the motion
 * is over. All of it is in the creature's own space, facing right: `dx` px forward (negative: back), `lift` px up,
 * `turn` radians clockwise round the middle of its body, `flip` its width as it turns like a top (1, through 0, to -1
 * and back), `sx`/`sy` a squash or stretch from its feet. `fly`: in the air (a winged creature shows its flying
 * drawing; `winged` also swaps the back flip for a lean). `landed`: its feet are back on the ground (the screen puts
 * dust there once). `dashing`: whether its rush is still going (a cannonball rolls until it isn't).
 */
export function motionPose(m, time, { dashing = false, winged = false } = {}) {
  if (!m || !Number.isFinite(time)) return null;
  const u = time - m.t0;
  if (u < 0) return { ...STILL };
  const big = m.heavy ? 1.2 : 1;
  if (m.id === "flip_shot") {
    if (u >= FLIP_S + SETTLE_S) return null;
    if (u >= FLIP_S) return settle((u - FLIP_S) / SETTLE_S, 0.16);
    const p = u / FLIP_S, arc = Math.sin(Math.PI * p);
    return { ...STILL, dx: -9 * arc, lift: Math.min(MAX_LIFT, (winged ? 18 : 16) * big) * arc, turn: winged ? -0.3 * arc : -TAU * smooth(p), fly: true };
  }
  if (m.id === "stomp_call") {
    const w = stompWarn(m);
    if (u >= w + SETTLE_S) return null;
    if (u >= w) return settle((u - w) / SETTLE_S, 0.24);
    const p = u / w, top = Math.min(MAX_LIFT, 60 * w, 24 * big);
    // up fast, a moment at the top, then down harder and harder, stretched as it falls
    const lift = p < 0.5 ? top * (1 - (1 - p / 0.5) ** 2) : top * (1 - ((p - 0.5) / 0.5) ** 3);
    const stretch = p > 0.7 ? ((p - 0.7) / 0.3) * 0.12 : 0;
    return { ...STILL, lift, sx: 1 - stretch * 0.6, sy: 1 + stretch, fly: true };
  }
  if (m.id === "whirl") {
    const w = whirlWarn(m);
    if (u >= w + SETTLE_S) return null;
    if (u >= w) return settle((u - w) / SETTLE_S, 0.2);
    const p = u / w, turns = w < 0.25 ? 1 : 2;
    const c = Math.cos(TAU * turns * p ** 1.5); // (whole turns: it ends facing as it began)
    return { ...STILL, flip: Math.abs(c) < 0.15 ? (c < 0 ? -0.15 : 0.15) : c, lift: 5 * p, sy: 1 + 0.06 * p };
  }
  if (m.id === "cannon_roll") {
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
  return null;
}
