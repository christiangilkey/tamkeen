// The Alicanto's body (prototype "adv_minibosses") on the shared parts-and-joints system (bossrig.js), with STAND-IN
// parts painted by code until the art chat's are in (adventure-big-art-brief.md). No screen code. Its fight is in
// advminiboss.js. A tall running bird: two long legs, a neck that reaches to the ground, two wings and three tail plumes of
// loose links, so it can droop, flare and drag. Its metal shines by how much it has eaten: `glow` 0 (dark) to 3.
import { LINE, outline, picture, put } from "./advboss-paint.js";

const leg = (side) => ({ side, back: true, pair: side < 0 ? "a" : "b", block: "body", hip: [side * 6, 4], home: [side * 8, 2], upper: "thigh", lower: "shank", foot: "claw", l1: 12, l2: 17, ankle: 2, limits: { upper: [15, 120], lower: [45, 135] } });
const wing = (side) => ({ on: "body", at: [side * 13, 19], n: 3, part: "wing", tip: "wing_tip", len: 9, ang: side > 0 ? 62 : 118, curl: side * 14, rate: 16, front: true, flip: side < 0 });
const plume = (ang, at) => ({ on: "body", at, n: 4, part: "plume", tip: "plume_tip", len: 9, ang, rate: 7, wave: { deg: 8, every: 2.6, lag: 0.12 }, front: false, flip: ang < -90 });
const wings = (r, curl = 0, rate = 16) => ({ wr: { ang: r, curl, rate }, wl: { ang: 180 - r, curl: -curl, rate } });
const tail = (a, spread, rate = 7) => ({ t0: { ang: a - spread, rate }, t1: { ang: a - spread * 0.45, rate }, t2: { ang: a + spread, rate } }); // (the middle plume off to one side: straight up it sat on the head like a hat)

export const ALICANTO_RIG = {
  id: "alicanto",
  stack: [{ id: "body", part: "body", h: 22, lag: 0.02, sway: 1 }],
  limbs: { ll: leg(-1), lr: leg(1) },
  chains: {
    wl: wing(-1), wr: wing(1), t0: plume(-118, [-4, 12]), t1: plume(-103, [-1, 14]), t2: plume(-62, [4, 12]),
    neck: { on: "body", at: [0, 19], n: 4, part: "neck", tip: "head", len: 7, ang: -90, rate: 13, wave: { deg: 5, every: 1.9, lag: 0.1 }, front: true }, // (last: over the wings)
  },
  lift: 21, stride: 11, swing: 0.13, step: 9, pace: 0.34, leap: 90,
  poses: {
    stand: () => ({ chains: tail(-90, 28) }),
    /** Head down in its gold: neck over and to the ground, tail up behind it. */
    eat: (rig, { calm }) => { const peck = calm ? 0 : Math.max(0, Math.sin(rig.clock * 7)) * 5; return { lift: 15, rate: 8, chains: { ...tail(-90, 34), ...wings(70, 16), neck: { ang: -24 + peck, curl: 34, rate: 11 } } }; },
    /** To its food, wings out. */
    run: (rig) => ({ lift: 19, rate: 12, lean: [Math.sign(rig.vx) * 4, 0], chains: { ...tail(90 + Math.sign(rig.vx || 1) * 72, 9, 9), ...wings(-14, 8), neck: { ang: rig.vx < 0 ? -140 : -40, rate: 14 } } }),
    /** Full: belly low, everything trailing on the ground. */
    drag: () => ({ lift: 7, rate: 6, chains: { ...tail(90, 58, 6), ...wings(80, 6, 7), neck: { ang: -78, curl: 9, rate: 6, wave: 1.6 } } }),
    dash: (rig, { t = 0, at = 0.8, dir = 1 }) => (t < at
      ? { lift: 11, rate: 9, lean: [-dir * 6, 0], chains: { ...tail(-90, 20), ...wings(-55, -6), neck: { ang: dir > 0 ? 8 : 172, rate: 10 } } }
      : { lift: 17, rate: 30, lean: [dir * 9, 0], chains: { ...tail(dir > 0 ? 180 : 0, 9, 18), ...wings(-8, 6, 28), neck: { ang: dir > 0 ? 4 : 176, rate: 26 } } }),
    beat: (rig, { t = 0, at = 0.8 }) => (t < at
      ? { lift: 28, rate: 10, chains: { ...tail(-90, 40), ...wings(-72, -10, 10), neck: { ang: -90 } } }
      : { lift: 18, rate: 28, chains: { ...tail(-90, 52), ...wings(48, 22, 34), neck: { ang: -90 } } }),
    spit: (rig, { t = 0, at = 0.8 }) => (t < at
      ? { lift: 9, rate: 9, chains: { ...tail(90, 58), ...wings(66, 8), neck: { ang: -60, curl: -14, rate: 9 } } }
      : { lift: 15, rate: 26, chains: { ...tail(90, 50), ...wings(20, 8, 24), neck: { ang: -90, rate: 30 } } }),
    fall: () => ({ lift: 4, rate: 9, chains: { ...tail(90, 62), ...wings(86, 2), neck: { ang: 20, curl: 24 } } }),
  },
};

/** Its metal, dark to bright, by how much it has eaten (Resurrect 64). */
const METAL = [["#3e3546", "#625565", "#966c6c", "#ab947a"], ["#4c3e24", "#9e4539", "#e6904e", "#f9c22b"], ["#9e4539", "#cd683d", "#f79617", "#f9c22b"], ["#cd683d", "#f79617", "#f9c22b", "#fbff86"]];
const noise = (x, y, s) => (((Math.imul(x * 73856093 ^ y * 19349663 ^ s * 83492791, 1274126177) >>> 0) % 1000) / 1000);
/** One feathered piece at `ang` degrees: `shape` its half widths along it, a dark quill, barbs across, lit from the top left. */
function vane({ shape, quill = true, seed = 1 }, ang, m) {
  const R = Math.ceil(Math.max(...shape.map(([u, v]) => Math.hypot(u, v)))) + 2, p = picture(R * 2 + 1, R * 2 + 1, R, R), a = (ang * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const half = (u) => { for (let i = 1; i < shape.length; i++) if (u >= shape[i - 1][0] && u <= shape[i][0]) { const [u0, h0] = shape[i - 1], [u1, h1] = shape[i]; return h0 + ((h1 - h0) * (u - u0)) / (u1 - u0); } return -1; };
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const dx = x - R, dy = y - R, u = dx * c + dy * s, v = -dx * s + dy * c, h = half(u);
    if (h < 0 || Math.abs(v) > h) continue;
    const up = -(-s * v * 0.7 + c * v), rim = h - Math.abs(v) < 1.2;
    let k = up > h * 0.25 ? 2 : 1;
    if (rim) k += up > 0 ? 1 : -1;
    if (quill && Math.abs(v) < 0.6) k = 0; else if ((Math.floor(u * 0.9 + Math.abs(v) * 0.8) % 4) === 0) k -= 1;
    if (noise(x, y, seed) > 0.9) k += 1;
    put(p, x, y, m[Math.max(0, Math.min(3, k))]);
  }
  outline(p);
  return p;
}
const VANES = {
  thigh: { shape: [[-4, 3], [0, 5], [7, 4], [12, 2]], quill: false, seed: 3 }, shank: { shape: [[-1, 1.4], [16, 1.1], [18, 1]], quill: false, seed: 5 },
  neck: { shape: [[-3, 2.6], [0, 3.2], [7, 3], [9, 2]], quill: false, seed: 7 },
  wing: { shape: [[-3, 3], [2, 6], [9, 7], [13, 4], [15, 0.5]], seed: 11 }, wing_tip: { shape: [[-3, 4], [4, 6], [12, 4], [19, 0.5]], seed: 13 },
  plume: { shape: [[-3, 1.6], [4, 2.6], [10, 2.6], [12, 1]], seed: 17 }, plume_tip: { shape: [[-3, 2], [4, 3], [9, 6], [14, 5], [18, 0.5]], seed: 19 },
};
function round(w, h, m, seed) { // the body: a full oval of overlapping feather scales
  const p = picture(w + 2, h + 2, (w + 2) >> 1, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = (x + 0.5) / w * 2 - 1, ny = (y + 0.5) / h * 2 - 1, narrow = 1 - Math.max(0, ny) * 0.18;
    if ((nx / narrow) ** 2 + ny ** 2 > 1) continue;
    const scale = (Math.floor(y / 4) % 2 ? x + 3 : x) % 6, edge = y % 4 === 3 && scale > 0 && scale < 5;
    let k = -nx * 0.7 - ny > 0.45 ? 3 : -nx * 0.7 - ny > -0.35 ? 2 : 1;
    if (edge) k -= 1;
    if (noise(x, y, seed) > 0.92) k += 1;
    put(p, x + 1, y + 1, m[Math.max(0, Math.min(3, k))]);
  }
  outline(p);
  return p;
}
/** The head: a small crest, a heavy hooked beak, one round eye each side it can see. `turn`: which way it looks. */
function head(turn, m, lit, ang) {
  const p = picture(25, 21, 12, 14), down = ang > 20 && ang < 160;
  const oval = (cx, cy, rx, ry, f) => { for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) put(p, x, y, f(x, y)); };
  oval(12, 10, 5.4, 5.4, (x, y) => m[x + y < 19 ? 3 : x + y < 25 ? 2 : 1]);
  for (const [dx, dy] of [[-1, 0], [0, -1], [2, -1]]) for (let i = 0; i < 4; i++) put(p, 12 + dx * 2 - turn * i, 4 + dy - i + 1, m[i > 2 ? 3 : 1]);
  const bx = 12 + turn * 5, by = down ? 14 : 11;
  for (let i = 0; i < 7; i++) { const w = i < 3 ? 3 : i < 5 ? 2 : 1; for (let j = 0; j < w; j++) if (turn) put(p, bx + turn * i, by - 1 + j + (i > 3 ? i - 3 : 0), i < 2 ? "#694f62" : "#45293f"); else put(p, 11 + j - (w === 1 ? -1 : 0), 11 + i, i < 2 ? "#694f62" : "#45293f"); }
  for (const s of turn ? [turn] : [-1, 1]) { const ex = 12 + (turn ? turn * 2 : s * 3) - 1; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) put(p, ex + i, 8 + j, LINE); put(p, ex + 1, 9, lit ? "#ffffff" : "#c7dcd0"); }
  outline(p);
  return p;
}
function claw(m) { const p = picture(15, 7, 7, 2); for (const [x0, dx] of [[7, -1], [7, 0], [7, 1]]) for (let i = 0; i < 5; i++) { put(p, x0 + dx * i, 1 + Math.min(4, i), m[1]); put(p, x0 + dx * i + 1, 1 + Math.min(4, i), m[2]); } outline(p); return p; }
const MADE = new Map();
/** The picture for one item of solveRig. `o`: { turn: -1|0|1, glow: 0-3 }. */
export function alicantoPicture(it, o = {}) {
  const g = Math.max(0, Math.min(3, o.glow | 0)), back = it.id && it.id[0] === "t" && !!it.link, key = `${it.part}|${it.ang}|${g}|${it.part === "head" ? o.turn || 0 : 0}|${back ? 1 : 0}`;
  let p = MADE.get(key);
  if (!p) {
    const m = METAL[g];
    p = it.part === "body" ? round(30, 25, m, 23) : it.part === "head" ? head(o.turn || 0, m, g > 0, it.ang) : it.part === "claw" ? claw(METAL[0]) : vane(VANES[it.part], it.ang, it.part === "shank" ? METAL[0] : m);
    MADE.set(key, p);
  }
  return p;
}
/** A lump of gold standing out of the ground (`eaten`: only the broken rock it sat in), and flecks it dropped. */
export function goldLump(eaten) {
  const key = "lump" + (eaten ? 1 : 0);
  let p = MADE.get(key);
  if (!p) {
    p = picture(24, 18, 12, 15);
    const rows = eaten ? [[7, 9], [5, 13], [3, 17], [2, 19], [2, 19], [3, 17]] : [[9, 5], [7, 9], [6, 11], [5, 13], [4, 15], [4, 15], [3, 17], [3, 18], [2, 19], [2, 19], [3, 17]];
    const top = 15 - rows.length, m = METAL[3], r = ["#6e2727", "#9e4539", "#cd683d"];
    rows.forEach(([l, w], j) => { for (let i = 0; i < w; i++) { const x = l + i, y = top + j, rock = j > rows.length - 5 || eaten; put(p, x, y, rock ? r[i < 3 ? 2 : i > w - 4 ? 0 : 1] : m[i + j < 5 ? 3 : i > w - 4 ? 0 : (i + j) % 5 === 0 ? 1 : 2]); } });
    if (eaten) for (const [x, y] of [[8, 10], [13, 11], [16, 13]]) put(p, x, y, m[2]);
    outline(p);
    MADE.set(key, p);
  }
  return p;
}
