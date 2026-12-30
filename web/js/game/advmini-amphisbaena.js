// The Amphisbaena's body (prototype "adv_minibosses") on the shared parts-and-joints system (bossrig.js), with STAND-IN
// parts painted by code until the art chat's are in (adventure-big-art-brief.md, M8). Its fight: advmini-amphisbaena-fight.js.
//
// A banded body coiled at its middle, a neck and a head at each end: one crested, one scarred. `show`: ang (the way the
// waking head points, degrees), end (1: the crested one wakes, -1: the scarred one), awake, dizzy.
import { stone, box, recolour, LINE, put } from "./advboss-paint.js";
import { lump } from "./advfoes2-golem.js";

const SCALE = ["#0b5e65", "#165a4c", "#239063", "#1ebc73", "#91db69", "#cddf6c"], BELLY = ["#966c6c", "#966c6c", "#ab947a", "#fbb954", "#fdcbb0", "#fdcbb0"];
const neck = (tip) => ({ on: null, at: [0, 7], n: 5, part: "link", tip, len: 9, ang: 0, curl: 0, rate: 9, wave: { deg: 10, every: 1.9, lag: 0.16 }, front: true });
/** The crested head's neck is `a`, the scarred one's `b`; the waking one is held up. */
const two = (inp, wake, sleep) => { const S = inp.show || {}, ang = S.ang || 0, A = { ...wake, ang: ang + (wake.off || 0) }, B = { ...sleep, ang: ang + 180 + (sleep.off || 0) }; return (S.end || 1) > 0 ? { a: A, b: B } : { a: B, b: A }; };
const UP = { up: [3, 20], wave: 1 }, DOWN = { up: [2, 0], wave: 0.15 };
export const AMPHISBAENA_RIG = {
  id: "amphisbaena",
  stack: [{ id: "body", part: "coil", h: 18, lag: 0.02, sway: 0 }],
  limbs: {},
  plates: { wings: { part: "wings", on: "body", at: [0, 10], open: [0, 6] } },
  chains: { a: neck("head_a"), b: neck("head_b") },
  lift: 0, stride: 9, swing: 0.2, step: 1, pace: 0.5, leap: 260,
  poses: {
    stand: (rig, inp) => ({ lift: 0, chains: two(inp, UP, DOWN), open: { wings: inp.calm ? 0.2 : 0.3 + Math.sin(rig.clock * 4) * 0.3 } }),
    rest: (rig, inp) => ({ lift: 0, rate: 5, chains: two({ show: { ang: 0, end: 1 } }, { up: [2, 0], wave: 0.2, curl: 14 }, { up: [2, 0], wave: 0.2, curl: -14 }), open: { wings: -0.4 } }),
    lunge: (rig, inp) => { const go = (inp.t || 0) >= (inp.at || 0.8); return { lift: go ? 0 : 2, chains: two(inp, go ? { up: [2, 9], wave: 0, rate: 36 } : { up: [4, 34], wave: 0.2, curl: 9, rate: 12 }, DOWN), open: { wings: go ? 1 : 0 } }; },
    coil: (rig, inp) => { const go = (inp.t || 0) >= (inp.at || 0.8), w = inp.calm ? 0 : Math.sin(rig.clock * 26) * 6; return { lift: go ? 0 : 5, lean: [go ? w : 0, 0], rate: go ? 34 : 9, chains: two(inp, { up: [4, 24], wave: 0.6, off: go ? 20 : -14 }, { up: [2, 4], wave: 0.4, off: go ? 20 : -14 }), open: { wings: 1 } }; },
    spit: (rig, inp) => { const go = (inp.t || 0) >= (inp.at || 0.8); return { lift: 1, chains: two(inp, go ? { up: [4, 22], curl: 4, rate: 30 } : { up: [5, 38], curl: -8, rate: 9 }, DOWN) }; },
    /** One head takes the other's neck: a wheel. */
    hoop: (rig, inp) => { const turn = inp.calm ? 0 : rig.clock * 300, go = (inp.t || 0) >= (inp.at || 0.8), base = go ? turn : -90 + (inp.t || 0) * 60; return { lift: 12, rate: 16, chains: { a: { ang: base, curl: 34, wave: 0, up: [14, 14], rate: 22 }, b: { ang: base + 180, curl: 34, wave: 0, up: [14, 14], rate: 22 } }, open: { wings: 0 } }; },
    /** The sleeper is up and over the coils, at the other's neck. */
    bite: (rig, inp) => { const over = inp.calm ? 1 : Math.min(1, ((inp.show || {}).biteK || 0)); return { lift: 3, chains: two(inp, { up: [2, 4], wave: 0.2, rate: 14 }, { up: [6 + over * 6, 34], curl: 30 * over, wave: 0.1, rate: 20 }), open: { wings: 1 } }; },
    swap: (rig, inp) => ({ lift: 2, chains: two(inp, { up: [3, 6], wave: 0.3, rate: 7 }, { up: [3, 16], wave: 1, rate: 12 }), open: { wings: 1 } }),
    dizzy: (rig, inp) => { const w = inp.calm ? 0 : Math.sin(rig.clock * 5) * 18; return { lift: 0, chains: two(inp, { up: [2, 7], off: w }, { up: [2, 7], off: -w }), open: { wings: -0.3 } }; },
    fall: (rig, inp) => ({ lift: 0, rate: 6, chains: two(inp, DOWN, DOWN), open: { wings: -0.6 } }),
  },
};
const LIMB = { link: { len: 9, seed: 181, shape: [[-5, 5], [0, 7], [6, 7], [12, 5]], marks: [] }, head: { len: 16, seed: 187, shape: [[-5, 5], [0, 7], [5, 10], [11, 9], [17, 7], [21, 4]], marks: [] } };
const MADE = new Map();
export function amphisbaenaPicture(it, o = {}) {
  const S = o.show || {}, a = it.part === "head_a", head = a || it.part === "head_b", up = head && (S.dizzy ? "dizzy" : S.awake && ((S.end || 1) > 0) === a ? "open" : "shut"), over = Math.abs(it.ang) > 90, key = `${it.part}|${it.ang}|${up}`;
  let p = MADE.get(key);
  if (p) return p;
  if (head || it.part === "link") {
    p = recolour(stone(head ? LIMB.head : LIMB.link, it.ang, "whole", { flip: over }), SCALE);
    const h = (it.ang * Math.PI) / 180, m = over ? -1 : 1, R = p.px, uv = (u, v) => [R + Math.cos(h) * u - Math.sin(h) * v * m, R + Math.sin(h) * u + Math.cos(h) * v * m], dot = (u, v, w, c) => { const [x, y] = uv(u, v); box(p, Math.round(x - w / 2), Math.round(y - w / 2), w, w, c); };
    const on = (u, v) => { const [x, y] = uv(u, v).map(Math.round), i = (y * p.w + x) * 4; return x >= 0 && y >= 0 && x < p.w && y < p.h && p.data[i + 3]; };
    if (!head) for (let v = -6; v <= 6; v++) for (const u of [1, 2, 7, 8]) if (on(u, v)) { const [x, y] = uv(u, v); put(p, Math.round(x), Math.round(y), v > 2 ? BELLY[3] : "#165a4c"); } // (its bands)
    if (head) {
      if (a) for (let i = 0; i < 4; i++) { dot(-2 + i * 4, -9 - (i % 2) * 3, 5, LINE); dot(-2 + i * 4, -9 - (i % 2) * 3, 3, i % 2 ? "#f79617" : "#f9c22b"); } // (the crest)
      else { for (let i = 0; i < 9; i++) dot(4 + i, -6 + i * 0.9, 1, "#fdcbb0"); } // (the scar)
      for (let u = 6; u < 20; u++) dot(u, 4, 1, LINE);
      if (up === "open") { dot(9, -3, 6, LINE); dot(9, -3, 4, "#f9c22b"); dot(10, -3, 2, "#ffffff"); dot(17, 5, 2, "#ffffff"); dot(13, 5, 2, "#ffffff"); }
      else if (up === "dizzy") { dot(9, -3, 6, LINE); dot(9, -3, 4, "#ffffff"); dot(8, -4, 1, LINE); dot(10, -2, 1, LINE); }
      else for (let u = 6; u < 13; u++) dot(u, -3 + (u === 6 || u === 12 ? -1 : 0), 2, LINE); // (shut, plainly)
    }
  } else if (it.part === "coil") {
    p = recolour(lump([[14, 20], [8, 32], [5, 38], [3, 42], [2, 44], [1, 46], [0, 48], [0, 48], [0, 48], [0, 48], [0, 48], [0, 48], [1, 46], [2, 44], [3, 42], [5, 38], [9, 30], [14, 20]], { seed: 191, joint: 25 }), SCALE);
    for (const [cy, rx, ry] of [[8, 14, 4], [12, 21, 6]]) for (let i = 0; i < 60; i++) { const t = (i / 60) * Math.PI, x = 25 + Math.cos(t) * rx, y = cy + Math.sin(t) * ry; box(p, Math.round(x), Math.round(y), 1, 2, LINE); if (i % 5 < 2) box(p, Math.round(x), Math.round(y) - 3, 2, 3, "#165a4c"); } // (one coil on another, banded)
  } else { // two stub wings
    p = recolour(lump([[4, 6], [2, 11], [0, 15], [0, 16], [1, 14], [3, 10]], { seed: 193, joint: 24 }), SCALE); const q = { ...p, w: 48, data: new Uint8ClampedArray(48 * p.h * 4), px: 24 };
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const c = p.data.subarray((y * p.w + x) * 4, (y * p.w + x) * 4 + 4); if (c[3]) { q.data.set(c, (y * 48 + x) * 4); q.data.set(c, (y * 48 + 47 - x) * 4); } }
    p = q;
  }
  MADE.set(key, p);
  return p;
}

function fx(ctx, z, k, left, calm) {
  const R = Math.round;
  if (left > 0 || k >= 1) return;
  ctx.globalAlpha = 1 - k;
  if (z.move === "amphisbaena_lunge") for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { const d = (i / 13) * z.len; ctx.fillStyle = i % 3 ? "#cddf6c" : "#ffffff"; ctx.fillRect(R(z.x + z.dx * d - z.dy * s * (9 - i * 0.6)), R(z.y + 2 + z.dy * d + z.dx * s * (9 - i * 0.6)), 4, 2); }
  else if (z.move === "amphisbaena_hoop") for (let i = 0; i < 26; i++) { const d = (i / 25) * z.len; ctx.fillStyle = i % 4 ? "#ab947a" : "#fbff86"; ctx.fillRect(R(z.x + z.dx * d + ((i * 7) % 11) - 5), R(z.y + 7 + z.dy * d - (calm ? 1 : k * (5 + (i % 5) * 5))), i % 4 ? 3 : 2, 2); }
  else if (z.move === "amphisbaena_coil") for (let i = 0; i < 22; i++) { const a = i * 0.2856 + (calm ? 0 : k * 2.4), d = z.r * (0.72 + 0.28 * k); ctx.fillStyle = i % 3 ? "#ab947a" : "#91db69"; ctx.fillRect(R(z.x + Math.cos(a) * d), R(z.y + 5 + Math.sin(a) * d * 0.7), i % 3 ? 3 : 5, 2); }
  else for (let i = 0; i < 12; i++) { const a = i * 0.524, d = z.r * (0.3 + 0.7 * k); ctx.fillStyle = i % 2 ? "#a884f3" : "#eaaded"; ctx.fillRect(R(z.x + Math.cos(a) * d), R(z.y + 3 + Math.sin(a) * d * 0.6 - (calm ? 0 : Math.sin(Math.PI * k) * 12)), 3, 3); }
  ctx.globalAlpha = 1;
}
/** Over everything (STAND-INS): three Zs going up from the head that sleeps, and a star where one has bitten the other. */
function marks(ctx, S, now, calm) {
  const R = Math.round, p = S.stir ? null : S.sleeper, b = S.bit, k = b ? (S.now - b.at) / 0.6 : 9;
  if (p) for (let i = 0; i < 3; i++) { const u = calm ? i / 3 + 0.15 : (now / 1800 + i / 3) % 1, w = 6 + R(u * 5), x = R(p.x + 6 + u * 12), y = R(p.y - 26 - u * 26); ctx.globalAlpha = Math.min(1, 2.2 - u * 2); for (const [c, o] of [[LINE, 1], ["#ffffff", 0]]) { ctx.fillStyle = c; ctx.fillRect(x - o, y - o, w + o * 2, 2 + o * 2); ctx.fillRect(x - o, y + w - o, w + o * 2, 2 + o * 2); for (let j = 0; j < w; j++) ctx.fillRect(x + w - 2 - R(j * (w - 2) / w) - o, y + j - o, 2 + o * 2, 1 + o * 2); } }
  if (k < 1) { ctx.globalAlpha = 1 - k * k; for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39, d = calm ? 13 : 7 + k * 15, x = R(b.x + Math.cos(a) * d), y = R(b.y - 14 + Math.sin(a) * d), q = i % 2 ? 3 : 5; ctx.fillStyle = LINE; ctx.fillRect(x - q - 1, y - 2, q * 2 + 2, 4); ctx.fillRect(x - 2, y - q - 1, 4, q * 2 + 2); ctx.fillStyle = i % 2 ? "#ffffff" : "#fbff86"; ctx.fillRect(x - q, y - 1, q * 2, 2); ctx.fillRect(x - 1, y - q, 2, q * 2); } }
  ctx.globalAlpha = 1;
}
/** Its sign: a shed skin with a face at both ends. */
function skin(ctx, t) { const x = Math.round(t.x), y = Math.round(t.y); for (let i = -20; i <= 20; i++) { const w = Math.abs(i) > 15 ? 7 : 4 + (i & 1), py = y + Math.round(Math.sin(i / 5) * 4); ctx.fillStyle = "#966c6c"; ctx.fillRect(x + i, py - (w >> 1) - 1, 1, w + 2); ctx.fillStyle = i % 4 ? "#c7dcd0" : "#9babb2"; ctx.fillRect(x + i, py - (w >> 1), 1, w); } ctx.fillStyle = LINE; for (const s of [-1, 1]) ctx.fillRect(x + s * 18 - 1, y + Math.round(Math.sin((s * 18) / 5) * 4) - 2, 2, 2); }

export default { id: "amphisbaena", def: AMPHISBAENA_RIG, pic: amphisbaenaPicture, tall: 34, pose: { amphisbaena_lunge: "lunge", amphisbaena_coil: "coil", amphisbaena_spit: "spit", amphisbaena_hoop: "hoop" }, fx, marks, things: { shed_skin: { layer: "under", draw: skin } } };
