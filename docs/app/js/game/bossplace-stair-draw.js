// A staircase out of a boss's place, drawn (prototypes ice_stairs, lava_stairs; the rules: bossplace-stair.js; which pictures and
// colours: bossplace-exits.js, `look`). Its pictures, web/game-art/adventure/things/<name>.png, here by the ice's names:
// (all 112 wide with one left edge, the walked middle at x 24 .. 87)
//   ice_hole 112 x 72          the opening in the wall, 64 x 64 clear, its lower edge on the top step's back edge
//   ice_step_a, _b, _c 112 x 24  the steps, one every 16 px, the lowest 8 rows hidden by the next one in front; their
//                              shards grow from a to c, so they lie a.., b.., c.. downwards
//   ice_foot 112 x 24          the heap of snow and broken floor before the lowest step
//   ice_chunk_1 .. _4 16 x 16  the pieces of the roof that fall
// What drifts, the spray, the shaft of light and the glint are code. Everything here is ground: whoever stands or climbs is in front.
import { hallFiles } from "./bossplace-hall-draw.js";
import { calm as still } from "./daylight-ui.js";
import { coneOpen, drawCone } from "./bossplace-cone.js";
import { beginsAt, outOf, stageAt, stepAt, tall, timesOf } from "./bossplace-stair.js";
import { EXITS } from "./bossplace-exits.js";

const fileOf = (n) => `adventure/things/${n}.png`;
export const stairFiles = (look) => { const A = EXITS[look].art, chunks = [1, 2, 3, 4].map((k) => A.chunk + k); if (A.hall) return [...hallFiles(A.hall), ...chunks.map(fileOf)]; return [A.hole, A.foot, ...(A.steps || ["a", "b", "c"].map((k) => A.step + k)), ...[1, 2, 3, 4].map((k) => A.chunk + k)].map(fileOf); };
const W = 112;
const WHITE = "#ffffff";
const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v));
const roll = (a, b) => { let h = Math.imul(a * 374761393 + b * 668265263 + 7, 1274126177); h ^= h >>> 13; return (Math.imul(h, 1103515245) >>> 8) & 1023; };

/** The steps' pictures, from the top one down, for a stair with `m` of them. */
function names(m) {
  const a = Math.ceil(m / 3), b = Math.ceil((m - a) / 2);
  return Array.from({ length: m }, (_, i) => (i < a ? "a" : i < a + b ? "b" : "c"));
}
/** Which picture (a, b, c) step `k` (0 the lowest) of `n` is. */
export const stepName = (k, n) => names(n)[n - 1 - k];
/** The y of step `k`'s picture. */
export const stepTop = (s, k) => { const q = stepAt(s, k); return s.y - q.low - q.deep; };

/** `s`: view().adv.place.stair, `look` its row of EXITS. */
export function drawStairs(g, s, now, want, adv = null) {
  const { art: A, look: L } = EXITS[s.look || "ice"], pic = (n) => want(fileOf(n));
  const RISES = timesOf(s.look), calm = still(), t = s.st === "up" ? RISES.ends : s.t, x = R(s.x), fade = calm && s.st === "up" ? clamp((s.now - s.at) / RISES.fade) : 1;
  g.save(); g.globalAlpha *= fade;
  const open = clamp((t - RISES.roof) / 0.3), day = clamp((t - RISES.roof) / 0.4), cracks = clamp((t - RISES.cracks) / (RISES.roof - RISES.cracks));
  // cracks run over the wall before it breaks
  if (open < 1 && cracks > 0 && !A.hall) for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, len = 34 * cracks; let px = x, py = s.top - 28; for (let d = 0; d < len; d += 3) { px += Math.cos(a + Math.sin(d * 0.5 + i) * 0.7) * 3; py += Math.sin(a + Math.sin(d * 0.5 + i) * 0.7) * 2.4; g.fillStyle = L.crack[d % 2 ? 0 : 1]; g.fillRect(R(px), R(py), 2, 1); } }
  const hole = open > 0 && !A.hall && pic(A.hole);
  if (hole) { // it breaks from the middle outwards
    const full = hole.width, w = R(full * open), H = A.steps ? A.at[1] - R(tall(s)) : hole.height, h = R(H * (0.4 + 0.6 * open)), sx = R((full - w) / 2), sy = H - h, hy = A.steps ? R(s.y) - A.at[1] : R(s.top) - H, hx = A.steps ? x - A.at[0] : x - full / 2;
    g.drawImage(hole, sx, sy, w, h, hx + sx, hy + sy, w, h);
  }
  if (day > 0 && !L.sky && !A.hall) shaft(g, s, x, day, L);
  if (A.steps) whole(g, s, x, t, pic, A);
  // the steps, from the back of the picture to its front: each comes up from under its own lower edge
  for (let k = A.steps || A.hall ? -1 : s.n - 1; k >= 0; k--) {
    const u = outOf(k, s.n, t);
    if (u <= 0) continue;
    const im = pic(A.step + stepName(k, s.n));
    if (!im) continue;
    const off = R(im.height * (1 - u)), h = im.height - Math.max(0, off);
    if (h > 0) g.drawImage(im, 0, 0, W, h, x - W / 2, stepTop(s, k) + off, W, h);
  }
  const heap = !A.steps && !A.hall && pic(A.foot), hu = clamp((t - RISES.first) / 0.25);
  if (heap && hu > 0) { const h = Math.max(1, R(24 * hu)); g.drawImage(heap, 0, 0, W, h, x - W / 2, s.y, W, h); }
  if (L.cone) { const n = A.hall.stages.length - 1; drawCone(g, L, x, s.y, coneOpen(t, stageAt(1, n, RISES), stageAt(n, n, RISES)), calm ? null : now); if (adv && day > 0) adv.glows = [-60, -20, 20, 60].map((dy, i) => ({ x, y: s.y + dy, r: 84, k: (1.4 - i * 0.25) * day * fade, rgb: L.glow })); }
  else if (day > 0) {
    g.save(); if (L.sky) { const x0 = x - A.at[0], y0 = R(s.y) - A.at[1]; g.beginPath(); g.rect(x - 400, s.top - 400, 800, 1200); for (const [y, a, b, h] of L.sky) g.rect(x0 + a, y0 + y, b - a, h); g.clip("evenodd"); } // (the evening keeps its own colours: the glow lies all round the opening, never in it; `sky`: its rows on the picture, [y, from, to, how many])
    g.globalAlpha = fade * 0.4; shaft(g, s, x, day, L); g.globalAlpha = fade; // (and a little of it over the steps)
    warm(g, s, x, day, now, calm, L); g.restore();
    if (adv) { adv.glows = [{ x, y: s.top - 16, r: 120, k: 1.5 * day * fade, rgb: L.glow }]; for (let y = s.top + 40; y <= s.y + 8; y += 40) adv.glows.push({ x, y, r: 92, k: 1.1 * day * fade, rgb: L.glow }); } // (its own light in the dark cave)
  }
  if (!calm) {
    if (s.st === "rises") falls(g, s, t, x, pic, A, L);
    const n = day > 0 ? (L.rises ? 9 : 26) : 0; // snow drifting down in the light, or the last sparks going up in it, for good
    for (let i = 0; i < n; i++) { const u = (now / (3600 + (i % 5) * 500) + i * 0.137) % 1, y = L.rises ? s.y + 6 - u * (s.y - s.top + 50) : s.top - 30 + u * (s.y - s.top + 40 + (L.cone ? L.cone.down * 0.7 : 0)), wide = 22 + 30 * u; g.fillStyle = L.drift[i % 3 ? 1 : 0]; g.globalAlpha = fade * day * Math.min(1, u * 8, (1 - u) * 8); g.fillRect(R(x - wide + ((roll(i, 2) / 1023) * 2 * wide) + Math.sin(now / 700 + i) * 4), R(y), 1 + (i % 4 === 0 ? 1 : 0), 1); }
  }
  g.restore();
}
/** A stair that is one drawing: each step, with what stands beside it, comes up behind its own lower edge, the ones in front over it. */
function whole(g, s, x, t, pic, A) {
  const RISES = timesOf(s.look), x0 = x - A.at[0], y0 = R(s.y) - A.at[1], heap = pic(A.foot);
  for (let k = s.n - 1; k >= 0; k--) {
    const v = clamp((t - beginsAt(k, s.n)) / RISES.each), im = v > 0 && pic(A.steps[k]); if (!im) continue;
    const [a, z] = A.rows[k], off = R((z - a) * (1 - v) * (1 - v)), h = z - a - off; // (all of its own height, and never past its place: no gap under it)
    if (h > 0) g.drawImage(im, 0, a, im.width, h, x0, y0 + a + off, im.width, h);
  }
  const up = clamp((t - RISES.first) / 0.25); if (!heap || !up) return;
  g.save(); g.globalAlpha *= up; g.drawImage(heap, x0, y0); g.restore();
}
/** The warmth of the daylight (its colour is laid over the pictures, never in them): strongest in the opening, where it
 * flickers with the falling snow, over the upper steps, and the farther down the higher one stands. */
function warm(g, s, x, day, now, calm, L) {
  const up = s.high || 0, r = 88 + 120 * up, y = s.top - 14, b = calm ? 1 : 0.94 + 0.04 * Math.sin(now / 310) + 0.03 * Math.sin(now / 127 + 1), lg = g.createRadialGradient(x, y, 0, x, y, r);
  lg.addColorStop(0, `rgba(${L.beam}, ${L.bright * (0.6 + 0.3 * up) * day * b})`); lg.addColorStop(0.35, `rgba(${L.warm}, ${L.bright * (0.4 + 0.25 * up) * day * b})`); lg.addColorStop(1, `rgba(${L.warm}, 0)`);
  g.fillStyle = lg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  if (calm || !L.blows) return;
  for (let i = 0; i < 16; i++) { // snow blowing past the opening, darker than the light behind it
    const u = (now / (1500 + (i % 4) * 260) + i * 0.173) % 1, sx = x - 22 + (roll(i, 31) % 44) + Math.sin(now / 420 + i) * 5, sy = s.top - 46 + u * 50;
    g.fillStyle = L.blows[i % 3 ? 1 : 0]; g.fillRect(R(sx), R(sy), i % 4 ? 1 : 2, i % 4 ? 1 : 2);
  }
}
/** The daylight falling from the hole, as wide as the upper steps. */
function shaft(g, s, x, day, L) {
  const sh = g.createLinearGradient(0, s.top - 30, 0, s.y + 26);
  sh.addColorStop(0, `rgba(${L.beam}, ${L.bright * 0.55 * day})`); sh.addColorStop(0.4, `rgba(${L.warm}, ${L.bright * 0.3 * day})`); sh.addColorStop(1, `rgba(${L.warm}, 0)`);
  g.fillStyle = sh; for (const [a, b] of [[32, 50], [24, 40]]) { g.beginPath(); g.moveTo(x - a, s.top - 30); g.lineTo(x + a, s.top - 30); g.lineTo(x + b, s.y + 26); g.lineTo(x - b, s.y + 26); g.closePath(); g.fill(); }
}
/** What flies about while they rise: pieces of roof, spray and snow at every step, the glint on the last. */
function falls(g, s, t, x, pic, A, L) {
  const RISES = timesOf(s.look), bits = [1, 2, 3, 4].map((k) => pic(A.chunk + k));
  for (let i = 0; i < (L.clean ? 0 : 9); i++) { // the roof comes down
    const at = RISES.roof + (roll(i, 5) % 100) / 400, u = t - at;
    if (u < 0) continue;
    const from = s.top - 30, to = s.top + 40 + (roll(i, 6) % 90), y = from + 210 * u * u, px = R(x - 40 + (roll(i, 7) % 80) + (i % 2 ? 1 : -1) * u * 16), im = bits[i % 4];
    if (y < to) { if (im) g.drawImage(im, px - 8, R(y) - 8); }
    else { const q = u - Math.sqrt((to - from) / 210); if (q < 0.35) for (let k = 0; k < 6; k++) { g.fillStyle = L.spray[k % 2]; g.fillRect(R(px + (k - 2.5) * 26 * q), R(to - 50 * q + 170 * q * q - (k % 3) * 2), 2, 2); } }
  }
  if (!A.hall || !A.hall.stages) for (let k = 0; k < s.n; k++) { // every step throws up snow and water
    const u = t - beginsAt(k, s.n) - 0.05;
    if (u < 0 || u > 0.5) continue;
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1, v = 34 + (roll(k, i) % 46), px = x + side * (stepAt(s, k).wide / 2 - 8 + (roll(k, i + 20) % 10) + u * (16 + (roll(k, i + 50) % 34))), py = s.y - stepAt(s, k).low - 2 - v * 1.7 * u + 220 * u * u;
      g.fillStyle = L.spray[i % 3]; const b = u < 0.25 && i % 4 === 0 ? 3 : 2; g.fillRect(R(px), R(py), b, b);
    }
  }
  if (A.steps && s.st === "rises") for (let k = 0; k < s.n; k++) { // dust and steam where its columns come out of the ground
    const u = (t - beginsAt(k, s.n)) / 0.75; if (u <= 0 || u >= 1) continue;
    const z = R(s.y) - A.at[1] + A.rows[k][1], mid = s.y - stepAt(s, k).low;
    for (let i = 0; i < 34; i++) { const low = i % 3 === 0, px = x - 58 + (roll(k, i + 90) % 116), py = (low ? z : mid) - 2 - u * (8 + (roll(i, k + 9) % 20)) + (roll(k + 3, i) % 12); g.globalAlpha = 0.85 * (1 - u); g.fillStyle = L.dust[i % 3]; const b = i % 4 ? 2 : 4; g.fillRect(R(px + Math.sin(u * 4 + i) * 3), R(py), b, 2); }
    g.globalAlpha = 1;
  }
  const q = (t - RISES.glint) / 0.4; // the glint: a slow star, once
  if (L.glint && q > 0 && q < 1) { const r = R(11 * Math.sin(q * Math.PI)), gx = x + 14, gy = s.top + 4; g.fillStyle = WHITE; g.fillRect(gx - r, gy, 2 * r + 1, 1); g.fillRect(gx, gy - r, 1, 2 * r + 1); g.fillRect(gx - 1, gy - 1, 3, 3); }
}
