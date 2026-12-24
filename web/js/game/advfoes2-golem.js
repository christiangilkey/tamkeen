// The Cliff golem's and its Chips' bodies (prototype "adv_foes_new"), on the bosses' parts-and-joints system
// (bossrig.js), with STAND-IN parts painted by code until the art chat's are in (adventure-big-art-brief.md). No screen
// code. The fight is in advfoes2.js.
import { stone, picture, put, box, outline, ROCK, LINE, FOG } from "./advboss-paint.js";

const arm = (side) => ({ side, back: false, pair: side < 0 ? "a" : "b", block: "body", hip: [side * 15, 15], home: [side * 21, 7], upper: "golem_upper", lower: "golem_lower", foot: "golem_fist", stump: "golem_stump", l1: 15, l2: 15, ankle: 5, limits: { upper: [-105, 105], lower: [-30, 165] } });
const leg = (side) => ({ side, back: true, pair: side < 0 ? "b" : "a", block: "body", hip: [side * 8, 2], home: [side * 9, 1], upper: "golem_leg", lower: "golem_leg", foot: "golem_foot", stump: "golem_stump", l1: 5, l2: 6, ankle: 3, limits: { upper: [15, 120], lower: [15, 120] } });
const fists = (rig, dx, dy, z) => Object.fromEntries(["l", "r"].filter((id) => rig.limbs[id].state !== "gone").map((id) => [id, [rig.x + (id === "l" ? -dx : dx), rig.y + dy, z]]));
const sw = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

export const GOLEM_RIG = {
  id: "cliff_golem",
  stack: [{ id: "body", part: "golem_body", h: 21, lag: 0.01, sway: 0.8 }, { id: "head", part: "golem_head", h: 11, lag: 0.05, sway: 1.2 }],
  limbs: { ll: leg(-1), lr: leg(1), l: arm(-1), r: arm(1) },
  lift: 9, stride: 9, swing: 0.2, step: 7, leap: 60,
  poses: {
    /** A heap of stones at the foot of the cliff: head sunk in, fists drawn in front. */
    boulder: (rig) => ({ lift: 0, rate: 6, footRate: 7, blocks: { head: [0, -9] }, feet: { ...fists(rig, 11, 7, 0), ll: [rig.x - 6, rig.y, 0], lr: [rig.x + 6, rig.y, 0] } }),
    wake: (rig, { t = 0 }) => ({ lift: 9 * sw(t, 0.4, 0.9), rate: 14, footRate: 16, blocks: { head: [0, -9 * (1 - sw(t, 0.05, 0.4))] }, feet: fists(rig, 11 + 11 * sw(t, 0.3, 0.7), 7, 8 * Math.sin(Math.PI * sw(t, 0.3, 0.7))) }),
    stand: () => ({}),
    fist: (rig, { t = 0, at = 0.8, target, limb = "r" }) => {
      const s = limb === "l" ? -1 : 1, a = target ? Math.atan2(target.y - rig.y, target.x - rig.x) : Math.PI / 2, up = t < at;
      return { lift: up ? 12 : 6, lean: up ? [-Math.cos(a) * 4, -1] : [Math.cos(a) * 6, 2], rate: up ? 9 : 26, footRate: up ? 11 : 36, feet: { [limb]: up ? [rig.x + s * 20, rig.y - 2, 40 * sw(t, 0, at * 0.5)] : [rig.x + Math.cos(a) * 26, rig.y + Math.sin(a) * 20 + 3, 0] } };
    },
    throw: (rig, { t = 0, at = 0.8, target, limb = "r" }) => {
      const s = limb === "l" ? -1 : 1, up = t < at, a = target ? Math.atan2(target.y - rig.y, target.x - rig.x) : 0, other = limb === "l" ? "r" : "l", pull = t < at * 0.4;
      const feet = { [limb]: up ? [rig.x + s * (pull ? 14 : 22), rig.y + 2, pull ? 18 : 44] : [rig.x + Math.cos(a) * 28, rig.y + Math.sin(a) * 18, 18] };
      if (up && pull && rig.limbs[other].state !== "gone") feet[other] = [rig.x + s * 10, rig.y + 4, 20]; // (the other hand takes hold of it)
      return { lift: up ? 11 : 8, lean: up ? [-Math.cos(a) * 5, 0] : [Math.cos(a) * 7, 2], rate: up ? 8 : 24, footRate: up ? 12 : 34, feet };
    },
    drop: (rig, { t = 0, at = 0.8, calm }) => { const up = t < at, k = sw(t, at * 0.45, at * 0.8); return { lift: up ? 5 + 26 * k * (calm ? 0.6 : 1) : 0, rate: up ? 9 : 34, feet: up && k > 0.3 ? { ll: [rig.x - 9, rig.y, 24 * k], lr: [rig.x + 9, rig.y, 24 * k] } : {}, footRate: 24 }; },
    fall: (rig) => ({ lift: 0, rate: 12, footRate: 12, blocks: { head: [7, -13] }, feet: fists(rig, 25, 8, 0) }),
  },
};
/** A Chip: a lump of the golem that got up: one block and two stubby feet. */
export const CHIP_RIG = {
  id: "golem_chip",
  stack: [{ id: "body", part: "chip_body", h: 13, sway: 1 }],
  limbs: { ll: { ...leg(-1), hip: [-5, 2], home: [-6, 1], l1: 4, l2: 5 }, lr: { ...leg(1), hip: [5, 2], home: [6, 1], l1: 4, l2: 5 } },
  lift: 7, stride: 7, swing: 0.13, step: 6, leap: 80,
  poses: { stand: () => ({}), fist: (rig, { t = 0, at = 0.8 }) => ({ lift: t < at ? 3 : 10, rate: 14 }), fall: () => ({ lift: 0, rate: 14 }) },
};

const SPECS = {
  golem_upper: { len: 15, seed: 61, shape: [[-6, 4], [-3, 7], [3, 7], [10, 6], [15, 6], [18, 3]], marks: [] },
  golem_lower: { len: 15, seed: 67, shape: [[-5, 4], [-2, 6], [6, 6], [13, 8], [17, 6]], marks: [] },
  golem_leg: { len: 6, seed: 71, shape: [[-3, 3], [0, 4], [6, 4], [8, 3]], marks: [] },
  golem_stump: { len: 5, seed: 61, shape: [[-6, 4], [-3, 6], [2, 5], [5, 3]], marks: [] },
};
/** A lump of rock from its outline: rows of [left, width], top first; lit from the top left, flecked, a flat shelf on
 * top and one long crack where the cut was made. */
export function lump(rows, { seed = 0, joint, cracks = [], after = null }) {
  const h = rows.length + 2, w = Math.max(...rows.map(([l, n]) => l + n)) + 2, p = picture(w, h, joint, h - 2), at = (x, y) => { const r = rows[y - 1]; return !!r && x - 1 >= r[0] && x - 1 < r[0] + r[1]; };
  const n = (x, y) => { let k = (Math.imul(x * 73856093 ^ y * 19349663 ^ seed * 83492791, 1274126177) >>> 0) / 4294967296; return k; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) {
    let k = y < 4 ? 4 : y < 7 ? 3 : 2;
    if (!at(x - 1, y) || !at(x, y - 1)) k += 1; else if (!at(x + 1, y) || !at(x, y + 1)) k -= 2; else if (!at(x + 3, y + 2)) k -= 1;
    const r = n(x, y); if (r < 0.17) k -= 1; else if (r > 0.86) k += 1;
    put(p, x, y, ROCK[Math.max(0, Math.min(5, k))]);
  }
  for (const [x, y, dx, dy, m] of cracks) for (let i = 0; i < m; i++) { const X = Math.round(x + dx * i + (i % 3 === 1 ? 1 : 0)), Y = Math.round(y + dy * i); if (at(X, Y)) { put(p, X, Y, ROCK[0]); if (at(X + 1, Y)) put(p, X + 1, Y, ROCK[4]); } }
  if (after) after(p);
  outline(p);
  return p;
}
const eyes = (p, x, y, gap, lit) => { for (const s of [0, gap]) { box(p, x + s, y, 4, 3, LINE); if (lit) { box(p, x + s + 1, y + 1, 2, 1, FOG[2]); put(p, x + s + 1, y + 1, FOG[3]); } } };
const LUMPS = {
  golem_body: () => lump([[9, 17], [6, 24], [4, 29], [2, 33], [1, 35], [0, 37], [0, 38], [0, 38], [0, 38], [1, 37], [1, 37], [2, 35], [2, 35], [3, 33], [3, 33], [4, 31], [4, 30], [5, 29], [6, 27], [7, 25], [8, 22], [10, 18], [12, 13]], { seed: 5, joint: 20, cracks: [[10, 6, 0.5, 1, 9], [27, 9, -0.6, 1, 8], [14, 16, 1, 0.2, 9]] }),
  golem_head: (o) => lump([[5, 9], [3, 14], [1, 18], [0, 20], [0, 21], [0, 21], [0, 21], [1, 20], [1, 19], [2, 18], [3, 15], [5, 11]], { seed: 9, joint: 11, cracks: [[15, 2, 0, 1, 4]], after: (p) => { box(p, 3, 5, 17, 1, ROCK[5]); eyes(p, 5 + (o.turn || 0), 6, 8, o.lit); } }),
  chip_body: (o) => lump([[5, 8], [3, 13], [1, 17], [0, 19], [0, 20], [0, 20], [0, 20], [1, 19], [1, 18], [2, 17], [2, 16], [3, 14], [5, 11], [7, 7]], { seed: 13, joint: 11, cracks: [[14, 3, -0.4, 1, 6]], after: (p) => eyes(p, 5 + (o.turn || 0), 6, 7, o.lit) }),
  golem_fist: () => lump([[3, 11], [1, 15], [0, 17], [0, 18], [0, 18], [0, 18], [0, 18], [1, 17], [1, 16], [2, 14], [4, 9]], { seed: 17, joint: 9, cracks: [[6, 6, 0, 1, 5], [11, 6, 0, 1, 5]] }),
  golem_foot: () => lump([[1, 9], [0, 11], [0, 12], [0, 12], [1, 10]], { seed: 19, joint: 6 }),
};
const FIST_UP = 7; // the fist's own joint: its wrist, this far above its underside
const MADE = new Map();
/** The picture for one item of solveRig. `o`: { turn: -1|0|1, lit } for the head. */
export function golemPicture(it, o = {}) {
  const L = LUMPS[it.part], key = L ? `${it.part}|${o.turn || 0}|${o.lit ? 1 : 0}` : `${it.part}|${it.ang}|${it.back ? 1 : 0}|${it.flip ? 1 : 0}`;
  let p = MADE.get(key);
  if (!p) {
    p = L ? L(o) : stone(SPECS[it.part], it.ang, "whole", { flip: it.flip, tone: it.back ? -1 : 0 });
    if (it.part === "golem_fist") p.py -= FIST_UP; else if (it.part === "golem_foot") p.py -= 3;
    MADE.set(key, p);
  }
  return p;
}
/** An arm lying on the ground after a throw: the fist and a length of arm. */
export function armOnGround() {
  let p = MADE.get("arm");
  if (!p) { p = lump([[3, 12], [1, 17], [0, 24], [0, 30], [0, 32], [0, 33], [0, 33], [1, 32], [2, 29], [4, 11]], { seed: 23, joint: 17, cracks: [[6, 5, 0, 1, 4], [11, 5, 0, 1, 4], [19, 3, 0, 1, 6]] }); MADE.set("arm", p); }
  return p;
}
