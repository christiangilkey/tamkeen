// The land of the run's end (prototype last_ending): pieces of the areas walked on this run, cut out of their own maps and laid
// under one another on one sheet, so the battle screen can show each of them by day after loading only once (as the fork in the
// road, roadfork.js, lays a ground of its own). The run's seed makes the same maps again (adventure.js areaSeed). No screen code.

/** A piece, in tiles. The widest window shows 35 x 22, so nothing past its edge is ever seen with the view on its middle. */
export const PIECE = { cols: 40, rows: 28 };
const LISTS = ["tiles", "propTiles", "under", "advTiles"], HIGH = ["level", "ramp", "kind", "side", "tall", "owner"], STAND = { type: "stone" };

/** Where in `map` a piece looks best: its left and top tile. A clear middle to stand on, then as much to see as there is: the
 * area's landmark, many kinds of things, a little water; only the first floor, the one walked in by. */
export function bestPiece(map, ground) {
  const { cols, rows } = PIECE, top = map.floors && map.floors[0] ? map.floors[0].rows : map.rows, H = Math.min(map.rows, top); let best = null, open = null;
  const props = [...(map.props || []), ...(map.advProps || []).filter((p) => !(map.props || []).some((q) => q.x === p.x && q.y === p.y))];
  const clear = (cx, cy) => { let n = 0; for (let y = -3; y <= 3; y++) for (let x = -5; x <= 5; x++) { const X = cx + x, Y = cy + y, i = Y * map.cols + X; if (map.high && map.high.level[i]) return -1; if (ground.canStand(map, X * 16 + 8, Y * 16 + 8, STAND)) n++; } return n / 77; };
  for (let y0 = 0; y0 + Math.min(rows, H) <= H; y0 += 2) for (let x0 = 0; x0 + Math.min(cols, map.cols) <= map.cols; x0 += 2) {
    const cx = x0 + (cols >> 1), cy = y0 + (rows >> 1), free = clear(cx, cy); if (!open || free > open.score) open = { x: x0, y: y0, score: free }; if (free < 0.85) continue;
    const near = props.filter((p) => Math.abs(p.x + (p.w || 1) / 2 - cx) < 9 && Math.abs(p.y - cy) < 8), kinds = new Set(near.map((p) => p.id));
    let wet = 0, rock = 0; const sorts = new Set(); for (let y = cy - 7; y < cy + 7; y++) for (let x = cx - 8; x < cx + 8; x++) { const t = String((map.advTiles || map.tiles)[y * map.cols + x]); sorts.add(t); if (/wall/.test(t)) rock++; if (/water|lava|pool|shallows/.test(t)) wet++; }
    const score = free * 4 + Math.min(8, kinds.size) + Math.min(6, near.length * 0.3) + (near.some((p) => p.landmark) ? 5 : 0) + (wet > 8 && wet < 90 ? 4 : 0) + Math.min(6, sorts.size) * 0.7 - Math.max(0, rock - 40) / 8; // (a canyon's walls are fine at the edge, never half the picture)
    if (!best || score > best.score) best = { x: x0, y: y0, score };
  }
  return best || (open && open.score > 0.3 ? open : null) || { x: Math.max(0, (map.cols - cols) >> 1), y: Math.max(0, (H - rows) >> 1), score: 0 };
}

/** One sheet of the pieces, from the first at the top to the last. `pieces`: [{map, at}] with `at` from bestPiece. The map the
 * battle screen plays on, with `views`: the middle of each piece, px. */
export function laySheet(pieces, plain, ground = null) {
  const { cols, rows } = PIECE, all = rows * pieces.length, n = cols * all, out = { ...plain, cols, rows: all, width: cols * 16, height: all * 16, props: [], advProps: [], decals: [], ornaments: [], hazards: [], secrets: [], roofs: [], light: "day", views: [] };
  for (const k of LISTS) out[k] = new Array(n).fill(k === "tiles" || k === "advTiles" ? "grass" : null);
  const high = pieces.some((p) => p.map.high) ? { cols, rows: all, T: 16, hills: [], set: "meadow" } : null;
  if (high) for (const k of HIGH) high[k] = new Array(n).fill(0);
  pieces.forEach(({ map, at }, i) => {
    const y0 = i * rows, inside = (x, y, w = 1) => x >= at.x && x + w <= at.x + cols && y >= at.y && y < at.y + rows, move = (p, k) => ({ ...p, x: p.x - at.x * k, y: p.y + (y0 - at.y) * k });
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const X = at.x + x, Y = at.y + y, to = (y0 + y) * cols + x, from = Y * map.cols + X; if (X >= map.cols || Y >= map.rows) continue;
      for (const k of LISTS) if (Array.isArray(map[k])) out[k][to] = map[k][from]; else if (k === "advTiles") out[k][to] = map.tiles[from];
      if (high && map.high) for (const k of HIGH) if (map.high[k] && Y < map.high.rows) high[k][to] = map.high[k][from];
    }
    for (const k of ["props", "advProps"]) out[k].push(...(map[k] || []).filter((p) => inside(p.x, p.y, p.w || 1)).map((p) => move(p, 1)));
    for (const k of ["decals", "ornaments"]) out[k].push(...(map[k] || []).filter((d) => d.x >= at.x * 16 && d.x < (at.x + cols) * 16 - 32 && d.y >= at.y * 16 && d.y < (at.y + rows) * 16 - 32).map((d) => move(d, 16)));
    if (high && map.high && map.high.set) high.set = map.high.set;
    out.views.push({ x: (cols * 16) / 2, y: (y0 + rows / 2) * 16 });
  });
  if (high && high.level.some(Boolean)) out.high = high; else delete out.high;
  for (const k of ["floors", "rooms", "canyon", "bossSpot", "minibossSpot", "keyDoor", "rockDoors", "links", "lowBase", "variant", "weather"]) delete out[k];
  if (ground) for (const v of out.views) { v.stand = { x: v.x, y: v.y }; out: for (let r = 0; r < 90; r += 6) for (let k = 0; k < 16; k++) { const x = v.x + Math.cos(k / 2.55) * r, y = v.y + Math.sin(k / 2.55) * r; if (ground.canStand(out, x, y, STAND)) { v.stand = { x, y }; break out; } } } // (where the creature or a Muffle can stand)
  return out;
}
