// The skin for beating the final boss (Chris, 2026-12-30: "I think the black with teal light looks the best for the skin"; prototype
// "reward_skin"): the body is black volcanic glass, a slow gloss passing over it; teal light beats out from the heart along a few
// cracks, the eyes burn, now and then a spark rises, and all of it flares once when the creature strikes or wins. Looks only.
// It is won and worn just as the freed letters were (halo.js: `cw`, `halo`), in their place: genome.describe gives a creature that
// wears it the colouring {kind: "glass"}. The switch off, the letters are back.
// Pixels in, pixels out, so tests can check it. render.js draws it:
//   glassPaint   a sheet of frames in it (once per sheet, kept, as skins.js paints the others)
//   glassParts   of one composed frame: where its cracks, its eyes and its bare glass are, under what it wears (once per pose)
//   glassLight   what shines now: a few hundred dots at most, in the game's colours
import { hash } from "./forms.js";
import { CRACKS } from "./glasscracks.js";

export const GLASS = "glass";
const OUTLINE = 0, GLOW = 3, EYE = 4, NEAR = 8; // (skinmap.py's roles, as in skins.js)
const rgb = (c) => [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
const key = (c) => parseInt(c, 16);
const DEEP = rgb("2e222f"), BLACK = rgb("313638"), LIT = rgb("374e4a"); // the glass: in shadow, plain, and toward the light
const LANTERN = ["0b5e65", "0b5e65", "0b8a8f", "0b8a8f", "0eaf9b", "0eaf9b", "30e1b9", "30e1b9"].map(rgb); // (what glows on the drawing burns teal)
const LINE = rgb("2e222f"), RIM = rgb("8ff8e2"), RIM2 = rgb("30e1b9"), RIM3 = rgb("0b8a8f"), RIM4 = rgb("0b5e65"), SHINE = rgb("ffffff"), SOFT = rgb("9babb2"), CRACK = rgb("0eaf9b");
const IRIS = ["30e1b9", "30e1b9", "8ff8e2"].map(rgb);
const IS_BODY = new Set(["2e222f", "313638", "374e4a"].map(key)), IS_CRACK = key("0eaf9b"), IS_EYE = new Set(["30e1b9", "8ff8e2"].map(key));
const at36 = (s, i) => parseInt(s.slice(i, i + 2), 36);

const tables = new Map();
/** Drawing `id`'s cracks (render.js drawingOf key) as a table over its standing drawing: 0, or one more than how far along from the heart. */
export function cracksOf(id) {
  if (tables.has(id)) return tables.get(id);
  const out = new Uint8Array(64 * 64);
  for (const line of (Object.hasOwn(CRACKS, id) ? CRACKS[id] : "").split(" ").filter(Boolean)) {
    const from = at36(line, 0);
    for (let i = 2, n = 0; i < line.length; i += 4, n++) out[at36(line, i + 2) * 64 + at36(line, i)] = Math.min(255, from + n + 1);
  }
  tables.set(id, out);
  return out;
}

/** A sheet of frames (RGBA `px`, `w` x `h`: the frames, the eyelids in a row below), in place. `map`: skins.readMap; `info`: {cell, key}. */
export function glassPaint(px, map, w, h, info) {
  const [cw, ch] = info.cell, cracks = cracksOf(info.key);
  const role = (x, y, x0, y0) => { // (-1: nothing there, or another frame)
    if (x < x0 || y < y0 || x >= x0 + cw || y >= y0 + ch || x >= w || y >= h) return -1;
    const k = (y * w + x) * 4;
    return map[k + 3] ? map[k + 2] >> 4 : -1;
  };
  const set = (k, c) => { px[k] = c[0]; px[k + 1] = c[1]; px[k + 2] = c[2]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 4;
    if (!px[k + 3] || !map[k + 3]) continue;
    const x0 = x - (x % cw), y0 = y - (y % ch), sx = map[k], sy = map[k + 1], r = map[k + 2] >> 4, tone = map[k + 2] & 7, near = map[k + 2] & NEAR;
    const here = (a, b) => role(x + a, y + b, x0, y0), glassy = (a, b) => { const v = here(a, b); return v > OUTLINE && v !== EYE; };
    if (r === EYE) {
      const bright = 0.3 * px[k] + 0.59 * px[k + 1] + 0.11 * px[k + 2];
      set(k, tone >= 5 ? IRIS[tone - 5] : bright > 240 ? SHINE : bright > 110 ? IRIS[1] : LINE); // (its pupil stays dark)
    } else if (r === OUTLINE) {
      // the rim, on the side of the light and broken here and there, fixed to the body; the far side a deep teal, so that no leg or
      // tail is lost on dark ground
      const up = here(0, -1) < 0, left = here(-1, 0) < 0, bit = hash(sx >> 2, sy >> 2, 61);
      if (up || left) set(k, bit < 0.24 ? RIM2 : bit < 0.32 && up ? RIM : bit < 0.75 ? RIM3 : RIM4);
      else set(k, here(0, 1) < 0 || here(1, 0) < 0 ? RIM4 : LINE);
    } else if (cracks[sy * 64 + sx] && !near) set(k, CRACK);
    else if (r === GLOW && !near) set(k, LANTERN[tone]);
    else {
      let top = false;
      for (let d = 1; tone >= 5 && d < 6 && !top; d++) top = !glassy(0, -d);
      set(k, tone === 0 ? DEEP : top ? LIT : BLACK);
      // hard, wet lights just inside the upper edge of every part that is thick enough
      if (!near && glassy(0, -1) && !glassy(0, -2) && glassy(0, 1) && glassy(0, 2) && glassy(0, 3) && glassy(0, 5) && glassy(-1, 0) && glassy(1, 0) && hash(sx >> 3, sy >> 3, 62) < 0.5) set(k, glassy(-2, 0) && glassy(2, 0) && !glassy(-2, -2) ? SHINE : SOFT);
    }
  }
}

// On dark ground the game puts a pale line round a creature (darkrim.js, clearview.js, advfloorlight.js). Not round this one: a whole line
// and the broken rim together made a wire figure of it. Its own rim burns a step brighter there instead, still broken, the far side as it is.
const UP = new Map([[key("0b8a8f"), "#0eaf9b"], [key("30e1b9"), "#8ff8e2"]]), rims = new WeakMap();
/** The rim's pixels on a composed frame, a step brighter: [[x, y, colour], ...]. `px`, `map`, `w`, `h` as glassParts takes them. */
export function rimDots(px, map, w, h) {
  const out = [];
  for (let i = 0; i < w * h; i++) { const k = i * 4, c = map[k + 3] && map[k + 2] >> 4 === OUTLINE && px[k + 3] === 255 ? UP.get((px[k] << 16) | (px[k + 1] << 8) | px[k + 2]) : null; if (c) out.push([i % w, (i / w) | 0, c]); }
  return out;
}
export const keepRim = (frame, dots) => { rims.set(frame, dots); };
/** Whether a picture is a creature in this skin (then no line goes round it). */
export const isGlass = (frame) => rims.has(frame);
/** On dark ground, over the creature drawn with its corner at (x, y). */
export function brighterRim(ctx, frame, x, y) { for (const [a, b, c] of rims.get(frame) || []) { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, 1, 1); } }

/** Where things are on a composed frame. `px`: RGBA of the whole frame, `w` x `h`, with all it wears; `map`: the frame's own part of the
 * skin map laid on the same `w` x `h`; `id`: the drawing. {cracks: [[x, y, how far]], beside: the same for the glass next to them, eyes:
 * [[x, y]], glass: Map(slant -> [[x, y]])}. What is covered is not in it. */
export function glassParts(px, map, w, h, id) {
  const table = cracksOf(id), out = { cracks: [], beside: [], eyes: [], glass: new Map(), box: [w, h, 0, 0] }, open = (i) => IS_BODY.has((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 4;
    if (!map[k + 3] || px[k + 3] < 255) continue;
    const r = map[k + 2] >> 4, c = (px[k] << 16) | (px[k + 1] << 8) | px[k + 2], b = out.box;
    if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y;
    if (r === EYE) { if (IS_EYE.has(c)) out.eyes.push([x, y]); continue; }
    const d = map[k + 2] & NEAR ? 0 : table[map[k + 1] * 64 + map[k]];
    if (d && c === IS_CRACK) out.cracks.push([x, y, d]);
    else if (r !== OUTLINE && open(k)) { const s = slant(x, y); if (!out.glass.has(s)) out.glass.set(s, []); out.glass.get(s).push([x, y]); }
  }
  const seen = new Set();
  for (const [x, y, d] of out.cracks) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const X = x + a, Y = y + b, k = (Y * w + X) * 4;
    if (X < 0 || Y < 0 || X >= w || Y >= h || seen.has(k) || !map[k + 3] || (map[k + 2] >> 4) === OUTLINE || (map[k + 2] >> 4) === EYE || !open(k)) continue;
    seen.add(k); out.beside.push([X, Y, d]);
  }
  return out;
}
const slant = (x, y) => x + Math.floor(y * 0.55);

export const BEAT = 2600, SWEEP = 6400, SWEEP_FOR = 1700, FLARE = 900; // ms: from one beat of the heart to the next; from one gloss to the next and how long it takes; a win's flare
/** How strongly the cracks flare in frame `frame` of the drawn attack (`frames` of them): once, as it strikes. */
export const flareOf = (frame, frames) => { const t = frame / Math.max(1, frames - 1); return t < 0.3 ? 0 : t < 0.45 ? 0.6 : t < 0.8 ? 1 : 0; };

/** What shines at `now` (ms): [[colour, [[x, y], ...]], ...], to be drawn in this order. `flare` 0 to 1; `still`: nothing moves. */
export function glassLight(parts, now, { seed = 0, flare = 0, still = false } = {}) {
  const lots = new Map(), dot = (c, x, y) => { if (!lots.has(c)) lots.set(c, []); lots.get(c).push([x, y]); };
  const t = still ? 0 : now + (seed % 97) * 53;
  // the gloss: a slanted band, a bright line in its middle
  const s = t % SWEEP;
  if (!still && s < SWEEP_FOR && parts.glass.size) {
    const [x0, y0, x1, y1] = parts.box, from = slant(x0, y0) - 8, to = slant(x1, y1) + 8, q = Math.round(from + ((to - from) * s) / SWEEP_FOR);
    for (let i = 0; i < 6; i++) for (const [x, y] of parts.glass.get(q + i) || []) dot(i === 2 || i === 3 ? "#9babb2" : "#547e64", x, y);
  }
  // the beat, out from the heart; behind it the light sinks again
  const beat = (d) => { const p = (d / 60 - t / BEAT) % 1; return p < 0 ? p + 1 : p; }; // (1: the front of the beat is just here)
  for (const [x, y, d] of parts.beside) { const p = beat(d); if (flare > 0.5) dot("#0eaf9b", x, y); else if (flare > 0 || p > 0.8) dot("#0b8a8f", x, y); else if (p > 0.62) dot("#0b5e65", x, y); }
  for (const [x, y, d] of parts.cracks) { const p = beat(d); dot(flare > 0.5 || p > 0.9 ? "#ffffff" : flare > 0 || p > 0.74 ? "#8ff8e2" : p > 0.4 ? "#30e1b9" : "#0eaf9b", x, y); }
  // the eyes burn a little brighter with every beat
  if (flare > 0 || beat(0) > 0.75) for (const [x, y] of parts.eyes) dot(flare > 0.5 ? "#ffffff" : "#8ff8e2", x, y);
  // a few sparks, up from the cracks
  if (!still && parts.cracks.length) for (let i = 0, n = flare > 0 ? 7 : 3; i < n; i++) {
    const long = 2100, u = t / long + i / n, turn = Math.floor(u), p = u - turn;
    if (p > 0.62) continue;
    const [x, y] = parts.cracks[Math.floor(hash(i, turn & 1023, 63) * parts.cracks.length)], X = x + Math.round(Math.sin(p * 8 + i * 2) * 1.6), Y = y - Math.round(p * 34);
    dot(p < 0.34 ? "#8ff8e2" : "#30e1b9", X, Y);
    if (p < 0.24) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot("#0eaf9b", X + a, Y + b);
  }
  return [...lots];
}
