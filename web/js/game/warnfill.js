// How the ground fills while an attack is on its way (prototype own_effects; the owner, 2026-12-29: "it should be like
// almost like a loading thing on indicating when the attack is coming ... moving, maybe some in like creative different
// ways, so that way it's not so visually boring", and of the normal enemies' warnings: "Some creatures do it already, and
// it's very good"). Those stay as they are (groundwarn.js); this gives the other attacks ways of their own in the same
// language, learned once:
//   the whole area is there from the first moment, inside its edge; the filled part is the time gone; it is full
//   exactly at the hit; the edge goes white in the last fifth.
// Only the ORDER in which the dots turn is chosen here, once for each warning (weave). After that a step paints just the
// dots whose turn has come. What is struck, when, and the edge are groundwarn.js's.
// Nothing blinks: a dot goes from the wash to the front's white to the ground's picture, once. No screen code here.

const TAU = 2 * Math.PI, frac = (x) => x - Math.floor(x);
const rnd = (i, j) => frac(Math.sin(i * 127.1 + j * 311.7) * 43758.5453);
const mod = (a) => ((a % TAU) + TAU) % TAU;
/** Each way: (place) -> when it turns, any scale. place: d 0 in the middle to 1 at the rim, a its angle, u 0 to 1 along and
 * w px across (a line, a cone), x and y px from the start, R px to the far side. `front`: how long the white front stays, a share. */
export const WAYS = {
  /** Water, a round one: it wells up in the middle and spreads in lobes. */
  pool: { front: 0.055, at: (p) => p.d * (1 + 0.1 * Math.sin(p.a * 5 + 1) + 0.05 * Math.sin(p.a * 9)) },
  /** Water along a line: a crest runs up it, its middle ahead of its sides. */
  crest: { front: 0.035, at: (p) => p.u + 0.09 * (p.w / p.half) ** 2 + 0.022 * (1 - Math.abs(Math.sin(p.w * 0.26))) },
  /** Fire: cracks run in from the rim, the ground between them catches after. */
  cracks: { front: 0.035, at: (p) => 1 - p.d + 0.42 * Math.min(1, crack(p.x, p.y) / 4.5) },
  /** Fire along a line: the cracks run up it from whoever breathes it. */
  fissure: { front: 0.035, at: (p) => p.u + 0.4 * Math.min(1, crack(p.x, p.y) / 4.5) },
  /** Stone: slabs come up one after another, round like a clock's hand (from the top). */
  slabs: { front: 0.022, at: (p) => { const n = 12, k = mod(p.a + Math.PI / 2) / TAU * n; return Math.floor(k) + 0.92 * p.d; } },
  /** Stone along a line: slabs come up one behind the other. */
  steps: { front: 0.025, at: (p) => Math.floor(p.u * 6.99) + 0.92 * Math.min(1, Math.max(0, (p.w / p.half + 1) / 2)) },
  /** Leaves: roots grow along it to the far end, winding, and thicken. */
  roots: { front: 0.03, at: (p) => { const s = p.half * 0.62, w = Math.min(Math.abs(p.w - s * Math.sin(p.u * 9)), Math.abs(p.w + s * Math.sin(p.u * 7 + 1.2)), Math.abs(p.w - s * 0.5 * Math.cos(p.u * 12))); return p.u + 0.34 * Math.min(1, w / (p.half * 0.8)); } },
  /** Leaves, a round one: the roots wind out from the middle. */
  coil: { front: 0.035, at: (p) => p.d + 0.3 * Math.abs(Math.sin(p.a * 2.5 + p.d * 4)) },
  /** Lightning: it jumps from point to point across the ring, and each jump fills a fifth. */
  arcs: { front: 0.025, at: (p) => { const k = Math.floor(mod(p.a + Math.PI / 2 + TAU / 10) / TAU * 5) % 5; return (k * 3) % 5 + 0.95 * (1 - p.d); } }, // (points 0, 2, 4, 1, 3: the arc's way, POINTS)
  /** Lightning along a line: a crooked front of long teeth runs up it. */
  bolt: { front: 0.035, at: (p) => p.u + 0.16 * Math.abs(frac(p.w / 13 + 0.5) - 0.5) * 2 },
  /** Fog and ink along a line: it rolls forward in billows. */
  billow: { front: 0.045, at: (p) => p.u + 0.05 * Math.sin(p.w * 0.35) + 0.035 * Math.sin(p.w * 0.17 + p.u * 14) },
  /** Wind along a line: streaks, some ahead of others. */
  gust: { front: 0.03, at: (p) => p.u + 0.3 * rnd(Math.floor(p.w / 4), 7) },
  /** Fog: drawn in from the rim, turning. */
  gather: { front: 0.05, at: (p) => 1 - p.d + 0.13 * Math.sin(p.a * 3 + p.d * 7) },
  /** Wind: one line winding tighter to the middle. */
  whirl: { front: 0.04, at: (p) => 1 - p.d + 0.3 * mod(p.a + p.d * 5) / TAU },
};
/** Distance (px, about) to the nearest crack: the seams between cells 13 px wide, their middles shifted about (the same
 * everywhere, 64 cells each way, worked out once). */
const CELL = 13, SHIFT = Float32Array.from({ length: 4096 }, (_, k) => (0.2 + 0.6 * rnd(k & 63, k >> 6)) * CELL);
function crack(x, y) {
  const i = Math.floor(x / CELL), j = Math.floor(y / CELL); let one = 1e9, two = 1e9;
  for (let q = i - 1; q < i + 2; q++) for (let r = j - 1; r < j + 2; r++) { const k = (q & 63) + ((r & 63) << 6), a = q * CELL + SHIFT[k] - x, b = r * CELL + SHIFT[k ^ 2145] - y, d = a * a + b * b; if (d < one) { two = one; one = d; } else if (d < two) two = d; }
  return Math.sqrt(two) - Math.sqrt(one);
}
/** Which way a look's attack fills, by its shape. */
export const WAY_OF = {
  sea: { circle: "pool", line: "crest", cone: "crest" }, tide: { circle: "pool", line: "crest", cone: "crest" },
  ember: { circle: "cracks", line: "fissure", cone: "fissure" }, stone: { circle: "slabs", line: "steps", cone: "steps" }, crystal: { circle: "slabs", line: "steps", cone: "steps" },
  grove: { circle: "coil", line: "roots", cone: "roots" }, thicket: { circle: "coil", line: "roots", cone: "roots" }, spark: { circle: "arcs", line: "bolt", cone: "bolt" },
  dusk: { circle: "gather", line: "billow", cone: "billow" }, shade: { circle: "gather", line: "billow", cone: "billow" }, ink: { circle: "pool", line: "billow", cone: "billow" }, paper: {}, wind: { circle: "whirl", line: "gust", cone: "gust" },
};

/** The dots of a warning (groundwarn.js joined) in the order they turn: {way, T, at: the dots, when: s, front: s, a, b: how
 * far the front and what is behind it have been painted}. `parts`: its zones, all landing together. */
export function weave(s, name, parts, HIT = 8) {
  const way = WAYS[name], T = s.end, n = s.n, raw = new Float32Array(n), own = new Uint8Array(n), lo = parts.map(() => 1e9), hi = parts.map(() => -1e9), p = {};
  for (let i = 0; i < n; i++) {
    const X = s.x + (s.at[i] % s.w) + 0.5, Y = s.y + ((s.at[i] / s.w) | 0) + 0.5; let k = 0;
    if (parts.length > 1) for (let q = 0, best = 1e9; q < parts.length; q++) { const z = parts[q], d = Math.hypot(X - z.x, Y - z.y); if (d < best) { best = d; k = q; } }
    const z = parts[k]; p.x = X - z.x; p.y = Y - z.y; p.a = Math.atan2(p.y, p.x);
    if (z.kind === "line") { p.u = (p.x * z.dx + p.y * z.dy + HIT) / (z.len + 2 * HIT); p.w = p.y * z.dx - p.x * z.dy; p.half = z.w / 2 + HIT; p.d = Math.abs(p.w) / p.half; }
    else { p.d = Math.hypot(p.x, p.y) / (z.r + HIT); p.u = p.d; p.half = 0.6 * (z.r + HIT); p.w = z.kind === "cone" ? p.half * Math.max(-1, Math.min(1, (mod(p.a - Math.atan2(z.dy, z.dx) + Math.PI) - Math.PI) / (z.half || 1))) : 0; }
    const o = way.at(p); raw[i] = o; own[i] = k; if (o < lo[k]) lo[k] = o; if (o > hi[k]) hi[k] = o;
  }
  const B = 512, count = new Int32Array(B + 1), bin = new Uint16Array(n); // (put in order by counting: no sort of tens of thousands)
  for (let i = 0; i < n; i++) { const k = own[i]; bin[i] = Math.min(B - 1, ((raw[i] - lo[k]) / Math.max(1e-6, hi[k] - lo[k]) * B) | 0); count[bin[i] + 1]++; }
  for (let i = 0; i < B; i++) count[i + 1] += count[i];
  const at = new Int32Array(n), when = new Float32Array(n), who = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const q = count[bin[i]]++; at[q] = s.at[i]; who[q] = own[i]; when[q] = (bin[i] / B) * T; }
  return { name, T, at, when, who, front: way.front * T, a: 0, b: 0, heat: -1, parts };
}

/** A warning's first picture, its wash and edge, before its order is worked out (`make`: that, for the next picture: two smaller pieces of work instead of one). */
export const washOnly = (s, name, parts) => ({ name, T: s.end, at: [], when: [], who: [], front: 0, a: 0, b: 0, heat: -1, parts, make() { return Object.assign(weave(s, name, parts), { heat: this.heat }); } });

const INK = 0xff2f222e, WHITE = 0xffffffff;
/** Paint what has turned since the last step: `body` (the ground) and `top` (over everything), as groundwarn.js
 * paintWarning. `now`: s, stepped with less movement; `heat` 0 to 2 the edge's. The boxes of what changed, [x, y, w, h],
 * one for each of its zones (five small circles far apart are not one big sheet), or null. */
export function step(w, s, L, tile, { now, heat, night = false, hot = null, rim = false }, body, top) {
  const wrap = tile && tile.length > 4096 ? 127 : 63;
  const box = w.parts.map(() => [1e9, 1e9, -1, -1]); let all = false;
  const mark = (p, k) => { const X = p % s.w, Y = (p / s.w) | 0, b = box[k]; if (X < b[0]) b[0] = X; if (X > b[2]) b[2] = X; if (Y < b[1]) b[1] = Y; if (Y > b[3]) b[3] = Y; };
  const mx = 32 - Math.round(s.zones[0].x), my = 32 - Math.round(s.zones[0].y);
  if (w.heat < 0) { // (the first time: the wash over all of it at once)
    const tone = night ? L.lite : L.tone;
    for (let i = 0; i < s.n; i++) {
      const p = s.at[i], X = s.x + (p % s.w), Y = s.y + ((p / s.w) | 0), r = s.rim[p];
      if (r === 2) body[p] = INK; else if (r !== 1 && ((X + Y) & 1)) body[p] = tone;
      if (r === 1 && rim) { const x = p % s.w, dark = (q) => { if (!s.until[q]) body[q] = INK; }; if (x) dark(p - 1); if (x < s.w - 1) dark(p + 1); if (p >= s.w) dark(p - s.w); if (p < s.w * (s.h - 1)) dark(p + s.w); }
    }
    all = true;
  }
  if (heat !== w.heat) { const c = [L.edge, L.hot, WHITE][heat]; for (let i = 0; i < s.n; i++) if (s.rim[s.at[i]] === 1) top[s.at[i]] = c; all = true; w.heat = heat; }
  const keep = (p) => s.rim[p] === 1 || (s.rim[p] === 2 && hot && hot(s.x + (p % s.w), s.y + ((p / s.w) | 0)));
  for (; w.a < w.at.length && w.when[w.a] <= now; w.a++) { const p = w.at[w.a]; if (keep(p)) continue; body[p] = WHITE; if (s.rim[p] !== 1) top[p] = WHITE; mark(p, w.who[w.a]); }
  for (; w.b < w.a && (w.when[w.b] <= now - w.front || now >= w.T); w.b++) {
    const p = w.at[w.b]; if (keep(p)) continue;
    const X = s.x + (p % s.w), Y = s.y + ((p / s.w) | 0);
    body[p] = (tile && tile[((Y + my) & wrap) * (wrap + 1) + ((X + mx) & wrap)]) || L.tone; top[p] = 0; mark(p, w.who[w.b]);
  }
  if (all) return [[0, 0, s.w, s.h]];
  const out = box.filter((b) => b[2] >= 0).map(([x0, y0, x1, y1]) => [x0, y0, x1 - x0 + 1, y1 - y0 + 1]);
  return out.length ? out : null;
}

const LETTERS = [[4, 10, 31, 17, 17], [30, 17, 30, 17, 30], [1, 17, 17, 30, 4], [14, 1, 2, 4, 31], [31, 4, 4, 4, 4]]; // (small lost letters, 5 dots wide, a number a row)
/** The few small things that move on it, on the ground: [{x, y, w, h, c}], whole px, in the look's colours. None with less movement. */
export function motes(w, s, L, u, now) {
  const out = [], inside = (x, y) => { const X = Math.round(x) - s.x, Y = Math.round(y) - s.y; return X >= 0 && Y >= 0 && X < s.w && Y < s.h && s.until[Y * s.w + X] > 0; };
  const put = (x, y, W, H, c) => { if (inside(x, y) && inside(x + W, y + H)) out.push({ x: Math.round(x), y: Math.round(y), w: W, h: H, c }); };
  for (const z of w.parts.slice(0, 4)) {
    const R = z.r || 0, big = R > 30;
    switch (w.name) {
      case "pool": case "crest": { // bubbles, coming up faster as the time runs out
        const n = big || z.kind === "line" ? 9 : 4;
        for (let i = 0; i < n; i++) {
          const beat = now / (900 - 520 * u) + rnd(i, 3), k = frac(beat), q = Math.floor(beat), a = rnd(i, q) * TAU, d = Math.sqrt(rnd(q, i));
          const [x, y] = z.kind === "line" ? [z.x + z.dx * z.len * u * rnd(i, q) - z.dy * (rnd(q, i) - 0.5) * z.w, z.y + z.dy * z.len * u * rnd(i, q) + z.dx * (rnd(q, i) - 0.5) * z.w] : [z.x + Math.cos(a) * d * R * u, z.y + Math.sin(a) * d * R * u];
          const up = Math.round(k * 5); if (k < 0.75) { put(x, y - up, 3, 1, "#ffffff"); put(x, y - up + 2, 3, 1, L.edgeHex); put(x - 1, y - up + 1, 1, 1, "#ffffff"); put(x + 3, y - up + 1, 1, 1, L.edgeHex); } else put(x + 1, y - up, 1, 1, "#ffffff");
        }
        break;
      }
      case "cracks": for (let i = 0; i < (big ? 8 : 4); i++) { const beat = now / 700 + rnd(i, 5), k = frac(beat), q = Math.floor(beat), a = rnd(i, q) * TAU, d = 1 - u * rnd(q, i); put(z.x + Math.cos(a) * d * R, z.y + Math.sin(a) * d * R - k * 9, 1, 2, k < 0.5 ? L.hotHex : L.edgeHex); } break;
      case "slabs": { const a = u * TAU - Math.PI / 2; for (let i = 0; i < 6; i++) { const d = ((i + 1) / 7) * R, hop = Math.abs(Math.sin(now / 110 + i * 2)) * 3; put(z.x + Math.cos(a) * d, z.y + Math.sin(a) * d - hop, 2, 2, i % 2 ? L.hotHex : "#ffffff"); } break; } // (pebbles jump along the hand)
      case "arcs": { // the arc from the last point to the next, a crooked line that holds for a moment at each
        const P = (k) => { const a = ((k * 2) % 5) / 5 * TAU - Math.PI / 2; return [z.x + Math.cos(a) * R, z.y + Math.sin(a) * R]; }, at = Math.min(4.999, u * 5), k = Math.floor(at), A = P(k), B = P(k + 1), far = Math.min(1, frac(at) * 1.6), n = Math.max(6, Math.round(R * 0.9)), q = Math.floor(now / 180);
        for (let i = 0; i <= n * far; i++) { const f = i / n, off = (Math.abs(((i + q * 3) % 8) - 4) - 2) * 1.6 * Math.min(1, 4 * f, 4 * (1 - f)), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; put(A[0] + (B[0] - A[0]) * f - (B[1] - A[1]) / l * off, A[1] + (B[1] - A[1]) * f + (B[0] - A[0]) / l * off, 2, 2, i % 3 ? "#ffffff" : L.hotHex); }
        for (let j = 0; j <= k + 1; j++) { const [x, y] = P(j); put(x - 1.5, y - 1.5, 3, 3, L.hotHex); }
        break;
      }
      case "gather": case "whirl": for (let i = 0; i < (big ? 7 : 4); i++) { // letters drawn in to the middle
        const d = (1 - u) * (0.55 + 0.4 * rnd(i, 1)) + 0.12, a = i * 2.4 + now / 900 + u * 3, x = z.x + Math.cos(a) * d * R, y = z.y + Math.sin(a) * d * R;
        if (w.name === "whirl") put(x, y, 4, 1, "#ffffff"); else for (const [q, c] of [[1, "#2e222f"], [0, "#ffffff"]]) LETTERS[i % 5].forEach((row, j) => { for (let b = 0; b < 5; b++) if (row & (16 >> b)) put(x - 2 + b + q, y - 2 + j + q, 1, 1, c); });
      } break;
      case "roots": case "coil": for (let i = 0; i < 5; i++) { // leaves open behind the tips
        const f = u * (0.25 + 0.7 * rnd(i, 2)), a = rnd(i, 9) * TAU, [x, y] = z.kind === "line" ? [z.x + z.dx * z.len * f - z.dy * (rnd(i, 4) - 0.5) * z.w, z.y + z.dy * z.len * f + z.dx * (rnd(i, 4) - 0.5) * z.w] : z.kind === "cone" ? [z.x + Math.cos(Math.atan2(z.dy, z.dx) + (rnd(i, 4) - 0.5) * z.half * 1.6) * R * f, z.y + Math.sin(Math.atan2(z.dy, z.dx) + (rnd(i, 4) - 0.5) * z.half * 1.6) * R * f] : [z.x + Math.cos(a) * R * f, z.y + Math.sin(a) * R * f];
        put(x, y, 2, 2, L.hotHex); put(x + 2, y - 1, 2, 1, L.edgeHex);
      } break;
    }
  }
  return out;
}
