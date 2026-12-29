// The card you press in the hand becomes the word card: it rises, grows and unfolds, and the picture of its move breaks into
// pixels that swirl up, fly over and become the letters of the word, one letter after the other as it is read.
// (The owner, 2026-12-28: "it should morph into the actual like word card ... I want it to look like magical".)
//
// Prototype cards_morph. cardmorph-ui.js calls it: it takes the hand's card as a picture (`from`), measures the word card
// (`to`) and lays one canvas over the battle. The attack, and the time a card is looked at, don't wait for any of this.
//   from    {x, y: its middle in css px from the SHEET's corner, s: css px to one of its pixels, turn: its lean in degrees,
//           leans: [{deg, pic, w, h}] it as a picture with its words at a few leans from `turn` to 0, pic: the move's picture,
//           px: css px to one of that picture's pixels in the art (cardart.js pxOf)}
//   to      {w, h, s: the word card in its own pixels, paper: its blank sheet, word: wordPicture(its big text, ..), rtl, ink: its letters' colour}
//
// WHY THERE IS NO JUMP: the word card stays the page's own element. From GROWN on it lies underneath, and the canvas covers it
// with blank papyrus. Each pixel that arrives cuts a hole, and the real letters show through. The last frame is an empty canvas.
//
// Everything is counted in cells, the big card's own pixels (`to.s` css px): whole pixels, nothing blurred or squeezed.
// morphFrame(t, plan, pen) knows no clock and no page: the same time gives the same picture.

import { ART_PX, HAND_ART, picIn } from "./cardart.js";

/** How long all of it takes, ms: the one number for making it slower or quicker. */
export const MORPH_MS = 580;
/** What happens when in it, counted for 580 ms: all of it, the way back, the plain fade, the hand going down; when the card stands, when the word can be read. */
export const MORPH = { end: 580, back: 200, fade: 140, sink: 120, lift: 45, grown: 200, read: 440 };
/** The pixels: the first letter lands at `first`, the last at `last`; one is `fly` long on its way. Then a glint along the
 *  word. `open`: the names, the hint and the buttons come up. */
const C = { first: 292, last: 414, fly: 148, spread: 18, open: [225, 410], glint: [445, 575] };
/** At most this many letter pixels at a time, and pixels that find no place in the word. */
const FLYING = 500, SPARE = 130;
export const INK = "#2e222f";
const INK_2 = "#45293f", Q = 3; // (the papyrus's inks; the size of a block of the noise)

const clamp = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const span = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const outCubic = (k) => 1 - (1 - k) ** 3;
const mix = (a, b, k) => a + (b - a) * k;
/** The same "chance" for the same place every time: 0..1. */
const chance = (x, y, z = 0) => {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1540483477)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const hex = (r, g, b) => "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
const ctxOf = (c) => c.getContext("2d", { willReadFrequently: true });
/** How late the change reaches a place `u` (0..1) across: it goes the way the word is read. */
const wave = (u, rtl) => clamp(rtl ? 1 - u : u);

/** What paints: cells in, whole screen pixels out. `k` screen px to a css px; (x0, y0) the big card's corner in css px. */
export function penOf(ctx, { x0, y0, s, k = 1 }) {
  const X = (c) => Math.round((x0 + c * s) * k), Y = (c) => Math.round((y0 + c * s) * k);
  ctx.imageSmoothingEnabled = false;
  return {
    wipe() { ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height); },
    rect(x, y, w, h, c) { const a = X(x), b = Y(y); ctx.fillStyle = c; ctx.fillRect(a, b, X(x + w) - a, Y(y + h) - b); },
    hole(x, y, w, h) { const a = X(x), b = Y(y); ctx.clearRect(a, b, X(x + w) - a, Y(y + h) - b); },
    img(im, sx, sy, sw, sh, x, y, w, h) { const a = X(x), b = Y(y); if (sw > 0 && sh > 0) ctx.drawImage(im, sx, sy, sw, sh, a, b, X(x + w) - a, Y(y + h) - b); },
  };
}

/** Where the browser put each letter of the text in `el`: {lines: [{css, text, top, bottom, left, right}] on the screen,
 *  letters: [the box of each, in the order they are read]}. */
export function linesOf(el) {
  const r = document.createRange(), lines = [], letters = [], walk = document.createTreeWalker(el, 4);
  for (let node; (node = walk.nextNode());) {
    const css = getComputedStyle(node.parentElement);
    let i = 0, last = null;
    for (const ch of node.data) {
      r.setStart(node, i); r.setEnd(node, i + ch.length); i += ch.length;
      const b = r.getClientRects()[0];
      if (!b || (!b.width && !last)) continue;
      if (last && Math.abs(last.top - b.top) < b.height / 2) { last.text += ch; last.left = Math.min(last.left, b.left); last.right = Math.max(last.right, b.right); } else lines.push(last = { css, text: ch, top: b.top, bottom: b.bottom, left: b.left, right: b.right });
      if (ch.trim() && b.width) letters.push(b);
    }
  }
  return { lines, letters };
}
/** Those lines in their own fonts, (x, y) the place on the screen that is `g`'s corner. */
export function paintLines(g, lines, x, y) {
  g.textBaseline = "alphabetic"; g.textAlign = "left";
  for (const l of lines) {
    g.font = `${l.css.fontStyle} ${l.css.fontWeight} ${l.css.fontSize} ${l.css.fontFamily}`; g.direction = l.css.direction; g.fillStyle = l.css.color;
    if ("letterSpacing" in g) g.letterSpacing = l.css.letterSpacing === "normal" ? "0px" : l.css.letterSpacing;
    const m = g.measureText(l.text); // (a letter's box is its font's ascent and descent)
    g.fillText(l.text.trim(), l.left - x, (l.top + l.bottom) / 2 - y + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
  }
}
/** The text of `el` exactly as the page draws it, as a picture: letter by letter where the browser put it, in its own fonts. So
 *  any script, several lines and right to left work without knowing about them. `origin` {left, top} on the screen, `k` screen
 *  px to a css px. -> { pic, x, y, w, h (css px from `origin`), k, letters: [{x0, x1, y0, y1}] in the order they are read } */
export function wordPicture(el, origin, k = 1) {
  const { lines, letters } = linesOf(el);
  if (!lines.length) return null;
  const pad = 16, x = Math.floor(Math.min(...lines.map((l) => l.left)) - origin.left - pad), y = Math.floor(Math.min(...lines.map((l) => l.top)) - origin.top - pad);
  const w = Math.ceil(Math.max(...lines.map((l) => l.right)) - origin.left + pad) - x, h = Math.ceil(Math.max(...lines.map((l) => l.bottom)) - origin.top + pad) - y;
  const all = Object.assign(document.createElement("canvas"), { width: Math.round(w * k), height: Math.round(h * k) }), g = ctxOf(all);
  g.scale(k, k);
  paintLines(g, lines, origin.left + x, origin.top + y);
  const d = g.getImageData(0, 0, all.width, all.height).data; // (cut to its ink)
  let x0 = all.width, y0 = all.height, x1 = -1, y1 = -1;
  for (let q = 3, n = 0; q < d.length; q += 4, n++) if (d[q]) { const px = n % all.width, py = (n / all.width) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
  if (x1 < x0) return null;
  const pic = Object.assign(document.createElement("canvas"), { width: x1 - x0 + 1, height: y1 - y0 + 1 });
  ctxOf(pic).drawImage(all, -x0, -y0);
  return { pic, x: x + x0 / k, y: y + y0 / k, w: pic.width / k, h: pic.height / k, k, letters: letters.map((b) => ({ x0: b.left - origin.left, x1: b.right - origin.left, y0: b.top - origin.top, y1: b.bottom - origin.top })) };
}
/** Is the text read from right to left: are its first line's later letters further left? */
export function readsLeft(letters) {
  const a = letters && letters[0], row = a ? letters.filter((l) => Math.abs(l.y0 - a.y0) < (a.y1 - a.y0) / 2) : [];
  return row.length > 1 && row[row.length - 1].x0 < a.x0;
}

/** The cells the word covers: { full: those with enough ink to be a pixel of a letter, thin: those with a trace } each [x, y, share] */
function cellsOf({ pic, x, y, k }, s) {
  const d = ctxOf(pic).getImageData(0, 0, pic.width, pic.height).data, sum = new Map(), cell = s * k, full = [], thin = [];
  for (let j = 0; j < pic.height; j++) for (let i = 0; i < pic.width; i++) {
    const a = d[(j * pic.width + i) * 4 + 3];
    if (a) { const key = Math.floor((x * k + i) / cell) + Math.floor((y * k + j) / cell) * 4096; sum.set(key, (sum.get(key) || 0) + a / 255); }
  }
  for (const [key, v] of sum) (v / (cell * cell) >= 0.3 ? full : thin).push([key % 4096, Math.floor(key / 4096), v / (cell * cell)]);
  return full.length ? { full, thin } : { full: thin, thin: [] };
}
/** The pixels of the move's picture that shine, without its dark ground. */
function shining(pic) {
  const d = ctxOf(pic).getImageData(0, 0, pic.width, pic.height).data, list = [];
  for (let i = 0; i < d.length; i += 4) list.push({ x: (i / 4) % pic.width, y: Math.floor(i / 4 / pic.width), c: hex(d[i], d[i + 1], d[i + 2]), l: 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2] });
  const lit = list.filter((p) => p.l >= 84);
  return lit.length > 12 ? lit : list;
}

/** Everything that can be worked out beforehand (a few ms, once, as the card is pressed). `from`, `to`: see the top. */
export function planMorph(from, to, { colours }) {
  const s = to.s, r = from.s / s, { width: PW, height: PH } = from.pic, rtl = !!to.rtl, cells = to.word ? cellsOf(to.word, s) : { full: [], thin: [] };
  const box = to.word ? { x: Math.floor(to.word.x / s) - 1, y: Math.floor(to.word.y / s) - 1, w: Math.ceil(to.word.w / s) + 3, h: Math.ceil(to.word.h / s) + 3 } : { x: to.w / 2 - 20, y: to.h / 2 - 8, w: 40, h: 16 };
  const p = { from, to, colours, r, rtl, box, start: { x: from.x / s, y: from.y / s, w: HAND_ART.w * r, h: HAND_ART.h * r }, small: picIn(from.pic, from.px), scale: Math.max(1, Math.round((2 * (from.px || ART_PX)) / s)) }; // (the picture opens to twice its size)
  const m = p.scale;
  p.at = { x: Math.round(box.x + box.w / 2 - (PW * m) / 2), y: Math.round(Math.min(box.y + box.h / 2, to.h * 0.5) - (PH * m) / 2), w: PW * m, h: PH * m };
  p.mid = { x: p.at.x + p.at.w / 2, y: p.at.y + p.at.h / 2 };

  // Which letter is a cell part of, and when is that one's turn?
  const list = (to.word && to.word.letters) || [], L = list.map((l) => ({ x0: l.x0 / s, x1: l.x1 / s, y0: l.y0 / s, y1: l.y1 / s }));
  const letterOf = (x, y) => { let best = -1, near = 1e9; L.forEach((l, i) => { const dx = x < l.x0 ? l.x0 - x : x > l.x1 ? x - l.x1 : 0, dy = y < l.y0 ? l.y0 - y : y > l.y1 ? y - l.y1 : 0, d = dx + dy * 3; if (d < near) { near = d; best = i; } }); return best; };
  const lineOf = L.map((l, i) => { let n = 0; for (let j = 1; j <= i; j++) if (Math.abs(L[j].y0 - L[j - 1].y0) > (L[j].y1 - L[j].y0) / 2) n++; return n; });

  // A long text has more pixels than may fly: two, then four go together; still too many, only its first lines fly.
  let full = cells.full.map(([x, y, v]) => { const l = letterOf(x + 0.5, y + 0.5); return { x, y, v, l, line: l < 0 ? 0 : lineOf[l] }; });
  const most = FLYING * 3, all = full.length;
  if (all > most) { let n = Math.max(0, ...lineOf); while (n > 0 && full.filter((c) => c.line <= n).length > most) n--; full = full.filter((c) => c.line <= n); p.late = L.some((l, i) => lineOf[i] > n) ? Math.min(...L.filter((l, i) => lineOf[i] > n).map((l) => l.y0)) : 1e9; } else p.late = 1e9;
  const groups = (gw, gh) => { const g = new Map(); for (const c of full) { const key = `${Math.floor(c.x / gw)},${Math.floor(c.y / gh)}`; if (!g.has(key)) g.set(key, []); g.get(key).push(c); } return [...g.values()]; };
  let size = [1, 1], g = groups(1, 1);
  for (const [a, b] of [[2, 1], [2, 2], [3, 2], [3, 3], [4, 4]]) if (g.length > FLYING) { size = [a, b]; g = groups(a, b); }
  const count = 1 + Math.max(0, ...full.map((c) => c.l)), thin = new Map(cells.thin.map((c) => [c[0] + c[1] * 4096, c]));
  const dst = g.map((c) => { const x = Math.min(...c.map((q) => q.x)), y = Math.min(...c.map((q) => q.y)), l = c[0].l, u = l < 0 ? wave((x - box.x) / box.w, rtl) : count > 1 ? l / (count - 1) : 0; return { x, y, u, cells: c }; });

  // From where: the brightest pixels if they are enough. In the order of reading on both sides: short ways, letter by letter.
  const src = [];
  for (const q of shining(from.pic)) for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) src.push({ x: p.at.x + q.x * m + i, y: p.at.y + q.y * m + j, c: q.c, l: q.l, px: q.x + q.y * PW });
  const across = (a, b) => (rtl ? b.x - a.x : a.x - b.x) || a.y - b.y, bright = src.filter((q) => q.l > 150), pool = (bright.length >= dst.length ? bright : src).sort(across), used = new Set();
  dst.sort((a, b) => a.u - b.u || across(a, b));
  p.size = size;
  p.bits = dst.map((d, i) => {
    const f = pool[Math.min(pool.length - 1, Math.floor(((i + 0.5) * pool.length) / dst.length))], near = [];
    used.add(f);
    for (const c of d.cells) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const t = thin.get(c.x + a + (c.y + b) * 4096); if (t) near.push(t); }
    const land = mix(C.first, C.last, d.u) + C.spread * (chance(d.x, d.y, 1) - 0.5), fly = C.fly - 26 * chance(d.y, d.x, 2) - 14 * (1 - d.u);
    return { f, d, near, at: land - fly, fly, wide: 0.7 + 0.6 * chance(d.x, d.y, 3), turn: (rtl ? -1 : 1) * (0.9 + 0.7 * chance(d.x, d.y, 4)) };
  });
  // The pixels the word has no room for swirl with the others and go out.
  const over = src.filter((q) => !used.has(q));
  p.spare = over.filter((q) => over.length <= SPARE || chance(q.x, q.y, 5) < SPARE / over.length).slice(0, SPARE).map((q) => ({ ...q, at: 150 + 115 * wave((q.x - p.at.x) / p.at.w, rtl) + 25 * chance(q.x, q.y, 6), turn: (rtl ? -1 : 1) * (1.5 + chance(q.x, q.y, 7)), wide: 0.9 + 0.8 * chance(q.y, q.x, 8) }));
  // Each pixel of the picture stays where it is until its first bit leaves; its dark ground goes with its neighbours.
  const until = new Map();
  for (const [px, at] of [...p.bits.map((b) => [b.f.px, b.at]), ...p.spare.map((q) => [q.px, q.at])]) until.set(px, Math.min(until.get(px) ?? 1e9, at));
  p.stays = [];
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) p.stays.push({ x, y, until: until.get(x + y * PW) ?? 150 + 115 * wave(x / PW, rtl) + 35 * chance(x, y, 9) });
  p.gone = Math.max(...p.stays.map((q) => q.until));
  p.first = Math.min(...p.stays.map((q) => q.until));
  p.solid = cells.full.filter((c) => c[2] > 0.6);
  return p;
}

/** One picture of it, `t` ms after the press (0..MORPH.end). -> { real: the page's own card may lie underneath now, bits: pixels on their way } */
export function morphFrame(t, p, pen) {
  const { from, to, colours, at, box, r } = p, { width: PW, height: PH } = from.pic, place0 = HAND_ART.pic;
  const ink = to.ink || INK_2; // (light letters on a reading check's dark sheet)
  pen.wipe();
  if (t >= MORPH.end) return { real: true, bits: 0 };
  if (t < MORPH.lift) { rise(Math.max(0, t), p, pen); return { real: false, bits: 0 }; }
  const b = growing(t, p), real = b.k >= 1;
  sheet(to.paper, b, pen);
  if (!real) ring(b, colours[2], pen);
  if (real) open(span(t, ...C.open), p, pen);

  // the picture on its way up to the word's place, growing; then what is left of it
  const w = Math.round(mix(p.small.w * r, at.w, b.k)), h = Math.round(mix(p.small.h * r, at.h, b.k)); // (always at its share of the card)
  const x = Math.round(b.x + mix(0.5, p.mid.x / to.w, b.k) * b.w - w / 2), y = Math.round(b.y + mix((place0.y + place0.h / 2) / HAND_ART.h, p.mid.y / to.h, b.k) * b.h - h / 2);
  if (t < p.first) { pen.rect(x - 1, y - 1, w + 2, h + 2, INK); pen.img(from.pic, 0, 0, PW, PH, x, y, w, h); return { real, bits: 0 }; }
  if (t < p.gone) for (const q of p.stays) if (t < q.until) { const a = Math.round((q.x * w) / PW), z = Math.round(((q.x + 1) * w) / PW), c = Math.round((q.y * h) / PH), e = Math.round(((q.y + 1) * h) / PH); pen.img(from.pic, q.x, q.y, 1, 1, x + a, y + c, z - a, e - c); }

  // round the picture's middle, a flat turn that opens a little, and over it more and more the way to the letter
  const gx = x - at.x, gy = y - at.y; // (the card may still grow by a cell or two)
  const swirl = (f, e, turn, wide) => { const an = turn * e, dx = (f.x - p.mid.x) * (1 + 0.25 * wide * e), dy = (f.y - p.mid.y) * 1.7 * (1 + 0.25 * wide * e), c = Math.cos(an), s = Math.sin(an); return [p.mid.x + gx + dx * c - dy * s, p.mid.y + gy + (dx * s + dy * c) / 1.7 - 5 * wide * Math.sin(e * Math.PI)]; };
  const place = (q, e) => { const [sx, sy] = swirl(q.f, e, q.turn, q.wide), k = smooth(clamp((e - 0.18) / 0.82)); return [Math.round(mix(sx, q.d.x, k)), Math.round(mix(sy, q.d.y, k))]; };
  const land = [], air = [];
  let bits = 0;
  for (const q of p.bits) { const e = (t - q.at) / q.fly; if (e >= 1) land.push(q); else if (e > 0) air.push([q, e]); }
  if (real) {
    if (land.length === p.bits.length) pen.hole(box.x, box.y, box.w, Math.min(box.h, p.late - box.y));
    else for (const q of land) { for (const c of q.d.cells) pen.hole(c.x, c.y, 1, 1); for (const [a, c] of q.near) pen.hole(a, c, 1, 1); }
  }
  for (const q of p.spare) {
    const e = (t - q.at) / 165;
    if (e <= 0 || e >= 1) continue;
    const [sx, sy] = swirl(q, e, q.turn, q.wide);
    bits++;
    pen.rect(Math.round(sx), Math.round(sy - 9 * e * e), 1, 1, e < 0.4 ? q.c : e < 0.75 ? colours[1] : colours[0]);
  }
  const [bw, bh] = p.size;
  for (const [q, e] of air) for (const back of [0.13, 0.065]) if (e > back) { const [a, c] = place(q, e - back); pen.rect(a, c, 1, 1, back > 0.1 ? colours[0] : ink); } // (a trail of two, dark enough for papyrus)
  for (const [q, e] of air) { const [a, c] = place(q, e); bits++; pen.rect(a, c, bw, bh, e < 0.62 ? q.f.c : e < 0.82 ? colours[0] : ink); } // (its own colour turns to ink)

  const g = span(t, ...C.glint);
  if (g > 0 && g < 1) { // (one quiet glint along the word)
    const at = mix(-3, box.w + box.h * 0.5 + 3, p.rtl ? 1 - g : g) + box.x;
    for (const [a, c] of p.solid) { const d = a + (c - box.y) * 0.5 - at; if (d >= -1 && d < 1) pen.rect(a, c, 1, 1, colours[2]); }
  }
  return { real, bits };
}

/** The first moments: the hand's own card, words and all, rises and stands up straight in whole steps. */
function rise(t, p, pen) {
  const { from, start, r } = p, k = outCubic(span(t, 0, MORPH.lift + 15)), up = Math.round(7 * r * k), lean = from.turn * (1 - k);
  const im = from.leans.reduce((a, b) => (Math.abs(b.deg - lean) < Math.abs(a.deg - lean) ? b : a)), w = im.w / p.to.s, h = im.h / p.to.s;
  pen.img(im.pic, 0, 0, im.pic.width, im.pic.height, start.x - w / 2, start.y - h / 2 - up, w, h);
}
/** Where the growing card is: whole cells, from the lifted small one to the big one's place; k 0..1. */
function growing(t, p) {
  const k = smooth(span(t, MORPH.lift, MORPH.grown)), g = outCubic(k), a = p.start, { w, h } = p.to;
  if (k >= 1) return { x: 0, y: 0, w, h, k: 1 };
  const cw = Math.round(mix(a.w, w, g)), ch = Math.round(mix(a.h, h, g));
  return { x: Math.round(mix(a.x, w / 2, g) - cw / 2), y: Math.round(mix(a.y - 7 * p.r, h / 2, g) - Math.sin(k * Math.PI) * 5 - ch / 2), w: cw, h: ch, k: g };
}
/** The sheet at any size on its way: made of the big one's four corners, so its frame is never squeezed. */
function sheet(im, b, pen) {
  const W = im.width, H = im.height, l = Math.ceil(b.w / 2), n = b.w - l, t = Math.ceil(b.h / 2), u = b.h - t;
  pen.img(im, 0, 0, l, t, b.x, b.y, l, t);
  pen.img(im, W - n, 0, n, t, b.x + l, b.y, n, t);
  pen.img(im, 0, H - u, l, u, b.x, b.y + t, l, u);
  pen.img(im, W - n, H - u, n, u, b.x + l, b.y + t, n, u);
}
/** A thin line of the element's light round the growing card, its corners cut. */
function ring(b, c, pen) {
  pen.rect(b.x + 1, b.y - 1, b.w - 2, 1, c); pen.rect(b.x + 1, b.y + b.h, b.w - 2, 1, c);
  pen.rect(b.x - 1, b.y + 1, 1, b.h - 2, c); pen.rect(b.x + b.w, b.y + 1, 1, b.h - 2, c);
}
/** Holes in the cover, more and more of them, across as the word is read: names, hint and buttons come up in them. The word's own
 *  place is left out, but for the lines of a long text that don't fly. */
function open(k, p, pen) {
  if (k <= 0) return;
  const { w, h } = p.to, b = p.box, foot = Math.min(b.y + b.h, p.late);
  for (let y = 0; y < h; y += Q) for (let x = 0, a = -1; x < w + Q; x += Q) {
    const on = x < w && 0.22 * chance(x / Q, y / Q, 10) + 0.78 * wave(x / w, p.rtl) < k && !(x + Q > b.x && x < b.x + b.w && y + Q > b.y && y < foot);
    if (on && a < 0) a = x;
    if (!on && a >= 0) { pen.hole(a, y, Math.min(x, w) - a, Math.min(Q, h - y)); a = -1; }
  }
}

/** It with a clock: starts at once, `begin` ms into it; `way` -1: from the end backwards (cancelled). `real(on)`: the word card
 *  may lie underneath now, or not; `each(t, frame)` after each picture; `done(way)`: it lies there, or is back in the hand.
 *  skip() it is there at once; back() the same way backwards from where it is; close() gone, nothing told. */
export function runMorph({ canvas, at, from, to, colours, real = () => {}, done = () => {}, each = () => {}, way = 1, begin = way > 0 ? 0 : MORPH.end, speed = MORPH.end / MORPH_MS, clock = () => performance.now(), next = (fn) => requestAnimationFrame(fn), stop = (id) => cancelAnimationFrame(id) }) {
  const k = canvas.width / (canvas.clientWidth || canvas.width), plan = planMorph(from, to, { colours }), pen = penOf(canvas.getContext("2d"), { x0: at.x, y0: at.y, s: to.s, k });
  let t0 = clock(), start = begin, id = 0, shown = null, now = start;
  const paint = (t) => { now = t; const f = morphFrame(t, plan, pen); if (f.real !== shown) real(shown = f.real); each(t, f); };
  const finish = () => { id = 0; paint(way > 0 ? MORPH.end : 0); done(way); };
  const step = () => {
    const d = (clock() - t0) * speed, t = way > 0 ? start + d : start - (d * MORPH.end) / MORPH.back;
    if (way > 0 ? t >= MORPH.end : t <= 0) { finish(); return; }
    paint(t);
    id = next(step);
  };
  paint(way > 0 ? start : Math.min(start, MORPH.end - 1));
  id = next(step);
  return {
    plan, on: () => !!id, time: () => now, way: () => way,
    skip() { if (id) { stop(id); finish(); } },
    back() { if (way < 0) return; if (id) stop(id); way = -1; start = now; t0 = clock(); id = next(step); },
    close() { if (id) stop(id); id = 0; },
  };
}
