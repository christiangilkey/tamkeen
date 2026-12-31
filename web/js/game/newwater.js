// Water that moves (prototype "adv_new_water"; the look the owner approved on 2026-12-28, decision-pictures/water-1.png).
// DRAWING ONLY, and on its own: it knows nothing of Adventure. It needs a map of cells or a mask and a canvas, so the
// fishing spots, the farm and the village can use the same water later.
//
// In plain words. Light water is water one can walk in: the bottom shows at the shore and it turns teal further out.
// Deep blue behind a thin broken line of light is water one cannot walk in. Every pixel is worked out once: how far it is
// from land and from the deep, what the bottom is, then its colour in each of the 16 frames of a 2.4 s loop, one byte
// each (a number in the palette). Drawing a frame is then only looking those bytes up: no sine, no noise, no blending.
//
//   const world = waterWorld({ w, h, kinds, codes, bottom, ... })   what the water is (see there); or maskWorld(...)
//   const piece = finish(bake(world, x0, y0, w, h, land))           its frames for w x h pixels (a generator: a step at a time)
//   const show = waterShow({ canvas })                              puts pieces on a canvas:
//   show.draw(ctx, pieces, now, { still }); show.glow(ctx, pieces, k); show.wade(ctx, x, y, ..., () => drawIt())
//
// The same world gives the same pixels on every device (whole-number noise; the sines come from one table).

export const LOOP = 16, FRAME_MS = 150, MARGIN = 28; // (MARGIN: how many px round a piece its distances look at)

// ---------- colours ----------
const PAL = "2e222f3e3546625565966c6cab947a694f627f708a9babb2c7dcd0ffffff6e2727b33831ea4f36f57d4aae2334e83b3bfb6b1df79617f9c22b7a30459e4539cd683de6904efbb9544c3e24676633a2a947d5e04bfbff86165a4c2390631ebc7391db69cddf6c313638374e4a547e6492a984b2ba900b5e650b8a8f0eaf9b30e1b98ff8e2323353484a774d65b44d9be68fd3ff45293f6b3e75905ea9a884f3eaaded753c54a24b6fcf657fed8099831c5dc32454f04f78f68181fca790fdcbb0d4ac6a8553412a6a3c3a8443".match(/.{6}/g);
export const COLOURS = PAL.map((h) => parseInt(h, 16)); // (the game's 68: game/palette-resurrect64.gpl)
const C = (h) => PAL.indexOf(h) + 1, ramp = (s) => Uint8Array.from(s.split(" "), C); // (a colour as its place in the palette, from 1; 0: nothing drawn)
const BRIGHT = 128; // (added to foam, glints and the line of light: what the moon still shows)
export const WHITE = C("ffffff") | BRIGHT;
const FOAM = WHITE, PALE = C("c7dcd0"), GLOW = C("8ff8e2"), GLINT = GLOW | BRIGHT, BANK = C("0b5e65"), PEBBLE = C("ab947a"), PEBBLE2 = C("9babb2"), WET1 = C("d4ac6a"), WET2 = C("ab947a"), EDGE_LINE = C("4c3e24"), WEED = C("165a4c"), WEED2 = C("2a6a3c"), STREAK = C("30e1b9");
/** Water by its colours, light to dark: `beach` where sand lies beside it, `bank` elsewhere; `deep`: dark, main, light;
 * `edge`: where the deep begins. */
export const RAMPS = {
  // (snow and ice: a white rim one pixel wide, then clear cold blue)
  snow: { beach: ramp("ffffff 8fd3ff 4d9be6 4d9be6 4d65b4 4d65b4"), deep: ramp("4d65b4 4d65b4 4d9be6"), edge: C("4d65b4") },
  clear: { beach: ramp("d4ac6a b2ba90 92a984 0eaf9b 0b8a8f 0b5e65"), bank: ramp("855341 547e64 92a984 0eaf9b 0b8a8f 0b5e65"), deep: ramp("484a77 4d65b4 4d9be6"), edge: C("0b5e65"), clear: true },
  // (a misty lake by moonlight, Mistmere: a pale green rim, one deep blue-teal, wide soft violet swells hardly lighter than it, thin mist drifting along its edge)
  mist: { beach: ramp("92a984 92a984 0b8a8f 0b8a8f 0b5e65 0b5e65"), deep: ramp("0b5e65 0b5e65 484a77"), edge: C("0b5e65"), clear: true, mist: true, calm: true },
  // (a muddy bog hole: clear green-brown)
  swamp: { beach: ramp("855341 966c6c 92a984 547e64 676633 547e64"), deep: ramp("4c3e24 676633 547e64"), edge: C("4c3e24") },
  cave: { beach: ramp("625565 484a77 4d65b4 484a77 484a77 323353"), deep: ramp("323353 484a77 4d65b4"), edge: C("323353") },
  ink: { beach: ramp("625565 694f62 753c54 6b3e75 45293f 45293f"), deep: ramp("45293f 6b3e75 905ea9"), edge: C("45293f") }, // (nothing here is black: the owner's hub, 2026-12-28, "looks like tar")
  // (the flooded hall's basins: still and dark, no foam)
  hall: { beach: ramp("323353 323353 323353 323353 323353 323353"), deep: ramp("323353 323353 484a77"), edge: C("323353"), calm: true, bare: true },
  // (the Nasnas's marsh, the causeway: a brown rim, dark green, darker where it is deep)
  marsh: { beach: ramp("855341 676633 547e64 374e4a 165a4c 374e4a"), deep: ramp("313638 313638 374e4a"), edge: C("313638") },
  mineral: { beach: ramp("b2ba90 92a984 30e1b9 30e1b9 0eaf9b 0b8a8f"), deep: ramp("0b5e65 0b8a8f 0eaf9b"), edge: C("0b5e65") },
};
for (const r of Object.values(RAMPS)) r.bank = r.bank || r.beach;
const SPRING = ramp("92a984 0eaf9b 30e1b9 8ff8e2"); // (calm: the second of these, a step lighter in its middle and on its rings)
/** THE STEP FROM THE SHALLOW TO THE DEEP, all its numbers (the artist is softening it: change them here, nowhere else).
 * `rim`: tenths of px into the deep that are the plain edge colour, `dots` how far that colour goes on in every other pixel;
 * `line`: [from, to], tenths of px before the deep, where the broken line of light lies; `most`: how much of it there is
 * (of 1, higher: less), `sway` how far it comes and goes; `off`: px from land it keeps. */
const LINE = { rim: 16, dots: 34, line: [5, 19], most: 0.6, sway: 0.22, off: 4 };
/** The softer one (map-art-rest/FINAL/RULES-update-water-step-and-bridge.md, 22 to 25), clear water only: the walkable side
 * darkens in two bands (each [to, dotted to], tenths of px before the deep, `wave` px uneven, `from` px off land), the deep
 * is one blue whose first `rim` tenths break up into the dark teal, lighter marks (`marks`: always above, dotted above) rare;
 * `spots`: soft lighter places in it, dithered, `off` tenths of px inside; `lines`: a few still ripple lines. */
const SOFT = { ...LINE, soft: true, rim: 36, bands: [[70, 90], [30, 46]], wave: 2.2, from: 3, marks: [2.3, 1.7], most: 0.8, spots: { cell: 26, fine: 9, from: 0.92, grows: 4.5, off: 60 }, lines: { every: 6, on: 2, from: 0.93, off: 78 } };
export const STEPS = { line: LINE, soft: SOFT };
/** The one in use: the soft one (Chris, 2026-12-28). */
export const STEP_DOWN = STEPS.soft;
/** THE BANKS (Chris's shore stays: a wide see-through beach; inland the same water looked dry). Px of shore distance for one
 * step of colour: `beach` at a wide beach, `thin` everywhere else and in narrow water; `per` how the width of the water
 * makes it (its most px from land / per). */
export const BANKS = { beach: 7.5, thin: 1.2, per: 4.4 };
/** What each kind of water is: `mid` how deep it looks (0..1), `deep` whether it is too deep to walk, `flow` 1 south, 2 east. */
export const WATERS = {
  shallows: { mid: 0.3 }, deep_water: { mid: 0.3, deep: true }, rock_pool: { mid: 0.08 }, river_stones: { mid: 0.12, stones: true }, spring: { mid: 0.35, spring: true },
  current_s: { mid: 0.5, flow: 1 }, current_e: { mid: 0.5, flow: 2 }, kelp_bed: { mid: 0.55, kelp: true }, falls_pool: { mid: 0.62, falls: true },
  mineral_pool: { mid: 0.35, spring: true }, tarn_shallows: { mid: 0.3 }, still_pool: { mid: 0.45 }, black_water: { mid: 0.3, deep: true, ramp: "mist" }, black_shallows: { mid: 0.3, ramp: "mist" },
  flooded_floor: { mid: 0.25 }, hall_water: { mid: 0.3, deep: true, dark: true, ramp: "hall" }, bog_water: { mid: 0.3, deep: true, ramp: "marsh" }, bog_shallows: { mid: 0.3, ramp: "marsh" }, ink_pool: { mid: 0.3, deep: true, ramp: "ink" }, thin_stream: { mid: 0.5, flow: 1 }, seep_pool: { mid: 0.08 },
};

// ---------- fixed numbers: noise and sines ----------
const hash = (s, x, y) => { let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
const roll = (s, x, y) => hash(s, x, y) / 4294967296;
const TURN = 4096, STEP = TURN / LOOP, SIN = Float32Array.from({ length: TURN }, (_, k) => Math.round(Math.sin((2 * Math.PI * k) / TURN) * 16384) / 16384);
const turns = (u) => Math.floor(u * TURN) & (TURN - 1), RAD = 1 / (2 * Math.PI), sinOf = (rad) => SIN[turns(rad * RAD)];
/** Smooth noise 0..1 with cells of `cell` px, in a picture that repeats: made once a size, then looked up. */
const noises = new Map();
function noise(cell, s) {
  const key = cell * 1000 + s; let n = noises.get(key); if (n) return n;
  const across = Math.max(6, Math.round(200 / cell)), P = across * cell, d = new Float32Array(P * P);
  for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
    const i = Math.floor(x / cell), j = Math.floor(y / cell), u0 = x / cell - i, v0 = y / cell - j, u = u0 * u0 * (3 - 2 * u0), v = v0 * v0 * (3 - 2 * v0), i1 = (i + 1) % across, j1 = (j + 1) % across;
    d[y * P + x] = (roll(s, i, j) * (1 - u) + roll(s, i1, j) * u) * (1 - v) + (roll(s, i, j1) * (1 - u) + roll(s, i1, j1) * u) * v;
  }
  noises.set(key, (n = { P, d })); return n;
}
const mod = (a, m) => { const r = a % m; return r < 0 ? r + m : r; }, at = (n, x, y) => n.d[mod(y, n.P) * n.P + mod(x, n.P)];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// ---------- distances ----------
/** Tenths of px from every pixel to the nearest one `is` marks (10 a straight step, 14 a slanting one), at most `cap` px.
 * `src`: which code that nearest pixel has, when asked for (`codes`). */
function distance(is, W, H, cap, codes = null, src = null) {
  const top = cap * 10, n = W * H, d = new Uint16Array(n).fill(top); let some = false;
  for (let i = 0; i < n; i++) if (is[i]) { d[i] = 0; some = true; if (src) src[i] = codes[i]; }
  if (!some) return d; // (none of it here)
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    let v = d[i], from = -1, k; if (!v) continue;
    if (x && (k = d[i - 1] + 10) < v) { v = k; from = i - 1; }
    if (y) { if ((k = d[i - W] + 10) < v) { v = k; from = i - W; } if (x && (k = d[i - W - 1] + 14) < v) { v = k; from = i - W - 1; } if (x < W - 1 && (k = d[i - W + 1] + 14) < v) { v = k; from = i - W + 1; } }
    if (from >= 0) { d[i] = v; if (src) src[i] = src[from]; }
  }
  for (let y = H - 1, i = n - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--, i--) {
    let v = d[i], from = -1, k; if (!v) continue;
    if (x < W - 1 && (k = d[i + 1] + 10) < v) { v = k; from = i + 1; }
    if (y < H - 1) { if ((k = d[i + W] + 10) < v) { v = k; from = i + W; } if (x < W - 1 && (k = d[i + W + 1] + 14) < v) { v = k; from = i + W + 1; } if (x && (k = d[i + W - 1] + 14) < v) { v = k; from = i + W - 1; } }
    if (from >= 0) { d[i] = v; if (src) src[i] = src[from]; }
  }
  return d;
}
/** How wide the water is round each pixel: the most px to land (at most 14) of any within 10 px. */
function widest(d, W, H) {
  const a = new Uint8Array(W * H), b = new Uint8Array(W * H), R = 10; // (the greatest of the last 2 R + 1, kept up as it goes along: looked for afresh only when it falls out behind)
  const along = (from, to, n, step, first, cap) => {
    let m = -1, at = -1;
    for (let k = 0; k < n; k++) {
      const e = Math.min(n - 1, k + R);
      if (at < k - R || at < 0) { m = -1; for (let j = Math.max(0, k - R); j <= e; j++) { const v = from[first + j * step]; if (v >= m) { m = v; at = j; } } } else if (k + R < n) { const v = from[first + e * step]; if (v >= m) { m = v; at = e; } }
      to[first + k * step] = cap && m > 140 ? 140 : m;
    }
  };
  for (let y = 0; y < H; y++) along(d, a, W, 1, y * W, true);
  for (let x = 0; x < W; x++) along(a, b, H, W, x, false);
  return b;
}
/** A box blur, `r` px each way, three times over: soft steps. */
function blur(a, W, H, r) {
  const n = 2 * r + 1; let b = new Float32Array(a.length);
  for (let k = 0; k < 3; k++) {
    for (let y = 0; y < H; y++) { let s = 0; const o = y * W; for (let x = -r; x <= r; x++) s += a[o + Math.min(W - 1, Math.max(0, x))]; for (let x = 0; x < W; x++) { b[o + x] = s / n; s += a[o + Math.min(W - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
    for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = 0; y < H; y++) { a[y * W + x] = s / n; s += b[Math.min(H - 1, y + r + 1) * W + x] - b[Math.max(0, y - r) * W + x]; } }
  }
  return a;
}

// ---------- the world ----------
/**
 *   w, h        the map in px
 *   kinds       one row a code: { water: a row of WATERS, or null for land; sand, beach (its wet edge darkens), rock, built }
 *   codes       (x0, y0, w, h) -> Uint8Array: which code each pixel has (also outside the map: its rim goes on)
 *   touches     (x0, y0, w, h) -> whether any water can lie there (cheap; optional)
 *   bottom      (code, x, y) -> the ground's own colour there, 0xrrggbb, or -1: seen through the water at the shore
 *   far         (x, y) -> px to the nearest shore, up to 128, coarse (optional): far out the sea has long swells
 *   wide        (x, y) -> how wide the water is there: the most px from land of any water near by (optional)
 *   shoreline   whether a broken line of light runs along the shore (caves: else dark water by dark rock is hard to see)
 *   falls       [{x, y}]: the foot of each waterfall; springs [{x, y, r}]: their middles and half their width
 *   posts       [{x, y, r}]: what stands in the water (px, its foot): rings round it, the current bends past it
 *   rain        whether rings of rain fall on it; `ramp`: a name in RAMPS for all of it (a cave's), under the kinds' own
 */
export function waterWorld(o) { return { falls: [], springs: [], posts: [], rain: false, ramp: null, bottom: () => -1, touches: () => true, far: null, wide: null, shoreline: false, ...o }; }
/** A world from a mask: `mask` one byte a pixel: 0 land, 1 water to wade in, 2 deep. */
export function maskWorld({ w, h, mask, sand = true, bottom = () => -1, ...rest }) {
  return waterWorld({ w, h, kinds: [{ sand, beach: sand, soft: !sand }, { water: WATERS.shallows }, { water: WATERS.deep_water }], bottom, ...rest,
    codes: (x0, y0, cw, ch) => { const out = new Uint8Array(cw * ch); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) out[y * cw + x] = mask[Math.min(h - 1, Math.max(0, y0 + y)) * w + Math.min(w - 1, Math.max(0, x0 + x))]; return out; } });
}

const nearest = new Map(COLOURS.map((c, k) => [c, k + 1]));
/** Any colour as its place in the palette (the nearest one). */
export function indexOf(c) {
  let k = nearest.get(c); if (k) return k;
  let bd = 1e9; COLOURS.forEach((p, q) => { const x = ((p >> 16) & 255) - ((c >> 16) & 255), y = ((p >> 8) & 255) - ((c >> 8) & 255), z = (p & 255) - (c & 255), d = x * x * 3 + y * y * 6 + z * z * 2; if (d < bd) { bd = d; k = q + 1; } });
  nearest.set(c, k); return k;
}

/** Runs a generator to its end. */
export function finish(it) { let r = it.next(); while (!r.done) r = it.next(); return r.value; }

const RING = new Map();
/** The pixels of a ring `r` px wide (flat, as lying on the water): [dx, dy, a piece of 24 degrees]. */
export function ring(r) {
  const key = Math.round(r * 4); let l = RING.get(key); if (l) return l;
  const rx = key / 4, ry = Math.max(2, rx * 0.45), seen = new Set(); l = [];
  for (let a = 0; a < 360; a += 3) { const x = Math.round(rx * SIN[turns(a / 360 + 0.25)]), y = Math.round(ry * SIN[turns(a / 360)]), k = x * 1000 + y; if (!seen.has(k)) { seen.add(k); l.push([x, y, Math.floor(a / 24)]); } }
  RING.set(key, l); return l;
}

const PUFFS = 46;
/** The foam at a waterfall's foot: small round puffs that swell where the water lands, drift off and thin out. */
function puff(f, k, t, put) {
  const a = roll(81, k, 1) - 0.5, u = (t + (hash(82, k, 2) & 15)) & 15, far = roll(83, k, 3), near = 1 - Math.abs(a), X = Math.round(f.x + a * 92 + a * u * 1.1), Y = Math.round(f.y - 15 + far * far * 13 * near + u * (0.5 + far * 0.7)), size = 2.1 + roll(84, k, 4) * 1.9;
  const r = size * (u < 4 ? 0.55 + u * 0.15 : 1 - (u - 4) * 0.055), old = u > 10, R = Math.ceil(r);
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d = Math.sqrt(x * x + y * y * 1.5); if (d > r || (old && (X + x + Y + y) & 1)) continue; // (its last frames: only every other pixel)
    put(X + x, Y + y, t, !old && u < 8 && d < r - 1.1 && y <= 0 ? FOAM : PALE); // (white on top, pale at its rim and below)
  }
}

const ROWS = 3; // (rows of water worked out in one go: a slow phone shows a frame in between)
/** The frames of w x h pixels from (x0, y0). `land`: the picture of the ground there (RGBA), for the sand that darkens;
 * `cover`: one byte a pixel, 1 where something lies over the water (a bridge, a leaf): left alone. Returns null without
 * water, else { x0, y0, w, h, top, rows, n, data } : data[(t * rows + row) * w + x], a palette place (+128: bright), 0 none.
 * `n`: how many frames: all 16, or 1 (the still picture, or the first one while the rest are being made). */
export function* bake(world, x0, y0, w, h, land = null, cover = null, n16 = LOOP) {
  const M = MARGIN, W = w + 2 * M, H = h + 2 * M, K = world.kinds;
  if (!world.touches(x0 - 3, y0 - 3, w + 6, h + 6)) return null;
  const code = world.codes(x0 - M, y0 - M, W, H), n = W * H, wat = new Uint8Array(n), dry = new Uint8Array(n), sandy = new Uint8Array(n), firm = new Uint8Array(n), rocky = new Uint8Array(n), soil = new Uint8Array(n), hard = new Uint8Array(n), deep = new Uint8Array(n), notDeep = new Uint8Array(n), mid = new Float32Array(n);
  let any = false, anyDeep = false;
  for (let i = 0; i < n; i++) {
    const k = K[code[i]], q = k && k.water;
    if (q) { wat[i] = 1; any = true; mid[i] = q.mid; if (q.deep) { deep[i] = 1; anyDeep = true; } } else { dry[i] = 1; if (k && k.sand) sandy[i] = 1; else firm[i] = 1; if (k && k.rock) rocky[i] = 1; if (k && k.soft) soil[i] = 1; else hard[i] = 1; }
    if (!deep[i]) notDeep[i] = 1;
  }
  if (!any) return null;
  yield;
  const near = new Uint8Array(n), d = distance(dry, W, H, M - 2, code, near); yield; const ds = distance(sandy, W, H, M - 2); yield; const dg = distance(firm, W, H, M - 2); yield; const dr = distance(rocky, W, H, 6), de = distance(soil, W, H, 6); yield; const dh = distance(hard, W, H, 6);
  yield;
  const SD = world.step || STEP_DOWN; // (`step`: another one of STEPS, for a comparison)
  const dl = distance(wat, W, H, 8), dd = anyDeep ? distance(notDeep, W, H, 8) : null, d2 = anyDeep ? distance(deep, W, H, SD.soft ? 11 : 8) : null;
  yield; blur(mid, W, H, 9); yield; const wide = widest(d, W, H);
  yield;
  let r0 = h, r1 = -1; // (only the rows with water, or sand it wets)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y + M) * W + x + M; if (wat[i] || (dl[i] <= 50 && K[code[i]] && K[code[i]].beach)) { if (y < r0) r0 = y; r1 = y; break; } }
  if (r1 < 0) return null;
  const rows = r1 - r0 + 1, N = rows * w, data = new Uint8Array(N * n16);
  const FR = n16, n14 = noise(14, 5), n5 = noise(5, 31), n6 = noise(6, 8), n5b = noise(5, 4), n18 = noise(18, 51), n8 = noise(8, 21), n20 = noise(20, 41), n7 = noise(7, 9), n3 = noise(3, 2), n26 = noise(26, 57), n9 = noise(9, 58), n40 = noise(40, 60), n22 = noise(22, 61), nF = noise(16, 71), n7f = noise(7, 73);
  const posts = world.posts.filter((p) => p.x > x0 - 40 && p.x < x0 + w + 40 && p.y > y0 - 40 && p.y < y0 + h + 40);
  for (let y = r0; y <= r1; y++) {
    if ((y - r0) % ROWS === ROWS - 1) yield;
    for (let x = 0; x < w; x++) {
      const o = (y - r0) * w + x; if (cover && cover[y * w + x]) continue;
      const i = (y + M) * W + x + M, X = x0 + x, Y = y0 + y, kind = K[code[i]], shoreN = at(n14, X, Y), runP = turns(shoreN * 5 * RAD);
      if (!wat[i]) { // sand the last wave wetted
        if (!kind || !kind.beach || dl[i] > 50 || !land) continue;
        const q = (y * w + x) * 4; if (land[q + 1] > land[q]) continue; // (a tuft lies there)
        const c = land[q] >= 200 ? WET1 : WET2, back = runP + turns(-0.9 * RAD);
        for (let t = 0; t < FR; t++) if (dl[i] <= 32 + 16 * SIN[(back + t * STEP) & (TURN - 1)]) data[t * N + o] = c;
        continue;
      }
      const q = kind.water, R = RAMPS[q.ramp || world.ramp || "clear"], sand = ds[i] <= dg[i] + 20, bank = dg[i] < ds[i] - 20, line = sand ? R.beach : R.bank, D = d[i] / 10, odd = (X + Y) & 1;
      const span = !sand ? 0 : world.wide ? world.wide(X, Y) : wide[i] >= 130 ? 99 : wide[i] / 10, step = sand ? Math.min(BANKS.beach, Math.max(BANKS.thin, span / BANKS.per)) : BANKS.thin, thin = step < BANKS.beach - 0.1, rough = Math.min(1, Math.max(0.15, step / BANKS.beach));
      // the slow light: three trains of waves
      const p1 = turns((X + 0.35 * Y) / 48), p2 = turns((0.4 * X - Y) / 32), p3 = turns((0.25 * X + 0.75 * Y) / 24 + 1.3 * RAD);
      const noiseR = ((shoreN - 0.5) * 1.3 + (at(n5, X, Y) - 0.5) * 0.7) * rough;
      // (a thin bank, then flat teal, one step darker some px in: no dots there)
      const shallow = (thin ? Math.min(3, D / step) + Math.min(1, Math.max(0, (D - 5) / 8)) : Math.min(3.3, D / step) + 0.1) + Math.min(1, Math.max(0, mid[i] - 0.3)) * 4.2 * Math.min(1, D / 14), th = Math.min(odd ? 0.72 : 0.5, BAYER[(Y & 3) * 4 + (X & 3)] < 3.2 ? 0.3 : 1), base = shallow + noiseR + 1 - th, last = line.length - 1;
      const glint = q.spring || shallow < 1 ? 0 : 1, runs = q.flow ? 1 : 0;
      let f1 = 0, f2 = 0; if (runs) { const along = q.flow === 1 ? Y : X, across = q.flow === 1 ? X : Y; f1 = across / 9; f2 = turns(along / 32); }
      const flowOff = runs ? turns((q.flow === 1 ? X : Y) * 0.7 * RAD) : 0;
      // what lies on the bottom, for the first steps of the ramp
      let c0 = line[0], ripple = false, peb = 0;
      if (q.deep !== true && R.clear) {
        const b = world.bottom(near[i], X, Y); if (b >= 0) c0 = indexOf(b);
        ripple = sand && SIN[turns((Y + 2.2 * sinOf(X / 9) + at(n20, X, Y) * 9) / 6.5)] > 0.86;
        if (D > 1.5 && roll(77, X >> 1, Y >> 1) > 0.965) peb = roll(5, X, Y) > 0.7 ? PEBBLE2 : PEBBLE;
      }
      // the deep: broad swells, long broken crests far out
      let s1 = 0, s2 = 0, dn = 0, sea = 0, crest = false;
      if (q.deep) { s1 = turns((Y + 0.35 * X + 6 * sinOf(X / 37)) / 44); s2 = turns((X * 0.8 - Y * 0.3) / 61); dn = (at(n18, X, Y) - 0.5) * 0.8; sea = world.far && R.clear ? Math.min(1, Math.max(0, (world.far(X, Y) - 56) / 32)) : 0; crest = sea > 0.6 && at(n22, X, Y * 3) > 0.36; }
      const soft = SD.soft && R.clear && !R.mist, bay = (BAYER[(Y & 3) * 4 + (X & 3)] + 0.5) / 16;
      const deepEdge = !q.deep ? false : soft ? dd[i] <= SD.rim && bay < 1 - dd[i] / SD.rim : dd[i] <= SD.rim || (dd[i] <= SD.dots && !odd);
      let band = -1; if (soft && !q.deep && d2 && D > SD.from) { const nd = d2[i] + 10 * SD.wave * (at(n8, X, Y) - 0.5); SD.bands.forEach(([a, b], k) => { if (nd <= a || (nd <= b && bay < 0.5)) band = line[4 + k]; }); }
      let still2 = false; if (soft && q.deep) { const s = SD.spots, l = SD.lines, k = at(n26, X, Y) + 0.35 * at(n9, X, Y); still2 = (dd[i] > s.off && k > s.from && bay < (k - s.from) * s.grows) || (dd[i] > l.off && mod(Y, l.every) === l.on && roll(59, Math.floor(X / 3), Y) > l.from && at(n40, X, Y) > 0.45); }
      const lip = !q.deep && d2 && d2[i] > SD.line[0] && d2[i] <= SD.line[1] && D > SD.off, lipN = lip ? at(n8, X, Y) : 0, lipP = lip ? turns((X / 9 + Y / 7) * RAD) : 0;
      const nearShore = D <= 4.4 && !R.bare, foamOk = nearShore && at(n6, X, Y) > (wide[i] < 70 ? 0.55 : 0.22) && (!bank || dr[i] < 40), trailOk = nearShore && !bank && at(n5b, X, Y) > 0.55, shade = bank && D <= 1.3 && de[i] <= dh[i] + 10, lit = world.shoreline && D <= 1.3 && at(n7, X, Y) > 0.3;
      const ripples = R === RAMPS.clear && thin && !q.deep && !q.spring && !runs && D > 4 && roll(91, Math.floor(X / 5), Y) > 0.93 && roll(92, Math.floor(X / 5), Y >> 2) > 0.55;
      // a spring's rings; the current's lanes; the foot of the falls; weed
      let heart = 0, ringAt = false; if (q.spring) { let best = 1e9, r = 1; for (const c of world.springs) { const e = Math.sqrt((X - c.x) ** 2 + ((Y - c.y) * 1.3) ** 2); if (e < best) { best = e; r = c.r || 12; } } heart = best <= r * 0.38 || (best <= r * 0.6 && odd) ? 1 : 0; ringAt = !heart && D > 5 && at(n6, X, Y) > 0.3; }
      let lane = 0, streak = 0, from = 0;
      if (runs) {
        let ax = X, ay = Y; for (const p of posts) { const e = Math.sqrt((X - p.x) ** 2 + (Y - p.y) ** 2); if (e < 40) { const k = 7 * Math.exp(-e / 11); ax += (k * (X - p.x)) / (e + 2); ay += (k * (Y - p.y)) / (e + 2); } }
        const along = q.flow === 1 ? ay : ax, across = q.flow === 1 ? ax : ay; lane = Math.floor(across + 1.6 * sinOf(along / 15));
        const off = 2 + Math.floor(roll(6, lane, 13) * 18), step = q.flow === 1 ? W : 1, runsAt = (j) => { const k = K[code[j]]; return k && k.water && k.water.flow; }; // (each streak begins and ends at its own place, not all at the line where the current does)
        if (roll(3, lane, 7) > 0.5 && runsAt(i - off * step) && runsAt(i + (off >> 1) * step)) { streak = 9 + roll(5, lane, 11) * 14; from = along + roll(4, lane, 9) * 32; }
      }
      let fd = 1e9, side = 0; if (q.falls && world.falls.length) { let near2 = world.falls[0]; for (const f of world.falls) if (Math.abs(f.x - X) < Math.abs(near2.x - X)) near2 = f; side = Math.max(0, Math.abs(X - near2.x) - 40); fd = Y - near2.y + 9 + (at(nF, X, Y) - 0.5) * 8; }
      const ringy = fd > 16 && fd < 60 && side < 44 && at(n7f, X, Y) > 0.5;
      let stone = 0; if (q.stones) { const b = world.bottom(code[i], X, Y); if (b >= 0) { const r = (b >> 16) & 255, g = (b >> 8) & 255, bl = b & 255; if (Math.abs(bl - r) < 40 && r * 0.3 + g * 0.59 + bl * 0.11 > 90) stone = indexOf(b); } }
      const veil = R.mist && !q.spring && D < 11 && odd; let glintRow = -1, g1 = false;
      for (let t = 0; t < FR; t++) {
        const T = t * STEP, m = TURN - 1; let L = SIN[(p1 + T) & m] + SIN[(p2 + T) & m] + SIN[(p3 - T) & m];
        if (runs) L = SIN[turns(f1 + 1.6 * RAD * SIN[(f2 - 2 * T) & m])] * SIN[(f2 - 2 * T + flowOff) & m] * 2.2;
        const blob = L <= 1.15 ? 0 : L >= 2.35 ? 1 : (L - 1.15) / 1.2;
        let c;
        if (q.deep) {
          if (deepEdge) c = R.edge;
          else if (soft) { const v = SIN[(s1 - T) & m] + 0.55 * SIN[(s2 + T) & m] + blob * 1.5 + dn; c = v > SD.marks[0] || (v > SD.marks[1] && !odd && at(n5, X, Y) > 0.5) || still2 ? R.deep[2] : R.deep[1]; if (crest && SIN[(s1 - T) & m] >= 0.992) c = GLINT; }
          else if (R.calm) { // (few and wide: two long slow waves and a broad noise, their rims thinned out over some 10 px)
            const v = SIN[(turns((Y + 0.3 * X + 9 * sinOf(X / 41)) / 92) - T) & m] * 0.5 + SIN[(turns((X * 0.7 - Y * 0.4) / 118) + T) & m] * 0.45 + (at(n20, X, Y) - 0.5) * 0.35;
            c = v > 0.16 + BAYER[(Y & 3) * 4 + (X & 3)] * 0.022 ? R.deep[2] : R.deep[1];
          } else {
            const a = SIN[(s1 - T) & m], v = (a + 0.55 * SIN[(s2 + T) & m] + blob * 1.5) * (1 - sea) + a * 1.3 * sea + dn;
            c = v < -0.75 || (v < -0.1 && !odd) ? R.deep[0] : sea < 0.6 && (v > 1.9 || (v > 1.1 && !odd)) ? R.deep[2] : R.deep[1];
            if (crest) { if (a >= 0.992) c = GLINT; else if (a >= 0.93 || (a > 0.8 && !odd)) c = R.deep[2]; }
          }
        } else if (q.spring) c = SPRING[1 + (heart || (ringAt && Math.abs(mod(D - (8 * t) / LOOP, 8) - 4) < 0.55) ? 1 : 0)]; // (its rings follow the shore and drift slowly inward)
        else {
          let e = Math.floor(base - blob * 0.9 * rough); e = e < 0 ? 0 : e > last ? last : e;
          c = peb && e <= 2 ? peb : ripple && e <= 1 ? line[e + 1] : e ? line[e] : c0; if (band >= 0) c = band;
          if (lip && lipN + SD.sway * SIN[(lipP + T) & m] > SD.most) c = GLINT;
        }
        if (q.kelp && D > 3 && at(n7, X + Math.round(1.2 * SIN[(turns((Y / 9) * RAD) + T) & m]), Y) > 0.56) c = at(n3, X, Y) > 0.6 ? WEED2 : WEED;
        if (stone) c = stone;
        if (glint && L > 2.2) { if (glintRow !== t >> 2) { glintRow = t >> 2; g1 = roll(90 + glintRow, Math.floor(X / 3), Y) > (R.calm ? 0.95 : 0.86); } if (g1) c = GLINT; }
        if (ringy && Math.abs(mod(fd - (22 * t) / LOOP, 22) - 11) > 10.3) c = GLOW;
        if (ripples && (Y & 3) === (t >> 2)) c = STREAK;
        if (streak) { const pos = mod(from - 2 * t, 32); if (pos < streak) c = pos > streak - 4 ? GLOW : STREAK; }
        if (nearShore) {
          const run = 1.6 + 1.5 * SIN[(runP + T) & m], foam = foamOk && D <= run;
          if (foam) c = FOAM; else if (trailOk && D > run && D <= run + 1.2) c = PALE; else if (shade) c = R.clear ? BANK : R.edge; else if (lit && !foam) c = GLOW;
        }
        if (veil && c !== FOAM && at(n22, X + Math.round(6 * SIN[(T + turns(Y / 60)) & m]), Y * 2) > 0.53 + D * 0.018) c = PALE;
        data[t * N + o] = c;
      }
    }
  }
  yield;
  // rings: round what stands in the water, and of rain
  const put = (X, Y, t, c) => { const x = X - x0, y = Y - y0; if (x < 0 || x >= w || y < r0 || y > r1) return; const i = (y + M) * W + x + M; if (wat[i] && !(cover && cover[y * w + x])) data[t * N + (y - r0) * w + x] = c; };
  for (const f of world.falls) if (f.x > x0 - 90 && f.x < x0 + w + 90 && f.y > y0 - 70 && f.y < y0 + h + 30) for (let k = 0; k < PUFFS; k++) for (let t = 0; t < FR; t++) puff(f, k, t, put);
  if (FR > 1) for (const p of posts) for (let t = 0; t < LOOP; t++) for (const second of [0, 8]) { const k = (t + (hash(13, p.x, p.y) & 15) + second) & 15; for (const [dx, dy, part] of ring(p.r + 0.55 * k)) if (!(k >= 10 || second) || part & 1) put(p.x + dx, p.y + dy, t, k < 8 && !second ? PALE : GLOW); }
  else for (const p of posts) for (const [dx, dy] of ring(p.r + 2)) put(p.x + dx, p.y + dy, 0, PALE);
  if (world.rain && FR > 1) for (let j = Math.floor((y0 - 8) / 40); j * 40 < y0 + h + 8; j++) for (let k = Math.floor((x0 - 10) / 40); k * 40 < x0 + w + 10; k++) {
    const r = hash(17, k, j), X = k * 40 + (r % 40), Y = j * 40 + ((r >>> 8) % 40), s = (r >>> 16) & 15;
    for (let u = 0; u < 7; u++) for (const [dx, dy, part] of ring(1.5 + 0.8 * u)) if (u < 5 || part & 1) put(X + dx, Y + dy, (s + u) & 15, u < 4 ? PALE : GLOW);
  }
  return { x0, y0, w, h, top: r0, rows, n: FR, data };
}

/** The dark line where a soft bank meets water (px of grass or earth touching it; sand, snow, ice, rock and floors have none), laid once into the ground's own picture. */
export function banks(world, x0, y0, w, h, out) {
  const W = w + 2, code = world.codes(x0 - 1, y0 - 1, W, h + 2), K = world.kinds, wet = (i) => K[code[i]] && K[code[i]].water;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y + 1) * W + x + 1, k = K[code[i]]; if (!k || k.water || !k.soft) continue; if (wet(i - 1) || wet(i + 1) || wet(i - W) || wet(i + W)) { const c = COLOURS[EDGE_LINE - 1], o = (y * w + x) * 4; out[o] = c >> 16; out[o + 1] = (c >> 8) & 255; out[o + 2] = c & 255; } }
}
/** Lays one frame of a piece into an RGBA picture of the same place. */
export function lay(p, t, out) {
  const N = p.rows * p.w; for (let i = 0, o = p.top * p.w * 4; i < N; i++, o += 4) { const k = p.data[t * N + i]; if (k) { const c = COLOURS[(k & 127) - 1]; out[o] = c >> 16; out[o + 1] = (c >> 8) & 255; out[o + 2] = c & 255; out[o + 3] = 255; } }
}

const brights = new WeakMap();
/** Where in the world a piece has anything that shines after dark (foam, glints), in any of its frames: {x0, y0, x1, y1}, or null. Looked for once. */
export function brightOf(p) {
  let b = brights.get(p); if (b !== undefined) return b;
  let x0 = p.w, x1 = -1, y0 = p.rows, y1 = -1; const N = p.rows * p.w, d = p.data;
  for (let i = 0; i < d.length; i++) if (d[i] > BRIGHT) { const j = i % N, x = j % p.w, y = (j - x) / p.w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  b = x1 < 0 ? null : { x0: p.x0 + x0, y0: p.y0 + p.top + y0, x1: p.x0 + x1 + 1, y1: p.y0 + p.top + y1 + 1 }; brights.set(p, b); return b;
}

// ---------- on the screen ----------
const little = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
/** For canvases filled dot by dot again and again: they stay in the computer's own memory. On a phone's graphics chip, with
 * many of them filled every frame (the Tide leviathan's island), some came out empty: the still ground showed there in squares. */
export const KEPT = { willReadFrequently: true };
const packed = (c) => (little ? (0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16)) >>> 0 : ((c << 8) | 255) >>> 0);
/** `canvas(w, h)` makes one. `cost`: ms the last few new frames took; `pace`: 1 every frame of the loop, 2 every other, 0
 * still: it steps down by itself where a new frame costs too much (an old phone). */
export function waterShow({ canvas }) {
  const LUT = new Uint32Array(256), MOON = new Uint32Array(256), pale = packed(0xc7dcd0); COLOURS.forEach((c, k) => { LUT[k + 1] = LUT[k + 1 + BRIGHT] = packed(c); MOON[k + 1 + BRIGHT] = pale; });
  const free = [], held = new Map(), images = new Map(); let tick = 0; // (images: one for each width of a piece, to fill in)
  const self = { cost: 0, pace: 1, draws: 0, spent: 0, draw, glow, wade, drop, frameAt };
  /** Which frame of the loop shows now. */
  function frameAt(now, still) { if (still || !self.pace) return 0; const t = Math.floor(now / FRAME_MS) % LOOP; return t - (t % self.pace); }
  function picture(p, t, table, slot) {
    let h = held.get(p); if (!h) held.set(p, (h = {}));
    h.at = tick; let s = h[slot]; if (s && s.t === t && s.c.width >= p.w && s.c.height >= p.rows) return s.c;
    if (!s) { s = h[slot] = free.pop() || { c: canvas(p.w, p.h) }; s.t = -1; if (s.c.width < p.w || s.c.height < p.rows) { s.c.width = p.w; s.c.height = p.h; } s.g = s.c.getContext("2d", KEPT); }
    let im = images.get(p.w); if (!im || im.image.height < p.rows) { const image = new ImageData(p.w, Math.max(p.h, p.rows, im ? im.image.height : 0)); images.set(p.w, (im = { image, words: new Uint32Array(image.data.buffer) })); }
    const N = p.rows * p.w, d = p.data, b = t * N; for (let i = 0; i < N; i++) im.words[i] = table[d[b + i]];
    s.g.putImageData(im.image, 0, 0, 0, 0, p.w, p.rows); s.t = t; self.draws++; return s.c;
  }
  /** Draws the pieces (those in view) at the time `now`. */
  function draw(ctx, pieces, now, { still = false } = {}) {
    const all = frameAt(now, still), t0 = performance.now(), n0 = self.draws; tick++;
    for (const p of pieces) if (p) ctx.drawImage(picture(p, p.n > 1 ? all : 0, LUT, "day"), 0, 0, p.w, p.rows, p.x0, p.y0 + p.top, p.w, p.rows);
    self.spent += performance.now() - t0;
    if (self.draws - n0 >= Math.max(1, pieces.length >> 1)) { self.cost += (performance.now() - t0 - self.cost) * 0.12; if (++since > 20) { since = 0; if (self.cost > SLOW * self.pace && self.pace && self.pace < 4) self.pace *= 2; } }
    if (tick % 64 === 0) drop();
  }
  let since = 0; const SLOW = 7; // (ms a new frame may take at 6.7 a second before it is drawn half as often)
  /** The moon on the water: foam, glints and the line of light again, pale, over the dark (call it after the light). */
  function glow(ctx, pieces, k) {
    if (!(k > 0.01)) return; ctx.save(); ctx.globalAlpha *= k;
    for (const p of pieces) if (p) { const h = held.get(p), t = h && h.day ? h.day.t : 0; ctx.drawImage(picture(p, t, MOON, "moon"), 0, 0, p.w, p.rows, p.x0, p.y0 + p.top, p.w, p.rows); }
    ctx.restore();
  }
  /** Gives the canvases of pieces no longer seen back. */
  function drop(all = false) { for (const [p, h] of held) if (all || tick - h.at > 30) { for (const s of [h.day, h.moon]) if (s) free.push(s); held.delete(p); } while (free.length > 8) free.pop(); }

  // ----- standing in it -----
  const spans = new WeakMap(); let reader = null;
  /** The runs of drawn pixels in one row of a picture ([from, to] in its own px), read once. */
  function runsOf(img, sx, sw, row) {
    let m = spans.get(img); if (!m) spans.set(img, (m = new Map()));
    const key = `${sx},${sw},${row}`; let l = m.get(key); if (l) return l;
    l = []; try {
      if (!reader || reader.canvas.width < sw) reader = canvas(Math.max(128, sw), 1).getContext("2d", { willReadFrequently: true });
      reader.clearRect(0, 0, sw, 1); reader.drawImage(img, sx, row, sw, 1, 0, 0, sw, 1); const a = reader.getImageData(0, 0, sw, 1).data; let from = -1;
      for (let x = 0; x <= sw; x++) { const on = x < sw && a[x * 4 + 3] > 120; if (on && from < 0) from = x; if (!on && from >= 0) { l.push([from, x]); from = -1; } }
    } catch { /* a picture that can't be read has no waterline */ }
    m.set(key, l); return l;
  }
  /** Draws something that stands at (x, y) in water `cut` px deep: `paint` draws it as on land; its pictures lose their
   * last rows, a line of foam runs along where they end, and a ring goes out from it. `wet(x, y)`: water there? */
  function wade(ctx, x, y, cut, now, paint, wet = () => true, still = false) {
    const level = Math.round(y) - cut, own = Object.prototype.hasOwnProperty.call(ctx, "drawImage"), plain = ctx.drawImage, b = ctx.getTransform(); let best = null;
    ctx.drawImage = function (img, ...a) {
      const m = ctx.getTransform(); let [sx, sy, sw, sh, dx, dy, dw, dh] = a.length >= 8 ? a : a.length >= 4 ? [0, 0, img.width, img.height, ...a] : [0, 0, img.width, img.height, a[0], a[1], img.width, img.height];
      if (m.b || m.c || sh <= 0 || dh <= 0) return plain.call(ctx, img, ...a);
      const ky = m.d / b.d, top = (m.f - b.f) / b.d + dy * ky, bottom = top + dh * ky; if (bottom - top < 16) return Math.abs((top + bottom) / 2 - y) < 5 ? undefined : plain.call(ctx, img, ...a); // (its shadow: the water hides it)
      if (bottom <= level) return plain.call(ctx, img, ...a);
      if (top >= level) return undefined; // (all of it under water)
      const part = (level - top) / (bottom - top), rows = Math.max(1, Math.round(sh * part)); sh = rows; dh *= part;
      const kx = m.a / b.a, left = (m.e - b.e) / b.a + dx * kx;
      if (!best || dw * Math.abs(kx) >= best.w) best = { img, sx, sw, row: sy + rows - 1, left, k: (dw / sw) * kx, w: dw * Math.abs(kx) };
      return plain.call(ctx, img, sx, sy, sw, sh, dx, dy, dw, dh);
    };
    try { paint(); } finally { if (own) ctx.drawImage = plain; else delete ctx.drawImage; }
    if (!best) return;
    const t = still ? 0 : Math.floor(now / FRAME_MS), k = still ? 2 : t & 7; let lo = 1e9, hi = -1e9;
    for (const [a, b] of runsOf(best.img, best.sx, best.sw, best.row)) {
      const p = Math.round(best.left + a * best.k), q = Math.round(best.left + b * best.k), l = Math.min(p, q), r = Math.max(p, q); lo = Math.min(lo, l); hi = Math.max(hi, r);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(l, level, r - l, 1); ctx.fillStyle = "#8ff8e2"; for (let u = l; u < r; u++) if ((u + (t >> 1)) % 5 === 0) ctx.fillRect(u, level, 1, 1);
    }
    if (hi <= lo) return;
    const mid = Math.round((lo + hi) / 2); ctx.fillStyle = k < 5 ? "#c7dcd0" : "#8ff8e2";
    for (const [dx, dy, part] of ring((hi - lo) * 0.42 + 3 + 0.7 * k)) if (dy >= 0 && (k < 6 || part & 1) && wet(mid + dx, level + 1 + dy)) ctx.fillRect(mid + dx, level + 1 + dy, 1, 1);
  }
  return self;
}
