// Adventure mode: the sealed door standing in the world (the owner, 2026-12-12). Once a run, when the area's
// guardian falls and the run's sealed road is due (advareas.js doorsFor), a sealed door rises near where it fell;
// three real cards at the door break its seals and lead through it to a hidden place (the Quiet Market, the Lost
// Steps). Walking on instead goes to the doors as before. The areas team's file: where the door may stand. The engine
// (advbattle.js) asks doorSpot when the guardian falls, and the drawing is advsecrets-draw.js `sealed_door`.
//
// The door must stand where the player can walk to it: a flood fill over the walk grid from where the player is
// (or where the guardian fell, or the Waystone, the first of them on standable ground) finds every tile reachable
// on foot, round water, props, walls and cliffs; the door takes a reachable tile with room for its picture (3 tiles
// wide and 3 tall, all reachable ground: nothing under it to hide it or block it) and the tile in front of it
// reachable too, near the guardian's spot but not on top of the player.
//   doorSpot({ cols, rows, tile, stand, starts, near, things, avoid })  -> {x, y} (world px, the door's feet) or null
//   doorSpots({ count, ...as doorSpot })                              -> [{x, y}] for `count` doors, DOOR_GAP apart, or null
//   reachable(cols, rows, tile, stand, from)                         -> Uint8Array, 1 per tile reachable from `from`
// Since the owner's decision 15 B (2026-12-12) every road on stands this way, not only the sealed one: the arches of
// the next areas (and a road under fog, a fog portal's road) rise with it, each with its label, and the player walks
// into the one they want.

/** The door's picture: things/door_sealed.png (the door screen's art), 6 frames of 48 x 64: three seals, one
 * breaking per share of the cards answered (1-3), then opening (4-5). */
export const SEALED_DOOR = { file: "door_sealed", w: 48, h: 64, frames: 6 };
/** How near the guardian's spot the door stands, px: as near to `want` as the ground allows, never past `max`. */
export const DOOR_NEAR = { want: 88, min: 40, max: 320 };
/** Every road on standing (the owner, 2026-12-12, decision 15 B): the doors stand at least this far apart, px, so
 * each one's label (its word, sign and chests, over it) reads on a 390 px phone; and the farthest one may stand. */
export const DOOR_GAP = 144, DOORS_MAX = 420;

/** Every tile a walker can reach from `from` (world px) over tiles where `stand(x, y)` holds (4 ways round). */
export function reachable(cols, rows, tile, stand, from) {
  const seen = new Uint8Array(cols * rows);
  if (!from) return seen;
  const ok = (tx, ty) => tx >= 0 && ty >= 0 && tx < cols && ty < rows && stand(tx * tile + tile / 2, ty * tile + tile / 2);
  const sx = Math.floor(from.x / tile), sy = Math.floor(from.y / tile);
  if (!ok(sx, sy)) return seen;
  const q = [sy * cols + sx];
  seen[q[0]] = 1;
  for (let i = 0; i < q.length; i++) {
    const c = q[i], x = c % cols, y = (c - x) / cols;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, n = ny * cols + nx;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || seen[n] || !ok(nx, ny)) continue;
      seen[n] = 1;
      q.push(n);
    }
  }
  return seen;
}

/** Where the sealed door stands (see the top), or null when no reachable tile has room for it. */
export function doorSpot({ cols, rows, tile = 16, stand, starts = [], near, things = [], avoid = null, apart = [], max = DOOR_NEAR.max }) {
  const from = starts.find((p) => p && stand(p.x, p.y));
  if (!from || !near) return null;
  const R = reachable(cols, rows, tile, stand, from);
  const at = (tx, ty) => tx >= 0 && ty >= 0 && tx < cols && ty < rows && R[ty * cols + tx] === 1;
  let best = null, bestScore = Infinity;
  for (let ty = 3; ty < rows - 1; ty++) {
    for (let tx = 1; tx < cols - 1; tx++) {
      if (!at(tx, ty) || !at(tx, ty + 1)) continue; // (the door's tile, and the one in front to walk up from)
      let room = true;
      for (let yy = ty - 2; yy <= ty && room; yy++) for (let xx = tx - 1; xx <= tx + 1; xx++) if (!at(xx, yy)) { room = false; break; }
      if (!room) continue;
      const x = tx * tile + tile / 2, y = ty * tile + tile / 2;
      const d = Math.hypot(x - near.x, y - near.y);
      if (d < DOOR_NEAR.min || d > max) continue;
      if (apart.some((o) => Math.hypot(o.x - x, o.y - y) < DOOR_GAP)) continue; // (another door's place, and its label)
      if (things.some((t) => Math.hypot(t.x - x, t.y - y) < 48)) continue; // (not on the Waystone or a satchel)
      if (things.some((t) => (t.kind === "boss_rest" || t.kind === "sleeping_boss") && Math.abs(t.x - 24 - x) < 100 && y > t.y - 24 && y < t.y + 130)) continue; // (nor just below what a beaten boss leaves: its label would cover it)
      if (avoid && Math.hypot(avoid.x - x, avoid.y - y) < 40) continue; // (not on top of the player)
      const score = Math.abs(d - DOOR_NEAR.want);
      if (score < bestScore) { bestScore = score; best = { x, y }; }
    }
  }
  return best;
}

/** Places for `count` doors (see the top), each DOOR_GAP from the others; null when the ground has no room for all. */
export function doorSpots({ count = 1, ...o }) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const at = doorSpot({ ...o, apart: out, max: count > 1 ? DOORS_MAX : DOOR_NEAR.max });
    if (!at) return null;
    out.push(at);
  }
  return out;
}
