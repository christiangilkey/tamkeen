// His fire goes out of the place (prototype lava_stairs): the lava round the floor goes dark and hard from where he was beaten
// outward. The rules only: which tiles, and when each has cooled. While it runs the real ground is still lava, under a cover that
// looks like the ground to come (bossplace-cool-draw.js); once all of it is covered and the steps stand, the tiles are changed.
const T = 16;
/** Seconds after he is beaten: the first tile goes dark (just before the view goes up with the steps, so that one sees it), the last one; `spread`: how ragged the edge of it is. */
export const COOL = { from: 1.15, to: 3.3, spread: 0.45, ember: 0.35, melts: 0.5 };
/** The tiles [x, y] of `what` in the rows y0 .. y1 of the map, the nearest to `at` first. */
export function hotTiles(tiles, cols, y0, y1, what, at) {
  const out = [], d = ([x, y]) => Math.hypot(x * T + 8 - at.x, y * T + 8 - at.y);
  for (let y = y0; y < y1; y++) for (let x = 0; x < cols; x++) if (tiles[y * cols + x] === what) out.push([x, y]);
  return out.sort((p, q) => d(p) - d(q));
}
/** When a spot `d` px from him goes dark; `near` and `far`: the nearest and the farthest there is. */
export const coolsAt = (d, near, far) => COOL.from + (COOL.to - COOL.from) * Math.max(0, Math.min(1, (d - near) / Math.max(1, far - near)));
/** All of it is hard. */
export const COLD_S = COOL.to + COOL.spread + COOL.ember;
