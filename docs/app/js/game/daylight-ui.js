// Drawing the village's day, night and weather (the rules: daylight.js) on a canvas: the night's shade, a rainy sky
// and its rain, the warm glow round a light, and a backdrop drawn by night relit for the day or the dusk. Used by the
// village (habitat.js), the full-screen farm (farmpage.js) and the fishing pond (fishing-ui.js).

import { NIGHT_DARK, NIGHT_RGB, RAIN_SHADE, SKY, relightPixels } from "./daylight.js";
import { halos } from "./lighting-ui.js";

/** The browser's "reduce motion": then the rain hangs still instead of falling. Asked by every scene on every frame
 * (60 times a frame in a battle): the browser's answer object is kept and read, as it changes with the setting, rather
 * than asked for anew each time (a new object and a fresh look at the page's media each call). */
let calmAsk = null, calmList = null, calmSays = null; // (`calmSays`: its last word, where it tells of a change itself: reading it 1,000 times a second was dear on a phone)
export const calm = () => {
  if (typeof matchMedia !== "function") return false;
  if (calmAsk !== matchMedia) {
    calmAsk = matchMedia; calmList = matchMedia("(prefers-reduced-motion: reduce)"); calmSays = null;
    if (calmList && typeof calmList.addEventListener === "function") { const list = calmList; calmSays = !!list.matches; list.addEventListener("change", () => { if (list === calmList) calmSays = !!list.matches; }); }
  }
  return calmSays !== null ? calmSays : !!(calmList && calmList.matches);
};

/** The night's shade over a rectangle, at strength `dark` (daylight.js darkAt). */
export function nightShade(ctx, x, y, w, h, dark) {
  if (!(dark > 0)) return;
  ctx.fillStyle = `rgba(${NIGHT_RGB.join(", ")}, ${dark})`;
  ctx.fillRect(x, y, w, h);
}
/** A rainy day's sky over a rectangle: a little darker and cooler (a deep blue laid only over what is drawn there, so a
 * layer of its own, the pond's front, stays see-through), and a thin grey veil. */
export function rainShade(ctx, x, y, w, h) {
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = RAIN_TINT;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.fillStyle = RAIN_SHADE;
  ctx.fillRect(x, y, w, h);
}
/** The rain's cool, darker tint under its veil (RAIN_SHADE). */
export const RAIN_TINT = "rgba(22, 34, 64, 0.16)";

// The rain (the owner, 2026-11-30: "I feel like the old rain looks bad": a neon cyan and purple tile repeated evenly
// over everything, read as static). Now drawn here in whole art pixels, in the game's own way: two depths of pale
// blue-grey streaks, slanting a little in the wind (the far ones short, faint and slow, the near ones longer, brighter
// and faster, and each depth sliding at its own speed as the camera pans), small splashes where drops land on the ground
// and rings on water, and drops near a lamp catching its warm light. With "reduce motion" the streaks hang still and
// nothing splashes.
const RAIN_LAYERS = [ // per 320 x 144 of scene: how many, length (px), speed (px/s), colour, alpha, parallax
  { n: 70, len: 3, speed: 150, rgb: [168, 186, 212], a: 0.38, par: 0.9 },
  { n: 34, len: 6, speed: 260, rgb: [206, 220, 238], a: 0.64, par: 1.15 },
];
const SLANT = 3; // one pixel to the left for every 3 down
const hashOf = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
/** The same number for drop or splash `i`, worked out once for each: a wide screen's rain asked for some 40,000 a second. */
const chances = new Map();
const chancesOf = (n, many) => { let list = chances.get(n); if (!list) chances.set(n, (list = [])); while (list.length < many) list.push(hashOf(list.length, n)); return list; };
/** The rain over a rectangle (`x`, `y`, `w`, `h` in the scene's pixels; `x` is also how far the view has panned, for the
 * depths). `img` is no longer used (the old tile). `opts`: `surface(x, y)` says what a drop lands on there, "water"
 * (a ring), "ground" (a splash) or null (nothing: sky, a far backdrop); none: the ground everywhere; `splash: false`
 * none at all (the room's window); `lights` ([x, y, r, strength] in the scene's pixels) make the drops near them warm;
 * `dark` (0..1): at night the drops are dimmer. */
export function rainDrops(ctx, img, x, y, w, h, now, opts = {}) {
  const still = calm(), t = still ? 0 : now / 1000;
  const { surface = null, splash = true, lights = [], dark = 0 } = opts;
  const dim = 1 - Math.min(1, dark) * 0.35, area = (w * h) / (320 * 144);
  const lit = lights.filter(([lx, ly, r, s]) => s > 0.05 && lx + r * 1.3 > x - 16 && lx - r * 1.3 < x + w + 16 && ly + r * 1.3 > y - 40 && ly - r * 1.3 < y + h + 40); // (only those whose light reaches the picture)
  const near = (px, py) => { for (const [lx, ly, r, s] of lit) { const d = Math.hypot(px - lx, py - ly); if (d < r * 1.3 && s > 0.05) return Math.min(1, s * 1.6) * (1 - d / (r * 1.3)); } return 0; };
  ctx.save();
  RAIN_LAYERS.forEach((L, li) => {
    const n = Math.round(L.n * area), span = w + 24, fallSpan = h + L.len + 8;
    const plain = `rgba(${L.rgb.join(",")}, ${Math.min(0.9, L.a * dim)})`; // (a drop away from the lamps: the same every time)
    let style = null; const c1 = chancesOf(li * 7 + 1, n), c2 = chancesOf(li * 7 + 2, n), c3 = chancesOf(li * 7 + 3, n);
    for (let i = 0; i < n; i++) {
      const fx = ((c1[i] * span - x * L.par - t * L.speed / SLANT) % span + span) % span - 12;
      const fy = (c2[i] * fallSpan + t * L.speed * (0.85 + c3[i] * 0.3)) % fallSpan - L.len - 4;
      const px = Math.round(x + fx), py = Math.round(y + fy);
      const warm = lit.length ? near(px, py) : 0;
      const want = warm ? `rgba(${L.rgb.map((c, k) => Math.round(c + ([255, 214, 160][k] - c) * warm)).join(",")}, ${Math.min(0.9, L.a * dim + warm * 0.35)})` : plain; if (want !== style) ctx.fillStyle = style = want;
      for (let j = 0; j < L.len; j += SLANT) ctx.fillRect(px - j / SLANT, py + j, 1, Math.min(SLANT, L.len - j)); // (stepped: crisp)
    }
  });
  if (splash && !still) { // splashes and rings: each spot lands a drop now and then, a different place every time
    const slots = Math.round(26 * area), life = 380, period = 1100;
    const c9 = chancesOf(9, slots);
    for (let i = 0; i < slots; i++) {
      const age = (now + c9[i] * period) % period; if (age > life) continue; const round = Math.floor((now + c9[i] * period) / period);
      const sx = Math.round(x + hashOf(i * 31 + round, 10) * w), sy = Math.round(y + 4 + hashOf(i * 17 + round, 11) * (h - 6));
      const on = surface ? surface(sx, sy) : "ground";
      if (!on) continue;
      const f = Math.min(2, Math.floor((age / life) * 3)), a = (0.6 - f * 0.18) * dim;
      ctx.fillStyle = `rgba(214, 226, 240, ${a})`;
      if (on === "water") { // a ring spreading: a dot, then a small oval, then a wider one
        const rw = f + 1;
        if (!f) ctx.fillRect(sx, sy, 1, 1);
        else { ctx.fillRect(sx - rw, sy, 1, 1); ctx.fillRect(sx + rw, sy, 1, 1); ctx.fillRect(sx - rw + 1, sy - 1, 2 * rw - 1, 1); ctx.fillRect(sx - rw + 1, sy + 1, 2 * rw - 1, 1); }
      } else if (!f) ctx.fillRect(sx, sy, 1, 1); // a splash: the drop, then a little crown, then two specks flying out
      else if (f === 1) { ctx.fillRect(sx - 1, sy - 1, 1, 1); ctx.fillRect(sx + 1, sy - 1, 1, 1); ctx.fillRect(sx, sy, 1, 1); }
      else { ctx.fillRect(sx - 2, sy - 1, 1, 1); ctx.fillRect(sx + 2, sy - 1, 1, 1); }
    }
  }
  ctx.restore();
}
/** How `glows` behaves while a scene is drawn with the lighting (prototype "hd_lighting"): `collect`, an array to put
 * each light in ([x, y, r, strength as far up as the night is, ground line?, its own colour?]) instead of drawing it; `halo`, draw them
 * as lighting-ui.js halos. Both off: the plain glow, as before. */
export const lightHook = { collect: null, halo: false };
/** The lights after dark: a warm glow (or `rgb`) round each [x, y, radius, strength], as bright as the night is far
 * on (`dark`), added to the picture so they shine through the night's shade. */
const WARM = [255, 210, 130]; // (the lights' usual warm glow)
export function glows(ctx, lights, dark, rgb = WARM) {
  const k = Math.min(1, dark / NIGHT_DARK);
  // (prototype "hd_lighting", lighting-ui.js: the scene first asks for its lights, for its light map, then draws them
  // again as halos over the lit scene)
  if (lightHook.collect) { if (k > 0) for (const l of lights) lightHook.collect.push([l[0], l[1], l[2], l[3] * k, l[4], l[5] || (rgb === WARM ? undefined : rgb)]); return; }
  if (lightHook.halo) { halos(ctx, lights, k, rgb); return; }
  if (!(k > 0) || !lights.length) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const own = rgb;
  for (const [x, y, r, a, , tint] of lights) {
    const rgb = tint || own, g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a * k})`);
    g.addColorStop(0.45, `rgba(${rgb[0]}, ${Math.max(0, rgb[1] - 30)}, ${Math.max(0, rgb[2] - 40)}, ${a * k * 0.4})`);
    g.addColorStop(1, `rgba(${rgb[0]}, ${Math.max(0, rgb[1] - 40)}, ${Math.max(0, rgb[2] - 50)}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}

/** A sky by the hour, top to bottom: daylight.js SKY ("day" or "dusk"). */
export function skyFill(ctx, w, h, look) {
  const [top, bottom] = SKY[look];
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

const backdrops = new WeakMap(); // the layers' sky picture -> {day, dusk, night}: each look of that backdrop, drawn once
/** A backdrop drawn by night (`layers`: its sky, far, mid and ground pictures, in that order; `painted`: how each of
 * the last three was painted, daylight.js paintedAs), in one of its looks (daylight.js LOOKS): the night as drawn; the
 * day and dusk with the village's sky and every colour relit (a layer in day colours: daylight.js lookPixel). Made once
 * and kept. Null until all its pictures are in. */
export function backdropLook(layers, look, painted = []) {
  if (!layers.every(Boolean)) return null;
  let got = backdrops.get(layers[0]);
  if (!got || got.layers.some((l, i) => l !== layers[i])) backdrops.set(layers[0], (got = { layers: layers.slice() }));
  if (got[look]) return got[look];
  const [sky, ...rest] = layers;
  const c = document.createElement("canvas");
  c.width = sky.width;
  c.height = sky.height;
  const g = c.getContext("2d");
  if (look === "night") g.drawImage(sky, 0, 0);
  else skyFill(g, c.width, c.height, look);
  for (const [i, img] of rest.entries()) {
    const as = painted[i] || "night";
    if (look === "night" && as === "night") { g.drawImage(img, 0, 0); continue; }
    const one = document.createElement("canvas");
    one.width = img.width;
    one.height = img.height;
    const og = one.getContext("2d");
    og.drawImage(img, 0, 0);
    try {
      const d = og.getImageData(0, 0, one.width, one.height);
      relightPixels(d.data, look, as);
      og.putImageData(d, 0, 0);
    } catch { /* (a picture the page may not read: drawn as it is) */ }
    g.drawImage(one, 0, 0);
  }
  got[look] = c;
  return c;
}
/** Draw a backdrop drawn by night at the moment `share` (daylight.js nightShare: 0 day, 1 night): its two nearest
 * looks, the second laid over the first as far as the moment has gone. False if its pictures aren't all in yet. */
export function drawBackdrop(ctx, layers, mix, x, y, painted = []) {
  const a = mix.t < 1 ? backdropLook(layers, mix.from, painted) : null, b = mix.t > 0 ? backdropLook(layers, mix.to, painted) : null;
  if ((mix.t < 1 && !a) || (mix.t > 0 && !b)) return false;
  if (a) ctx.drawImage(a, x, y);
  if (b) { ctx.globalAlpha = a ? mix.t : 1; ctx.drawImage(b, x, y); ctx.globalAlpha = 1; }
  return true;
}
