// The pieces a raid boss's attacks are made of (prototype "raid_fx"; the owner, 2026-12-23: "it just shows like a flash
// of a different color of the targeted area, and that's just not interesting at all visually"). Six elements, and for
// each the same few pieces, drawn by code pixel by pixel on the game's own 64 colours:
//   burst   the thing itself where an attack lands, `R` px wide each way: fire that flares up, water that crashes and pulls
//           back, slabs of rock through the ground, roots that grow, sparks that jump from point to point, dark that swallows
//   sprout  a small upright piece of it: many side by side make a wave, a wall, a lane, a petal
//   fall    what comes down out of the sky before a burst
//   hint    what stirs in the ground while the attack still warns
//   scar    what it leaves for a moment
// An attack (raidfx.js) says where and when the pieces go, never what they are made of; so a new attack or a new element
// comes with all the others. No page here: a piece is painted once into plain pixels (raidfx-draw.js keeps the
// pictures), the same on every device from the same number, so nothing is worked out twice and nobody sees another raid.

/** The colours (Resurrect 64) of each element, darkest first: 0 the outline, 1-5 its own ramp, 6 and 7 for its second material. */
export const RAMPS = {
  ember: ["#2e222f", "#b33831", "#ea4f36", "#fb6b1d", "#f9c22b", "#fbff86", "#3e3546", "#625565"],
  tide: ["#323353", "#4d65b4", "#4d9be6", "#8fd3ff", "#c7dcd0", "#ffffff", "#484a77", "#8ff8e2"],
  stone: ["#2e222f", "#4c3e24", "#966c6c", "#ab947a", "#c7dcd0", "#ffffff", "#694f62", "#9e4539"],
  grove: ["#2e222f", "#4c3e24", "#165a4c", "#239063", "#91db69", "#cddf6c", "#ed8099", "#fdcbb0"],
  spark: ["#45293f", "#f79617", "#f9c22b", "#fbff86", "#ffffff", "#ffffff", "#4d65b4", "#8fd3ff"],
  dusk: ["#2e222f", "#45293f", "#6b3e75", "#905ea9", "#a884f3", "#eaaded", "#2e222f", "#ffffff"],
};
/** A boss's version in its own colours (raidvariants.js LOOKS): the same element, its fire blue, its leaves autumn red. */
export const VERSION_RAMPS = {
  "forgetting/whiteout": ["#323353", "#4d65b4", "#8fd3ff", "#c7dcd0", "#ffffff", "#ffffff", "#484a77", "#8fd3ff"],
  "forgetting/stolengold": ["#2e222f", "#6e2727", "#cd683d", "#f79617", "#fbff86", "#ffffff", "#9e4539", "#f9c22b"],
  "marid/seaglass": ["#0b5e65", "#0b8a8f", "#0eaf9b", "#30e1b9", "#8ff8e2", "#ffffff", "#0b5e65", "#8ff8e2"],
  "marid/nightbottle": ["#2e222f", "#45293f", "#6b3e75", "#905ea9", "#a884f3", "#eaaded", "#2e222f", "#ffffff"],
  "ifrit/blueflame": ["#323353", "#4d65b4", "#4d9be6", "#8fd3ff", "#ffffff", "#ffffff", "#484a77", "#f9c22b"],
  "ifrit/ghostflame": ["#2e222f", "#165a4c", "#239063", "#1ebc73", "#91db69", "#cddf6c", "#2e222f", "#fbff86"],
  "ifrit/whitehot": ["#6e2727", "#ea4f36", "#f79617", "#f9c22b", "#fbff86", "#ffffff", "#3e3546", "#625565"],
  "silat/autumn": ["#2e222f", "#4c3e24", "#9e4539", "#cd683d", "#f79617", "#fbb954", "#ae2334", "#f9c22b"],
  "silat/rosethorn": ["#2e222f", "#45293f", "#165a4c", "#239063", "#92a984", "#ed8099", "#f04f78", "#fdcbb0"],
  "silat/moonlit": ["#2e222f", "#323353", "#484a77", "#4d65b4", "#9babb2", "#c7dcd0", "#2e222f", "#fbff86"],
  "nasnas/ashen": ["#2e222f", "#3e3546", "#625565", "#7f708a", "#9babb2", "#c7dcd0", "#2e222f", "#f57d4a"],
  "nasnas/desert": ["#2e222f", "#6e2727", "#9e4539", "#cd683d", "#fbb954", "#fdcbb0", "#6e2727", "#e6904e"],
  "nasnas/drowned": ["#313638", "#0b5e65", "#0b8a8f", "#0eaf9b", "#30e1b9", "#8ff8e2", "#374e4a", "#92a984"],
};
export const rampOf = (element, version = "") => VERSION_RAMPS[version] || RAMPS[element] || RAMPS.dusk;

/** How each piece plays: how many frames, how long each shows (ms: the blow quick, its peak and what it leaves slower,
 * so it can be read), and whether it goes round while it stays. */
export const PIECES = {
  burst: { frames: 11, ms: [45, 50, 60, 90, 120, 125, 120, 110, 100, 95, 95] },
  sprout: { frames: 9, ms: [45, 45, 55, 100, 125, 125, 105, 95, 90], hold: [3, 5] },
  fall: { frames: 3, ms: 70, loop: true },
  hint: { frames: 6, ms: 130, loop: true },
  scar: { frames: 6, ms: 300 },
};
/** When each frame of a piece begins, in seconds, and last its whole length. */
export const STARTS = Object.fromEntries(Object.entries(PIECES).map(([k, p]) => { const at = [0]; for (let i = 0; i < p.frames; i++) at.push(at[i] + (p.ms[i] ?? p.ms) / 1000); return [k, at]; }));
/** The sizes a piece is painted in (px each way), so a few pictures serve every attack. */
export const SIZES = { burst: [16, 22, 32, 42], sprout: [16, 24, 34], fall: [10, 16, 26], hint: [10], scar: [14, 24, 38] };
export const sizeFor = (piece, r) => { const s = SIZES[piece]; return s.reduce((best, x) => (Math.abs(x - r) < Math.abs(best - r) ? x : best), s[0]); };
export const VARIANTS = 3; // (each piece in three shapes, so a row of them is not one stamp)

/** A number in 0..1 from any whole numbers: the same on every device. */
export function rnd(...n) {
  let x = 0x9e3779b9;
  for (const v of n) { x = Math.imul(x ^ Math.trunc(v), 0x9e3779b1) >>> 0; x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0; x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0; x = (x ^ (x >>> 16)) >>> 0; }
  return (x >>> 0) / 4294967296;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const out = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;          // fast, then slower
const pop = (t) => { const k = clamp(t, 0, 1) - 1; return 1 + 2.7 * k ** 3 + 1.7 * k ** 2; }; // a little past, then back

/** A square of pixels with the piece's own point (the ground it stands on) at 0, 0; up is less. -1: nothing there. */
class Sheet {
  constructor(left, up, right, down) { this.l = Math.ceil(left); this.u = Math.ceil(up); this.w = this.l + Math.ceil(right) + 1; this.h = this.u + Math.ceil(down) + 1; this.px = new Int8Array(this.w * this.h).fill(-1); }
  set(x, y, c) { x = Math.round(x) + this.l; y = Math.round(y) + this.u; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; }
  get(x, y) { x = Math.round(x) + this.l; y = Math.round(y) + this.u; return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.px[y * this.w + x] : -1; }
  /** Every pixel asked in turn: f(x, y) gives a colour or -1 to leave it. */
  each(f, x0 = -this.l, y0 = -this.u, x1 = this.w - this.l - 1, y1 = this.h - this.u - 1) { for (let y = Math.max(-this.u, Math.floor(y0)); y <= Math.min(this.h - this.u - 1, y1); y++) for (let x = Math.max(-this.l, Math.floor(x0)); x <= Math.min(this.w - this.l - 1, x1); x++) { const c = f(x, y); if (c >= 0) this.px[(y + this.u) * this.w + x + this.l] = c; } }
  disc(cx, cy, r, c, flat = 1) { this.each((x, y) => ((x - cx) ** 2 + ((y - cy) / flat) ** 2 <= r * r ? c : -1), cx - r, cy - r, cx + r, cy + r); }
  hoop(cx, cy, r, w, c, flat = 1) { this.each((x, y) => { const d = Math.hypot(x - cx, (y - cy) / flat); return d <= r && d > r - w ? c : -1; }, cx - r, cy - r, cx + r, cy + r); }
  line(x0, y0, x1, y1, c, w = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (w <= 1) this.set(x, y, c); else for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) this.set(x + a - (w - 1) / 2, y + b - (w - 1) / 2, c); } }
  /** A one-pixel dark edge round everything drawn, outside it only. */
  edge(c = 0) { const src = this.px.slice(), { w, h } = this; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (src[i] >= 0) continue; if ((x && src[i - 1] >= 0) || (x < w - 1 && src[i + 1] >= 0) || (y && src[i - w] >= 0) || (y < h - 1 && src[i + w] >= 0)) this.px[i] = c; } }
}
/** Smooth noise, 0..1 (from one table of numbers made once: asked thousands of times a picture). */
const TABLE = Float32Array.from({ length: 4096 }, (_, i) => rnd(i, 77));
const noise = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), o = xi + yi * 61 + s * 389; const a = TABLE[o & 4095], b = TABLE[(o + 1) & 4095], c = TABLE[(o + 61) & 4095], d = TABLE[(o + 62) & 4095]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };

// ----- ember: it flares up, breaks into sparks, leaves embers -----
const flame = (g, wide, tall, t, s, cx = 0) => { // a body of fire: licking tongues, hottest low in the middle, eaten away from the edges as it dies
  const grow = t < 0.3 ? out(t / 0.3) : 1 - ((t - 0.3) / 0.7) ** 1.6 * 0.75, die = clamp((t - 0.45) / 0.55, 0, 1);
  g.each((x, y) => {
    const u = Math.abs(x - cx) / wide; if (u > 1.05) return -1;
    const up = (wide * 0.42 * Math.sqrt(Math.max(0, 1 - u * u)) - y) / (tall * grow + 0.01); // (its foot is round: it stands on the ground, not on a line)
    if (up < 0) return -1;
    const n = noise(x * 0.16, y * 0.1 + t * 9, s) * 0.62 + noise(x * 0.36, y * 0.22 + t * 14, s + 5) * 0.38;
    const heat = 1.05 - u ** 1.7 * 0.85 - up * 0.95 + (n - 0.5) * 1.15 - die * 0.75;
    return heat < 0.08 ? -1 : heat < 0.22 ? 1 : heat < 0.4 ? 2 : heat < 0.62 ? 3 : heat < 0.86 ? 4 : 5;
  });
};
const sparks = (g, n, t, s, reach, c = [5, 4, 3, 1]) => { for (let i = 0; i < n; i++) { const a = -Math.PI * (0.12 + 0.76 * rnd(i, s, 1)), v = 0.55 + 0.45 * rnd(i, s, 2), k = t * 1.15, x = Math.cos(a) * reach * v * out(k), y = Math.sin(a) * reach * 1.15 * v * out(k) + reach * 1.0 * k * k; if (t > 0.04 && y < 6 && k < 0.6 + 0.4 * v) { const col = c[Math.min(3, Math.floor(k * 4))]; g.set(x, y, col); if (k < 0.5) g.set(x + 1, y, col); } } };
const EMBER = {
  burst(g, t, R, s) {
    if (t < 0.14) g.disc(0, -1, R * (0.5 + t * 3.4), 4, 0.62);
    for (let i = 0; i < 4; i++) if (t > 0.42) { const k = (t - 0.42) / 0.58, x = (rnd(i, s, 9) - 0.5) * R * 1.4, y = -R * (0.5 + rnd(i, s, 8) * 0.7) - k * R * 0.75, r = R * 0.27 * (1 - k * 0.75); g.each((a, b) => { const d = Math.hypot(a - x, b - y) / r + (noise(a * 0.35, b * 0.35, s + i) - 0.5) * 0.9; return d > 1 || (k > 0.55 && (a + b) % 2) ? -1 : a - x + b - y < -r * 0.25 ? 7 : 6; }, x - r * 1.4, y - r * 1.4, x + r * 1.4, y + r * 1.4); }
    flame(g, R * 0.95, R * 1.9, t, s);
    if (t < 0.2) g.disc(0, -2, R * 0.42 * (1 - t * 3), 5, 0.7);
    sparks(g, Math.round(R * 0.55), t, s, R * 1.25);
  },
  sprout(g, t, R, s) { flame(g, R * 0.36, R * 1.15, t, s); sparks(g, 3, t, s, R * 0.8); },
  fall(g, t, R, s) { // a burning rock, its tail above it
    g.each((x, y) => { const up = -y / (R * 2.6), u = Math.abs(x) / (R * 0.72); if (up < 0 || up > 1) return -1; const h = 1 - up * 1.05 - u * u * (0.7 + up) + (noise(x * 0.3, y * 0.14 + t * 9, s) - 0.5) * 0.9; return h < 0.05 ? -1 : h < 0.3 ? 2 : h < 0.6 ? 3 : 4; });
    g.disc(0, 0, R * 0.62, 6); g.disc(-R * 0.12, -R * 0.12, R * 0.42, 1); g.set(-R * 0.2, 0, 4); g.set(R * 0.2, R * 0.2, 4); g.set(R * 0.1, -R * 0.25, 5); g.edge();
  },
  hint(g, t, R, s) { // a crack that glows, two sparks rising from it
    const lit = 3 + (Math.sin(t * Math.PI * 2) > 0 ? 1 : 0); let x = -R * 0.7, y = 0;
    while (x < R * 0.7) { const nx = x + 2 + rnd(x + 99, s) * 2, ny = clamp(y + (rnd(x + 99, s, 2) - 0.5) * 5, -3, 3); g.line(x, y + 1, nx, ny + 1, 0); g.line(x, y, nx, ny, lit); x = nx; y = ny; }
    for (let i = 0; i < 2; i++) { const k = (t + i * 0.5) % 1; g.set((rnd(i, s, 3) - 0.5) * R + Math.sin(k * 6 + i), -k * R * 1.5, k < 0.6 ? 4 : 2); }
  },
  scar(g, t, R, s) { // charred ground, its embers going out one by one
    g.each((x, y) => { const d = Math.hypot(x, y / 0.62) / R + (noise(x * 0.22, y * 0.3, s) - 0.5) * 0.6; if (d > 0.92 - t * 0.35) return -1; const e = rnd(x >> 1, y >> 1, s); return e > 0.93 - (1 - t) * 0.1 && e < 0.995 - t * 0.05 ? (e > 0.95 ? 3 : 2) : (x + y) % 2 && d > 0.7 - t * 0.3 ? -1 : 6; });
  },
};
// ----- tide: it crashes down, spreads out, and pulls back -----
const TIDE = {
  burst(g, t, R, s) {
    const go = t < 0.5 ? out(t / 0.5) : 1 - ((t - 0.5) / 0.5) ** 1.5 * 0.72, r = R * (0.25 + 0.85 * go), flat = 0.62; // out, then back
    const back = t > 0.5;
    g.each((x, y) => { const d = Math.hypot(x, y / flat), w = r * (0.93 + 0.1 * Math.sin(Math.atan2(y / flat, x) * 7 + s + t * 5)); if (d > w) return -1; if (d > w - 2.2) return 5; if (d > w - 4.2) return 3; const l = noise(x * 0.2 + (back ? t * 5 : 0), y * 0.42, s); if (back && t > 0.72 && l > 1.35 - t * 0.9) return -1; return l > 0.68 ? 3 : d > w * 0.55 ? 2 : 1; });
    if (t < 0.62) { // the crown: a wall of water thrown up all round
      const k = t / 0.62, high = Math.sin(Math.min(1, k * 1.05) * Math.PI) * R * 0.95, n = Math.round(9 + R * 0.35);
      for (const near of [false, true]) for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + s; if ((Math.sin(a) > 0) !== near) continue;
        const h = high * (0.55 + 0.45 * rnd(i, s, 4)), x = Math.cos(a) * r * 0.86, y = Math.sin(a) * r * 0.86 * flat, lean = Math.cos(a) * h * 0.28, w = Math.max(2, R * 0.13);
        for (let q = 0; q <= h; q++) { const f = q / Math.max(1, h), ww = w * (1 - f * 0.65); for (let e = -ww; e <= ww; e++) g.set(x + e + lean * f * f, y - q, q > h - 3 ? 5 : e < -ww * 0.3 ? 3 : e > ww * 0.5 ? 1 : 2); }
        if (h > 6) g.set(x + lean * 1.5, y - h - 3 - k * 4, 5);
      }
    }
    if (t < 0.5) { const h = R * 1.7 * Math.sin(Math.min(1, t / 0.5) * Math.PI), w = R * 0.3; g.each((x, y) => { const f = -y / Math.max(1, h * (0.8 + 0.4 * noise(x * 0.4, t * 9, s + 2))); if (f < 0 || f > 1) return -1; const ww = w * (1.2 - f ** 0.8 * 1.05) + (noise(x * 0.2, y * 0.22 + t * 12, s) - 0.5) * R * 0.22; if (noise(x * 0.35, y * 0.3 + t * 15, s + 4) < f * 0.5 - 0.1) return -1; return Math.abs(x) > ww ? -1 : f > 0.86 ? 5 : x < -ww * 0.25 ? 4 : x > ww * 0.55 ? 2 : 3; }); }
    sparks(g, Math.round(R * 0.35), t * 0.9, s, R * 1.15, [5, 5, 3, 3]);
  },
  sprout(g, t, R, s) { // a crest that rises, curls over at its tip, and sinks away into foam
    const up = t < 0.35 ? out(t / 0.35) : 1 - ((t - 0.35) / 0.65) ** 1.4, h = R * 1.05 * up, w = R * 0.62, way = s % 2 ? 1 : -1;
    g.each((x, y) => { const u = (x * way) / w; if (u < -1 || u > 0.62) return -1; // its long back, then a steep hollow front
      const top = u < 0.25 ? h * (0.5 - 0.5 * Math.cos(((u + 1) / 1.25) * Math.PI)) : h * (1 - ((u - 0.25) / 0.37) ** 2) ** 0.5, hollow = u > 0.12 ? h * 0.72 * Math.sqrt(Math.max(0, 1 - ((u - 0.62) / 0.5) ** 2)) : 0;
      if (-y > top || y > 3 - u * u * 3) return -1; if (hollow && -y < hollow && -y > 2) return -1;
      return -y > top - 2.2 ? 5 : u > 0.02 ? 1 : Math.sin(u * 9 + y * 0.35 + s) > 0.55 ? 3 : 2; });
    if (h > 6) for (let i = 0; i < 4; i++) { const k = (t * 2 + i / 4) % 1; g.set(way * w * (0.55 + 0.35 * k), -h * (0.95 - k * 0.9), i % 2 ? 5 : 4); g.set(way * w * (0.55 + 0.35 * k) + 1, -h * (0.95 - k * 0.9), 5); }
    g.each((x, y) => (Math.abs(x) < w * (1.1 - t * 0.4) && Math.abs(y - 3) < 1.4 && rnd(x >> 1, y, s) > 0.25 + t * 0.6 ? 5 : -1));
  },
  fall(g, t, R, s) { // a great drop, trailing beads
    for (let y = -R * 1.7; y <= R * 0.75; y++) { const f = y < 0 ? 1 + y / (R * 1.7) : Math.sqrt(Math.max(0, 1 - (y / (R * 0.75)) ** 2)), w = R * 0.68 * f ** (y < 0 ? 1.3 : 1); for (let x = -w; x <= w; x++) g.set(x, y, x < -w * 0.45 && y > -R * 0.6 ? 4 : x > w * 0.4 ? 1 : 2); }
    g.disc(-R * 0.25, -R * 0.05, R * 0.14, 5); g.set(Math.sin(t * 6 + s) * 2, -R * 2, 3); g.set(1, -R * 2.35, 4); g.edge();
  },
  hint(g, t, R) { for (const o of [0, 0.5]) { const k = (t + o) % 1; g.hoop(0, 0, R * (0.2 + 0.8 * k), 1.1, k < 0.5 ? 4 : 3, 0.55); } },
  scar(g, t, R, s) { // a puddle that shrinks towards where it came from, its rim shining
    const r = R * (1 - t * 0.55); g.each((x, y) => { const d = Math.hypot(x, y / 0.6) / r + (noise(x * 0.18, y * 0.3, s) - 0.5) * 0.55; if (d > 0.9) return -1; return d > 0.78 ? 4 : noise(x * 0.25, y * 0.9 - t * 3, s + 3) > 0.7 ? 3 : t > 0.6 && (x + y) % 2 ? -1 : 2; });
  },
};
// ----- stone: slabs break up through the ground, stand, and crumble -----
const slab = (g, x, y, w, h, lean, s) => { // one splinter of rock: a lit side, a dark side, a bright edge between, broken lines across
  if (h < 2) return;
  for (let q = 0; q <= h; q++) { const f = q / h, ww = w * (1 - f) ** 0.75 + 0.4, cx = x + lean * h * f, ridge = cx + ww * 0.18 * Math.sin(q * 0.5 + s); for (let e = Math.floor(cx - ww); e <= cx + ww; e++) { const dark = e > ridge; g.set(e, y - q, Math.abs(e - ridge) < 0.6 ? 4 : dark ? (q % 9 === 5 ? 1 : 6) : q % 11 === 7 ? 2 : 3); } }
};
const STONE = {
  burst(g, t, R, s) {
    const n = 5 + Math.round(R / 9), list = [];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + s, k = out(t * 4); let x = Math.cos(a) * R * 0.3, y = Math.sin(a) * R * 0.2; for (let j = 0; j < 3; j++) { const r = R * (0.3 + 0.27 * (j + 1)) * k, b = a + (rnd(i, j, s) - 0.5) * 0.7, nx = Math.cos(b) * r, ny = Math.sin(b) * r * 0.62; if (t < 0.9) g.line(x, y, nx, ny, 0, j ? 1 : 2); x = nx; y = ny; } }
    for (let i = 0; i < n; i++) { const mid = i === 0, a = (i / (n - 1)) * Math.PI * 2 + s * 1.7, d = mid ? 0 : R * (0.42 + 0.3 * rnd(i, s, 2)); list.push({ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.6 + R * 0.08, h: R * (mid ? 1.55 : 0.6 + 0.6 * rnd(i, s, 3)), w: R * (mid ? 0.26 : 0.15 + 0.08 * rnd(i, s, 4)), lean: mid ? 0.06 : Math.cos(a) * 0.42, at: mid ? 0 : 0.03 + 0.09 * rnd(i, s, 5) }); }
    list.sort((a, b) => a.y - b.y);
    for (const p of list) { const up = pop((t - p.at) / 0.16), sink = clamp((t - 0.58 - p.at) / 0.36, 0, 1); if (t < p.at) continue; slab(g, p.x, p.y, p.w, p.h * up * (1 - sink * sink), p.lean, s); }
    g.edge();
    for (let i = 0; i < R * 0.5; i++) { const a = rnd(i, s, 6) * Math.PI * 2, v = 0.5 + 0.6 * rnd(i, s, 7), k = t * 1.3, x = Math.cos(a) * R * 1.05 * v * out(k), y = Math.sin(a) * R * 0.5 * v * out(k) - Math.max(0, R * 1.5 * v * (k * 1.6 - k * k * 2.2)); if (k > 1) continue; const c = i % 3 === 0 ? 3 : i % 3 === 1 ? 1 : 7; g.set(x, y, c); g.set(x + 1, y, c); if (i % 2) { g.set(x, y + 1, 0); g.set(x + 1, y + 1, c); } }
    if (t < 0.4) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, r = R * (0.5 + t * 1.6); g.disc(Math.cos(a) * r, Math.sin(a) * r * 0.55, R * 0.13 * (1 - t * 2.2), 3); }
  },
  sprout(g, t, R, s) { const up = t < 0.25 ? pop(t / 0.25) : 1 - clamp((t - 0.6) / 0.4, 0, 1) ** 1.5; slab(g, -R * 0.2, 1, R * 0.16, R * 0.62 * up, -0.22, s); slab(g, R * 0.22, 2, R * 0.14, R * 0.5 * up, 0.25, s + 2); slab(g, 0, 3, R * 0.2, R * 1.0 * up, (rnd(s, 3) - 0.5) * 0.3, s + 1); g.edge(); for (let i = 0; i < 5; i++) { const k = t * 1.4, x = (rnd(i, s) - 0.5) * R * (0.5 + k), y = 2 - R * 0.9 * (k * 1.5 - k * k * 1.9) * (0.5 + rnd(i, s, 2) / 2); if (y < 4) { g.set(x, y, i % 2 ? 1 : 3); g.set(x + 1, y, i % 2 ? 1 : 3); } } },
  fall(g, t, R, s) { // a boulder, turning
    g.each((x, y) => { const a = Math.atan2(y, x), r = R * (0.82 + 0.13 * Math.sin(a * 3 + s) + 0.08 * Math.sin(a * 7 + s * 2)); const d = Math.hypot(x, y); if (d > r) return -1; const l = -x * 0.5 - y * 0.8 + Math.sin(a * 5 + t * 6) * R * 0.12; return l > R * 0.42 ? 4 : l > R * 0.05 ? 3 : l > -R * 0.35 ? 2 : 6; });
    g.line(-R * 0.3, -R * 0.1, R * 0.15, R * 0.2, 1); g.line(R * 0.15, R * 0.2, R * 0.1, R * 0.5, 1); g.edge(); for (let i = 0; i < 4; i++) g.line((i - 1.5) * R * 0.4, -R * (1.2 + 0.2 * (i % 2)), (i - 1.5) * R * 0.4, -R * (1.6 + 0.3 * ((i + t * 3) % 2)), 3); },
  hint(g, t, R, s) { for (let i = 0; i < 5; i++) { const k = (t + rnd(i, s)) % 1, x = (rnd(i, s, 2) - 0.5) * R * 1.7, y = (rnd(i, s, 3) - 0.5) * R * 0.8, hop = Math.max(0, Math.sin(k * Math.PI * 2)) * 4; g.set(x, y + 1, 0); g.set(x + 1, y + 1, 0); g.set(x, y - hop, 4); g.set(x + 1, y - hop, 3); } g.line(-R * 0.6, 2, -R * 0.1, -1, 0); g.line(-R * 0.1, -1, R * 0.6, 2, 0); },
  scar(g, t, R, s) { // broken ground: cracks with a lit edge, and lumps of rock that crumble smaller
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + s, r = R * (0.75 + 0.2 * rnd(i, s)) * (1 - Math.max(0, t - 0.5) * 0.9), x1 = Math.cos(a + 0.25) * r * 0.6, y1 = Math.sin(a + 0.25) * r * 0.36; for (const [o, c] of [[1, 2], [0, 0]]) { g.line(Math.cos(a) * R * 0.15, Math.sin(a) * R * 0.1 + o, x1, y1 + o, c); g.line(x1, y1 + o, Math.cos(a) * r, Math.sin(a) * r * 0.6 + o, c); } }
    const n = Math.round(5 + R * 0.3), left = 1 - Math.max(0, t - 0.4) * 1.3;
    for (let i = 0; i < n; i++) { const a = i * 2.4 + s, d = R * 0.85 * Math.sqrt(rnd(i, s, 2)), w = Math.round((2 + rnd(i, s, 3) * R * 0.13) * left), h = Math.round(w * 0.8), x = Math.cos(a) * d, y = Math.sin(a) * d * 0.6; if (w < 1) continue; for (let q = 0; q <= h; q++) for (let e = -w; e <= w; e++) { const m = Math.abs(e) + q * 0.6; if (m <= w + 0.5) g.set(x + e, y - q, q === 0 || m > w - 0.4 ? 0 : e < 0 ? 4 : q % 3 ? 3 : 2); } }
  },
};
// ----- grove: roots push out of the ground and grow, flower, and wither -----
const root = (g, a, len, from, to, s, thick, up = 0.8) => { // one root: it creeps out, arches up and curls at its tip
  const n = Math.max(6, Math.round(len * 1.3)), curl = (rnd(s, 5) < 0.5 ? -1 : 1) * (1.3 + rnd(s, 6)); const pts = [];
  let x = 0, y = 0, dir = a; for (let i = 0; i <= n; i++) { const f = i / n; pts.push([x, y - Math.sin(Math.min(1, f * 1.15) * Math.PI) * len * 0.42 * up, f]); dir += (curl * f * f * 5.5) / n + Math.sin(i * 0.5 + s) * 0.05; x += (Math.cos(dir) * len) / n; y += (Math.sin(dir) * len * 0.62) / n; }
  const draw = (dw, c, ox = 0, oy = 0) => { for (const [px, py, f] of pts) { if (f < from || f > to) continue; const w = Math.max(0, thick * (1 - f * 0.75) + dw); if (w > 0) for (let i = -w; i <= w; i++) for (let j = -w; j <= w; j++) if (i * i + j * j <= w * w + 0.3) g.set(px + i + ox, py + j + oy, c); } };
  draw(1, 0); draw(0, 2); draw(-0.7, 3, -0.5, -0.6);
  pts.forEach(([px, py, f], i) => { if (f >= from && f <= to && i % 7 === 3) { const e = i % 2 ? 1 : -1, w = thick * (1 - f * 0.75); g.set(px + e * (w + 1), py - 1, 4); g.set(px + e * (w + 2), py - 2, 5); } });
  return pts[Math.max(0, Math.min(n, Math.floor(to * n)))];
};
const leaf = (g, x, y, a, l, c = 4) => { for (let i = 0; i <= l; i++) { const w = Math.sin((i / l) * Math.PI) * l * 0.3; for (let e = -w; e <= w; e++) g.set(x + Math.cos(a) * i - Math.sin(a) * e, y + Math.sin(a) * i + Math.cos(a) * e, e > w * 0.2 ? c - 1 : c); } g.line(x, y, x + Math.cos(a) * l * 0.8, y + Math.sin(a) * l * 0.8, 2); };
const GROVE = {
  burst(g, t, R, s) {
    const n = 7, grow = out(t / 0.42), fade = clamp((t - 0.66) / 0.34, 0, 1); g.disc(0, 0, R * 0.3 * Math.min(1, t * 6) * (1 - fade), 1, 0.6);
    const order = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + s * 0.9).sort((a, b) => Math.sin(a) - Math.sin(b));
    order.forEach((a, i) => { const len = R * (1.35 + 0.35 * rnd(i, s, 3)), tip = root(g, a, len, fade, grow, s * 13 + i, Math.max(1.6, R * 0.12), 1.15); if (tip && t > 0.3 && fade < 0.7) leaf(g, tip[0], tip[1], a + (i % 2 ? 0.6 : -0.9), Math.max(5, R * 0.36) * Math.min(1, (t - 0.3) * 8), i % 2 ? 4 : 5); });
    if (t > 0.3 && t < 0.86) { const k = pop((t - 0.3) / 0.2) * (1 - clamp((t - 0.72) / 0.14, 0, 1)), r = R * 0.38 * k; g.each((x, y) => { const yy = y + R * 0.42, d = Math.hypot(x, yy / 0.8), w = r * (0.72 + 0.3 * Math.abs(Math.sin(Math.atan2(yy, x) * 2.5 + s))); return d > w ? -1 : d < r * 0.26 ? 7 : d > w - 1.4 ? 0 : 6; }); }
    for (let i = 0; i < 6; i++) if (t > 0.4) { const k = (t - 0.4) / 0.6, x = (rnd(i, s, 7) - 0.5) * R * 2 + Math.sin(k * 7 + i) * 3, y = -R * (1.1 - k * 1.1 * (0.6 + rnd(i, s, 8) * 0.5)); g.set(x, y, 4); g.set(x + 1, y, 5); g.set(x, y + 1, 3); }
  },
  sprout(g, t, R, s) { const up = t < 0.35 ? out(t / 0.35) : 1, gone = clamp((t - 0.66) / 0.34, 0, 1), h = R * 1.0 * up * (1 - gone * 0.9), sw = (rnd(s, 1) - 0.5) * R * 0.5; let last = [0, 2];
    for (let q = 0; q <= h; q++) { const f = q / Math.max(1, R), x = Math.sin(f * 5 + s) * R * 0.13 + sw * f * f, w = Math.max(0.6, R * 0.1 * (1 - f * 0.7)); for (let e = -w - 1; e <= w + 1; e++) g.set(x + e, 2 - q, Math.abs(e) > w ? 0 : e < 0 ? 3 : 2); if (q % 6 === 4) { const e = q % 12 === 4 ? 1 : -1; g.set(x + e * (w + 1), 1 - q, 4); g.set(x + e * (w + 2), -q, 5); } last = [x, 2 - q]; }
    if (h > R * 0.35) { leaf(g, last[0], last[1], -0.5, R * 0.3, 4); leaf(g, last[0], last[1], -2.6, R * 0.26, 5); if (s % 3 === 0) g.disc(last[0], last[1] - 1, R * 0.1, 6); } },
  fall(g, t, R, s) { g.each((x, y) => { const f = (y + R) / (2 * R); if (f < 0 || f > 1) return -1; const w = R * 0.72 * Math.sin(f ** 0.75 * Math.PI) ** 0.8; return Math.abs(x) > w ? -1 : Math.abs(x + Math.sin(f * 4) * 2) < 1 ? 1 : x < 0 ? 3 : 2; }); // a thorny seed pod
    g.edge(); for (let i = 0; i < 6; i++) { const e = i % 2 ? 1 : -1, y = -R * 0.6 + (i >> 1) * R * 0.5; g.line(e * R * 0.55, y, e * R * 0.95, y - 2, 5); } leaf(g, 0, -R, -1.2 + Math.sin(t * 6 + s) * 0.3, R * 0.8, 4); leaf(g, 0, -R, -2.1 - Math.sin(t * 6 + s) * 0.3, R * 0.7, 5); },
  hint(g, t, R, s) { const k = 0.5 + 0.5 * Math.sin(t * Math.PI * 2); g.line(-R * 0.5, 2, R * 0.5, 2, 1); g.line(0, 2, 0, -2 - k * 3, 3); leaf(g, 0, -2 - k * 3, -0.6 + (rnd(s) - 0.5) * 0.4, 3 + k * 2, 4); leaf(g, 0, -1 - k * 3, -2.5, 3 + k * 1.5, 5); },
  scar(g, t, R, s) { for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + s; root(g, a, R * 0.85, t * 0.6, 1 - t * 0.35, s * 7 + i, 1.2, 0.05); } for (let i = 0; i < R * 0.3; i++) if (rnd(i, s, 4) > t * 0.7) { const a = rnd(i, s, 1) * 6.28, d = R * 0.9 * rnd(i, s, 2); g.set(Math.cos(a) * d, Math.sin(a) * d * 0.6, 4); g.set(Math.cos(a) * d + 1, Math.sin(a) * d * 0.6, 3); } },
};
// ----- spark: a bolt comes down, then it jumps from point to point -----
const bolt = (g, x0, y0, x1, y1, s, jag, wide = 1) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7)), px = -(y1 - y0), py = x1 - x0, l = Math.hypot(px, py) || 1, pts = [[x0, y0]]; for (let i = 1; i < n; i++) { const f = i / n, j = (rnd(i, s, 3) - 0.5) * 2 * jag; pts.push([x0 + (x1 - x0) * f + (px / l) * j, y0 + (y1 - y0) * f + (py / l) * j]); } pts.push([x1, y1]);
  for (const [w, c] of wide > 1 ? [[wide + 2, 1], [wide, 3], [Math.max(1, wide - 2), 4]] : [[3, 1], [1, 3]]) for (let i = 1; i < pts.length; i++) g.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c, w); };
const star = (g, x, y, r, c = 4) => { for (let i = -r; i <= r; i++) { g.set(x + i, y, c); g.set(x, y + i, c); } if (r > 2) for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.set(x + i, y + j, 3); };
const SPARK = {
  burst(g, t, R, s) {
    const beat = Math.floor(t * 11), n = 6 + Math.round(R / 12), at = (i) => { const a = ((i * 5) % n / n) * Math.PI * 2 + s, d = R * (0.6 + 0.35 * rnd(i, s, 2)); return [Math.cos(a) * d, Math.sin(a) * d * 0.62]; };
    if (t < 0.9) for (let i = 0; i < n; i++) { const [x, y] = at(i); if (i <= beat + 1) { g.set(x, y, 2); g.set(x + 1, y, 1); } }
    if (t < 0.32) { bolt(g, (rnd(s, 9) - 0.5) * R, -R * 3, 0, 0, s * 31 + beat, R * 0.2, beat < 2 ? 5 : 3); g.disc(0, 0, R * (0.55 - t), 3, 0.6); g.disc(0, 0, R * (0.36 - t), 4, 0.6); if (beat < 3) for (let i = 0; i < 5; i++) { const a = -0.3 - i * 0.63; g.line(Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3, Math.cos(a) * R * 0.75, Math.sin(a) * R * 0.75, 3, 2); } }
    for (let i = 0; i < 3; i++) { const j = beat - 1 - i; if (j < 0 || j >= n + 2 || i > 2 - Math.floor(t * 2.4)) continue; const a = j ? at((j - 1) % n) : [0, 0], b = at(j % n); bolt(g, a[0], a[1] - 1, b[0], b[1] - 1, s * 17 + beat * 3 + i, R * 0.14, i === 0 ? 3 : 1); if (i === 0) star(g, b[0], b[1] - 1, 3); }
    sparks(g, Math.round(R * 0.3), t, s, R * 0.9, [4, 3, 2, 1]);
  },
  sprout(g, t, R, s) { const beat = Math.floor(t * 9); if (t > 0.92) return; const h = R * (t < 0.2 ? 1.15 : t < 0.7 ? 0.85 : 0.45); bolt(g, (rnd(beat, s, 1) - 0.5) * R * 0.5, -h, (rnd(beat, s, 2) - 0.5) * 3, 2, s * 7 + beat, R * 0.15, t < 0.3 ? 3 : 1); g.disc(0, 2, Math.max(1, R * 0.2 * (1 - t)), 3, 0.5); if (beat % 2) star(g, (rnd(beat, s, 4) - 0.5) * R * 0.8, -h * rnd(beat, s, 5), 2); if (t > 0.4) bolt(g, -R * 0.4, 1, R * 0.4, 1, s + beat, 3, 1); },
  fall(g, t, R, s) { const beat = Math.floor(t * 3); g.disc(0, 0, R * 0.62, 1); g.disc(0, 0, R * 0.48, 2); g.disc(-1, -1, R * 0.3, 4); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28 + beat * 0.7 + s; bolt(g, Math.cos(a) * R * 0.4, Math.sin(a) * R * 0.4, Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05, i + beat * 9 + s, 2, 1); } bolt(g, 0, -R, (rnd(beat, s) - 0.5) * R, -R * 2.3, beat + s, R * 0.25, 1); },
  hint(g, t, R, s) { const beat = Math.floor(t * 6); if (beat % 3 === 2) return; const a = rnd(beat >> 1, s) * 6.28; bolt(g, Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.35, -Math.cos(a) * R * 0.5, -Math.sin(a) * R * 0.3, s + beat, 3, 1); g.set(Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.35, 4); },
  scar(g, t, R, s) { // burnt ground with the bolt's branches still glowing in it, and a spark that goes on jumping
    const r = R * (0.62 - t * 0.2);
    g.each((x, y) => { const d = Math.hypot(x, y / 0.6) / r + (noise(x * 0.25, y * 0.35, s) - 0.5) * 0.7; return d > 0.95 || (d > 0.5 + (1 - t) * 0.3 && (x + y) % 2) ? -1 : 0; });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 + s; let x = 0, y = 0; for (let j = 1; j <= 4; j++) { const b = a + (rnd(i, j, s) - 0.5) * 1.3, nx = x + Math.cos(b) * R * 0.24, ny = y + Math.sin(b) * R * 0.15; if (rnd(i, j, s, 9) > t * 0.8 - 0.15) { g.line(x, y + 1, nx, ny + 1, 0); g.line(x, y, nx, ny, t < 0.3 ? 3 : t < 0.65 ? 2 : 1); } x = nx; y = ny; } }
    const beat = Math.floor(t * 6); if (beat < 5) for (const k of [0, 1]) { const a = rnd(beat, s, 4 + k) * 6.28; star(g, Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.36, k ? 1 : 3, 3); }
  },
};
// ----- dusk: the light goes in and does not come out -----
const claw = (g, x, y, h, lean, s) => { for (let q = 0; q <= h; q++) { const f = q / h, w = Math.max(0.5, h * 0.13 * (1 - f)), cx = x + lean * h * f * f; for (let e = -w - 1; e <= w + 1; e++) g.set(cx + e, y - q, Math.abs(e) > w ? 3 : e < 0 ? 2 : 0); } g.set(x + lean * h, y - h - 1, 5); void s; };
const DUSK = {
  burst(g, t, R, s) {
    const open = t < 0.55 ? out(t / 0.4) : 1 - ((t - 0.55) / 0.45) ** 2, r = R * 1.02 * open, flat = 0.62;
    g.each((x, y) => { const d = Math.hypot(x, y / flat), a = Math.atan2(y / flat, x), w = r * (0.9 + 0.13 * Math.sin(a * 5 + t * 11 + s) + 0.06 * Math.sin(a * 11 - t * 8)); if (d > w || w < 1.5) return -1; if (d > w - 1.6) return 5; if (d > w - 3.2) return 3; const arm = Math.sin(a * 2 + d * 0.24 + t * 13 + s); return d > r * 0.35 && arm > 0.72 ? 2 : d > r * 0.3 && arm > 0.4 ? 1 : 0; });
    for (let i = 0; i < R * 0.7; i++) { const k = (t * 1.5 + rnd(i, s, 1)) % 1; if (t > 0.72) break; const a = rnd(i, s, 2) * 6.28 + k * 2.2, d = R * 1.5 * (1 - k); g.set(Math.cos(a) * d, Math.sin(a) * d * flat - (1 - k) * 3, k > 0.6 ? 3 : 5); if (i % 3 === 0) g.set(Math.cos(a - 0.1) * d * 1.06, Math.sin(a - 0.1) * d * 1.06 * flat - (1 - k) * 3, 4); }
    if (t > 0.1 && t < 0.75) { const k = Math.sin(((t - 0.1) / 0.65) * Math.PI); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 + s, x = Math.cos(a) * r * 0.62, y = Math.sin(a) * r * 0.62 * flat; claw(g, x, y, R * (0.8 + 0.35 * rnd(i, s, 5)) * k, -Math.cos(a) * 0.55, s + i); } }
    if (t > 0.76) { const k = (t - 0.76) / 0.24, l = R * 0.8 * (1 - k); g.line(-l, 0, l, 0, 5, k < 0.5 ? 2 : 1); g.set(0, -R * 0.4 * k, 7); }
  },
  sprout(g, t, R, s) { const up = t < 0.3 ? out(t / 0.3) : 1 - clamp((t - 0.6) / 0.4, 0, 1) ** 1.3, h = R * 0.95 * up, w = R * 0.3; // a shape that rises, looks, and sinks
    g.each((x, y) => { const f = (3 - y) / Math.max(1, h); if (f < 0 || f > 1) return -1; const cx = Math.sin(f * 4 + t * 8 + s) * R * 0.12 * f, ww = w * (1.05 - f * f * 0.8) + (noise(x * 0.3, y * 0.2 + t * 6, s) - 0.5) * 3, d = Math.abs(x - cx); return d > ww ? -1 : d > ww - 1.3 ? 4 : d > ww - 2.8 ? 2 : f > 0.5 ? 1 : 0; });
    if (h > R * 0.5) { const cx = Math.round(Math.sin(2.9 + t * 8 + s) * R * 0.08), y = Math.round(3 - h * 0.66); g.set(cx - 2, y, 7); g.set(cx + 2, y, 7); g.set(cx - 2, y + 1, 5); g.set(cx + 2, y + 1, 5); }
    g.each((x, y) => (Math.hypot(x, (y - 3) / 0.4) < w * 1.35 * up && g.get(x, y) < 0 ? 1 : -1), -w * 2, 0, w * 2, 6); },
  fall(g, t, R, s) { g.each((x, y) => { const f = -y / (R * 2.4), top = f > 0; const w = top ? R * 0.68 * (1 - f) + Math.sin(y * 0.4 + t * 9 + s) * 2 : Math.sqrt(Math.max(0, (R * 0.7) ** 2 - y * y)); if (f > 1 || w < 0.5 || Math.abs(x) > w) return -1; return Math.abs(x) > w - 1.4 ? 4 : top && f > 0.3 ? 2 : 0; }); g.set(-R * 0.22, -1, 7); g.set(R * 0.22, -1, 7); g.set(-R * 0.22, 0, 5); g.set(R * 0.22, 0, 5); },
  hint(g, t, R, s) { const k = 0.5 + 0.5 * Math.sin(t * Math.PI * 2); g.disc(0, 0, R * (0.62 + 0.2 * k), 0, 0.5); g.hoop(0, 0, R * (0.68 + 0.2 * k), 1, 3, 0.5); if ((t * 6 + s) % 6 > 1.2) { g.set(-2, -1, 7); g.set(2, -1, 7); } },
  scar(g, t, R, s) { const r = R * (1 - t); g.each((x, y) => { const d = Math.hypot(x, y / 0.6) / Math.max(1, r) + (noise(x * 0.2, y * 0.3 + t * 2, s) - 0.5) * 0.6; return d > 0.9 ? -1 : d > 0.76 ? 3 : (x + y) % 2 && d > 0.5 ? -1 : 0; }); for (let i = 0; i < 5; i++) { const k = (t * 1.5 + i / 5) % 1; g.set((rnd(i, s) - 0.5) * r * 1.4, -k * 12, k < 0.5 ? 4 : 2); } },
};
export const ELEMENTS = { ember: EMBER, tide: TIDE, stone: STONE, grove: GROVE, spark: SPARK, dusk: DUSK };

/** The room a piece needs round its point: [left, up, right, down] px. */
const ROOM = { burst: (R) => [R * 1.6, R * 3, R * 1.6, R * 1.05], sprout: (R) => [R * 0.9, R * 1.4, R * 0.9, R * 0.35 + 3], fall: (R) => [R * 1.15, R * 2.6, R * 1.15, R * 1.15], hint: (R) => [R * 1.2, R * 1.6, R * 1.2, R * 0.9], scar: (R) => [R * 1.15, R * 0.8 + 6, R * 1.15, R * 0.8] };
/** One frame of a piece: {w, h, ax, ay (its point), px: palette places, -1 for nothing}. */
export function paint(element, piece, R, variant, i) {
  const g = new Sheet(...ROOM[piece](R)), n = PIECES[piece].frames, el = ELEMENTS[element] || DUSK;
  el[piece](g, PIECES[piece].loop ? i / n : (i + 0.35) / n, R, variant + 1);
  return { w: g.w, h: g.h, ax: g.l, ay: g.u, px: g.px };
}
/** A frame's pixels as RGBA in these colours. */
export function colour(frame, ramp) {
  const data = new Uint8ClampedArray(frame.w * frame.h * 4), rgb = ramp.map((c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
  for (let i = 0; i < frame.px.length; i++) { const c = frame.px[i]; if (c >= 0) { data[i * 4] = rgb[c][0]; data[i * 4 + 1] = rgb[c][1]; data[i * 4 + 2] = rgb[c][2]; data[i * 4 + 3] = 255; } }
  return data;
}
