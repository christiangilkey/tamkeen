// What a warning on Adventure's ground must look like: the ground that really hurts, no more and no less (the skill
// boss-design's rule 2: "it only hurts where the warning was drawn"; the coordinator, 2026-12-24). The rules count a
// creature as struck when its small body, a circle at its feet, touches an attack's shape; the screen drew the bare
// shape, so a creature whose feet stood just outside the red was still hit: 5 px outside it for a foe's or a boss's
// attack, 9 px for a rolling ring, 6 px for an area's own dangers (and the lightning's and the rock's pictures were
// smaller still). So the outlines here are the shapes grown by the body: feet outside the line are never hurt, feet
// inside it are. Only the drawing changed; who is struck is as it was. Raids draw their own (livebattle-ui.js zonePath).
// No screen code: the screen hands in its canvas. tests/js/hurtshape.test.mjs compares each with its rule, dot by dot.
import { HIT_R } from "./crowdbattle.js";
import { gapSides, gapHalf } from "./ringshape.js";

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
      const inner = Math.max(0, Math.min(z.r0, z.r1) - RING_EXTRA), outer = Math.max(z.r0, z.r1) + RING_EXTRA;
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
    default: return false;
  }
}

/** For a ring with no way through (Bottled Storm, Crystal Ring, Split Fog, White Noise): it never reaches the ground close
 * round the foe, and nothing said so. Arrowheads on its inner edge pointing in, as the way through others has: [{x, y, a}]. */
export function innerArrows(z, slide = 0) {
  if (z.kind !== "ring" || z.gap > 0 || !(z.r1 > z.r0)) return [];
  const r = Math.max(8, z.r0 - RING_EXTRA) + 8 - 10 * (((slide % 1) + 1) % 1);
  return Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4 + Math.PI / 8; return { x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r, a: a + Math.PI }; });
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
