// The approved grounds' own rules (Chris, 2026-12-28: decision-pictures grass-5, grid-gone-9, -10, -12; the numbers are the
// artist's, map-art-rest/FINAL/RULES.md). DRAWING ONLY, and pure: pixels in, pixels out; softground.js asks for each.
//   smallThings   grass: daisies, tufts, leaves and pebbles in loose groups, thinner beside a path
//   lavaPixels    lava: dark crust along the shore, open in the middle, a sunken bank, a hot line, its glow on the ground
//   cooled        coals: they glow and die down
//   veilOver      dusk's shadow: a soft shade over whatever lies there, floors too
//   gemsOn        crystals: clusters standing on the cave's floor in a pool of light
// The same place gives the same pixels on every device (whole-number noise from the map's seed), in whatever pieces it is laid.
import { clusterIn } from "./softrooms.js";
const T = 16;
export const hash = (s, x, y) => { let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
export const roll = (s, x, y) => hash(s, x, y) / 4294967296;
/** 0..1, changing smoothly over `size` px. */
export function soft(s, x, y, size) {
  const gx = x / size, gy = y / size, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (roll(s, x0, y0) * (1 - u) + roll(s, x0 + 1, y0) * u) * (1 - v) + (roll(s, x0, y0 + 1) * (1 - u) + roll(s, x0 + 1, y0 + 1) * u) * v;
}

// ---------- small things in the grass ----------
const INK = { w: 0xffffff, y: 0xf9c22b, s: 0xc7dcd0, p: 0xed8099, q: 0xcf657f, v: 0xa884f3, u: 0x905ea9, d: 0xa2a947, e: 0x676633, l: 0x91db69, g: 0x3a8443, k: 0x165a4c, r: 0x9babb2, t: 0x7f708a };
const thing = (...rows) => rows.flatMap((r, y) => [...r].flatMap((ch, x) => (ch === "." ? [] : [[x - (rows[0].length >> 1), y - rows.length + 1, INK[ch]]])));
const THINGS = {
  daisy: [thing(".w.", "wyw", ".s.", ".g."), thing("w.w", ".y.", "w.s")], pink: [thing(".p.", "pyp", ".q.", ".g."), thing("pp", "qy")], violet: [thing(".v.", "vwv", ".u."), thing("v.", "uv", ".g")],
  tuft: [thing("d...d", ".d.d.", ".ede.", "..e.."), thing(".d.d", "d.d.", ".ee."), thing("d..d.", ".dd.d", ".eed.", "..e..")], leaf: [thing(".ll", "lg.", "k.."), thing("ll.", ".gl", "..k")], pebble: [thing(".rr", "rtt", ".t.")], butter: [thing(".y.", "yyy", ".g.")],
};
/** How often a group is of each kind; a group's cell, px; the share of cells that hold one; how near a path is near. */
const GROUPS = [["daisy", 0.26], ["tuft", 0.24], ["leaf", 0.16], ["butter", 0.12], ["pink", 0.09], ["violet", 0.07], ["pebble", 0.06]], CELL = 19, HOLDS = 0.62, BY_PATH = 20, LONE = 0.0009;
const PATHS = new Set(["dirt", "packed_earth", "bare_ground", "cobbles", "court_flags", "broken_flags", "worn_steps"]);
function byPath(plan, x, y) {
  const { map, cols, rows } = plan, a = Math.max(0, (x - BY_PATH) >> 4), b = Math.min(cols - 1, (x + BY_PATH) >> 4), c = Math.max(0, (y - BY_PATH) >> 4), d = Math.min(rows - 1, (y + BY_PATH) >> 4);
  for (let ty = c; ty <= d; ty++) for (let tx = a; tx <= b; tx++) if (PATHS.has(map.tiles[ty * cols + tx])) {
    const dx = Math.max(0, tx * T - x, x - tx * T - 15), dy = Math.max(0, ty * T - y, y - ty * T - 15); if (dx * dx + dy * dy < BY_PATH * BY_PATH) return true;
  }
  return false;
}
/** Every small thing of a map's grass that can touch w x h px from (x0, y0). `ok(x, y)`: bare grass there (asked up to 5 px outside); `put(x, y, c)` inside only. */
export function smallThings(plan, x0, y0, w, h, ok, put) {
  const s = plan.seed, x1 = x0 + w, y1 = y0 + h, far = 18;
  const lay = (v, x, y) => {
    if (x + 3 < x0 || y < y0 || x - 3 >= x1 || y - 4 >= y1) return;
    for (const [dx, dy] of v) if (!ok(x + dx, y + dy)) return;
    for (const [dx, dy, c] of v) { const X = x + dx, Y = y + dy; if (X >= x0 && Y >= y0 && X < x1 && Y < y1) put(X, Y, c); }
  };
  for (let gy = Math.floor((y0 - far) / CELL) - 1; gy * CELL < y1 + far; gy++) for (let gx = Math.floor((x0 - far) / CELL) - 1; gx * CELL < x1 + far; gx++) {
    if (roll(s + 101, gx, gy) > HOLDS) continue;
    const cx = Math.floor((gx + roll(s + 102, gx, gy)) * CELL), cy = Math.floor((gy + roll(s + 103, gx, gy)) * CELL), r = roll(s + 104, gx, gy); if (cx < 0 || cy < 0 || cx >= plan.cols * T || cy >= plan.rows * T) continue;
    let acc = 0, kind = GROUPS[0][0]; for (const [k, p] of GROUPS) { acc += p; if (r < acc) { kind = k; break; } }
    const n = byPath(plan, cx, cy) ? 2 : 4 + Math.floor(roll(s + 105, gx, gy) * 5);
    for (let i = 0; i < n; i++) {
      const ring = 2 + roll(s + 107, gx, gy * 7 + i) * 10, turn = roll(s + 106, gx * 7 + i, gy) * 8, side = Math.floor(turn), u = turn - side, [ax, ay] = AROUND[side], [bx, by] = AROUND[(side + 1) & 7];
      const k = roll(s + 108, gx + i, gy) < 0.75 ? kind : kind !== "leaf" ? "leaf" : "tuft", vs = THINGS[k];
      lay(vs[Math.floor(roll(s + 109, gx, gy + i) * vs.length)], Math.floor(cx + ring * (ax + (bx - ax) * u)), Math.floor(cy + ring * 0.7 * (ay + (by - ay) * u)));
    }
  }
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (roll(s + 110, x, y) < LONE && ok(x, y)) put(x, y, hash(s + 111, x, y) & 1 ? 0xffffff : 0xf9c22b);
}
/** Tall grass: blades of its own along its edge, inside and out, so it stands out of the grass round it. */
export const TALL_TUFTS = [0, 1, 2, 3, 4, 5].map((n) => `battle/things/tall_tuft_today_${n}.png`);
/** `tall(x, y)`: tall grass there (asked up to 14 px outside), `bare`: ground a blade may stand on; `pics` TALL_TUFTS as pixels, foot in the middle of the lowest row. */
export function tallEdge(plan, x0, y0, w, h, tall, bare, pics, put) {
  const s = plan.seed, x1 = x0 + w, y1 = y0 + h;
  for (let j = Math.floor(y0 / 4) - 1; j * 4 < y1 + 9; j++) for (let i = Math.floor((x0 - 6) / 5) - 1; i * 5 < x1 + 7; i++) {
    const r = hash(s + 121, i, j); if ((r & 1023) / 1024 > 0.62) continue;
    const x = i * 5 + ((r >>> 10) % 5), y = j * 4 + ((r >>> 14) & 3); if (x < x0 - 6 || x > x1 + 6 || y < y0 || y > y1 + 9) continue;
    const me = tall(x, y); let edge = false; for (const [a, b] of AROUND) if (tall(Math.round(x + a * 4), Math.round(y + b * 4)) !== me) { edge = true; break; }
    if (!edge || (!me && !bare(x, y))) continue;
    const im = pics[(r >>> 18) % pics.length], L = x - (im.width >> 1), U = y - im.height + 1;
    for (let v = 0; v < im.height; v++) for (let u = 0; u < im.width; u++) { const X = L + u, Y = U + v, q = (v * im.width + u) * 4; if (im.data[q + 3] > 128 && X >= x0 && Y >= y0 && X < x1 && Y < y1) put(X, Y, (im.data[q] << 16) | (im.data[q + 1] << 8) | im.data[q + 2]); }
  }
}
const AROUND = [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]]; // (eight points of a circle: no sines, the same on every device)

// ---------- lava and coals ----------
/** How long a picture of the glowing grounds shows, ms (four of them: they breathe slowly, never flicker). */
export const HOT_MS = 320;
const HOTTER = new Map([[0x6e2727, 0xb33831], [0xb33831, 0xea4f36], [0xea4f36, 0xfb6b1d], [0xfb6b1d, 0xf79617], [0xf79617, 0xf9c22b]]);
const pulse = (seed, X, Y, frame) => ((Math.floor(soft(seed + 205, X, Y, 26) * 12) + frame) & 3) === 0;
/** Tenths of px to the nearest pixel `is` marks, at most `cap` px. */
function near(is, W, H, cap) {
  const top = cap * 10, d = new Uint8Array(W * H).fill(top), n = W * H; for (let i = 0; i < n; i++) if (is[i]) d[i] = 0;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { let v = d[i]; if (!v) continue; if (x) v = Math.min(v, d[i - 1] + 10); if (y) { v = Math.min(v, d[i - W] + 10); if (x) v = Math.min(v, d[i - W - 1] + 14); if (x < W - 1) v = Math.min(v, d[i - W + 1] + 14); } d[i] = v; }
  for (let y = H - 1, i = n - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--, i--) { let v = d[i]; if (!v) continue; if (x < W - 1) v = Math.min(v, d[i + 1] + 10); if (y < H - 1) { v = Math.min(v, d[i + W] + 10); if (x < W - 1) v = Math.min(v, d[i + W + 1] + 14); if (x) v = Math.min(v, d[i + W - 1] + 14); } d[i] = v; }
  return d;
}
/** The lava of a piece: `low` its grounds with `M` px more all round (W wide, H high), `lava` which one is lava. Gives
 * pixel(x, y, frame) -> its colour, with .glow(land, put, w, h): the light it throws on the ground beside it, once. */
export function lavaPixels({ low, W, H, M, lava, x0, y0, seed, open, crust }) {
  const n = low.length, is = new Uint8Array(n), not = new Uint8Array(n); for (let i = 0; i < n; i++) if (low[i] === lava) is[i] = 1; else not[i] = 1;
  const d = near(not, W, H, 14), dl = near(is, W, H, 8);
  const from = (im, X, Y) => { const q = ((((Y % im.height) + im.height) % im.height) * im.width + (((X % im.width) + im.width) % im.width)) * 4; return (im.data[q] << 16) | (im.data[q + 1] << 8) | im.data[q + 2]; };
  const pixel = (x, y, frame) => {
    const i = (y + M) * W + x + M, X = x0 + x, Y = y0 + y, far = d[i] / 10; // (px to the shore)
    if (!is[i - W] || !is[i - 2 * W] || !is[i - 3 * W] || !is[i - 4 * W]) return far > 2.5 && !((X + Y) & 1) ? 0x45293f : 0x2e222f; // (it lies lower than the ground: a dark bank under its upper edge)
    if (far <= 1.4) return 0xfbff86;
    if (far <= 2.6 && soft(seed + 202, X, Y, 7) > 0.45) return 0xf9c22b;
    const c = from(far < 3.5 + 6 * soft(seed + 201, X, Y, 18) + 2 * soft(seed + 202, X, Y, 7) ? crust : open, X, Y);
    return (pulse(seed, X, Y, frame) && HOTTER.get(c)) || c;
  };
  pixel.glow = (land, put, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = dl[(y + M) * W + x + M] / 10; if (!k || k > 6 || !land(x, y)) continue; const X = x0 + x, Y = y0 + y;
      if (k <= 2 && roll(seed + 204, X, Y) < 0.3) put(x, y, 0xfb6b1d); else if (roll(seed + 203, X, Y) < (1 - k / 6.5) * 0.42) put(x, y, 0xcd683d);
    }
  };
  return pixel;
}
/** Coals: their embers brighten and die down, patch by patch. */
export function cooled(out, o, seed, X, Y, frame) {
  if (out[o] < 120 || out[o] < out[o + 1] * 2) return;
  const c = pulse(seed, X, Y, frame) ? 0xfb6b1d : pulse(seed, X, Y, frame + 2) ? 0xb33831 : 0; if (c) { out[o] = c >> 16; out[o + 1] = (c >> 8) & 255; out[o + 2] = c & 255; }
}

// ---------- dusk's shadow ----------
const VEIL = [30, 24, 38], VEIL_MOST = 0.55;
/** The shade over w x h px from (x0, y0) as a see-through picture (RGBA), or null: none there. Soft over some 8 px. */
export function veilOver(plan, x0, y0, w, h) {
  const { dark, cols, rows } = plan; if (!dark) return null;
  const at = (x, y) => dark[Math.max(0, Math.min(rows - 1, y)) * cols + Math.max(0, Math.min(cols - 1, x))];
  let any = false; for (let y = (y0 >> 4) - 1; y <= (y0 + h) >> 4 && !any; y++) for (let x = (x0 >> 4) - 1; x <= (x0 + w) >> 4; x++) if (at(x, y)) { any = true; break; }
  if (!any) return null;
  const out = new Uint8ClampedArray(w * h * 4), W3 = (u) => [0.5 * (0.5 - u) * (0.5 - u), 0.75 - u * u, 0.5 * (0.5 + u) * (0.5 + u)], cx = Array.from({ length: w }, (_, x) => { const f = (x0 + x + 0.5) / T - 0.5, i = Math.floor(f + 0.5); return [i, W3(f - i)]; });
  for (let y = 0; y < h; y++) {
    const f = (y0 + y + 0.5) / T - 0.5, j = Math.floor(f + 0.5), wy = W3(f - j);
    for (let x = 0; x < w; x++) {
      const [i, wx] = cx[x]; let k = 0; for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) if (at(i + a - 1, j + b - 1)) k += wx[a] * wy[b];
      const v = Math.min(1, Math.max(0, (k * 255 - 70) * 2.2) / 255) * VEIL_MOST; if (v <= 0) continue;
      const o = (y * w + x) * 4; out[o] = VEIL[0]; out[o + 1] = VEIL[1]; out[o + 2] = VEIL[2]; out[o + 3] = Math.round(v * 255);
    }
  }
  return out;
}

// ---------- sand and rubble on a built floor ----------
/** Loose ground that has drifted onto a floor lies on it in a soft outline (the floor's own edges stay straight). */
const LOOSE = new Set(["red_sand", "sand", "rubble", "scorched_floor"]), ONTO = new Set(["cobbles", "broken_flags", "court_flags", "temple_floor", "stone_floor", "dungeon_lower_floor"]);
/** Lays it over w x h px from (x0, y0): `ground(id, X, Y)` its colour, `put(x, y, colour)`. False: none here. */
export function driftOver(plan, x0, y0, w, h, ground, put) {
  const { map, cols, rows, seed } = plan, id = (x, y) => map.tiles[Math.max(0, Math.min(rows - 1, y)) * cols + Math.max(0, Math.min(cols - 1, x))]; let any = false;
  for (let ty = y0 >> 4; ty * T < y0 + h; ty++) for (let tx = x0 >> 4; tx * T < x0 + w; tx++) {
    const own = id(tx, ty), mark = own === "scorched_floor"; if (!ONTO.has(own) && !mark) continue; // (a scorch mark lies on the flags: they run on under its own tile, groundjoin.js)
    const paved = id(tx, ty) === "cobbles", by = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = id(tx + i, ty + j); if (paved ? q === "snow" : LOOSE.has(q) || (mark && q === "scorched_floor")) by.push([i, j, q]); } if (!by.length) continue;
    const at = (u, k) => { const t = u - k; return t <= -1.5 || t >= 1.5 ? 0 : t < -0.5 ? 0.5 * (1.5 + t) * (1.5 + t) : t <= 0.5 ? 0.75 - t * t : 0.5 * (1.5 - t) * (1.5 - t); };
    const lies = (X, Y) => { const u = (X + 0.5) / T - 0.5 - tx, v = (Y + 0.5) / T - 0.5 - ty; let k = 0; for (const [i, j] of by) k += at(u, i) * at(v, j); return k + (soft(seed + 131, X, Y, 9) - 0.5) * 0.14 + (soft(seed + 132, X, Y, 3) - 0.5) * 0.06 > 0.24; };
    for (let Y = Math.max(y0, ty * T); Y < Math.min(y0 + h, ty * T + T); Y++) for (let X = Math.max(x0, tx * T); X < Math.min(x0 + w, tx * T + T); X++) {
      if (!lies(X, Y)) { if (!mark && lies(X, Y - 1) && !by.every((q) => q[2] === "scorched_floor")) { put(X, Y, null); any = true; } continue; } // (its thin shadow on the floor)
      let best = by[0], bk = -1; for (const q of by) { const k = at((X + 0.5) / T - 0.5 - tx, q[0]) * at((Y + 0.5) / T - 0.5 - ty, q[1]); if (k > bk) { bk = k; best = q; } }
      put(X, Y, ground(best[2], X, Y)); any = true;
    }
  }
  return any;
}

// ---------- the depth of the rock ----------
/** Tile by tile how far into natural rock it is (0 none, 1 at its edge ... 4 deep inside), or null: no such rock. */
export function rockDepth(plan) {
  const { cols, rows, low, ids } = plan, rock = new Set(["cave_rock", "room_rock", "red_cave_wall"].map((id) => ids.indexOf(id)).filter((k) => k > 0)); if (!rock.size) return null;
  const d = new Uint8Array(cols * rows); for (let i = 0; i < d.length; i++) if (rock.has(low[i])) d[i] = 1;
  for (let k = 1; k < 4; k++) for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const i = y * cols + x; if (d[i] !== k) continue; let all = true; for (let b = -1; b <= 1 && all; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < cols && Y < rows && d[Y * cols + X] < k) { all = false; break; } } if (all) d[i] = k + 1; }
  return d;
}
/** Whether pixel (x, y) of the rock lies in its dark inside (it fades out over a tile or so): the place one is in stands out. */
export function deepIn(plan, d, x, y) {
  const { cols, rows, seed } = plan, u = x / T - 0.5, v = y / T - 0.5, X = Math.floor(u), Y = Math.floor(v), a = u - X, b = v - Y, at = (i, j) => d[Math.max(0, Math.min(rows - 1, Y + j)) * cols + Math.max(0, Math.min(cols - 1, X + i))];
  return (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b + soft(seed + 141, x, y, 11) - 0.5 + (((x + y) & 1) - 0.5) * 0.5 > 2.8;
}

// ---------- crystals ----------
/** The clusters' pictures (battle/things), each foot at its picture's bottom edge. */
export const GEMS = ["21", "32", "45"].map((n) => `battle/things/crystal_cluster_${n}.png`);
const GEM_SHARE = { grotto: 0.8, else: 0.42 }, GEM_W = 16, GEM_H = 19;
/** The crystal clusters that touch w x h px from (x0, y0), back to front: [{x, y, n}], x its middle, y its foot, n which of
 * GEMS; n -1: a tile of theirs without one, only its light (so one sees where the ground is theirs). */
export function gemsOn(plan, x0, y0, w, h) {
  const { gems, cols, rows, seed, map } = plan, out = [], ring = (map.rooms || []).find((r) => r.id === "geode_heart"), share = GEM_SHARE[map.area] || GEM_SHARE.else; if (!gems) return out;
  for (let ty = Math.max(0, (y0 >> 4) - 1); ty <= Math.min(rows - 1, (y0 + h + GEM_H) >> 4); ty++) for (let tx = Math.max(0, ((x0 - GEM_W) >> 4) - 1); tx <= Math.min(cols - 1, (x0 + w + GEM_W) >> 4); tx++) if (gems[ty * cols + tx]) {
    const r = hash(seed + 81, tx, ty); out.push({ x: tx * T + 6 + ((r >>> 10) % 5), y: (ty + 1) * T - ((r >>> 14) & 3), n: (ring && ty >= ring.y0 && ty < ring.y1 ? clusterIn(seed, tx, ty) : (r & 1023) / 1024 < share) ? (r >>> 18) % GEMS.length : -1 });
  }
  return out;
}
/** The light a cluster throws on the floor: `put(x, y, colour)`, dithered, 10 x 6 px each way. */
export function gemLight(plan, g, put) {
  const cy = g.y - 5, most = g.n < 0 ? 0.22 : 0.55;
  for (let y = cy - 6; y <= cy + 6; y++) for (let x = g.x - 10; x <= g.x + 10; x++) {
    const a = (x - g.x) / 10, b = (y - cy) / 6, k = 1 - Math.sqrt(a * a + b * b); if (k > 0 && roll(plan.seed + 85, x, y) < k * most) put(x, y, k < 0.6 ? "#4d65b4" : "#4d9be6");
  }
}
