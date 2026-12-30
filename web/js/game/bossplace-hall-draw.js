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
//           light: [[names], [names] ..]   the ground's light drawn in steps, before `open`: then nothing is blended (`soft`: each fades into the next)
//   back: { ink, box: [x, y, w, h] }   plain dark behind the whole room, counted from the foot of the steps: its pictures fade into it
//   veils: [{ file, at, w, h, side, px, from, for }]   fog before the shut wall: it breathes a little, then draws off to its `side`
//           (-1 left, 1 right) by `px`, from second `from` on, and thins to nothing
//   stones: [{ name, w, h, from: [x, y], to: [x, y], at }]   loose stones on the wall's canvas: at second `at` one comes up dripping
//           out of the water at `from` and settles at `to` (its middle, its foot); the wall's next picture has it in its place
//           and it stays there, over the wall, till the open wall has come
//   runs: s   the wall's second picture (its crack) comes from the top down in so many seconds
//   bricks: [{ name, w, h, from: [x, y], to: [x, y], at }]   whole bricks on the wall's canvas: at second `at` one falls out of the wall
//           from `from` (its middle, its foot), hops once at `to` and stays lying there
//   dust: { name, w, h, puffs: [[at, x, y, rx, ry, how many] ..] }   drifts of dust that hide each change of the wall
//   up: true   ... from the bottom up
//   blends: s   each picture of the wall fades into the next over so many seconds
//   shivers: { from, for }   from second `from` a shiver runs through the shut wall, from its middle to both sides
//   floats: [{ file, w, h, n, many, from, for, box: [x, y, w, h], fall, sway }]   leaves and small lights that drift down before the
//           wall: `many` of them within `for` s, each from somewhere in `box`, `fall` px deep
//   light: [names]   the wall's light on the way from the last picture but one to the open one: each fades into the next, over `lit` s
//   mist: { file, w, h, at: [[x, y, side, a, late] ..], px, from, for }   the zone's own fog on the wall's canvas, many small drifts of it (`late`: so many s after the others)
//   own: true   its pictures fade out by themselves at their edges: no shadow is laid over them
//   planks: { name, at, w, h, from, for }   a causeway that comes up out of the water, the near end first
//   fade: true   the wall's last stage fades in too, over the one before (its sides change their light)
import { RISES, stageAt, timesOf } from "./bossplace-stair.js";
import { drawLayers, inView } from "./wall-layers.js";
import { cutOut, rimShade } from "./bossplace-rim.js";

const fileOf = (n) => `adventure/things/${n}.png`;
const groundFiles = (G) => (G ? [...G.pieces.map((q) => q.name), ...(G.light || []).flat(), ...(G.open || [])].map(fileOf).concat((G.layers || []).map((l) => l.file)) : []);
export const hallFiles = (H) => [...new Set([...H.stages.map(fileOf), ...(H.apron ? [fileOf(H.apron.name)] : []), ...[...(H.joins || []), ...(H.stones || []), ...(H.bricks || []), ...(H.dust ? [H.dust] : []), ...(H.planks ? [H.planks] : [])].map((j) => fileOf(j.name)), ...(H.light || []).map(fileOf), ...[...(H.layers || []), ...(H.veils || []), ...(H.floats || []), ...(H.mist ? [H.mist] : [])].map((l) => l.file), ...groundFiles(H.ground)])];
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
/** Where brick `q` is at `t` (its middle and its foot); null: still in the wall. It falls ever faster, forward, and hops once. */
export function brickAt(q, t) {
  const u = (t - q.at) / FLIES; if (u < 0) return null; const [x, y] = q.from, [X, Y] = q.to, hop = X + (X > x ? -7 : 7);
  if (u < 1) return { x: x + (hop - x) * u, y: y + (Y - y) * (u * u * 1.12 - u * 0.12), down: false };
  const v = Math.min(1, (u - 1) / 0.36); return { x: hop + (X - hop) * v, y: Y - 7 * 4 * v * (1 - v), down: v >= 1 };
}
/** The dust (each burst starts at its second `at`, its clouds within a third of a second, thick at once, then thinner), and the
 * bricks before it, the one farther back first. */
function comesDown(g, H, x, y, t, want, still) {
  const D = H.dust, im = D && !still && t < 90 && want(fileOf(D.name)), was = g.globalAlpha;
  if (im) D.puffs.forEach(([at, cx, cy, rx, ry, many], b) => { for (let i = 0; i < many; i++) {
    const a = (i * 137.5 + b * 40) * (Math.PI / 180), far = Math.sqrt((i + 0.5) / many), u = (t - at - (i % 5) * 0.025) / (0.75 + (i % 4) * 0.12); if (u < 0 || u >= 1) continue;
    const out = (0.75 + 0.45 * Math.sqrt(u)) * (0.72 + 0.62 * ((i * 0.7548777) % 1)); g.globalAlpha = was * (0.95 - 0.5 * far * far) * clamp(u / 0.08) * clamp((1 - u) / 0.7);
    g.drawImage(im, x + R(cx + Math.cos(a) * rx * far * out - D.w / 2), y + R(cy + Math.sin(a) * ry * far * out + 10 * u * u - D.h / 2));
  } });
  g.globalAlpha = was;
  for (const q of [...(H.bricks || [])].sort((a, b) => a.to[1] - b.to[1])) { const s = brickAt(q, still && t < 90 ? (q.at + 1 < t ? 99 : -1) : t), im = s && want(fileOf(q.name)); if (im) g.drawImage(im, x + R(s.x - q.w / 2), y + R(s.y) - q.h); }
}
/** The shiver: narrow strips of the wall's upper part a pixel up or down, in a wave from its middle to both sides. */
function shiver(g, im, H, x, y, t) {
  const h = R(H.h * 0.72); for (let c = 0; c < H.w; c += 8) { const u = t * 1.5 - Math.abs(c - H.at[0]) / 340; if (u <= 0 || u >= 1) continue; const d = R(1.4 * Math.sin(u * 28 + c) * Math.sin(Math.PI * u)); if (d) g.drawImage(im, c, 2, 8, h - 4, x + c, y + 2 + d, 8, h - 4); }
}
/** Leaves and small lights drifting down before the wall. */
function floats(g, H, x, y, t, want) {
  const was = g.globalAlpha;
  for (const f of H.floats) { const im = want(f.file); if (!im) continue; for (let i = 0; i < f.many; i++) {
    const r1 = (i * 0.618034) % 1, r2 = (i * 0.381966 + 0.27 + (i % 3) * 0.2) % 1, u = (t - f.from - (i / f.many) * (f.for * 0.6)) / (f.for * (0.55 + 0.25 * r2)); if (u <= 0 || u >= 1) continue;
    g.globalAlpha = was * Math.min(1, u * 8, (1 - u) * 5);
    g.drawImage(im, (Math.floor(t * 6 + i) % f.n) * f.w, 0, f.w, f.h, x + R(f.box[0] + r1 * f.box[2] + f.sway * Math.sin(t * (1.6 + r2) + i * 2)), y + R(f.box[1] + r2 * f.box[3] + f.fall * u), f.w, f.h);
  } }
  g.globalAlpha = was;
}
/** Pictures that turn into one another: `all` in order, `lit` 0 .. 1 of the way. */
function turned(g, all, lit, x, y) {
  const f = lit * (all.length - 1), k = Math.min(all.length - 1, Math.floor(f)), was = g.globalAlpha, a = all[k] || all[0], b = f > k && all[k + 1];
  if (a) g.drawImage(a, x, y); if (b) { g.globalAlpha = was * (f - k); g.drawImage(b, x, y); g.globalAlpha = was; }
}
/** The large ground, `lit` 0 .. 1 of the way to its open light. */
function drawGround(g, G, hall, lit, now, want, how) {
  const x = R(hall.x) + G.at[0], y = R(hall.y) + G.at[1], was = g.globalAlpha, steps = G.light && [...G.light, G.open], step = steps && lit > 0 ? Math.min(steps.length - 1, Math.floor(lit * steps.length)) : -1;
  G.pieces.forEach((q, k) => {
    const X = x + q.at[0], Y = y + q.at[1]; if (!inView(how.view, X, Y, q.w, q.h)) return;
    const cut = (n) => cutOut(how.H, want(fileOf(n)), G.at[0] + q.at[0], G.at[1] + q.at[1]), shut = cut(q.name), open = G.open && cut(G.open[k]), drawn = step >= 0 && cut(steps[step][k]);
    if (steps && G.soft) { turned(g, [shut, ...steps.map((q2) => cut(q2[k]))], lit, X, Y); return; }
    if (steps) { if (drawn || shut) g.drawImage(drawn || shut, X, Y); return; } // (its light is drawn: one picture after the other)
    if (shut && !(open && lit >= 1)) g.drawImage(shut, X, Y);
    if (open && lit > 0) { g.globalAlpha = was * lit; g.drawImage(open, X, Y); g.globalAlpha = was; }
  });
  drawLayers(g, (G.layers || []).filter((l) => !l.gone), x, y, now, want, how);
  if (lit < 1) { g.globalAlpha = was * (1 - lit); drawLayers(g, (G.layers || []).filter((l) => l.gone), x, y, now, want, how); g.globalAlpha = was; }
}
/** The stones on their way and in their places, the rings each leaves on the water, what drips off it, and the planks as far as they are laid. */
function comesUp(g, H, x, y, t, want, whole, still) {
  const P = H.planks, pk = P ? clamp((t - P.from) / P.for) : 0, wood = pk > 0 && want(fileOf(P.name));
  if (wood) { const n = Math.ceil(pk * P.boards), h = n >= P.boards ? P.h : R(P.h * (1 - (1 - n / P.boards) ** 1.6)); if (h > 0) g.drawImage(wood, 0, P.h - h, P.w, h, x + P.at[0], y + P.at[1] + P.h - h, P.w, h); } // (board after board, from the shore toward the horizon: the near ones are the broad ones)
  if (whole || !H.stones) return;
  const key = H.stones[H.stones.length - 1].at + FLIES, shakes = !still && t >= key && t < key + 0.16 ? (t < key + 0.08 ? 1 : -1) : 0;
  for (const q of H.stones) {
    const u = (t - q.at) / RINGS; if (u < 0) continue;
    if (u < 1 && g.fillRect && !still) for (const [late, wide, ink] of [[0, 17, "#c7dcd0"], [0.28, 11, "#9babb2"]]) if (u > late) ring(g, x + q.from[0], y + q.from[1], 4 + (u - late) * wide, ink, u);
    const s = stoneAt(q, t), im = want(fileOf(q.name)); if (!im) continue;
    if (!s) { const own = !still && t - q.at - FLIES < 0.1 ? 1 : 0; g.drawImage(im, x + q.to[0] - R(q.w / 2) + shakes, y + q.to[1] - q.h + own); continue; } // (in its place: a pixel down as it lands, all of them shake as the last one locks)
    const h = R(q.h * s.out); if (h > 0) g.drawImage(im, 0, 0, q.w, h, x + R(s.x - q.w / 2), y + R(s.y) - h, q.w, h); // (what is still under the water isn't seen)
    if (g.fillRect && s.out > 0.6) for (let i = 0; i < 6; i++) { const f = (u * 2.3 + i * 0.37) % 1; g.fillStyle = i % 2 ? "#c7dcd0" : "#8fd3ff"; g.fillRect(x + R(s.x + ((i * 29) % q.w - q.w / 2) * 0.8), y + Math.min(R(s.y + f * f * 34), q.from[1] + 2), 1, i % 3 ? 2 : 1); }
  }
}
/** A ring on the water, pixel by pixel, its dots thinning out as it widens. */
function ring(g, x, y, r, ink, u) { const n = Math.max(10, Math.ceil(r * 6)); g.fillStyle = ink; for (let i = 0; i < n; i++) if ((i * 7) % 10 > u * 9 - 2) { const a = (i / n) * Math.PI * 2; g.fillRect(R(x + Math.cos(a) * r), R(y + Math.sin(a) * r * 0.36), 1, 1); } }
/** The zone's fog, low over the water and the wall's outer edges: it drifts a little, then draws off to both sides, the lowest last. */
function drawMist(g, M, x, y, t, now, want, still) {
  const im = M && want(M.file); if (!im) return; const was = g.globalAlpha;
  M.at.forEach(([X, Y, side, a, late = 0], i) => {
    const k = clamp((t - M.from - late - (i % 5) * 0.06) / (M.for - 0.24)); if (k >= 1) return; const s = still ? i * 2.1 : now / 3400 + i * 2.1;
    g.globalAlpha = was * a * (1 - k * k); g.drawImage(im, 0, 0, M.w, M.h, x + X - M.w / 2 + R(9 * Math.sin(s) + side * M.px * soft(k)), y + Y - M.h / 2 + R(2 * Math.cos(s * 0.7)), M.w, M.h);
  });
  g.globalAlpha = was;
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
  const how = hall.look ? timesOf(hall.look) : RISES;
  const stops = H.light || H.bricks || H.blends; // (two stills: half open, open)
  if (stops && still && s && s.st === "up" && s.now != null && s.now - s.at < MIDST) { scene(g, H, hall, { ...s, st: "rises", t: H.light ? stageAt(1, 1, how) - 0.01 : stageAt(3, 4, how) - 0.01 }, now, want, { still, view, how }); return; }
  const calm = still && s && s.st === "up" && s.now != null ? clamp((s.now - s.at - (stops ? MIDST : 0)) / (H.light ? 0.01 : RISES.fade)) : 1;
  if (calm < 1) { const was = g.globalAlpha; scene(g, H, hall, null, now, want, { still, view, how }); g.globalAlpha = was * calm; scene(g, H, hall, s, now, want, { still, view, how }); g.globalAlpha = was; return; } // (less movement: one plain fade from shut to open)
  scene(g, H, hall, s, now, want, { still, view, how });
}
/** Less movement, a hall with a drawn light: how long its picture in between stays (the arch stands, the sun isn't up yet), s. */
export const MIDST = 0.9;
function scene(g, H, hall, s, now, want, { still, view, how }) {
  const img = (n) => want(fileOf(n)), x = R(hall.x) - H.at[0], y = R(hall.y) - H.at[1], t = !s ? -1 : s.st === "up" ? 99 : s.t;
  const n = H.stages.length, k = stageOf(n, t, how), whole = k === n - 1, since = k ? t - stageAt(k, n - 1, how) : 9, running = H.runs && k === 1 && since < H.runs && !still, jolt = !still && !running && !H.blends && s && s.st !== "up" && since < 0.14 ? (since < 0.07 ? 1 : -1) : 0;
  const all = H.stages.map((q) => cutOut(H, img(q), -H.at[0], -H.at[1], H.ground && H.ground.over ? H.h - H.at[1] : undefined)), i = all[k] || all[0], a = H.apron && img(H.apron.name); // (all asked for from the start: none is missing as it opens)
  if (H.back && g.fillRect) { const [a, b, w, h] = H.back.box; g.fillStyle = H.back.ink; g.fillRect(R(hall.x) + a, R(hall.y) + b, w, h); }
  const lit = litAt(n, t, still, how), floor = () => H.ground && drawGround(g, H.ground, hall, lit, now, want, { still, view, H }); if (!H.ground || !H.ground.over) floor();
  if (k > 0) drawLayers(g, H.layers, x, y, now, want, { under: true, still, view }); // (seen through whatever hole there is by now)
  if (H.light && whole) turned(g, [...all.slice(-2, -1), ...H.light.map((q) => cutOut(H, img(q), -H.at[0], -H.at[1])), i], lit, x, y);
  else {
  const mix = H.blends && k && !(H.runs && k === 1) && !still ? Math.min(1, since / H.blends) : H.fade && whole ? lit : 1, fades = mix < 1 && all[k - 1]; if (fades) g.drawImage(fades, x, y);
  if (running && all[0]) { g.drawImage(all[0], x, y); const h = R(H.h * soft(since / H.runs)); const y0 = H.up ? H.h - h : 0; if (i && h > 0) g.drawImage(i, 0, y0, H.w, h, x, y + y0, H.w, h); }
  else if (i) { const was = g.globalAlpha; if (fades) g.globalAlpha = was * mix; g.drawImage(i, x + (fades ? 0 : jolt), y); if (fades) g.globalAlpha = was; }
  }
  if (H.shivers && !still && t > H.shivers.from && t < H.shivers.from + H.shivers.for && i) shiver(g, i, H, x, y, t - H.shivers.from);
  if (H.ground && H.ground.over) floor();
  for (const j of H.joins || []) { const q = cutOut(H, img(j.name), j.at[0] - H.at[0], j.at[1] - H.at[1]); if (q) g.drawImage(q, x + j.at[0], y + j.at[1]); }
  if (a) g.drawImage(a, x + H.apron.at[0], y + H.apron.at[1]);
  drawLayers(g, whole ? H.layers : (H.layers || []).filter((l) => l.always), x, y, now, want, { still, view });
  if (s) comesUp(g, H, x, y, t, want, lit >= 1, still);
  if (s && (H.bricks || H.dust)) comesDown(g, H, x, y, t, want, still);
  if (H.floats && s && !still && t < 90) floats(g, H, x, y, t, want);
  if (!H.own) rimShade(g, H, hall.x, hall.y); // (over the room and the rock round it alike)
  drawVeils(g, H, x, y, t, now, want, still);
  if (H.mist && !(s && t > 90)) drawMist(g, H.mist, x, y, t, now, want, still);
}
