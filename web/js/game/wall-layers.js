// What moves over a big still picture in a boss's place: water running down beside a stair, clouds behind the lamp's mouth
// (Chris, 2026-12-30: "the water in both should be animated", "the clouds should be slowly moving"). One piece of code for the
// ways in and the ways out alike. Drawing only: no clock, no state, no pictures of its own.
//
// In plain words. The picture lies on the ground at (x, y), its upper left corner. A layer says where on that picture it lies:
//   frames   { file, at: [dx, dy], w, h, n, fps }        a strip of `n` pictures side by side, shown one after the other (8 a second); `inset`: so
//            many px less at both sides and the foot, where the ground's edge is ragged (bossplace-rim.js)
//   sky      { file, at: [dx, dy], w, h, wide, slide }   a strip `wide` px long that repeats sideways, pushed on by `slide` px a
//            second behind a hole of w x h (`round`: only the oval in it, where the wall round the hole is see-through too; `under`: it is drawn before the still picture, which has the hole)
// Someone who asked for less movement sees the first picture, standing still. What is out of view costs nothing.

/** Which picture of a strip is up at `now` (ms). */
export const frameAt = (l, now, still = false) => (still || !(l.n > 1) ? 0 : Math.floor((now / 1000) * (l.fps || 8)) % l.n);
/** How far a sliding strip has gone at `now`, whole px, 0 .. wide - 1. */
export const slidAt = (l, now, still = false) => (still ? 0 : ((Math.floor((now / 1000) * l.slide) % l.wide) + l.wide) % l.wide);
/** Whether a piece of the ground is on the screen; `view`: {x, y, w, h}, none: always. */
export const inView = (view, x, y, w, h) => !view || (x < view.x + view.w && x + w > view.x && y < view.y + view.h && y + h > view.y);

/** Draws those of `layers` that lie `under` the still picture, or those over it. Returns how many were drawn. */
export function drawLayers(g, layers, x, y, now, want, { under = false, still = false, view = null } = {}) {
  let n = 0;
  for (const l of layers || []) {
    if (!!l.under !== under) continue;
    const X = Math.round(x) + l.at[0], Y = Math.round(y) + l.at[1];
    if (!inView(view, X, Y, l.w, l.h)) continue;
    const img = want(l.file); if (!img) continue;
    const round = l.round && g.ellipse; if (round) { g.save(); g.beginPath(); g.ellipse(X + l.w / 2, Y + l.h / 2, l.w / 2 - 0.5, l.h / 2 - 0.5, 0, 0, Math.PI * 2); g.clip(); }
    if (l.slide) { // (piece by piece, each cut at the hole's edges: no clip, nothing beside the hole)
      for (let q = 0, from = slidAt(l, now, still); q < l.w; from = 0) { const w = Math.min(l.wide - from, l.w - q); g.drawImage(img, from, 0, w, l.h, X + q, Y, w, l.h); q += w; }
    } else { const e = l.inset || 0; g.drawImage(img, frameAt(l, now, still) * l.w + e, 0, l.w - 2 * e, l.h - e, X + e, Y, l.w - 2 * e, l.h - e); }
    if (round) g.restore();
    n++;
  }
  return n;
}
/** A still picture with all that moves behind and over it. False: the picture isn't there yet, and nothing was drawn. */
export function drawWall(g, wall, x, y, now, want, how = {}) {
  const img = want(wall.file); if (!img) return false;
  drawLayers(g, wall.layers, x, y, now, want, { ...how, under: true });
  if (inView(how.view, x, y, wall.w, wall.h)) g.drawImage(img, Math.round(x), Math.round(y));
  drawLayers(g, wall.layers, x, y, now, want, { ...how, under: false });
  return true;
}
/** Every picture a wall needs, for whoever loads them ahead. */
export const wallFiles = (wall) => [wall.file, ...(wall.layers || []).map((l) => l.file)];
