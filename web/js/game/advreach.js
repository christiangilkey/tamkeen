// Can it be walked to from here? For the guardians with one idea each (prototype adv_boss_ideas) in levels with hills, a
// second floor or rooms: what a boss puts down (a rod, a light, a vent, a fallen piece) and where it leaps to must be on
// the ground of the fight, never up on a cliff, behind a wall or across the water. No screen code.
//
// How: the walk from the boss's tile to every tile round it, counted once for each tile it stands on. A spot is `joined`
// when it lies on the boss's own level (a ramp counts with both) and the walk there is not much longer than the way
// straight across.
import { TILE } from "./battlemap.js";
import { levelAt, rampAt, reaches } from "./advheight.js";

/** How far round the boss is looked at, in tiles; and the longest walk that still counts: `k` times the straight way and `more` px. */
export const REACH = { tiles: 15, k: 1.6, more: 48 };
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** The walk in px from (x, y) to every tile within REACH.tiles: {cx, cy, far(x, y)}. `ok(x, y)`: whether one can stand there. */
export function walksFrom(map, x, y, ok) {
  const R = REACH.tiles, N = R * 2 + 1, walk = new Float32Array(N * N).fill(Infinity), open = new Int8Array(N * N), cx = Math.floor(x / TILE), cy = Math.floor(y / TILE);
  const can = (i, j) => { // (i, j: the tile's place in the window)
    if (i < 0 || j < 0 || i >= N || j >= N) return false;
    const q = j * N + i, tx = cx - R + i, ty = cy - R + j;
    if (!open[q]) open[q] = tx >= 0 && ty >= 0 && tx < map.cols && ty < map.rows && ok((tx + 0.5) * TILE, (ty + 0.5) * TILE) ? 1 : -1;
    return open[q] > 0;
  };
  // (it may stand at the edge of a tile whose middle is no ground: every open tile beside it is a start then)
  let list = can(R, R) ? [[R, R]] : STEPS.map(([dx, dy]) => [R + dx, R + dy]).filter(([i, j]) => can(i, j));
  for (const [i, j] of list) walk[j * N + i] = Math.hypot((cx - R + i + 0.5) * TILE - x, (cy - R + j + 0.5) * TILE - y);
  while (list.length) {
    const next = [];
    for (const [i, j] of list) for (const [dx, dy] of STEPS) {
      if (!can(i + dx, j + dy) || (dx && dy && (!can(i + dx, j) || !can(i, j + dy)))) continue; // (never through a corner)
      const w = walk[j * N + i] + TILE * (dx && dy ? Math.SQRT2 : 1), q = (j + dy) * N + i + dx;
      if (w < walk[q] - 0.01) { walk[q] = w; next.push([i + dx, j + dy]); }
    }
    list = next;
  }
  const far = (px, py) => {
    const i0 = Math.floor(px / TILE) - cx + R, j0 = Math.floor(py / TILE) - cy + R;
    let best = Infinity;
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) if (i >= 0 && j >= 0 && i < N && j < N) best = Math.min(best, walk[j * N + i] + Math.hypot((cx - R + i + 0.5) * TILE - px, (cy - R + j + 0.5) * TILE - py));
    return best;
  };
  return { cx, cy, far };
}
/** Is (x, y) on the ground of the fight `f` is in? `ok`: whether `f` can stand somewhere. */
export function joined(a, f, x, y, ok) {
  if (a.high && !reaches(levelAt(a.high, f.x, f.y), rampAt(a.high, f.x, f.y), levelAt(a.high, x, y), rampAt(a.high, x, y))) return false;
  const cx = Math.floor(f.x / TILE), cy = Math.floor(f.y / TILE), T = a.inst.time;
  if (!f.walks || f.walks.cx !== cx || f.walks.cy !== cy || T > f.walks.till) f.walks = Object.assign(walksFrom(a.map, f.x, f.y, ok), { till: T + 2 }); // (now and then anew: a gate shuts, a rock breaks)
  const d = Math.hypot(x - f.x, y - f.y);
  return d < TILE || f.walks.far(x, y) <= d * REACH.k + REACH.more;
}
