// The great ways in, drawn (bossplace-grand.js has their rules and measures; PixelLab, 2026-12-30, approved by Chris the same day).
// Behind the picture lies what moves: the green light deep in the willow, the pale fog behind the arch (Chris: "you can have the one
// with the light and the willow one be like animated, and the one with the fog, you can also make the fog animated").
import { drawLayers } from "./wall-layers.js";
import { sizeAt } from "./way-depth.js";
import { laneOf } from "./bossplace-grand.js";
const F = (n) => `adventure/things/${n}.png`, R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v));
/** foot: the picture's own middle and lowest row; hole: the dark behind its opening; light: the moving strip; glow: a soft light round
 * the opening, weaker than any creature. */
export const PICS = {
  big_willow: { shut: F("willow_way_shut"), open: F("willow_way_open"), w: 224, h: 192, foot: [111, 188], hole: [88, 35, 46, 127], light: { file: F("willow_way_light"), at: [79, 66], w: 64, h: 96, n: 8 }, dim: 0.85, glow: [111, 118, 78, "145, 219, 105"] },
  big_arch: { shut: F("arch_way_shut"), open: F("arch_way_open"), w: 192, h: 144, foot: [95, 136], hole: null, light: { file: F("arch_way_light"), at: [0, -26], w: 192, h: 144, n: 8 }, dim: 0.75, glow: [95, 52, 104, "199, 220, 208"] },
  big_keep: { shut: F("keep_way_shut"), open: F("keep_way_open"), w: 144, h: 144, foot: [70, 139], hole: null, light: null, torches: { file: F("keep_torch"), w: 32, h: 48, n: 4, at: [[4, 74], [106, 74, true]] }, dim: 1, glow: [70, 104, 70, "251, 185, 84"] },
  big_gate: { shut: F("sunken_way"), open: F("sunken_way"), w: 171, h: 209, foot: [85, 207], hole: null, light: null, water: { file: F("sunken_way_water"), at: [0, 0], w: 171, h: 209, n: 8 }, bars: { file: F("sunken_way_bars"), w: 32, h: 72, at: [68, 17] }, dim: 1, glow: [84, 70, 84, "143, 211, 255"] },
};
export const HILL = { file: F("volcano"), fire: F("volcano_lava"), smoke: F("volcano_smoke") };
export const STONES = [{ file: F("fog_stone_1"), w: 38, h: 92 }, { file: F("fog_stone_2"), w: 48, h: 89 }, { file: F("fog_stone_3"), w: 41, h: 83 }];
/** `p`: the view's place. Shut it stands with a faint light about it, a little stronger with every card; then it opens. */
export function drawGrand(g, look, t, now, want, p, still) {
  const a = PICS[look], x = R(t.x) - a.foot[0], y = R(t.y) - a.foot[1], shut = want(a.shut), open = want(a.open); if (a.light) want(a.light.file);
  const on = !!p && !p.crossed && (p.open || p.state === "enter"), o = !on ? 0 : p.state === "enter" || still ? 1 : clamp((p.o - 0.15) / 0.6), k = clamp(t.got / Math.max(1, t.need));
  const [gx, gy, r, rgb] = a.glow, b = (still ? 0.9 : 0.85 + 0.15 * Math.sin(now / 900)) * (0.2 + 0.08 * k + 0.1 * o), lg = g.createRadialGradient(x + gx, y + gy, 4, x + gx, y + gy, r);
  lg.addColorStop(0, `rgba(${rgb}, ${b})`); lg.addColorStop(1, `rgba(${rgb}, 0)`); g.fillStyle = lg; g.fillRect(x + gx - r, y + gy - r, 2 * r, 2 * r);
  for (const s of t.stones || []) { const q = STONES[s.n], img = want(q.file); if (img) g.drawImage(img, R(s.x - q.w / 2), R(s.y) - q.h + 5); }
  if (o > 0 && open) {
    if (a.hole) { g.fillStyle = "#2e222f"; g.fillRect(x + a.hole[0], y + a.hole[1], a.hole[2], a.hole[3]); }
    if (a.light) { g.save(); g.globalAlpha *= a.dim * o; drawLayers(g, [a.light], x, y, now, want, { still }); g.restore(); }
    g.drawImage(open, x, y);
  }
  if (o < 1 && shut) { g.save(); g.globalAlpha *= 1 - o; g.drawImage(shut, x, y); g.restore(); }
  if (a.water) drawLayers(g, [a.water], x, y, now, want, { still });
  const bars = a.bars && want(a.bars.file), up = a.bars ? R(o * a.bars.h) : 0; if (bars && up < a.bars.h) g.drawImage(bars, 0, up, a.bars.w, a.bars.h - up, x + a.bars.at[0], y + a.bars.at[1], a.bars.w, a.bars.h - up); // (drawn up into the wall)
  const tf = a.torches && want(a.torches.file); if (tf) for (const [i, [dx, dy, turned]] of a.torches.at.entries()) { const q = a.torches; g.save(); g.translate(x + dx + (turned ? q.w : 0), y + dy); if (turned) g.scale(-1, 1); g.drawImage(tf, (still ? 0 : (Math.floor(now / 130) + i * 2) % q.n) * q.w, 0, q.w, q.h, 0, 0, q.w, q.h); g.restore(); }
}
/** The volcano on the ground, its foot at (l.x, l.foot): red light over it that reaches out of the picture's edge, the mountain, its fire
 * (4 pictures), smoke that rises and drifts far up, embers. With less movement all of it holds still. */
export function drawVolcano(g, l, now, want, still, into = 0) {
  const x = R(l.x) - 114, y = R(l.foot) - 188, hill = want(HILL.file), fire = want(HILL.fire), puff = want(HILL.smoke), mx = R(l.x) - 4, my = y + 34, b = still ? 0.85 : 0.8 + 0.2 * Math.sin(now / 1100);
  const lg = g.createRadialGradient(mx, my, 20, mx, my, 330); lg.addColorStop(0, `rgba(251, 107, 29, ${0.36 * b})`); lg.addColorStop(0.45, `rgba(234, 79, 54, ${0.16 * b})`); lg.addColorStop(1, "rgba(234, 79, 54, 0)"); g.fillStyle = lg; g.fillRect(mx - 330, my - 330, 660, 660);
  if (hill) g.drawImage(hill, x, y);
  if (fire) g.drawImage(fire, (still ? 0 : Math.floor(now / 250) % 4) * 256, 0, 256, 192, x, y, 256, 192);
  if (puff) for (let i = 0; i < 9; i++) { const q = still ? (i + 0.5) / 9 : (now / 7600 + i / 9) % 1, f = Math.min(5, Math.floor(q * 6)); g.save(); g.globalAlpha *= 0.85 * Math.min(1, q * 8) * (1 - q * 0.6); g.drawImage(puff, f * 32, 0, 32, 32, R(mx - 16 + ((i * 37) % 61) - 30 + q * 46), R(my - 26 - q * 150), 32, 32); g.restore(); }
  if (!still) for (let i = 0; i < 16; i++) { const q = (now / 5200 + i * 0.0625) % 1, a = i * 2.399; g.fillStyle = i % 3 ? "#fb6b1d" : "#f9c22b"; const n = i % 4 ? 1 : 2; if (q < 0.9 || i % 2) g.fillRect(R(mx + Math.cos(a) * (20 + 170 * q)), R(my - 10 - 90 * q + 150 * q * q + Math.sin(a) * 30), n, n); }
}
/** Whoever walks in: up the steps, smaller with each, and into the light at the top. Null: not (any more) on them. */
export function upInto(p, me) {
  if (p.enter === "volcano" && p.state === "enter" && !p.down) return { x: me.x, y: me.y, shrink: { k: (me.shrink && me.shrink.k) || 0.78, a: 1 - clamp((p.t - 0.7) / 0.6) } };
  const lane = p.state === "enter" && !p.down ? laneOf(p.enter, p.way) : null; if (!lane) return null;
  const far = clamp((lane.foot - me.y) / (lane.foot - lane.top));
  return { x: me.x, y: me.y, sortY: p.way.y + 1, shrink: { k: sizeAt(lane, me.y), a: 1 - clamp((far - 0.8) / 0.2) } };
}
