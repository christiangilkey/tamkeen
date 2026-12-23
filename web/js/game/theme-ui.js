// Drawing the time of year's theme (theme.js: which one is on, and what it brings) over the game's outdoor places, for
// habitat.js: the falling snow, and the snowman by the cottage. The snow lying on the ground is the map itself
// (theme.js snowMap). Every picture is hand-drawn in Aseprite (game/art-src/festival/); the code only places them.

import { calm } from "./daylight-ui.js";

const hashOf = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };

/** The snow's two depths, each per 320 x 144 of scene at its heaviest: `n` flakes, `vy` how fast they fall (px a second)
 * and how much more the quickest do, `sway` how far they drift, `par` how the depth slides as the camera pans. */
export const SNOW_DEPTHS = {
  back: { n: 90, vy: [9, 6], sway: 4, par: 0.85, a: 0.75, big: 0 },     // (behind the buildings and everyone: small, slow)
  front: { n: 96, vy: [15, 12], sway: 7, par: 1.12, a: 0.95, big: 0.34 }, // (over it all: some of them larger)
};
const DAY_FLAKE = [255, 255, 255], NIGHT_FLAKE = [176, 190, 232], LAMP_FLAKE = [255, 226, 176];
const DAY_SHADE = "rgba(92, 120, 180, 0.7)"; // (the edge under a flake, lower right: without it white snow falling over white snow isn't seen)
/** The snow falling at one depth over a rectangle of the scene (`x` is also how far the view has panned). `amount`:
 * theme.js snowfall; `dark` (0..1) dims the flakes with the night; those near one of `lights` ([x, y, r, strength]) catch
 * its warm light. Nothing falls with "reduce motion". */
export function snowFlakes(ctx, x, y, w, h, now, { depth = "front", amount = 1, dark = 0, lights = [] } = {}) {
  if (calm()) return;
  const L = SNOW_DEPTHS[depth], seed = depth === "back" ? 20 : 40, t = now / 1000;
  const n = Math.round(L.n * amount * (w * h) / (320 * 144)), spanX = w + 16, spanY = h + 8;
  const base = DAY_FLAKE.map((c, k) => Math.round(c + (NIGHT_FLAKE[k] - c) * dark)), plain = `rgb(${base.join(",")})`;
  ctx.save();
  ctx.globalAlpha *= L.a;
  for (let i = 0; i < n; i++) {
    const vy = L.vy[0] + hashOf(i, seed + 1) * L.vy[1];
    const fx = hashOf(i, seed + 2) * spanX - x * L.par + t * 3 + Math.sin(t * (0.5 + hashOf(i, seed + 3) * 0.5) + i * 1.7) * L.sway;
    const px = Math.round((x - 8 + ((fx % spanX) + spanX) % spanX) * 3) / 3; // (a third of a pixel at a time: the finest step the scene shows)
    const py = Math.round((y - 6 + (hashOf(i, seed + 4) * spanY + t * vy) % spanY) * 3) / 3;
    let warm = 0;
    for (const [lx, ly, r, s] of lights) { const d = Math.hypot(px - lx, py - ly); if (d < r * 1.3) warm = Math.max(warm, Math.min(1, s * 1.8) * (1 - d / (r * 1.3))); }
    ctx.fillStyle = warm > 0.02 ? `rgb(${base.map((c, k) => Math.round(c + (LAMP_FLAKE[k] - c) * warm)).join(",")})` : plain;
    const kind = hashOf(i, seed + 5);
    if (dark < 0.6 && !(warm > 0.02)) {
      const own = ctx.fillStyle;
      ctx.fillStyle = DAY_SHADE;
      if (kind < L.big * 0.35) { ctx.fillRect(px, py + 1, 2, 1); ctx.fillRect(px, py + 2, 1, 1); } else if (kind < L.big) { ctx.fillRect(px + 1, py + 1, 2, 2); } else ctx.fillRect(px, py + 1, 1, 1);
      ctx.fillStyle = own;
    }
    if (kind < L.big * 0.35) { ctx.fillRect(px - 1, py, 3, 1); ctx.fillRect(px, py - 1, 1, 3); } // (a little star of a flake)
    else if (kind < L.big) ctx.fillRect(px, py, 2, 2);
    else ctx.fillRect(px, py, 1, 1);
  }
  ctx.restore();
}

/** The snowman by the cottage's front wall (game-art/festival/snowman.png, 16 x 24): the middle of its foot. */
export const SNOWMAN = { id: "snowman", x: 28, y: 78 };
/** What the snow brings that stands in the yard (`out`: habitat.js's standing things, sorted by their feet). */
export function snowScene(out, { ctx, img }) {
  const man = img("festival/snowman.png");
  if (man) out.push({ y: SNOWMAN.y, draw: () => ctx.drawImage(man, SNOWMAN.x - Math.round(man.width / 2), SNOWMAN.y - man.height + 1) });
}
