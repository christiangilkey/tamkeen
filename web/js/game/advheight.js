// Adventure's high ground (prototype "adv_high_ground"; the owner, 2026-12-23: "I want real verticality, cliffs and
// hills in some, in other maps entirely new floors"). This file is the cliffs and hills: the rules, no screen code.
//
// A hill is a patch of an area's own ground raised one level: its middle keeps the ground it had (grass stays grass),
// a ring of cliff runs all round it, and one or two ramps cut the ring. A big hill carries a second, smaller one on
// its top (two levels up). What a level means:
//   - walking: nobody walks through a cliff; the way up is a ramp. (Floaters drift over it, as over a fence, and so do
//     foes that fly.) A cliff tile is the map's own "fence" ground, which already means exactly that to the path
//     finder, to foes and to shots (they pass over), so no map rule had to change; `level` says which fences are cliff.
//   - jumping: a jump never goes UP a level (the cliff stops it as a wall would) unless the Ivy mitts are held; it
//     always goes DOWN: off the edge and onto the ground below. Walking into the edge from the top for a moment hops
//     down by itself (advbattle.js).
//   - attacks: a foe's LOW attack stays on the level it was made on and misses a creature on another, unless it is the
//     kind that flies (a dart, a bolt, a jet: advfoemoves.js attackCrosses); a HIGH attack reaches every level.
//   - foes: walkers go round by a ramp to climb, and drop off an edge to come down (one way); far attackers like to
//     stand on a hill and stay there while the creature is below.
// The pictures are stand-ins drawn by code (adventure-draw.js) until the art chat draws the cliff tiles; the notes'
// art brief has the list.
//
//   layHigh(map, start, open, plan) -> high | null     levelAt(high, x, y)     rampAt(high, x, y)
//   layFixed(map, rects) -> high | null (a map laid out by hand)
//   reaches(high, lvA, rampA, lvB, rampB)               edgeAhead(high, x, y, dir)

/** Which areas get hills, and how many of what size (tiles, cliff ring and all; `top`: a second level on it when the
 * hill came out big enough). Tried in this order, each as near the middle of the map's open ground as it fits. */
export const HIGH_AREAS = {
  willow: [{ w: 17, h: 13, top: true }, { w: 11, h: 9 }, { w: 9, h: 7 }, { w: 9, h: 7 }],
  storm: [{ w: 19, h: 13, top: true }, { w: 15, h: 11, top: true }, { w: 9, h: 9 }, { w: 9, h: 7 }],
};
export const CLIFF = "fence"; // (the map's own ground that blocks walking but not attacks; see above)
const MIN = 7; // a hill is never smaller than 7 x 7 tiles with its ring (3 x 3 to stand on)

/** The tiles of a hill w x h at (x0, y0): a rectangle with its four corners cut, so it reads as a hill and not a box. */
function shape(x0, y0, w, h) {
  const cut = Math.min(2, Math.floor((Math.min(w, h) - 5) / 2));
  const inside = (x, y) => {
    const dx = Math.min(x - x0, x0 + w - 1 - x), dy = Math.min(y - y0, y0 + h - 1 - y);
    return dx >= 0 && dy >= 0 && dx + dy >= cut;
  };
  return inside;
}

/**
 * Lay the hills of `plan` on `map` (its tiles changed in place: give it a copy). `open(tx, ty)`: plain dry ground that
 * may be built on. `start`: where the team steps in (kept clear by `clear` tiles). No random draws: each hill takes the
 * free place nearest `near[i]` (shares of the map's width and height), so nothing else in the area moves by chance.
 * Returns {cols, rows, T, level: Uint8Array, ramp: Uint8Array, hills: [{id, lv, x0, y0, w, h, x, y, ramps: [{x, y, dx, dy}]}]},
 * or null when none fitted.
 */
export function layHigh(map, start, open, plan, T = 16) {
  const { cols, rows, tiles } = map;
  const level = new Uint8Array(cols * rows), ramp = new Uint8Array(cols * rows);
  const hills = [];
  const sx = Math.floor(start.x / T), sy = Math.floor(start.y / T);
  const at = (x, y) => y * cols + x;
  const fitsAt = (x0, y0, w, h, lv) => {
    const inside = shape(x0, y0, w, h);
    for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) {
      if (x < 2 || y < 2 || x >= cols - 2 || y >= rows - 2) return false;
      if (level[at(x, y)] !== lv - 1 || ramp[at(x, y)]) return false; // (on the level below, and off its ramps)
      if (inside(x, y) && !open(x, y)) return false;
    }
    if (lv === 1 && Math.max(Math.abs(x0 + w / 2 - sx), Math.abs(y0 + h / 2 - sy)) < Math.max(w, h) / 2 + 5) return false; // (clear of where the team steps in)
    return hills.every((p) => p.lv !== lv || x0 > p.x0 + p.w + 2 || p.x0 > x0 + w + 2 || y0 > p.y0 + p.h + 2 || p.y0 > y0 + h + 2);
  };
  /** Cut one ramp, two tiles wide, in the side of the hill that faces (dx, dy), where the ground beyond it is open. */
  const cutRamp = (hill, inside, dx, dy) => {
    const { x0, y0, w, h, lv } = hill;
    const along = dx ? h : w;
    for (let off = 0; off < along / 2 - 1; off++) for (const sgn of [1, -1]) { // from the middle of the side outward
      const k = Math.floor(along / 2) + sgn * off - 1;
      const cells = [0, 1].map((i) => (dx ? { x: dx > 0 ? x0 + w - 1 : x0, y: y0 + k + i } : { x: x0 + k + i, y: dy > 0 ? y0 + h - 1 : y0 }));
      const ok = cells.every((c) => inside(c.x, c.y) && inside(c.x - dx, c.y - dy) && !inside(c.x + dx, c.y + dy) && ramp[at(c.x - dx, c.y - dy)] === 0
        && level[at(c.x + dx, c.y + dy)] === lv - 1 && tiles[at(c.x + dx, c.y + dy)] !== CLIFF && open(c.x + dx, c.y + dy) && open(c.x + 2 * dx, c.y + 2 * dy)
        && tiles[at(c.x - dx, c.y - dy)] !== CLIFF);
      if (!ok) continue;
      for (const c of cells) { tiles[at(c.x, c.y)] = tiles[at(c.x - dx, c.y - dy)]; ramp[at(c.x, c.y)] = 1; }
      hill.ramps.push({ x: (cells[0].x + 1) * T, y: (cells[0].y + (dx ? 1 : 0.5)) * T + (dx ? 0 : 0), tx: cells[0].x, ty: cells[0].y, dx, dy });
      return true;
    }
    return false;
  };
  const raise = (x0, y0, w, h, lv) => {
    const inside = shape(x0, y0, w, h);
    const hill = { id: hills.length + 1, lv, x0, y0, w, h, x: (x0 + w / 2) * T, y: (y0 + h / 2) * T, ramps: [] };
    const cells = [];
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (inside(x, y)) cells.push([x, y]);
    const before = cells.map(([x, y]) => tiles[at(x, y)]);
    for (const [x, y] of cells) {
      level[at(x, y)] = lv;
      let rim = false;
      for (let dy = -1; dy <= 1 && !rim; dy++) for (let dx = -1; dx <= 1; dx++) if (!inside(x + dx, y + dy)) { rim = true; break; }
      if (rim) tiles[at(x, y)] = CLIFF;
    }
    // the ramps: toward the team's way in first, then the opposite side, then the others; two at most, one at least
    const toStart = Math.abs(sx - (x0 + w / 2)) > Math.abs(sy - (y0 + h / 2)) ? [Math.sign(sx - (x0 + w / 2)) || 1, 0] : [0, Math.sign(sy - (y0 + h / 2)) || 1];
    const sides = [toStart, [-toStart[0], -toStart[1]], [toStart[1], toStart[0]], [-toStart[1], -toStart[0]]];
    for (const [dx, dy] of sides) { if (hill.ramps.length >= 2) break; cutRamp(hill, inside, dx, dy); }
    if (!hill.ramps.length) { // no way up anywhere: it is not built
      cells.forEach(([x, y], i) => { tiles[at(x, y)] = before[i]; level[at(x, y)] = lv - 1; });
      return null;
    }
    hills.push(hill);
    return hill;
  };
  const nearest = (w, h, lv, cx, cy, box) => {
    for (let r = 0; r <= Math.max(cols, rows); r++) {
      for (let k = -r; k <= r; k++) for (const [x, y] of [[cx + k, cy - r], [cx + k, cy + r], [cx - r, cy + k], [cx + r, cy + k]]) {
        const x0 = Math.round(x - w / 2), y0 = Math.round(y - h / 2);
        if (box && (x0 < box.x0 || y0 < box.y0 || x0 + w > box.x0 + box.w || y0 + h > box.y0 + box.h)) continue;
        if (fitsAt(x0, y0, w, h, lv)) return { x0, y0 };
      }
      if (box && r > Math.max(box.w, box.h)) break;
    }
    return null;
  };
  // where each hill would like to be: spread over the map (shares of its width and height), the first toward the start
  const NEAR = [[0.5, 0.5], [0.25, 0.3], [0.75, 0.7], [0.75, 0.3], [0.25, 0.7]];
  plan.forEach((want, i) => {
    const [fx, fy] = NEAR[i % NEAR.length];
    const cx = i === 0 ? Math.round((sx + cols / 2) / 2) : Math.round(cols * fx), cy = i === 0 ? Math.round((sy + rows / 2) / 2) : Math.round(rows * fy);
    for (let shrink = 0; shrink <= 4; shrink += 2) { // (it may come out a little smaller where the ground is busy)
      const w = want.w - shrink, h = Math.max(MIN, want.h - shrink);
      if (w < MIN) break;
      const p = nearest(w, h, 1, cx, cy, null);
      const hill = p && raise(p.x0, p.y0, w, h, 1);
      if (!hill) continue;
      if (want.top && w >= 13 && h >= 11) { // a second level on its top: the hill's own middle, ring and ramp inside it
        const tw = w - 6, th = h - 6, box = { x0: hill.x0 + 3, y0: hill.y0 + 3, w: tw, h: th };
        if (fitsTop(box)) { const top = raise(box.x0, box.y0, tw, th, 2); if (top) top.on = hill.id; }
      }
      break;
    }
  });
  function fitsTop(box) { // (every tile of it and round it on level 1, off the lower hill's ring and ramps)
    for (let y = box.y0 - 1; y <= box.y0 + box.h; y++) for (let x = box.x0 - 1; x <= box.x0 + box.w; x++) {
      if (level[at(x, y)] !== 1 || ramp[at(x, y)] || tiles[at(x, y)] === CLIFF) return false;
    }
    return true;
  }
  if (!hills.length) return null;
  // what each raised tile is, for the pictures: 1 a hill's top, 2 a cliff's face (lower ground to its south), 3 a
  // cliff's rim (any other side), 4 a ramp; `side`: which of its sides look out on lower ground (N 1, E 2, S 4, W 8)
  const kind = new Uint8Array(cols * rows), side = new Uint8Array(cols * rows);
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    const i = at(x, y), lv = level[i];
    if (!lv) continue;
    let bits = 0;
    [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]].forEach(([dx, dy, b]) => { if (level[at(x + dx, y + dy)] < lv) bits |= b; });
    side[i] = bits;
    kind[i] = ramp[i] ? 4 : tiles[i] !== CLIFF ? 1 : bits & 4 ? 2 : 3;
  }
  return { cols, rows, T, level, ramp, kind, side, hills };
}

/**
 * Hills at places given, for a map that is laid out by hand (the Red canyon, advcanyon.js): each of `rects` is
 * {x0, y0, w, h, lv (1 or 2), cut (tiles cut off each corner, 0 for a built terrace), ramps: [{side: "n"|"e"|"s"|"w",
 * at (tiles along the side to the ramp's first tile), wide (2 or 4)}]}. A level 2 one must lie inside a level 1 one,
 * a tile clear of its ring. Nothing is checked against the ground: the map's maker has left the room. The map's tiles
 * are changed in place (ring to cliff; a ramp takes the ground just inside it). Returns what layHigh returns.
 */
export function layFixed(map, rects, T = 16) {
  const { cols, rows, tiles } = map;
  const level = new Uint8Array(cols * rows), ramp = new Uint8Array(cols * rows);
  const hills = [];
  const at = (x, y) => y * cols + x;
  const DIR = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
  for (const r of [...rects].sort((p, q) => p.lv - q.lv)) {
    const { x0, y0, w, h, lv } = r, cut = r.cut == null ? Math.min(2, Math.floor((Math.min(w, h) - 5) / 2)) : r.cut;
    const inside = (x, y) => { const dx = Math.min(x - x0, x0 + w - 1 - x), dy = Math.min(y - y0, y0 + h - 1 - y); return dx >= 0 && dy >= 0 && dx + dy >= cut; };
    const hill = { id: hills.length + 1, lv, x0, y0, w, h, x: (x0 + w / 2) * T, y: (y0 + h / 2) * T, ramps: [], ...(r.name ? { name: r.name } : {}) };
    if (lv === 2) { const on = hills.find((p) => p.lv === 1 && x0 > p.x0 && y0 > p.y0 && x0 + w < p.x0 + p.w && y0 + h < p.y0 + p.h); if (on) hill.on = on.id; }
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      if (!inside(x, y)) continue;
      level[at(x, y)] = lv;
      let rim = false;
      for (let dy = -1; dy <= 1 && !rim; dy++) for (let dx = -1; dx <= 1; dx++) if (!inside(x + dx, y + dy)) { rim = true; break; }
      if (rim) tiles[at(x, y)] = CLIFF;
    }
    for (const rp of r.ramps || []) {
      const [dx, dy] = DIR[rp.side];
      for (let k = 0; k < (rp.wide || 2); k += 2) { // (as pairs of tiles: each pair is one ramp to the pictures and to the foes)
        const cells = [0, 1].map((i) => (dx ? { x: dx > 0 ? x0 + w - 1 : x0, y: y0 + rp.at + k + i } : { x: x0 + rp.at + k + i, y: dy > 0 ? y0 + h - 1 : y0 }));
        for (const c of cells) { tiles[at(c.x, c.y)] = tiles[at(c.x - dx, c.y - dy)]; ramp[at(c.x, c.y)] = 1; }
        hill.ramps.push({ x: (cells[0].x + 1) * T, y: (cells[0].y + (dx ? 1 : 0.5)) * T, tx: cells[0].x, ty: cells[0].y, dx, dy });
      }
    }
    hills.push(hill);
  }
  if (!hills.length) return null;
  const kind = new Uint8Array(cols * rows), side = new Uint8Array(cols * rows);
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    const i = at(x, y), lv = level[i];
    if (!lv) continue;
    let bits = 0;
    [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]].forEach(([dx, dy, b]) => { if (level[at(x + dx, y + dy)] < lv) bits |= b; });
    side[i] = bits;
    kind[i] = ramp[i] ? 4 : tiles[i] !== CLIFF ? 1 : bits & 4 ? 2 : 3;
  }
  return { cols, rows, T, level, ramp, kind, side, hills };
}

const tile = (high, x, y) => { const tx = Math.floor(x / high.T), ty = Math.floor(y / high.T); return tx < 0 || ty < 0 || tx >= high.cols || ty >= high.rows ? -1 : ty * high.cols + tx; };
/** The level of the ground at a point: 0 the area's own ground, 1 a hill, 2 a hill's top. */
export const levelAt = (high, x, y) => { if (!high) return 0; const i = tile(high, x, y); return i < 0 ? 0 : high.level[i]; };
/** Whether the point is on a ramp (between its hill's level and the one below). */
export const rampAt = (high, x, y) => { if (!high) return false; const i = tile(high, x, y); return i >= 0 && high.ramp[i] === 1; };
/** Whether something on level `la` reaches something on level `lb`: the same level, or either of them on a ramp between
 * the two (a ramp joins its hill's level to the one below). */
export const reaches = (la, rampA, lb, rampB) => la === lb || (rampA && la - 1 === lb) || (rampB && lb - 1 === la);

/**
 * The edge of a hill just ahead: standing at (x, y) on level L (not on a ramp) and heading `dir`, whether the cliff of
 * its own hill lies within `near` px that way with lower ground beyond it. Returns the level beyond, or -1.
 */
export function edgeAhead(high, map, x, y, dir, near = 11) {
  if (!high || !dir) return -1;
  const d = Math.hypot(dir.x, dir.y);
  if (d < 0.01) return -1;
  const L = levelAt(high, x, y);
  if (L < 1 || rampAt(high, x, y)) return -1;
  const ux = dir.x / d, uy = dir.y / d;
  const i = tile(high, x + ux * near, y + uy * near);
  if (i < 0 || high.level[i] !== L || map.tiles[i] !== CLIFF) return -1;
  for (let s = near + 4; s <= near + high.T * 2.5; s += 4) { // the first ground past the cliff
    const j = tile(high, x + ux * s, y + uy * s);
    if (j < 0) return -1;
    if (map.tiles[j] === CLIFF && high.level[j] === L) continue;
    return high.level[j] < L ? high.level[j] : -1;
  }
  return -1;
}

/** Whether a jump begun on level `from` may pass over the point: never onto a higher level (`climb`: how many levels
 * up the Ivy mitts allow, 0 without them). */
export const jumpStops = (high, x, y, from, climb = 0) => !!high && levelAt(high, x, y) > from + climb;

/** A standing place on a hill for a far attacker: on level `lv` or higher, near the rim (within `rim` tiles of a cliff),
 * the one nearest `p`. `ok(x, y)`: a foe may stand there. Returns {x, y, hill} or null. */
export function ledgeNear(high, map, p, ok, far = 420) {
  if (!high) return null;
  let best = null, bd = far;
  for (const h of high.hills) {
    for (let ty = h.y0 + 1; ty < h.y0 + h.h - 1; ty++) for (let tx = h.x0 + 1; tx < h.x0 + h.w - 1; tx++) {
      const i = ty * high.cols + tx;
      if (high.level[i] !== h.lv || high.ramp[i] || map.tiles[i] === CLIFF) continue;
      let rim = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (map.tiles[i + dx + dy * high.cols] === CLIFF) rim = true;
      if (!rim) continue;
      const x = (tx + 0.5) * high.T, y = (ty + 0.5) * high.T, d = Math.hypot(x - p.x, y - p.y);
      if (d < bd && d > 60 && ok(x, y)) { bd = d; best = { x, y, hill: h.id }; }
    }
  }
  return best;
}
