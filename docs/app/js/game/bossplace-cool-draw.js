// The lava going hard, drawn (prototype lava_stairs; bossplace-cool.js has its rules): the picture of the ground to come
// (battle/surface/cooled_crust.png, laid as the ground lays it) spreads over the lava a few pixels at a time, a red edge before it.
// Painted once into a canvas of its own and only added to: a frame costs what has cooled since the last one.
import { calm as still } from "./daylight-ui.js";
import { COOL, coolsAt } from "./bossplace-cool.js";

const T = 16, B = 2, EDGE = 8,  FILE = "battle/surface/cooled_crust.png", R = Math.round; // (`EDGE`: the lava's glowing shore lies up to so many px beyond its tiles)
export const coolFiles = () => [FILE];
const roll = (x, y) => { let h = Math.imul(x * 374761393 + y * 668265263 + 11, 1274126177); h ^= h >>> 13; return ((Math.imul(h, 1103515245) >>> 8) & 1023) / 1023; };
/** Soft hills of chance, 12 px wide, so that the edge runs in tongues and not in dust. */
function hills(x, y) {
  const u = x / 12, v = y / 12, i = Math.floor(u), j = Math.floor(v), s = (k) => k * k * (3 - 2 * k), a = s(u - i), b = s(v - j);
  return (roll(i, j) * (1 - a) + roll(i + 1, j) * a) * (1 - b) + (roll(i, j + 1) * (1 - a) + roll(i + 1, j + 1) * a) * b;
}
let kept = null; // {key, c, d, x0, y0, bits, dark, hard}
function cover(hot, from) {
  const key = `${hot.length}|${hot[0]}|${R(from.x)}|${R(from.y)}`; if (kept && kept.key === key) return kept;
  const xs = hot.map((q) => q[0]), ys = hot.map((q) => q[1]), x0 = Math.min(...xs) * T - EDGE, y0 = Math.min(...ys) * T - EDGE, c = document.createElement("canvas");
  c.width = (Math.max(...xs) + 1) * T + EDGE - x0; c.height = (Math.max(...ys) + 1) * T + EDGE - y0;
  const far = (x, y) => Math.hypot(x - from.x, y - from.y), ds = hot.map(([x, y]) => far(x * T + 8, y * T + 8)), lo = Math.min(...ds), hi = Math.max(...ds), wide = c.width / B, is = new Uint8Array(wide * (c.height / B));
  for (const [tx, ty] of hot) for (let y = ty * T - EDGE; y < ty * T + T + EDGE; y += B) for (let x = tx * T - EDGE; x < tx * T + T + EDGE; x += B) if (Math.hypot(Math.max(tx * T - x - B, 0, x - tx * T - T), Math.max(ty * T - y - B, 0, y - ty * T - T)) < EDGE - 1) is[((y - y0) / B) * wide + (x - x0) / B] = 1;
  let n = 0; for (const q of is) n += q;
  const at = new Float32Array(n), px = new Uint16Array(n), py = new Uint16Array(n);
  let k = 0;
  for (let q = 0; q < is.length; q++) if (is[q]) { const x = x0 + (q % wide) * B, y = y0 + Math.floor(q / wide) * B; at[k] = coolsAt(far(x, y), lo, hi) + COOL.spread * (0.8 * hills(x, y) + 0.2 * roll(x, y)); px[k] = x - x0; py[k] = y - y0; k++; }
  const order = Uint32Array.from({ length: n }, (_, i) => i).sort((p, q) => at[p] - at[q]);
  return (kept = { key, c, d: c.getContext("2d"), x0, y0, at, px, py, order, n, dark: 0, hard: 0 });
}
/** `s`: {hot, from, t (seconds since he was beaten), left (0 .. 1: how much of the cover is still there)}. */
export function cooling(g, s, now, want) {
  const img = want(FILE); if (!img || !s.hot.length) return;
  const m = cover(s.hot, s.from), { d } = m;
  if (m.dark && m.at[m.order[m.dark - 1]] > s.t + 0.5) { d.clearRect(0, 0, m.c.width, m.c.height); m.dark = m.hard = 0; } // (another fight in the same place)
  for (; m.dark < m.n && m.at[m.order[m.dark]] <= s.t; m.dark++) { const i = m.order[m.dark]; const v = 0.7 * hills(m.px[i] * 2.4, m.py[i] * 2.4) + 0.3 * roll(m.px[i], m.py[i]); d.fillStyle = v < 0.42 ? "#45293f" : v < 0.66 ? "#6e2727" : "#9e4539"; d.fillRect(m.px[i], m.py[i], B, B); }
  for (; m.hard < m.dark && m.at[m.order[m.hard]] + COOL.ember <= s.t; m.hard++) { const i = m.order[m.hard], x = m.px[i], y = m.py[i]; d.drawImage(img, (x + m.x0) % img.width, (y + m.y0) % img.height, B, B, x, y, B, B); }
  g.save(); g.globalAlpha *= s.left; g.drawImage(m.c, m.x0, m.y0);
  if (!still() && s.left === 1) for (let i = 0; i < s.hot.length; i += 5) { // steam where it has just gone hard, and the last sparks
    const [tx, ty] = s.hot[i], q = (s.t - coolsAt(Math.hypot(tx * T + 8 - s.from.x, ty * T + 8 - s.from.y), 40, 330) - 0.3) / 1.1; if (q <= 0 || q >= 1) continue;
    for (let k = 0; k < 7; k++) { g.globalAlpha = 0.7 * (1 - q) * Math.min(1, q * 6); g.fillStyle = k % 3 ? "#9babb2" : "#c7dcd0"; const w = k % 2 ? 2 : 1; g.fillRect(R(tx * T + 8 + (roll(i, k) - 0.5) * (10 + 26 * q) + Math.sin(now / 300 + k) * 2), R(ty * T + 6 - q * (18 + 16 * roll(k, i))), w, w); }
    if (i % 10 === 0) { g.globalAlpha = 1 - q; g.fillStyle = "#f9c22b"; g.fillRect(R(tx * T + 8 + Math.sin(q * 7 + i) * 6), R(ty * T - q * 46), 1, 1); }
  }
  g.restore();
}
