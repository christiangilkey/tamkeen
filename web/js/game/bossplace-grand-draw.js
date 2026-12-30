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
};
export const STONES = [{ file: F("fog_stone_1"), w: 38, h: 92 }, { file: F("fog_stone_2"), w: 48, h: 89 }, { file: F("fog_stone_3"), w: 41, h: 83 }];
/** `p`: the view's place. Shut it stands with a faint light about it, a little stronger with every card; then it opens. */
export function drawGrand(g, look, t, now, want, p, still) {
  const a = PICS[look], x = R(t.x) - a.foot[0], y = R(t.y) - a.foot[1], shut = want(a.shut), open = want(a.open); want(a.light.file);
  const on = !!p && !p.crossed && (p.open || p.state === "enter"), o = !on ? 0 : p.state === "enter" || still ? 1 : clamp((p.o - 0.15) / 0.6), k = clamp(t.got / Math.max(1, t.need));
  const [gx, gy, r, rgb] = a.glow, b = (still ? 0.9 : 0.85 + 0.15 * Math.sin(now / 900)) * (0.2 + 0.08 * k + 0.1 * o), lg = g.createRadialGradient(x + gx, y + gy, 4, x + gx, y + gy, r);
  lg.addColorStop(0, `rgba(${rgb}, ${b})`); lg.addColorStop(1, `rgba(${rgb}, 0)`); g.fillStyle = lg; g.fillRect(x + gx - r, y + gy - r, 2 * r, 2 * r);
  for (const s of t.stones || []) { const q = STONES[s.n], img = want(q.file); if (img) g.drawImage(img, R(s.x - q.w / 2), R(s.y) - q.h + 5); }
  if (o > 0 && open) {
    if (a.hole) { g.fillStyle = "#2e222f"; g.fillRect(x + a.hole[0], y + a.hole[1], a.hole[2], a.hole[3]); }
    g.save(); g.globalAlpha *= a.dim * o; drawLayers(g, [a.light], x, y, now, want, { still }); g.restore();
    g.drawImage(open, x, y);
  }
  if (o < 1 && shut) { g.save(); g.globalAlpha *= 1 - o; g.drawImage(shut, x, y); g.restore(); }
}
/** Whoever walks in: up the steps, smaller with each, and into the light at the top. Null: not (any more) on them. */
export function upInto(p, me) {
  const lane = p.state === "enter" && !p.down ? laneOf(p.enter, p.way) : null; if (!lane) return null;
  const far = clamp((lane.foot - me.y) / (lane.foot - lane.top));
  return { x: me.x, y: me.y, sortY: p.way.y + 1, shrink: { k: sizeAt(lane, me.y), a: 1 - clamp((far - 0.8) / 0.2) } };
}
