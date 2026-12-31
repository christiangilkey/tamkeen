// Drawing the time of year's theme (theme.js: which one is on, and what it brings) over the game's outdoor places, for
// habitat.js: the falling snow, and the snowman by the cottage. The snow lying on the ground is the map itself
// (snowmap.js). Every picture is hand-drawn in Aseprite (game/art-src/festival/); the code only places them.

import { steadyAt } from "./mufflewalk.js";
import { calm } from "./daylight-ui.js";
import { POSE } from "./muffles.js";
import { snowOf } from "./snowmap.js";
import { fightAt } from "./snowfight.js";
import { PIECES } from "./theme.js";

const hashOf = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };

/** The snow's two depths, each per 320 x 144 of scene at its heaviest: `n` flakes, `vy` how fast they fall (px a second)
 * and how much more the quickest do, `sway` how far they drift, `par` how the depth slides as the camera pans. */
export const SNOW_DEPTHS = {
  back: { n: 90, vy: [9, 6], sway: 4, par: 0.85, a: 0.75, big: 0 },     // (behind the buildings and everyone: small, slow)
  front: { n: 96, vy: [15, 12], sway: 7, par: 1.12, a: 0.95, big: 0.62 }, // (over it all: most of them larger)
};
const DAY_FLAKE = [255, 255, 255], NIGHT_FLAKE = [176, 190, 232], LAMP_FLAKE = [255, 226, 176];
const DAY_SHADE = "rgba(74, 100, 164, 0.75)"; // (the edge under a flake, lower right: without it white snow falling over white snow isn't seen)
/** The snow falling at one depth over a rectangle of the scene (`x` is also how far the view has panned). `amount`:
 * theme.js snowfall; `dark` (0..1) dims the flakes with the night; those near one of `lights` ([x, y, r, strength]) catch
 * its warm light. Nothing falls with "reduce motion". */
export function snowFlakes(ctx, x, y, w, h, now, { depth = "front", amount = 1, dark = 0, lights = [] } = {}) {
  if (calm()) return;
  const L = SNOW_DEPTHS[depth], t = now / 1000, all = flakesOf(depth);
  const n = Math.min(all.length, Math.round(L.n * amount * (w * h) / (320 * 144))), spanX = w + 16, spanY = h + 8;
  const base = DAY_FLAKE.map((c, k) => Math.round(c + (NIGHT_FLAKE[k] - c) * dark)), warmed = [];
  const near = lights.filter(([lx, , r]) => lx + r * 1.3 > x && lx - r * 1.3 < x + w); // (only the lamps in view)
  // Every flake of one colour is one shape, filled once: many small fills, each with its colour, are what a slow phone
  // feels. The shades first, then the flakes over them, then those a lamp warms, each in its own warmth.
  const shade = new Path2D(), plain = new Path2D(), shaded = dark < 0.6;
  for (let i = 0; i < n; i++) {
    const f = all[i];
    const fx = f.x * spanX - x * L.par + t * 3 + Math.sin(t * f.rate + i * 1.7) * L.sway;
    const px = Math.round((x - 8 + ((fx % spanX) + spanX) % spanX) * 3) / 3; // (a third of a pixel at a time: the finest step the scene shows)
    const py = Math.round((y - 6 + (f.y * spanY + t * f.vy) % spanY) * 3) / 3;
    let warm = 0;
    for (const [lx, ly, r, s] of near) {
      const R = r * 1.3, dx = px - lx, dy = py - ly, d2 = dx * dx + dy * dy;
      if (d2 < R * R) warm = Math.max(warm, Math.min(1, s * 1.8) * (1 - Math.sqrt(d2) / R));
    }
    if (warm > 0.02) { warmed.push(warm, f.kind, px, py); continue; }
    if (shaded) {
      if (f.kind === 2) { shade.rect(px, py + 1, 2, 1); shade.rect(px, py + 2, 1, 1); } else if (f.kind) shade.rect(px + 1, py + 1, 2, 2); else shade.rect(px, py + 1, 1, 1);
    }
    flake(plain, f.kind, px, py);
  }
  ctx.save();
  ctx.globalAlpha *= L.a;
  if (shaded) { ctx.fillStyle = DAY_SHADE; ctx.fill(shade); }
  ctx.fillStyle = `rgb(${base.join(",")})`;
  ctx.fill(plain);
  for (let i = 0; i < warmed.length; i += 4) {
    const one = new Path2D();
    flake(one, warmed[i + 1], warmed[i + 2], warmed[i + 3]);
    ctx.fillStyle = `rgb(${base.map((c, k) => Math.round(c + (LAMP_FLAKE[k] - c) * warmed[i])).join(",")})`;
    ctx.fill(one);
  }
  ctx.restore();
}
/** A flake's shape into `path`: a little star (2), a square of four (1) or one pixel (0). */
function flake(path, kind, px, py) {
  if (kind === 2) { path.rect(px - 1, py, 3, 1); path.rect(px, py - 1, 1, 1); path.rect(px, py + 1, 1, 1); } else if (kind) path.rect(px, py, 2, 2); else path.rect(px, py, 1, 1);
}
/** What never changes about each flake of a depth (where it starts, its speed, its sway, its shape), worked out once. */
const flakes = {};
function flakesOf(depth) {
  if (flakes[depth]) return flakes[depth];
  const L = SNOW_DEPTHS[depth], seed = depth === "back" ? 20 : 40;
  return (flakes[depth] = Array.from({ length: L.n * 2 }, (_, i) => {
    const k = hashOf(i, seed + 5);
    return { x: hashOf(i, seed + 2), y: hashOf(i, seed + 4), vy: L.vy[0] + hashOf(i, seed + 1) * L.vy[1], rate: 0.5 + hashOf(i, seed + 3) * 0.5, kind: k < L.big * 0.35 ? 2 : k < L.big ? 1 : 0 };
  }));
}

/** A sprite with its snow laid on it (snowmap.js SNOW_ART), put together once and kept. `get(file)`: a picture by its path,
 * or null while it loads. With no snow drawn for it, or until that has come, the sprite as it is. */
const snowy = new Map(); // file -> {base, pic}
export function snowSprite(file, base, get) {
  const over = snowOf(file);
  if (!over || !base) return base;
  const got = snowy.get(file);
  if (got && got.base === base) return got.pic;
  const snow = get(over);
  if (!snow) return base;
  const pic = document.createElement("canvas");
  pic.width = base.width; pic.height = base.height;
  const g = pic.getContext("2d");
  g.drawImage(base, 0, 0);
  for (let x = 0; x < base.width; x += snow.width) g.drawImage(snow, x, 0);
  snowy.set(file, { base, pic });
  return pic;
}

/** The windows of the cottage and the tavern in winter: lit from inside after dark (the pale panes of their house walls,
 * battle/terrain/house_wall.png: 6 x 6 px each, by their top left), behind whoever stands in front. */
export const PANES = [19, 67, 83, 531, 579, 595].map((x) => ({ x, y: 58 }));
const PANE_FOOT = 64; // (the row their walls stand on)
/** The panes' warm light (`out`: as snowScene's), as far up as the night is (`share`, 0 to 1). */
export function paneScene(out, { ctx, share, only = null }) {
  if (!(share > 0)) return;
  out.push({ y: PANE_FOOT - 0.5, draw: () => {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, share * 1.5);
    for (const p of PANES) {
      if (only && !only(p)) continue;
      ctx.fillStyle = "#ffcf74"; ctx.fillRect(p.x, p.y, 6, 6);
      ctx.fillStyle = "#fff0b8"; ctx.fillRect(p.x + 1, p.y + 1, 3, 3);
      ctx.fillStyle = "#e8963c"; ctx.fillRect(p.x, p.y + 5, 6, 1);
    }
    ctx.restore();
  } });
}
/** The same windows as lights for the night (habitat.js nightLights): [x, y, radius, strength, the snow they shine on]. */
export const paneLights = () => PANES.map((p) => [p.x + 3, p.y + 3, 14, 0.5, PANE_FOOT + 3]);

/** The snowman by the cottage's front wall (game-art/festival/snowman.png, 16 x 24): the middle of its foot. */
export const SNOWMAN = { id: "snowman", x: 35, y: 78 };
/** The Christmas tree at the market square's right edge, between the baker's stall and the tavern (festival/xmas_tree.png:
 * three frames of 48 x 80: plain, then each set of bulbs lit): the middle of its foot. `clear`: how far right a villager's
 * walk past the tavern starts while it stands (habitat.js folkTick). */
export const XMAS_TREE = { id: "xmas_tree", x: 515, y: 86, w: 48, h: 80, stand: 46, clear: 550 };
const TREE = "festival/xmas_tree.png", TWINKLE_MS = 1200;
/** Does the tree stand these days (`theme`: theme.js themeNow)? */
export const treeUp = (theme) => !!theme && theme.christmas && PIECES.has(TREE);
/** Which of its frames shows: the two sets of bulbs take turns; with "reduce motion" the first set stays lit. */
export const treeFrame = (now, still) => (still ? 1 : 1 + (Math.floor(now / TWINKLE_MS) % 2));
/** The tree (`out`: as snowScene's). */
export function treeScene(out, { ctx, img, now }) {
  const pic = img(TREE), T = XMAS_TREE;
  if (pic) out.push({ y: T.y, draw: () => {
    ctx.save(); ctx.fillStyle = "rgba(46, 34, 47, .28)"; // (its shadow on the snow, under its presents)
    ctx.fillRect(T.x - 16, T.y - 2, 32, 3); ctx.fillRect(T.x - 13, T.y - 3, 26, 5); ctx.restore();
    ctx.drawImage(pic, treeFrame(now, calm()) * T.w, 0, T.w, T.h, T.x - T.w / 2, T.y - T.h - 1, T.w, T.h);
  } });
}
/** The bulbs lit in each frame: where they are in the picture, and their colour. */
const RED = [255, 120, 120], GOLD = [255, 214, 130], BLUE = [130, 205, 255];
export const BULBS = { 1: [[17, 21, RED], [12, 34, GOLD], [17, 48, GOLD], [17, 63, RED]], 2: [[30, 21, BLUE], [35, 36, RED], [6, 61, BLUE], [39, 65, BLUE]] };
/** Its lights for the night (habitat.js nightLights): the star, the glow over the snow round it, and each bulb lit now. */
export const treeLights = (now = 0, still = false) => {
  const T = XMAS_TREE, x0 = T.x - T.w / 2, y0 = T.y - T.h - 1;
  return [[T.x, y0 + 4, 13, 0.6], [T.x, T.y - 36, 32, 0.3, T.y], ...BULBS[treeFrame(now, still)].map(([x, y, c]) => [x0 + x, y0 + y, 7, 0.8, undefined, c])];
};

/** The villagers in a Santa hat on the Christmas days (festival/muffle_santa_hat.png: a hat for each of the 17 frames of a
 * villager's strip, muffles.js POSE, laid over that frame). Some, not all: the bare-hooded, full-size ones. Never over a
 * hat, a hair ribbon or the baker's cap, nor on the children, whose heads are smaller. */
export const HATTED = new Set(["tailor", "barkeep", "villager1", "diner2", "cook"]);
const VILLAGER_HAT = "festival/muffle_santa_hat.png";
/** The picture of the hats if the villager `id` wears one these days, or null (`theme`: theme.js themeNow). */
export const villagerHat = (id, theme, img) => (theme && theme.christmas && HATTED.has(id) && PIECES.has(VILLAGER_HAT) ? img(VILLAGER_HAT) : null);

/** The snowball fight on the open snow below the tavern (snowfight.js), once its ball is drawn (festival/snowball.png: the
 * ball, then its burst's frames, square, side by side). `camX`: the window's left edge, unrounded; `k`: the Muffles' size here; `shadow`: the one under them;
 * `view`: the scene's left and right edge (nothing is drawn while the fight is out of sight). */
const BALL = "festival/snowball.png";
const fightPlaces = new Map(); // id -> where it was drawn last (mufflewalk.js steadyAt)
export function fightScene(out, { ctx, img, now, k, shadow, view, camX = view[0] }) {
  if (!PIECES.has(BALL) || view[1] < 500 || view[0] > 680) return;
  const pic = img(BALL);
  if (!pic) return;
  const s = pic.height, bursts = Math.max(1, Math.floor(pic.width / s) - 1), still = calm();
  const { folk, ball, burst } = fightAt(now, still);
  for (const f of folk) {
    if (!fightPlaces.has(f.id)) fightPlaces.set(f.id, {});
    const on = steadyAt(fightPlaces.get(f.id), f.at.x, f.at.y, { x: camX, y: 0, at: { x: view[0], y: 0 } }, f.pose === "walk"); // (still in the window while that glides)
    if (f.pose === "walk") Object.assign(f, on);
    const strip = img(`muffle/${f.id}.png`);
    if (!strip) continue;
    const frame = f.pose === "walk" ? [POSE.sideWalk[0], POSE.side, POSE.sideWalk[1], POSE.side][Math.floor(f.gone / 4) % 4] : f.pose === "windup" ? POSE.dance[1] : f.pose === "laugh" ? POSE.dance[0] : f.pose === "side" ? POSE.side : POSE.front;
    out.push({ y: f.y, draw: () => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.scale(k * f.dir, k);
      if (shadow) ctx.drawImage(shadow, -Math.round(shadow.width / 2), -Math.floor(shadow.height / 2));
      // (ducking: its feet stay, the rest sinks behind them)
      const low = f.squash ? 9 : 0, breath = f.pose === "stand" && !still ? Math.floor(now / 520 + f.x) % 2 : 0;
      if (low) ctx.drawImage(strip, frame * 40, 0, 40, 36 - low, -20, -37 + low, 40, 36 - low);
      else ctx.drawImage(strip, frame * 40, 0, 40, 40, -20, -37 - breath - f.dy, 40, 40);
      ctx.restore();
      if (f.hand) ctx.drawImage(pic, 0, 0, s, s, f.x - f.dir * 5 - Math.round(s / 2), f.y - 19 - Math.round(s / 2), s, s);
    } });
  }
  if (ball) out.push({ y: ball.y + 1, draw: () => {
    ctx.fillStyle = "rgba(60, 74, 120, 0.3)"; ctx.fillRect(ball.x - 1, ball.y, 3, 1); // (its shadow on the snow)
    ctx.drawImage(pic, 0, 0, s, s, ball.x - Math.round(s / 2), ball.y - ball.up - Math.round(s / 2), s, s);
  } });
  if (burst) out.push({ y: burst.y + 1, draw: () => ctx.drawImage(pic, (1 + Math.min(bursts - 1, Math.floor(burst.k * bursts))) * s, 0, s, s, burst.x - Math.round(s / 2), burst.y - burst.up - Math.round(s / 2), s, s) });
}

/** The snowman by the cottage's gate (`out`: habitat.js's list of standing things, drawn by their feet). */
/** What the snow brings that stands in the yard (`out`: habitat.js's standing things, sorted by their feet). */
export function snowScene(out, { ctx, img }) {
  const man = img("festival/snowman.png");
  if (man) out.push({ y: SNOWMAN.y, draw: () => ctx.drawImage(man, SNOWMAN.x - Math.round(man.width / 2), SNOWMAN.y - man.height + 1) });
}
