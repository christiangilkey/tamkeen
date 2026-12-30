// The bosses' own rooms on the soft ground (softground.js): which ground of a room is drawn as which, and what lies on it
// besides (Chris's arenas, 2026-12-28; the artist's list: map-art-rest/FINAL/LIST.md). DRAWING ONLY: the tiles, where one can
// walk and what each does are the room's own as ever (bossplaces.js ROOMS); map.rooms says which rows are which room's.
//
//   ROOM_GROUND   room (or its `look`) -> { ground: the look it wears there }; a floor's art is one word here and its picture in softground.js NAMED
//   lampOver      inside the Marid's lamp: a round brass wall without steps, the engraved band, the light from the spout
//   marshOver     the Nasnas's marsh: a lighter middle, wet patches that shine a little, pale plants
//   reedsOf       the reeds along its water
//   clustersIn    the Geode warden's ring of crystal: which tiles bear a cluster, in loose groups
const T = 16;
const ROCKY = { cave_rock: "room_rock" };
export const ROOM_GROUND = {
  white_room: ROCKY, flooded_hall: { flooded_floor: "hall_water" }, hill_road: ROCKY, cleft_road: ROCKY, tip_road: ROCKY, ash_road: ROCKY,
  geode_heart: { ...ROCKY, crystal_floor: "crystals", glow_moss: "moss_grass" },
  geode_hall: { ...ROCKY, crystal_floor: "crystals", glow_moss: "moss_grass", cave_floor: "geode_floor" }, // (the same room with the wall that opens: bossplaces.js `look`)
  marsh_twice: { black_water: "bog_water", black_shallows: "bog_shallows", grass: "marsh_moss", flowers: "marsh_moss", tall_grass: "marsh_moss", marsh: "marsh_moss" },
  marsh_shore: { black_water: "bog_water", black_shallows: "bog_shallows", grass: "marsh_moss", flowers: "marsh_moss", tall_grass: "marsh_moss", marsh: "marsh_moss" }, // (the same island with the broken arch; one picture lies over it: bossplace-exits.js)
  river_road: { dungeon_wall: "high" }, // (the bank the drain comes out of: mossy slabs with a ragged edge and a rock face, not the dungeon's built wall)
  marsh_road: { black_water: "bog_water", black_shallows: "bog_shallows" }, marsh_gate_road: { black_water: "bog_water", black_shallows: "bog_shallows" },
  yard_hall: { broken_flags: "yard_plate" }, // (Static's junkyard with the wall that breaks)
  names_hall: { flooded_floor: "hall_water" }, // (the Mumbler's hall with the grate; its floor is one picture: bossplace-exits.js)
  court_hall: { court_flags: "court_calm" }, // (El Testigo's court with the great door)
  lamp_hall: { temple_wall: "lamp_wall", temple_floor: "lamp_plate", court_flags: "lamp_plate" }, // (with its mouth in the back wall)
  lamp_heart: { temple_wall: "lamp_wall", temple_floor: "lamp_floor", court_flags: "lamp_floor" },
};
/** Rows round a room that are its picture too (the band of its wall or its water: bossplaces.js PAD). */
const ROUND = 10;
/** Which room's look tile row `y` wears: { id, y0, y1 } or null. */
export function roomAt(map, y) {
  for (const r of map.rooms || []) if (ROOM_GROUND[r.look || r.id] && y >= r.y0 && y < r.y1) return r;
  let best = null, bd = ROUND + 1; for (const r of map.rooms || []) if (ROOM_GROUND[r.look || r.id]) { const d = y < r.y0 ? r.y0 - y : y - r.y1 + 1; if (d < bd) { bd = d; best = r; } }
  return best;
}

const hash = (s, x, y) => { let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
const roll = (s, x, y) => hash(s, x, y) / 4294967296;
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16), bay = (x, y) => BAY[(y & 3) * 4 + (x & 3)];

// ---------- inside the lamp ----------
/** Brass, dark to light: light and shade are steps up and down it. */
/** The same in the hall with the mouth at the back: PixelLab's redder brass (`lamp_plate`), its wall in the shade under the drawn one. */
const HALL = [0x2e222f, 0x6e2727, 0x9e4539, 0xcd683d, 0xe6904e, 0xfbb954, 0xfbff86], HALL_OF = new Map(HALL.map((c, i) => [c, i]));
const BRASS = [0x2e222f, 0x4c3e24, 0x855341, 0xd4ac6a, 0xfbb954, 0xfbff86], STEP_OF = new Map(BRASS.map((c, i) => [c, i]));
const SOFTEN = 11, FAR = 34, MARGIN = FAR + 1; // (how far the tiles' steps are rounded off, how far from the wall anything is asked, px)
const RX = 15.6 * T, RY = 10.6 * T; // (the round floor, bossplaces.js lamp_heart)
/** How much of a soft brush at px `x` falls on tile `k`. */
const bell = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), p = 0.3989423 * Math.exp((-z * z) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
const share = (x, k) => bell(((k + 1) * T - x - 0.5) / SOFTEN) - bell((k * T - x - 0.5) / SOFTEN);
/** What the lamp's room is, worked out once a plan. `floor(x, y)`: is tile (x, y) floor? */
export function lampRoom(plan, room) {
  const hall = !!room.look, { cols } = plan, at = plan.ids.indexOf(hall ? "lamp_plate" : "lamp_floor"), floor = (x, y) => x >= 0 && x < cols && y >= room.y0 && y < room.y1 && plan.low[y * cols + x] === at, rows = room.y1 - room.y0;
  let n = 0, sx = 0, sy = 0, far = -1e9, spout = null;
  for (let y = room.y0; y < room.y1; y++) for (let x = 0; x < cols; x++) if (floor(x, y)) { n++; sx += x; sy += y; if (x - y > far) { far = x - y; spout = { x: x * T + 8, y: y * T + 8 }; } }
  const up = hall ? rows - 26 : 0;
  return { floor, hall, spout: hall ? null : spout, y0: room.y0, cx: (Math.floor(cols / 2) - 3 + 0.5) * T, cy: (room.y0 + up + Math.floor((rows - up) / 2) + 1.5) * T, mx: (sx / Math.max(1, n) + 0.5) * T, my: (sy / Math.max(1, n) + 0.5) * T };
}
/** The lamp over w x h px from (x0, y0): every pixel that is its floor or its wall (`mine(x, y)`), laid anew. `put(x, y, c)`. */
export function lampOver(L, x0, y0, w, h, { floorTex, bandTex, mine, put }) {
  const W = w + 2 * MARGIN, H = h + 2 * MARGIN, ax = x0 - MARGIN, ay = y0 - MARGIN, big = new Uint8Array(W * H);
  // the room's outline without the tiles' steps: how much floor lies round each pixel, half or more is floor
  const t0 = Math.floor(ay / T) - 3, t1 = Math.floor((ay + H) / T) + 3, lines = [];
  for (let ty = t0; ty <= t1; ty++) {
    const line = new Float32Array(W); let any = false;
    for (let tx = Math.floor(ax / T) - 3; tx <= Math.floor((ax + W) / T) + 3; tx++) if (L.floor(tx, ty)) { any = true; for (let x = Math.max(0, tx * T - 36 - ax), e = Math.min(W, (tx + 1) * T + 36 - ax); x < e; x++) line[x] += share(ax + x, tx); }
    lines.push(any ? line : null);
  }
  for (let y = 0; y < H; y++) {
    const Y = ay + y, sum = new Float32Array(W);
    for (let ty = Math.floor((Y - 36) / T); ty <= Math.floor((Y + 36) / T); ty++) { const l = lines[ty - t0]; if (!l) continue; const s = share(Y, ty); for (let x = 0; x < W; x++) sum[x] += l[x] * s; }
    for (let x = 0; x < W; x++) if (sum[x] > 0.5) big[y * W + x] = 1;
  }
  // how far up or down each pixel's other side is, then the true distance to it
  const gap = new Uint8Array(W * H).fill(FAR);
  for (let x = 0; x < W; x++) {
    for (let y = 1, d = FAR; y < H; y++) { d = big[y * W + x] !== big[(y - 1) * W + x] ? 1 : Math.min(FAR, d + 1); gap[y * W + x] = d; }
    for (let y = H - 2, d = FAR; y >= 0; y--) { d = big[y * W + x] !== big[(y + 1) * W + x] ? 1 : Math.min(FAR, d + 1); if (d < gap[y * W + x]) gap[y * W + x] = d; }
  }
  const away = (i, me) => { let best = gap[i] * gap[i]; for (let d = 1; d * d < best; d++) for (const j of [i - d, i + d]) { const g = big[j] !== me ? 0 : gap[j], q = g * g + d * d; if (q < best) best = q; } return Math.min(FAR, Math.sqrt(best)); };
  const texel = (t, x, y) => { const o = ((((y % t.height) + t.height) % t.height) * t.width + (((x % t.width) + t.width) % t.width)) * 4; return (t.data[o] << 16) | (t.data[o + 1] << 8) | t.data[o + 2]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x0 + x, Y = y0 + y; if (!mine(X, Y)) continue;
    const i = (y + MARGIN) * W + x + MARGIN, inside = big[i], d = away(i, inside), b = bay(X, Y - L.y0); let c, step = 0;
    if (inside) {
      const round = Math.hypot((X - L.cx) / RX, (Y - L.cy) / RY) < 1.03, band = round && d >= 13 && d < 27;
      if (L.hall) c = texel(floorTex, X, Y - L.y0);
      else c = round && ((d >= 12 && d < 13) || (d >= 27 && d < 28)) ? 0x4c3e24 : band ? texel(bandTex, X, Y - L.y0) : texel(floorTex, X, Y - L.y0);
      if (L.spout) { const g = 1 - Math.hypot(X - L.spout.x, (Y - L.spout.y) * 1.3) / 420; if (g > 0 && g ** 1.6 * 1.5 > b + 0.75) step++; }
      if (!round && d >= 3) step++;
      if (d < 9 && b < 1 - d / 9) step--;
      if (d < 3) step--;
    } else {
      const u = (Y - L.my) * 1.45, v = X - L.mx, rib = ((Math.atan2(u, v) / (2 * Math.PI)) * 56) % 1;
      c = (rib < 0 ? rib + 1 : rib) < 0.07 || Math.floor(Math.hypot(u, v)) % 46 < 1 ? 0x2e222f : L.hall ? 0x6e2727 : 0x4c3e24;
      if (d < 5) step++; if (d < 12 && b < 1 - d / 12) step++;
    }
    const ramp = L.hall ? HALL : BRASS, of = L.hall ? HALL_OF : STEP_OF;
    if (step && of.has(c)) c = ramp[Math.max(0, Math.min(ramp.length - 1, of.get(c) + step))];
    put(X, Y, c);
  }
}

// ---------- the marsh ----------
const MOSS = 0x165a4c, MOSS_LIT = 0x2a6a3c, MOSS_DIM = 0x374e4a, WET = 0x0b5e65;
/** Where its wet patches, their glints and its pale plants lie: once a room. `isle`: the room's middle and half its size, px. */
export function marshRoom(plan, room) {
  const { cols, seed } = plan, cx = (Math.floor(cols / 2) + 0.5) * T, cy = (room.y0 + (room.y1 - room.y0) / 2) * T, hx = 21 * T, hy = ((room.y1 - room.y0) / 2) * T, s = seed & 0xffff, wet = [], plants = new Map();
  const spot = (k, q) => [Math.floor(cx + (roll(s + q, k, 1) - 0.5) * 2 * hx), Math.floor(cy + (roll(s + q, k, 2) - 0.5) * 2 * hy)];
  for (let k = 0; k < 26; k++) {
    const [x, y] = spot(k, 231), r = 9 + Math.floor(roll(s + 233, k, 3) * 12), glints = [];
    for (let j = 0; j < 4; j++) glints.push([x + Math.floor((roll(s + 234, k, j) - 0.5) * 22), y + Math.floor((roll(s + 235, k, j) - 0.5) * 8)]);
    wet.push({ x, y, r, glints });
  }
  for (let k = 0; k < 60; k++) { const [x, y] = spot(k, 236); for (const [dx, dy, c] of [[0, 0, 0x92a984], [0, -1, 0xb2ba90], [-1, -2, 0xc7dcd0], [1, -2, 0xb2ba90], [0, -3, 0xc7dcd0]]) plants.set((y + dy) * 65536 + x + dx, c); }
  return { cx, cy, hx, hy, wet, plants };
}
/** What becomes of the moss's colour `c` at (x, y). */
export function marshOver(M, x, y, c) {
  if (c !== MOSS && c !== MOSS_LIT && c !== MOSS_DIM) return c;
  const plant = M.plants.get(y * 65536 + x); if (plant !== undefined && c !== MOSS_DIM) return plant;
  for (const p of M.wet) {
    const dx = x - p.x, dy = y - p.y; if (dy > p.r || dy < -p.r || dx > p.r * 2 || dx < -p.r * 2) continue;
    const q = Math.hypot(dx / 2, dy) / p.r; if (q >= 1 || bay(x, y) <= q * 0.9) continue;
    if (q >= 0.5) return MOSS_DIM;
    return p.glints.some(([gx, gy]) => y === gy && x >= gx && x < gx + 3) ? 0x92a984 : WET;
  }
  if (c === MOSS) { const q = Math.hypot((x - M.cx) / (M.hx * 0.52), (y - M.cy) / (M.hy * 0.6)); if (q < 1 && bay(x, y) < (1 - q) * 1.6) return MOSS_LIT; }
  return c;
}
export const REEDS = [0, 1, 2].map((n) => `battle/things/marsh_reeds_${n}.png`);
/** The reeds a step lighter than they are drawn, so they stand out on the moss. */
export const REED_TO = { "165a4c": "2a6a3c", "2a6a3c": "3a8443", "3a8443": "a2a947", "374e4a": "2a6a3c" };
/** The clumps along the water that touch w x h px from (x0, y0), back to front: [{x, y, n}], its left and its foot. In groups:
 * half of the blocks of 3 x 3 tiles bear any. */
export function reedsOf(plan, room, x0, y0, w, h) {
  const at = plan.ids.indexOf("bog_shallows"), out = [], { cols, seed } = plan, s = seed & 0xffff; if (at < 0) return out;
  for (let ty = Math.max(room.y0, (y0 >> 4) - 2); ty <= Math.min(room.y1 - 1, (y0 + h + 20) >> 4); ty++) for (let tx = Math.max(0, (x0 >> 4) - 3); tx <= Math.min(cols - 1, (x0 + w + 8) >> 4); tx++) {
    if (plan.low[ty * cols + tx] !== at || roll(s + 221, tx, ty) >= 0.7 || roll(s + 238, Math.floor(tx / 3), Math.floor(ty / 3)) >= 0.5) continue;
    const many = 3 + Math.floor(roll(s + 239, tx, ty) * 3);
    for (let j = 0; j < many; j++) out.push({ x: tx * T + Math.floor(roll(s + 240, tx, ty + j) * 20) - 6, y: ty * T + 10 + Math.floor(roll(s + 241, tx + j, ty) * 8), n: (tx + ty + j) % 3 });
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

// ---------- the crystal ring ----------
/** Whether tile (x, y) of the geode's ring bears a cluster: about 28 in 100, in loose groups. */
export const clusterIn = (seed, x, y) => roll(seed + 82, Math.floor(x / 3), Math.floor(y / 2)) < 0.45 && roll(seed + 81, x, y) < 0.63;
