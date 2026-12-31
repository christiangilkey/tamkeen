// Bosses built from separate parts that move on joints (the owner, 2026-12-23: "segmented limbs, so ... there's like
// animations moving them and stuff"). Shared by Adventure and the raids: no screen code, no game rules, no boss of its
// own in here. A boss is a description (`def`); a drawing gets back a list of pictures and where to put them.
//
// HOW TO DESCRIBE A BOSS. Use only the kinds of part it needs; every list below may be left out.
//   stack   blocks standing on each other, bottom first (hips, chest, head; or one block for a coat or a shell):
//             [{ id, part, h, lag, sway }]   h: height in px. lag: how far it trails the walk (s). sway: rock per step (px)
//   limbs   two bones and a foot. The foot stands still on the ground while the body walks over it, then steps; the knee
//           is worked out, so a limb never comes apart:
//             { id: { side: -1|1, back, block, hip: [x, z], home: [x, y], upper, lower, foot, stump, l1, l2, ankle, pair: "a"|"b", limits } }
//             hip: from the middle of its block's underside. home: where the foot stands, from the body's spot.
//             limits: { upper: [least, most], lower: [...] } in degrees as drawn for the right side: ask the artist for
//             these angles and no others are ever used
//   free    pieces joined to nothing (floating hands, a crown, stones in orbit), eased after the body:
//             { id: { part, home: [x, y, z], bob: { by, every }, rate, frames, flip, front } }
//   chains  links one after another (a long body, a tail, an arm of rope, a coat's hem):
//             { id: { on: block|null, at: [x, z], n, part, tip, len, ang, curl, rate, wave: { deg, every, lag }, hang, front, flip } }
//             ang: which way the first link points (degrees, 0 right, 90 down); each next one follows the one before it,
//             `curl` degrees further round. `follow: true`: it trails behind the way the body is going. `hang: true`: it
//             hangs down and swings back as the body moves. Give a coat three or four hanging chains side by side. `flip`: a left one, drawn as the right one mirrored
//   plates  pieces lying on a block that open (armour, a jaw, eyelids, petals):
//             { id: { part, on: block, at: [x, z], open: [dx, dz], turn, frames } }   0 shut to 1 open: moves by `open`,
//             turns by `turn` degrees, or steps through `frames` drawings
//   smoke   puffs that keep coming off a block (or the body's spot) and are left behind as it moves:
//             { id: { part, on: block|null, at: [x, z], n, life, rise, spread, frames, front } }
//   lift, stride, swing, step, pace    how high it stands; px a foot may lag; seconds a step takes; how high the foot
//             lifts; seconds between one foot's steps
//   poses   { name: (rig, inp) => ({ ... }) }   where things should be NOW; the rig moves there smoothly, so poses blend:
//             lift, spread, lean: [x, y], rate (1/s: 5 slow, 30 a blow), footRate, blocks: { id: [x, z] },
//             feet: { limb: [x, y, z] } (world px: this foot leaves the walk), fold: { limb: 0-1 } (flat up its side),
//             free: { id: { by: [x, y, z] from its home, or to: [x, y, z] in the world, ang, frame, rate } },
//             chains: { id: { ang, curl, wave (0-1), up: [px at the root, px at the tip], rate } },
//             open: { plate: 0-1 }, smoke: { id: 0-1 (how much) }
//           A pose may read inp (whatever you pass in), rig.x, rig.y, rig.vx, rig.vy, rig.clock and rig.rand(n).
//
// USING IT
//   const rig = newRig(def, { x, y, pose, seed })
//   stepTo(rig, time, input) -> [{ kind: "foot", limb, x, y, hard }]    input: { x, y, pose, t, target, heading, calm, ... }
//   setPart(rig, id, "whole"|"cracked"|"loose"|"gone")                  any part; a link is "tail:4" (gone: and all after it)
//   solveRig(rig) -> [{ part, id, x, y, ang, frame, state, flip, back }]  back to front, whole pixels; rig.top: its height
//
// THE SAME ON EVERY SCREEN (raids). Time runs in fixed ticks of the clock you pass in, so frame rate changes nothing.
// Pass the BATTLE's clock, the raid's seed, and `input` as a function of time, (t) => ({ x, y, pose, ... }), answered from
// what every player has (the battle's pictures), never from this device (its own creature, Math.random, its own clock).
// Everything eased forgets its past within REPLAY_S, feet step by the clock, and a player who joins late plays the last
// REPLAY_S through first: so all see the same pose (tests/js/bossrig.test.mjs). A chain that follows needs `heading`
// (degrees) in the input while the body stands still. In a solo game `input` may simply be this frame's object.
//
// Turning parts: a turned pixel picture gets ragged, so a part is drawn at set angles, ANGLE_STEP apart, and the nearest
// one is used at a whole pixel. The right side is drawn; the left is it mirrored (`flip`).

/** Degrees between a turning part's drawn angles. */
export const ANGLE_STEP = 15;
/** Ticks a second, and how far back a rig plays through when it starts in the middle of a battle (s). */
export const TICKS = 60, REPLAY_S = 2.5;
const RAD = Math.PI / 180, H = 1 / TICKS, STILL = 3;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const toward = (from, to, k) => from + (to - from) * k;
const ease = (rate, h = H) => 1 - Math.exp(-h * rate);
/** The nearest drawn angle, in degrees (-165 to 180). */
export const snapAngle = (rad) => { let d = Math.round(rad / RAD / ANGLE_STEP) * ANGLE_STEP; while (d <= -180) d += 360; while (d > 180) d -= 360; return d === 0 ? 0 : d; };
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** An angle kept inside a joint's [least, most] degrees, as drawn for a right-hand limb (`s` -1: mirrored). */
function within(a, [lo, hi], s) {
  const mid = (lo + hi) / 2, d = (s < 0 ? Math.PI - a : a) / RAD - mid, w = clamp(((d + 180) % 360 + 360) % 360 - 180, lo - mid, hi - mid) + mid;
  return s < 0 ? Math.PI - w * RAD : w * RAD;
}
/** 0 to 1 from a seed and a number: the same everywhere. */
function chance(seed, n) { let h = Math.imul((seed | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.floor(n) + 0x3c6ef372, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }

const each = (o) => Object.entries(o || {});
const poseOf = (rig, inp) => { const p = rig.def.poses && (rig.def.poses[rig.pose] || rig.def.poses.stand); return (p && p(rig, inp || {})) || {}; };

export function newRig(def, { x = 0, y = 0, pose = null, seed = 0, input = null } = {}) {
  const rig = { def, x, y, vx: 0, vy: 0, seed, off: seed ? chance(seed, 1) * 20 : 0, clock: 0, time: null, tick: 0, lift: def.lift || 0, lean: [0, 0], spread: 1, pose, heading: null, parts: {}, blocks: {}, limbs: {}, free: {}, chains: {}, plates: {}, smoke: {}, top: 0 };
  rig.clock = rig.off;
  rig.rand = (n) => chance(rig.seed, n);
  settle(rig, input || {});
  return rig;
}
/** Everything at once where its pose wants it: a statue doesn't settle into being a statue. */
function settle(rig, inp) {
  const def = rig.def;
  Object.assign(rig, { vx: 0, vy: 0, lean: [0, 0], spread: 1, lift: def.lift || 0 });
  for (const b of def.stack || []) rig.blocks[b.id] = { x: 0, z: 0 };
  for (const [id, l] of each(def.limbs)) rig.limbs[id] = { x: rig.x + l.home[0], y: rig.y + l.home[1], z: 0, step: null, held: false, fold: 0, state: rig.parts[id] || "whole" };
  const w = rig.pose ? poseOf(rig, inp) : {};
  rig.lift = w.lift ?? rig.lift; rig.spread = w.spread ?? 1; if (w.lean) rig.lean = [...w.lean];
  for (const [id, p] of each(w.feet)) if (rig.limbs[id]) Object.assign(rig.limbs[id], { x: p[0], y: p[1], z: p[2] || 0, held: true });
  for (const [id, k] of each(w.fold)) if (rig.limbs[id]) rig.limbs[id].fold = k;
  for (const [id, p] of each(w.blocks)) if (rig.blocks[id]) Object.assign(rig.blocks[id], { x: p[0], z: p[1] });
  for (const id of Object.keys(def.free || {})) { const g = freeGoal(rig, id, w); rig.free[id] = { x: g.x, y: g.y, z: g.z, ang: g.ang * RAD, frame: g.frame }; }
  for (const [id, c] of each(def.chains)) { const p = (w.chains && w.chains[id]) || {}, a = chainAim(rig, c, p, inp), curl = p.curl ?? c.curl ?? 0; rig.chains[id] = { angs: Array.from({ length: c.n }, (_, i) => (a + curl * i) * RAD), wave: p.wave ?? 1, up: [...(p.up || [0, 0])] }; }
  for (const id of Object.keys(def.plates || {})) rig.plates[id] = (w.open && w.open[id]) || 0;
  for (const id of Object.keys(def.smoke || {})) rig.smoke[id] = w.smoke && w.smoke[id] != null ? w.smoke[id] : 1;
}
/** How worn any part is. "gone": a limb leaves its stump, a chain ends before that link, anything else isn't drawn, and
 * the blocks above a gone one come down. */
export function setPart(rig, id, state) {
  if (state === "whole") delete rig.parts[id]; else rig.parts[id] = state;
  const l = rig.limbs[id];
  if (l) { l.state = state; if (state === "gone") { l.step = null; l.held = false; } }
}
export const partState = (rig, id) => rig.parts[id] || "whole";
const live = (rig, id) => partState(rig, id) !== "gone";

/** Where a block's underside is now: { x, y (depth on the ground), z }. No such block: the body's own spot. */
function blockAt(rig, id) {
  let z = rig.lift;
  for (const b of rig.def.stack || []) {
    if (!live(rig, b.id)) continue;
    const o = rig.blocks[b.id];
    z += o.z;
    if (b.id === id) return { x: rig.x + rig.lean[0] + o.x, y: rig.y + rig.lean[1], z };
    z += b.h;
  }
  return { x: rig.x + rig.lean[0], y: rig.y + rig.lean[1], z: id ? z : rig.lift };
}
/** Where a limb's hip is now: {x, y, z}. */
export function hipOf(rig, id) { const l = rig.def.limbs[id], b = blockAt(rig, l.block); return { x: b.x + l.hip[0], y: b.y, z: b.z + l.hip[1] }; }
/** The two bones of a limb on the screen: hip, knee, ankle and foot, the bones' lengths always their own. The knee
 * goes out and up, on the limb's own side, always the same way round, so it never flips. */
export function solveLimb(rig, id) {
  const l = rig.def.limbs[id], f = rig.limbs[id], h = hipOf(rig, id);
  const hx = h.x, hy = h.y - h.z;
  let dx = f.x - hx, dy = f.y - f.z - (l.ankle || 0) - hy;
  const want = Math.hypot(dx, dy) || 1, d = clamp(want, Math.abs(l.l1 - l.l2) + 3, l.l1 + l.l2 - 0.5);
  dx *= d / want; dy *= d / want;
  const along = (l.l1 * l.l1 - l.l2 * l.l2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, l.l1 * l.l1 - along * along));
  const ux = dx / d, uy = dy / d, s = l.side;
  const kx = hx + ux * along + s * uy * out, ky = hy + uy * along - s * ux * out;
  let upper = Math.atan2(ky - hy, kx - hx), lower = Math.atan2(hy + dy - ky, hx + dx - kx);
  if (f.fold > 0) { upper = turnTo(upper, -Math.PI / 2, f.fold); lower = turnTo(lower, Math.PI / 2, f.fold); } // (folded flat: thigh straight up its side, shin back down it)
  if (l.limits) { upper = within(upper, l.limits.upper, s); lower = within(lower, l.limits.lower, s); } // (no further than its drawings go: the foot then stops short of where it was sent)
  const nx = hx + Math.cos(upper) * l.l1, ny = hy + Math.sin(upper) * l.l1;
  return { hx, hy, kx: nx, ky: ny, ax: nx + Math.cos(lower) * l.l2, ay: ny + Math.sin(lower) * l.l2, upper, lower, short: want > l.l1 + l.l2 };
}
/** Where a free piece should be, and turned how. */
function freeGoal(rig, id, w) {
  const d = rig.def.free[id], p = (w.free && w.free[id]) || {}, by = p.by || [0, 0, 0];
  const at = p.to || [rig.x + d.home[0] + by[0], rig.y + d.home[1] + by[1], d.home[2] + (by[2] || 0)];
  return { x: at[0], y: at[1], z: at[2] || 0, ang: p.ang ?? d.ang ?? 0, frame: p.frame ?? 0, rate: p.rate ?? w.rate ?? d.rate ?? 7 };
}
/** Which way a chain's first link should point, in degrees. */
function chainAim(rig, c, p, inp) {
  if (p.ang != null) return p.ang;
  if (c.hang) return 90 + clamp(rig.vx * (c.swing ?? 0.7), -60, 60);
  if (c.follow) { // (behind the way it is going)
    if (inp.heading != null) rig.heading = inp.heading; else if (Math.hypot(rig.vx, rig.vy) > 4) rig.heading = Math.atan2(rig.vy, rig.vx) / RAD;
    if (rig.heading != null) return rig.heading + 180;
  }
  return c.ang ?? 90;
}

/** The rig brought to `time` (s, on the battle's clock). `input`: this moment's, or a function of time (the top of the
 * file says when it must be one). Returns the feet that came down on the way. */
export function stepTo(rig, time, input = {}) {
  const fn = typeof input === "function" ? input : null, end = Math.floor(time * TICKS + 1e-6), events = [];
  const from = rig.time == null || time < rig.time - 0.5 || time - rig.time > REPLAY_S;
  if (from) {
    rig.tick = fn ? Math.max(0, end - Math.round(REPLAY_S * TICKS)) : end;
    const inp = fn ? fn(rig.tick * H) || {} : input;
    if (inp.x != null) { rig.x = inp.x; rig.y = inp.y; }
    if (inp.pose) rig.pose = inp.pose;
    rig.clock = rig.tick * H + rig.off;
    if (fn || rig.time != null) settle(rig, inp);
  }
  rig.time = time;
  const n = end - rig.tick, x0 = rig.x, y0 = rig.y;
  const jump = !fn && input.x != null && Math.hypot(input.x - x0, input.y - y0) > (rig.def.leap || 60);
  for (let i = 1; i <= n; i++) {
    rig.tick++;
    const inp = fn ? fn(rig.tick * H) || {} : input, k = jump ? 1 : i / n;
    tickOnce(rig, inp, fn || inp.x == null ? inp.x : x0 + (inp.x - x0) * k, fn || inp.x == null ? inp.y : y0 + (inp.y - y0) * k, events);
  }
  return events;
}
/** The same by seconds passed, for a solo screen that has no battle clock at hand. */
export const stepRig = (rig, input, dt) => stepTo(rig, (rig.time ?? 0) + dt, rig.time == null ? (rig.time = 0, input) : input);

function tickOnce(rig, inp, nx, ny, events) {
  const def = rig.def, was = rig.clock;
  rig.clock = rig.tick * H + rig.off;
  const px = rig.x, py = rig.y;
  if (nx != null) { rig.x = nx; rig.y = ny; }
  const thrown = Math.hypot(rig.x - px, rig.y - py) > (def.leap || 60) * 0.5;
  if (thrown) for (const f of [...Object.values(rig.limbs), ...Object.values(rig.free)]) { f.x += rig.x - px; f.y += rig.y - py; f.step = null; } // (set down elsewhere: all of it goes along)
  const sm = ease(8);
  rig.vx = toward(rig.vx, thrown ? 0 : (rig.x - px) / H, sm); rig.vy = toward(rig.vy, thrown ? 0 : (rig.y - py) / H, sm);
  if (inp.pose) rig.pose = inp.pose;
  const want = poseOf(rig, inp), k = ease(want.rate || 9), pace = def.pace || 0.56;
  rig.lift = toward(rig.lift, want.lift ?? def.lift ?? 0, k);
  const lean = want.lean || [0, 0];
  rig.lean[0] = toward(rig.lean[0], lean[0], k); rig.lean[1] = toward(rig.lean[1], lean[1], k);
  rig.spread = toward(rig.spread, want.spread ?? 1, k);
  // the blocks: each a little later than the one under it as it walks, so the stack sways like loose stones
  const speed = Math.hypot(rig.vx, rig.vy), walk = inp.calm ? 0 : clamp(speed / 40, 0, 1);
  (def.stack || []).forEach((b, i) => {
    const o = rig.blocks[b.id], w = (want.blocks && want.blocks[b.id]) || [0, 0];
    const sway = clamp(-rig.vx * (b.lag || 0), -6, 6) + walk * Math.sin((rig.clock / pace) * Math.PI * 2 - i * 0.7) * (b.sway || 0);
    o.x = toward(o.x, w[0] + sway, k); o.z = toward(o.z, w[1], k);
  });
  for (const id of Object.keys(def.free || {})) {
    const f = rig.free[id], g = freeGoal(rig, id, want), kf = ease(g.rate);
    f.x = toward(f.x, g.x, kf); f.y = toward(f.y, g.y, kf); f.z = toward(f.z, g.z, kf); f.ang = turnTo(f.ang, g.ang * RAD, kf); f.frame = g.frame;
  }
  for (const [id, c] of each(def.chains)) { // (each link turns after the one before it: a push at the root runs down to the tip)
    const o = rig.chains[id], p = (want.chains && want.chains[id]) || {}, kc = ease(p.rate ?? c.rate ?? 14), curl = (p.curl ?? c.curl ?? 0) * RAD, up = p.up || [0, 0];
    let aim = chainAim(rig, c, p, inp) * RAD;
    for (let i = 0; i < c.n; i++) { o.angs[i] = turnTo(o.angs[i], aim, kc); aim = o.angs[i] + curl; }
    o.wave = toward(o.wave, (p.wave ?? 1) * (inp.calm ? 0.35 : 1), k); o.up[0] = toward(o.up[0], up[0], k); o.up[1] = toward(o.up[1], up[1], k);
  }
  for (const id of Object.keys(def.plates || {})) rig.plates[id] = toward(rig.plates[id], (want.open && want.open[id]) || 0, k);
  for (const id of Object.keys(def.smoke || {})) rig.smoke[id] = toward(rig.smoke[id], want.smoke && want.smoke[id] != null ? want.smoke[id] : 1, k);
  // the feet: each pair has its own beat on the clock, so two devices step the same foot at the same moment
  const stride = def.stride || 16, kh = ease(want.footRate || 14);
  for (const [id, l] of each(def.limbs)) {
    const f = rig.limbs[id];
    if (f.state === "gone") continue;
    const fold = (want.fold && want.fold[id]) || 0, hold = want.feet && want.feet[id];
    f.fold = Math.abs(f.fold - fold) < 0.01 ? fold : toward(f.fold, fold, kh);
    if (hold) { // a pose has this foot: raised, planted on its mark, dragged round
      const z0 = f.z;
      f.step = null; f.held = true;
      f.x = toward(f.x, hold[0], kh); f.y = toward(f.y, hold[1], kh); f.z = Math.max(0, toward(f.z, hold[2] || 0, kh));
      if (z0 > 5 && f.z <= 5 && !(hold[2] > 5)) events.push({ kind: "foot", limb: id, x: f.x, y: f.y, hard: true });
      continue;
    }
    if (f.held) { f.held = false; if (f.z > 1) f.step = { x0: f.x, y0: f.y, z0: f.z, t: 0.5, up: 1 }; } // (let go in the air: it comes down as the end of a step)
    const hx = rig.x + rig.lean[0] * 0.4 + l.home[0] * rig.spread + rig.vx * 0.1, hy = rig.y + l.home[1] * rig.spread + rig.vy * 0.1;
    if (f.step) {
      const s = f.step;
      s.t = Math.min(1, s.t + H / (def.swing || 0.2));
      const e = s.t * s.t * (3 - 2 * s.t);
      f.x = s.x0 + (hx - s.x0) * e; f.y = s.y0 + (hy - s.y0) * e;
      f.z = Math.sin(Math.PI * s.t) * (def.step || 12) * s.up + (s.z0 || 0) * (1 - e);
      if (s.t >= 1) { f.step = null; f.z = 0; events.push({ kind: "foot", limb: id, x: f.x, y: f.y, hard: false }); }
      continue;
    }
    const off = Math.hypot(f.x - hx, f.y - hy), half = l.pair === "b" ? 0.5 : 0;
    if ((off > STILL && Math.floor(rig.clock / pace + half) !== Math.floor(was / pace + half)) || off > stride * 2.6) f.step = { x0: f.x, y0: f.y, z0: 0, t: 0, up: clamp(off / stride, 0.35, 1) };
    else if (speed < 2 && off <= STILL) { f.x = toward(f.x, hx, ease(5)); f.y = toward(f.y, hy, ease(5)); }
  }
}

/** Everything to draw, back to front: smoke and limbs behind, chains, the stack from the bottom up with each block's
 * plates, the limbs in front, then the free pieces (`front: false` / `true` on a chain, a free piece or smoke moves it
 * behind or before the rest). Whole pixels; `ang` one of the drawn angles (degrees, 0 to the right, 90 down). `gx`, `gy`
 * on a free piece: the ground under it, for its shadow. */
export function solveRig(rig) {
  const def = rig.def, out = [], R = Math.round;
  const put = (order, it) => out.push({ order, n: out.length, ang: 0, frame: 0, flip: false, back: false, ...it, x: R(it.x), y: R(it.y) });
  for (const [id, l] of each(def.limbs)) {
    const f = rig.limbs[id], s = solveLimb(rig, id), back = !!l.back, order = back ? 10 : 40;
    const it = (part, x, y, ang) => put(order, { part, id, limb: id, x, y, ang, state: f.state, flip: l.side < 0, back });
    if (f.state === "gone") { it(l.stump || l.upper, s.hx, s.hy, snapAngle(s.upper)); continue; }
    it(l.lower, s.kx, s.ky, snapAngle(s.lower)); // (the shin first, then the thigh over its top: the knee's knuckle is the thigh's)
    it(l.foot, s.ax, s.ay, f.z > 6 ? (l.side < 0 ? -15 : 15) : 0);
    it(l.upper, s.hx, s.hy, snapAngle(s.upper));
  }
  for (const [id, c] of each(def.chains)) {
    if (!live(rig, id)) continue;
    const o = rig.chains[id], b = blockAt(rig, c.on), links = [];
    let x = b.x + (c.at ? c.at[0] : 0), y = b.y - b.z - (c.at ? c.at[1] : 0);
    for (let i = 0; i < c.n; i++) {
      if (!live(rig, `${id}:${i}`)) break; // (this link and all after it are off)
      const w = c.wave || {}, a = o.angs[i] + (w.deg || 0) * o.wave * RAD * Math.sin(Math.PI * 2 * (rig.clock / (w.every || 2) - i * (w.lag ?? 0.15)));
      const up = o.up[0] + (o.up[1] - o.up[0]) * (c.n > 1 ? i / (c.n - 1) : 0);
      links.push({ part: i === c.n - 1 && c.tip ? c.tip : c.part, id, flip: !!c.flip, link: i, x, y: y - up, ang: snapAngle(a), state: partState(rig, `${id}:${i}`) === "whole" ? partState(rig, id) : partState(rig, `${id}:${i}`) });
      x += Math.cos(a) * c.len; y += Math.sin(a) * c.len;
    }
    for (const it of links.reverse()) put(c.front ? 45 : 20, it); // (the tip first: each link lies over the next)
  }
  let z = rig.lift, i = 0;
  for (const b of def.stack || []) {
    if (!live(rig, b.id)) continue;
    const o = rig.blocks[b.id], at = blockAt(rig, b.id), order = 30 + i++ * 0.1;
    z += o.z + b.h;
    put(order, { part: b.part, id: b.id, block: b.id, x: at.x, y: at.y - at.z, state: partState(rig, b.id) });
    for (const [id, p] of each(def.plates)) if (p.on === b.id && live(rig, id)) {
      const v = rig.plates[id], open = p.open || [0, 0];
      put(order + 0.05, { part: p.part, id, plate: id, x: at.x + p.at[0] + open[0] * v, y: at.y - at.z - p.at[1] - open[1] * v, ang: p.turn ? snapAngle(p.turn * v * RAD) : 0, frame: p.frames ? R(v * (p.frames - 1)) : 0, flip: !!p.flip, state: partState(rig, id) });
    }
  }
  rig.top = z;
  for (const [id, d] of each(def.free)) if (live(rig, id)) {
    const f = rig.free[id], bob = d.bob ? Math.sin(((rig.clock / d.bob.every) + (d.bob.at || 0)) * Math.PI * 2) * d.bob.by : 0;
    put(d.front === false ? 15 : 50, { part: d.part, id, free: id, x: f.x, y: f.y - f.z - bob, gx: f.x, gy: f.y, ang: snapAngle(f.ang), frame: f.frame, flip: !!d.flip, state: partState(rig, id) });
    rig.top = Math.max(rig.top, rig.y - f.y + f.z);
  }
  for (const [id, s] of each(def.smoke)) if (live(rig, id)) {
    const b = blockAt(rig, s.on), n = s.n || 6, life = s.life || 1.5;
    for (let j = 0; j < n; j++) {
      const c = rig.clock / life + j / n, age = c - Math.floor(c), turn = Math.floor(c) * n + j;
      if (rig.rand(turn * 3) >= rig.smoke[id]) continue; // (thinner smoke: fewer puffs, not fainter ones)
      const side = (rig.rand(turn * 3 + 1) - 0.5) * 2, wide = (s.spread || 10) * (0.4 + 0.6 * age);
      put(s.front ? 60 : 5, { part: s.part, id, smoke: j, x: b.x + (s.at ? s.at[0] : 0) + side * wide - rig.vx * age * life * 0.6, y: b.y - b.z - (s.at ? s.at[1] : 0) - (s.rise ?? 30) * age * (0.7 + 0.6 * rig.rand(turn * 3 + 2)) - rig.vy * age * life * 0.6, frame: Math.min((s.frames || 1) - 1, Math.floor(age * (s.frames || 1))), age, state: "whole" });
    }
  }
  return out.sort((a, b) => a.order - b.order || a.n - b.n);
}
/** The angles each turning part is really used at, gathered over a clip or a whole fight: what to ask the artist for.
 * `seen` = { part: Set of degrees }, a mirrored limb counted as its right-hand self. */
export function noteAngles(seen, items) {
  for (const it of items) if (it.limb || it.link != null || it.ang) { let a = it.flip ? 180 - it.ang : it.ang; if (a > 180) a -= 360; (seen[it.part] || (seen[it.part] = new Set())).add(a); }
  return seen;
}
