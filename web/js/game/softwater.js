// The new water (newwater.js) on Adventure's own maps (softground.js): prototype "adv_new_water". This file says what the
// water is there: which tile is which water and which of it is too deep (the real rule, battlemap.js TERRAIN), what the
// ground at its shore is, where the falls, springs and posts are, where a built floor meets it, who stands in it, the tide.
import { T, PIECE, alike, famOf, lifted, lows, meet, natural, patches, realOf, texel, waterOf, waters } from "./softground.js";
import { tideFlow } from "./tideflow.js";
import { seaCover } from "./seacover.js";
import { COLOURS, FRAME_MS, LOOP, MARGIN, RAMPS, WATERS, WHITE, bake, banks, brightOf, waterShow, waterWorld } from "./newwater.js";

const SANDY = new Set(["sand", "wet_sand", "shingle", "red_sand"]), BEACH = new Set(["sand", "wet_sand"]), ROCKY = new Set(["shingle", "high", "slate_shelf", "ore_rock", "slickrock", "rubble", "river_bed"]);
/** Built floors one walks on: where one meets water its edge is worn round as any shore, not cut along the tiles. */
export const FLOORS = new Set(["stone_floor", "dungeon_lower_floor", "wood_floor", "timber_floor", "ink_boards", "temple_floor", "court_flags"]);
/** An area whose water has its own colours (the kinds' own ramps else). */
const RAMP = { night: "mist", snow: "snow" };
/** Grass and earth: only there a bank is shaded and has a dark line. */
const SOFT_BANK = new Set(["grass", "tall_grass", "flowers", "moss_grass", "dirt", "forest_floor", "roots", "mud", "heather", "reed_bed", "peat", "marsh", "bare_ground", "packed_earth"]);
const FLOOR_DIP = 9; // (how far from the water a built floor's edge is laid anew, px)

/** Mistmere's black water is a misty lake where it is wide (a river too, on under its bridges); a pool of fewer tiles than this is a muddy bog hole. */
export const BOG = 24;
const BLACK = new Set(["black_water", "black_shallows"]);

/** The plan with the built floors beside water as grounds too (`floors`: whether there are any). */
export function shorePlan(map, BM, plan) {
  if (plan.shore) return plan.shore;
  const { cols, rows, low, fam } = plan, wet = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && low[y * cols + x] !== 255 && fam[low[y * cols + x]] === "water";
  const own = low.slice(), ids = plan.ids.slice(), at = {}, hall = ids.includes("hall_water"); let any = false;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x; if (low[i] !== 255) continue;
    const chain = BM.tileChain(map, x, y), top = chain[chain.length - 1]; if (!FLOORS.has(top) && !(hall && top === "dungeon_wall")) continue;
    let by = false; for (let j = -2; j <= 2 && !by; j++) for (let k = -2; k <= 2; k++) if (wet(x + k, y + j)) { by = true; break; }
    if (by) { own[i] = at[top] || (at[top] = ids.push(top) - 1); any = true; }
  }
  const from = ids.length, twin = {}, met = new Set(); // (the bog holes: the same water under a number of its own)
  for (let i = 0; i < low.length; i++) if (low[i] !== 255 && BLACK.has(ids[low[i]]) && !met.has(i)) {
    const pool = [i]; met.add(i);
    for (let q = 0; q < pool.length; q++) { const x = pool[q] % cols, y = (pool[q] - x) / cols; for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const c = b * cols + a; if ((wet(a, b) || (a >= 0 && b >= 0 && a < cols && b < rows && /bridge|boardwalk/.test(map.tiles[c]))) && !met.has(c)) { met.add(c); pool.push(c); } } }
    if (pool.filter((c) => low[c] !== 255).length < BOG) for (const c of pool) { const k = low[c]; if (k === 255 || !BLACK.has(ids[k])) continue; own[c] = twin[k] || (twin[k] = ids.push(ids[k]) - 1); any = true; }
  }
  if (!any) return (plan.shore = Object.assign(Object.create(plan), { floors: false }));
  const N = ids.length, pair = [], reachOf = new Uint8Array(N * N).fill(5), first = ids.map((id) => plan.ids.indexOf(id)); // (a floor is always another thing to stand on than water: at most 5 px)
  for (let a = 1; a < N; a++) for (let b = 1; b < N; b++) { pair[a * N + b] = meet(ids[a], ids[b]); if (first[a] > 0 && first[b] > 0) reachOf[a * N + b] = plan.reachOf[first[a] * plan.ids.length + first[b]]; }
  const basin = ids.indexOf("hall_water"); if (basin > 0) for (let a = 1; a < N; a++) if (ids[a] === "dungeon_wall" || FLOORS.has(ids[a])) reachOf[a * N + basin] = reachOf[basin * N + a] = 0; // (built basins: straight)
  return (plan.shore = Object.assign(Object.create(plan), { floors: ids.some((id) => FLOORS.has(id)), bogs: from, ids, low: own, sameLow: alike(own, cols, rows, false), liftLow: lifted(own, cols, rows), pair, reachOf, rank: ids.map((id, k) => (first[k] >= 0 ? plan.rank[first[k]] : 880)), fam: ids.map((id) => (id ? (FLOORS.has(id) || id === "dungeon_wall" ? "floor" : famOf(id)) : "")), alone: ids.map((id) => (id ? meet(id, "grass") : null)) }));
}

/** What the module needs to know of the water on a map. */
export function worldOf({ map, BM, plan, tex, rain = false, theme = map.theme }) {
  const sp = shorePlan(map, BM, plan), { cols, rows, low, fam, ids } = sp, wt = waterOf(plan);
  const kinds = ids.map((id, k) => {
    if (!id) return { built: true };
    if (fam[k] === "water") { const q = WATERS[id] || WATERS.shallows; return { water: { ...q, ...(sp.bogs && k >= sp.bogs ? { ramp: "swamp" } : {}), deep: q.dark || BM.TERRAIN[realOf(id)].walk === false } }; }
    return { sand: SANDY.has(id), beach: BEACH.has(id), rock: ROCKY.has(id), built: fam[k] === "floor", plant: fam[k] === "plant", soft: SOFT_BANK.has(id) };
  });
  const isWet = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && low[y * cols + x] !== 255 && fam[low[y * cols + x]] === "water";
  const wetAt = (x, y) => isWet(Math.floor(x / T), Math.floor(y / T));
  const falls = [], posts = [], springs = [];
  for (const p of map.props || []) {
    const x = Math.round(p.x * T + (p.w || 1) * 8), y = (p.y + 1) * T; if (p.id === "great_falls") { falls.push({ x, y }); continue; }
    const info = BM.PROPS[p.id]; if (info && wetAt(x, y - 3)) posts.push({ x, y: y - 3, r: Math.max(5, Math.min(30, Math.round(((info.size && info.size[0]) || 16) / 3))) });
  }
  const seen = new Set(); // (each spring's own middle)
  for (const sid of ["spring", "mineral_pool"].map((id) => ids.indexOf(id))) if (sid > 0) for (let i = 0; i < low.length; i++) if (low[i] === sid && !seen.has(i)) {
    const pool = [i]; seen.add(i); let sx = 0, sy = 0; for (let q = 0; q < pool.length; q++) { const c = pool[q], x = c % cols; sx += x; sy += (c - x) / cols; for (const [d, ok] of [[1, x < cols - 1], [-1, x > 0], [cols, true], [-cols, true]]) if (ok && low[c + d] === sid && !seen.has(c + d)) { seen.add(c + d); pool.push(c + d); } }
    springs.push({ x: (sx / pool.length + 0.5) * T, y: (sy / pool.length + 0.5) * T, r: Math.sqrt(pool.length) * T * 0.5 });
  }
  const shore = (x, y) => (isWet(x, y) ? wt.shore[y * cols + x] : 0), cl = (v, m) => Math.max(0, Math.min(m - 1, v));
  /** Tile by tile: how wide the water is, the most px from land of any water within two tiles (land: of the water beside it). */
  let widths = null; const widthOf = () => { if (widths) return widths; widths = new Uint8Array(cols * rows); for (const c of wt.cells) { const x = c % cols, y = (c - x) / cols, s = wt.shore[c]; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < cols && Y < rows && s > widths[Y * cols + X]) widths[Y * cols + X] = s; } } return widths; };
  const between = (of) => (X, Y) => { const u = X / T - 0.5, v = Y / T - 0.5, x = Math.floor(u), y = Math.floor(v), a = u - x, b = v - y, s = (i, j) => of(cl(x + i, cols), cl(y + j, rows)); return (s(0, 0) * (1 - a) + s(1, 0) * a) * (1 - b) + (s(0, 1) * (1 - a) + s(1, 1) * a) * b; };
  return waterWorld({ w: cols * T, h: rows * T, kinds, falls, posts, springs, rain, ramp: RAMP[theme] || null, plan: sp,
    codes: (x0, y0, w, h) => lows(sp, x0, y0, w, h),
    touches: (x0, y0, w, h) => { for (let y = Math.floor(y0 / T) - 1; y <= (y0 + h) / T + 1; y++) for (let x = Math.floor(x0 / T) - 1; x <= (x0 + w) / T + 1; x++) if (isWet(x, y)) return true; return false; },
    far: between(shore), wide: between((x, y) => widthOf()[y * cols + x]), shoreline: theme === "cave",
    under: (P) => (code, X, Y) => { // the ground's own picture, seen through the water (a grassy bank's earth, not its grass)
      const k = kinds[code]; if (!k || k.plant) return -1;
      const t = tex[ids[code]]; if (!t) return -1;
      const q = texel(t, sp.seed, X, Y, 0, P), d = t.img.data; return d[q + 3] < 200 ? -1 : (d[q] << 16) | (d[q + 1] << 8) | d[q + 2];
    } });
}

/** The water of one Adventure map, as softground.js lays its pieces. `canvas(w, h)` makes one; `calm()`: less movement. */
export function waterLayer({ map, BM, want, tex, canvas, layer, plan, calm = () => false, rain = () => false, theme = map.theme, flows = true }) { // (`flows`: the tide runs in and out, tideflow.js)
  const show = waterShow({ canvas }), stats = { ms: 0, worst: 0, bytes: 0, pieces: 0 }; let world = null, todo = null, tideNow = null;
  /** A new plan (the map's first, or after a wall broke): its water is its own shore, and holds still in the strips. */
  function of(p) { p.dry = true; p.anim = p.anim.map((a, k) => a && p.fam[k] !== "water"); world = worldOf({ map, BM, plan: p, tex, rain: rain(), theme }); todo = null; before = new Map([...before, ...tides].slice(-TIDES)); tides.clear(); shownTide = null; return world; }
  const withBottom = (w, x0, y0, W, H) => ({ ...w, bottom: w.under(patches(w.plan.seed, x0 - 2, y0 - 2, W + 4, H + 4)) });
  /** One piece's part in the ground being laid (softground.js laying): the bank's dark line, the floors' round edges,
   * what covers the water, then its first frame. */
  function piece(p, x0, y0, w, h) {
    if (!world || !world.touches(x0 - MARGIN, y0 - MARGIN, w + 2 * MARGIN, h + 2 * MARGIN)) return null;
    const my = withBottom(world, x0, y0, w, h); let land = null, cover = null;
    return {
      land(out) { banks(my, x0, y0, w, h, out); land = out.slice(); },
      floors(g) { // (where a floor's old straight edge, or water, shows and the worn edge has floor: the floor)
        if (!my.plan.floors) return;
        const M = FLOOR_DIP, W = w + 2 * M, code = my.codes(x0 - M, y0 - M, W, h + 2 * M), wet = (i) => my.kinds[code[i]].water, fill = new Map(); let hit = false;
        const im = g.getImageData(0, 0, w, h), d = im.data, own = my.plan.ids.indexOf("hall_water"); let rimUp = false; const basin = (code, i, W) => { if (own < 0) return false; const at = (k) => code[k] === own; rimUp = at(i + W) || at(i + 2 * W) || at(i + 1) || at(i + 2) || at(i + W + 1) || at(i + 2 * W + 2); return rimUp || at(i - W) || at(i - 1) || at(i - 2 * W) || at(i - 2) || at(i - W - 1); }; // (the hall's basins: a rim of stone, light above and left, dark below and right)
        const near = new Uint8Array(W * (h + 2 * M)); for (let y = 0, i = 0; y < h + 2 * M; y++) for (let x = 0; x < W; x++, i++) if (wet(i)) near[i] = M + 1;
        for (let k = M; k > 0; k--) for (let i = W; i < near.length - W; i++) if (!near[i] && (near[i - 1] === k + 1 || near[i + 1] === k + 1 || near[i - W] === k + 1 || near[i + W] === k + 1)) near[i] = k;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = (y + M) * W + x + M, k = my.kinds[code[i]]; if (!near[i] || !k.built || !code[i]) continue;
          const X = x0 + x, Y = y0 + y, cx = Math.floor((X + 8) / T), cy = Math.floor((Y + 8) / T), id = my.plan.ids[code[i]], sh = BM.SHEETS[id], key = cy * 4096 + cx; if (!sh) continue;
          if (map.tiles[Math.min(map.rows - 1, Y >> 4) * map.cols + Math.min(map.cols - 1, X >> 4)] !== id && my.plan.low[(Y >> 4) * map.cols + (X >> 4)] === 255) continue; // (a wall stands there)
          if (!tex[id]) { const f = want(sh.fill); if (!f) continue; const c = canvas(f.width, f.height), q = c.getContext("2d"); q.drawImage(f, 0, 0); tex[id] = { img: q.getImageData(0, 0, f.width, f.height), n: Math.max(1, f.width / T), pattern: true }; }
          if (!fill.has(key)) { const l = BM.drawCorners(map, cx, cy).find((q) => q.terrain === id); fill.set(key, l ? l.fill : 0); }
          const t = tex[id].img, s = (((Y + 8) % T) * t.width + (fill.get(key) % tex[id].n) * T + ((X + 8) % T)) * 4, o = (y * w + x) * 4; let a = t.data[s], b = t.data[s + 1], c = t.data[s + 2];
          if (basin(code, i, W)) { const c2 = near[i] === M ? (rimUp ? 0x9babb2 : 0x2e222f) : near[i] === M - 1 && rimUp ? 0x7f708a : -1; if (c2 >= 0) { a = c2 >> 16; b = (c2 >> 8) & 255; c = c2 & 255; } }
          else if (near[i] === M) { a = 0x2e; b = 0x22; c = 0x2f; } else if (near[i] === M - 1 && wet(Math.max(0, i - 2 * W)) === undefined) { a = 0x3e; b = 0x35; c = 0x46; } // (its lip over the water)
          d[o] = a; d[o + 1] = b; d[o + 2] = c; d[o + 3] = 255; hit = true;
        }
        if (hit) g.putImageData(im, 0, 0);
      },
      cover(built, decals) {
        const c = canvas(w, h), g = c.getContext("2d", { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, -x0, -y0);
        for (const [l, x, y] of built) if (!FLOORS.has(l.terrain)) layer(g, l, x, y, 0);
        decals(g, x0, y0, w, h);
        const d = g.getImageData(0, 0, w, h).data; cover = new Uint8Array(w * h); let any = false; for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 40) { cover[i] = 1; any = true; }
        if (!any) cover = null;
      },
      /** Its whole loop at once: that costs hardly more than its first frame (nearly all of the work is where the water is
       * and how deep). Only the first frame while less movement is asked for; the loop then comes later (more). */
      *first() {
        const got = yield* bake({ ...my, rain: rain() }, x0, y0, w, h, land, cover, calm() ? 1 : LOOP); if (!got) return null; stats.bytes += got.data.length;
        stats.pieces++; return { at: got, x0, y0, w, h, moves: () => bake({ ...my, rain: rain() }, x0, y0, w, h, land, cover, LOOP) };
      },
    };
  }
  /** One step of a piece's whole loop, the nearest first; false when all of them have it (or nothing should move). */
  function more(pieces, v) {
    if (calm()) return false;
    if (!todo) {
      let best = null, bd = 1e9; for (const p of pieces) if (p.wet.at.n < 2) { const d = Math.abs(p.x0 + 64 - v.x - v.w / 2) + Math.abs(p.y0 + 64 - v.y - v.h / 2); if (d < bd) { bd = d; best = p; } }
      if (!best || bd > 420) return false; // (far off: when one comes nearer)
      todo = { p: best.wet, it: best.wet.moves() };
    }
    const t0 = performance.now(), r = todo.it.next(), ms = performance.now() - t0; stats.ms += ms; stats.worst = Math.max(stats.worst, ms);
    if (r.done) { if (r.value) { todo.p.at = r.value; stats.bytes += r.value.data.length; } todo = null; }
    return true;
  }
  let shown = [];
  function draw(ctx, wets, v, now) { shown = wets.map((q) => q.at); show.draw(ctx, shown, now, { still: calm() }); }

  // ----- the tide -----
  /** Every shape the tide has had lately (its set of tiles -> what is made of it), the newest last. The Tide leviathan has
   * three at once: the water that is in, the foam of what is coming, and that water itself, made while its foam runs. */
  const tides = new Map(), TIDES = 4, TIDE_MS = 4, LATE_MS = 7, LEAST_MS = 1.5, LEAST_LATE = 3, TIDE_AHEAD = 96; // (how many are kept; ms a frame for what will be seen, and for what is missing on screen; how far round the window, px)
  const shapeOf = (low) => { let q = tides.get(low); if (q) tides.delete(low); else q = { low, got: new Map(), world: null, it: null }; tides.set(low, q); if (tides.size > TIDES) tides.delete(tides.keys().next().value); return q; };
  /** The world with the tide in, a step at a time: its plan, how deep, its shores. */
  function* making(q, planOf) {
    const tiles = map.tiles.slice(), under = map.under ? map.under.slice() : null; for (const i of q.low) { tiles[i] = q.as ? q.as.get(i) : "shallows"; if (under) under[i] = null; }
    let plan = null; for (;;) { const p = planOf(tiles, under); plan = p && p.next ? yield* p : p; if (plan) break; yield false; } // (a few rows a step; false: its pictures aren't in yet)
    yield true; yield* waters(plan); yield true;
    q.world = worldOf({ map: { ...map, tiles, under }, BM, plan, tex, rain: rain(), theme });
  }
  /** The part of piece k where the tide changes the ground: round its tiles that are dry land without it. */
  function changed(q, k) {
    const X0 = (k % 1024) * PIECE, Y0 = Math.floor(k / 1024) * PIECE, X1 = Math.min(map.cols * T, X0 + PIECE), Y1 = Math.min(map.rows * T, Y0 + PIECE); let x0 = X1, y0 = Y1, x1 = X0, y1 = Y0;
    for (const i of landOf(q)) { const x = (i % map.cols) * T, y = Math.floor(i / map.cols) * T; if (x - T < X1 && x + 2 * T > X0 && y - T < Y1 && y + 2 * T > Y0) { x0 = Math.min(x0, Math.max(X0, x - T)); y0 = Math.min(y0, Math.max(Y0, y - T)); x1 = Math.max(x1, Math.min(X1, x + 2 * T)); y1 = Math.max(y1, Math.min(Y1, y + 2 * T)); } }
    return x1 > x0 && y1 > y0 ? { x0, y0, w: x1 - x0, h: y1 - y0 } : null;
  }
  /** Whether the water of two shapes is the very same in and round a box: then what was made for one serves the other. */
  function alikeIn(p, q, r) {
    const A = p.world.plan, B = q.world.plan, U = waterOf(A), V = waterOf(B), { cols, rows } = map, N = 5;
    for (let y = Math.max(0, (r.y0 >> 4) - N), y1 = Math.min(rows - 1, ((r.y0 + r.h) >> 4) + N); y <= y1; y++) for (let x = Math.max(0, (r.x0 >> 4) - N), x1 = Math.min(cols - 1, ((r.x0 + r.w) >> 4) + N); x <= x1; x++) {
      const c = y * cols + x; if (U.shore[c] !== V.shore[c] || A.ids[A.low[c]] !== B.ids[B.low[c]]) return false;
    }
    return true;
  }
  /** Only what the tide covers (what was water stays as it is), and its foam alone for the warning. */
  function trimmed(p, r, wet, my) {
    const dry = world.codes(r.x0, r.y0, r.w, r.h), N = p.rows * p.w, foam = new Uint8Array(p.data.length);
    for (let i = 0; i < N; i++) { const j = p.top * r.w + i; if (world.kinds[dry[j]].water || !my.kinds[wet[j]].water) { for (let t = 0; t < p.n; t++) p.data[t * N + i] = 0; continue; } for (let t = 0; t < p.n; t++) { const c = p.data[t * N + i]; if (c === FOAM) foam[t * N + i] = c; } }
    return { water: p, foam: { ...p, data: foam } };
  }
  const NONE = { water: null, foam: null };
  /** One piece of it: its whole loop at once, a step at a time (that costs hardly more than its first frame). */
  function* flooding(q, k) {
    const r = changed(q, k); if (!r) return NONE;
    for (const o of tides.values()) if (o !== q && o.world && o.got.has(k)) { const s = changed(o, k); if (s && s.x0 === r.x0 && s.y0 === r.y0 && s.w === r.w && s.h === r.h && alikeIn(o, q, r)) return o.got.get(k); }
    yield true;
    const my = withBottom(q.world, r.x0, r.y0, r.w, r.h), p = yield* bake(my, r.x0, r.y0, r.w, r.h, null, null, calm() ? 1 : LOOP); if (!p) return NONE;
    yield true;
    return trimmed(p, r, my.codes(r.x0, r.y0, r.w, r.h), my);
  }
  const spent = { at: -1, ms: 0 };
  /** What laying the ground has taken of this frame: the tide takes that much less, though never less than LEAST_MS, or LEAST_LATE for what is missing on screen (both at once
   * made every frame of a boss's arrival a long one). */
  let ground = 0, lateAt = -1e9; const late = () => performance.now() - lateAt < 100; // (late: some of the tide on screen was still missing)
  const took = (ms) => { ground = ms; };
  /** Works on shape `q` for the pieces `ks` while this frame has time left for the tide. */
  function work(q, ks, now, planOf, most) {
    if (spent.at !== now) { spent.at = now; spent.ms = 0; }
    most = Math.max(most === LATE_MS ? LEAST_LATE : LEAST_MS, most - ground);
    for (;;) {
      if (!q.it) { if (!q.world) { q.it = making(q, planOf); q.k = -1; } else { const k = ks.find((k) => !q.got.has(k)); if (k === undefined) return; q.it = flooding(q, k); q.k = k; } }
      if (spent.ms >= most) return;
      const t0 = performance.now(), r = q.it.next(); spent.ms += performance.now() - t0;
      if (r.done) { if (q.k >= 0) q.got.set(q.k, r.value); q.it = null; } else if ((q.bare = r.value === false)) return;
    }
  }
  /** The numbers of the pieces a window touches, and `by` px round it. */
  function piecesIn(view, by = 0) {
    const x0 = Number.isFinite(view.x0) ? view.x0 - by : 0, y0 = Number.isFinite(view.y0) ? view.y0 - by : 0, x1 = Math.min(map.cols * T, view.x1 + by), y1 = Math.min(map.rows * T, view.y1 + by), out = [];
    for (let b = Math.max(0, Math.floor(y0 / PIECE)); b * PIECE < y1; b++) for (let a = Math.max(0, Math.floor(x0 / PIECE)); a * PIECE < x1; a++) out.push(b * 1024 + a);
    return out;
  }
  let before = new Map(); // (the shapes as they were before the map last changed: they stay up until they are made anew)
  const flow = tideFlow({ canvas, cols: map.cols }); let leaving = null; // (the tide's edge as it runs in and out)
  /** Pieces drawn through the edge that is on its way. */
  const through = (ctx, out, now, gone) => show.draw({ drawImage: (c, a, b, w, h, x, y) => flow.put(ctx, { c, w, h, x, y }, now, gone) }, out, now, { still: calm() });
  let shownTide = null; // (the water that was in last: it stays up, piece by piece, until the new shape's is made)
  /** Lantern bay's tide: the low tiles as shallows over the beach; before it comes, only its foam, creeping (no blinking). */
  function tide(ctx, t, now, alpha, water, view, planOf) {
    const q = shapeOf(t.low), ks = piecesIn(view), old = water && shownTide !== q && shownTide && tides.has(shownTide.low) ? shownTide : null, was = before.get(t.low);
    work(q, ks, now, planOf, LATE_MS); if (q.bare && !q.world && !old && !was) return false; // (its pictures aren't in: today's way)
    const all = !!q.world && ks.every((k) => q.got.has(k)), out = []; if (all) { if (was) before.delete(t.low); work(q, piecesIn(view, TIDE_AHEAD), now, planOf, TIDE_MS); } else lateAt = performance.now();
    if (water && (all || !old)) shownTide = q;
    for (const k of ks) { const p = (!all && old && old.got.get(k)) || q.got.get(k) || (!all && was && was.got.get(k)), m = p && (water ? p.water : p.foam); if (m) out.push(m); }
    if (water) tideNow = { at: now, low: q.low };
    if (flows && water && all && q.world) { const before = leaving && leaving !== q ? leaving : null; if (before) q.from = before; leaving = q; flow.now({ key: q, tiles: landOf(q) }, now, calm()); }
    ctx.save(); ctx.globalAlpha = alpha;
    if (water && flow.running(now)) { through(ctx, out, now, false); const o = q.from; if (o && flow.out) through(ctx, ks.map((k) => o.got.get(k)).map((p) => p && p.water).filter(Boolean), now, true); } else show.draw(ctx, out, now, { still: calm() });
    ctx.restore();
    if (water && !flow.running(now)) shown = shown.concat(out);
    return true;
  }
  const landOf = (q) => { if (!q.land) { const { low, fam } = world.plan; q.land = [...q.low].filter((i) => low[i] === 255 || fam[low[i]] !== "water"); } return q.land; };
  /** The tide is out: what is left of its water draws back. */
  function gone(ctx, now, view) {
    if (!leaving || !world) return; flow.now(null, now, calm()); if (!flow.running(now)) { leaving = null; return; }
    through(ctx, piecesIn(view).map((k) => leaving.got.get(k)).map((p) => p && p.water).filter(Boolean), now, true);
  }
  /** The water that comes in after the foam now on screen, made meanwhile: nothing is seen of it yet. */
  function soon(low, now, view, planOf) { work(shapeOf(low), piecesIn(view, TIDE_AHEAD), now, planOf, TIDE_MS); }

  // ----- a way that lies bare for a while (seacover.js) -----
  const cover = seaCover({ map, canvas, show, calm, make: making, world: () => world,
    *bake(w, x0, y0, W, H) { return yield* bake(withBottom(w, x0, y0, W, H), x0, y0, W, H, null, null, calm() ? 1 : LOOP); },
    dry(x0, y0, W, H, w = world) { const c = w.codes(x0, y0, W, H), out = new Uint8Array(W * H); for (let i = 0; i < out.length; i++) out[i] = w.kinds[c[i]].water ? 0 : 1; return out; } });

  // ----- who stands in it -----
  /** How deep something at (x, y) stands: 0 dry, 5 or 8 px of it under water. */
  function depthAt(v, x, y, now) {
    const X = Math.round(x), Y = Math.round(y), i = (Y >> 4) * map.cols + (X >> 4), a = v && v.adv; if (X < 0 || Y < 0 || i >= map.tiles.length || !world) return 0;
    for (const c of (a && a.crossings) || []) { const [w, h] = c.kind === "pad" ? [24, 16] : c.kind === "bridge_v" ? [16, 48] : c.kind === "log" ? [64, 16] : [48, 16]; if (Math.abs(X - c.x) <= w / 2 + 3 && Math.abs(Y - c.y) <= h / 2 + 4) return 0; }
    for (const t of (a && a.things) || []) if (t.kind === "waystone" && !t.hidden && Math.abs(X - t.x) < 72 && Math.abs(Y - t.y) < 24) return 0;
    if (tideNow && now - tideNow.at < 200 && tideNow.low.has(i)) return 5;
    if (!natural(map.tiles[i])) return 0; // (on a bridge, a boardwalk, a floor)
    const k = world.codes(X, Y - 1, 1, 1)[0], q = world.kinds[k].water; if (!q || (q.deep && !q.dark)) return 0;
    return (WATERS[world.plan.ids[k]] || q).mid >= 0.4 ? 8 : 5;
  }
  const holes = { c: null, g: null, on: false }; let night = 0;
  /** Adventure's things, back to front (`one` draws one of them): the creatures in the water stand in it; and by night a
   * picture of the bright water is kept with what stands before it cut out (glow lays it over the dark). */
  function things(ctx, v, list, one, now, view) {
    const lit = night > 0.05 ? [...shown, ...cover.waters()].filter((p) => { const b = p && brightOf(p); return b && b.x0 < view.x + view.w && b.x1 > view.x && b.y0 < view.y + view.h && b.y1 > view.y; }) : [], dark = lit.length > 0, plain = ctx.drawImage; holes.on = false; // (only where water shines)
    if (dark) { // (its canvas is only as large as the shining water in view)
      const bs = lit.map(brightOf), X0 = Math.max(view.x, Math.floor(Math.min(...bs.map((b) => b.x0)))), Y0 = Math.max(view.y, Math.floor(Math.min(...bs.map((b) => b.y0)))), w = Math.ceil(Math.min(view.x + view.w + 2, Math.max(...bs.map((b) => b.x1))) - X0), h = Math.ceil(Math.min(view.y + view.h + 2, Math.max(...bs.map((b) => b.y1))) - Y0), base = ctx.getTransform();
      if (!holes.c || holes.c.width < w || holes.c.height < h) { holes.c = canvas(Math.max(w, holes.c ? holes.c.width : 0), Math.max(h, holes.c ? holes.c.height : 0)); holes.g = holes.c.getContext("2d"); }
      const g = holes.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, w, h); g.setTransform(1, 0, 0, 1, -X0, -Y0);
      { const mine = new Set(cover.waters()); show.glow(g, lit.filter((p) => !mine.has(p)), 1); cover.glow(g); } g.globalCompositeOperation = "destination-out"; Object.assign(holes, { on: true, x: X0, y: Y0, w, h });
      ctx.drawImage = function (...a) {
        const m = ctx.getTransform(), k = 1 / base.a, n = a.length, dx = n > 5 ? a[5] : a[1], dy = n > 5 ? a[6] : a[2], dw = n > 5 ? a[7] : n > 3 ? a[3] : a[0].width, dh = n > 5 ? a[8] : n > 3 ? a[4] : a[0].height;
        if (!m.b && !m.c) { // (what stands clear of the shining water has nothing to cut out)
          const X = (m.a * dx + m.e - base.e) * k, Y = (m.d * dy + m.f - base.f) * k, X2 = X + m.a * dw * k, Y2 = Y + m.d * dh * k, l = Math.min(X, X2) - 1, r = Math.max(X, X2) + 1, t = Math.min(Y, Y2) - 1, b = Math.max(Y, Y2) + 1;
          if (!bs.some((q) => l < q.x1 && r > q.x0 && t < q.y1 && b > q.y0)) return plain.apply(ctx, a);
        }
        g.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, (m.e - base.e) * k - X0, (m.f - base.f) * k - Y0); g.globalAlpha = ctx.globalAlpha; g.drawImage(...a); return plain.apply(ctx, a);
      };
    }
    const wet = (x, y) => { const k = world.kinds[world.codes(x, y, 1, 1)[0]].water; return !!k || !!(tideNow && now - tideNow.at < 200 && tideNow.low.has((y >> 4) * map.cols + (x >> 4))); };
    try {
      for (const th of list) {
        const o = th.k === 2 ? v[th.o] : th.k === 8 || th.k === 10 ? th.o : null; let cut = 0;
        if (o && !o.air && !o.under && !o.thrown && !o.fly && !o.hop && !o.boss && !o.guardian && !o.hidden && !o.mount && !(v.raid && th.k === 2 && th.o === "foe")) cut = depthAt(v, o.x, o.y, now);
        if (cut) show.wade(ctx, o.x, o.y, cut, now, () => one(th), wet, calm()); else one(th);
      }
      mist(ctx, now, view);
    } finally { if (dark) delete ctx.drawImage; }
  }
  /** The mist at the foot of the falls: small puffs that rise and thin. */
  function mist(ctx, now, view) {
    if (!world) return; const still = calm(), t = still ? 0 : Math.floor(now / FRAME_MS) % LOOP;
    for (const f of world.falls) {
      if (f.x < view.x - 60 || f.x > view.x + view.w + 60 || f.y < view.y - 30 || f.y > view.y + view.h + 30) continue;
      ctx.fillStyle = "#c7dcd0";
      for (let i = 0; i < 34; i++) {
        const r = Math.imul(i + 1, 0x9e3779b1) >>> 0, a = (r & 1023) / 1023, b = ((r >>> 10) & 1023) / 1023, k = (t + (r >>> 28)) & 15, X = Math.round(f.x + (a - 0.5) * 86 + Math.sin(i + k / 3) * 2), Y = Math.round(f.y + 4 - k * 0.9 - b * 6);
        for (const [dx, dy] of k < 11 ? PUFF : THIN) if (!((X + dx + Y + dy) & 1)) ctx.fillRect(X + dx, Y + dy, 1, 1);
      }
    }
  }
  /** After the light: foam, glints and the line of light, pale over the dark. `share`: how dark it is (0 to 1). */
  function glow(ctx, share) { if (share > 0.05 && holes.on) { ctx.save(); ctx.globalAlpha = 0.75 * Math.min(1, share); ctx.imageSmoothingEnabled = false; ctx.drawImage(holes.c, 0, 0, holes.w, holes.h, holes.x, holes.y, holes.w, holes.h); ctx.restore(); } night = share; }
  /** Something wrong in the water never stops the battle: it is left out from then on (the ground's own water shows). */
  let bad = false; const safe = (f, none) => (...a) => { if (bad) return none; try { return f(...a); } catch (e) { bad = true; console.warn("new water:", e); return none; } };
  /** A kind of water's colour on the small map: light where one walks, deep where one can't. */
  const mini = (id, deep) => { const q = WATERS[id] || {}, r = RAMPS[q.ramp || RAMP[theme] || "clear"]; return COLOURS[(q.spring ? RAMPS.mineral.beach[2] : deep ? r.deep[1] : r.beach[r.clear ? 3 : 2]) - 1]; };
  return { of, took, late, /** The dearest part of of(), ahead of it. */ early: (p) => { shorePlan(map, BM, p); }, mini, piece: safe(piece, null), more: safe(more, false), draw: safe(draw), tide: safe(tide, false), soon: safe(soon), things, glow, stats, show, depthAt, cover, gone, get world() { return world; } };
}
const FOAM = WHITE, PUFF = [[0, 0], [1, 0], [0, 1], [-1, 0], [1, 1]], THIN = [[0, 0], [0, 1]];
