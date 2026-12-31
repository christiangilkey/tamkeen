// The sea over a way that lies bare for a while (prototype tide_walk: the path to the Tide leviathan's island). DRAWING ONLY.
//
// In plain words. The water that will lie over the path once the sea is closed again is worked out ahead, piece by piece,
// with the game's own water (newwater.js), so it IS the picture the ground will have in the end: its depth, its glints, its
// shores, moving in the same loop. It is laid over the path pixel by pixel: every pixel knows how far along the way it lies
// and how near the middle, and the sea's edge passes it at one moment. So while it closes the water runs in from both sides
// towards the middle, from the bell to the island; the sand just before it is wet and dark, a line of foam runs along the
// edge. While it opens the same edge goes the other way: the middle lies bare first.
//
// Nothing is seen half made. The edge never goes on into a stretch whose water, or whose ground under it, isn't ready: on a
// slow phone it waits there. And the cover stays till the ground under it has turned to water for good.
import { T, PIECE } from "./softground.js";
import { KEPT } from "./newwater.js";
import { measure, onLine } from "./bossplace-tide.js";

export const SEA = {
  round: 4,      // so many tiles round the path the water is another one with the path gone (its depth, its old shore)
  half: 38, lead: 36, // half the path's width; how far the edge is ahead at the sides (closing), or in the middle (opening), px
  foam: 3, wet: 14,   // the foam's line, and the wet sand along it (px)
  pace: 1500, last: 420, // the edge's greatest speed as it opens; and over the last stretch, once the player is on the island (px a second)
  late: 3,       // s the ground waits for the cover at most
};
const FOAM = 0xffffffff, LIP = 0xffd0dcc7, WET = 0x462f222e, NEVER = 1e9; // (as a canvas keeps them: red last)
/** The edge is no ruler's line: a few px this way and that, the same at every moment. */
export const wave = (x, y) => Math.sin(x * 0.09) * 4 + Math.sin(y * 0.11 + 2) * 4 + Math.sin(x * 0.31 + 1) * 2 + Math.sin(x * 0.67 + y * 0.2) * 1.5;
/** When the edge passes a spot: `shut`: as the sea comes in (sides first), `open`: as it draws back (middle first). `s`, `off`: onLine's. */
export function passes({ s, off }, x, y) { const u = Math.min(1, off / SEA.half), w = wave(x, y); return { shut: s + SEA.lead * (1 - u) + w, open: s + SEA.lead * u + w }; }
/** The furthest any spot's moment can be from how far along it is. */
const SPAN = SEA.lead + 12;

/** `d`: { map, canvas, show, calm, make(q, planOf), bake(world, x0, y0, w, h), dry(x0, y0, w, h), world() } from softwater.js. */
export function seaCover(d) {
  const { map, canvas } = d; let q = null, mask = null, over = null, marks = [], moon = null; const holes = [];
  function begin(w) {
    const path = new Map(w.path), as = new Map([...(w.isle ? w.isle() : []), ...path]), at = new Map(), m = measure(w.line), R = SEA.round;
    for (const i of path.keys()) { const tx = i % map.cols, ty = Math.floor(i / map.cols), s = onLine(w.line, m, { x: tx * T + 8, y: ty * T + 8 }).s;
      for (let b = Math.floor((ty - R) / 8); b <= Math.floor((ty + R) / 8); b++) for (let a = Math.floor((tx - R) / 8); a <= Math.floor((tx + R) / 8); a++) {
        if (a < 0 || b < 0 || a * PIECE >= map.cols * T || b * PIECE >= map.rows * T) continue;
        const k = b * 1024 + a, X0 = a * PIECE, Y0 = b * PIECE, X1 = Math.min(map.cols * T, X0 + PIECE), Y1 = Math.min(map.rows * T, Y0 + PIECE);
        let e = at.get(k); if (!e) at.set(k, (e = { k, a, b, x0: X1, y0: Y1, x1: X0, y1: Y0, s: NEVER }));
        e.x0 = Math.min(e.x0, Math.max(X0, (tx - R) * T)); e.y0 = Math.min(e.y0, Math.max(Y0, (ty - R) * T)); e.x1 = Math.max(e.x1, Math.min(X1, (tx + R + 1) * T)); e.y1 = Math.max(e.y1, Math.min(Y1, (ty + R + 1) * T)); e.s = Math.min(e.s, s);
      } }
    q = { key: w.line, m, as, low: [...as.keys()], line: w.line, list: [...at.values()].sort((a, b) => a.s - b.s).map((e) => ({ ...e, w: e.x1 - e.x0, h: e.y1 - e.y0 })), world: null, it: null, n: 0, ready: false, open: null, shut: null, born: null, at: null };
  }
  function* one(e) {
    const p = yield* d.bake(q.world, e.x0, e.y0, e.w, e.h), n = e.w * e.h, shut = new Float32Array(n), open = new Float32Array(n); yield true;
    e.shut0 = e.open0 = NEVER; e.shut1 = e.open1 = -NEVER;
    for (let y = 0, i = 0; y < e.h; y++) { for (let x = 0; x < e.w; x++, i++) {
      const X = e.x0 + x, Y = e.y0 + y, t = passes(onLine(q.line, q.m, { x: X, y: Y }), X, Y); shut[i] = t.shut; open[i] = t.open;
      if (t.shut < e.shut0) e.shut0 = t.shut; if (t.shut > e.shut1) e.shut1 = t.shut; if (t.open < e.open0) e.open0 = t.open; if (t.open > e.open1) e.open1 = t.open;
    } if (y % 24 === 23) yield true; }
    Object.assign(e, { water: p || null, shut, open, made: true });
  }
  /** Makes the water ahead, `ms` of it. */
  function work(ms, planOf) {
    const t0 = performance.now();
    while (q && !q.ready) {
      if (!q.it) { if (!q.world) q.it = d.make(q, planOf); else { const e = q.list[q.n]; if (!e) { q.ready = true; return; } q.it = one(e); } }
      if (performance.now() - t0 >= ms) return;
      const had = !!q.world, r = q.it.next(); if (r.done) { q.it = null; if (had) q.n++; } else if (r.value === false) return;
    }
  }
  /** Which of its spots are land in the ground as it is laid now and sea afterwards: only there is foam, and wet sand (the island's own sand stays as it is). */
  function dryOf(e) { const w = d.world(); if (e.dryOf !== w) { e.dryOf = w; e.dry = d.dry(e.x0, e.y0, e.w, e.h); const stays = d.dry(e.x0, e.y0, e.w, e.h, q.world); for (let i = 0; i < stays.length; i++) if (stays[i]) e.dry[i] = 0; } return e.dry; }
  const sheet = (was, w, h) => { if (was && was.w >= w && was.h >= h) return was; const c = canvas(PIECE, PIECE), g = c.getContext("2d", KEPT), im = new ImageData(PIECE, PIECE); return { c, g, im, px: new Uint32Array(im.data.buffer), w: PIECE, h: PIECE }; };
  /** One piece the edge runs through now: its water where the sea lies, and the foam and the wet sand along it. */
  function part(ctx, e, pic, when, front, closing) {
    mask = sheet(mask, e.w, e.h); over = sheet(over, e.w, e.h); const dry = dryOf(e), M = mask.px, O = over.px; M.fill(0); O.fill(0);
    for (let y = 0, i = 0; y < e.h; y++) for (let x = 0, o = y * PIECE; x < e.w; x++, i++, o++) {
      const k = closing ? front - when[i] : when[i] - front; // (over 0: under water)
      if (k >= 0) { M[o] = 0xff000000; if (k < SEA.foam && dry[i]) O[o] = k < 2 ? FOAM : LIP; } else if (k > -SEA.wet && dry[i] && (k > -SEA.wet / 2 || ((e.x0 + x + e.y0 + y) & 1))) O[o] = WET; // (thinning out)
    }
    const put = (s) => { s.g.globalCompositeOperation = "source-over"; s.g.putImageData(s.im, 0, 0); };
    put(over); ctx.drawImage(over.c, 0, 0, e.w, e.h, e.x0, e.y0, e.w, e.h); if (!pic) return;
    const lie = holes[marks.length] || (holes[marks.length] = canvas(PIECE, PIECE)), lg = lie.getContext("2d", KEPT); put(mask); lg.clearRect(0, 0, PIECE, PIECE); lg.drawImage(mask.c, 0, 0); marks.push({ e, lie });
    mask.g.globalCompositeOperation = "source-in"; mask.g.drawImage(pic.c, 0, 0, pic.w, pic.h, pic.x - e.x0, pic.y - e.y0, pic.w, pic.h);
    ctx.drawImage(mask.c, 0, 0, e.w, e.h, e.x0, e.y0, e.w, e.h);
    for (let o = 0; o < O.length; o++) if (O[o] === WET) O[o] = 0; // (the foam lies on the water too)
    put(over); ctx.drawImage(over.c, 0, 0, e.w, e.h, e.x0, e.y0, e.w, e.h);
  }
  /**
   * Every frame. `w`: {line, path: [[tile, its water]], bare: the ground has been changed to sand, open: how far it is to have
   * drawn back by now (null: not begun), shut: how far it is to have come in (null: not begun; Infinity: for good)}.
   * `base(k, a, b)`: whether the ground of that piece is as the map says now. Returns where the edges are: {open, shut} as drawn.
   */
  function draw(ctx, w, now, view, planOf, base) {
    if (!q || q.key !== w.line) { if (w.shut != null) return null; begin(w); }
    marks = []; if (q.over) return q.over;
    const first = q.at == null, dt = first ? 0 : Math.min(0.1, Math.max(0, (now - q.at) / 1000)); q.at = now;
    work(w.bare && w.open !== Infinity ? 8 : w.shut != null ? 8 : 3, planOf);
    if (!w.bare) return null;
    if (q.born == null) q.born = now;
    const seen = q.list.filter((e) => e.x0 < view.x1 && e.x1 > view.x0 && e.y0 < view.y1 && e.y1 > view.y0), laid = (e) => base(e.k, e.a, e.b), wait = !q.ready && now - q.born < SEA.late * 1000;
    if (q.open == null) q.open = first && w.open === Infinity ? Infinity : -SPAN;
    if (w.shut == null || q.open !== Infinity) { // (drawing back)
      let to = w.open == null ? -SPAN : w.open; if (w.shut != null) to = Infinity;
      if (q.open !== Infinity) {
        const end = q.m.len + 2 * SPAN; let stop = wait ? -SPAN : end; for (const e of seen) if (!laid(e)) stop = Math.min(stop, e.s - T - SPAN);
        q.open = d.calm() ? (stop >= end && to === Infinity ? Infinity : -SPAN) : Math.min(end, Math.max(q.open, Math.min(to, stop, q.open + SEA.pace * dt))); if (q.open >= end) q.open = Infinity;
      }
    }
    if (w.shut != null && q.open === Infinity) { // (coming in)
      const end = q.m.len + 2 * SPAN; if (q.shut == null) q.shut = d.calm() ? -2 * SPAN : w.shut - 2 * SPAN;
      let stop = end; if (!q.ready) { const e = q.list[q.n]; if (e) stop = e.s - T - SPAN; }
      q.shut = d.calm() ? (w.shut === Infinity ? end : q.shut) : Math.max(q.shut, Math.min(stop, w.shut === Infinity ? q.shut + SEA.last * dt : w.shut));
      if (q.shut >= end && w.shut === Infinity && w.gone && q.list.every(laid)) { q.over = { open: Infinity, shut: Infinity }; q.list = []; q.world = q.as = null; return q.over; }
    }
    const closing = q.shut != null, parts = seen.filter((e) => e.made && (closing ? q.shut > e.shut0 - SEA.wet && !(w.gone && laid(e)) : q.open !== Infinity && q.open < e.open1 + SEA.wet));
    if (parts.length) {
      const pics = [], wet = parts.map((e) => e.water).filter(Boolean); d.show.draw({ drawImage: (c, a, b, pw, ph, x, y) => pics.push({ c, w: pw, h: ph, x, y }) }, wet, now, { still: d.calm() });
      for (const e of parts) {
        const pic = e.water ? pics[wet.indexOf(e.water)] : null, all = closing ? q.shut - SEA.foam >= e.shut1 : q.open + SEA.foam <= e.open0;
        if (all) { marks.push({ e, lie: null }); if (pic) ctx.drawImage(pic.c, 0, 0, pic.w, pic.h, pic.x, pic.y, pic.w, pic.h); } else part(ctx, e, pic, closing ? e.shut : e.open, closing ? q.shut : q.open, closing);
      }
    }
    return { open: q.open, shut: q.shut };
  }
  /** The glints the light leaves on the water at night (softwater.js things): those of the old water under the cover go, its own come. */
  function glow(g) {
    for (const { e, lie } of marks) {
      g.globalCompositeOperation = "destination-out"; if (lie) g.drawImage(lie, 0, 0, e.w, e.h, e.x0, e.y0, e.w, e.h); else g.fillRect(e.x0, e.y0, e.w, e.h);
      g.globalCompositeOperation = "source-over"; if (!e.water) continue; if (!lie) { d.show.glow(g, [e.water], 1); continue; }
      moon = moon || canvas(PIECE, PIECE); const c = moon.getContext("2d", KEPT); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.clearRect(0, 0, PIECE, PIECE); c.setTransform(1, 0, 0, 1, -e.x0, -e.y0); d.show.glow(c, [e.water], 1); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "destination-in"; c.drawImage(lie, 0, 0);
      g.drawImage(moon, 0, 0, e.w, e.h, e.x0, e.y0, e.w, e.h);
    }
  }
  return { draw, glow, /** Its waters drawn in this frame. */ waters: () => marks.map((m) => m.e.water).filter(Boolean), /** Whether the ground is to wait a moment with its change: the water that hides it isn't ready. */ holds: (now) => !!q && !q.ready && !q.over && q.shut == null && (q.born == null || now - q.born < SEA.late * 1000), /** While it opens: the way's own windows, to be laid first. */ opening: () => !!q && !q.over && q.born != null && q.open !== Infinity, list: () => (q ? q.list : []), get q() { return q; } };
}
