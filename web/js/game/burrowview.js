// What is seen through the burrow's round window and its open door (prototype "burrow"; the pieces are PixelLab's, game-art/burrow/view_*,
// laid there by tools/game_art/burrow_cut.py): the sky of the hour, a sun or a moon, a far wood, the meadow with its trees, and the weather
// the village has just now. habitat.js draws the room over it. The night's shade falls on it with the room's own light.
import { GLASS } from "./burrow.js";

export const VIEW_FILES = Object.fromEntries(["view_far", "view_near", "view_near_snow", "sky_sun_small", "sky_moon_small", "sky_stars", "rain", "snowfall"].map((id) => [`b_${id}`, `burrow/${id}.png`]));
const PANE = [Math.floor(GLASS.x - GLASS.r) - 1, Math.floor(GLASS.y - GLASS.r) - 1, Math.ceil(2 * GLASS.r) + 3, Math.ceil(2 * GLASS.r) + 3];
const DOOR = [236, 54, 28, 46];
const SPOTS = { pane: { far: [66, 24], near: [12, 14] }, door: { far: [96, 40], near: [166, 30] } };

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const SKY = [[0, "#323353", "#484a77"], [5, "#323353", "#484a77"], [6.5, "#4d65b4", "#fbb954"], [8, "#4d9be6", "#c7dcd0"], [16.5, "#4d9be6", "#c7dcd0"], [18.5, "#4d65b4", "#f79617"], [20, "#323353", "#484a77"], [24, "#323353", "#484a77"]];
/** The sky at `hour`: [top, bottom], each [r, g, b]; greyer in the rain. */
export function skyAt(hour, rain = false) {
  const h = ((hour % 24) + 24) % 24; let i = 0;
  while (i < SKY.length - 2 && h >= SKY[i + 1][0]) i++;
  const [h0, ...a] = SKY[i], [h1, ...b] = SKY[i + 1], t = (h - h0) / (h1 - h0);
  return [0, 1].map((k) => { const p = hex(a[k]), q = hex(b[k]); return p.map((v, n) => { const c = v + (q[n] - v) * t; return Math.round(rain ? c * 0.55 + [127, 112, 138][n] * 0.35 : c); }); });
}
/** Where the sun or the moon stands: on the free sky left of the bar, rising out of the wood and sinking into it. `arc`: 0 to 1 of its way. */
export const orbAt = (arc) => [Math.round(127 + arc * 12), Math.round(53 - Math.sin(Math.max(0, Math.min(1, arc)) * Math.PI) * 16)];
/** How far a falling tile has come at `now`, in whole px of its 48. */
export const fallAt = (now, kind) => { const d = kind === "rain" ? now * 0.11 : now * 0.013, mod = (v) => ((Math.round(v) % 48) + 48) % 48; return kind === "rain" ? [mod((-d * 2) / 3), mod(d)] : [mod(Math.sin(now / 1900) * 4), mod(d)]; };

const tints = new Map();
function tinted(im, key, colour) { // (a layer in another light: made once)
  let c = tints.get(key);
  if (c && c.of === im) return c.c;
  c = { of: im, c: document.createElement("canvas") }; c.c.width = im.width; c.c.height = im.height;
  const g = c.c.getContext("2d"); g.drawImage(im, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = colour; g.fillRect(0, 0, im.width, im.height);
  tints.set(key, c); return c.c;
}

/** Draw it. `o`: { hour, now, night, arc, rain, snow, fall (how thickly it snows, 0 to 1), lean (-1 to 1: where the creature stands, the view shifts a little against it), door (is it open?), calm }. */
export function burrowView(ctx, art, o) {
  for (const [part, box] of [["pane", PANE], ["door", DOOR]]) {
    if (part === "door" && !o.door) continue;
    const [x, y, w, h] = box, at = SPOTS[part], lean = o.calm || part === "door" ? 0 : o.lean || 0;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const [top, low] = skyAt(o.hour, o.rain), sky = ctx.createLinearGradient(0, y, 0, y + h * 0.7);
    sky.addColorStop(0, `rgb(${top})`); sky.addColorStop(1, `rgb(${low})`); ctx.fillStyle = sky; ctx.fillRect(x, y, w, h);
    if (part === "pane" && !o.rain) {
      if (o.night && art.b_sky_stars) ctx.drawImage(art.b_sky_stars, 136, 33);
      const orb = o.night ? art.b_sky_moon_small : art.b_sky_sun_small;
      if (orb) ctx.drawImage(orb, ...orbAt(o.arc));
    }
    const far = art.b_view_far, near = o.snow ? art.b_view_near_snow : art.b_view_near;
    if (far) ctx.drawImage(o.snow ? tinted(far, "far-snow", "rgba(199, 220, 238, 0.62)") : o.rain ? tinted(far, "far-rain", "rgba(98, 85, 101, 0.4)") : far, at.far[0] - Math.round(lean * 2), at.far[1]);
    if (near) ctx.drawImage(o.rain ? tinted(near, "near-rain", "rgba(46, 34, 47, 0.32)") : near, at.near[0] - Math.round(lean * 5), at.near[1]);
    const drops = o.rain ? art.b_rain : o.snow && o.fall > 0 ? art.b_snowfall : null;
    if (drops) {
      const [dx, dy] = fallAt(o.calm ? 0 : o.now, o.rain ? "rain" : "snow");
      ctx.globalAlpha = o.rain ? 0.5 : Math.min(1, 0.5 + o.fall * 0.5);
      for (let q = y - 48 + dy; q < y + h; q += 48) for (let p = x - 48 + dx; p < x + w; p += 48) ctx.drawImage(drops, 0, 0, 48, 48, p, q, 48, 48);
    }
    ctx.restore();
  }
}
