// Snow and ice on the soft ground (Chris, 2026-12-29: "There's still like grass poking out the snowy texture ... also the
// outline"; decision-pictures snow-ice-3, snow-pass-1; the numbers are the artist's, map-art-rest/FINAL/LIST.md "Snow, third
// round" and the frozen water of the second). DRAWING ONLY, and pure: softground.js paint() asks for it once a piece.
//   1. Snow lies over a path's edge in uneven tongues, no line of even width and no dark row (LIPS: which ground, how far).
//   2. Frozen water: a snowy bank, its shadow, frost thinning out, then ice, darker in the middle.
//   3. In the open snow a trail of paw prints or a twig now and then. Nothing green.
//   4. Dry straw tips right at the foot of some trunks, posts, lamps, signs and walls, nowhere else.
import { hash, roll, soft } from "./groundrules.js";

const T = 16, S0 = 0xe6eef8, S1 = 0xcad8ec, S2 = 0xa8bedc, WHITE = 0xffffff, FROST = 0xc2e0f2, FROST_2 = 0xe8f6fc;
/** THE TABLE of the grounds snow spills onto: `most` how far a tongue reaches (px), `share` of the path's width it may cover
 * on either side at most. Another ground: another row. */
export const LIPS = {
  dirt: { most: 5, share: 0.2 },
  packed_earth: { most: 5, share: 0.2 },
  bare_ground: { most: 5, share: 0.2 },
};
/** Grounds that meet each other by these rules: no line of shade between them. */
export const WINTRY = new Set(["snow", "ice", ...Object.keys(LIPS)]);
/** What never stands in snow: what grows (Chris: no grass poking out), and the old set's drifts and pebbles (the new snow has its own small things). */
export const NOT_IN_SNOW = new Set(["tuft", "flowers", "clover", "frost_grass", "mushrooms", "leaves", "snowdrift", "pebbles"]);
/** How far round a place its distances look, px. */
export const FAR = 24;

/** Each pixel's distance to the nearest one where `is`, at most FAR (whole steps and diagonals: the same however the map is cut up). */
export function away(is, w, h) {
  const n = w * h, D = 1.4142, d = new Float32Array(n).fill(FAR); let any = false;
  for (let y = 0, i = 0; y < h; y++) {
    let left = FAR; // (the one before, kept: a row runs through without reading it back)
    for (let x = 0; x < w; x++, i++) {
      let v = left + 1;
      if (is[i]) { v = 0; any = true; } else {
        if (y) { const u = i - w; let q = d[u] + 1; if (q < v) v = q; if (x && (q = d[u - 1] + D) < v) v = q; if (x < w - 1 && (q = d[u + 1] + D) < v) v = q; }
        if (v > FAR) v = FAR;
      }
      d[i] = left = v;
    }
  }
  if (!any) return d;
  for (let y = h - 1, i = n - 1; y >= 0; y--) {
    let right = FAR;
    for (let x = w - 1; x >= 0; x--, i--) {
      let v = d[i]; if (v > 0) { if (right + 1 < v) v = right + 1; if (y < h - 1) { const u = i + w; let q = d[u] + 1; if (q < v) v = q; if (x < w - 1 && (q = d[u + 1] + D) < v) v = q; if (x && (q = d[u - 1] + D) < v) v = q; } d[i] = v; }
      right = v;
    }
  }
  return d;
}

/** Tile by tile how far the snow may reach onto it, px (0: it doesn't): kept on the plan, worked out once a map. */
export function lipOf(plan) {
  if (plan.lip) return plan.lip;
  const { cols, rows, low, ids } = plan, rule = ids.map((id) => LIPS[id] || null), out = new Float32Array(cols * rows), path = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && !!rule[low[y * cols + x]];
  const run = (x, y, dx, dy) => { let n = 1; for (const s of [1, -1]) for (let k = 1; k < 5 && path(x + dx * k * s, y + dy * k * s); k++) n++; return n; };
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const r = rule[low[y * cols + x]]; if (r) out[y * cols + x] = Math.min(r.most, r.share * T * Math.min(run(x, y, 1, 0), run(x, y, 0, 1))); }
  return (plan.lip = out);
}

const PAW = [[-2, 0, S2], [0, 0, S2], [2, 0, S2], [-1, 2, S2], [0, 2, 0x72a6d4], [1, 2, S2], [-1, 3, S2], [0, 3, S2], [1, 3, S2]];
const TWIGS = [[[-2, -2, 0x855341], [-1, -1, 0x855341], [0, -1, 0x855341], [2, -1, 0x855341], [1, 0, 0x855341]], [[1, -2, 0x855341], [-1, -1, 0x855341], [0, -1, 0x855341], [0, 0, 0x4c3e24]]];
const TURN = [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]];
const CELL = 40;
const Y1 = 0xd4ac6a, Y2 = 0xab947a, STRAW = [[[-1, -2, Y1], [2, -2, Y1], [0, -1, Y1], [1, -1, Y2], [0, 0, Y2]], [[0, -1, Y1], [-1, 0, Y1], [0, 0, Y2]], [[-1, -1, Y1], [1, -1, Y1], [0, 0, Y2]]];
const STANDS = /^(tree|pine|frost_(pine|spruce|sapling)|snow_ghost|hoarfrost|lamp|sign|banner|mooring|milestone)/, WALLS = new Set(["fence", "house_wall", "hall_wall"]);
/** The feet dry straw may stand at, px ([x, y], a trunk's or post's middle, a wall's lowest row): kept on the plan. */
export function feetOf(plan) {
  if (plan.feet) return plan.feet;
  const { map, cols, rows } = plan, out = [];
  if (map) {
    for (const p of map.props || []) if (STANDS.test(p.adv || p.id)) out.push([p.x * T + (p.w || 1) * T / 2, (p.y + 1) * T]);
    for (let i = 0; i < cols * (rows - 1); i++) if (WALLS.has(map.tiles[i]) && !WALLS.has(map.tiles[i + cols])) out.push([(i % cols) * T + T / 2, (Math.floor(i / cols) + 1) * T]);
  }
  return (plan.feet = out);
}

/** The ice's own colours, each a step darker: the middle of frozen water, laid from the ice's picture (no picture of its own). */
const DEEPER = new Map([[0xc2e0f2, 0x98c4e4], [0x98c4e4, 0x72a6d4]]);
export const deeper = (c) => DEEPER.get(c) ?? c;
/** Dresses w x h px from (x0, y0). `lows(x, y, w, h)`: which ground each pixel of a place shows (indexes into plan.ids);
 * `ice(X, Y)`, `deep(X, Y)`: the ice's own colours there; `get(x, y)`, `put(x, y, c)`: the picture's pixels, from (x0, y0). */
export function winterOver(plan, x0, y0, w, h, { lows, deep, get, put }) {
  const { ids, seed: s, fam, cols, rows } = plan, snow = ids.indexOf("snow"), ice = ids.indexOf("ice"); if (snow < 0 && ice < 0) return false;
  const W = w + 2 * FAR, H = h + 2 * FAR, g = lows(x0 - FAR, y0 - FAR, W, H), n = W * H, at = (x, y) => (y + FAR) * W + x + FAR;
  const lip = snow > 0 ? ids.map((id) => !!LIPS[id]) : null; let anyIce = false, anySnow = false, anyLip = false;
  for (let i = 0; i < n; i++) { const k = g[i]; if (k === ice && ice > 0) anyIce = true; else if (k === snow && snow > 0) anySnow = true; else if (lip && lip[k]) anyLip = true; }
  if (anySnow && anyLip) {
    const is = new Uint8Array(n), un = new Uint8Array(n); for (let i = 0; i < n; i++) { is[i] = g[i] === snow ? 1 : 0; un[i] = lip[g[i]] ? 1 : 0; }
    const d = away(is, W, H), ds = away(un, W, H), most = lipOf(plan);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = at(x, y), X = x0 + x, Y = y0 + y;
      if (un[i]) {
        const dd = d[i]; if (dd > 6) continue;
        const room = most[Math.max(0, Math.min(rows - 1, Y >> 4)) * cols + Math.max(0, Math.min(cols - 1, X >> 4))] || 3.2, n1 = soft(s + 601, X, Y, 15), n3 = soft(s + 603, X, Y, 34);
        const wide = Math.min(room, 0.4 + 4.4 * Math.max(0, Math.min(1, (n1 - 0.52) / 0.4)) * Math.max(0, Math.min(1, (n3 - 0.3) / 0.3)) + 1.3 * soft(s + 602, X, Y, 5));
        if (dd <= wide) {
          const thin = wide - dd < 1; if (thin && roll(s + 611, X, Y) < 0.4) continue; // (earth shows through at the thin end)
          put(x, y, !thin && n1 > 0.74 && roll(s + 612, X, Y) < 0.3 ? WHITE : thin || roll(s + 613, X, Y) < 0.22 ? S1 : S0);
        }
      } else if (is[i] && ds[i] < 1.6 + soft(s + 602, X, Y, 5) && roll(s + 614, X >> 1, Y) < 0.65 && get(x, y) === S0) put(x, y, S1); // (the soft blue shade)
    }
  }
  if (anyIce) {
    const land = new Uint8Array(n), banked = snow > 0; for (let i = 0; i < n; i++) land[i] = g[i] !== ice && fam[g[i]] !== "water" ? 1 : 0; // (a hole in the ice has no bank)
    const d = away(land, W, H);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = at(x, y); if (g[i] !== ice) continue;
      const X = x0 + x, Y = y0 + y, dd = d[i] + (roll(s + 401, Math.floor(X / 3), Math.floor(Y / 3)) - 0.5) * 2.2, r = roll(s + 405, X >> 1, Y >> 1);
      if (banked && dd < 2.2) put(x, y, roll(s + 402, X >> 1, Y >> 1) < 0.3 ? WHITE : S0); // (the snowy bank lying over the ice)
      else if (dd < 3.2) put(x, y, S2); // (its shadow; in a cave, where no snow falls, the ice's own rim)
      else if (dd < 6.5 && roll(s + 403, X >> 1, Y) < 0.5 - (dd - 3.2) * 0.1) put(x, y, r < 0.4 ? FROST_2 : FROST);
      else if (dd > 13 + (r - 0.5) * 7 + (roll(s + 406, Math.floor(X / 9), Math.floor(Y / 9)) - 0.5) * 6) put(x, y, deep(X, Y));
    }
  }
  if (anySnow) {
    const lay = (v, X, Y) => {
      if (X + 3 < x0 || Y + 4 < y0 || X - 3 >= x0 + w || Y - 3 >= y0 + h) return;
      for (const [a, b] of v) if (g[at(X + a - x0, Y + b - y0)] !== snow) return;
      for (const [a, b, c] of v) { const x = X + a - x0, y = Y + b - y0; if (x >= 0 && y >= 0 && x < w && y < h) put(x, y, c); }
    };
    for (let gy = Math.floor((y0 - 40) / CELL); gy * CELL < y0 + h + 40; gy++) for (let gx = Math.floor((x0 - 40) / CELL); gx * CELL < x0 + w + 40; gx++) {
      const r = roll(s + 304, gx, gy); if (r > 0.36) continue; // (two cells in three stay empty)
      const cx = Math.floor((gx + roll(s + 302, gx, gy)) * CELL), cy = Math.floor((gy + roll(s + 303, gx, gy)) * CELL);
      if (r >= 0.26) { lay(TWIGS[hash(s + 306, gx, gy) & 1], cx, cy); continue; }
      const [ca, sa] = TURN[hash(s + 305, gx, gy) & 7]; for (let i = 0; i < 5; i++) { const side = i % 2 ? 3 : -3; lay(PAW, Math.floor(cx + i * 8 * ca - side * sa * 0.7), Math.floor(cy + i * 8 * sa * 0.7 + side * ca)); }
    }
    for (const [fx, fy] of feetOf(plan)) { // (six feet in ten, one or two tips)
      if (fx < x0 - 12 || fy < y0 - 6 || fx > x0 + w + 12 || fy > y0 + h + 6 || roll(s + 311, fx, fy) >= 0.6) continue;
      for (let k = roll(s + 312, fx, fy) < 0.5 ? 1 : 2; k > 0; k--) lay(STRAW[hash(s + 313 + k, fx, fy) % 3], Math.floor(fx + (roll(s + 320 + k, fx, fy) - 0.5) * 14), fy + 1 + (hash(s + 330 + k, fx, fy) & 1));
    }
  }
  return true;
}
