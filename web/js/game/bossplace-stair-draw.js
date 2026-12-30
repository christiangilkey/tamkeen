// The staircase out of the lake under High pass, drawn (prototype ice_stairs; the rules: bossplace-stair.js). Its pictures,
// web/game-art/adventure/things/<name>.png:
// (cut from one whole stair by PixelLab, 2026-12-29; all 112 wide with one left edge, the walked middle at x 24 .. 87)
//   ice_hole 112 x 52          the broken roof, its lower edge on the top step
//   ice_step_up6 .. up1        the six narrowing steps from below to the top (16, 15, 14, 14, 13, 11 tall: UPPER)
//   ice_step_a, _b, _c 112 x 24  the straight ones, one every 16 px, the lowest 8 rows hidden by the next one in front; their
//                              shards grow from a to c, so they lie a.., b.., c.. downwards
//   ice_foot 112 x 24          the heap of snow and broken floor before the lowest step
//   ice_chunk_1 .. _4 16 x 16  the pieces of the roof that fall
// Snow, spray, the shaft of light and the glint are code. Everything here is ground: whoever stands or climbs is in front.
import { calm as still } from "./daylight-ui.js";
import { RISES, UPPER, beginsAt, outOf, stepAt, straight } from "./bossplace-stair.js";

export const iceFiles = () => ["ice_hole", "ice_foot", "ice_step_a", "ice_step_b", "ice_step_c", ...[1, 2, 3, 4, 5, 6].map((k) => `ice_step_up${k}`), ...[1, 2, 3, 4].map((k) => `ice_chunk_${k}`)].map((n) => `adventure/things/${n}.png`);
const W = 112;
const INK = "#2e222f", NIGHT = "#323353", DEEP = "#4d65b4", BLUE = "#4d9be6", SKY = "#8fd3ff", PALE = "#c7dcd0", WHITE = "#ffffff", GREY = "#9babb2";
const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v));
const roll = (a, b) => { let h = Math.imul(a * 374761393 + b * 668265263 + 7, 1274126177); h ^= h >>> 13; return (Math.imul(h, 1103515245) >>> 8) & 1023; };

/** The straight steps' pictures, from the top one down, for a stair with `m` of them. */
export function straightNames(m) {
  const a = Math.ceil(m / 3), b = Math.ceil((m - a) / 2);
  return Array.from({ length: m }, (_, i) => `ice_step_${i < a ? "a" : i < a + b ? "b" : "c"}`);
}
/** Which picture step `k` (0 the lowest) of `n` is. */
export function stepName(k, n) {
  const m = n - UPPER.deep.length;
  return k >= m ? `ice_step_up${n - k}` : straightNames(m)[m - 1 - k];
}
/** The y of step `k`'s picture. */
export const stepTop = (s, k) => { const q = stepAt(s, k); return s.y - q.low - q.deep; };

export function iceStairs(g, s, now, want, adv = null) {
  const pic = (n) => want(`adventure/things/${n}.png`);
  const calm = still(), t = s.st === "up" ? RISES.ends : s.t, x = R(s.x), fade = calm && s.st === "up" ? clamp((s.now - s.at) / RISES.fade) : 1;
  g.save(); g.globalAlpha *= fade;
  const open = clamp((t - RISES.roof) / 0.3), day = clamp((t - RISES.roof) / 0.4), hy = s.top - 52;
  // cracks run over the roof first
  if (open < 1 && t > 0) for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, len = 34 * clamp(t / RISES.roof); let px = x, py = s.top - 28; for (let d = 0; d < len; d += 3) { px += Math.cos(a + Math.sin(d * 0.5 + i) * 0.7) * 3; py += Math.sin(a + Math.sin(d * 0.5 + i) * 0.7) * 2.4; g.fillStyle = d % 2 ? WHITE : SKY; g.fillRect(R(px), R(py), 2, 1); } }
  const hole = open > 0 && pic("ice_hole");
  if (hole) { // it breaks from the middle outwards
    const w = R(W * open), h = R(52 * (0.4 + 0.6 * open)), sx = R((W - w) / 2), sy = 52 - h;
    g.drawImage(hole, sx, sy, w, h, x - W / 2 + sx, hy + sy, w, h);
  }
  if (day > 0) shaft(g, s, x, day); // (the light is there before the first step)
  // the steps, from the back of the picture to its front: each comes up from under its own lower edge
  for (let k = s.n - 1; k >= 0; k--) {
    const u = outOf(k, s.n, t);
    if (u <= 0) continue;
    const im = pic(stepName(k, s.n)), up = k >= straight(s) ? Math.min(1, u) : u; // (the upper ones have nothing under their lower edge to show, so they never push too far)
    if (!im) continue;
    const off = R(im.height * (1 - up)), h = im.height - Math.max(0, off);
    if (h > 0) g.drawImage(im, 0, 0, W, h, x - W / 2, stepTop(s, k) + off, W, h);
  }
  const heap = pic("ice_foot"), hu = clamp((t - RISES.first) / 0.25);
  if (heap && hu > 0) { const h = Math.max(1, R(24 * hu)); g.drawImage(heap, 0, 0, W, h, x - W / 2, s.y, W, h); }
  if (day > 0) {
    g.globalAlpha = fade * 0.4; shaft(g, s, x, day); g.globalAlpha = fade; // (and a little of it over the steps)
    warm(g, s, x, day, now, calm);
    if (adv) { adv.glows = [{ x, y: s.top - 16, r: 120, k: 1.5 * day * fade, rgb: [255, 240, 205] }]; for (let y = s.top + 40; y <= s.y + 8; y += 40) adv.glows.push({ x, y, r: 92, k: 1.1 * day * fade, rgb: [255, 240, 205] }); } // (its own light in the dark cave)
  }
  if (!calm) {
    if (s.st === "rises") falls(g, s, t, x, want);
    const n = day > 0 ? 26 : 0; // snow drifting down in the light, for good
    for (let i = 0; i < n; i++) { const u = (now / (3600 + (i % 5) * 500) + i * 0.137) % 1, y = s.top - 30 + u * (s.y - s.top + 40), wide = 22 + 30 * u; g.fillStyle = i % 3 ? WHITE : PALE; g.globalAlpha = fade * day * Math.min(1, u * 8, (1 - u) * 8); g.fillRect(R(x - wide + ((roll(i, 2) / 1023) * 2 * wide) + Math.sin(now / 700 + i) * 4), R(y), 1 + (i % 4 === 0 ? 1 : 0), 1); }
  }
  g.restore();
}
/** The warmth of the daylight (its colour is laid over the pictures, never in them): strongest in the opening, where it
 * flickers with the falling snow, over the upper steps, and the farther down the higher one stands. */
const WARM = "255, 232, 170";
function warm(g, s, x, day, now, calm) {
  const up = s.high || 0, r = 88 + 120 * up, y = s.top - 14, b = calm ? 1 : 0.94 + 0.04 * Math.sin(now / 310) + 0.03 * Math.sin(now / 127 + 1), lg = g.createRadialGradient(x, y, 0, x, y, r);
  lg.addColorStop(0, `rgba(255, 244, 210, ${(0.6 + 0.3 * up) * day * b})`); lg.addColorStop(0.35, `rgba(${WARM}, ${(0.4 + 0.25 * up) * day * b})`); lg.addColorStop(1, `rgba(${WARM}, 0)`);
  g.fillStyle = lg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  if (calm) return;
  for (let i = 0; i < 16; i++) { // snow blowing past the opening, darker than the light behind it
    const u = (now / (1500 + (i % 4) * 260) + i * 0.173) % 1, sx = x - 22 + (roll(i, 31) % 44) + Math.sin(now / 420 + i) * 5, sy = s.top - 46 + u * 50;
    g.fillStyle = i % 3 ? "#c7dcd0" : "#9babb2"; g.fillRect(R(sx), R(sy), i % 4 ? 1 : 2, i % 4 ? 1 : 2);
  }
}
/** The daylight falling from the hole, as wide as the upper steps. */
function shaft(g, s, x, day) {
  const sh = g.createLinearGradient(0, s.top - 30, 0, s.y + 26);
  sh.addColorStop(0, `rgba(255, 244, 210, ${0.55 * day})`); sh.addColorStop(0.4, `rgba(${WARM}, ${0.3 * day})`); sh.addColorStop(1, `rgba(${WARM}, 0)`);
  g.fillStyle = sh; for (const [a, b] of [[24, 58], [18, 46]]) { g.beginPath(); g.moveTo(x - a, s.top - 30); g.lineTo(x + a, s.top - 30); g.lineTo(x + b, s.y + 26); g.lineTo(x - b, s.y + 26); g.closePath(); g.fill(); }
}
/** What flies about while they rise: pieces of roof, spray and snow at every step, the glint on the last. */
function falls(g, s, t, x, want) {
  const bits = [1, 2, 3, 4].map((k) => want(`adventure/things/ice_chunk_${k}.png`));
  for (let i = 0; i < 9; i++) { // the roof comes down
    const at = RISES.roof + (roll(i, 5) % 100) / 400, u = t - at;
    if (u < 0) continue;
    const from = s.top - 30, to = s.top + 40 + (roll(i, 6) % 90), y = from + 210 * u * u, px = R(x - 40 + (roll(i, 7) % 80) + (i % 2 ? 1 : -1) * u * 16), im = bits[i % 4];
    if (y < to) { if (im) g.drawImage(im, px - 8, R(y) - 8); }
    else { const q = u - Math.sqrt((to - from) / 210); if (q < 0.35) for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? WHITE : SKY; g.fillRect(R(px + (k - 2.5) * 26 * q), R(to - 50 * q + 170 * q * q - (k % 3) * 2), 2, 2); } }
  }
  for (let k = 0; k < s.n; k++) { // every step throws up snow and water
    const u = t - beginsAt(k, s.n) - 0.05;
    if (u < 0 || u > 0.5) continue;
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1, v = 34 + (roll(k, i) % 46), px = x + side * (stepAt(s, k).wide / 2 - 8 + (roll(k, i + 20) % 10) + u * (16 + (roll(k, i + 50) % 34))), py = s.y - stepAt(s, k).low - 2 - v * 1.7 * u + 220 * u * u;
      g.fillStyle = i % 3 === 0 ? SKY : i % 3 === 1 ? WHITE : PALE; const b = u < 0.25 && i % 4 === 0 ? 3 : 2; g.fillRect(R(px), R(py), b, b);
    }
  }
  const q = (t - RISES.glint) / 0.4; // the glint: a slow star, once
  if (q > 0 && q < 1) { const r = R(11 * Math.sin(q * Math.PI)), gx = x + 14, gy = s.top + 4; g.fillStyle = WHITE; g.fillRect(gx - r, gy, 2 * r + 1, 1); g.fillRect(gx, gy - r, 1, 2 * r + 1); g.fillRect(gx - 1, gy - 1, 3, 3); }
}
