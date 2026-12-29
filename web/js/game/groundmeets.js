// Where two of the new grounds meet, and the tall grass's edge (Chris, 2026-12-29: "at the edge of the tall grass it doesn't
// seem to integrate or interact well with the surrounding textures, like it seems to abruptly cut off"). The numbers are
// the artist's: map-art-rest/FINAL/LIST.md, "FOR THE CODE HELPER: borders and the tall grass edge, the one valid table";
// pictures tall-grass-edge-1.png and grounds-borders-1.png. DRAWING ONLY, and pure: no page code here.
//
//   MEETS        THE TABLE of the pairs: another pair is another row. (Earth and snow: snowground.js LIPS.)
//   BESIDE       the tall grass's: what grows round it on each kind of neighbour
//   tuftsIn      every tuft of a place, worked out once a map in cells of CELL px and kept on the plan: softground.js paint()
//                lays them into the ground's picture once, grassBefore() draws a few again over a creature's legs
// What counts as tall grass (it hides, it slows) is the map's tiles, as ever: nothing here is asked about that.
import { hash, roll, soft } from "./groundrules.js";
import { FAR, away } from "./snowground.js";

const EARTH = ["dirt", "packed_earth", "bare_ground"], GRASS = ["grass", "moss_grass"];
/** `reach`: how far single pixels of each lie in the other (px), `share` how thickly; `thing`: what lies across besides, on the first one's side unless said. */
export const MEETS = [
  { a: EARTH, b: ["forest_floor"], reach: 6, share: 1, thing: "leaf" },
  { a: GRASS, b: ["mud"], reach: 5, share: 1, thing: "blade" },          // (low tufts standing out into the mud)
  { a: ["sand"], b: ["wet_sand"], reach: 9, share: 0.5, thing: "damp" },  // (the dry sand darkens in four steps)
  { a: ["cave_floor"], b: ["rubble"], reach: 9, share: 1, thing: "shard" },
  { a: ["cooled_crust"], b: ["ash"], reach: 10, share: 1, thing: "dust" },
];
/** Tall grass by its neighbour: `loose` the tufts outside, `dens` how many, `gap` the share of ground seen between the stalks at the edge, `bits` lying there. */
export const BESIDE = {
  short: { loose: "short", dens: 1, gap: 0 }, earth: { loose: "dry", dens: 0.8, gap: 0.12, bits: "crumb" }, leaves: { loose: "dry", dens: 0.8, gap: 0.12, bits: "leaf" }, mud: { loose: "dry", dens: 0.7, gap: 0.12, bits: "crumb" },
  sand: { loose: "pale", dens: 0.45, gap: 0.4 }, snow: { loose: "snowy", dens: 0.6, gap: 0.2 }, water: { loose: "reed", dens: 0.5, gap: 0, tile: true }, wall: { loose: "", dens: 0, gap: 0, tile: true },
};
/** The tufts' pictures: eight shapes across (0-2 upright, 3-4 leaning left, 5-6 right, 7 splayed), three heights down (low, mid, high), each in a cell of 20 x 20 with its foot at (10, 18). */
const KINDS = ["green", "dry", "pale", "snowy", "reed"], LOW = 0, MID = 1, HIGH = 2, SIDE = 20, FOOT_X = 10, FOOT_Y = 18;
export const tuftFile = (kind) => `battle/things/tufts_${kind}.png`;
export const TUFT_FILES = KINDS.map(tuftFile);
/** The neighbour's row of BESIDE. */
const besideOf = (id, fam) => (fam === "water" ? "water" : fam === "raised" || fam === "hot" || !id ? "wall" : id === "snow" || id === "ice" ? "snow" : id === "mud" ? "mud" : id === "forest_floor" ? "leaves" : fam === "plant" ? "short" : fam === "sand" ? "sand" : "earth");

/** What a plan wants drawn at its borders, worked out once: {rows, tall, near(tx0, ty0, tx1, ty1), kinds}. */
export function meetPlan(plan) {
  if (plan.meets) return plan.meets;
  const { ids, fam, cols, rows, low, over } = plan, pairs = [], tall = ids.indexOf("tall_grass"), side = ids.map((id, k) => BESIDE[besideOf(id, fam[k])]);
  for (const row of MEETS) for (const a of row.a) for (const b of row.b) { const i = ids.indexOf(a), j = ids.indexOf(b); if (i > 0 && j > 0) pairs.push({ ...row, a: i, b: j }); }
  // (tile by tile which pairs and whether tall grass lies within two tiles: a piece without any has nothing to do)
  const at = new Uint32Array(cols * rows), bit = ids.map((_, k) => (k && k < 31 ? 1 << k : 0));
  if (pairs.length || tall > 0) for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { let m = 0; for (let j = Math.max(0, y - 2); j <= Math.min(rows - 1, y + 2); j++) for (let i = Math.max(0, x - 2); i <= Math.min(cols - 1, x + 2); i++) m |= (bit[low[j * cols + i]] || 0) | (bit[over[j * cols + i]] || 0); at[y * cols + x] = m; }
  const near = (x0, y0, x1, y1) => { let m = 0; for (let y = Math.max(0, y0 >> 4); y <= Math.min(rows - 1, y1 >> 4); y++) for (let x = Math.max(0, x0 >> 4); x <= Math.min(cols - 1, x1 >> 4); x++) m |= at[y * cols + x]; return m; };
  const has = (m, k) => k > 0 && (m & bit[k]) !== 0, kinds = new Set();
  if (tall > 0 || pairs.some((p) => p.thing === "blade")) kinds.add("green");
  if (tall > 0) side.forEach((s, k) => { if (k && k !== tall && s.loose && s.loose !== "short") kinds.add(s.loose); });
  return (plan.meets = { pairs, tall, side, near, has, kinds: [...kinds], cells: new Map(), blocks: new Map() });
}
/** Two grounds that meet by these rules: no line of shade between them. */
export function meetsBy(plan, i, j) { const m = meetPlan(plan); return i === m.tall || j === m.tall ? !m.side[i === m.tall ? j : i].tile : m.pairs.some((p) => (p.a === i && p.b === j) || (p.a === j && p.b === i)); }

/** As away(), and which ground the nearest place is (`g`: the grounds; only within 9 px, further off nobody asks). */
function awayFrom(is, g, w, h) {
  const d = away(is, w, h), who = new Uint8Array(w * h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    if (is[i]) { who[i] = g[i]; continue; } if (d[i] > 9) continue;
    // (downhill to the nearest place: its distance falls by a step each time)
    let k = i, a = x, b = y; for (let step = 0; step < 12 && !is[k]; step++) { let best = k, bd = d[k], A = a, B = b; for (let q = 0; q < 8; q++) { const X = a + DX[q], Y = b + DY[q]; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const m = Y * w + X; if (d[m] < bd) { bd = d[m]; best = m; A = X; B = Y; } } if (best === k) break; k = best; a = A; b = B; if (who[k]) break; }
    who[i] = who[k] || g[k];
  }
  return { d, who };
}
const DX = [-1, 1, 0, 0, -1, 1, -1, 1], DY = [0, 0, -1, 1, -1, -1, 1, 1];

/** The grounds of the block of BLOCK px a strip lies in, with FAR px round it, and how far each pixel is from one of them:
 * worked out once a block, as its strips are laid one after another. A place that lies in no single block has its own. */
const BLOCK = 128, KEPT = 6;
function blockOf(plan, x0, y0, w, h, lows, ground) {
  const bx = Math.floor(x0 / BLOCK) * BLOCK, by = Math.floor(y0 / BLOCK) * BLOCK, one = x0 + w <= bx + BLOCK && y0 + h <= by + BLOCK, X = one ? bx : x0, Y = one ? by : y0, W = (one ? BLOCK : w) + 2 * FAR, H = (one ? BLOCK : h) + 2 * FAR;
  const m = meetPlan(plan), key = by * 4096 + bx, was = one && m.blocks.get(key); if (was) return was;
  const g = (m.has(m.near(X - 8, Y - 8, X + W, Y + H), m.tall) ? lows : ground)(X - FAR, Y - FAR, W, H), kept = new Map(), b = { X, Y, W, H, g, below: null };
  b.to = (k) => { let d = kept.get(k); if (!d) { const n = g.length, is = new Uint8Array(n); let any = g.indexOf(k); if (any >= 0) for (let i = any; i < n; i++) if (g[i] === k) is[i] = 1; any = any >= 0; kept.set(k, (d = { is, any, d: any ? away(is, W, H) : null })); } return d; };
  b.out = () => { let d = kept.get(-1); if (!d) { const un = new Uint8Array(g.length); for (let i = 0; i < g.length; i++) if (g[i] && g[i] !== m.tall) un[i] = 1; kept.set(-1, (d = awayFrom(un, g, W, H))); } return d; };
  b.under = () => b.below || (b.below = ground(X - FAR, Y - FAR, W, H));
  if (one) { if (m.blocks.size >= KEPT) m.blocks.delete(m.blocks.keys().next().value); m.blocks.set(key, b); } return b;
}

// ---------- the tufts ----------
const CELL = BLOCK;
/** A cell's tufts, back to front: {x, y its foot, kind, row, n, shade, baked}. `baked` false: deep in the grass, only ever
 * drawn over the legs of whoever stands there. */
function cellOf(plan, cx, cy, lows, ground) {
  const m = meetPlan(plan), key = cy * 4096 + cx, kept = m.cells.get(key); if (kept) return kept;
  const out = [], X0 = cx * CELL, Y0 = cy * CELL, bits = m.near(X0, Y0, X0 + CELL - 1, Y0 + CELL - 1), s = plan.seed, put = (x, y, kind, row, n, shade, baked = true, of = 0) => out.push({ x, y, kind, row, n, shade, baked, of });
  const mud = m.pairs.filter((p) => p.thing === "blade" && m.has(bits, p.a) && m.has(bits, p.b)), tall = m.has(bits, m.tall), B = tall || mud.length ? blockOf(plan, X0, Y0, CELL, CELL, lows, ground) : null, W = B && B.W, g = B && B.g, at = (x, y) => (y - Y0 + FAR) * W + x - X0 + FAR;
  if (tall && B.to(m.tall).any) {
    const { is, d: dOut } = B.to(m.tall), dIn = B.out(), sAt = (i) => (is[i] ? dIn.d[i] : -dOut[i]);
    for (let j = Math.floor(Y0 / 4) - 1; j * 4 < Y0 + CELL; j++) for (let i = Math.floor(X0 / 5) - 1; i * 5 < X0 + CELL; i++) {
      const r = hash(s + 721, i, j), x = i * 5 + (r % 5), y = j * 4 + ((r >>> 4) & 3); if (x < X0 || y < Y0 || x >= X0 + CELL || y >= Y0 + CELL) continue;
      const q = at(x, y), v = sAt(q); if (!g[q] || v <= -16) continue; // (a floor or a wall, or far from it)
      const p = roll(s + 722, i, j), p2 = roll(s + 723, i, j), side = m.side[v >= 0 ? dIn.who[q] : g[q]] || BESIDE.short, L = side.loose, of = v >= 0 ? 0 : g[q], ox = (sAt(q - 2) - sAt(q + 2)) / 4, oy = (sAt(q - 2 * W) - sAt(q + 2 * W)) / 4;
      const n = ox < -0.45 ? 3 + ((r >>> 8) & 1) : ox > 0.45 ? 5 + ((r >>> 8) & 1) : [0, 1, 2, 7][(r >>> 8) & 3];
      if (v >= 7) { if (p < 0.5) put(x, y, "green", MID, (r >>> 8) & 1 ? 0 : 2, false, false); continue; }
      if (v >= 0) { if (p < 0.8) put(x, y, L === "snowy" && p2 < 0.25 ? "snowy" : "green", HIGH, n, oy > 0.25); continue; }
      if (!L || (L === "reed" && plan.depthOf(g[q]) > 1)) continue; // (reeds only where one can wade)
      if (v > -5) { if (p >= 0.6 * side.dens) continue; if (L === "dry" && p2 < 0.3) put(x, y, "dry", LOW, n, true); else put(x, y, L === "short" || L === "dry" ? "green" : L, MID, n, oy > 0.25 || L !== "short"); }
      else if (v > -10) { if (p < 0.34 * side.dens) put(x, y, L === "dry" && (v < -8 || p2 >= 0.3) ? "green" : L, LOW, n, true, true, of); }
      else if (L !== "reed" && p < 0.1 * side.dens) put(x, y, L === "dry" ? "green" : L, LOW, n, true, true, of);
    }
  }
  for (const p of mud) {
    const { any, d } = B.to(p.a); if (!any) continue;
    for (let j = Math.floor(Y0 / 4) - 1; j * 4 < Y0 + CELL; j++) for (let i = Math.floor(X0 / 4) - 1; i * 4 < X0 + CELL; i++) {
      const r = hash(s + 731, i, j), x = i * 4 + (r & 3), y = j * 4 + ((r >>> 4) & 3); if (x < X0 || y < Y0 || x >= X0 + CELL || y >= Y0 + CELL) continue;
      const q = at(x, y); if (g[q] === p.b && d[q] <= 9 && roll(s + 732, i, j) < 0.95 - d[q] * 0.07) put(x, y, "short", LOW, (r >>> 8) & 7, false, true, p.a);
    }
  }
  out.sort((a, b) => a.y - b.y || a.x - b.x); m.cells.set(key, out); return out;
}
/** The tufts whose pictures touch w x h px from (x0, y0), back to front. */
export function tuftsIn(plan, x0, y0, w, h, lows, ground = lows) {
  const m = meetPlan(plan); if (!m.kinds.length) return [];
  const out = [], a0 = Math.max(0, Math.floor((x0 - FOOT_X) / CELL)), a1 = Math.floor((x0 + w + FOOT_X) / CELL), b0 = Math.max(0, Math.floor((y0 - 2) / CELL)), b1 = Math.floor((y0 + h + FOOT_Y) / CELL);
  for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) for (const t of cellOf(plan, a, b, lows, ground)) if (t.x + FOOT_X > x0 && t.x - FOOT_X < x0 + w && t.y + 3 > y0 && t.y - FOOT_Y < y0 + h) out.push(t);
  return a0 === a1 && b0 === b1 ? out : out.sort((p, q) => p.y - q.y || p.x - q.x);
}
/** The greens of a short grass, dark to light, for the tufts that stand in it (`img`: its picture). */
export function shortGreens(img) {
  const n = new Map(), d = img.data; for (let i = 0; i < d.length; i += 4) { const c = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; n.set(c, (n.get(c) || 0) + 1); }
  const lum = (c) => (c >> 16) + ((c >> 8) & 255) + (c & 255), top = [...n].sort((a, b) => b[1] - a[1]).slice(0, 6).map((q) => q[0]).sort((a, b) => lum(a) - lum(b));
  return Array.from({ length: 6 }, (_, i) => top[Math.min(top.length - 1, Math.floor((i * top.length) / 6))]);
}
/** The green tufts in other greens: the picture's own colours, dark to light, each to its place in `greens`. */
export function recoloured(img, greens) {
  const seen = new Set(), d = img.data, out = new Uint8ClampedArray(d), lum = (c) => (c >> 16) + ((c >> 8) & 255) + (c & 255);
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
  const own = [...seen].sort((a, b) => lum(a) - lum(b)), to = new Map(own.map((c, i) => [c, greens[Math.min(5, Math.floor((i * 6) / own.length))]]));
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { const c = to.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); out[i] = c >> 16; out[i + 1] = (c >> 8) & 255; out[i + 2] = c & 255; }
  return { width: img.width, height: img.height, data: out };
}
/** Lays the tufts into a piece's pixels. `sheet(t)`: the pixels of a tuft's kind (null: not this time), `dim(c, x, y)` a colour of the ground there in soft shadow. */
export function layTufts(plan, x0, y0, w, h, { lows, ground, sheet, get, put, dim, tall }) {
  for (const t of tuftsIn(plan, x0, y0, w, h, lows, ground)) {
    if (!t.baked || t.kind === "reed") continue; const im = sheet(t); if (!im) continue;
    if (t.shade) for (let dy = 1; dy <= 2; dy++) for (let dx = -3; dx <= 4; dx++) { // (two broken rows of the ground under it, a little darker)
      const x = t.x + dx - x0, y = t.y + dy - y0; if (x < 0 || y < 0 || x >= w || y >= h || (dy === 2 && Math.abs(dx) > 2) || (t.x * 3 + dx * 5 + dy) % 7 === 0 || tall(x, y)) continue;
      put(x, y, dim(get(x, y), x, y));
    }
    const L = t.x - FOOT_X, U = t.y - FOOT_Y;
    for (let v = Math.max(0, y0 - U); v < SIDE && U + v < y0 + h; v++) for (let u = Math.max(0, x0 - L); u < SIDE && L + u < x0 + w; u++) { const q = ((t.row * SIDE + v) * im.width + t.n * SIDE + u) * 4; if (im.data[q + 3] > 128) put(L + u - x0, U + v - y0, (im.data[q] << 16) | (im.data[q + 1] << 8) | im.data[q + 2]); }
  }
}

// ---------- the borders ----------
const NEAR_B = Array.from({ length: 33 }, (_, i) => i / 2); // (half px steps)
/** Dresses w x h px from (x0, y0). `at(k, X, Y)`: the colour of ground k there; `lows`: the ground of each
 * pixel, the tall grass among them; `ground`: what lies under it; `tones(k)`: [dark, low, mid, light] of ground k;
 * `mix(a, b, share)` a colour of the palette between two; `get`, `put`: the picture's pixels from (x0, y0). */
export function meetsOver(plan, x0, y0, w, h, { lows, ground, at, tones, mix, get, put }) {
  const m = meetPlan(plan), bits = m.near(x0 - 8, y0 - 8, x0 + w + 8, y0 + h + 8), mine = m.pairs.filter((p) => m.has(bits, p.a) && m.has(bits, p.b)), tall = m.has(bits, m.tall); if (!mine.length && !tall) return false;
  const s = plan.seed, B = blockOf(plan, x0, y0, w, h, lows, ground), { g, W } = B, off = (y0 - B.Y + FAR) * W + x0 - B.X + FAR, ix = (x, y) => off + y * W + x, inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  /** Every spot round the piece where a small thing lies: one chance per G x G px. */
  const spots = (salt, G, by, share, on) => { for (let j = Math.floor((y0 - by) / G); j * G < y0 + h + by; j++) for (let i = Math.floor((x0 - by) / G); i * G < x0 + w + by; i++) { const r = hash(s + salt, i, j); if ((r & 1023) / 1024 >= share) continue; on(i * G + ((r >>> 10) % G) - x0, j * G + ((r >>> 14) % G) - y0, r >>> 18); } };
  const leaf = (x, y, r, k, stay) => { const [dark, , mid, light] = tones(k), c = r & 1 ? mid : light; for (const [a, b, q] of [[0, 0, c], [1, 0, c], [1, -1, light], [0, 1, dark]]) if (inside(x + a, y + b) && stay(ix(x + a, y + b))) put(x + a, y + b, q); };
  for (const p of mine) {
    const fa = B.to(p.a), fb = B.to(p.b); if (!fa.any || !fb.any) continue;
    const isA = fa.is, isB = fb.is, toB = fb.d, toA = fa.d, chance = NEAR_B.map((d) => 0.2 * p.share * Math.exp(-d / (0.42 * p.reach)));
    const base = p.thing === "shard" ? tones(p.a)[2] : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = ix(x, y), A = isA[i]; if (!A && !isB[i]) continue;
      const d = A ? toB[i] : toA[i]; if (d > 16) continue; const X = x0 + x, Y = y0 + y;
      if (p.thing === "damp" && A) { const v = d + soft(s + 743, X, Y, 2) * 1.6; if (v < 9) put(x, y, mix(get(x, y), at(p.b, X, Y), (Math.floor((9 - Math.max(0, v)) / 2.25) + 1) / 6)); }
      if (p.thing === "shard" && A && d < 7.5) { const c = get(x, y); if ((c & 255) > (c >> 16) + 45 && roll(s + 744, X, Y) < 1 - d / 8) put(x, y, base); } // (the floor's bright cracks thin out)
      if (d <= p.reach && roll(s + 741, X >> 1, Y) < chance[Math.round(d * 2)]) put(x, y, at(A ? p.b : p.a, X, Y));
      else if (p.thing === "dust" && roll(s + 742, X, Y) < (A ? 0.12 * (1 - d / 17) : d < 10 ? 0.04 : 0)) put(x, y, tones(A ? p.b : p.a)[1 + (hash(s + 745, X, Y) & 1)]);
    }
    if (p.thing === "leaf") spots(751, 5, 3, 0.9, (x, y, r) => { const i = ix(x, y); if (isA[i] && toB[i] <= 14 && (r & 255) / 256 < 1 - toB[i] / 15) leaf(x, y, r >>> 8, p.b, (q) => isA[q]); });
    if (p.thing === "shard") {
      spots(752, 7, 7, 0.8, (x, y, r) => { // (a lit top, a dark side, a shadow)
        const i = ix(x, y); if (!isA[i] || toB[i] < 2 || toB[i] > 14) return; const [, low, mid, light] = tones(p.b), wide = 3 + (r & 3 ? r & 1 : 2), tallest = 2 + ((r >>> 2) & 1), k = r & 16 ? 1 : -1, dot = (X, Y, c) => { if (inside(X, Y) && isA[ix(X, Y)]) put(X, Y, c); };
        for (let j = 0; j < tallest; j++) for (let u = j; u < wide - (j >> 1); u++) dot(x + u * k, y - j, j === tallest - 1 || u === j ? light : u > wide >> 1 ? low : mid);
        for (let u = 0; u <= wide; u++) dot(x + u * k, y + 1, 0x2e222f);
      });
      spots(753, 4, 0, 0.8, (x, y, r) => { if (!inside(x, y)) return; const i = ix(x, y); if (isA[i] && toB[i] <= 10) put(x, y, tones(p.b)[r % 3]); });
    }
  }
  if (tall) { // (the tile itself starts 3 px inside; between 3 and 8 px the ground shows through in small holes)
    const { is, any, d: to } = B.to(m.tall);
    if (any) {
      const q = B.out(), below = B.under();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = ix(x, y), d = q.d[i]; if (!is[i] || d >= 8) continue; const k = q.who[i], side = m.side[k]; if (!side || side.tile) continue;
        if (d < 3 || (side.gap && (soft(s + 725, x0 + x, y0 + y, 3) + 1) / 2 < side.gap * 1.6)) put(x, y, at(below[i] && below[i] !== m.tall ? below[i] : k, x0 + x, y0 + y));
      }
      // (crumbs, or leaves, lying between)
      spots(726, 6, 3, 0.7, (x, y, r) => {
        const i = ix(x, y), k = is[i] ? q.who[i] : g[i], side = m.side[k]; if (!side || !side.bits) return;
        if (is[i] ? q.d[i] >= 5 : to[i] > 9) return;
        if (side.bits === "leaf") leaf(x, y, r, k, () => true); else { const [dark, , , light] = tones(k); if (inside(x, y)) put(x, y, dark); if (inside(x + 1, y)) put(x + 1, y, light); }
      });
    }
  }
  return true;
}

// ---------- the grass before a creature's legs ----------
const STRIP_W = 112, STRIP_H = 18;
const POSES = 24, POSE_MS = 400;
/** Draws a creature (`draw`), its feet at (x, y), `half` px to each side; then the blades that stand nearer than its feet,
 * on the creature's own pixels alone: never over a warning on the ground, a word or whoever stands beside it.
 * `tufts(x0, y0, w, h)`: tuftsIn of the map; `pic(t)`: the canvas of a tuft's kind. */
export function legHider({ canvas, tufts, pic, of = () => 0 }) {
  let was = null, ids = 0; const kept = new Map(), poses = new Map(), idOf = new WeakMap(); // (where someone stood last on this map, `of`: whoever stands still asks for nothing new)
  const before = (x, y, half) => { if (was !== of()) { was = of(); kept.clear(); poses.clear(); } const key = `${x} ${y} ${half}`; let l = kept.get(key); if (!l) { if (kept.size > 40) kept.clear(); kept.set(key, (l = tufts(x - half, y, half * 2, 1).filter((t) => t.y > y && t.y - y <= 12))); } return l; };
  const page = () => { const c = canvas(STRIP_W, STRIP_H).getContext("2d"); c.imageSmoothingEnabled = false; return c; }, id = (im) => { let k = idOf.get(im); if (!k) idOf.set(im, (k = ++ids)); return k; };
  return function (ctx, x, y, half, draw) {
    x = Math.round(x); y = Math.round(y); half = Math.min(STRIP_W >> 1, Math.ceil(half));
    const list = before(x, y, half); if (!list.length) return draw();
    const X0 = x - half, Y0 = y - STRIP_H + 2, w = half * 2, base = ctx.getTransform(), own = Object.prototype.hasOwnProperty.call(ctx, "drawImage"), plain = ctx.drawImage, calls = []; let sig = `${half}`;
    if (!base.a || base.b || base.c) return draw();
    ctx.drawImage = function (...a) { // (what it is drawn of, and where from its feet)
      const m = ctx.getTransform(), t = [m.a / base.a, m.b / base.a, m.c / base.d, m.d / base.d, Math.round(((m.e - base.e) / base.a - X0) * 4) / 4, Math.round(((m.f - base.f) / base.d - Y0) * 4) / 4], alpha = ctx.globalAlpha; calls.push([a, t, alpha]); sig += `|${id(a[0])} ${a.slice(1).join(" ")} ${t.join(" ")} ${alpha}`;
      return plain.apply(ctx, a);
    };
    try { draw(); } finally { if (own) ctx.drawImage = plain; else delete ctx.drawImage; }
    // Its picture as far as it reaches into the strip at its feet: once a pose (and again now and then: a picture may be
    // painted over), as reading it back every frame is what costs; the grass over it once a place.
    const now = performance.now(); let p = poses.get(sig);
    if (!p || now - p.t > POSE_MS) {
      if (!p) { if (poses.size >= POSES) { const [old, q] = poses.entries().next().value; poses.delete(old); p = q; } else p = { body: page(), out: page() }; } else poses.delete(sig);
      p.t = now; p.at = ""; poses.set(sig, p); const b = p.body; b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.clearRect(0, 0, STRIP_W, STRIP_H);
      for (const [a, t, alpha] of calls) { b.setTransform(...t); b.globalAlpha = alpha; try { b.drawImage(...a); } catch { /* (its picture isn't in) */ } }
    }
    const at = `${x} ${y}`; if (p.at !== at) {
      const o = p.out; p.at = at; o.globalCompositeOperation = "source-over"; o.clearRect(0, 0, STRIP_W, STRIP_H);
      for (const t of list) { const c = pic(t); if (c) o.drawImage(c, t.n * SIDE, t.row * SIDE, SIDE, SIDE, t.x - FOOT_X - X0, t.y - FOOT_Y - Y0, SIDE, SIDE); else p.at = ""; }
      o.globalCompositeOperation = "destination-in"; o.drawImage(p.body.canvas, 0, 0);
    }
    ctx.drawImage(p.out.canvas, 0, 0, w, STRIP_H, X0, Y0, w, STRIP_H);
  };
}
