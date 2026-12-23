// Bosses built from separate parts with joints that bend (prototype "adv_bosses_new"; the owner, 2026-12-23: "it has
// segmented limbs, so it like moves around in a different way ... there's like animations moving them and stuff").
// This file is the parts-and-joints system any boss can use. No screen code, no game rules: advboss-witness.js is the
// first boss made with it, advboss-draw.js puts it on the canvas.
//
// In plain words. A boss is a STACK of blocks (hips, chest, head...) and LIMBS. A limb is two bones and a foot: the hip
// is fixed to a block, the foot stands on the ground, and the knee between them is worked out, so a limb can never come
// apart. A foot that is planted does not move while the body walks over it; when the body has gone too far, that foot
// lifts, swings over and comes down again, never at the same moment as its neighbours, so it always stands on something.
// A POSE says where the body, the blocks and any foot should be; the rig moves toward it smoothly, so poses blend.
//
//   const rig = newRig(def, { x, y })
//   stepRig(rig, { x, y, pose, t, target, limb, calm }, dt) -> events [{kind: "foot", limb, x, y, hard}]
//   solveRig(rig) -> [{ part, limb, x, y, ang, state, flip, back }]  back to front, whole pixels, for the drawing
//
// def: {
//   stack:  [{ id, part, h, lag, sway }]    bottom to top; `h` its height in px, `lag` how far it trails the walk (s),
//                                           `sway` how far it rocks with each step (px)
//   limbs:  { id: { side: -1|1, back: bool, block, hip: [x, z], home: [x, y], upper, lower, foot, l1, l2, ankle, pair } }
//             hip: from the middle of its block's underside; home: where the foot stands, from the body's own spot
//             pair: limbs of one pair may step together
//   lift, stride, swing, step               how high it stands, how far a foot lags before it steps (px), a step's time
//                                           (s), and how high the foot lifts (px)
//   poses:  { name: (rig, inp) => { lift, spread, lean: [x, y], blocks: { id: [x, z] }, feet: { limb: [x, y, z] }, fold: { limb: 0-1 }, rate, footRate } }
//             feet: world px; a foot named here leaves the walk and goes there. fold: 1 lies the
//             limb flat against the stack's side (a statue). rate: how fast it gets there (1/s)
// }
// Turning parts: a turned pixel picture gets ugly, so a part is drawn (or painted) at set angles, ANGLE_STEP apart, and
// the nearest one is used at a whole pixel. Tried against free turning at phone size: see the notes, adventure-big-foes.md.

/** Degrees between a turning part's drawn angles. */
export const ANGLE_STEP = 15;
const RAD = Math.PI / 180;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** The nearest drawn angle, in degrees (-165 to 180). */
export const snapAngle = (rad) => { let d = Math.round(rad / RAD / ANGLE_STEP) * ANGLE_STEP; while (d <= -180) d += 360; while (d > 180) d -= 360; return d === 0 ? 0 : d; };

export function newRig(def, { x = 0, y = 0, pose = null } = {}) {
  const rig = { def, x, y, vx: 0, vy: 0, clock: 0, lift: def.lift || 0, lean: [0, 0], pose, spread: 1, blocks: {}, limbs: {}, gone: new Set() };
  for (const b of def.stack) rig.blocks[b.id] = { x: 0, z: 0 };
  for (const [id, l] of Object.entries(def.limbs)) rig.limbs[id] = { x: x + l.home[0], y: y + l.home[1], z: 0, step: null, held: false, fold: 0, state: "whole" };
  if (pose) { // (already in its pose: a statue does not settle into being a statue)
    const w = def.poses[pose](rig, {}) || {};
    rig.lift = w.lift ?? rig.lift; rig.spread = w.spread ?? 1; if (w.lean) rig.lean = [...w.lean];
    for (const [id, p] of Object.entries(w.feet || {})) Object.assign(rig.limbs[id], { x: p[0], y: p[1], z: p[2] || 0, held: true });
    for (const [id, k] of Object.entries(w.fold || {})) rig.limbs[id].fold = k;
    for (const [id, p] of Object.entries(w.blocks || {})) Object.assign(rig.blocks[id], { x: p[0], z: p[1] });
  }
  return rig;
}
/** A limb as it wears: "whole", "cracked", "loose" (it hangs, about to come off) or "gone" (nothing below the hip). */
export function setLimb(rig, id, state) { const l = rig.limbs[id]; if (l) { l.state = state; if (state === "gone") { l.step = null; l.held = false; } } }
const live = (rig, id) => rig.limbs[id].state !== "gone";

/** Where a limb's hip is now: {x, y (its depth on the ground), z}. */
export function hipOf(rig, id) {
  const l = rig.def.limbs[id];
  let z = rig.lift;
  for (const b of rig.def.stack) {
    if (rig.gone.has(b.id)) continue;
    z += rig.blocks[b.id].z;
    if (b.id === l.block) return { x: rig.x + rig.lean[0] + rig.blocks[b.id].x + l.hip[0], y: rig.y + rig.lean[1], z: z + l.hip[1] };
    z += b.h;
  }
  return { x: rig.x, y: rig.y, z };
}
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
  const nx = hx + Math.cos(upper) * l.l1, ny = hy + Math.sin(upper) * l.l1;
  return { hx, hy, kx: nx, ky: ny, ax: nx + Math.cos(lower) * l.l2, ay: ny + Math.sin(lower) * l.l2, upper, lower, short: want > l.l1 + l.l2 };
}

const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const toward = (from, to, k) => from + (to - from) * k;
export function stepRig(rig, inp = {}, dt = 1 / 60) {
  const def = rig.def, events = [], h = clamp(dt, 0, 0.1);
  if (h <= 0) return events;
  rig.clock += h;
  const px = rig.x, py = rig.y;
  if (inp.x != null) { rig.x = inp.x; rig.y = inp.y; }
  const far = Math.hypot(rig.x - px, rig.y - py), thrown = far > (def.leap || 60);
  if (thrown) for (const f of Object.values(rig.limbs)) Object.assign(f, { x: f.x + rig.x - px, y: f.y + rig.y - py, step: null }); // (set down elsewhere: its feet go with it)
  const sm = 1 - Math.exp(-h * 8);
  rig.vx = toward(rig.vx, thrown ? 0 : (rig.x - px) / h, sm); rig.vy = toward(rig.vy, thrown ? 0 : (rig.y - py) / h, sm);
  if (inp.pose) rig.pose = inp.pose;
  const pose = def.poses[rig.pose] || def.poses.stand, want = (pose && pose(rig, inp)) || {};
  const k = 1 - Math.exp(-h * (want.rate || 9));
  rig.lift = toward(rig.lift, want.lift ?? def.lift, k);
  const lean = want.lean || [0, 0];
  rig.lean[0] = toward(rig.lean[0], lean[0], k); rig.lean[1] = toward(rig.lean[1], lean[1], k);
  rig.spread = toward(rig.spread, want.spread ?? 1, k);
  // the blocks: each a little later than the one under it as it walks, so the stack sways like loose stones
  const walk = inp.calm ? 0 : clamp(Math.hypot(rig.vx, rig.vy) / 40, 0, 1);
  def.stack.forEach((b, n) => {
    const o = rig.blocks[b.id], w = (want.blocks && want.blocks[b.id]) || [0, 0];
    const sway = clamp(-rig.vx * (b.lag || 0), -6, 6) + walk * Math.sin(rig.clock * (Math.PI / (def.swing || 0.2)) * 0.5 - n * 0.7) * (b.sway || 0);
    o.x = toward(o.x, w[0] + sway, k); o.z = toward(o.z, w[1], k);
  });
  // the feet
  const ids = Object.keys(def.limbs).filter((id) => live(rig, id)), stride = def.stride || 16;
  for (const id of ids) {
    const l = def.limbs[id], f = rig.limbs[id], fold = (want.fold && want.fold[id]) || 0;
    f.fold = Math.abs(f.fold - fold) < 0.01 ? fold : toward(f.fold, fold, 1 - Math.exp(-h * (want.footRate || 14)));
    const hold = want.feet && want.feet[id];
    if (hold) { // a pose has this foot: raised, planted on its mark, dragged round
      const kf = 1 - Math.exp(-h * (want.footRate || 14)), was = f.z;
      f.step = null; f.held = true;
      f.x = toward(f.x, hold[0], kf); f.y = toward(f.y, hold[1], kf); f.z = Math.max(0, toward(f.z, hold[2] || 0, kf));
      if (was > 5 && f.z <= 5 && !(hold[2] > 5)) events.push({ kind: "foot", limb: id, x: f.x, y: f.y, hard: true });
      continue;
    }
    if (f.held) { f.held = false; if (f.z > 1) f.step = { x0: f.x, y0: f.y, z0: f.z, t: 0.5 }; } // (let go in the air: it comes down as the end of a step)
    const hx = rig.x + rig.lean[0] * 0.4 + l.home[0] * rig.spread + rig.vx * 0.1, hy = rig.y + l.home[1] * rig.spread + rig.vy * 0.1;
    if (f.step) {
      const s = f.step;
      s.t = Math.min(1, s.t + h / (def.swing || 0.2));
      const e = s.t * s.t * (3 - 2 * s.t);
      f.x = s.x0 + (hx - s.x0) * e; f.y = s.y0 + (hy - s.y0) * e;
      f.z = Math.sin(Math.PI * s.t) * (def.step || 12) + (s.z0 || 0) * (1 - e);
      if (s.t >= 1) { f.step = null; f.z = 0; events.push({ kind: "foot", limb: id, x: f.x, y: f.y, hard: false }); }
      continue;
    }
    const off = Math.hypot(f.x - hx, f.y - hy);
    const busy = ids.some((o) => o !== id && rig.limbs[o].step && def.limbs[o].pair !== l.pair);
    if ((off > stride && !busy) || off > stride * 2.6 || (off > 4 && !busy && solveLimb(rig, id).short)) f.step = { x0: f.x, y0: f.y, z0: 0, t: 0 };
  }
  return events;
}

/** Everything to draw, back to front: the limbs behind, the stack from the bottom up, the limbs in front. Whole pixels;
 * `ang` one of the drawn angles (degrees, 0 to the right, 90 down). */
export function solveRig(rig) {
  const def = rig.def, out = [], R = Math.round;
  const limb = (id) => {
    const l = def.limbs[id], f = rig.limbs[id], s = solveLimb(rig, id), flip = l.side < 0, back = !!l.back;
    const it = (part, x, y, ang) => out.push({ part, limb: id, x: R(x), y: R(y), ang, state: f.state, flip, back });
    if (f.state === "gone") { it(l.stump || l.upper, s.hx, s.hy, snapAngle(s.upper)); return; }
    it(l.lower, s.kx, s.ky, snapAngle(s.lower)); // (the shin first, then the thigh over its top: the knee's knuckle is the thigh's)
    it(l.foot, s.ax, s.ay, f.z > 6 ? (l.side < 0 ? -15 : 15) : 0);
    it(l.upper, s.hx, s.hy, snapAngle(s.upper));
  };
  const ids = Object.keys(def.limbs);
  for (const id of ids) if (def.limbs[id].back) limb(id);
  let z = rig.lift;
  for (const b of def.stack) {
    if (rig.gone.has(b.id)) continue;
    const o = rig.blocks[b.id];
    z += o.z;
    out.push({ part: b.part, block: b.id, x: R(rig.x + rig.lean[0] + o.x), y: R(rig.y + rig.lean[1] - z), ang: 0, state: "whole", flip: false, back: false });
    z += b.h;
  }
  rig.top = z;
  for (const id of ids) if (!def.limbs[id].back) limb(id);
  return out;
}
/** The angles each turning part was drawn at, as on the right-hand side (for the art brief: which an artist must draw). */
export function noteAngles(seen, items) {
  for (const it of items) if (it.limb) (seen[it.part] || (seen[it.part] = new Set())).add(it.flip ? snapAngle(Math.PI - it.ang * RAD) : it.ang);
  return seen;
}
