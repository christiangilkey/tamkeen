// The hills of an Adventure area in the same hand as the soft ground (softground.js; prototype adv_ground_calm; the hub,
// 2026-12-28: "raised ground still has the old grass texture with hard edges"). DRAWING ONLY: a hill's picture, already
// put together from its cliff pieces tile by tile (adventure-draw.js hillPic), is worked over once and kept:
//   1. Its straight sides wander a few pixels (whole rows and columns shifted, so no stone is smeared); stairs keep still.
//   2. Its top is the ground of the level round it, the same large picture, running on without a tile to be seen.
//   3. Its edge is a natural step: a line of light where it faces the sun (north and west), grass hanging over the
//      rock in the south, and the rock dark under it.
// Every colour is on the palette. Where one can stand, climb and jump is the tiles' as ever (advheight.js).
import { patches, texel } from "./softground.js";

const T = 16;
/** Room round the picture for sides that wander outward. */
export const HILL_M = 6;
/** Which ground each set of cliffs has on top (the others' tops are see-through: the soft ground itself shows). */
export const HILL_TOP = { willow: "moss_grass", meadow: "grass", shore: "sand", snow: "snow" };
/** Built ones: their sides are straight. */
const BUILT = new Set(["rampart", "temple", "canyon"]);
const PLANT = new Set(["moss_grass", "grass"]);
/** Nearer the sun: each top's darkest shades a step lighter, so a hill reads as higher than the same ground below. */
const SUNNY = { moss_grass: { 0x2a6a3c: 0x3a8443, 0x165a4c: 0x2a6a3c }, grass: { 0x165a4c: 0x2a6a3c } };

const hash = (s, x, y) => { let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
/** -1 to 1, smooth along a line, a new value every `size` px. */
function wave(s, u, size) { const k = Math.floor(u / size), f = u / size - k, e = f * f * (3 - 2 * f), a = hash(s, k, 7) / 2147483648 - 1, b = hash(s, k + 1, 7) / 2147483648 - 1; return a + (b - a) * e; }
/** How far a row (or a column) at world `u` is shifted: a slow bend and a small one, never over 4 px. */
export const sway = (seed, u) => Math.max(-4, Math.min(4, Math.round(wave(seed, u, 38) * 3.4 + wave(seed + 1, u, 13) * 1.4)));

/** The picture worked over: pixels in, pixels out. `src` {width, height, data} of h.w + 1 by h.h + 1 tiles; `cell(tx, ty)`:
 * the piece there ("top", "ramp", "face", "" none: advheight.js kinds); x0, y0 its place in the world; `t` its top's
 * texture() or null; `lay(t, x, y, w, h)` that texture's pixels there; `palette(r, g, b)` the nearest of the game's colours.
 * Returns {width, height, data, off}: `off` px more on every side. */
export function hillPixels(src, how) { const it = hillWork(src, how); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
/** The same a few rows at a time, so that a hill still out of sight is made between the frames. */
export function* hillWork(src, { cell, x0, y0, t = null, plant = false, straight = false, seed = 1, palette }) {
  const M = HILL_M, W = src.width + 2 * M, H = src.height + 2 * M, out = new Uint8ClampedArray(W * H * 4), top = new Uint8Array(W * H), stair = new Uint8Array(W * H), cw = Math.ceil(src.width / T), ch = Math.ceil(src.height / T);
  // near a stair nothing moves; it eases back to the full bend over two tiles
  const KIND = { top: 1, face: 2, ramp: 3 }, CW = cw + 2, kinds = new Uint8Array(CW * (ch + 2)), at = (x, y) => kinds[(y + 1) * CW + x + 1]; for (let y = -1; y <= ch; y++) for (let x = -1; x <= cw; x++) kinds[(y + 1) * CW + x + 1] = KIND[cell(x, y)] || 0; // (asked once a tile, not once a pixel)
  const rampRow = [], rampCol = []; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (at(x, y) === 3) { rampRow[y] = true; rampCol[x] = true; }
  const ease = (list, u) => { let d = 99; for (let k = 0; k < list.length; k++) if (list[k]) d = Math.min(d, u < k * T ? k * T - u : u >= (k + 1) * T ? u - (k + 1) * T + 1 : 0); return Math.min(1, d / 28); };
  const bx = Array.from({ length: H }, (_, y) => (straight ? 0 : Math.round(sway(seed + 81, y0 + y - M) * ease(rampRow, y - M)))), by = Array.from({ length: W }, (_, x) => (straight ? 0 : Math.round(sway(seed + 91, x0 + x - M) * ease(rampCol, x - M))));
  const green = (r, g, b) => g > r + 8 && g > b + 4, white = (r, g, b) => r > 190 && b > 225, sandy = (r, g, b) => r > 190 && g > 150 && b > 90 && r > b + 40;
  for (let y = 0; y < H; y++) { if (!(y & 15)) yield; for (let x = 0; x < W; x++) {
    const X = x - M + bx[y], Y = y - M + by[x]; if (X < 0 || Y < 0 || X >= src.width || Y >= src.height) continue;
    const q = (Y * src.width + X) * 4, o = (y * W + x) * 4, a = src.data[q + 3]; if (!a) continue;
    const r = src.data[q], g = src.data[q + 1], b = src.data[q + 2]; out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = a;
    if (t && a < 250 && t.id === "snow" && white(r, g, b)) { top[y * W + x] = 1; continue; } // (the snow rims and the banks of the stairs are see-through inside: a pale frame, and the tiles under them, would show)
    if (!t || a < 250) continue;
    const kind = at(X >> 4, Y >> 4);
    if (t.id === "snow") { if (white(r, g, b) ? kind !== 3 && (kind === 1 || (Y & 15) < 9) : kind === 1 && !inRim(X, Y)) top[y * W + x] = 1; else if (kind === 3) stair[y * W + x] = 1; continue; } // (the snow of the cliffs' own upper edge is the ground's snow)
    if (kind === 1 ? plant ? green(r, g, b) || !inRim(X, Y) : sandy(r, g, b) || !inRim(X, Y) : kind === 2 && (plant ? green(r, g, b) : sandy(r, g, b) && (Y & 15) < 6) || (kind === 3 && plant && green(r, g, b))) top[y * W + x] = 1; else if (kind === 3) stair[y * W + x] = 1; // (nothing hangs over a stair, or shades it)
  } }
  /** Within the outer pixels of a side piece: what is not the top's own colour is rock there, a leaf or a tuft elsewhere. */
  function inRim(X, Y) { const tx = X >> 4, ty = Y >> 4, u = X & 15, v = Y & 15; const flat = (k) => k === 1 || k === 3; return (u < 6 && !flat(at(tx - 1, ty))) || (u > 9 && !flat(at(tx + 1, ty))) || (v < 4 && !at(tx, ty - 1)); }
  if (!t) return { width: W, height: H, data: out, off: M };
  const put = (i, c) => { out[i * 4] = c >> 16; out[i * 4 + 1] = (c >> 8) & 255; out[i * 4 + 2] = c & 255; out[i * 4 + 3] = 255; };
  // lone specks of the old top left in the rock go with the rock beside them, and the rock's in the top with the top
  for (let pass = 0; pass < 2; pass++) for (let y = 1; y < H - 1; y++) { if (!(y & 31)) yield; for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (out[i * 4 + 3] < 250 || stair[i]) continue; const n = top[i - 1] + top[i + 1] + top[i - W] + top[i + W]; if (!top[i] && n >= 3) top[i] = 1; else if (top[i] && n <= 1) { const j = [i - 1, i + 1, i + W, i - W].find((k) => !top[k] && !stair[k] && out[k * 4 + 3] >= 250); if (j === undefined) continue; top[i] = 0; for (let k = 0; k < 3; k++) out[i * 4 + k] = out[j * 4 + k]; } } }
  yield;
  const P = patches(seed, x0 - M, y0 - M, W, H), rock = (i) => !top[i] && !stair[i] && out[i * 4 + 3] >= 250, sunny = SUNNY[t.id] || {};
  // the grass hangs over the south edge, in tufts of a few pixels
  if (plant) for (let x = 0; x < W; x++) { const k = hash(seed + 71, (x0 + x) >> 1, 3), hang = 1 + (k & 1) + ((k >>> 3) & 3 ? 0 : 2) + (hash(seed + 72, x0 + x, 5) & 1); for (let y = H - 2; y > 0; y--) if (top[y * W + x] && rock((y + 1) * W + x)) { for (let j = 1; j <= hang && y + j < H && rock((y + j) * W + x); j++) top[(y + j) * W + x] = 1; } }
  for (let y = 0; y < H; y++) { if (!(y & 7)) yield; for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (top[i]) {
      const q = texel(t, seed, x0 - M + x, y0 - M + y, 0, P), d = t.img.data, c = (d[q] << 16) | (d[q + 1] << 8) | d[q + 2]; put(i, sunny[c] || c);
      const s1 = y < H - 1 && rock(i + W), s2 = y < H - 2 && rock(i + 2 * W), n = y > 0 && !top[i - W], w = x > 0 && !top[i - 1], e = x < W - 1 && !top[i + 1];
      if (s1) put(i, t.dark); else if (s2) put(i, t.light); else if (n || w) put(i, t.light); else if (e) put(i, t.low);
      else { let k = 0; for (let j = 2; j <= 5 && !k; j++) if ((y >= j && !top[i - j * W]) || (x >= j && !top[i - j])) k = j; if (k && (hash(seed + 73, (x0 + x) >> 1, y0 + y) & 7) >= k + 1) put(i, t.light); } // (the sun along its near edges, thinning out inward)
    } else if (rock(i)) {
      const up = (k) => y >= k && top[i - k * W]; // (the rock dark under what hangs over it)
      if (up(1) || up(2)) put(i, palette(out[i * 4] * 0.55, out[i * 4 + 1] * 0.55, out[i * 4 + 2] * 0.62)); else if (up(3) && (x0 + x + y) & 1) put(i, palette(out[i * 4] * 0.7, out[i * 4 + 1] * 0.7, out[i * 4 + 2] * 0.75));
    }
  } }
  return { width: W, height: H, data: out, off: M };
}

/** The screen's side: `pic` the hill's canvas, `h` the hill, `g` the grid, `set` its cliffs, `kindOf(tx, ty)` the piece's
 * name at a tile of the map (null: not this hill's). Makes a new canvas with `off`, or `pic` if it cannot be read: its
 * steps, the canvas what they end with. */
export function* softHill(pic, { h, g, set, kindOf, tex, seed, canvas, palette }) {
  try {
    const id = HILL_TOP[set], t = id ? tex[id] || null : null, straight = BUILT.has(set); if (straight) return pic;
    const src = pic.getContext("2d").getImageData(0, 0, pic.width, pic.height);
    const cell = (x, y) => { const n = kindOf(h.x0 + x, h.y0 + y); return n == null ? "" : /^(ramp|stair)/.test(n) ? "ramp" : /^(face|corner_s)/.test(n) ? "face" : "top"; };
    const got = yield* hillWork(src, { cell, x0: h.x0 * g.T, y0: h.y0 * g.T, t, plant: PLANT.has(id), seed, palette }), c = canvas(got.width, got.height);
    c.getContext("2d").putImageData(new ImageData(got.data, got.width, got.height), 0, 0); c.off = got.off; return c;
  } catch (e) { console.warn("soft hill:", e); return pic; }
}
