// A played card breaks up into its own pixels (prototype card_drag; the owner, 2026-12-29, of the card dragged into the fight:
// "it like shrinks into the pixels in the card above the creature"). They stream in a short curve to over the creature's head:
//
//   it asks a flashcard   they build up the papyrus card there block by block (papyruscard.js `build` shows what has arrived)
//   it is free            they meet there as a tiny card for a blink, which goes into the creature
//
// Only a show: the move has gone off already, and nothing waits for it. One canvas over the battle, a pixel of it as large as a
// pixel of the pieces, at most 120 blocks, each a rectangle in a colour of that very card. Its picture is read once and kept.

import { HAND_ART, part, picIn, pxOf } from "./cardart.js";

/** How the blocks lie on the card ([across, down]), and how long all of it takes (ms). A tapped card's is smaller and shorter. */
export const PIXELS = { drag: { grid: [8, 11], ms: 450 }, heavy: { grid: [10, 12], ms: 450 }, tap: { grid: [6, 8], ms: 330 } };
/** Of that time: the last block leaves, every block flies, the tiny card goes into the creature. */
const LEAVE = 0.3, FLY = 0.55, INTO = 0.88, LATE_MS = 900, FADE_MS = 150, TINY = { w: 6, h: 8 };
const clamp = (k) => Math.max(0, Math.min(1, k));
const noise = (i) => ((Math.sin((i + 1) * 12.9898) * 43758.5453) % 1 + 1) % 1;

/** When block `i` leaves (0..1 of the whole time): from the top of the card down, not in rows. */
export const leavesAt = (i, [across, down]) => LEAVE * (0.65 * (Math.floor(i / across) / Math.max(1, down - 1)) + 0.35 * noise(i));
/** How far block `i` is on its way at `k` (0..1 of the whole time): 0 still on the card, 1 there. */
export const wayOf = (i, k, grid) => clamp((k - leavesAt(i, grid)) / FLY);
/** A block's place at `p` of its way from `a` to `b` {x, y}: a short curve, all of them bent to the same side. */
export function curve(a, b, p) {
  const e = p * p * (3 - 2 * p), u = 1 - e, dx = b.x - a.x, dy = b.y - a.y, bend = 0.22, cx = (a.x + b.x) / 2 - dy * bend, cy = (a.y + b.y) / 2 - Math.abs(dx) * bend;
  return { x: u * u * a.x + 2 * u * e * cx + e * e * b.x, y: u * u * a.y + 2 * u * e * cy + e * e * b.y };
}

const kept = new Map(); // (a card's picture and its blocks' colours, by what it is made of)
/** The card `art` (livebattle-ui.js dressHand) in its own pixels, and one colour of it for each block; null: not loaded yet. */
export function cardBlocks(art, [across, down]) {
  const key = `${JSON.stringify([art.face, art.pic, art.seal])}/${across}`;
  if (kept.has(key)) return kept.get(key);
  const face = part(...art.face), pic = part(...art.pic), seal = part(...art.seal);
  if (!face) return null;
  const w = face.width, h = face.height, s = w / HAND_ART.w, c = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = c.getContext("2d", { willReadFrequently: true }), p = HAND_ART.pic;
  g.imageSmoothingEnabled = false;
  g.drawImage(face, 0, 0);
  g.fillStyle = "#2e222f"; g.fillRect(Math.round(p.x * s), Math.round(p.y * s), Math.round(p.w * s), Math.round(p.h * s));
  if (pic) { const at = picIn(pic, pxOf(art.pic[0])); g.drawImage(pic, Math.round((p.x + (p.w - at.w) / 2) * s), Math.round((p.y + (p.h - at.h) / 2) * s), Math.round(at.w * s), Math.round(at.h * s)); }
  if (seal) g.drawImage(seal, 0, 0, Math.round(HAND_ART.seal * s), Math.round(HAND_ART.seal * s));
  const d = g.getImageData(0, 0, w, h).data, colours = [];
  for (let i = 0; i < across * down; i++) {
    const x = Math.floor((((i % across) + 0.5) * w) / across), y = Math.floor(((Math.floor(i / across) + 0.5) * h) / down), k = (y * w + x) * 4;
    colours.push(d[k + 3] ? `rgb(${d[k]},${d[k + 1]},${d[k + 2]})` : "#d5ae6e");
  }
  const seen = Object.assign(document.createElement("canvas"), { width: w, height: h }); // (one that is only drawn from, not read)
  seen.getContext("2d").drawImage(c, 0, 0);
  const made = { pic: seen, colours };
  kept.set(key, made);
  if (kept.size > 24) kept.delete(kept.keys().next().value);
  return made;
}

/**
 * The show over the battle `wrap`.
 *   aim()   where they go, on the screen: {x, foot, w, h: the card over the head, body: the creature's middle, asks: a flashcard is open or opening, there: its papyrus card is drawn}
 *   art()   css px of one pixel;  calm() less movement asked for;  build(b)  tells papyruscard.js what has arrived ({grid, got(i), until})
 */
export function newPixels({ wrap, aim, art, calm, build = () => {}, clock = () => performance.now() }) {
  let on = null;
  const canvas = Object.assign(document.createElement("canvas"), { className: "cd-pixels", width: 1, height: 1 }); // (there from the start: a press adds nothing to the page)
  canvas.setAttribute("aria-hidden", "true");
  wrap.append(canvas);
  const stop = () => { if (on) canvas.style.visibility = "hidden"; on = null; };
  const waiting = [];
  const warmNext = () => { const q = waiting.shift(); if (!q) return; cardBlocks(...q); setTimeout(warmNext, 60); };
  return {
    on: () => !!on,
    stop,
    /** A card has come into the hand: its picture is read now, one at a time, not as it is played. */
    warm(cardArt) { if (!waiting.length) setTimeout(warmNext, 400); for (const { grid } of Object.values(PIXELS)) waiting.push([cardArt, grid]); },
    /** The card stood at `at` {x, y: its middle, w} on the screen as it was played. `how`: "drag", "heavy", "tap". */
    go(cardArt, at, how = "drag") {
      stop();
      const { grid, ms } = PIXELS[how], made = cardArt && at && at.w && cardBlocks(cardArt, grid);
      if (!made) return false;
      const r = wrap.getBoundingClientRect(), px = Math.max(1, art());
      const w = Math.ceil(r.width / px), high = Math.ceil(r.height / px);
      if (canvas.width !== w || canvas.height !== high) { Object.assign(canvas, { width: w, height: high }); canvas.style.width = `${w * px}px`; canvas.style.height = `${high * px}px`; }
      else canvas.getContext("2d").clearRect(0, 0, w, high);
      canvas.style.visibility = "visible";
      on = { ...made, grid, ms, heavy: how === "heavy", tap: how === "tap", t0: clock(), box: r, px, at: { x: (at.x - r.left) / px, y: (at.y - r.top) / px, w: at.w / px, h: (at.w * HAND_ART.h) / HAND_ART.w / px } };
      if (!calm()) { const o = on; build({ grid, got: (i) => wayOf(i, (clock() - o.t0) / ms, grid) >= 1, until: o.t0 + ms }); }
      return true;
    },
    /** Every frame. */
    tick() {
      if (!on) return;
      const t = clock() - on.t0, g = canvas.getContext("2d"), { at, box, px, grid: [across, down], colours, pic } = on, k = t / on.ms, to = aim();
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.imageSmoothingEnabled = false;
      if (calm()) { // (a short fade here; the card over the head has its own)
        if (t >= FADE_MS) { stop(); return; }
        g.globalAlpha = 1 - t / FADE_MS; g.drawImage(pic, Math.round(at.x - at.w / 2), Math.round(at.y - at.h / 2), Math.round(at.w), Math.round(at.h)); g.globalAlpha = 1;
        return;
      }
      if (!to || (k >= 1 && (!to.asks || to.there || t > LATE_MS))) { stop(); return; }
      const X = (v) => (v - box.left) / px, Y = (v) => (v - box.top) / px, into = to.asks ? 0 : clamp((k - INTO) / (1 - INTO));
      const big = to.asks ? { w: to.w / px, h: to.h / px } : { w: TINY.w * (1 - 0.6 * into), h: TINY.h * (1 - 0.6 * into) };
      const end = { x: X(to.x), y: to.asks ? Y(to.foot) - big.h / 2 : Y(to.foot) - to.h / px / 2 + (Y(to.body) - (Y(to.foot) - to.h / px / 2)) * into }, shrunk = 1 - 0.3 * clamp(k / LEAVE);
      const cw = at.w / across, ch = at.h / down, ew = big.w / across, eh = big.h / down;
      for (let i = 0; i < colours.length; i++) {
        const c = i % across, r = Math.floor(i / across), p = wayOf(i, k, on.grid), a = { x: at.x + (c + 0.5 - across / 2) * cw * shrunk, y: at.y + (r + 0.5 - down / 2) * ch * shrunk };
        if (!p && on.tap) continue; // (a tapped card stays in the hand: only blocks leave it, no second card)
        if (!p) { g.drawImage(pic, (c * pic.width) / across, (r * pic.height) / down, pic.width / across, pic.height / down, Math.floor(a.x - (cw * shrunk) / 2), Math.floor(a.y - (ch * shrunk) / 2), Math.ceil(cw * shrunk) + 1, Math.ceil(ch * shrunk) + 1); continue; }
        if (p >= 1 && to.there) continue; // (it is part of the papyrus card now)
        const b = { x: end.x + (c + 0.5 - across / 2) * ew, y: end.y + (r + 0.5 - down / 2) * eh }, q = p >= 1 ? b : curve(a, b, p);
        const small = on.heavy && i % 3 === 0 ? 3 : 2, first = on.tap ? 1 : clamp(p * 3), last = clamp((p - 0.8) * 5), side = (from, till) => Math.max(1, Math.round((from + (small - from) * first) * (1 - last) + Math.ceil(till) * last));
        const w = side(cw * shrunk, ew), h = side(ch * shrunk, eh);
        g.fillStyle = on.heavy && i % 3 === 0 && p < 1 ? "#fbff86" : colours[i];
        g.fillRect(Math.round(q.x - w / 2), Math.round(q.y - h / 2), w, h);
      }
      if (on.heavy && k > 0.55 && k < 1) { // (held to the full: light runs in round the place where they meet)
        const m = 1 - (k - 0.55) / 0.45, dx = big.w / 2 + 2 + 9 * m, dy = big.h / 2 + 2 + 9 * m;
        g.fillStyle = "#f9c22b";
        for (let j = 0; j < 12; j++) { const w = (j / 12) * Math.PI * 2; g.fillRect(Math.round(end.x + Math.cos(w) * dx) - 1, Math.round(end.y + Math.sin(w) * dy) - 1, 2, 2); }
      }
    },
  };
}
