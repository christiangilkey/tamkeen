// Drawing the village's day, night and weather (the rules: daylight.js) on a canvas: the night's shade, a rainy sky
// and its rain, the warm glow round a light, and a backdrop drawn by night relit for the day or the dusk. Used by the
// village (habitat.js), the full-screen farm (farmpage.js) and the fishing pond (fishing-ui.js).

import { NIGHT_DARK, NIGHT_RGB, RAIN_SHADE, SKY, relightPixels } from "./daylight.js";
import { halos } from "./lighting-ui.js";

/** The browser's "reduce motion": then the rain hangs still instead of falling. */
export const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The night's shade over a rectangle, at strength `dark` (daylight.js darkAt). */
export function nightShade(ctx, x, y, w, h, dark) {
  if (!(dark > 0)) return;
  ctx.fillStyle = `rgba(${NIGHT_RGB.join(", ")}, ${dark})`;
  ctx.fillRect(x, y, w, h);
}
/** A rainy day's grey sky over a rectangle. */
export function rainShade(ctx, x, y, w, h) {
  ctx.fillStyle = RAIN_SHADE;
  ctx.fillRect(x, y, w, h);
}
/** The rain (`img`: habitat/rain.png, a 32 x 32 tile of drops) over a rectangle, falling (still with reduce motion). */
export function rainDrops(ctx, img, x, y, w, h, now) {
  if (!img) return;
  const fall = calm() ? 0 : Math.floor(now / 14) % 32;
  const x0 = Math.floor(x / 32) * 32;
  for (let tx = x0; tx < x + w + 32; tx += 32) for (let ty = y - 32; ty < y + h; ty += 32) ctx.drawImage(img, tx - Math.floor(fall / 2), ty + fall);
}
/** How `glows` behaves while a scene is drawn with the lighting (prototype "hd_lighting"): `collect`, an array to put
 * each light in ([x, y, r, strength as far up as the night is, ground line?]) instead of drawing it; `halo`, draw them
 * as lighting-ui.js halos. Both off: the plain glow, as before. */
export const lightHook = { collect: null, halo: false };
/** The lights after dark: a warm glow (or `rgb`) round each [x, y, radius, strength], as bright as the night is far
 * on (`dark`), added to the picture so they shine through the night's shade. */
export function glows(ctx, lights, dark, rgb = [255, 210, 130]) {
  const k = Math.min(1, dark / NIGHT_DARK);
  // (prototype "hd_lighting", lighting-ui.js: the scene first asks for its lights, for its light map, then draws them
  // again as halos over the lit scene)
  if (lightHook.collect) { if (k > 0) for (const l of lights) lightHook.collect.push([l[0], l[1], l[2], l[3] * k, l[4]]); return; }
  if (lightHook.halo) { halos(ctx, lights, k, rgb); return; }
  if (!(k > 0) || !lights.length) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const [x, y, r, a] of lights) {
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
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
