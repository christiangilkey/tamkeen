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
/** px: a mini boss or a guard is at least this far from a new start; a wandering foe at least `LOOSE`. */
const HELD = 262, LOOSE = 232;
/** From a mini boss at rest: px of walk, and straight across. */
export const LAIR = { walk: 660, near: 330 };
/** Where one starts instead, the way in lying at `way`: null when the walk is long enough as it is. The nearest open spot to
 * the old start with the walk still to go; none of them clear: the farthest that is. `avoid(x, y)`: tiles one never starts on; `stays(f)`: a foe that keeps its spot (a guard, a mini boss). */
export function startFor(a, way, rows, walker, avoid = () => false, stays = (f) => !!f.guard, lair = () => false) {
  const map = a.map, cols = map.cols, old = a.inst.starts.me, stand = (x, y) => a.ground.canStand(map, x, y, walker), high = a.high && a.high.level;
  let from = null; // (the ground before the way in: its own spot may be shut by its picture)
  for (let r = 0; r <= 5 && !from; r++) for (let dy = r; dy >= -r && !from; dy--) for (let dx = -r; dx <= r && !from; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && stand(way.x + dx * T, way.y + dy * T)) from = { x: way.x + dx * T, y: way.y + dy * T };
  if (!from) return null;
  const W = walks(a, rows, walker, from, FARAWAY.start), ox = Math.floor(old.x / T), oy = Math.floor(old.y / T), tiles = (f) => f.reduce((n, d) => n + (d < Infinity ? 1 : 0), 0);
  // (no walk at all, the start shut in by rocks or water: it goes to the ground the way in stands on, or that player would be stuck for good)
  const cut = W.far(ox, oy) === Infinity && tiles(W.field) > tiles(walkField(cols, rows, stand, old)), now = cut ? 0 : W.far(ox, oy);
  // (nor beside a mini boss at rest: two screens of walk from it, one as the crow flies)
  const lairs = a.foes.filter(lair).map((f) => { let at = null; for (let r = 0; r <= 5 && !at; r++) for (let dy = -r; dy <= r && !at; dy++) for (let dx = -r; dx <= r && !at; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && stand(f.x + dx * T, f.y + dy * T)) at = { x: f.x + dx * T, y: f.y + dy * T }; return { f, field: at ? walkField(cols, rows, stand, at) : null }; });
  const safe = (p) => lairs.reduce((k, l) => { const d = l.field ? l.field[Math.floor(p.y / T) * cols + Math.floor(p.x / T)] : Infinity; return Math.min(k, d / LAIR.walk, Math.hypot(l.f.x - p.x, l.f.y - p.y) / LAIR.near); }, 1), worth = (d, p) => Math.min(safe(p), d / (W.goal * 0.62)) + 0.5 * Math.min(1, d / W.goal); // (first far from both, then as far from the way in as can be)
  const calm = safe(old) >= 1; if (now === Infinity || (now >= W.goal * FARAWAY.keep && calm)) return null;
  const G = map.advTiles || map.tiles, clear = (x, y) => { for (let v = y - 1; v <= y + 1; v++) for (let u = x - 1; u <= x + 1; u++) { const i = v * cols + u; if (u < 2 || v < 2 || u >= cols - 2 || v >= rows - 2 || !(W.field[i] < Infinity) || (map.propTiles && map.propTiles[i]) || WATERY.has(G[i]) || /lava|coals|ink_pool|mineral_pool/.test(G[i] || "") || (high && high[i]) || avoid(u, v)) return false; } return true; };
  const all = []; for (let y = 2; y < rows - 2; y++) for (let x = 2; x < cols - 2; x++) if ((!calm || W.far(x, y) > now + 60) && W.far(x, y) < Infinity && Math.hypot(x * T + 8 - way.x, y * T + 8 - way.y) > 300 && clear(x, y)) all.push({ x: x * T + 8, y: y * T + 8, d: W.far(x, y) });
  const apart = (p, list, d) => list.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= d);
  const held = a.foes.filter(stays), near = (p) => Math.hypot(p.x - old.x, p.y - old.y); let best = null, most = worth(now, old) + 0.04;
  for (const p of all) p.k = worth(p.d, p);
  for (const [foes, list] of [[250, a.foes], [170, a.foes], [110, a.foes], [HELD, held], [170, held]]) { // (in the end the wandering foes there go where the old start was: `startOver`)
    if (foes < 200 && list === held && (best || now > W.goal * 0.55)) break; // (that near to a mini boss only when there is nothing else at all, and the old start no good either)
    const ok = all.filter((p) => p.k > most && apart(p, list, foes) && (foes < 200 && list === held || apart(p, held, HELD)) && apart(p, a.things, 44) && !behindCrown(map, p.x, p.y)), enough = ok.filter((p) => p.k >= 1.499);
    if (enough.length) return enough.reduce((m, p) => (near(p) < near(m) ? p : m));
    for (const p of ok) if (p.k > most) { best = p; most = p.k + 0.06; }
  }
  return best;
}
const G0 = { type: "grove", species: null }, gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
/** The nearest spot to `q` that is far enough from the start `to` and stands on nobody. */
function awayFrom(a, q, to, way) {
  for (let r = 0; r <= 24; r++) for (let i = 0; i < 16; i++) { const p = a.ground.safeSpotNear(a.map, q.x + Math.cos(i * 0.3927) * r * T, q.y + Math.sin(i * 0.3927) * r * T, G0, { from: q }); if (p && gap(p, to) >= LOOSE && gap(p, way) > 90 && a.foes.every((o) => o === q || gap(o, p) > 26)) return p; }
  return q;
}
/** The start stays where it was: the wandering foes near it (moved off a way in, say) are still put further off. */
export function startClear(a, way, stays) {
  const to = a.inst.starts.me;
  for (const f of a.foes) if (!stays(f) && !f.show && gap(f, to) < LOOSE) { const q = awayFrom(a, f, to, way); if (q !== f) Object.assign(f, { x: q.x, y: q.y }, f.home ? { home: { x: q.x, y: q.y } } : {}); }
}
/** The first foes come along with the start, as if it had been there all the time (advnear.js startSpot): `spot(k)`: where the k-th
 * stands, null when there's no room, and it stays, unless that is right beside the new start: then round the old one, `back(k)`. */
export function startOver(a, to, way, { stays, spot, back }) {
  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), move = a.foes.filter((f) => !stays(f)); let k = 0;
  a.foes = a.foes.filter(stays); // (they keep clear of each other as they are put down)
  for (const f of move) {
    let q = spot(k); if (q && dist(q, way) < 90) q = spot(k); if (q && dist(q, way) < 90) q = null; if (q && dist(q, to) < LOOSE) q = null; if (!q && dist(f, to) < LOOSE) q = back(k); if (q && dist(q, to) < LOOSE) q = awayFrom(a, q, to, way); k++;
    if (q) Object.assign(f, { x: q.x, y: q.y }, f.home ? { home: { x: q.x, y: q.y } } : {});
    a.foes.push(f);
  }
  if (move.length && !move.some((f) => dist(f, to) < 430)) { const f = move.reduce((m, q) => (dist(q, to) < dist(m, to) ? q : m)), q = awayFrom(a, { x: to.x, y: to.y }, to, way); if (dist(q, to) >= LOOSE) Object.assign(f, { x: q.x, y: q.y }, f.home ? { home: { x: q.x, y: q.y } } : {}); } // (somebody is a short walk away)
}
