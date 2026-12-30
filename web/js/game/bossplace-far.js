// How far a boss's way in lies from where one starts (Chris, 2026-12-30: "I spawned really close to it, so I found it
// immediately, and I skipped the entire level"). Every way in is moved to where it fits (bossplaces.js siteFor, bySea, lake,
// roadOut): siteFor looks for a spot this far along the walk; where the map has none for it, or the sea or the lava says where
// it is, one starts further off instead (`startFor`). Rules only; no random draws.
import { walkField, behindCrown } from "./advworld.js";
import { WATERY } from "./battlemap.js";
const T = 16;
/** `share`: of the longest walk the map has; `least`: px, two screens; `steps`: what siteFor asks for in turn, till a spot is
 * found; `most`: of the longest walk, never more; `keep`: a start this near the goal stays. */
export const FARAWAY = { share: 0.68, least: 740, most: 0.92, steps: [1, 0.9, 0.8, 0.65, 0.5, 0], keep: 0.92, start: 0.62 };
const longestOf = (field) => { let n = 0; for (const d of field) if (d < Infinity && d > n) n = d; return n; };
/** The walk from the start to every tile of the map's own ground: {far(x, y) px, goal px}. */
export function walks(a, rows, walker, from = a.inst.starts.me, share = FARAWAY.share) {
  const map = a.map, field = walkField(map.cols, rows, (x, y) => a.ground.canStand(map, x, y, walker), from), longest = longestOf(field);
  return { field, longest, far: (x, y) => { const d = field[y * map.cols + x]; return d === undefined ? Infinity : d; }, goal: Math.min(longest * FARAWAY.most, Math.max(FARAWAY.least, longest * share)) };
}
/** Where one starts instead, the way in lying at `way`: null when the walk is long enough as it is. The nearest open spot to
 * the old start with the walk still to go; none of them clear: the farthest that is. `avoid(x, y)`: tiles one never starts on; `stays(f)`: a foe that keeps its spot (a guard, a mini boss). */
export function startFor(a, way, rows, walker, avoid = () => false, stays = (f) => !!f.guard) {
  const map = a.map, cols = map.cols, old = a.inst.starts.me, stand = (x, y) => a.ground.canStand(map, x, y, walker), high = a.high && a.high.level;
  let from = null; // (the ground before the way in: its own spot may be shut by its picture)
  for (let r = 0; r <= 5 && !from; r++) for (let dy = r; dy >= -r && !from; dy--) for (let dx = -r; dx <= r && !from; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && stand(way.x + dx * T, way.y + dy * T)) from = { x: way.x + dx * T, y: way.y + dy * T };
  if (!from) return null;
  const W = walks(a, rows, walker, from, FARAWAY.start), ox = Math.floor(old.x / T), oy = Math.floor(old.y / T), tiles = (f) => f.reduce((n, d) => n + (d < Infinity ? 1 : 0), 0);
  // (no walk at all, the start shut in by rocks or water: it goes to the ground the way in stands on, or that player would be stuck for good)
  const cut = W.far(ox, oy) === Infinity && tiles(W.field) > tiles(walkField(cols, rows, stand, old)), now = cut ? 0 : W.far(ox, oy);
  if (now === Infinity || now >= W.goal * FARAWAY.keep) return null;
  const G = map.advTiles || map.tiles, clear = (x, y) => { for (let v = y - 1; v <= y + 1; v++) for (let u = x - 1; u <= x + 1; u++) { const i = v * cols + u; if (u < 2 || v < 2 || u >= cols - 2 || v >= rows - 2 || !(W.field[i] < Infinity) || (map.propTiles && map.propTiles[i]) || WATERY.has(G[i]) || /lava|coals|ink_pool|mineral_pool/.test(G[i] || "") || (high && high[i]) || avoid(u, v)) return false; } return true; };
  const all = []; for (let y = 2; y < rows - 2; y++) for (let x = 2; x < cols - 2; x++) if (W.far(x, y) > now + 60 && W.far(x, y) < Infinity && Math.hypot(x * T + 8 - way.x, y * T + 8 - way.y) > 300 && clear(x, y)) all.push({ x: x * T + 8, y: y * T + 8, d: W.far(x, y) });
  const apart = (p, list, d) => list.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= d);
  const held = a.foes.filter(stays), near = (p) => Math.hypot(p.x - old.x, p.y - old.y); let best = null;
  for (const [foes, list] of [[250, a.foes], [170, a.foes], [110, a.foes], [150, held]]) { // (in the end the wandering foes there go where the old start was: `startOver`)
    const ok = all.filter((p) => apart(p, list, foes) && apart(p, a.things, 44) && !behindCrown(map, p.x, p.y)), enough = ok.filter((p) => p.d >= W.goal);
    if (enough.length) return enough.reduce((m, p) => (near(p) < near(m) ? p : m));
    for (const p of ok) if (!best || p.d > best.d + 60) best = p;
  }
  return best;
}
/** The first foes come along with the start, as if it had been there all the time (advnear.js startSpot): `spot(k)`: where the k-th
 * stands, null when there's no room, and it stays, unless that is right beside the new start: then round the old one, `back(k)`. */
export function startOver(a, to, way, { stays, spot, back }) {
  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), move = a.foes.filter((f) => !stays(f)); let k = 0;
  a.foes = a.foes.filter(stays); // (they keep clear of each other as they are put down)
  for (const f of move) {
    let q = spot(k); if (q && dist(q, way) < 90) q = spot(k); if (q && dist(q, way) < 90) q = null; if (!q && dist(f, to) < 110) q = back(k); k++;
    if (q) Object.assign(f, { x: q.x, y: q.y }, f.home ? { home: { x: q.x, y: q.y } } : {});
    a.foes.push(f);
  }
}
