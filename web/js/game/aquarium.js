// An aquarium, alive: the fish kept in it swim back and forth in a little tank of water. Shown on the Basket screen
// (yours), in a friend's box (theirs, after remote.js has checked it) and, very small, standing in the habitat.
// Drawing only: which fish are in it is fishing.js (state.fishing.tank).

import { SPRITE, fishSprite } from "./fishart.js";
import { fishById, pondById } from "./fishdata.js";
import { feature } from "../prototype.js";
import { loadImage, sceneGate } from "./render.js";
import { calm } from "./daylight-ui.js";

const WATER = ["#0b2440", "#0f3558", "#3fb6d8"]; // deep, middle, the surface line
const SAND = ["#8a7350", "#6b5638"];

// The tank redrawn to game/ART-STYLE.md (prototype "aquarium_art"; the owner, 2026-11-29: "Needs to be remade too"):
// hand-drawn pieces laid out at any size (game-art/fish/aq_*.png, from game/art-src/fish/aq_*.aseprite, planned in
// game/art-src/fish/plans/aquarium_parts.py): the sandy floor, a heap of rocks, two kelps and a clump of sea grass, each
// plant outlined and swaying smoothly in 12 frames. The water is drawn here, by code (the owner, of the textured water
// first drawn: "The water in the new aquarium is really bad ... Just have it animated. It should be smooth"): a clean
// gradient, a soft net of light (caustics) moving over it, three faint light shafts and a shimmering surface line.
// Everything in the water turns in whole turns of LOOP, so it loops with no seam; with "reduce motion" all of it, the
// plants too, holds still.
const PARTS = ["aq_floor", "aq_kelp", "aq_grass", "aq_rocks"];
let parts = null; // name -> its picture, once loaded
function loadParts() {
  if (!parts) {
    parts = {};
    for (const n of PARTS) Promise.resolve(loadImage(`fish/${n}.png`)).then((img) => { if (img) parts[n] = img; });
  }
  return parts;
}
const LOOP = 12000; // ms
const WATER_STOPS = [[0, [44, 134, 176]], [0.25, [33, 103, 154]], [0.6, [24, 75, 128]], [1, [16, 50, 94]]]; // top to bottom
const LIGHT = [191, 238, 240], LINE = [127, 214, 230], GLINT = [240, 255, 248], LIP = [95, 188, 214];
const SHAFTS = [[0.18, 7, 0.55], [0.52, 10, 0.45], [0.83, 6, 0.5]]; // where along the top, how wide, how bright
const KELP = [18, 34], GRASS = [18, 15], PLANT_FRAMES = 12;

/** The water's own canvas for a tank `w` x `h` (one per tank on the page: they can be different sizes). */
function waterFor(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  const img = g.createImageData(w, h);
  const n = h - 6, base = new Float32Array(h * 3); // the gradient, row by row, to just under the sand's top
  for (let y = 0; y < h; y++) {
    const t = Math.min(y, n - 1) / Math.max(1, n - 1);
    let k = 0;
    while (k < WATER_STOPS.length - 2 && t > WATER_STOPS[k + 1][0]) k++;
    const [a, ca] = WATER_STOPS[k], [b, cb] = WATER_STOPS[k + 1], m = (t - a) / (b - a);
    for (let i = 0; i < 3; i++) base[y * 3 + i] = ca[i] * (1 - m) + cb[i] * m;
  }
  return { c, g, img, base, w, h, at: -1 };
}

/** Paint the water for time `now` into its canvas (at most 30 times a second; once only with reduce motion). */
function paintWater(wt, now) {
  const still = calm();
  if (still ? wt.at === 0 : wt.at >= 0 && now - wt.at < 33) return;
  wt.at = still ? 0 : now;
  const { w, h, base, img } = wt, d = img.data, floor = h - 12;
  const T = still ? 0 : (2 * Math.PI * (now % LOOP)) / LOOP;
  const sx = new Float32Array(w);
  for (let x = 0; x < w; x++) sx[x] = 0.5 + 0.5 * Math.sin(x * 0.31 - 3 * T) * Math.sin(x * 0.13 + 2 * T);
  const glow = SHAFTS.map((_, k) => 0.6 + 0.4 * Math.sin(2 * T + k * 1.7));
  const sway = SHAFTS.map((_, k) => 3 * Math.sin(T * (k + 1) + k * 2));
  for (let y = 0; y < h; y++) {
    const depth = Math.max(0, Math.min(1, 1 - y / (floor + 2)));
    const net = 0.03 + 0.3 * depth ** 2.2, shaft = 0.16 * depth ** 1.2;
    const cx = SHAFTS.map(([x0], k) => x0 * w + y * 0.45 + sway[k]);
    const r0 = base[y * 3], g0 = base[y * 3 + 1], b0 = base[y * 3 + 2];
    const wy1 = Math.sin(y * 0.09 - 2 * T);
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      let r, g, b;
      if (y === 0) { // the surface line, glinting along
        const s = sx[x] * 0.7;
        r = LINE[0] * (1 - s) + GLINT[0] * s; g = LINE[1] * (1 - s) + GLINT[1] * s; b = LINE[2] * (1 - s) + GLINT[2] * s;
      } else {
        const u = x * 0.13 + 1.3 * Math.sin(y * 0.21 + x * 0.05 + T) + 0.6 * wy1;
        const v = y * 0.2 - x * 0.03 + 1.3 * Math.sin(x * 0.17 - y * 0.06 - T) + 0.6 * Math.sin(x * 0.07 + 3 * T);
        const line = Math.min(Math.abs(Math.sin(u)), Math.abs(Math.sin(v)));
        let a = Math.max(0, 1 - line / 0.26) ** 1.8 * net;
        let sh = 0;
        for (let k = 0; k < 3; k++) sh += Math.max(0, 1 - Math.abs(x - cx[k]) / SHAFTS[k][1]) ** 2 * SHAFTS[k][2] * glow[k];
        a += sh * shaft;
        r = r0 * (1 - a) + LIGHT[0] * a; g = g0 * (1 - a) + LIGHT[1] * a; b = b0 * (1 - a) + LIGHT[2] * a;
        if (y === 1) { // the lit water just under it
          const l = 0.45 * (0.7 + 0.3 * sx[x]);
          r = r * 0.55 + LIP[0] * l; g = g * 0.55 + LIP[1] * l; b = b * 0.55 + LIP[2] * l;
        }
      }
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
    }
  }
  wt.g.putImageData(img, 0, 0);
}

/** The tank's water, floor and plants, `w` x `h`. */
function drawTank(ctx, w, h, now, a, wt) {
  paintWater(wt, now);
  ctx.drawImage(wt.c, 0, 0);
  const f = calm() ? 0 : Math.floor(now / 250) % PLANT_FRAMES;
  for (let x = 0; x < w; x += 64) ctx.drawImage(a.aq_floor, x, h - 12);
  ctx.drawImage(a.aq_rocks, 4, h - 18);
  const kelp = (k, x, y) => ctx.drawImage(a.aq_kelp, k * KELP[0], 0, KELP[0], KELP[1], x, y, KELP[0], KELP[1]);
  kelp(f, w - 25, h - 38);
  kelp((f + PLANT_FRAMES / 2) % PLANT_FRAMES, w - 37, h - 36);
  ctx.drawImage(a.aq_grass, f * GRASS[0], 0, GRASS[0], GRASS[1], Math.round(w * 0.45) - 1, h - 18, GRASS[0], GRASS[1]);
}

/** A number 0..1 from two whole numbers (the same every time), to place things without Math.random. */
const scatter = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

/**
 * A tank with `fish` ([{sp, t, cm}], at most a handful) swimming in it: a canvas element `w` x `h` pixels of art,
 * shown `scale` times that size. It animates while it is on the page and stops by itself once it has left.
 */
export function aquariumView(fish, { w = 160, h = 64, scale = 2 } = {}) {
  const c = document.createElement("canvas");
  c.className = "aq-view";
  c.width = w;
  c.height = h;
  c.style.width = `${w * scale}px`;
  c.style.maxWidth = "100%";
  c.style.aspectRatio = `${w} / ${h}`;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const list = (Array.isArray(fish) ? fish : []).map((f, i) => ({
    f, sprite: null, x: 8 + scatter(i, 1) * (w - SPRITE[0] - 16), y: 8 + scatter(i, 2) * (h - SPRITE[1] - 22),
    dir: scatter(i, 3) < 0.5 ? -1 : 1, speed: 5 + scatter(i, 4) * 8, phase: scatter(i, 5) * 6, pause: 0,
  }));
  for (const s of list) fishSprite(s.f.sp, s.f.t).then((img) => { s.sprite = img; });
  // A pond guardian stands out: a soft light round it in its pond's colour, and little lights that follow it.
  if (feature("fish_guardians")) for (const s of list) { const k = fishById(s.f.sp); if (k && k.guardian) s.glow = pondById(k.pond).water[3]; }
  const art = feature("aquarium_art") ? loadParts() : null;
  const water = art ? waterFor(w, h) : null;
  let seen = false;
  let last = performance.now();
  // (shown only once its pieces and its fish are in, so it never opens as a bare tank with fish popping in: sceneGate)
  const gate = sceneGate(c);
  function frame(now) {
    if (!c.isConnected) { if (seen) return; } else seen = true;
    requestAnimationFrame(frame);
    gate.begin("tank", now);
    if ((art && !PARTS.every((n) => art[n])) || list.some((s) => !s.sprite)) gate.miss();
    try { drawFrame(now); } finally { gate.end(now); }
  }
  function drawFrame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (art && PARTS.every((n) => art[n])) drawTank(ctx, w, h, now, art, water);
    else { // (the old look: flat water, a lighter line at the surface, sand, two plants; also while the pieces load)
      ctx.fillStyle = WATER[1];
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = WATER[0];
      ctx.fillRect(0, Math.round(h * 0.55), w, h);
      for (let x = 0; x < w; x += 2) ctx.fillRect(x + (Math.round(h * 0.55) & 1), Math.round(h * 0.55) - 1, 1, 1);
      ctx.fillStyle = WATER[2];
      ctx.fillRect(0, 0, w, 1);
      ctx.fillStyle = SAND[0];
      ctx.fillRect(0, h - 5, w, 5);
      ctx.fillStyle = SAND[1];
      for (let x = 1; x < w; x += 5) ctx.fillRect(x + Math.round(scatter(x, 9) * 3), h - 4 + Math.round(scatter(x, 8) * 2), 2, 1);
      for (const [px, tall, colour] of [[12, 16, "#2f9e6a"], [w - 20, 22, "#3fbf7a"], [Math.round(w * 0.45), 10, "#2f9e6a"]]) {
        ctx.fillStyle = colour;
        for (let i = 0; i < tall; i++) ctx.fillRect(px + Math.round(Math.sin(now / 900 + i * 0.5 + px) * 1.2), h - 6 - i, 2, 1);
      }
    }
    // bubbles
    ctx.fillStyle = "rgba(200, 240, 255, .5)";
    for (let i = 0; i < 5; i++) {
      const rise = ((now / (26 + i * 7) + i * 97) % (h - 8));
      ctx.fillRect(Math.round(20 + scatter(i, 7) * (w - 40) + Math.sin(now / 400 + i) * 1.5), Math.round(h - 8 - rise), 1, 1);
    }
    for (const s of list) {
      if (s.pause > 0) s.pause -= dt;
      else {
        s.x += s.dir * s.speed * dt;
        if (s.x < 3) { s.x = 3; s.dir = 1; s.pause = 0.3; }
        if (s.x > w - SPRITE[0] - 3) { s.x = w - SPRITE[0] - 3; s.dir = -1; s.pause = 0.3; }
        if (scatter(Math.floor(now / 3000), s.phase) < 0.002) s.dir = -s.dir;
      }
      if (!s.sprite) continue;
      const y = Math.round(s.y + Math.sin(now / 700 + s.phase) * 2);
      if (s.glow) {
        const cx = Math.round(s.x) + SPRITE[0] / 2, cy = y + SPRITE[1] / 2;
        ctx.fillStyle = s.glow;
        for (const [rx, ry, a] of [[17, 12, 0.1], [14, 10, 0.12], [11, 8, 0.14]]) {
          ctx.globalAlpha = a * (0.75 + 0.25 * Math.sin(now / 450 + s.phase));
          for (let dy = -ry; dy <= ry; dy++) {
            const half = Math.round(rx * Math.sqrt(1 - (dy / ry) ** 2));
            ctx.fillRect(Math.round(cx - half), Math.round(cy + dy), half * 2, 1);
          }
        }
        for (let i = 0; i < 5; i++) {
          const a = now / 600 + i * 1.26 + s.phase;
          ctx.globalAlpha = 0.5 + 0.5 * Math.sin(now / 150 + i * 2);
          ctx.fillRect(Math.round(cx + Math.cos(a) * 16), Math.round(cy + Math.sin(a * 1.3) * 10), 1, 1);
        }
        ctx.globalAlpha = 1;
      }
      ctx.save();
      ctx.translate(Math.round(s.x) + (s.dir < 0 ? SPRITE[0] : 0), y);
      if (s.dir < 0) ctx.scale(-1, 1);
      ctx.drawImage(s.sprite, 0, 0);
      ctx.restore();
    }
  }
  requestAnimationFrame(frame);
  return c;
}

/**
 * The tiny fish in the habitat's tank: draws up to six of `fish` as little shapes in their tier's colour inside the
 * glass at (x, y), `w` x `h` scene pixels (the tank's own picture is drawn first by whoever calls this).
 */
export function drawTinyFish(ctx, fish, colours, x, y, w, h, now) {
  (Array.isArray(fish) ? fish : []).slice(0, 6).forEach((f, i) => {
    const span = w - 5;
    const t = (now / (900 + i * 170) + scatter(i, 1) * 10) % 2;
    const go = t < 1 ? t : 2 - t;                    // back and forth
    const fx = Math.round(x + go * span);
    const fy = Math.round(y + 1 + scatter(i, 2) * (h - 4) + Math.sin(now / 600 + i) * 0.6);
    const right = t < 1;
    ctx.fillStyle = colours[f.t] || "#c9ced8";
    ctx.fillRect(fx + (right ? 1 : 0), fy, 3, 2);
    ctx.fillRect(fx + (right ? 0 : 3), fy, 1, 1);    // its tail
    ctx.fillRect(fx + (right ? 0 : 3), fy + 1, 1, 1);
  });
}
