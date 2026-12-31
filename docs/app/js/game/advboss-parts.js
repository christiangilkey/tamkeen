// The Stone witness's parts as STAND-IN pictures (prototype "adv_bosses_new"), painted by code in advboss-paint.js's
// red rock turned to the temple's pale stone, until the art chat's own drawings are in (adventure-big-art-brief.md, "Foes and bosses", part by part). The
// carving is our own: rows of notches, the canyon's tally of bargains, and a listening face: great
// ears, and no mouth (it hears; it was never made to speak). No screen code.
import { stone, block, carve, put, box, picture, outline, temple, ROCK, LINE, FOG } from "./advboss-paint.js";

/** The turning pieces, each pointing right from its joint. */
export const SPECS = {
  limb_upper: { len: 38, seed: 11, shape: [[-9, 5], [-6, 8], [0, 9], [8, 8], [22, 7], [32, 7], [38, 7], [43, 4]], bands: [9, 29], marks: [[13, -3, "cut", 3], [18, -3, "cut", 3], [23, -3, "cut", 3], [13, 2, "cut", 3], [23, 2, "cut", 3]] },
  limb_lower: { len: 43, seed: 23, shape: [[-7, 5], [-4, 7], [2, 7], [14, 6], [28, 7], [40, 8], [46, 7]], bands: [34], marks: [[8, 0, "cut", 18]] },
  limb_foot: { len: 0, seed: 31 },
  limb_stump: { len: 14, seed: 11, shape: [[-9, 5], [-6, 8], [0, 9], [8, 8], [12, 5], [15, 2]], bands: [9], marks: [] },
};
/** A foot: a flat stone hand from three quarters above, three blunt fingers forward. */
function foot(tilt = 0, state = "whole") {
  const p = picture(31, 20, 15, 5), rows = [[9, 13], [7, 15], [6, 16], [5, 17], [4, 18], [4, 18], [3, 19], [3, 19], [3, 19], [4, 18]];
  rows.forEach(([a, w], j) => { for (let i = 0; i < w; i++) {
    const x = a + i + 2 + Math.round((tilt / 15) * (j - 4) * 0.3), y = j + 3 + Math.round((tilt / 15) * (i - w / 2) * 0.22);
    const gap = j >= 5 && (i === Math.floor(w / 3) || i === Math.floor((2 * w) / 3));
    put(p, x, y, gap ? ROCK[0] : ROCK[Math.max(0, Math.min(5, (j < 3 ? 4 : j < 5 ? 3 : 2) + (i < 3 ? 1 : i > w - 4 ? -1 : 0)))]);
  } });
  if (state === "loose") { carve(p, 12, 6, 0.6, 1, 5, false); }
  outline(p);
  return p;
}
const blocks = {
  block_base: { w: 46, h: 21, top: 5, seed: 41, steps: [[4, 6], [0, 15]], draw(p, x, y) { for (let i = 0; i < 9; i++) carve(p, x + 5 + i * 4, y + 13, 0, 1, 4 - (i % 3 === 1 ? 1 : 0)); } },
  /** The chest: a round seat where the disc sits, notches either side. */
  block_chest: { w: 52, h: 32, top: 5, seed: 43, steps: [[0, 32]], draw(p, x, y, state, o) {
    const cx = x + 26, cy = y + 19;
    for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) { const d = Math.hypot(i, j); if (d <= 10.3) put(p, cx + i, cy + j, d > 9 ? ROCK[0] : LINE); }
    if (o.disc !== false) { const d = disc(); for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const s = (j * d.w + i) * 4; if (d.data[s + 3]) { const X = cx + i - d.px, Y = cy + j - d.py, k = (Y * p.w + X) * 4; p.data.set(d.data.subarray(s, s + 4), k); } } }
    else for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const r = Math.hypot(i, j); if (r < 7.4) put(p, cx + i, cy + j, r < 3 ? FOG[3] : r < 5.4 ? FOG[2] : FOG[1]); } // (the seat empty: the fog that moves it shows, and this is where to hit it)
    for (const sx of [4, 40]) for (let r = 0; r < 4; r++) carve(p, x + sx, y + 11 + r * 5, 1, 0, r % 2 ? 5 : 8);
  } },
  /** The head: a broad flat face with two ringed eyes, great carved ears standing off its sides, and no mouth at all: it
   * was made to listen. Asleep the eyes are shut (a carved lid line); awake the fog's light is in them. */
  block_head: { w: 60, h: 37, top: 4, seed: 47, steps: [[9, 8], [2, 21], [7, 8]], draw(p, x, y, state, o) {
    const t = o.turn || 0, X = x + 30 + t * 3;
    box(p, X - 16, y + 11, 32, 2, ROCK[5]); box(p, X - 16, y + 13, 32, 1, ROCK[0]); // (the brow)
    for (const s of [-1, 1]) {
      const cx = X + s * 9 - (s > 0 ? 1 : 0), cy = y + 20;
      for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const d = Math.max(Math.abs(i), Math.abs(j)) + (Math.abs(i) + Math.abs(j) > 9 ? 9 : 0); if (d === 6) put(p, cx + i, cy + j, ROCK[4]); else if (d === 5) put(p, cx + i, cy + j, ROCK[0]); else if (d < 5) put(p, cx + i, cy + j, o.lit ? LINE : ROCK[3]); }
      if (o.lit) { box(p, cx - 2 + t * 2, cy - 2, 5, 5, FOG[1]); box(p, cx - 1 + t * 2, cy - 1, 3, 3, FOG[2]); put(p, cx - 1 + t * 2, cy - 1, FOG[3]); }
      else { box(p, cx - 4, cy + 1, 9, 1, ROCK[0]); box(p, cx - 4, cy + 2, 9, 1, ROCK[5]); }
    }
    box(p, X - 1, y + 15, 3, 13, ROCK[4]); box(p, X + 2, y + 16, 1, 12, ROCK[0]); box(p, X - 2, y + 28, 5, 1, ROCK[0]); // (a long flat nose; below it, nothing)
    for (const s of [-1, 1]) { const ex = x + 30 + s * 26 - (s > 0 ? 1 : 0); carve(p, ex, y + 13, 0, 1, 12); carve(p, ex - s * 2, y + 16, 0, 1, 6, false); box(p, ex - s * 5, y + 10, 1, 18, ROCK[0]); } // (the ears, cut off from the face by a groove)
    for (let i = 0; i < 5; i++) carve(p, X - 9 + i * 4, y + 31, 0, 1, 3, false); // (notches where a mouth would be)
  } },
  block_cap: { w: 40, h: 17, top: 4, seed: 53, steps: [[12, 6], [6, 5], [0, 6]], draw(p, x, y) { for (let i = 0; i < 4; i++) carve(p, x + 6 + i * 8, y + 14, 1, 0, 4, false); } },
};
/** The carved disc it wears on its chest and bowls along the ground: `turn` 0-3, a quarter of a step each. */
export function disc(turn = 0) {
  const R = 9, p = picture(R * 2 + 3, R * 2 + 3, R + 1, R + 1);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const d = Math.hypot(i, j); if (d > R + 0.3) continue;
    const a = Math.atan2(j, i) + (turn * Math.PI) / 8, spoke = d > 5.4 && Math.abs(Math.sin(a * 5)) < 0.42;
    const k = d < 2.6 ? 1 : spoke ? 0 : d > 7.4 ? 3 : 4;
    put(p, i + R + 1, j + R + 1, ROCK[Math.max(0, Math.min(5, k + (i + j < -7 ? 1 : i + j > 8 ? -1 : 0)))]);
  }
  outline(p);
  return temple(p);
}

const MADE = new Map();
/** The picture for one item of solveRig (bossrig.js), made once. `o`: { turn: -1|0|1 (the head), lit (its eyes), disc } */
export function partPicture(it, o = {}) {
  const S = SPECS[it.part];
  const key = S ? `${it.part}|${it.ang}|${it.state}|${it.back ? 1 : 0}|${it.flip ? 1 : 0}` : `${it.part}|${o.turn || 0}|${o.lit ? 1 : 0}|${o.disc === false ? 0 : 1}`;
  let p = MADE.get(key);
  if (!p) {
    if (it.part === "limb_foot") p = foot(it.ang, it.state);
    else if (S) p = stone(S, it.ang, it.state === "gone" ? "whole" : it.state, { flip: it.flip, tone: it.back ? -1 : 0 });
    else p = block(blocks[it.part], it.state, o);
    temple(p);
    MADE.set(key, p);
  }
  return p;
}
