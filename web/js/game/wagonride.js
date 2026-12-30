// The wagon after a boss, and the road it takes (prototype road_fork; Chris, 2026-12-30: "Climbing into a wagon from an island
// that's landlocked doesn't make any sense ... have a road that you can't walk past on the side. Or like a bridge").
//
// In plain words. On every road out the way turns up to the wagon and goes on past it, out of the picture: over a plank bridge
// where water lies round the place, through a gap where rock or wall does. The wagon stands right in the bridge's mouth (or the
// gap's) and is as wide as it, so it is the wagon that is in the way, nothing unseen. Whoever climbs on is driven up that road,
// and then comes the fork. Rules and measures only: laid by bossplaces.js, drawn by roadfork-draw.js.
const T = 16;
/** Tiles, in a road's room: `col` from the room's middle, where the road turns up; `row` where the wagon stands; `half` its width
 * each side; the bridge from `mouth` up to `far`, and past it the other shore up to `top` (rows over the room: its band). */
export const LANE = { col: 12, row: 10, half: 2, mouth: 8, far: -4, top: -10 };
/** s: the hop onto the wagon, the drive, and how far it goes, px. With less motion there is only the hop's time. */
export const DRIVE = { hop: 0.35, ends: 1.95, far: 150, still: 0.5 };
/** The columns of the road by its middle column. */
export const laneCols = (bx) => Array.from({ length: LANE.half * 2 }, (_, k) => bx - LANE.half + k);
/** The first row of land in column `x` round the wagon: the shore (or the rock's foot) comes down to it on both sides. */
export const shoreAt = (x, bx) => Math.round(LANE.row - Math.max(0, Math.abs(x + 0.5 - bx) - 4.5) * 1.1);
/** The road past the wagon, above the room's own rows: [[x, y, ground, under]]. `deck`: planks over water; null: the road itself. */
export function beyond({ bx, cols, ground, path, under, deck, rim }) {
  const out = [], lane = new Set(laneCols(bx));
  for (let y = LANE.top; y < 0; y++) for (let x = Math.max(0, bx - 11); x < Math.min(cols, bx + 11); x++) {
    if (lane.has(x)) out.push([x, y, deck && y >= LANE.far ? deck : path, deck && y >= LANE.far ? null : under]);
    else if (deck) { const d = Math.abs(x + 0.5 - bx), shore = LANE.far - 1 - Math.round(Math.max(0, d - 4) * 0.45 + (x % 3 === 0 ? 0.6 : 0)); if (y < shore || (y === shore && !rim)) out.push([x, y, ground, null]); else if (y === shore) out.push([x, y, rim, null]); }
  }
  return out;
}
/** Onto the wagon `t`. */
export function climbOn(a, t) {
  const m = a.inst.mine[a.inst.me];
  a.ride = { id: t.id, t: 0, x: t.x, y0: t.y, from: { x: m.x, y: m.y }, still: !!a.stillPicture, wagon: { x: t.x, y: t.y }, went: 0, moves: false };
  return a.ride.still ? DRIVE.still : DRIVE.ends;
}
/** One step of the drive: the wagon rolls up the road, whoever rides goes with it. */
export function drive(a, h) {
  const r = a.ride, m = a.inst.mine[a.inst.me], t = a.things.find((q) => q.id === r.id); r.t += h;
  const k = Math.min(1, r.t / DRIVE.hop), u = r.still ? 0 : Math.max(0, r.t - DRIVE.hop) / (DRIVE.ends - DRIVE.hop), gone = DRIVE.far * Math.min(1, u) ** 1.6, y = r.y0 - gone;
  r.went = gone; r.moves = u > 0; r.wagon = { x: r.x, y }; if (t) t.y = y;
  const hop = r.still || k >= 1 ? 0 : Math.sin(k * Math.PI) * 14;
  if (m) Object.assign(m, { x: r.from.x + (r.x - r.from.x) * k, y: r.from.y + (y - 13 - r.from.y) * k - hop, vx: 0, vy: 0 });
}
export const tilesOf = (bx) => laneCols(bx).flatMap((x) => Array.from({ length: LANE.row - LANE.top + 1 }, (_, k) => [x, LANE.top + k]));
export const TILE = T;
