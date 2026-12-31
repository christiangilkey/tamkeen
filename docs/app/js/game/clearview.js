// Seeing at a glance in an Adventure area: you, the enemies and the warnings, on a phone (the hub, 2026-12-28, of Willow
// falls in the rain: "murky and busy"). Part of the calmer grounds (prototype adv_ground_calm); off, nothing here is used.
// Only the drawing.
//   1. RAIN that is lighter: the day keeps most of its light, no grey veil over the picture; the drops say it rains.
//   2. Every creature has a SOFT SHADOW where it touches the ground.
//   3. A creature whose colour and lightness are close to the ground it stands on (green on moss, black in a cave) wears
//      the thin light line of darkrim.js. How close is worked out from its own picture and the ground's own colour, both
//      as the light of the moment shows them, so a new creature or a new ground needs no list here.
import { RIM, RIM_MS } from "./darkrim.js";
import { gradeAt } from "./lighting.js";
import { brighterRim, isGlass } from "./glass.js";

/** The longest a level waits for its ground's pictures before it opens without them, ms: this long with not one more picture come in (a
 * network that has gone), and in all ENTRY_MOST. (A slow phone's first zone opened without its ground, its creature and the stone round it: they
 * were still coming, one after another, at 8 s.) */
export const ENTRY_MS = 8000, ENTRY_MOST = 60000;
/** Whether the wait is over though pictures are missing: `asked` when it began, `came` when the last picture came in (or 0). */
export const waitedOut = (now, asked, came) => now - asked > ENTRY_MOST || now - Math.max(asked, came || 0) > ENTRY_MS;

// ---------- colours as the eye compares them ----------
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const cube = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
/** [lightness 0 to 100, green to red, blue to yellow] (CIE Lab) of a colour. */
export function lab([r, g, b]) {
  const R = lin(r), G = lin(g), B = lin(b), x = cube((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), y = cube(0.2126 * R + 0.7152 * G + 0.0722 * B), z = cube((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/** How far apart two colours are seen, small on a phone: lightness counts whole, colour less than half (from a little way off, and for eyes that mix up red and green, it is the lightness that tells). */
export const apart = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], 0.4 * (p[1] - q[1]), 0.4 * (p[2] - q[2])); };

// ---------- the light ----------
/** A rainy hour's light on the scene: a little cooler and a little dimmer than the same hour dry. */
export const RAIN_LEFT = [0.9, 0.94, 1];
export const rainLight = (hour) => { const amb = gradeAt(hour).amb, day = Math.max(...amb) / 255; return amb.map((c, k) => c * (1 - (1 - RAIN_LEFT[k]) * day * day)); }; // (the night is dark enough already)
/** The small light each creature carries after dark (livebattle-ui.js lightArena): so much wider and stronger, so you and the enemies are found at once. */
export const NIGHT_GLOW = { r: 1.35, a: 1.5 };
const wider = ([x, y, r, a, ...more]) => [x, y, r * NIGHT_GLOW.r, Math.min(1, a * NIGHT_GLOW.a), ...more];
export const nightGlow = (lights) => lights.map(wider);
const TINT = { dim: [0.78, 0.78, 0.78], dark: [0.78, 0.78, 0.78], purple: [0.81, 0.79, 0.84], dusk: [0.9, 0.88, 0.9], night: [0.7, 0.71, 0.77] };
/** What is left of each colour channel in the light of the moment (0 to 1): `sky` advlight.js lookSky's; none (the
 * lighting off), the plain tint of the look's `light`. */
export function shownLight(sky, light, veiled = false) {
  if (veiled) return [0.45, 0.45, 0.5]; // (a cave's dark or a fog lies over all but a circle)
  if (!sky) return TINT[light] || [1, 1, 1];
  return (sky.ambient || (sky.rain ? rainLight(sky.hour) : gradeAt(sky.hour).amb)).map((c) => c / 255);
}
/** The rain's cool over what is drawn, thin: no grey veil (daylight-ui.js rainShade as it was). */
export const RAIN_COOL = "rgba(22, 34, 64, 0.05)";
export function clearRain(ctx, x, y, w, h) { ctx.fillStyle = RAIN_COOL; ctx.fillRect(x, y, w, h); }
/** How strong the drops' own dimming is, and how much of the bright haze along the top stays, while it rains. */
export const RAIN_DROPS = 0.6, RAIN_HAZE = 0.35;
/** How strong a warning's edge and its running line are over everything (groundwarn.js EDGE_OVER as it was: a half). */
export const WARN_EDGE = 0.7;

// ---------- who gets the line ----------
/** Nearer than this to the ground: the line comes on; further than `off`: it goes. You are looked for the most. */
export const CLOSE = { me: { on: 16, off: 20 }, other: { on: 12, off: 16 } };
export const LIGHT_ABOVE = 62; // (ground lighter than this, as shown: a light line would not be seen; paleshadow.js darkens the shadow there)
/** Whether a body of colour `body` needs the line on ground `ground` in light `k` (each 0 to 255, `k` 0 to 1). */
export function needsLine(body, ground, k, was = false, who = "other") {
  const at = (c) => c.map((v, i) => v * k[i]), g = at(ground);
  return lab(g)[0] < LIGHT_ABOVE && apart(at(body), g) < CLOSE[who][was ? "off" : "on"];
}
/** The colour a body is seen by at its edge: the mean of its outer `deep` px, its ink line with it. `px` RGBA, w x h. */
export function edgeColour(px, w, h, deep = 4) {
  const n = w * h, far = new Uint8Array(n), solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] > 128;
  let row = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y) && !(solid(x - 1, y) && solid(x + 1, y) && solid(x, y - 1) && solid(x, y + 1))) { far[y * w + x] = 1; row.push(y * w + x); }
  let r = 0, g = 0, b = 0, all = 0;
  for (let k = 1; k <= deep && row.length; k++) {
    const next = [];
    for (const i of row) {
      r += px[i * 4]; g += px[i * 4 + 1]; b += px[i * 4 + 2]; all++;
      if (k < deep) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i % w) + dx, y = ((i / w) | 0) + dy; if (solid(x, y) && !far[y * w + x]) { far[y * w + x] = 1; next.push(y * w + x); } }
    }
    row = next;
  }
  return all ? [r / all, g / all, b / all] : null;
}

// ---------- on the screen ----------
/** Draws each creature of the scene: shadow, line, then itself. `canvas(w, h)` makes one; `groundOf(x, y)`: the ground's
 * colour there [r, g, b] (`wet` set on water), or null; `light()`: shownLight's; `pale`: paleshadow.js's drawer for
 * pale creatures on pale ground, which keeps its say. */
export function standOut({ canvas, groundOf, light, pale }) {
  const body = new Map(), state = new Map(), lines = new WeakMap(); let g = null;
  function read(img, sx, sy, w, h) {
    if (!g) g = canvas(128, 128).getContext("2d", { willReadFrequently: true });
    const n = Math.min(128, Math.round(w)), m = Math.min(128, Math.round(h));
    g.clearRect(0, 0, 128, 128); g.drawImage(img, sx, sy, n, m, 0, 0, n, m);
    return edgeColour(g.getImageData(0, 0, n, m).data, n, m);
  }
  /** The part of a picture as one flat shape in the line's colour, a pixel larger all round. */
  function line(img, sx, sy, w, h) {
    let m = lines.get(img); if (!m) lines.set(img, m = new Map());
    const key = `${sx}|${sy}|${w}|${h}`; let c = m.get(key);
    if (!c) {
      c = canvas(w + 2, h + 2); const q = c.getContext("2d");
      for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) q.drawImage(img, sx, sy, w, h, dx, dy, w, h);
      q.globalCompositeOperation = "source-in"; q.fillStyle = `rgb(${RIM})`; q.fillRect(0, 0, w + 2, h + 2);
      if (m.size > 60) m.clear(); m.set(key, c);
    }
    return c;
  }
  /** The mean colour of the ground a body is seen against, its feet at (x, y). */
  function behind(x, y) {
    let n = 0, wet = false; const s = [0, 0, 0];
    for (const [dx, dy] of [[0, 3], [-13, -4], [13, -4], [-14, -18], [14, -18], [0, -32]]) { const c = groundOf(x + dx, y + dy); if (c) { n++; if (!dx && dy > 0 && c.wet) wet = true; for (let k = 0; k < 3; k++) s[k] += c[k]; } }
    if (n < 3) return null;
    const out = s.map((v) => v / n); out.wet = wet; return out;
  }
  const args = (img, a) => (a.length >= 8 ? a : [0, 0, img.width, img.height, a[0], a[1], a.length > 2 ? a[2] : img.width, a.length > 2 ? a[3] : img.height]);
  return function draw(ctx, v, th, one, now = 0) {
    const o = th.k === 2 ? v[th.o] : th.k === 8 || th.k === 10 ? th.o : null;
    if (!o || o.boss || o.hidden || o.leaving || o.under || o.fainted || (th.k === 2 && th.o === "foe" && (v.adv || v.raid))) return pale(ctx, v, th, one);
    const key = th.k === 2 ? `${th.o}${v.index ? v.index[th.o] : 0}` : th.k === 8 ? `a${o.id}` : o.kind, id = th.k === 10 ? `f${o.id}` : key, known = body.get(key), ground = behind(o.x, o.y);
    if (ground && !ground.wet && !o.air && !o.thrown && !o.cut) { // (`cut`: going down Adventure's stairs, its feet are under the floor) // (where it touches the ground: soft, wide, under its own)
      const r = th.k === 10 ? (o.size || 32) * 0.42 : 16;
      for (const [f, a] of [[1, 0.16], [0.78, 0.2]]) { ctx.fillStyle = `rgba(20, 10, 38, ${a})`; ctx.beginPath(); ctx.ellipse(Math.round(o.x), Math.round(o.y), r * f, Math.max(3, r * f * 0.4), 0, 0, Math.PI * 2); ctx.fill(); }
    }
    let st = state.get(id); if (!st) { if (state.size > 300) state.clear(); state.set(id, st = { on: null, at: 0 }); }
    if (known && ground) {
      const want = needsLine(known.c, ground, light(), !!st.on, th.o === "me" ? "me" : "other");
      if (st.on === null || (want !== st.on && now - st.at >= RIM_MS)) { st.on = want; st.at = now; } // (it never comes and goes more than once in 0.9 s)
    }
    const put = known && st.on, own = Object.prototype.hasOwnProperty.call(ctx, "drawImage"), plain = ctx.drawImage; let most = null;
    if (!known || put) ctx.drawImage = function (img, ...a) { // (its picture is the largest it draws)
      const [sx, sy, w, h, x, y, W, H] = args(img, a);
      if (!known) { if (h >= 20 && w <= 160 && (!most || w * h > most[3] * most[4])) most = [img, sx, sy, w, h]; }
      else if (isGlass(img)) { plain.call(ctx, img, ...a); brighterRim(ctx, img, x, y); return; } // (the skin for beating the final boss: no line, its own rim)
      else if (h >= 20 && w * h >= known.size && W === w && H === h) try { plain.call(ctx, line(img, sx, sy, w, h), x - 1, y - 1); } catch { /* (as it was) */ }
      return plain.call(ctx, img, ...a);
    };
    try { pale(ctx, v, th, one); } finally { if (!known || put) { if (own) ctx.drawImage = plain; else delete ctx.drawImage; } }
    if (!known && most) { let c = null; try { c = read(...most); } catch { /* unreadable: no line */ } if (c) body.set(key, { c, size: most[3] * most[4] * 0.6 }); }
  };
}
