// Draws a raid boss whose body comes in parts (prototype "raid_fx"): raidbody.js says what each part does, bossrig.js
// where that puts it, and here the pictures go on the arena's canvas.
//
// STAND-INS. Until a part is drawn (side-session notes, raid-attacks-art-brief.md: boss/<boss>/<version>/parts/<part>.png)
// it is cut out of the boss's one picture along the outlines below, and its turned angles are turned by code. When a
// part arrives, add its name to DRAWN: nothing else changes.

import { rnd } from "./raidfxart.js";

/** Parts that have their own drawing, by boss: { part: { frame: [w, h], at: [x, y], frames } }. None yet. */
export const DRAWN = {};

/**
 * Where to cut today's pictures: 96 px frames (idle.png), the same outline in every version. `at` is the part's own
 * point in that frame, `poly` its outline, `under` ground painted dark behind it so that no hole shows when the part
 * before it slides away, `lifts` how many px each idle frame stands higher than the first.
 */
export const CUTS = {
  forgetting: {
    size: 96, lifts: [0, 1, 2, 1], dark: [42, 50],
    heap: { at: [48, 90], every: 0.18, frames: 4, poly: [[8, 96], [8, 72], [23, 68], [27, 61], [31, 61], [33, 64], [42, 64], [45, 62], [52, 62], [57, 64], [59, 66], [62, 69], [67, 70], [70, 64], [72, 62], [77, 66], [82, 72], [96, 72], [96, 96]] },
    cloak: { at: [50, 64], poly: [[31, 65], [31, 57], [37, 51], [39, 52], [45, 52], [50, 56], [56, 56], [57, 51], [68, 51], [71, 57], [71, 66], [67, 71], [61, 69], [56, 65], [50, 63], [45, 63], [40, 65]], under: [[38, 47], [56, 47], [60, 54], [66, 62], [69, 78], [34, 78], [33, 62]] },
    hood: { at: [48, 52], poly: [[30, 38], [44, 30], [61, 22], [66, 23], [66, 27], [70, 27], [71, 38], [66, 42], [60, 43], [59, 50], [57, 51], [56, 56], [50, 56], [45, 52], [37, 52], [34, 42], [30, 41]], blank: [36, 44, 11, 5] },
    eyes: { at: [42, 46], box: [36, 44, 11, 5] },
    handL: { at: [30, 58], poly: [[0, 42], [16, 42], [20, 52], [31, 56], [31, 60], [23, 61], [19, 69], [0, 70]] },
    handR: { at: [71, 58], poly: [[72, 22], [96, 22], [96, 41], [87, 41], [87, 50], [80, 56], [81, 63], [76, 63], [74, 60], [70, 60], [70, 56], [80, 48], [80, 38], [72, 32]] },
  },
};
const inside = (poly, x, y) => { let on = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [x0, y0] = poly[i], [x1, y1] = poly[j]; if (y0 > y !== y1 > y && x < ((x1 - x0) * (y - y0)) / (y1 - y0) + x0) on = !on; } return on; };
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/** One part's pixels, cut from a sheet's: RGBA of the first `frames` frames side by side. `src`: {data, width}. No page. */
export function cutPart(boss, part, src) {
  const C = CUTS[boss], P = C && C[part], S = C && C.size;
  if (!P) return null;
  const n = P.frames || 1, out = new Uint8ClampedArray(S * n * S * 4), px = (x, y) => (y * src.width + x) * 4;
  const dark = px(C.dark[0], C.dark[1]);
  for (let i = 0; i < n; i++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const o = (y * S * n + i * S + x) * 4, sy = y - C.lifts[i], b = P.blank || P.box, boxed = b && x >= b[0] && x < b[0] + b[2] && y >= b[1] && y < b[1] + b[3];
    const q = sy >= 0 ? px(i * S + x, sy) : -1, same = q >= 0 && [0, 1, 2].every((k) => src.data[q + k] === src.data[dark + k]);
    const own = P.box ? boxed && !same && bright(src.data, q) : inside(P.poly, x + 0.5, y + 0.5);
    if (own && q >= 0 && src.data[q + 3]) { const from = P.blank && boxed && bright(src.data, q) ? dark : q; for (let k = 0; k < 4; k++) out[o + k] = src.data[from + k]; }
    else if (P.under && inside(P.under, x + 0.5, y + 0.5)) { for (let k = 0; k < 4; k++) out[o + k] = src.data[dark + k]; }
  }
  return { w: S * n, h: S, frames: n, data: out };
}
/** The eyes' pixels in the dark of the hood: whatever glows. */
const bright = (d, q) => q >= 0 && Math.max(d[q], d[q + 1], d[q + 2]) > 150;

/**
 *   ctx    the arena's canvas, in world px; want(file) the screen's picture loader (null until it is in)
 *   ramp() the version's colours (raidfxart.js), for the wisps and scraps, which are code
 */
export function bodyDrawer({ ctx, want, ramp, make = () => document.createElement("canvas") }) {
  const cuts = new Map(), turned = new Map();
  function sheetOf(boss, look, part) {
    const key = `${boss}/${look}/${part}`;
    if (cuts.has(key)) return cuts.get(key);
    const own = DRAWN[boss] && DRAWN[boss][part];
    if (own) { const img = want(`boss/${boss}/${look}/parts/${part}.png`); if (!img) return null; const s = { img, w: own.frame[0], h: own.frame[1], at: own.at, frames: own.frames || 1, drawn: true }; cuts.set(key, s); return s; }
    const img = want(`boss/${boss}/${look}/idle.png`);
    if (!img) return null;
    const c = make(); c.width = img.width; c.height = img.height;
    const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const cut = cutPart(boss, part, { data: g.getImageData(0, 0, img.width, img.height).data, width: img.width });
    if (!cut) return null;
    const o = make(); o.width = cut.w; o.height = cut.h;
    const og = o.getContext("2d"), d = og.createImageData(cut.w, cut.h); d.data.set(cut.data); og.putImageData(d, 0, 0);
    const s = { img: o, w: cut.h, h: cut.h, at: CUTS[boss][part].at, frames: cut.frames, every: CUTS[boss][part].every };
    cuts.set(key, s);
    return s;
  }
  /** A cut part turned about its own point, kept on the pixel grid. */
  function turn(key, s, ang) {
    const k = `${key}@${ang}`;
    if (turned.has(k)) return turned.get(k);
    const o = make(), size = s.w * 2; o.width = o.height = size;
    const g = o.getContext("2d"); g.imageSmoothingEnabled = false;
    g.translate(size / 2, size / 2); g.rotate((ang * Math.PI) / 180); g.drawImage(s.img, 0, 0, s.w, s.h, -s.at[0], -s.at[1], s.w, s.h);
    const t = { img: o, w: size, h: size, at: [size / 2, size / 2], frames: 1 };
    turned.set(k, t);
    return t;
  }
  const code = new Map(); // the wisps and scraps: {img, w} strips of 4
  function small(part) {
    const r = ramp(), key = part + r.join();
    if (code.has(key)) return code.get(key);
    const w = part === "wisp" ? 24 : 12, o = make(); o.width = w * 4; o.height = w;
    const g = o.getContext("2d"), d = g.createImageData(w * 4, w), col = r.map(hex), set = (i, x, y, c) => { if (x < 0 || y < 0 || x >= w || y >= w) return; const q = (y * w * 4 + i * w + x) * 4; d.data.set([...col[c], 255], q); };
    for (let i = 0; i < 4; i++) {
      if (part === "wisp") { const R = [5, 8.5, 9.5, 8][i]; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const dx = x - 11.5, dy = (y - 11.5) * 1.25, a = Math.atan2(dy, dx), l = Math.hypot(dx, dy) / (R * (0.86 + 0.14 * Math.sin(a * 3 + i))); if (l < 1 && !(i > 1 && (x + y) % 2) && !(i === 3 && rnd(x >> 1, y >> 1, 7) < 0.5)) set(i, x, y, l > 0.82 ? 3 : dy < -R * 0.2 ? 2 : 1); } }
      else { const hw = [4, 3, 1, 3][i]; for (let y = 2; y <= 9; y++) for (let x = -hw - 1; x <= hw + 1; x++) { const edge = Math.abs(x) > hw || y === 2 || y === 9; set(i, 6 + x, y + (x > 0 && i % 2 ? 1 : 0), edge ? 0 : (y === 5 && Math.abs(x) < hw) || (y === 7 && x < 1) ? 1 : 5); } }
    }
    g.putImageData(d, 0, 0);
    const s = { img: o, w, h: w, at: [w / 2, w / 2], frames: 4 };
    code.set(key, s);
    return s;
  }
  /** Is everything there to draw this version in parts? (its picture may still be on its way) */
  const ready = (boss, look) => !!sheetOf(boss, look, "heap");
  /** The list bossrig.js gave for this moment. `flip`: it looks the other way; `x` its own spot. */
  function draw(boss, look, items, { x, flip = false, time = 0, alpha = 1 }) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    if (flip) { ctx.translate(2 * x, 0); ctx.scale(-1, 1); }
    ctx.fillStyle = "rgba(20, 10, 38, .3)"; // (where its hands are over the ground)
    for (const it of items) if (it.free && it.gx != null && /^hand/.test(it.part)) { ctx.beginPath(); ctx.ellipse(it.gx + (it.part === "handL" ? -12 : 10), it.gy, 11, 3.5, 0, 0, Math.PI * 2); ctx.fill(); }
    for (const it of items) {
      const own = it.part === "wisp" || it.part === "scrap", s = own ? small(it.part) : sheetOf(boss, look, it.part);
      if (!s) continue;
      const t = it.ang && !s.drawn && !own ? turn(`${boss}/${look}/${it.part}`, s, it.ang) : s;
      const i = own ? it.frame % 4 : s.every ? Math.floor(time / s.every) % s.frames : Math.min(t.frames - 1, it.frame);
      if (it.part === "wisp") ctx.globalAlpha = alpha * 0.7;
      // (shut eyes: no drawing for them yet, so they go dark)
      if (!(it.part === "eyes" && it.frame === 1 && !s.drawn)) ctx.drawImage(t.img, i * t.w, 0, t.w, t.h, it.x - t.at[0], it.y - t.at[1], t.w, t.h);
      if (it.part === "wisp") ctx.globalAlpha = alpha;
    }
    ctx.restore();
  }
  return { ready, draw };
}
