// Adventure mode: each area's hazard (prototype "adventure_spots" / "adventure_deep" / "adventure_archive"; the plan,
// game/ADVENTURE-PLAN.md 4.2 and 6.6). No screen code and no imports: the area is given as its map (tiles, cols, rows,
// starts), the hazard keeps its own state, and the game asks it questions.
//
// In plain words. Every area has one thing in its ground that you learn to read, as Risk of Rain 2's stages do: the
// tide on Lantern bay, the steam vents in Ember springs, lightning on Stormwatch tarn, the dark in Crystal grotto, fog
// banks on Mistmere, water gates in the Sunken dungeon, arrow slits in the Old fort, carts and falling rock in the Echo
// mines, the ink tide and toppling shelves in the Archive. (Willow falls' current is ground, battlemap.js `flow`.)
//
// The rule that holds for every one (the plan: "one area hazard that always warns before it acts"): nothing here hurts,
// pushes or slows anyone without a warning shown first, at least WARN_MIN seconds before. Each acting thing is a
// "cue": it is announced (an event `warn` with its shape), waits its warning out, then acts. tests/js/advhazards.test.mjs
// plays thousands of seconds and checks every hurt came from a cue announced long enough before.
//
// How the game uses it (advbattle.js keeps it on `a.hazards`):
//   const h = newHazard("shore", map, rand)              (null for an area with none)
//   stepHazard(h, dt, who) -> events   who: [{id, x, y, safe}] (the team's creature and the foes; `safe`: under the
//                                      energy shield or its pop: never hurt, never pushed). Events:
//     {kind: "hazard", what: "warn", cue}           a cue announced: draw its shape (hazardView has it too)
//     {kind: "hazard", what: <cue.what>, cue, x, y} a cue acts ("burst", "strike", "bolts", "cart", "rock", "topple",
//                                                    "flood", "ebb", "wave", "clank", "gate-open", "gate-shut")
//     {kind: "hazard", what: "hurt", target, hurt, push: [dx, dy], cue}   hurt: a share of the target's health; push:
//                                                    px to move it now (a shove), already away from the cue
//   hazardAt(h, x, y) -> {speed, hidden, aim, wall}  what the ground does now to whoever stands at (x, y): speed a
//                                                    factor, `hidden` (in a fog bank: foes show only their eyes),
//                                                    `aim` a factor on aim moments, `wall` (a shut water gate)
//   lightAt(h, x, y) -> 0..1, lights(h) -> [{x, y, r}]   Crystal grotto's dark: what can be seen
//   hazardView(h) -> what to draw (cues with their progress, floods, banks, gates, rails, rods, vents, slits, lights)
//   what beaten foes change (the foes team calls these; each does nothing without its part): quietVent, holdGate,
//   quietSlit, settleRoof, callStrike, calmStorm, pullFog, thinFog, lightCrystal, hangLantern; nearest(h, kind, x, y)
//   and nearestVent / nearestGate / nearestSlit / nearestRod.
//
// Every number is a starting point for tools/game_sim/adventure-sim.mjs, as Willow falls' logs were (tune, then say
// what moved in the comment). Hurt is a share of the creature's health, as a log's knock (MARKS.willow.logHit 0.04).

export const TILE = 16;
export const WARN_MIN = 1;          // no cue acts with less warning than this (s); the plan's warnings are 1-5 s
export const SHOW_S = 0.35;         // a cue that has acted is kept this long, for its picture

/** Each hazard's numbers. `every`: seconds between, as [least, most] (picked each time) or one number. */
export const HAZARD = {
  // Lantern bay: "a ripple line runs up the beach 5 s ahead, then low ground floods into shallows (slow) for 30 s, about
  // every 90 s". Low ground: sand within `reach` tiles of the sea. After the flood an `ebb` of 12 s pulls the water
  // further back than usual: the sunken stair (advsecrets.js) shows then.
  tide: { every: [80, 100], warn: 5, lasts: 30, ebb: 12, reach: 4, speed: 0.6, first: 25 },
  // Ember springs: "a hiss and a glow 1.5 s ahead, then a burst of steam (hurt and push), in a rhythm you can learn".
  // Each vent keeps its own beat (a Vent toad breathing inside it), so a vent's rhythm never changes.
  vents: { count: [5, 8], beat: [5, 8], warn: 1.5, r: 22, hurt: 0.07, push: 40, near: 6 },
  // Stormwatch tarn: "marked spots crackle for 1.5 s, then strike; the iron rods draw strikes away from you".
  lightning: { every: [4, 7], warn: 1.5, r: 20, hurt: 0.09, spread: 90, rodDraw: 72, rods: [4, 6], calm: 10 },
  // Crystal grotto: "you see in a circle of light round your creature; crystals light up when hit, and some light stays".
  dark: { see: 76, crystal: 44, crystalFade: 25, crystalKeep: 0.45, lantern: 60, moss: 26 },
  // Mistmere: "a wall of fog drifts across; inside it foes show only their eyes, and aim moments are shorter". A bank
  // always comes in from beyond the map's edge, so it is seen before it covers you.
  fog: { banks: [2, 3], w: [130, 200], h: [90, 150], speed: [10, 16], aim: 0.6, pull: 18, thin: 0.5 },
  // Sunken dungeon: water gates "that open and shut with a clank 2 s ahead". A shut gate is a wall; the rats gnawing
  // the grates set the beat (random, within `beat`). A Grate rat beaten holds its nearest gate open.
  gates: { count: [3, 5], beat: [7, 13], warn: 2, push: 18 },
  // Old fort: "a red line from a slit for 1 s, then bolts fly along it".
  slits: { count: [4, 7], beat: [5, 9], warn: 1, len: 150, w: 10, hurt: 0.06, near: 4 },
  // Echo mines: "a bell rings and the rails glow 2 s ahead, then a cart runs the line"; and "falling rock under cracked
  // roof (a shadow grows first)".
  carts: { beat: [9, 15], warn: 2, speed: 240, r: 14, hurt: 0.1, push: 30 },
  rock: { every: [5, 9], warn: 1.5, r: 18, hurt: 0.08, spots: [6, 10], near: 200, settle: 80 },
  // The Archive: "waves of ink roll across the floor (slow), with a dark line 2 s ahead"; and "toppling shelves along a
  // marked line".
  ink: { every: [18, 26], warn: 2, w: 56, speed: 55, slow: 0.5 },
  shelves: { every: [6, 10], warn: 1.5, len: 72, w: 22, hurt: 0.08, near: 220 },
};
/** Which parts each area's hazard has (willow: its current is ground; the hidden places have none, the clock stops). */
export const AREA_HAZARDS = {
  shore: ["tide"], willow: [], ember: ["vents"], storm: ["lightning"], grotto: ["dark"], mistmere: ["fog"],
  dungeon: ["gates"], fort: ["slits"], mines: ["carts", "rock"], archive: ["ink", "shelves"], market: [], steps: [],
};

// ---------- small helpers ----------
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pick = (rand, v) => (Array.isArray(v) ? v[0] + rand() * (v[1] - v[0]) : v);
const pickInt = (rand, v) => (Array.isArray(v) ? v[0] + Math.floor(rand() * (v[1] - v[0] + 1)) : v);
// (advareas.dressMap keeps each tile's own ground in `map.advTiles` while its picture is still a stand-in's: read that)
const T = (map) => map.advTiles || map.tiles;
const tileAt = (map, tx, ty) => (tx >= 0 && ty >= 0 && tx < map.cols && ty < map.rows ? T(map)[ty * map.cols + tx] : null);
const centre = (i, cols) => ({ x: (i % cols) * TILE + TILE / 2, y: Math.floor(i / cols) * TILE + TILE / 2 });
import { openSea } from "./advareas.js";

const SEA = new Set(["deep_water", "shallows", "kelp_bed"]);
const SHORE = new Set(["sand", "wet_sand", "shingle", "rock_pool", "mud"]);
const OPEN = (id) => !!id && !/wall|deep_water|black_water|lava|fountain|fence/.test(id);
const starts = (map) => (map.starts ? [map.starts.me, map.starts.foe].filter(Boolean) : []);
/** Tiles of `ok`, spread out (at least `gap` tiles apart) and away from the starts, picked by `rand`. */
function spread(map, rand, n, ok, gap = 6, away = 7) {
  const st = starts(map), out = [];
  const cand = [];
  for (let i = 0; i < map.tiles.length; i++) if (ok(i)) cand.push(i);
  for (let k = cand.length - 1; k > 0; k--) { const j = Math.floor(rand() * (k + 1)); [cand[k], cand[j]] = [cand[j], cand[k]]; }
  for (const i of cand) {
    if (out.length >= n) break;
    const p = centre(i, map.cols);
    if (st.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < away * TILE)) continue;
    if (out.some((j) => { const q = centre(j, map.cols); return Math.hypot(q.x - p.x, q.y - p.y) < gap * TILE; })) continue;
    out.push(i);
  }
  return out;
}
/** A creature's own size as the dangers count it: px round its feet. The screen draws each warning this much larger than
 * its shape (hurtshape.js dangerPath), so feet outside the line are never hurt. */
export const HURT_PAD = 6;
/** Whether (x, y) is inside a cue's shape (a creature's hit size `pad` round it). */
export function inShape(s, x, y, pad = HURT_PAD) {
  if (!s) return false;
  const dx = x - s.x, dy = y - s.y;
  switch (s.kind) {
    case "circle": return Math.hypot(dx, dy) <= s.r + pad;
    case "line": { const along = dx * s.dx + dy * s.dy, across = Math.abs(dx * s.dy - dy * s.dx); return along >= -pad && along <= s.len + pad && across <= s.w / 2 + pad; }
    case "band": { const v = s.axis === "x" ? x : y; return Math.abs(v - s.at) <= s.w / 2 + pad; }
    case "tiles": { const i = Math.floor(y / TILE) * s.cols + Math.floor(x / TILE); return s.set.has(i); }
    default: return false;
  }
}

// ---------- making one ----------
/**
 * The hazard of area `areaId` on `map` (a generateMap map, after advareas.dressMap), or null if it has none.
 * `opts.parts` overrides the area's parts; `opts.tune` overrides numbers ({tide: {every: 60}}), e.g. for a variant.
 */
export function newHazard(areaId, map, rand = Math.random, opts = {}) {
  const parts = opts.parts || AREA_HAZARDS[areaId] || [];
  if (!parts.length || !map || !map.tiles) return null;
  const h = { area: areaId, t: 0, seq: 0, cues: [], parts: {}, lights: [], calmUntil: 0, rand, map, cols: map.cols, rows: map.rows };
  h.n = (kind) => ({ ...HAZARD[kind], ...((opts.tune && opts.tune[kind]) || {}) });
  for (const p of parts) if (MAKE[p]) h.parts[p] = MAKE[p](h, map, rand, h.n(p));
  return h;
}

const MAKE = {
  tide(h, map, rand, n) {
    // low ground: shore tiles within n.reach steps of the open sea (a breadth-first walk out of the water). Only the
    // open sea floods (advareas openSea): an inland pool keeps a plain bank, the owner 2026-12-12
    const dist = new Map();
    let edge = [];
    const sea = openSea(T(map), map.cols, map.rows, (g) => SEA.has(g));
    for (let i = 0; i < T(map).length; i++) if (sea[i]) { dist.set(i, 0); edge.push(i); }
    for (let d = 1; d <= n.reach && edge.length; d++) {
      const next = [];
      for (const i of edge) {
        const x = i % map.cols, y = Math.floor(i / map.cols);
        for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const j = (y + oy) * map.cols + (x + ox);
          if (x + ox < 0 || x + ox >= map.cols || y + oy < 0 || y + oy >= map.rows || dist.has(j) || !SHORE.has(T(map)[j])) continue;
          dist.set(j, d); next.push(j);
        }
      }
      edge = next;
    }
    const low = new Set([...dist].filter(([, d]) => d > 0).map(([i]) => i));
    // which way is up the beach (for the ripple line): from the sea's middle toward the land's
    let sx = 0, sy = 0, sn = 0, lx = 0, ly = 0, ln = 0;
    for (let i = 0; i < T(map).length; i++) {
      const p = centre(i, map.cols);
      if (SEA.has(T(map)[i])) { sx += p.x; sy += p.y; sn++; } else { lx += p.x; ly += p.y; ln++; }
    }
    const up = sn && ln ? Math.abs(ly / ln - sy / sn) > Math.abs(lx / ln - sx / sn) ? [0, Math.sign(ly / ln - sy / sn) || -1] : [Math.sign(lx / ln - sx / sn) || 1, 0] : [0, -1];
    return { low, dist, up, next: n.first, state: "low", until: 0 };
  },
  vents(h, map, rand, n) {
    const ok = (i) => /^(ash|cooled_crust|dirt|high)$/.test(T(map)[i]);
    return { list: spread(map, rand, pickInt(rand, n.count), ok, n.near).map((i, k) => {
      const p = centre(i, map.cols), beat = pick(rand, n.beat);
      return { id: k + 1, x: p.x, y: p.y, beat, next: beat * (0.4 + 0.6 * rand()), quiet: false };
    }) };
  },
  lightning(h, map, rand, n) {
    const ok = (i) => /^(heather|grass|tall_grass|slate_shelf|high|peat|dirt)$/.test(T(map)[i]);
    const rods = spread(map, rand, pickInt(rand, n.rods), ok, 10, 5).map((i, k) => ({ id: k + 1, ...centre(i, map.cols), charge: 0 }));
    return { rods, next: pick(rand, n.every) + 3 };
  },
  dark(h, map, rand, n) {
    const crystals = [];
    for (let i = 0; i < T(map).length; i++) if (T(map)[i] === "glow_moss" && rand() < 0.25) crystals.push({ ...centre(i, map.cols), r: n.moss, until: Infinity, moss: true });
    for (const c of crystals) h.lights.push(c);
    return { n };
  },
  fog(h, map, rand, n) {
    const W = map.cols * TILE, H = map.rows * TILE, wind = rand() < 0.5 ? [1, 0] : [-1, 0];
    const banks = [];
    for (let k = pickInt(rand, n.banks); k > 0; k--) banks.push(newBank(rand, n, W, H, wind, rand() * W));
    return { banks, wind, W, H };
  },
  gates(h, map, rand, n) {
    // a gate spans a corridor: 1-3 open tiles in a row with a wall at each end, open ground on both sides of every one
    // of them (the dungeon's passages run 3 wide between walls and pillars)
    const wall = (id) => !!id && /wall/.test(id);
    const flat = (id) => OPEN(id) && !/wall/.test(id);
    const span = (i, dx, dy) => {
      const x = i % map.cols, y = Math.floor(i / map.cols);
      if (!wall(tileAt(map, x - dx, y - dy))) return null;
      const ts = [];
      for (let k = 0; k < 4; k++) {
        const xx = x + dx * k, yy = y + dy * k, id = tileAt(map, xx, yy);
        if (wall(id)) return ts.length ? ts : null;
        if (!flat(id) || !flat(tileAt(map, xx + dy, yy + dx)) || !flat(tileAt(map, xx - dy, yy - dx)) || map.propTiles?.[yy * map.cols + xx]) return null;
        ts.push(yy * map.cols + xx);
      }
      return null;
    };
    const ok = (i) => !!(span(i, 1, 0) || span(i, 0, 1));
    return { list: spread(map, rand, pickInt(rand, n.count), ok, 8, 6).map((i, k) => {
      const across = span(i, 1, 0) ? "ew" : "ns";
      const ts = across === "ew" ? span(i, 1, 0) : span(i, 0, 1);
      const a = centre(ts[0], map.cols), b = centre(ts[ts.length - 1], map.cols);
      return { id: k + 1, i: ts[0], ts: new Set(ts), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, len: ts.length, across, open: true, held: false, next: pick(rand, n.beat), telling: false };
    }) };
  },
  slits(h, map, rand, n) {
    // a slit is a fort wall tile with open floor in front of it; it shoots straight out from the wall
    const out = [];
    const ok = (i) => {
      if (T(map)[i] !== "fort_wall") return false;
      const x = i % map.cols, y = Math.floor(i / map.cols);
      return [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => [1, 2, 3].every((k) => OPEN(tileAt(map, x + dx * k, y + dy * k))));
    };
    for (const i of spread(map, rand, pickInt(rand, n.count), ok, n.near, 6)) {
      const x = i % map.cols, y = Math.floor(i / map.cols);
      const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([dx, dy]) => [1, 2, 3].every((k) => OPEN(tileAt(map, x + dx * k, y + dy * k))));
      const [dx, dy] = dirs[Math.floor(rand() * dirs.length)];
      // how far it can shoot: until a wall
      let len = TILE / 2;
      while (len < n.len && OPEN(tileAt(map, x + Math.round((dx * (len + TILE)) / TILE), y + Math.round((dy * (len + TILE)) / TILE)))) len += TILE;
      const p = centre(i, map.cols);
      out.push({ id: out.length + 1, x: p.x + (dx * TILE) / 2, y: p.y + (dy * TILE) / 2, dx, dy, len, next: pick(rand, n.beat) * rand(), beat: n.beat, quiet: false });
    }
    return { list: out };
  },
  carts(h, map, rand, n) {
    // the rails: straight runs of `rails` tiles (advareas.dressMap lays them), each its own line
    const lines = [];
    const seen = new Set();
    for (let i = 0; i < T(map).length; i++) {
      if (T(map)[i] !== "rails" || seen.has(i)) continue;
      const x = i % map.cols, y = Math.floor(i / map.cols);
      const horiz = tileAt(map, x + 1, y) === "rails";
      let len = 0;
      while (tileAt(map, x + (horiz ? len : 0), y + (horiz ? 0 : len)) === "rails") { seen.add((y + (horiz ? 0 : len)) * map.cols + x + (horiz ? len : 0)); len++; }
      if (len < 6) continue;
      const p = centre(i, map.cols);
      lines.push({ id: lines.length + 1, x: p.x, y: p.y, dx: horiz ? 1 : 0, dy: horiz ? 0 : 1, len: (len - 1) * TILE, next: pick(rand, n.beat) * (0.5 + rand()) });
    }
    return { lines };
  },
  rock(h, map, rand, n) {
    const ok = (i) => OPEN(T(map)[i]) && !/rails/.test(T(map)[i]);
    return { spots: spread(map, rand, pickInt(rand, n.spots), ok, 7, 6).map((i, k) => ({ id: k + 1, ...centre(i, map.cols), r: 48, settled: false })), next: pick(rand, n.every) };
  },
  ink(h, map, rand, n) { return { next: pick(rand, n.every) * 0.6, W: map.cols * TILE, H: map.rows * TILE }; },
  shelves(h, map, rand, n) {
    // shelf faces: shelf (or wall) tiles with floor in front, along which a shelf can topple
    const faces = [];
    for (let i = 0; i < T(map).length; i++) {
      if (!/^(shelf_wall|dungeon_wall)$/.test(T(map)[i])) continue;
      const x = i % map.cols, y = Math.floor(i / map.cols);
      if (OPEN(tileAt(map, x, y + 1)) && OPEN(tileAt(map, x, y + 2)) && OPEN(tileAt(map, x, y + 3))) faces.push({ ...centre(i, map.cols), dx: 0, dy: 1 });
    }
    return { faces, next: pick(rand, n.every) };
  },
};
function newBank(rand, n, W, H, wind, x0 = null) {
  const w = pick(rand, n.w), hh = pick(rand, n.h);
  return { x: x0 === null ? (wind[0] > 0 ? -w : W + w) : x0, y: hh / 2 + rand() * Math.max(1, H - hh), w, h: hh, v: pick(rand, n.speed), pull: null, thin: 1 };
}

// ---------- cues: everything that acts, warned first ----------
function cue(h, part, what, shape, warn, o = {}) {
  const c = { id: ++h.seq, part, what, shape, warn: Math.max(WARN_MIN, warn), t: 0, lasts: 0, hurt: 0, push: 0, slow: 1, hits: new Set(), acted: false, ...o };
  h.cues.push(c);
  return c;
}
const ev = (what, o) => ({ kind: "hazard", what, ...o });
const lean = (c) => ({ id: c.id, part: c.part, what: c.what, shape: c.shape, warn: c.warn, lasts: c.lasts });

// ---------- each second ----------
export function stepHazard(h, dt, who = []) {
  if (!h || !(dt > 0)) return [];
  const out = [];
  h.t += dt;
  const n = (k) => h.n(k);
  const me = who.find((w) => w.me) || who[0] || null;
  for (const [kind, p] of Object.entries(h.parts)) TICK[kind] && TICK[kind](h, p, dt, n(kind), me, out);
  // the cues: wait out the warning, act, hurt whoever is in the shape (once each), then go
  for (const c of h.cues) {
    const was = c.t;
    c.t += dt;
    if (was === 0) out.push(ev("warn", { cue: lean(c), x: c.shape.x, y: c.shape.y }));
    if (c.t < c.warn) continue;
    if (!c.acted) { c.acted = true; out.push(ev(c.what, { cue: lean(c), x: c.shape.x, y: c.shape.y })); if (c.onAct) c.onAct(h, c, out); }
    if (c.move) c.move(c, c.t - c.warn);
    if (!(c.hurt > 0 || c.push > 0)) continue;
    if (!c.lasts && c.t - dt >= c.warn) continue; // (an instant cue hits only on the step it acts)
    for (const w of who) {
      if (!w || w.safe || c.hits.has(w.id) || !inShape(c.shape, w.x, w.y)) continue;
      c.hits.add(w.id);
      out.push(ev("hurt", { target: w.id, hurt: c.hurt, push: shove(c, w), cue: lean(c), x: w.x, y: w.y }));
    }
  }
  h.cues = h.cues.filter((c) => c.t < c.warn + c.lasts + SHOW_S);
  h.lights = h.lights.filter((l) => l.until > h.t);
  return out;
}
/** Which way a cue shoves someone it catches: out from a circle's middle, sideways off a line. */
function shove(c, w) {
  if (!(c.push > 0)) return [0, 0];
  const s = c.shape;
  if (s.kind === "line") { const side = (w.x - s.x) * s.dy - (w.y - s.y) * s.dx >= 0 ? 1 : -1; return [s.dy * side * c.push, -s.dx * side * c.push]; }
  // a shutting gate shoves you out along the corridor, to whichever side you stand on
  if (s.across === "ew") return [0, (w.y >= s.y ? 1 : -1) * c.push];
  if (s.across === "ns") return [(w.x >= s.x ? 1 : -1) * c.push, 0];
  const dx = w.x - s.x, dy = w.y - s.y, d = Math.hypot(dx, dy) || 1;
  return [(dx / d) * c.push, (dy / d) * c.push];
}

const TICK = {
  tide(h, p, dt, n, me, out) {
    if (p.state === "low") {
      p.next -= dt;
      if (p.next > 0) return;
      p.state = "coming";
      cue(h, "tide", "flood", { kind: "tiles", cols: h.cols, set: p.low, map: h.map, x: 0, y: 0 }, n.warn, {
        lasts: n.lasts, slow: n.speed,
        onAct: () => { p.state = "flood"; },
      });
      p.until = n.warn + n.lasts;
    } else {
      p.until -= dt;
      if (p.state !== "ebb" && p.until <= 0) { p.state = "ebb"; p.until = n.ebb; out.push(ev("ebb", { x: 0, y: 0 })); }
      else if (p.state === "ebb" && p.until <= 0) { p.state = "low"; p.next = pick(h.rand, n.every) - n.warn - n.lasts - n.ebb; p.next = Math.max(10, p.next); }
    }
  },
  vents(h, p, dt, n) {
    for (const v of p.list) {
      if (v.quiet) continue;
      v.next -= dt;
      if (v.next > n.warn) continue;
      if (!v.telling) {
        v.telling = true;
        cue(h, "vents", "burst", { kind: "circle", x: v.x, y: v.y, r: n.r }, n.warn, { hurt: n.hurt, push: n.push, vent: v.id, onAct: () => { v.telling = false; v.next += v.beat; } });
      }
    }
  },
  lightning(h, p, dt, n, me) {
    for (const r of p.rods) r.charge = Math.max(0, r.charge - dt);
    if (h.t < h.calmUntil) return;
    p.next -= dt;
    if (p.next > 0 || !me) return;
    p.next = pick(h.rand, n.every);
    const a = h.rand() * Math.PI * 2, d = h.rand() * n.spread;
    strikeAt(h, p, n, me.x + Math.cos(a) * d, me.y + Math.sin(a) * d);
  },
  dark() {},
  fog(h, p, dt, n) {
    for (let k = 0; k < p.banks.length; k++) {
      const b = p.banks[k];
      let vx = p.wind[0] * b.v, vy = 0;
      if (b.pull && b.pull.until > h.t) { const dx = b.pull.x - b.x, dy = b.pull.y - b.y, d = Math.hypot(dx, dy) || 1; vx += (dx / d) * n.pull; vy += (dy / d) * n.pull; }
      b.x += vx * dt; b.y = clamp(b.y + vy * dt, 0, p.H);
      if ((p.wind[0] > 0 && b.x - b.w > p.W) || (p.wind[0] < 0 && b.x + b.w < 0)) p.banks[k] = newBank(h.rand, n, p.W, p.H, p.wind); // (a new one comes in from beyond the edge)
    }
  },
  gates(h, p, dt, n) {
    for (const g of p.list) {
      if (g.held) continue;
      g.next -= dt;
      if (g.next > n.warn || g.telling) continue;
      g.telling = true;
      const shutting = g.open;
      cue(h, "gates", shutting ? "gate-shut" : "gate-open", { kind: "tiles", cols: h.cols, set: g.ts, x: g.x, y: g.y, across: g.across }, n.warn, {
        push: shutting ? n.push : 0, gate: g.id,
        onAct: () => { g.telling = false; if (!g.held) g.open = !g.open; g.next = pick(h.rand, n.beat); },
      });
    }
  },
  slits(h, p, dt, n) {
    for (const s of p.list) {
      if (s.quiet) continue;
      s.next -= dt;
      if (s.next > n.warn || s.telling) continue;
      s.telling = true;
      cue(h, "slits", "bolts", { kind: "line", x: s.x, y: s.y, dx: s.dx, dy: s.dy, len: s.len, w: n.w }, n.warn, {
        hurt: n.hurt, slit: s.id, onAct: () => { s.telling = false; s.next = pick(h.rand, n.beat); },
      });
    }
  },
  carts(h, p, dt, n) {
    for (const l of p.lines) {
      l.next -= dt;
      if (l.next > n.warn || l.telling) continue;
      l.telling = true;
      const back = h.rand() < 0.5, run = l.len / n.speed;
      const line = { kind: "line", x: back ? l.x + l.dx * l.len : l.x, y: back ? l.y + l.dy * l.len : l.y, dx: back ? -l.dx : l.dx, dy: back ? -l.dy : l.dy, len: l.len, w: TILE };
      cue(h, "carts", "cart", { ...line, kind: "circle", r: n.r, line }, n.warn, {
        lasts: run, hurt: n.hurt, push: n.push, rail: l.id,
        // (the cart rolls along its line once the bell has rung; only where it is now can it hit)
        move: (c, s) => { const d = Math.min(c.shape.line.len, s * n.speed); c.shape.x = c.shape.line.x + c.shape.line.dx * d; c.shape.y = c.shape.line.y + c.shape.line.dy * d; },
        onAct: () => { l.telling = false; l.next = pick(h.rand, n.beat) + run; },
      });
    }
  },
  rock(h, p, dt, n, me) {
    p.next -= dt;
    if (p.next > 0 || !me) return;
    p.next = pick(h.rand, n.every);
    const near = p.spots.filter((s) => !s.settled && Math.hypot(s.x - me.x, s.y - me.y) < n.near);
    if (!near.length) return;
    const s = near[Math.floor(h.rand() * near.length)];
    const a = h.rand() * Math.PI * 2, d = h.rand() * s.r;
    cue(h, "rock", "rock", { kind: "circle", x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d, r: n.r }, n.warn, { hurt: n.hurt, spot: s.id });
  },
  ink(h, p, dt, n) {
    p.next -= dt;
    if (p.next > 0) return;
    const horiz = h.rand() < 0.5, from = h.rand() < 0.5, span = horiz ? p.W : p.H, run = span / n.speed;
    p.next = pick(h.rand, n.every) + run;
    const start = from ? 0 : span;
    cue(h, "ink", "wave", { kind: "band", axis: horiz ? "x" : "y", at: start, w: n.w, x: horiz ? start : p.W / 2, y: horiz ? p.H / 2 : start, dir: from ? 1 : -1 }, n.warn, {
      lasts: run, slow: n.slow,
      move: (c, s) => { c.shape.at = start + c.shape.dir * s * n.speed; if (c.shape.axis === "x") c.shape.x = c.shape.at; else c.shape.y = c.shape.at; },
    });
  },
  shelves(h, p, dt, n, me) {
    p.next -= dt;
    if (p.next > 0 || !me || !p.faces.length) return;
    p.next = pick(h.rand, n.every);
    const near = p.faces.filter((f) => Math.hypot(f.x - me.x, f.y - me.y) < n.near);
    if (!near.length) return;
    const f = near[Math.floor(h.rand() * near.length)];
    cue(h, "shelves", "topple", { kind: "line", x: f.x, y: f.y + TILE / 2, dx: f.dx, dy: f.dy, len: n.len, w: n.w }, n.warn, { hurt: n.hurt });
  },
};
/** A lightning mark at (x, y), unless a rod is near: then at the rod (the rods draw strikes away from you). */
function strikeAt(h, p, n, x, y) {
  let rod = null, best = Infinity;
  for (const r of p.rods) { const d = Math.hypot(r.x - x, r.y - y), reach = n.rodDraw * (r.charge > 0 ? 1.6 : 1); if (d < reach && d < best) { best = d; rod = r; } }
  const at = rod ? { x: rod.x, y: rod.y } : { x, y };
  return cue(h, "lightning", "strike", { kind: "circle", x: at.x, y: at.y, r: n.r }, n.warn, { hurt: rod ? 0 : n.hurt, rod: rod ? rod.id : null });
}

// ---------- what the ground does now ----------
export function hazardAt(h, x, y) {
  const e = { speed: 1, hidden: false, aim: 1, wall: false };
  if (!h) return e;
  for (const c of h.cues) if (c.acted && c.slow < 1 && c.t < c.warn + c.lasts && inShape(c.shape, x, y, 0)) e.speed = Math.min(e.speed, c.slow);
  const tide = h.parts.tide;
  if (tide && tide.state === "flood" && inShape({ kind: "tiles", cols: h.cols, set: tide.low }, x, y)) e.speed = Math.min(e.speed, h.n("tide").speed);
  const fog = h.parts.fog;
  if (fog) for (const b of fog.banks) if (bankLeft(h, b) > 0.1 && inBank({ ...b, thin: b.thin * bankLeft(h, b) }, x, y)) { e.hidden = true; e.aim = h.n("fog").aim; }
  const gates = h.parts.gates;
  if (gates) for (const g of gates.list) if (!g.open && g.ts.has(Math.floor(x / TILE) + Math.floor(y / TILE) * h.cols)) e.wall = true;
  return e;
}
/** How much of a fog bank is left with the Nasnas's clearing in force (partFog): 1 all of it, 0 none of it. */
const bankLeft = (h, b) => (h && h.clearing ? clamp((Math.hypot(b.x - h.clearing.x, b.y - h.clearing.y) - h.clearing.r) / (Math.max(b.w, b.h) / 2) , 0, 1) : 1);
const inBank = (b, x, y) => ((x - b.x) / ((b.w / 2) * b.thin)) ** 2 + ((y - b.y) / ((b.h / 2) * b.thin)) ** 2 <= 1;
/** Whether a creature may stand at (x, y) as far as the hazard goes (a shut water gate is a wall). */
export const blocks = (h, x, y) => hazardAt(h, x, y).wall;
/** The Tide leviathan's water (prototype adv_boss_ideas, advboss-tide.js): the area's own tide, over the tiles it is
 * given and for as long as it is wanted, foam first as always (`warn` s, never under WARN_MIN). Called again, the water
 * changes shape: what was dry foams first. letTide: it ebbs away (`after` so many seconds, counted once `when` says so), and
 * the area's own tide goes on. */
export function callTide(h, set, warn = 3) {
  const p = h && h.parts.tide;
  if (!p) return false;
  if (!p.own) p.own = p.low;
  const wet = p.state === "flood" ? p.low : new Set(), fresh = wet.size ? new Set([...set].filter((i) => !wet.has(i))) : set;
  h.cues = h.cues.filter((c) => c.part !== "tide");
  p.state = p.state === "flood" ? "flood" : "coming"; p.until = Infinity; p.coming = set; // (`coming`: the water to come, so the screen can make it ready)
  cue(h, "tide", "flood", { kind: "tiles", cols: h.cols, set: fresh, map: h.map, x: 0, y: 0 }, warn, { onAct: () => { p.low = set; p.coming = null; p.state = "flood"; } });
  return true;
}
export function letTide(h, after = 0, when = null) {
  const p = h && h.parts.tide;
  if (!p || !p.own) return false;
  p.letting = after; p.when = when;
  if (p.letting) return true;
  h.cues = h.cues.filter((c) => c.part !== "tide");
  p.low = p.own; p.own = null; p.coming = null; p.state = "ebb"; p.until = h.n("tide").ebb;
  return true;
}
/** The wait before it ebbs, counted even when the level is won and its dangers stand still. */
export function letting(h, dt) { const p = h && h.parts.tide; if (p && p.letting && (!p.when || p.when()) && (p.letting -= dt) <= 0) letTide(h); }
/** The tide's state, for the sunken stair (advsecrets.js): "low", "coming", "flood" or "ebb". */
export const tideState = (h) => (h && h.parts.tide ? h.parts.tide.state : null);

/** The Nasnas's fight (prototype adv_boss_ideas, advboss-nasnas.js): the fog keeps `r` px away from (x, y), the nearer
 * banks shrinking to nothing, so it never lies over a warning; null: it may come back. */
export const partFog = (h, at) => { if (h && h.parts.fog) h.clearing = at; };
// ---------- the dark (Crystal grotto) ----------
/** The Geode warden's fight (prototype adv_boss_ideas, advboss-geode.js): how far the creature sees, and how thick the dark
 * beyond is (0 none to 1), never darker than the area itself has it. */
export const brighten = (h, { see = 0, veil = 1 }) => { if (h && h.parts.dark) h.bright = { see, veil }; };
/** The pools of light: the creature's own circle is the screen's (HAZARD.dark.see); these are the lit crystals, the
 * glow-moss and the Glow bats' lanterns. */
export const lights = (h) => (h ? h.lights.map((l) => ({ x: l.x, y: l.y, r: l.r * (l.until === Infinity ? 1 : clamp((l.until - h.t) / 3, 0.45, 1)) })) : []);
/** How lit (x, y) is, 0 dark to 1, given the creature at `me` (the screen draws the dark from this). */
export function lightAt(h, x, y, me = null) {
  if (!h || !h.parts.dark) return 1;
  const n = h.n("dark");
  let v = me ? clamp(1 - (Math.hypot(x - me.x, y - me.y) - n.see * 0.7) / (n.see * 0.3), 0, 1) : 0;
  for (const l of lights(h)) v = Math.max(v, clamp(1 - (Math.hypot(x - l.x, y - l.y) - l.r * 0.6) / (l.r * 0.4), 0, 1));
  return v;
}
/** A crystal hit at (x, y) lights up; it fades over crystalFade s to crystalKeep of its light, which stays. */
export function lightCrystal(h, x, y) {
  if (!h || !h.parts.dark) return null;
  const n = h.n("dark");
  const l = { x, y, r: n.crystal, until: h.t + n.crystalFade };
  h.lights.push(l, { x, y, r: n.crystal * n.crystalKeep, until: Infinity });
  return l;
}
/** A Glow bat beaten flies up and hangs as a lantern: a pool of light stays there. */
export function hangLantern(h, x, y) {
  if (!h || !h.parts.dark) return null;
  const l = { x, y, r: h.n("dark").lantern, until: Infinity };
  h.lights.push(l);
  return l;
}

// ---------- what beaten foes change (the foes team calls these) ----------
/** A Vent toad beaten: its vent falls quiet for the rest of the visit (any cue it had waiting is let go). */
export function quietVent(h, id) {
  const v = h && h.parts.vents && h.parts.vents.list.find((q) => q.id === id);
  if (!v) return false;
  v.quiet = true;
  h.cues = h.cues.filter((c) => c.vent !== id || c.acted);
  return true;
}
/** A Grate rat beaten: its nearest water gate stays open. */
export function holdGate(h, id) {
  const g = h && h.parts.gates && h.parts.gates.list.find((q) => q.id === id);
  if (!g) return false;
  g.held = true; g.open = true;
  h.cues = h.cues.filter((c) => c.gate !== id || c.acted);
  return true;
}
/** A Crossbow scarecrow beaten: the arrow slit it stood at goes quiet. */
export function quietSlit(h, id) {
  const s = h && h.parts.slits && h.parts.slits.list.find((q) => q.id === id);
  if (!s) return false;
  s.quiet = true;
  h.cues = h.cues.filter((c) => c.slit !== id || c.acted);
  return true;
}
/** A Cave grub beaten: the cracked roof above it settles (no more falling rock within HAZARD.rock.settle px). */
export function settleRoof(h, x, y) {
  const p = h && h.parts.rock;
  if (!p) return 0;
  let k = 0;
  for (const s of p.spots) if (!s.settled && Math.hypot(s.x - x, s.y - y) < h.n("rock").settle + s.r) { s.settled = true; k++; }
  return k;
}
/** A Tower rook's clang calls lightning onto (x, y): a mark, warned as any (a rod near still draws it). */
export function callStrike(h, x, y) {
  const p = h && h.parts.lightning;
  return p ? strikeAt(h, p, h.n("lightning"), x, y) : null;
}
/** A Tower rook beaten rings its bell once more, properly: no lightning for `s` seconds. */
export function calmStorm(h, s = null) {
  if (!h || !h.parts.lightning) return false;
  h.calmUntil = Math.max(h.calmUntil, h.t + (s === null ? h.n("lightning").calm : s));
  return true;
}
/** A Static sprite fizzles into a rod: that rod draws the next strikes from further off for a while. */
export function chargeRod(h, id, s = 20) {
  const r = h && h.parts.lightning && h.parts.lightning.rods.find((q) => q.id === id);
  if (!r) return false;
  r.charge = Math.max(r.charge, s);
  return true;
}
/** A Moon moth pulls the nearest fog bank after it for a few seconds. */
export function pullFog(h, x, y, s = 3) {
  const p = h && h.parts.fog;
  if (!p) return false;
  const b = p.banks.reduce((best, q) => (!best || Math.hypot(q.x - x, q.y - y) < Math.hypot(best.x - x, best.y - y) ? q : best), null);
  if (b) b.pull = { x, y, until: h.t + s };
  return !!b;
}
/** A Moon moth beaten: the fog round it thins (the nearest bank shrinks). */
export function thinFog(h, x, y) {
  const p = h && h.parts.fog;
  if (!p) return false;
  for (const b of p.banks) if (inBank({ ...b, thin: b.thin * 1.4 }, x, y)) b.thin = Math.max(0.3, b.thin * h.n("fog").thin);
  return true;
}

/** The nearest part of `kind` ("vent", "gate", "slit", "rod", "rail", "rock") to (x, y): its id, or null. */
export function nearest(h, kind, x, y) {
  if (!h) return null;
  const lists = { vent: h.parts.vents && h.parts.vents.list, gate: h.parts.gates && h.parts.gates.list, slit: h.parts.slits && h.parts.slits.list,
    rod: h.parts.lightning && h.parts.lightning.rods, rail: h.parts.carts && h.parts.carts.lines, rock: h.parts.rock && h.parts.rock.spots };
  const list = lists[kind];
  if (!list || !list.length) return null;
  let best = null, bd = Infinity;
  for (const q of list) { const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = q; } }
  return best ? best.id : null;
}
export const nearestVent = (h, x, y) => nearest(h, "vent", x, y);
export const nearestGate = (h, x, y) => nearest(h, "gate", x, y);
export const nearestSlit = (h, x, y) => nearest(h, "slit", x, y);
export const nearestRod = (h, x, y) => nearest(h, "rod", x, y);

// ---------- what to draw ----------
/** Everything the screen needs to show the hazard (plain shapes until the art arrives: see the area art briefs). */
export function hazardView(h) {
  if (!h) return null;
  const P = h.parts;
  return {
    area: h.area, t: h.t, cols: h.cols,
    cues: h.cues.map((c) => ({ ...lean(c), t: c.t, k: clamp(c.t / c.warn, 0, 1), acted: c.acted, run: c.acted ? clamp((c.t - c.warn) / Math.max(0.01, c.lasts), 0, 1) : 0 })),
    tide: P.tide ? { state: P.tide.state, low: P.tide.low, next: P.tide.coming || null, map: h.map, up: P.tide.up } : null,
    vents: P.vents ? P.vents.list.map((v) => ({ id: v.id, x: v.x, y: v.y, quiet: v.quiet, ...(v.boss ? { boss: true } : {}) })) : null,
    rods: P.lightning ? P.lightning.rods.map((r) => ({ id: r.id, x: r.x, y: r.y, charged: r.charge > 0 })) : null,
    calm: h.t < h.calmUntil,
    banks: P.fog ? P.fog.banks.map((b) => [b, b.thin * bankLeft(h, b)]).filter(([, k]) => k > 0.1).map(([b, k]) => ({ x: b.x, y: b.y, w: b.w * k, h: b.h * k })) : null,
    gates: P.gates ? P.gates.list.map((g) => ({ id: g.id, x: g.x, y: g.y, len: g.len, tiles: [...g.ts], open: g.open, held: g.held, across: g.across })) : null,
    slits: P.slits ? P.slits.list.map((s) => ({ id: s.id, x: s.x, y: s.y, dx: s.dx, dy: s.dy, quiet: s.quiet })) : null,
    rails: P.carts ? P.carts.lines.map((l) => ({ id: l.id, x: l.x, y: l.y, dx: l.dx, dy: l.dy, len: l.len })) : null,
    cracks: P.rock ? P.rock.spots.map((s) => ({ id: s.id, x: s.x, y: s.y, r: s.r, settled: s.settled })) : null,
    dark: P.dark ? { see: Math.max(h.n("dark").see, h.bright ? h.bright.see : 0), ...(h.bright ? { veil: h.bright.veil } : {}), lights: lights(h) } : null,
  };
}
