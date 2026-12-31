// The skins (data.js VARIANTS) on the creatures drawn afresh (creatureart.js; prototype "creatures_new_art"). One
// system for every creature, grown or baby, and every action: nobody draws a skin. The build (tools/game_art/
// skinmap.py) says of each drawn pixel which role its colour plays, how light it is, whether an eye is near, and which
// pixel of the standing drawing it is; a skin here says what colour each role gets. So a skin's light and shadow are
// the drawing's own, its patterns ride on the body, and eyes and lines stay readable. A new creature needs no code.
// The old drawings keep their own way (forms.js, render.js tintPixels), untouched.
// No canvas code: pixels in, pixels out, so tests can check it. render.js draws it:
//   paintSkin   a sheet of frames in the skin's colours, with its pattern (once per sheet, kept)
//   finishSkin  what goes round the whole creature: its edge, echoes or shadow (once per pose)
//   skinAlive   what moves now (from forms.js, in the game's colours; still when the player asked for less motion)
import { GLASS, glassPaint } from "./glass.js";
import { RUNE_SHAPES, crack, formParticles, formRows, formSweep, hash, put, ringOf } from "./forms.js";

// The game's 68 colours (game/palette-resurrect64.gpl: the 64, then the four shared ones of game/ART-DIRECTION.md).
export const PALETTE = ("2e222f 3e3546 625565 966c6c ab947a 694f62 7f708a 9babb2 c7dcd0 ffffff 6e2727 b33831 ea4f36 f57d4a ae2334 "
  + "e83b3b fb6b1d f79617 f9c22b 7a3045 9e4539 cd683d e6904e fbb954 4c3e24 676633 a2a947 d5e04b fbff86 165a4c 239063 1ebc73 "
  + "91db69 cddf6c 313638 374e4a 547e64 92a984 b2ba90 0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2 323353 484a77 4d65b4 4d9be6 8fd3ff "
  + "45293f 6b3e75 905ea9 a884f3 eaaded 753c54 a24b6f cf657f ed8099 831c5d c32454 f04f78 f68181 fca790 fdcbb0 "
  + "d4ac6a 855341 2a6a3c 3a8443").split(" ");
const rgb = (c) => [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
const ramp = (s) => s.split(" ").map(rgb);

/** A `<anim>_skin.png` (RGBA `px`, `w` wide, three layers `h` high; tools/game_art/skinmap.py) as paintSkin wants it: RGBA
 * of one layer's size, each drawn pixel's place in the standing drawing (x, y), its role * 16 + 8 beside an eye + tone. */
export function readMap(px, w, h) {
  const at = new Map(PALETTE.slice(0, 64).map((c, i) => [parseInt(c, 16), i])), out = new Uint8ClampedArray(w * h * 4);
  for (let k = 0, n = out.length; k < n; k += 4) {
    if (!px[k + 3]) continue;
    const [x, y, v] = [0, 1, 2].map((l) => at.get((px[k + l * n] << 16) | (px[k + l * n + 1] << 8) | px[k + l * n + 2]) ?? 0);
    out[k] = x; out[k + 1] = y; out[k + 3] = 255;
    out[k + 2] = v < 40 ? ((v >> 3) << 4) | (v & 7) : ((((v - 40) >> 3) + 1) << 4) | NEAR | (v & 7);
  }
  return out;
}

// ---------- colours by how they look (OKLab) ----------
function lab([r, g, b]) {
  const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const R = f(r), G = f(g), B = f(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B),
    s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const PAL = PALETTE.map((c) => ({ c: rgb(c), v: lab(rgb(c)) }));
const nearest = ([L, a, b], skip = null) => {
  let best = null, d0 = 1e9;
  for (const p of PAL) {
    if (skip && skip.has(p)) continue;
    const d = Math.hypot((p.v[0] - L) * 1.3, p.v[1] - a, p.v[2] - b);
    if (d < d0) { d0 = d; best = p; }
  }
  return best;
};
const STEP = 0.09; // one step of a ramp of the game's colours, in OKLab lightness
/** The game's colour `steps` steps lighter than [r, g, b], of the same hue as near as there is one; the lightest go
 * one step, or stay. */
export function lighter(c, steps = 1) {
  const [L, a, b] = lab(c);
  let best = null, d0 = 1e9;
  for (const p of PAL) {
    if (p.v[0] < L + STEP * steps * 0.6) continue;
    const far = Math.hypot(p.v[1] - a, p.v[2] - b);
    if (far > 0.09 || (Math.hypot(a, b) > 0.05 && Math.hypot(p.v[1], p.v[2]) < 0.03)) continue; // (not another colour, nor white or grey)
    const d = Math.hypot((p.v[0] - Math.min(1, L + STEP * steps)) * 1.3, far * 2);
    if (d < d0) { d0 = d; best = p; }
  }
  return best ? best.c : steps > 1 ? lighter(c, steps - 1) : c;
}
const snapped = new Map();
/** A "#rrggbb" as the nearest of the game's colours. */
export function inPalette(c) {
  if (!snapped.has(c)) snapped.set(c, `#${nearest(lab(rgb(c.slice(1)))).c.map((v) => v.toString(16).padStart(2, "0")).join("")}`);
  return snapped.get(c);
}

/** A creature's own colours (`colours`, "rrggbb rrggbb ...") each changed by `move` and set to a colour of the game's:
 * a Map from 0xrrggbb to [r, g, b]. `among`: only to these. Colours that differ in brightness stay apart, in the same order. */
function recolour(colours, move, among = null) {
  const out0 = among ? PAL.filter((p) => !among.includes(p.c.map((v) => v.toString(16).padStart(2, "0")).join(""))) : [];
  const own = colours.split(" ").map((c) => ({ key: parseInt(c, 16), v: lab(rgb(c)) })).sort((a, b) => a.v[0] - b.v[0]);
  const out = new Map(), used = new Set(out0), none = new Set(out0);
  for (const o of own) {
    const want = move(o.v);
    let p = nearest(want, none);
    if (used.has(p)) { // (the next best, if it isn't another colour altogether)
      const q = nearest(want, used);
      if (q && Math.hypot(q.v[1] - p.v[1], q.v[2] - p.v[2]) < (among ? 0.12 : 0.07) && Math.abs(q.v[0] - p.v[0]) < 0.16) p = q;
    }
    used.add(p);
    out.set(o.key, p.c);
  }
  return out;
}

// ---------- the skins ----------
export const OUTLINE = 0, MAIN = 1, SECOND = 2, GLOW = 3, EYE = 4; // (skinmap.py)
const NEAR = 8;
const DARK = 0x2e222f;
// Eight colours, for the tones 0 (darkest) to 7, unless said otherwise. `eye`: a glowing eye's three shades (else the
// creature's own eyes stay as they are). `own`: made from the creature's own colours, [L, a, b] in and out.
const SKINS = {
  nocturne: { // moonlight takes the colour out of things and leaves them blue; what glows still glows
    own: ([L, a, b]) => [0.1 + L * 0.64, a * 0.5 + 0.015, b * 0.35 - 0.085], keep: true,
    among: "2e222f 3e3546 625565 7f708a 9babb2 c7dcd0 313638 374e4a 0b5e65 0b8a8f 323353 484a77 4d65b4 4d9be6 8fd3ff 45293f 6b3e75 905ea9 a884f3",
  },
  twin: { own: null }, // (needs its companion's hue: twinOf)
  champion: { second: ramp("6e2727 9e4539 cd683d f79617 f79617 f9c22b f9c22b fbff86"), glow: ramp("f9c22b fbff86"), keepSecond: true },
  glyph: {
    main: ramp("2e222f 323353 323353 484a77 484a77 4d65b4 4d65b4 4d9be6"), second: ramp("2e222f 3e3546 3e3546 625565 625565 7f708a 7f708a 9babb2"),
    glow: ramp("30e1b9 8ff8e2"), eye: ramp("0b8a8f 30e1b9 8ff8e2"), letter: ramp("8ff8e2")[0], halo: ramp("0b8a8f")[0],
  },
  synth: {
    bands: ["9e4539 cd683d f79617 f9c22b fbff86", "b33831 ea4f36 fb6b1d f57d4a fbb954", "831c5d c32454 f04f78 f68181 fca790", "45293f 831c5d c32454 f04f78 ed8099",
      "45293f 6b3e75 905ea9 a884f3 eaaded", "2e222f 45293f 6b3e75 905ea9 a884f3"].map(ramp),
    glow: ramp("30e1b9 8ff8e2"), eye: ramp("0b5e65 0eaf9b 8ff8e2"),
  },
  holo: {
    bands: ["c32454 f04f78 f68181 fdcbb0", "cd683d f57d4a fca790 fdcbb0", "f79617 f9c22b fbff86 ffffff", "239063 91db69 cddf6c fbff86",
      "0b8a8f 30e1b9 8ff8e2 ffffff", "4d65b4 4d9be6 8fd3ff ffffff", "905ea9 a884f3 eaaded ffffff", "a24b6f ed8099 eaaded ffffff"].map(ramp),
    line: ramp("484a77")[0],
  },
  papercut: { own: ([L, a, b]) => [[0.5, 0.66, 0.8, 0.93][Math.min(3, Math.max(0, Math.floor((0.28 + L * 0.72 - 0.4) / 0.15)))], a * 0.75 + 0.004, b * 0.75 + 0.012], line: ramp("45293f")[0] },
  broadcast: { own: ([L, a, b]) => { const t = Math.max(0, 0.55 - L) * 1.6; return [Math.min(1, 0.06 + L * 0.98), a * 1.15 * (1 - t) - 0.05 * t, b * 1.15 * (1 - t) - 0.02 * t]; }, scan: true },
  molten: {
    main: ramp("2e222f 2e222f 313638 3e3546 3e3546 625565 625565 7f708a"), second: ramp("2e222f 45293f 45293f 6e2727 6e2727 9e4539 b33831 ea4f36"),
    glow: ramp("f79617 f9c22b"), eye: ramp("cd683d f79617 f9c22b"), crack: ramp("fb6b1d f9c22b"),
  },
  chorus: { own: ([L, a, b]) => [0.46 + L * 0.5, a * 0.72, b * 0.72], line: ramp("625565")[0] },
};
export const SKIN_KINDS = Object.keys(SKINS);

const toned = (L, tone) => 0.5 * L + 0.5 * (0.36 + tone * 0.075);
function hueOf(deg) { // a companion's hue (0..360, as beasts.js has it) as an angle in OKLab
  const f = (n) => { const k = (n + deg / 30) % 12; return 255 * (0.5 - 0.4 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  const [, a, b] = lab([f(0), f(8), f(4)]);
  return Math.atan2(b, a);
}

const tables = new Map(); // a look's colours, a skin (and hue) -> its own colours recoloured
function ownTable(info, kind, hue) {
  const lift = kind === "twin" && info.twin === "lift";
  const id = `${info.colours}|${kind}|${kind === "twin" ? `${hue}|${lift}` : ""}`;
  if (!tables.has(id)) {
    const h = kind === "twin" ? hueOf(hue) : 0;
    const glad = (L) => (lift ? Math.max(L, 0.4 + L * 0.56) : L); // (a black body in its companion's colour, not nearly black)
    const move = kind === "twin" ? ([L]) => { const c = 0.2 - Math.abs(L - 0.68) * 0.15; return [L, Math.cos(h) * c, Math.sin(h) * c]; } : SKINS[kind].own;
    // (a Twin's darks are lifted a little: on a black cat too, the companion's colour must show)
    tables.set(id, recolour(info.colours, kind === "twin" ? (v) => move([glad(toned(v[0], Math.max(0, Math.min(7, (v[0] - 0.25) * 10)))), 0, 0]) : move, SKINS[kind].among));
    if (lift) tables.get(id).set("deep", nearest([0.37, Math.cos(h) * 0.11, Math.sin(h) * 0.11]).c);
  }
  return tables.get(id);
}
const light = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const set = (px, i, c) => { px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
const pick = (list, tone) => list[Math.min(list.length - 1, Math.floor((tone * list.length) / 8))];

/**
 * A sheet of frames (RGBA `px`, `w` x `h`: the frames, the eyelids in a row below) in skin `tint` ({kind, hue}), in
 * place. `map`: the same sheet's `_skin.png`, read by readMap. `info`: the look, {cell: [width, height, ...], box, marks, colours, twin, key}.
 */
export function paintSkin(px, map, w, h, tint, info) {
  if (tint.kind === GLASS) { glassPaint(px, map, w, h, info); return; } // (the skin for beating the final boss: its own file)
  const skin = SKINS[tint.kind];
  if (!skin) return;
  const [cw, ch] = info.cell;
  const top = info.box[1], tall = Math.max(1, info.box[3] - top);
  const kind = tint.kind, own = kind === "twin" || skin.own ? ownTable(info, kind, tint.hue) : null;
  for (let i = 0, n = w * h; i < n; i++) {
    const k = i * 4;
    if (!px[k + 3] || !map[k + 3]) continue;
    const x = i % w, y = (i / w) | 0, sx = map[k], sy = map[k + 1], role = map[k + 2] >> 4, tone = map[k + 2] & 7, near = map[k + 2] & NEAR;
    const key = (px[k] << 16) | (px[k + 1] << 8) | px[k + 2], bright = light(px[k], px[k + 1], px[k + 2]);
    if (role === EYE) { // an eye stays as it is, or its colour glows if the skin's eyes do
      if (skin.eye && tone >= 5) set(px, k, skin.eye[tone - 5]); // (its pupil and its glint stay)
      continue;
    }
    if (role === OUTLINE) { if (skin.line) set(px, k, skin.line); continue; }
    if (own) {
      if (kind === "twin" && role !== MAIN && !(info.twin && role === SECOND)) continue;
      if (skin.keep && role === GLOW) continue;
      if (key === DARK && !skin.line) { if (kind === "twin" && info.twin === "lift") set(px, k, own.get("deep")); continue; }
      set(px, k, own.get(key) || nearest(lab([px[k], px[k + 1], px[k + 2]])).c);
      if (skin.scan && ((y % ch) & 1) && !near) set(px, k, darker([px[k], px[k + 1], px[k + 2]]));
      continue;
    }
    if (role === GLOW && skin.glow) { set(px, k, skin.glow[bright > 170 ? 1 : 0]); continue; }
    if (skin.bands) {
      let band;
      if (kind === "holo") band = Math.floor((sx + sy * 0.7) / 5) % skin.bands.length;
      else {
        const at = Math.max(0, Math.min(0.999, (sy - top) / tall)) * skin.bands.length;
        band = Math.floor(at);
        if (at - band > 0.7 && ((sx + sy) & 1)) band = Math.min(skin.bands.length - 1, band + 1); // (woven into the next)
      }
      const list = skin.bands[band];
      let t = kind === "holo" ? (bright > 245 ? 3 : [0, 0, 1, 1, 1, 2, 2, 2][tone]) : Math.min(list.length - 1, Math.floor((tone * list.length) / 8));
      if (kind === "synth" && !near) { // the sun's slits, wider toward the ground
        const from = top + Math.round(tall * 0.55), depth = (sy - from) / Math.max(1, tall * 0.45);
        if (sy >= from && (sy - from) % 4 < 1 + Math.round(depth * 1.2)) t = Math.max(0, t - 2);
      }
      set(px, k, list[t]);
      continue;
    }
    const list = role === SECOND || role === GLOW ? skin.second : skin.main;
    if (list) set(px, k, pick(list, tone));
    if (skin.crack && !near && crack(sx + 64, sy + 64)) set(px, k, skin.crack[hash(sx >> 2, sy >> 2, 5) < 0.35 ? 1 : 0]);
  }
  if (skin.letter || kind === "holo") stampMarks(px, map, w, h, cw, ch, skin, info.marks || []);
}
const darkOf = new Map();
function darker(c) {
  const key = (c[0] << 16) | (c[1] << 8) | c[2];
  if (!darkOf.has(key)) { const [L, a, b] = lab(c); darkOf.set(key, nearest([L - 0.13, a * 0.9, b * 0.9], new Set(PAL.filter((p) => p.v[0] > L - 0.03))) || nearest([L, a, b])); }
  return darkOf.get(key).c;
}

/** Letters (or a foil card's three glints) at the look's marks, each whole, in every frame where its spot is in view. */
function stampMarks(px, map, w, h, cw, ch, skin, marks) {
  const frames = Math.round(w / cw);
  for (let f = 0; f < frames; f++) {
    const at = (x, y) => (x < 0 || y < 0 || x >= cw || y >= ch ? -1 : (y * w + f * cw + x) * 4);
    marks.slice(0, skin.letter ? 99 : 3).forEach(([mx, my], m) => {
      // where the spot is now: the move most of its pixels made
      const votes = new Map();
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const k = at(x, y);
        if (!map[k + 3] || map[k] < mx - 1 || map[k] > mx + 3 || map[k + 1] < my - 1 || map[k + 1] > my + 4) continue;
        const v = `${x - map[k]},${y - map[k + 1]}`;
        votes.set(v, (votes.get(v) || 0) + 1);
      }
      const [move, n] = [...votes].reduce((a, b) => (b[1] > a[1] ? b : a), ["", 0]);
      if (n < 12) return; // (behind something, or bent out of shape)
      const [dx, dy] = move.split(",").map(Number);
      const shape = skin.letter ? RUNE_SHAPES[Math.floor(hash(mx, my, 22) * RUNE_SHAPES.length)] : [".o.", "o#o", ".o."];
      const dots = [];
      shape.forEach((row, y) => [...row].forEach((c, x) => { if (c !== ".") dots.push([at(mx + dx + x, my + dy + y), c, mx + dx + x, my + dy + y]); }));
      const free = (k) => k >= 0 && map[k + 3] && (map[k + 2] >> 4) !== EYE && !(map[k + 2] & NEAR);
      if (!dots.every(([k]) => free(k))) return;
      if (skin.letter) {
        const lit = new Set(dots.map(([k]) => k));
        for (const [, , x, y] of dots) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = at(x + a, y + b);
          if (!lit.has(k) && free(k) && (map[k + 2] >> 4) !== OUTLINE) set(px, k, skin.halo);
        }
        for (const [k] of dots) set(px, k, skin.letter);
      } else for (const [k, c] of dots) if (c === "#" || (map[k + 2] >> 4) !== OUTLINE) set(px, k, c === "#" ? [255, 255, 255] : rgb("fbff86"));
    });
  }
}

/** The whole creature (RGBA `px`, `w` x `h`, before what it wears goes on) finished in skin `kind`. */
export function finishSkin(px, w, h, kind) {
  const n = w * h, solid = new Uint8Array(n);
  for (let i = 0; i < n; i++) solid[i] = px[i * 4 + 3] > 0 ? 1 : 0;
  const ring = ringOf(solid, w, h);
  const far = () => { const s = solid.slice(); for (const i of ring) s[i] = 1; return ringOf(s, w, h); };
  const C = (c) => rgb(c);
  const up = (i) => i >= w && solid[i - w], left = (i) => i % w > 0 && solid[i - 1], down = (i) => i < n - w && solid[i + w], right = (i) => i % w < w - 1 && solid[i + 1];
  if (kind === "nocturne") { // the moon, up on the left, catches its edge
    for (let i = 0; i < n; i++) if (solid[i]) {
      if (!up(i)) put(px, i, C("8fd3ff")); else if (!left(i)) put(px, i, C("4d65b4"));
    }
  } else if (kind === "champion") { // gold all round: bright where the light falls, deep below
    for (const i of ring) put(px, i, C(down(i) && !up(i) ? "fbff86" : right(i) && !left(i) ? "f9c22b" : up(i) ? "cd683d" : "f79617"));
  } else if (kind === "glyph") {
    const f = far();
    for (const i of ring) put(px, i, C("0b5e65"));
    for (const i of f) put(px, i, C("30e1b9"), 0.35);
  } else if (kind === "synth") {
    const f = far();
    for (const i of ring) put(px, i, C("8ff8e2"));
    for (const i of f) put(px, i, C("f04f78"), 0.45);
  } else if (kind === "holo") {
    for (const i of ring) put(px, i, C(down(i) || right(i) ? "ffffff" : "c7dcd0"));
  } else if (kind === "papercut") {
    const paper = solid.slice();
    for (const i of ring) { put(px, i, C(down(i) || right(i) ? "ffffff" : "c7dcd0")); paper[i] = 1; }
    for (let i = 0; i < n; i++) { // its shadow on the page, 2 px down and to the right
      const x = i % w, y = (i / w) | 0;
      if (!paper[i] && x > 1 && y > 1 && paper[i - 2 * w - 2]) put(px, i, C("2e222f"), 0.34);
    }
  } else if (kind === "broadcast") { // the colours don't quite meet: blue slips left, red slips right
    for (let i = 0; i < n; i++) {
      if (solid[i]) continue;
      const x = i % w, near = (d) => x + d >= 0 && x + d < w && solid[i + d];
      if (near(1)) put(px, i, C("4d9be6"), 0.9); else if (near(-1)) put(px, i, C("e83b3b"), 0.9);
      else if (near(2)) put(px, i, C("4d65b4"), 0.55); else if (near(-2)) put(px, i, C("ae2334"), 0.55);
    }
  } else if (kind === "molten") {
    const f = far();
    for (const i of ring) put(px, i, C("6e2727"));
    for (const i of f) put(px, i, C("fb6b1d"), 0.4);
  } else if (kind === "chorus") { // two echoes trailing behind it (it faces right)
    const echo = (dx, c, a) => { for (let i = 0; i < n; i++) if (!solid[i] && (i % w) + dx < w && solid[i + dx]) put(px, i, C(c), a); };
    echo(8, "30e1b9", 0.38);
    echo(4, "f04f78", 0.5);
  }
}

/** What moves in skin `kind` right now: {rows, sweep, particles} as forms.js has them, in the game's colours. With
 * `still` (the player asked for less motion) nothing ripples, glitches or shines, and the particles hang where they are. */
export function skinAlive(kind, now, rect, seed, size, still) {
  const t = still ? 1100 : now;
  // (Broadcast's snow holds for each glitch, never flickering)
  const particles = still && kind === "broadcast" ? [] : formParticles(kind, kind === "broadcast" ? now - (now % 150) : t, rect, seed);
  for (const p of particles) p.c = inPalette(p.c);
  return { rows: still ? null : formRows(kind, now, seed, size), sweep: still ? null : formSweep(kind, now, seed, size), particles };
}
