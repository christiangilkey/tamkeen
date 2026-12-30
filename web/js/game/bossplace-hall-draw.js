// A boss's room whose way out is part of its back wall for the whole fight, shut (prototype geode_hall; Chris, 2026-12-30: "the
// boss rooms have to match the quality of the exits"). The steps stand there from the start; when he falls the wall over them opens
// in stages, a thud to each (bossplaces.js), and one walks up and out. Drawing only; the row is bossplace-exits.js `art.hall`, the
// room's place for it `hall` in bossplaces.js ROOMS: {x, y}, where the middle of the steps' foot lies on the ground.
//
//   hall: { w, h, at: [x, y], stages, apron, layers }   all pictures but the apron on one canvas of w x h; `at`: the spot on it that
//           lies on the foot of the steps; `stages`: shut, one or more on the way, open; `apron`: {name, at} the ground before it,
//           on the same canvas; `joins`: [{name, at}], uprights that stand over the seams between a wall's pieces; `layers`: what moves over it or behind it (wall-layers.js), once it is open;
//           one with `always` from the start
//   ground: { at: [x, y], pieces, open, layers }   the whole fighting ground as one large picture that carries the wall's stones and
//           light on (Chris, 2026-12-30: the exit "has nothing to do with the boss room at all"), in one or more pieces: [{name,
//           at, w, h}]. `at`: its upper left corner, counted from the foot of the steps. `open`: names in the same order for the
//           light once the way is open, faded in with the wall's last stage. `layers`: what moves on it (wall-layers.js), from the
//           start; one with `gone` fades away as the wall opens (water that drains). It lies under the wall and everybody
//           over: true   it lies over the wall's foot, not under it (its far rim closes before the wall)
//           light: [[names], [names] ..]   the ground's light drawn in steps, before `open`: then nothing is blended
//   back: { ink, box: [x, y, w, h] }   plain dark behind the whole room, counted from the foot of the steps: its pictures fade into it
//   veils: [{ file, at, w, h, side, px, from, for }]   fog before the shut wall: it breathes a little, then draws off to its `side`
//           (-1 left, 1 right) by `px`, from second `from` on, and thins to nothing
//   stones: [{ name, w, h, from: [x, y], to: [x, y], at }]   loose stones on the wall's canvas: at second `at` one comes up dripping
//           out of the water at `from` and settles at `to` (its middle, its foot); the wall's next picture has it in its place
//   ripple: { file, w, h, n }   the ring on the water where one comes up
//   planks: { name, at, w, h, from, for }   a causeway that comes up out of the water, the near end first
//   fade: true   the wall's last stage fades in too, over the one before (its sides change their light)
import { RISES, stageAt, timesOf } from "./bossplace-stair.js";
import { drawLayers, inView } from "./wall-layers.js";
import { cutOut, rimShade } from "./bossplace-rim.js";

const fileOf = (n) => `adventure/things/${n}.png`;
const groundFiles = (G) => (G ? [...G.pieces.map((q) => q.name), ...(G.light || []).flat(), ...(G.open || [])].map(fileOf).concat((G.layers || []).map((l) => l.file)) : []);
export const hallFiles = (H) => [...new Set([...H.stages.map(fileOf), ...(H.apron ? [fileOf(H.apron.name)] : []), ...[...(H.joins || []), ...(H.stones || []), ...(H.planks ? [H.planks] : [])].map((j) => fileOf(j.name)), ...[...(H.layers || []), ...(H.veils || []), ...(H.ripple ? [H.ripple] : [])].map((l) => l.file), ...groundFiles(H.ground)])];
/** How long the open light takes to come, s; a stone's way from the water to its place; the ring it leaves. */
export const FADE = 1.2, FLIES = 0.5, RINGS = 0.6;
const clamp = (v) => Math.max(0, Math.min(1, v)), soft = (k) => k * k * (3 - 2 * k), R = Math.round;
/** How far the open light has come at `t` seconds of the scene, 0 .. 1. */
export const litAt = (n, t, still = false, how = RISES) => { const u = t - stageAt(n - 1, n - 1, how); return u < 0 ? 0 : still ? 1 : Math.min(1, u / (how.lit || FADE)); };
/** Which of `n` pictures the wall shows at `t` seconds of the scene: 0 shut .. n - 1 open. */
export function stageOf(n, t, how = RISES) { let k = 0; while (k < n - 1 && t >= stageAt(k + 1, n - 1, how)) k++; return k; }
/** Where stone `q` is at `t` (its middle and its foot) and how much of it is out of the water, 0 .. 1; null: not under way. */
export function stoneAt(q, t) {
  const u = (t - q.at) / FLIES; if (u < 0 || u >= 1) return null;
  const out = clamp(u / 0.35), k = soft(clamp((u - 0.25) / 0.75)), [x, y] = q.from, [X, Y] = q.to;
  return { x: x + (X - x) * k, y: y + (Y - y) * k - 10 * Math.sin(Math.PI * clamp((u - 0.1) / 0.9)), out };
}
/** The large ground, `lit` 0 .. 1 of the way to its open light. */
function drawGround(g, G, hall, lit, now, want, how) {
  const x = R(hall.x) + G.at[0], y = R(hall.y) + G.at[1], was = g.globalAlpha, steps = G.light && [...G.light, G.open], step = steps && lit > 0 ? Math.min(steps.length - 1, Math.floor(lit * steps.length)) : -1;
  G.pieces.forEach((q, k) => {
    const X = x + q.at[0], Y = y + q.at[1]; if (!inView(how.view, X, Y, q.w, q.h)) return;
    const cut = (n) => cutOut(how.H, want(fileOf(n)), G.at[0] + q.at[0], G.at[1] + q.at[1]), shut = cut(q.name), open = G.open && cut(G.open[k]), drawn = step >= 0 && cut(steps[step][k]);
    if (steps) { if (drawn || shut) g.drawImage(drawn || shut, X, Y); return; } // (its light is drawn: one picture after the other)
    if (shut && !(open && lit >= 1)) g.drawImage(shut, X, Y);
    if (open && lit > 0) { g.globalAlpha = was * lit; g.drawImage(open, X, Y); g.globalAlpha = was; }
  });
  drawLayers(g, (G.layers || []).filter((l) => !l.gone), x, y, now, want, how);
  if (lit < 1) { g.globalAlpha = was * (1 - lit); drawLayers(g, (G.layers || []).filter((l) => l.gone), x, y, now, want, how); g.globalAlpha = was; }
}
/** The stones on their way, the ring each leaves on the water, and the planks as far as they are up. */
function comesUp(g, H, x, y, t, want) {
  const P = H.planks, pk = P ? clamp((t - P.from) / P.for) : 0, wood = pk > 0 && want(fileOf(P.name));
  if (wood) { const h = R(P.h * pk); if (h > 0) g.drawImage(wood, 0, P.h - h, P.w, h, x + P.at[0], y + P.at[1] + P.h - h, P.w, h); } // (from the shore toward the horizon)
  for (const q of H.stones || []) {
    const u = (t - q.at) / RINGS, ring = H.ripple && u >= 0 && u < 1 && want(H.ripple.file);
    if (ring) g.drawImage(ring, Math.floor(u * H.ripple.n) * H.ripple.w, 0, H.ripple.w, H.ripple.h, x + R(q.from[0] - H.ripple.w / 2), y + R(q.from[1] - H.ripple.h / 2), H.ripple.w, H.ripple.h);
    const s = stoneAt(q, t), im = s && want(fileOf(q.name)); if (!im) continue;
    const h = R(q.h * s.out); if (h > 0) g.drawImage(im, 0, 0, q.w, h, x + R(s.x - q.w / 2), y + R(s.y) - h, q.w, h); // (what is still under the water isn't seen)
  }
}
/** The fog before it: there while it is shut, drawn off to both sides as it opens. */
function drawVeils(g, H, x, y, t, now, want, still) {
  const was = g.globalAlpha;
  for (const l of H.veils || []) {
    const k = clamp((t - l.from) / l.for), im = k < 1 && want(l.file); if (!im) continue;
    g.globalAlpha = was * (1 - k * k); g.drawImage(im, x + l.at[0] + R(l.side * l.px * soft(k) + (still ? 0 : 3 * Math.sin(now / 2600 + l.side))), y + l.at[1]); g.globalAlpha = was;
  }
}
/** `hall`: {x, y} on the ground, `look`; `s`: the staircase (view().adv.place.stair) or null while the wall is shut. */
export function drawHall(g, H, hall, s, now, want, { still = false, view = null } = {}) {
  const how = hall.look ? timesOf(hall.look) : RISES, calm = still && s && s.st === "up" && s.now != null ? clamp((s.now - s.at) / RISES.fade) : 1;
  if (calm < 1) { const was = g.globalAlpha; scene(g, H, hall, null, now, want, { still, view, how }); g.globalAlpha = was * calm; scene(g, H, hall, s, now, want, { still, view, how }); g.globalAlpha = was; return; } // (less movement: one plain fade from shut to open)
  scene(g, H, hall, s, now, want, { still, view, how });
}
function scene(g, H, hall, s, now, want, { still, view, how }) {
  const img = (n) => want(fileOf(n)), x = R(hall.x) - H.at[0], y = R(hall.y) - H.at[1], t = !s ? -1 : s.st === "up" ? 99 : s.t;
  const n = H.stages.length, k = stageOf(n, t, how), whole = k === n - 1, since = k ? t - stageAt(k, n - 1, how) : 9, jolt = !still && s && s.st !== "up" && since < 0.14 ? (since < 0.07 ? 1 : -1) : 0;
  const all = H.stages.map((q) => cutOut(H, img(q), -H.at[0], -H.at[1], H.ground && H.ground.over ? H.h - H.at[1] : undefined)), i = all[k] || all[0], a = H.apron && img(H.apron.name); // (all asked for from the start: none is missing as it opens)
  if (H.back && g.fillRect) { const [a, b, w, h] = H.back.box; g.fillStyle = H.back.ink; g.fillRect(R(hall.x) + a, R(hall.y) + b, w, h); }
  const lit = litAt(n, t, still, how), floor = () => H.ground && drawGround(g, H.ground, hall, lit, now, want, { still, view, H }); if (!H.ground || !H.ground.over) floor();
  if (k > 0) drawLayers(g, H.layers, x, y, now, want, { under: true, still, view }); // (seen through whatever hole there is by now)
  const fades = H.fade && whole && lit < 1 && all[k - 1]; if (fades) g.drawImage(fades, x, y);
  if (i) { const was = g.globalAlpha; if (fades) g.globalAlpha = was * lit; g.drawImage(i, x + (fades ? 0 : jolt), y); if (fades) g.globalAlpha = was; }
  if (H.ground && H.ground.over) floor();
  for (const j of H.joins || []) { const q = cutOut(H, img(j.name), j.at[0] - H.at[0], j.at[1] - H.at[1]); if (q) g.drawImage(q, x + j.at[0], y + j.at[1]); }
  if (a) g.drawImage(a, x + H.apron.at[0], y + H.apron.at[1]);
  drawLayers(g, whole ? H.layers : (H.layers || []).filter((l) => l.always), x, y, now, want, { still, view });
  if (s) comesUp(g, H, x, y, t, want);
  rimShade(g, H, hall.x, hall.y); // (over the room and the rock round it alike)
  drawVeils(g, H, x, y, t, now, want, still);
}
