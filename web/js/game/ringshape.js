// The shape of a ring attack on the ground (raids and Adventure: Babble Wave, Flare, Thicket Ring, Whirlpool...), as the
// rules judge it. A ring has a way through: a lane `gap` px wide, the same width all along (crowdbattle.js inside).
// The screen used to draw it as a wedge worked out once, at the ring's outer end: a sliver of about 10 degrees that
// closed to nothing near the boss and looked like a piece of the circle had been forgotten (the owner, 2026-12-23: "a
// small sliver that's like 10 degrees big, and the circle that's just like missing for some reason. It just looks
// unfinished and weird"). For a ring that closes inwards (Bottle Undertow) the same sum gave a wedge of 65 degrees,
// ground shown safe that wasn't. No screen code here: the screen hands in its canvas.

/** Half the way through a ring at `r` px from its middle, as an angle: gap / 2 px along the circle, as the rule counts it. */
export const gapHalf = (gap, r) => (gap > 0 ? Math.min(Math.PI, gap / 2 / Math.max(r, 1)) : 0);

/** From how far out there is any ground a ring strikes: closer to the middle its way through goes all the way round. */
export const solidFrom = (gap) => (gap > 0 ? gap / 2 / Math.PI : 0);

/** A ring attack's edges, nearer the middle first (one that closes inwards starts at its outer end). */
export const ringEdges = (z) => ({ inner: Math.max(0, Math.min(z.r0, z.r1)), outer: Math.max(z.r0, z.r1) });

const STEPS = 40; // (a wide bite curls round close to the middle)
/** The two sides of the way through, each from the inner edge out: lists of [x, y]. */
export function gapSides(z, inner = ringEdges(z).inner, outer = ringEdges(z).outer) {
  const side = (way) => Array.from({ length: STEPS + 1 }, (_, i) => {
    const r = inner + ((outer - inner) * i) / STEPS, a = z.gapAt + way * gapHalf(z.gap, r);
    return [z.x + Math.cos(a) * r, z.y + Math.sin(a) * r];
  });
  return [side(-1), side(1)];
}

/** Put the ground a ring rolls over on `ctx`'s path: the whole band, less the way through when it has one. */
export function ringPath(ctx, z) {
  const { inner: in0, outer } = ringEdges(z), inner = Math.max(in0, Math.min(outer, solidFrom(z.gap))), full = Math.PI * 2;
  if (!(z.gap > 0)) { // no way through: two whole circles (one line from the gap's place to itself drew a seam across)
    ctx.moveTo(z.x + outer, z.y); ctx.arc(z.x, z.y, outer, 0, full);
    if (inner > 0) { ctx.moveTo(z.x + inner, z.y); ctx.arc(z.x, z.y, inner, 0, full, true); }
    return;
  }
  const [left, right] = gapSides(z, inner, outer), ho = gapHalf(z.gap, outer), hi = gapHalf(z.gap, inner);
  ctx.moveTo(right[0][0], right[0][1]);
  for (const [x, y] of right.slice(1)) ctx.lineTo(x, y);
  ctx.arc(z.x, z.y, outer, z.gapAt + ho, z.gapAt - ho + full);
  for (const [x, y] of left.slice(0, -1).reverse()) ctx.lineTo(x, y);
  if (inner > 0 && hi < Math.PI) ctx.arc(z.x, z.y, inner, z.gapAt - hi + full, z.gapAt + hi, true);
  ctx.closePath();
}

/** Arrowheads along the way through, pointing out of the ring, so it reads as the way out and not as a missing piece:
 * [{x, y, a}], `slide` 0..1 moving them on by one step. */
export function gapArrows(z, slide = 0, apart = 26) {
  if (!(z.gap > 0)) return [];
  const { inner, outer } = ringEdges(z), out = [];
  for (let r = inner + 8 + ((slide % 1) + 1) % 1 * apart; r < outer - 4; r += apart) out.push({ x: z.x + Math.cos(z.gapAt) * r, y: z.y + Math.sin(z.gapAt) * r, a: z.gapAt });
  return out;
}

/** How strongly a rolling wave (a ring, a sweep) is drawn `since` s after it set off: whole while it still hits (`wave`
 * s), then gone within `fade`. (It faded out after 0.58 s and went on hitting, unseen, until 0.8.) */
export const waveAlpha = (since, wave, fade = 0.25) => (since <= wave ? 0.7 : Math.max(0, 0.7 * (1 - (since - wave) / fade)));
