// Drawing Lantern Cove (prototype "lantern_cove"; glyphcove.js says where everything is). habitat.js calls these as it
// draws the yard: the ground from the battle terrain (coveMap), then the standing things sorted by their feet, then the
// light. Every house is hand-drawn (game-art/cove/, from game/art-src/cove/*.aseprite, each export matching its plan in
// game/art-src/glyph/plans/cove_houses.py): two frames for the houses with windows (by day; lit from inside at night).
//
// The lighthouse is dark until the glyph's chapter 4, The Lantern Tower (2,000 known words). Lit, its lamp glows by day
// and after dark its beam sweeps slowly over the bay. On the first visit after the chapter, the moment: a spark climbs
// the tower, the lamp catches, the beam sweeps once round. With "reduce motion" the beam holds still and the moment is
// skipped.
//
// The cove alive (prototype "cove_life"; the owner's Decision 5, 2026-12-12): smoke from the chimneys (thicker in the
// evening and in autumn and winter), the boat bobbing at its mooring with ripples round it, the waves washing up the
// beach and drawing back, gulls over the bay and on the fish rack, and the long house's waterwheel turning (its own picture since 2026-12-12, drawn still
// without the prototype). With "reduce motion" all of it holds still.

import { feature } from "../prototype.js";
import { calm, glows } from "./daylight-ui.js";
import { seasonOf } from "./farm.js";
import { BED, LIGHTHOUSE, SHORE, chimneyTops, covePieces, redone } from "./glyphcove.js";

/** The long house's waterwheel (game-art/cove/waterwheel.png, 4 frames of 27 x 27, each 1/32 of a turn on: its 8
 * spokes make the 4 a loop), drawn over the house at picture px (52, 26). It stands still unless the cove is alive
 * (prototype "cove_life") and reduce motion is off. */
/** The washing on the line blowing in the wind (prototype "cove_life", idea C; a piece's `sway` frames): still, a breath, a gust. */
/** The hens by the haystack (prototype "cove_life", idea I; cove/hen.png: 4 frames of 10 x 10, pecking 0-1, walking
 * 2-3, feet on its row 8): `at` each one's left end and foot, `phase` (ms) so they don't keep step. */
export const HENS = { w: 10, foot: 8, ms: 250, peck: 3000, walk: 3000, at: [{ x: 18, y: 72, phase: 0 }, { x: 20, y: 82, phase: 2300 }] };
/** The cat asleep on the round house's step (idea I; cove/cat.png: 4 frames of 14 x 9, asleep 0-1, stretching 2-3, paws on
 * its row 7): breathing a frame every `breath` ms, a stretch (`stretch` ms) every `every` ms. */
export const CAT = { x: 112, y: 142, w: 14, h: 9, foot: 7, breath: 900, every: 21000, stretch: 1800 };
/** Where it lies by the new round house (prototype new_ground): right of the door, which stays clear. */
export const CAT_NOW = { x: 137, y: 142 };
/** The fireflies after dark (idea K): spots on the square and by its hedges (cove px), how far each wanders, how slowly. */
export const FIREFLIES = { at: [[150, 74], [170, 90], [196, 78], [222, 92], [246, 76], [268, 88], [132, 96], [288, 70]], r: 7, ms: 2400, core: "#fbff86", halo: "#d5e04b" };
/** The bell post beside the bell-ringer (idea L; cove/bell_post.png: 3 frames of 18 x 28, still, swung left, swung right;
 * its post at picture x 2-3, its foot on row 25): `x` the post, `foot` where it stands; rung 0, 1, 0, 2, 0 (`ms` each). */
export const BELL = { x: 316, foot: 80, w: 18, h: 28, post: 2, base: 25, swing: [0, 1, 0, 2, 0], ms: 150, every: 4000 };
export const SWAY = { order: [0, 1, 2, 1], ms: 300 };
export const WHEEL = { on: "long_house", dx: 52, dy: 26, size: 27, frames: 4, ms: 180 };

/** The gulls (prototype "cove_life", idea E; game-art/cove/gull.png: 4 frames of 12 x 8, wings up, wings down,
 * sitting, calling; facing right): two circle the bay by day, a third flies in now and then to sit on the fish rack's
 * top bar (cove px 30; `perch` its picture's top-left) and call, then flies off. At night they all rest on the rack;
 * with reduce motion one sits there still. */
export const GULLS = { w: 12, h: 8, flap: 160, circle: { x: 596, y: 36, rx: 36, ry: 12, ms: 16000 }, perch: { x: 500, y: 22 }, visit: 26000, call: 5200 };

/** Windows lit from this much dark on (the evening; daylight.js darkAt). */
const LIT_FROM = 0.2;
/** When in the lighting moment (glyphrewards.js MOMENT_MS.lighthouse) the lamp catches (0..1). */
const CATCH = 0.55;

/** Everything standing in the cove: each hand-drawn house by its foot (its windows lit after dark),
 * and the lighthouse (`lit`: the chapter reached; `k`: how far through its moment, 1 when done). */
export function coveScene(out, { ctx, img, snow = false, dark = 0, lit = false, k = 1, now = 0, sound = null }) {
  const night = dark >= LIT_FROM;
  const life = feature("cove_life"), still = calm();
  for (const p of covePieces()) {
    if (p.life && !life) continue; // (the fish stall: prototype "cove_life")
    const pic = img(p.art ? `${p.art}${snow ? "_snow" : ""}.png` : `cove/${p.id}.png`);
    if (!pic) continue;
    const frame = p.sway ? (life && !still ? SWAY.order[Math.floor(now / SWAY.ms) % SWAY.order.length] : 0) : p.frames === 2 && night ? 1 : 0; // (the washing blowing: SWAY)
    const afloat = life && p.id === "boat";
    const dy = afloat && !still ? Math.floor(now / 900) % 2 : 0; // (a pixel up and down at its mooring)
    if (afloat && !still) out.push({ y: p.y - 2, draw: () => ripples(ctx, p, now) });
    out.push({ y: p.over ? 999 : p.y - 1, draw: () => ctx.drawImage(pic, frame * p.w, 0, p.w, p.h, Math.round(p.x - p.w / 2), p.y - p.h + dy, p.w, p.h) });
    if (p.keeper) { const by = behind(pic, img(p.keeper.art), p, frame); if (by) out.push({ y: p.y - 0.9, draw: () => ctx.drawImage(by, Math.round(p.x - p.w / 2), p.y - p.h) }); }
    const wheel = p.id === WHEEL.on && img("cove/waterwheel.png");
    if (wheel) {
      const f = life && !still ? Math.floor(now / WHEEL.ms) % WHEEL.frames : 0, S = WHEEL.size;
      out.push({ y: p.y - 0.9, draw: () => ctx.drawImage(wheel, f * S, 0, S, S, Math.round(p.x - p.w / 2) + WHEEL.dx, p.y - p.h + WHEEL.dy, S, S) });
    }
  }
  const bed = redone() && !snow && img(BED.art);
  if (bed) out.push({ y: BED.y - 1, draw: () => ctx.drawImage(bed, BED.x - (bed.width >> 1), BED.y - bed.height) });
  if (life) {
    const thick = night || ["autumn", "winter"].includes(seasonOf());
    for (const c of chimneyTops()) out.push({ y: c.foot - 0.5, draw: () => smoke(ctx, c, now, thick, still) });
    out.push({ y: -1, draw: () => waves(ctx, now, still) }); // (on the sand, under everything standing)
    const gpic = img("cove/gull.png");
    if (gpic) gulls(out, ctx, gpic, now, still || dark >= 0.35);
    const hen = img("cove/hen.png"), cat = img("cove/cat.png");
    if (hen && dark < 0.35) for (const h of HENS.at) out.push({ y: h.y, draw: () => drawHen(ctx, hen, h, now, still) }); // (gone to roost after dark)
    if (cat) { const at = redone() ? CAT_NOW : CAT; out.push({ y: at.y, draw: () => drawCat(ctx, cat, now, still, at) }); }
    const bell = img("cove/bell_post.png");
    if (bell) out.push({ y: BELL.foot, draw: () => drawBell(ctx, bell, bellFrame(now, new Date(), still)) });
    if (sound) coveSounds(now, new Date(), sound, { still, night: still || dark >= 0.35 });
    if (dark >= 0.35 && !still) out.push({ y: 1000, draw: () => fireflies(ctx, now, dark) }); // (over the square at night)
  }
  const tower = img("cove/lighthouse.png");
  if (tower) {
    const on = lit && k >= CATCH;
    const L = LIGHTHOUSE;
    out.push({ y: L.y - 24, draw: () => { // (sorted by its plinth's foot, not the rock's: the keeper on the rock stands in front)
      ctx.drawImage(tower, on ? L.w : 0, 0, L.w, L.h, Math.round(L.x - L.w / 2), L.y - L.h, L.w, L.h);
      if (lit && k < CATCH && !calm()) { // the moment: a spark climbs the tower to the lamp
        const t = k / CATCH, y = Math.round(L.y - 18 - t * (L.y - 18 - L.lamp.y));
        ctx.fillStyle = (Math.floor(now / 90) % 2) ? "#fff0b8" : "#f8c868";
        ctx.fillRect(L.lamp.x - 1, y, 2, 2);
      }
    } });
  }
}

/** A stand's seller as seen through its opening: only where the picture there is the dark inside, so the goods and the awning
 * stay in front. Made once a picture; null while one is on its way (or where pixels can't be read). */
const sellers = new Map();
function behind(stand, seller, p, frame) {
  if (!stand || !seller) return null;
  const key = `${p.id},${frame},${stand.src || ""}`; if (sellers.has(key)) return sellers.get(key);
  let c = null;
  try {
    c = document.createElement("canvas"); c.width = p.w; c.height = p.h; const g = c.getContext("2d", { willReadFrequently: true }), [x0, y0, x1, y1] = p.keeper.box, w = x1 - x0, h = y1 - y0;
    g.drawImage(stand, frame * p.w, 0, p.w, p.h, 0, 0, p.w, p.h); const s = g.getImageData(x0, y0, w, h);
    g.clearRect(0, 0, p.w, p.h); g.drawImage(seller, 0, 0, FACE.w, FACE.w, p.keeper.x - FACE.x, p.keeper.y - FACE.y, FACE.w, FACE.w); const m = g.getImageData(x0, y0, w, h);
    for (let i = 0; i < m.data.length; i += 4) if (!inside(s.data[i], s.data[i + 1], s.data[i + 2])) m.data[i + 3] = 0;
    g.clearRect(0, 0, p.w, p.h); g.putImageData(m, x0, y0);
  } catch { c = null; }
  sellers.set(key, c); return c;
}
/** A Muffle's strip: its frames' size and where between its eyes is. */
const FACE = { w: 40, x: 20, y: 15 };
/** The dark inside of a stand (its two darkest colours). */
export const inside = (r, g, b) => r < 75 && g < 48 && b < 70;

/** One frame of a strip, its top-left at x, y; flipped to face left. */
function sprite(ctx, pic, frame, w, h, x, y, left) {
  if (!left) { ctx.drawImage(pic, frame * w, 0, w, h, x, y, w, h); return; }
  ctx.save();
  ctx.translate(x + w, y);
  ctx.scale(-1, 1);
  ctx.drawImage(pic, frame * w, 0, w, h, 0, 0, w, h);
  ctx.restore();
}

/** A hen by the haystack (HENS): pecks a while, then steps along a pixel a step, there and back. Still with reduce motion. */
function drawHen(ctx, pic, h, now, still) {
  const { w, foot, ms, peck, walk } = HENS;
  if (still) { sprite(ctx, pic, 2, w, w, h.x, h.y - foot, false); return; }
  const t = now + h.phase, cycle = peck + walk, lap = Math.floor(t / cycle), k = t % cycle;
  const left = lap % 2 === 1, steps = walk / ms;
  const step = k < peck ? 0 : Math.floor((k - peck) / ms) + 1;
  const done = left ? steps - Math.min(step, steps) : Math.min(step, steps); // (how far along its few pixels it is)
  const frame = k < peck ? Math.floor(k / ms) % 2 : 2 + (step % 2);
  sprite(ctx, pic, frame, w, w, Math.round(h.x + done), h.y - foot, left);
}

/** The cat asleep on the round house's step (CAT), breathing; now and then it stretches. Still with reduce motion. */
function drawCat(ctx, pic, now, still, { x, y } = CAT) {
  const { w, h, foot, breath, every, stretch } = CAT;
  const k = now % every;
  const frame = still ? 0 : k >= every - stretch ? (k < every - stretch / 2 ? 2 : 3) : Math.floor(now / breath) % 2;
  sprite(ctx, pic, frame, w, h, x - w / 2, y - foot, false);
}

/** The fireflies over the square and its hedges after dark (idea K; FIREFLIES): each drifts round its own spot and
 * glows up and fades. Not drawn with reduce motion. */
function fireflies(ctx, now, dark) {
  const F = FIREFLIES;
  ctx.save();
  F.at.forEach(([fx, fy], i) => {
    const a = now / F.ms + i * 1.7;
    const glow = Math.max(0, Math.sin(now / (F.ms * 0.6) + i * 2.3));
    if (glow < 0.15) return;
    const x = Math.round(fx + Math.cos(a) * F.r), y = Math.round(fy + Math.sin(a * 1.3) * F.r * 0.6);
    ctx.globalAlpha = Math.min(1, dark) * glow * 0.35;
    ctx.fillStyle = F.halo;
    ctx.fillRect(x - 1, y - 1, 3, 3);
    ctx.globalAlpha = Math.min(1, dark) * glow;
    ctx.fillStyle = F.core;
    ctx.fillRect(x, y, 1, 1);
  });
  ctx.restore();
}

/** The cove's sounds (idea J; game.js sfx, so only with game sound on: its own setting): each wave washing in, the rack
 * gull's call, a creak of the waterwheel now and then, the bell as it swings. Each is heard once as its moment comes
 * round (`heard`: the last of each), none on arriving; with reduce motion only the waves, as nothing else moves. */
const heard = {};
export function coveSounds(now, date, sound, { still = false, night = false } = {}) {
  const at = {
    cove_wave: Math.floor((now / 1500 + Math.PI / 2) / (2 * Math.PI)), // (the water drawn right back: it starts in)
    cove_gull: !night && (now % GULLS.visit) / 1000 >= 3 && (now % GULLS.visit) / 1000 < 20 ? Math.floor(now / GULLS.call) : null,
    cove_creak: still ? null : Math.floor(now / 6100),
    cove_bell: bellFrame(now, date, still) ? Math.floor(now / BELL.every) : null,
  };
  const back = heard.at === undefined || now - heard.at > 1000; // (just arrived, or back after a while away: no burst)
  heard.at = now;
  for (const [kind, n] of Object.entries(at)) {
    const was = back ? undefined : heard[kind];
    heard[kind] = n;
    if (n !== null && was !== undefined && was !== null && n !== was) sound(kind);
    else if (n !== null && was === null && kind !== "cove_wave") sound(kind); // (the gull begins its calls, the bell its ringing)
  }
}
export const forgetCoveSounds = () => { for (const k of Object.keys(heard)) delete heard[k]; };

/** Which frame of the bell post shows (BELL): it rings in the first minute of every hour, a swing every `every` ms;
 * otherwise, and with reduce motion, it hangs still. */
export function bellFrame(now, date, still) {
  if (still || date.getMinutes() !== 0) return 0;
  return BELL.swing[Math.floor((now % BELL.every) / BELL.ms)] ?? 0;
}
function drawBell(ctx, pic, frame) {
  const { x, foot, w, h, post, base } = BELL;
  ctx.drawImage(pic, frame * w, 0, w, h, Math.round(x - post), foot - base, w, h);
}

/** One gull, its picture's top-left at x, y; flipped to face left. */
function gull(ctx, pic, frame, x, y, left) {
  const { w, h } = GULLS;
  x = Math.round(x); y = Math.round(y);
  if (!left) { ctx.drawImage(pic, frame * w, 0, w, h, x, y, w, h); return; }
  ctx.save();
  ctx.translate(x + w, y);
  ctx.scale(-1, 1);
  ctx.drawImage(pic, frame * w, 0, w, h, 0, 0, w, h);
  ctx.restore();
}

/** The gulls of the bay (GULLS): circling and visiting the rack, or (`resting`: night, or reduce motion) one sitting
 * still on it. Fliers are drawn over everything; the one on the rack just in front of it. */
function gulls(out, ctx, pic, now, resting) {
  const P = GULLS.perch, sitY = 51.5; // (the fish rack's foot is cove y 52)
  if (resting) { out.push({ y: sitY, draw: () => gull(ctx, pic, 2, P.x, P.y, false) }); return; }
  const flap = Math.floor(now / GULLS.flap) % 2;
  const C = GULLS.circle;
  for (const [phase, grow] of [[0, 0], [0.45, 6]]) {
    const a = (now / C.ms + phase) * Math.PI * 2;
    const x = C.x + Math.cos(a) * (C.rx + grow) - GULLS.w / 2, y = C.y + Math.sin(a) * (C.ry + grow / 3) - GULLS.h / 2;
    out.push({ y: 1000, draw: () => gull(ctx, pic, (flap + (grow ? 1 : 0)) % 2, x, y, Math.sin(a) > 0) }); // (moving left when sin > 0)
  }
  const t = (now % GULLS.visit) / 1000; // (in, 0-3 s; sitting, 3-20 s; off, 20-23 s; away till 26 s)
  const ease = (k) => k * k * (3 - 2 * k);
  if (t < 3) {
    const k = ease(t / 3);
    out.push({ y: 1000, draw: () => gull(ctx, pic, flap, 640 + (P.x - 640) * k, 2 + (P.y - 2) * k - Math.sin(k * Math.PI) * 10, true) });
  } else if (t < 20) {
    const calling = (now % GULLS.call) < 400;
    out.push({ y: sitY, draw: () => gull(ctx, pic, calling ? 3 : 2, P.x, P.y, false) });
  } else if (t < 23) {
    const k = ease((t - 20) / 3);
    out.push({ y: 1000, draw: () => gull(ctx, pic, flap, P.x + (440 - P.x) * k, P.y + (-14 - P.y) * k, true) });
  }
}

/** A thread of smoke from a chimney (as the village's, habitat.js): puffs rising, drifting and fading; more of them
 * and thicker when `thick`; still puffs with "reduce motion". */
function smoke(ctx, c, now, thick, still) {
  const n = thick ? 6 : 4, a0 = thick ? 0.7 : 0.5;
  for (let i = 0; i < n; i++) {
    const k = still ? (i + 0.5) / n : ((now / 2600) + i / n) % 1;
    ctx.fillStyle = `rgba(230, 226, 236, ${(a0 * (1 - k)).toFixed(2)})`;
    const px = Math.round(c.x + Math.sin(k * 5 + i) * 2 + k * 8), py = Math.round(c.y - 1 - k * 26), r = 1 + Math.round(k * 3);
    ctx.fillRect(px - r, py - r + 1, r * 2, r * 2 - 2);
    ctx.fillRect(px - r + 1, py - r, r * 2 - 2, r * 2);
  }
}

/** Rings of ripples round the moored boat: short light dashes at its waterline, sliding out and fading. */
function ripples(ctx, p, now) {
  for (let r = 0; r < 2; r++) {
    const k = ((now / 2400) + r / 2) % 1;
    const half = Math.round(p.w / 2 + 1 + k * 8), wide = Math.round(8 + k * 14);
    ctx.fillStyle = `rgba(214, 240, 255, ${(0.7 * (1 - k)).toFixed(2)})`;
    ctx.fillRect(p.x - half - 3, p.y - 4, 3, 1); // (off the stern and the bow)
    ctx.fillRect(p.x + half, p.y - 4, 3, 1);
    ctx.fillRect(p.x - wide, p.y + 1 + Math.round(k * 2), 5, 1); // (below the hull)
    ctx.fillRect(p.x + wide - 5, p.y + 1 + Math.round(k * 2), 5, 1);
  }
}

/** The waves at the beach's edge (glyphcove.js SHORE): a line of foam washing up the sand and drawing back, a fainter
 * one behind it, and the wet sand it leaves darker for a moment. */
function waves(ctx, now, still) {
  const s = still ? 0.5 : (Math.sin(now / 1500) + 1) / 2; // (0: drawn back, 1: as far up the sand as it comes)
  const x0 = SHORE.x - Math.round(s * SHORE.reach);
  const wob = (y, t) => Math.round(Math.sin(y * 0.45 + t) * 1.2);
  const t = still ? 0 : now / 1100;
  ctx.fillStyle = `rgba(120, 92, 60, ${(0.22 * (1 - s)).toFixed(2)})`; // (the wet sand, as the wave draws back)
  for (let y = SHORE.y0; y <= SHORE.y1; y += 2) ctx.fillRect(SHORE.x - SHORE.reach + wob(y, t), y, SHORE.reach - Math.round(s * SHORE.reach), 2);
  ctx.fillStyle = "rgba(244, 250, 255, 0.85)";
  for (let y = SHORE.y0; y <= SHORE.y1; y++) ctx.fillRect(x0 + wob(y, t), y, 2, 1);
  ctx.fillStyle = "rgba(244, 250, 255, 0.35)";
  for (let y = SHORE.y0; y <= SHORE.y1; y += 2) ctx.fillRect(x0 + 3 + wob(y, t + 1.3), y, 1, 1);
}

/** The beam's direction (radians, 0 = east, sweeping round), slow and steady; still with "reduce motion". */
export const beamAngle = (now) => (calm() ? Math.PI : (now / 9000) * Math.PI * 2);

/** The cove's lights after dark (and the lighthouse's lamp and beam whenever it is lit): the houses' windows, the
 * keeper's window, the lamp's glow, the beam over the bay; during the moment, the beam sweeping once round. */
export function coveLights(ctx, { dark = 0, lit = false, k = 1, now = 0 }) {
  if (dark >= LIT_FROM) {
    const windows = [];
    for (const p of covePieces()) if (p.frames === 2 && (!p.life || feature("cove_life"))) for (const [wx, wy, r = 12, a = 0.5] of p.glows) windows.push([p.x - p.w / 2 + wx + 0.5, p.y - p.h + wy + 0.5, r, a, p.y + 3]); // (+ the ground in front: its pool of light, prototype "hd_lighting")
    if (lit) windows.push([LIGHTHOUSE.window.x, LIGHTHOUSE.window.y, 12, 0.5]);
    glows(ctx, windows, dark);
  }
  if (!lit || k < CATCH) return;
  const L = LIGHTHOUSE.lamp;
  const moment = k < 1;
  // by day the lamp only glows softly; after dark (or during the moment) its glow and beam are strong
  const strength = Math.max(moment ? 0.55 : 0, Math.min(0.55, dark));
  glows(ctx, [[L.x, L.y + 2, 26, 0.8]], Math.max(0.18, strength));
  if (!(strength > 0)) return;
  const a = moment ? Math.PI + ((k - CATCH) / (1 - CATCH)) * Math.PI * 2 : beamAngle(now);
  const len = 300, spread = 0.16;
  const ex = Math.cos(a), ey = Math.sin(a) * 0.35; // (flattened: the beam lies over the bay, seen from above)
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createLinearGradient(L.x, L.y, L.x + ex * len, L.y + ey * len);
  g.addColorStop(0, `rgba(255, 230, 160, ${(0.55 * strength / 0.55).toFixed(3)})`);
  g.addColorStop(1, "rgba(255, 230, 160, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(L.x, L.y - 2);
  ctx.lineTo(L.x + Math.cos(a - spread) * len, L.y - 2 + Math.sin(a - spread) * 0.35 * len - 26);
  ctx.lineTo(L.x + Math.cos(a + spread) * len, L.y - 2 + Math.sin(a + spread) * 0.35 * len + 26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
