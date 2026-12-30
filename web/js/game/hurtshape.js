// What a warning on Adventure's ground must look like: the ground that really hurts, no more and no less (the skill
// boss-design's rule 2: "it only hurts where the warning was drawn"; the coordinator, 2026-12-24). The rules count a
// creature as struck when its small body, a circle at its feet, touches an attack's shape; the screen drew the bare
// shape, so a creature whose feet stood just outside the red was still hit: 5 px outside it for a foe's or a boss's
// attack, 9 px for a rolling ring, 6 px for an area's own dangers (and the lightning's and the rock's pictures were
// smaller still). So the outlines here are the shapes grown by the body: feet outside the line are never hurt, feet
// inside it are. Only the drawing changed; who is struck is as it was. Raids and their patterns (stripes, petals, a word)
// are drawn from here too since 2026-12-25.
// No screen code: the screen hands in its canvas. tests/js/hurtshape.test.mjs compares each with its rule, dot by dot.
import { HIT_R } from "./crowdbattle.js";
import { HALF_REACH, LOST_WORDS, SPIRAL_MAX, SPIRAL_R0 } from "./raid.js";
import { gapSides, gapHalf, solidFrom } from "./ringshape.js";

/** How far outside (and inside) a ring's own edges it still strikes a creature's feet, px. */
export const RING_EXTRA = 4 + HIT_R;
const FULL = Math.PI * 2; // (a ring's rolling front is 8 px across: crowdbattle.js inside)

function box(ctx, x, y, dx, dy, from, to, half) {
  const p = (u, w) => [x + dx * u - dy * w, y + dy * u + dx * w];
  const pts = [p(from, -half), p(to, -half), p(to, half), p(from, half)];
  ctx.moveTo(...pts[0]); for (const q of pts.slice(1)) ctx.lineTo(...q); ctx.closePath();
}

/** A foe's or a boss's attack, as it hurts, put on `ctx`'s path; false when it is not one of these shapes. `view`: the
 * part of the world in the window (for the one that strikes everywhere but one spot). */
export function attackPath(ctx, z, view = null) {
  switch (z.kind) {
    case "circle": ctx.moveTo(z.x + z.r + HIT_R, z.y); ctx.arc(z.x, z.y, z.r + HIT_R, 0, FULL); return true;
    case "line": box(ctx, z.x, z.y, z.dx, z.dy, -HIT_R, z.len + HIT_R, z.w / 2 + HIT_R); return true;
    case "cone": { // the wedge, with the body's width along both edges and round its point
      const a = Math.atan2(z.dy, z.dx), R = z.r + HIT_R, more = Math.asin(Math.min(1, HIT_R / R));
      ctx.moveTo(z.x + Math.cos(a - z.half - more) * R, z.y + Math.sin(a - z.half - more) * R);
      ctx.arc(z.x, z.y, R, a - z.half - more, a + z.half + more);
      ctx.arc(z.x, z.y, HIT_R, a + z.half + Math.PI / 2, a - z.half - Math.PI / 2 + FULL);
      ctx.closePath(); return true;
    }
    case "safe": {
      const v = view || { x0: z.x - 400, y0: z.y - 400, x1: z.x + 400, y1: z.y + 400 };
      ctx.moveTo(v.x0 - 32, v.y0 - 32); ctx.lineTo(v.x1 + 32, v.y0 - 32); ctx.lineTo(v.x1 + 32, v.y1 + 32); ctx.lineTo(v.x0 - 32, v.y1 + 32); ctx.closePath();
      for (const q of z.spots || [z]) { const r = Math.max(4, q.r - HIT_R); ctx.moveTo(q.x + r, q.y); ctx.arc(q.x, q.y, r, 0, FULL, true); } // (`spots`: several, never over each other)
      return true;
    }
    case "ring": {
      const outer = Math.max(z.r0, z.r1) + RING_EXTRA, inner = Math.max(0, Math.min(z.r0, z.r1) - RING_EXTRA, Math.min(outer, solidFrom(z.gap)));
      if (!(z.gap > 0)) {
        ctx.moveTo(z.x + outer, z.y); ctx.arc(z.x, z.y, outer, 0, FULL);
        if (inner > 0) { ctx.moveTo(z.x + inner, z.y); ctx.arc(z.x, z.y, inner, 0, FULL, true); }
        return true;
      }
      const [left, right] = gapSides(z, inner, outer), ho = gapHalf(z.gap, outer), hi = gapHalf(z.gap, inner);
      ctx.moveTo(...right[0]); for (const p of right.slice(1)) ctx.lineTo(...p);
      ctx.arc(z.x, z.y, outer, z.gapAt + ho, z.gapAt - ho + FULL);
      for (const p of left.slice(0, -1).reverse()) ctx.lineTo(...p);
      if (inner > 0 && hi < Math.PI) ctx.arc(z.x, z.y, inner, z.gapAt - hi + FULL, z.gapAt + hi, true);
      ctx.closePath(); return true;
    }
    default: return patternPath(ctx, z, view || { x0: z.x - 400, y0: z.y - 400, x1: z.x + 400, y1: z.y + 400 });
  }
}

/** For a ring with no way through (Bottled Storm, Crystal Ring, Split Fog, White Noise): it never reaches the ground close
 * round the foe, and nothing said so. Arrowheads on its inner edge pointing in, as the way through others has: [{x, y, a}]. */
export function innerArrows(z, slide = 0) {
  if (z.kind !== "ring" || z.gap > 0 || !(z.r1 > z.r0)) return [];
  const r = Math.max(8, z.r0 - RING_EXTRA) + 8 - 10 * (((slide % 1) + 1) % 1);
  return Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4 + Math.PI / 8; return { x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r, a: a + Math.PI }; });
}

/** The Lost Word's outline: closed loops round its strokes (in grid cells), each running clockwise on the screen round
 * a stroke and the other way round a hole, so filling "nonzero" gives the letters with their holes. Made once a word. */
const wordLoops = (() => {
  const made = new Map();
  return (g) => {
    if (made.has(g)) return made.get(g);
    const on = (i, j) => j >= 0 && j < g.rows.length && i >= 0 && i < g.rows[0].length && g.rows[j][i] === "#";
    const from = new Map(); // "x,y" -> edges starting there
    const add = (x0, y0, x1, y1) => { const k = `${x0},${y0}`; if (!from.has(k)) from.set(k, []); from.get(k).push([x1, y1]); };
    g.rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch !== "#") return;
      if (!on(i, j - 1)) add(i, j, i + 1, j);
      if (!on(i + 1, j)) add(i + 1, j, i + 1, j + 1);
      if (!on(i, j + 1)) add(i + 1, j + 1, i, j + 1);
      if (!on(i - 1, j)) add(i, j + 1, i, j);
    }));
    const loops = [];
    for (const [k, outs] of from) {
      while (outs.length) {
        const start = k.split(",").map(Number), pts = [start];
        let [x, y] = outs.pop();
        while (`${x},${y}` !== k) { pts.push([x, y]); const next = from.get(`${x},${y}`); if (!next || !next.length) break; [x, y] = next.pop(); }
        loops.push(pts);
      }
    }
    made.set(g, loops);
    return loops;
  };
})();
/** A raid boss's pattern as it hurts (crowdbattle.js inPattern): one closed piece per part, all drawn the same way round
 * and holes the other way ("nonzero"); one that reaches across the whole arena, as far as the screen shows. */
function patternPath(ctx, z, view) {
  const E = HIT_R, poly = (pts) => { pts.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y)); ctx.closePath(); };
  const corners = [[view.x0, view.y0], [view.x1, view.y0], [view.x1, view.y1], [view.x0, view.y1]];
  const span = (ang) => { // the screen's corners in a frame turned to `ang` round the zone's middle: along (u) and across (w) its lines
    const c = Math.cos(ang), s = Math.sin(ang), us = corners.map(([x, y]) => (x - z.x) * c + (y - z.y) * s), ws = corners.map(([x, y]) => -(x - z.x) * s + (y - z.y) * c);
    return { c, s, u0: Math.min(...us), u1: Math.max(...us), w0: Math.min(...ws), w1: Math.max(...ws) };
  };
  const at = (f, u, w) => [z.x + u * f.c - w * f.s, z.y + u * f.s + w * f.c];
  const stripes = (ang) => {
    const f = span(ang), h = z.w / 2 + E;
    for (let i = Math.floor((f.w0 - z.off - h) / z.period); z.off + i * z.period <= f.w1 + h; i++) { const m = z.off + i * z.period; poly([at(f, f.u0, m - h), at(f, f.u1, m - h), at(f, f.u1, m + h), at(f, f.u0, m + h)]); }
  };
  switch (z.kind) {
    case "half": { const f = span(z.angle - Math.PI / 2), reach = (z.len || HALF_REACH) + E; poly([at(f, f.u0, -E), at(f, f.u1, -E), at(f, f.u1, reach), at(f, f.u0, reach)]); return true; } // (u along the line, w out from it)
    case "stripes": stripes(z.angle); return true;
    case "grid": stripes(z.angle); stripes(z.angle + Math.PI / 2); return true;
    case "checker": { // (each square with its corners cut, as a round body meets them)
      const f = span(z.angle), n = z.cell, k = E * Math.SQRT1_2;
      for (let i = Math.floor(f.u0 / n) - 1; i * n <= f.u1 + E; i++) for (let j = Math.floor(f.w0 / n) - 1; j * n <= f.w1 + E; j++) {
        if ((((i + j + (z.par || 0)) % 2) + 2) % 2 !== 0) continue;
        const a = i * n, b = j * n, c = a + n, d = b + n;
        poly([[a, b - E], [c, b - E], [c + k, b - k], [c + E, b], [c + E, d], [c + k, d + k], [c, d + E], [a, d + E], [a - k, d + k], [a - E, d], [a - E, b], [a - k, b - k]].map(([u, w]) => at(f, u, w)));
      }
      return true;
    }
    case "petals":
      if (z.heart) { ctx.moveTo(z.x + z.heart + E, z.y); ctx.arc(z.x, z.y, z.heart + E, 0, FULL); }
      for (let i = 0; i < z.n; i++) {
        const ang = z.rot + (i * FULL) / z.n, ca = Math.cos(ang), sa = Math.sin(ang), rx = z.pr * 1.5, ry = z.pr * 0.75, pts = [];
        for (let q = 0; q < 48; q++) { const t = (q / 48) * FULL, nx = Math.cos(t) / rx, ny = Math.sin(t) / ry, l = Math.hypot(nx, ny), p = z.r + Math.cos(t) * rx + (nx / l) * E, w = Math.sin(t) * ry + (ny / l) * E; pts.push([z.x + ca * p - sa * w, z.y + sa * p + ca * w]); }
        poly(pts);
      }
      return true;
    case "spiral": {
      const h = z.w / 2 + E; let way = 0; // which way round the arms run, so the middle's disc joins them
      for (let arm = 0; arm < z.arms; arm++) {
        const base = z.rot + (arm * FULL) / z.arms, end = (SPIRAL_MAX + z.w - SPIRAL_R0) / z.pitch, out = [], back = [], n = Math.ceil(end / 0.12);
        for (let q = 0; q <= n; q++) { const th = (end * q) / n, r = SPIRAL_R0 + z.pitch * th, c = Math.cos(base + th), s = Math.sin(base + th), r0 = Math.max(0, r - h); out.push([z.x + c * (r + h), z.y + s * (r + h)]); back.push([z.x + c * r0, z.y + s * r0]); }
        const pts = [...out, ...back.reverse()]; poly(pts);
        for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; way += ax * by - bx * ay; }
      }
      ctx.moveTo(z.x + SPIRAL_R0 + h, z.y); ctx.arc(z.x, z.y, SPIRAL_R0 + h, 0, FULL, way < 0); // where the arms meet
      return true;
    }
    case "cross":
      for (let i = 0; i < z.n; i++) { const a = z.rot + (i * FULL) / z.n; box(ctx, z.x, z.y, Math.cos(a), Math.sin(a), -E, z.len, z.w / 2 + E); }
      return true;
    case "bands":
      for (let i = 0; i < z.n; i++) {
        const r = z.r0 + i * z.apart, far = r + z.w / 2 + E, near = r - z.w / 2 - E;
        ctx.moveTo(z.x + far, z.y); ctx.arc(z.x, z.y, far, 0, FULL);
        if (near > 0) { ctx.moveTo(z.x + near, z.y); ctx.arc(z.x, z.y, near, 0, FULL, true); } // (the first: a disc)
      }
      return true;
    case "word": { // The Lost Word: its letters; step 2, the fog round them with the letters left clear, as wide as a body fits
      const g = LOST_WORDS[z.glyph]; if (!g) return true;
      const wide = g.rows[0].length * z.cell, tall = g.rows.length * z.cell, ox = z.x - wide / 2, oy = z.y - tall / 2, by = z.neg ? -E : E, m = z.neg ? z.r + E : 0;
      if (z.neg) ctx.rect(ox - m, oy - m, wide + 2 * m, tall + 2 * m);
      for (const loop of wordLoops(g)) { // every edge moved out from its stroke (in, for the clear track)
        const n = loop.length, out = loop.map(([i, j], q) => {
          const [pi, pj] = loop[(q + n - 1) % n], [ni, nj] = loop[(q + 1) % n]; let x = ox + i * z.cell, y = oy + j * z.cell;
          const a = [Math.sign(i - pi), Math.sign(j - pj)], c = [Math.sign(ni - i), Math.sign(nj - j)]; // (clockwise on the screen: outside lies to the left of the way it runs)
          x += by * (a[1] || c[1]); y -= by * (a[0] || c[0]);
          return [x, y, a[0] === c[0] && a[1] === c[1]];
        });
        poly(z.neg ? out.reverse() : out);
      }
      return true;
    }
    default: return false;
  }
}

/** One of an area's own dangers (advhazards.js) as it hurts: its shape grown by `pad` (HURT_PAD), and for a cart the
 * whole lane it will run down. False for the ones that only cover ground (the tide, a gate, the ink: drawn exactly). */
export function dangerPath(ctx, s, pad) {
  if (s.kind === "circle" && s.line) {
    const l = s.line, r = s.r + pad, a = Math.atan2(l.dy, l.dx), x1 = l.x + l.dx * l.len, y1 = l.y + l.dy * l.len;
    ctx.moveTo(l.x + Math.cos(a + Math.PI / 2) * r, l.y + Math.sin(a + Math.PI / 2) * r);
    ctx.arc(l.x, l.y, r, a + Math.PI / 2, a + Math.PI * 1.5);
    ctx.arc(x1, y1, r, a - Math.PI / 2, a + Math.PI / 2);
    ctx.closePath(); return true;
  }
  if (s.kind === "circle") { ctx.moveTo(s.x + s.r + pad, s.y); ctx.arc(s.x, s.y, s.r + pad, 0, FULL); return true; }
  if (s.kind === "line") { box(ctx, s.x, s.y, s.dx, s.dy, -pad, s.len + pad, s.w / 2 + pad); return true; }
  return false;
}
