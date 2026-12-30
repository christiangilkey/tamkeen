// How far a boss's way in lies from where one starts (Chris, 2026-12-30: "I spawned really close to it, so I found it
// immediately, and I skipped the entire level"). Every way in is moved to where it fits (bossplaces.js siteFor, bySea, lake): that
// spot keeps this distance, measured along the walk. Rules only.
import { walkField } from "./advworld.js";
const T = 16;
/** `share`: of the longest walk the map has; `least`: px, two screens; `steps`: what is asked for in turn, till a spot is found. */
export const FARAWAY = { share: 0.68, least: 740, steps: [1, 0.9, 0.8, 0.65, 0] };
/** The walk from the start to every tile of the map's own ground: {far(x, y) px, goal px}. */
export function walks(a, rows, walker) {
  const map = a.map, field = walkField(map.cols, rows, (x, y) => a.ground.canStand(map, x, y, walker), a.inst.starts.me);
  let longest = 0; for (const d of field) if (d < Infinity && d > longest) longest = d;
  return { far: (x, y) => { const d = field[y * map.cols + x]; return d === undefined ? Infinity : d; }, longest, goal: Math.min(longest * 0.92, Math.max(FARAWAY.least, longest * FARAWAY.share)) };
}
