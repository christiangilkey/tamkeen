// The ground of an Adventure area drawn as one landscape instead of tiles (prototype "adv_soft_ground"; the owner,
// 2026-12-27: "allow them to transition better and not be so rigid but still count the tiles they stand on as a grid
// system. But the world itself shouldn't look like a grid"). DRAWING ONLY: which tile is which ground, where one can
// walk and what each does are read off the map's tiles as ever (battlemap.js), never off this picture.
//
// In plain words. Every pixel asks the nine tiles round it how much of each ground lies there (a smooth weight, so a
// staircase of tiles becomes a slope and a lone square a rounded patch), the question bent a little by a fixed noise, so
// a border wanders. The ground with the most weight is drawn. How ragged a border is, and what lies along it (foam,
// a grass tip, a stone's shadow), is the PAIR's (the table MEET). A border never leaves the real one by more than
// `reach(a, b)` pixels: REACH.hard where the difference matters (water, lava, healing or hurting ground, the high ground's
// bonus), REACH.soft elsewhere. Built things (walls, floors, bridges, fences, rails) keep their own pieces, over it.
//
// The same map gives the same pixels everywhere: whole-number noise from the map's own seed, no clock, no Math.random,
// only + - * / on numbers. Pictures come from outside (`tex`), so a redrawn ground needs no change here: a strip of 16 px
// tiles is laid in loose patches off the tile lines; a picture 32 px tall or more is laid as one large piece.
//
//   const plan = softPlan(map, battlemap)            the grounds, tile by tile
//   needs(plan)                                       the ground ids whose pictures it wants
//   paint(plan, tex, x0, y0, w, h, frame, out)        w x h pixels (RGBA) from world (x0, y0); returns the moving cells
//   waterOf(plan)                                     where the water is, how deep, how far from which shore: once a map
//   softDrawer({...})                                 the battle screen's side: pieces, moving water, repaint on a change
import { BACK, KIND, SOLID } from "./groundjoin.js";
import { paleShadows } from "./paleshadow.js";
import { standOut } from "./clearview.js";
import { HILL_TOP, softHill } from "./softhill.js";
import { waterLayer } from "./softwater.js"; // (prototype adv_new_water)
import { WINTRY, deeper, winterOver } from "./snowground.js"; // (the snow over a path's edge, frozen water)
import { REEDS, REED_TO, ROOM_GROUND, clusterIn, lampOver, lampRoom, marshOver, marshRoom, reedsOf, roomAt } from "./softrooms.js"; // (the bosses' own rooms)
import { DECK, RIDES, deckDrawer, decksOf, isRide } from "./bridgedeck.js";
import { layTufts, legHider, meetPlan, meetsBy, meetsOver, recoloured, shortGreens, tuftFile, tuftsIn } from "./groundmeets.js"; // (where two of the new grounds meet, the tall grass's edge)
import { GEMS, HOT_MS, cooled, deepIn, driftOver, gemLight, gemsOn, lavaPixels, rockDepth, smallThings, veilOver } from "./groundrules.js"; // (the approved grounds' own rules: lava, dusk's shade, small things in the grass, crystals)

export const T = 16, PIECE = 128;
/** How far, in pixels, a drawn border may lie from the tiles' own. */
export const REACH = { hard: 5, soft: 8 };
const EDGE = 16; // (how far round a pixel paint() looks for a border: a rock's face is up to 14 px, the lava's crust 12)
/** How tall the rock face under a raised ground's lower edge is, px. */
export const FACE = 14;

// ---------- the grounds' families, and how two meet ----------
const FAM = {};
for (const [fam, ids] of Object.entries({
  water: "shallows deep_water spring river_stones falls_pool current_s current_e rock_pool kelp_bed mineral_pool tarn_shallows still_pool black_water black_shallows flooded_floor hall_water bog_water bog_shallows ink_pool thin_stream seep_pool",
  hot: "lava coals", plant: "grass moss_grass marsh_moss forest_floor tall_grass flowers heather reed_bed glow_moss",
  sand: "sand wet_sand snow red_sand ash parchment_floor", stone: "crystals yard_plate court_calm geode_floor lamp_plate lamp_floor lamp_wall shingle cobbles broken_flags rubble cooled_crust slickrock worn_steps drain_grate roots ice crystal_floor",
  raised: "high slate_shelf ore_rock cave_rock room_rock red_cave_wall", veil: "shadow",
})) for (const id of ids.split(" ")) FAM[id] = fam;
export const famOf = (id) => FAM[id] || "earth";
/** The see-through grounds drawn softly too, each over what lies under it. */
const OVER = new Set(["tall_grass", "flowers", "heather", "reed_bed", "glow_moss", "crystal_floor", "shadow"]);
/** Whether a tile lies open (not a bridge, a floor or a wall over what is under it). */
export const natural = (id) => KIND[id] === "ground" || OVER.has(id);
/** Pictures with a pattern that must run on (stones, planks of weed, a current): never cut into loose patches. */
const PATTERN = new Set(["cobbles", "roots", "river_stones", "kelp_bed", "current_s", "current_e", "broken_flags", "worn_steps", "drain_grate", "slickrock", "cooled_crust", "crystal_floor", "reed_bed", "ice"]);

/** How the ground on top (first) lies on the one under it: `bend` how far the border wanders (px), `crumb` how far bits
 * of each lie in the other (px), `grain` a bit's size (px), `blades` grass tips along it (px). Looked up as
 * "id>id", "id>family", "family>id", "family>family", "family>*", then "*". */
export const MEET = {
  "*": { bend: 3, crumb: 2, grain: 3, blades: 0 },
  "plant>earth": { bend: 3.5, crumb: 3, grain: 3, blades: 2.2 }, "plant>sand": { bend: 3.5, crumb: 3.6, grain: 3, blades: 2.4 },
  "plant>plant": { bend: 3.5, crumb: 3.4, grain: 3, blades: 2 }, "plant>*": { bend: 3, crumb: 2.4, grain: 3, blades: 2 },
  "veil>*": { bend: 4, crumb: 3.4, grain: 3, blades: 0 },
  "forest_floor>*": { bend: 3.5, crumb: 3.6, grain: 2.5, blades: 0 },
  "crystals>*": { bend: 3.5, crumb: 3, grain: 3, blades: 0 }, "wet_sand>sand": { bend: 6, crumb: 3, grain: 5, blades: 0 }, "ash>cooled_crust": { bend: 6, crumb: 3.4, grain: 4, blades: 0 }, "cooled_crust>ash": { bend: 6, crumb: 3.4, grain: 4, blades: 0 }, "sand>wet_sand": { bend: 6, crumb: 3, grain: 5, blades: 0 }, // (the last four: wide tongues)
  "sand>sand": { bend: 4, crumb: 3, grain: 5, blades: 0 }, "earth>*": { bend: 3.5, crumb: 2.6, grain: 3, blades: 0 },
  "stone>*": { bend: 2.5, crumb: 3.2, grain: 3, blades: 0 }, "cobbles>*": { bend: 2, crumb: 3.4, grain: 4, blades: 0 },
  "water>*": { bend: 3, crumb: 0.6, grain: 4, blades: 0 }, "water>water": { bend: 4, crumb: 2, grain: 5, blades: 0 },
  "hot>*": { bend: 2.6, crumb: 0.8, grain: 3, blades: 0 }, "raised>*": { bend: 2.4, crumb: 0.7, grain: 4, blades: 0 },
};
export function meet(top, low) {
  const a = famOf(top), b = famOf(low);
  return MEET[`${top}>${low}`] || MEET[`${top}>${b}`] || MEET[`${a}>${low}`] || MEET[`${top}>*`] || MEET[`${a}>${b}`] || MEET[`${a}>*`] || MEET["*"];
}

// ---------- fixed noise ----------
const hash = (s, x, y) => { let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
/** -1..1, changing smoothly over `size` px. */
function soft(s, x, y, size) {
  const gx = x / size, gy = y / size, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(s, x0, y0), b = hash(s, x0 + 1, y0), c = hash(s, x0, y0 + 1), d = hash(s, x0 + 1, y0 + 1);
  return ((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v) / 2147483648 - 1;
}

/** The same number as soft(), with the four corners round the last spot asked for kept in `m` (makes one: corner()): a
 * border asks for the same corners pixel after pixel. */
const corner = () => ({ s: NaN, x: 0, y: 0, a: 0, b: 0, c: 0, d: 0 });
function softIn(m, s, x, y, size) {
  const gx = x / size, gy = y / size, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  if (m.x !== x0 || m.y !== y0 || m.s !== s) { m.s = s; m.x = x0; m.y = y0; m.a = hash(s, x0, y0); m.b = hash(s, x0 + 1, y0); m.c = hash(s, x0, y0 + 1); m.d = hash(s, x0 + 1, y0 + 1); }
  return ((m.a + (m.b - m.a) * u) * (1 - v) + (m.c + (m.d - m.c) * u) * v) / 2147483648 - 1;
}

// ---------- the plan ----------
const RANK = {}; BACK.forEach((id, k) => { RANK[id] = k; });
const rank = (id) => (FAM[id] === "raised" ? 900 : RANK[id] != null ? RANK[id] : 500);
/** Whether two grounds differ in what matters underfoot (else only their looks, or a little speed). */
const matters = (a, b) => a.walk !== b.walk || a.burn !== b.burn || a.heal !== b.heal || a.atk !== b.atk || !!a.flow !== !!b.flow || a.spikes !== b.spikes || famOf(a.id) === "water" !== (famOf(b.id) === "water");

/** Paving: built, its own straight tiles, whatever lies round it runs up to them (the approved grounds). */
export const PAVED = new Set(["cobbles", "worn_steps", "broken_flags", "drain_grate"]);
/** Walls that are natural rock: Cíbola's cave wall everywhere, the dungeon's out in the wild and in natural caves, the
 * bosses' places there too (drawn as "cave_rock", an upright dark face, so it never looks like the high ground one can
 * climb). In a dungeon, a fort, the Archive, a village or a ruin it is built; Cíbola's canyon has cliffs of its own. */
const BUILT_IN = new Set(["dungeon", "fortress", "village", "ruins"]), wildRock = (map) => !BUILT_IN.has(map.theme) && !map.canyon;
const ROCK = { red_cave_wall: "red_cave_wall", dungeon_wall: "cave_rock" }, REAL = { cave_rock: "dungeon_wall", room_rock: "dungeon_wall", hall_water: "flooded_floor", bog_water: "black_water", bog_shallows: "black_shallows", marsh_moss: "grass", lamp_floor: "temple_floor", lamp_wall: "temple_wall", geode_floor: "cave_floor", lamp_plate: "temple_floor", court_calm: "court_flags", yard_plate: "broken_flags" };
/** What stands behind a name of this file's own. */
export const realOf = (id) => REAL[id] || id;
/** Inside the lamp nothing is laid in tiles: its floor and its wall are one picture (softrooms.js lampOver). */
const LAMP = new Set(["lamp_floor", "lamp_plate", "lamp_wall", "court_calm", "yard_plate"]);
/** A natural cave: Echo mines, the Crystal grotto, the cave arena, the boss rooms in them. */
export const isCave = (map) => map.theme === "cave";

const NOTHING = {};
/** The map's grounds, tile by tile: `low` the opaque ground there (an index into `ids`), `over` the see-through one on it
 * (0: none), 255 where a wall or a floor hides whatever is under it. `kept(cx, cy)`: a dual-grid cell's built layers.
 * `laid`: by the approved grounds' rules (prototypes adv_ground_calm, new_ground): paving is built, natural rock is no
 * wall of tiles, dusk's shadow is a soft shade over what lies there (`dark`) and crystals stand on the cave's floor (`gems`). */
export function softPlan(map, BM, laid = false) { const it = planning(map, BM, laid); for (;;) { const r = it.next(); if (r.done) return r.value; } }
/** The same a few rows at a time, for a plan made while somebody plays (the tide's next water: softwater.js making). */
export function* planning(map, BM, laid = false) {
  const { cols, rows } = map, n = cols * rows, ids = [null], at = {}, low = new Uint8Array(n), over = new Uint8Array(n);
  const idx = (id) => at[id] || (at[id] = ids.push(id) - 1), cave = laid && wildRock(map), kind = (id) => (laid && FAM[id] === "raised" ? "raised" : LAMP.has(id) ? "ground" : KIND[realOf(id)]), paved = (id) => laid && PAVED.has(id), decks = laid ? decksOf(map, (id) => FAM[id] === "water") : null, gem = (id) => laid && id === "crystals", gone = (id) => laid && (id === "shadow" || (!!decks && (id === "bridge" || id === "bridge_v"))); // (a drawn bridge lies over the water, which runs on under it)
  const rock = (id) => (laid && ROCK[id] && (cave || id !== "dungeon_wall") ? ROCK[id] : id), firm = (id) => (SOLID.has(id) || paved(id)) && kind(id) !== "raised" && !gone(id) && !gem(id), ter = (id) => BM.TERRAIN[REAL[id] || id];
  const rooms = laid && map.rooms ? Array.from({ length: rows + 1 }, (_, y) => { const r = roomAt(map, y); return (r && ROOM_GROUND[r.look || r.id]) || NOTHING; }) : null, ownAt = (y) => (rooms && rooms[Math.max(0, Math.min(rows, y))]) || NOTHING; // (a boss's own room: its grounds look different there)
  const named = (q, own) => q.map((id) => own[rock(id)] || rock(id)), chainsAt = (x, y) => { const c = BM.cornerChains(map, x, y); if (!laid) return c; const own = ownAt(y); return c.map((q) => named(q, own)); }, dark = new Uint8Array(n), gems = new Uint8Array(n), geode = laid && (map.rooms || []).find((r) => r.id === "geode_heart"); // (the crystals are a ground with its own clusters; the large ones stand in the geode's heart alone)
  const veiled = map.tiles.includes("shadow") && !map.tiles.some((id, i) => id === "shadow" && BM.tileChain(map, i % cols, Math.floor(i / cols)).some((q) => SOLID.has(q))); // (dusk's shadow over a built floor stays in the floor's tiles, on the whole map)
  const lies = (id) => OVER.has(id) && !gone(id) && (id !== "shadow" || veiled);
  const isLow = (id, k) => !paved(id) && (gem(id) || kind(id) === "ground" || kind(id) === "raised" || (k === 0 && !SOLID.has(id))), isSoft = (id, k) => isLow(id, k) || lies(id) || gone(id);
  for (let y = 0; y < rows; y++) { if (y && !(y % 12)) yield true; for (let x = 0; x < cols; x++) {
    const one = BM.tileChain(map, x, y), chain = laid ? named(one, ownAt(y)) : one, i = y * cols + x;
    if (laid) { if (chain.includes("shadow")) dark[i] = 1; if (geode && y >= geode.y0 && y < geode.y1 && chain[chain.length - 1] === "crystals" && !(map.propTiles && map.propTiles[i])) gems[i] = 1; }
    let g = -1, wall = -1, o = -1;
    chain.forEach((id, k) => { if (isLow(id, k)) { g = k; o = -1; } else if (lies(id)) o = k; if (firm(id)) wall = k; });
    low[i] = wall > g ? 255 : idx((decks && decks.at.get(i)) || chain[Math.max(0, g)]);
    over[i] = o > wall ? idx(chain[o]) : 0;
  } }
  yield true;
  let seed = 2166136261; for (let i = 0; i < n; i++) seed = Math.imul(seed ^ low[i] ^ (over[i] << 8), 16777619); // (the same tiles, the same picture: on every device)
  const N = ids.length, pair = [], reachOf = new Uint8Array(N * N);
  for (let a = 1; a < N; a++) for (let b = 1; b < N; b++) { pair[a * N + b] = meet(ids[a], ids[b]); reachOf[a * N + b] = matters(ter(ids[a]), ter(ids[b])) ? REACH.hard : REACH.soft; }
  const kept = (cx, cy) => {
    const chains = chainsAt(cx, cy);
    if (!chains.some((c) => c.some((id, k) => !isSoft(id, k)))) return [];
    return BM.drawCorners(map, cx, cy).flatMap((l) => {
      const id = ownAt(cy)[rock(l.terrain)] || rock(l.terrain); if (chains.every((c) => { const k = c.indexOf(id); return k < 0 || isSoft(id, k); })) return [];
      let mask = l.mask; chains.forEach((c, q) => { const k = c.indexOf(id); if (k >= 0 && c.some((id, j) => j > k && isLow(id, j))) mask &= ~(1 << q); });
      return mask ? [mask === l.mask ? l : { ...l, mask }] : [];
    });
  };
  return { map, cols, rows, ids, low, over, laid, cave, decks, dark: dark.includes(1) ? dark : null, gems: gems.includes(1) ? gems : null, sameLow: alike(low, cols, rows, false), sameOver: alike(over, cols, rows, true), liftLow: lifted(low, cols, rows), liftOver: lifted(over, cols, rows), alone: ids.map((id) => (id ? meet(id, "grass") : null)), seed: map.softSeed != null ? map.softSeed : seed, pair, reachOf, rank: ids.map((id) => (id ? rank(id) : 0)), fam: ids.map((id) => (id ? famOf(id) : "")), anim: ids.map((id) => !!(id && ter(id).anim && !gem(id))), depthOf: (k) => DEPTH[ids[k]] || 2, kept };
}
export const needs = (plan) => plan.ids.slice(1);

// ---------- the water, for whoever draws it ----------
/** How deep each water is: 1 a film to wade, 2 up to the knees or carried along, 3 too deep to walk. */
const DEPTH = { shallows: 1, tarn_shallows: 1, black_shallows: 1, flooded_floor: 1, hall_water: 1, bog_shallows: 1, spring: 1, thin_stream: 1, river_stones: 1, rock_pool: 1, seep_pool: 1, mineral_pool: 2, still_pool: 2, kelp_bed: 2, falls_pool: 2, current_s: 2, current_e: 2, deep_water: 3, black_water: 3, bog_water: 3, ink_pool: 3 };
/** THE HOOK FOR MOVING WATER: what one needs to draw a map's water, worked out once per map (kept on the plan; a wall that
 * falls makes a new plan) from the tiles alone, so every device agrees.
 *   kind[c]    0 no water, else k: plan.ids[k] is which water ("shallows", "current_s"...)
 *   depth[c]   0 no water, 1 wading, 2 deeper or a current, 3 too deep to walk
 *   shore[c]   px from the tile's middle to the nearest side of a tile that is not water (8 at the shore), at most SHORE_FAR
 *   land[c]    which ground that nearest shore is: an index in plan.ids, 255 a wall or a floor, 0 none within SHORE_FAR
 *   touch[c]   the ground of each of the 8 neighbours that is no water, as bits: 1 N, 2 NE, 4 E, 8 SE, 16 S, 32 SW, 64 W, 128 NW
 *   flow[c]    which way it carries: 0 still, 1 south, 2 east
 *   cells      the water tiles, in order; `at(x, y)` the water DRAWN at a world pixel (the bent border: 0 or its kind)
 * c = y * cols + x. */
export const SHORE_FAR = 128;
export function waterOf(plan) { if (!plan.water) { const it = waters(plan); while (!it.next().done); } return plan.water; }
/** The same a few rows a step, for a map that changes in the middle of a fight. */
export function* waters(plan) {
  if (plan.water) return;
  const { cols, rows, low, fam, ids } = plan, n = cols * rows, is = Uint8Array.from(low, (k) => (k !== 255 && fam[k] === "water" ? 1 : 0)), wet = (c) => is[c] === 1;
  const w = { cols, rows, kind: new Uint8Array(n), depth: new Uint8Array(n), shore: new Uint8Array(n), land: new Uint8Array(n), touch: new Uint8Array(n), flow: new Uint8Array(n), cells: [],
    at: (x, y) => { const k = pick(plan, low, x, y, false); return fam[k] === "water" ? k : 0; } };
  const ROUND = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]], reach = SHORE_FAR / T;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!x && y % 2 === 1) yield true;
    const c = y * cols + x; if (!wet(c)) continue;
    const k = low[c]; w.cells.push(c); w.kind[c] = k; w.depth[c] = DEPTH[ids[k]] || 2; w.flow[c] = ids[k] === "current_s" ? 1 : ids[k] === "current_e" ? 2 : 0;
    ROUND.forEach(([i, j], b) => { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < cols && Y < rows && !wet(Y * cols + X)) w.touch[c] |= 1 << b; });
    let best = SHORE_FAR; // (rings of tiles outward, until no further ring can be nearer; the map's own rim is no shore)
    for (let r = 1; r <= reach && r * T - T / 2 < best; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i += Math.abs(j) === r ? 1 : 2 * r) {
      const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= cols || Y >= rows || wet(Y * cols + X)) continue;
      const dx = Math.max(0, Math.abs(i) * T - T / 2), dy = Math.max(0, Math.abs(j) * T - T / 2), d = Math.sqrt(dx * dx + dy * dy);
      if (d < best) { best = d; w.land[c] = low[Y * cols + X]; }
    }
    w.shore[c] = Math.round(best);
  }
  plan.water = w;
}

// ---------- pictures ----------
const P1 = corner(), P2 = corner(), P3 = corner(), P4 = corner(), P5 = corner(), P6 = corner(); // (softIn's)
// (The game's palette, Resurrect 64 and its four more, game/palette-resurrect64.gpl: all this file draws itself, every shade along a border, is one of these)
const PAL = "2e222f3e3546625565966c6cab947a694f627f708a9babb2c7dcd0ffffff6e2727b33831ea4f36f57d4aae2334e83b3bfb6b1df79617f9c22b7a30459e4539cd683de6904efbb954 4c3e24676633a2a947d5e04bfbff86165a4c2390631ebc7391db69cddf6c313638374e4a547e6492a984b2ba900b5e650b8a8f0eaf9b30e1b98ff8e2323353484a774d65b44d9be68fd3ff45293f6b3e75905ea9a884f3eaaded753c54a24b6fcf657fed8099831c5dc32454f04f78f68181fca790fdcbb0 d4ac6a8553412a6a3c3a8443".replace(/ /g, "").match(/.{6}/g).map((h) => parseInt(h, 16));
export const PALETTE = new Set(PAL);
const lum = (c) => ((c >> 16) & 255) * 3 + ((c >> 8) & 255) * 6 + (c & 255);
const nearest = (r, g, b) => near(r, g, b);
function near(r, g, b) { let best = 0, bd = 1e9; for (const p of PAL) { const x = ((p >> 16) & 255) - r, y = ((p >> 8) & 255) - g, z = (p & 255) - b, d = x * x * 3 + y * y * 6 + z * z * 2; if (d < bd) { bd = d; best = p; } } return best; }
/** The original waters' colours on the palette, as the calmer set has them (each colour one other: only colours change), and one plant's. */
const WATERS = {
  shallows: { "2a8ca2": "0b5e65", "1f7290": "4d65b4", "44a8b4": "0b8a8f", "72c6c6": "8ff8e2", "f0fff8": "ffffff" },
  deep_water: { "0e2b58": "323353", "13396e": "4d65b4", "194982": "4d9be6", "205b96": "4d9be6", "2c72aa": "4d9be6", "a2cee6": "8fd3ff" },
  spring: { "34b2b4": "0b8a8f", "5ccec6": "30e1b9", "94e8da": "ffffff", "ccfaee": "ffffff" },
};
/** A copy of a picture of the calmer set with every colour on the palette: the water's own table, else the nearest. */
function snapped(id, im) {
  const out = new Uint8ClampedArray(im.data), seen = new Map(PAL.map((c) => [c, c])), own = WATERS[id] || {};
  for (const [a, b] of Object.entries(own)) seen.set(parseInt(a, 16), parseInt(b, 16));
  for (let i = 0; i < out.length; i += 4) {
    const c = (out[i] << 16) | (out[i + 1] << 8) | out[i + 2]; let k = seen.get(c); if (k === undefined) seen.set(c, k = near(out[i], out[i + 1], out[i + 2]));
    if (k !== c) { out[i] = k >> 16; out[i + 1] = (k >> 8) & 255; out[i + 2] = k & 255; }
  }
  return { width: im.width, height: im.height, data: out };
}
/** A picture ready to lay: {fill: {width, height, data}} and, for moving ground, `anim` (a frame per 16 px column, a tile
 * per row). Works out its own light, dark and deep shade once. */
export function texture(id, { fill, two = null, anim = null, snap = false }) {
  let stacked = null; // (the second picture of a large ground, under the first in one)
  if (snap && WATERS[id]) { fill = snapped(id, fill); anim = anim && snapped(id, anim); }
  if (two && !anim && two.width === fill.width && two.height === fill.height) stacked = two;
  const src = anim || fill, count = new Map(); let all = 0, r = 0, g = 0, b = 0;
  for (let i = 0; i < src.data.length; i += 4) if (src.data[i + 3] > 200) { const c = (src.data[i] << 16) | (src.data[i + 1] << 8) | src.data[i + 2]; count.set(c, (count.get(c) || 0) + 1); all++; r += src.data[i]; g += src.data[i + 1]; b += src.data[i + 2]; }
  const by = [...count].filter(([, q]) => q > all * 0.004).sort((p, q) => lum(p[0]) - lum(q[0])), share = (s) => { let t = 0; const sum = by.reduce((u, p) => u + p[1], 0); for (const [c, q] of by) { t += q; if (t >= sum * s) return c; } return by.length ? by[by.length - 1][0] : 0x2e222f; };
  const m = Math.max(1, all), own = (s) => { const c = share(s); return near(c >> 16, (c >> 8) & 255, c & 255); }, dark = own(0.06), light = own(0.965), mid = own(0.75), low = own(0.35); // (a border's shades: the ground's own, on the palette)
  let img = src; if (stacked) { const data = new Uint8ClampedArray(src.data.length * 2); data.set(src.data); data.set(stacked.data, src.data.length); img = { width: src.width, height: src.height * 2, data }; }
  return { id, img, moves: !!anim, big: !anim && src.height >= 32, tall: src.height, flat: near(r / m, g / m, b / m), n: anim ? Math.max(1, Math.round(src.height / T)) : Math.max(1, Math.round(src.width / T)), pattern: PATTERN.has(id), light, dark, mid, low,
    shade: near((r / m) * 0.62, (g / m) * 0.6, (b / m) * 0.68), deep: near((r / m) * 0.4, (g / m) * 0.38, (b / m) * 0.46) };
}

/** The loose patches the pictures are laid in: some 30 px across, each with its own shift, so nothing repeats on the tile
 * lines; and which of a ground's wide looks lies here (as battlemap fillIndex). Worked out per 2 x 2 px of a piece. */
export function patches(seed, x0, y0, w, h) {
  const ax = x0 >> 1, ay = y0 >> 1, W = ((x0 + w) >> 1) - ax + 1, H = ((y0 + h) >> 1) - ay + 1, id = new Int32Array(W * H), look = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = (ax + x) * 2, Y = (ay + y) * 2, n1 = softIn(P1, seed + 31, X, Y, 13), bx = X + n1 * 6, by = Y + softIn(P2, seed + 32, X, Y, 13) * 6, gx = Math.floor(bx / 30), gy = Math.floor(by / 30);
    let bd = 1e9, p = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = hash(seed + 33, gx + i, gy + j), dx = (gx + i) * 30 + (k & 31) - bx, dy = (gy + j) * 30 + ((k >>> 5) & 31) - by, d = dx * dx + dy * dy; if (d < bd) { bd = d; p = k; } }
    id[y * W + x] = p; look[y * W + x] = softIn(P3, seed + 34, X + n1 * 9, Y, 90);
  }
  return { ax, ay, W, id, look };
}
/** Where in its picture world pixel (x, y) of ground `t` lies: the byte offset. `P`: patches() over the place. */
export function texel(t, seed, x, y, frame, P) {
  const im = t.img;
  if (t.big) { // (its two pictures by turns, in wide patches with a crumbled border, so nothing is seen to come back)
    const H = t.tall, v = ((y % H) + H) % H, second = im.height > H && softIn(P4, seed + 36, x, y, 170) + softIn(P5, seed + 37, x, y, 24) * 0.25 + softIn(P6, seed + 38, x, y, 3) * 0.12 > 0;
    return ((second ? v + H : v) * im.width + ((x % im.width) + im.width) % im.width) * 4;
  }
  const at = ((y >> 1) - P.ay) * P.W + (x >> 1) - P.ax;
  let X = x + 8, Y = y + 8, p = seed;
  if (!t.pattern) { p = P.id[at]; X += (p >>> 10) & 15; Y += (p >>> 14) & 15; }
  const tx = Math.floor(X / T), ty = Math.floor(Y / T), h = hash(p, tx, ty), u = X - tx * T, v = Y - ty * T;
  if (t.moves) return (((h % t.n) * T + v) * im.width + (frame % Math.max(1, Math.round(im.width / T))) * T + u) * 4;
  let k = h & 3;
  if (t.n > 4) { const g = P.look[at], groups = Math.floor(t.n / 4); k += 4 * (g < 0 ? 0 : Math.min(groups - 1, 1 + Math.floor(g * 1.7 * (groups - 1)))); } // (the wide patches of another look, as fillIndex)
  return (v * im.width + (k % t.n) * T + u) * 4;
}

/** The grounds with a large seamless piece (battle/surface/<id>.png, 256 x 256; prototypes adv_ground_calm, new_ground):
 * Chris's grass and moss, today's own textures laid without a tile to be seen, the new shingle and lava. The others keep
 * their tiles' picture, laid in loose patches. Tall grass keeps today's texture, laid without a seam.
 * Water has no picture here: newwater.js draws it. */
export const SURFACES = new Set(["rubble", "scorched_floor", "ash", "cave_floor", "coals", "cooled_crust", "crystals", "dirt", "flowers", "forest_floor", "grass", "high", "ice", "lava", "moss_grass", "mud", "red_cave_floor", "red_cave_wall", "red_earth", "red_earth_pale", "red_sand",
  "river_bed", "river_stones", "roots", "sand", "shingle", "slickrock", "snow", "tall_grass", "wet_sand"]);
const ONE = new Set(["flowers", "grass", "moss_grass", "lava_open", "lava_crust"]), CAVE = { high: "cave/high", cave_floor: "cave/cave_floor", cave_rock: "cave/cliff", cliff: "cave/cliff" }; // (ONE: drawn once; CAVE: natural caves have rock and floor of their own)
const NAMED = { room_rock: ["cave/cave_wall", "cave/cave_wall_2"], marsh_moss: ["marsh_moss"], lamp_floor: ["brass_floor"], lamp_wall: ["brass_band"], geode_floor: ["geode_floor"], lamp_plate: ["lamp_plate"], court_calm: ["court_calm"], yard_plate: ["yard_plate"] }; // (the bosses' rooms' own)
const GROUND_SET = "surface"; // (the folder of the set in use: another set of the same names is this one word)
export const surfaceOf = (id, n = 1) => `battle/${GROUND_SET}/${id}${n > 1 ? `_${n}` : ""}.png`;
/** Ground `id`'s large pictures ([first, second?]), or null: it has none. `cave`: in a natural cave. */
export function surfacesOf(id, cave = false) {
  if (NAMED[id]) return NAMED[id].map((n) => surfaceOf(n));
  const name = (cave && CAVE[id]) || (id === "cliff" || id === "cave_rock" ? CAVE.cliff : id === "lava" ? "lava_open" : id);
  return !SURFACES.has(id) && !CAVE[id] && !ONE.has(id) ? null : ONE.has(name) ? [surfaceOf(name)] : [surfaceOf(name), surfaceOf(name, 2)];
}
/** What a laid plan wants besides its grounds: the rock's face, the lava's crust. */
/** The crystals' glints: the same two pictures, four frames one under another (the first as it stands). */
export const GLINTS = ["battle/surface/crystals_anim.png", "battle/surface/crystals_2_anim.png"];
const glintsIn = (p) => p.laid && p.ids.includes("crystals");
export const extras = (plan) => (plan.laid ? [...(plan.fam.includes("raised") ? ["cliff"] : []), ...(plan.ids.includes("lava") ? ["lava_crust"] : [])] : []);

// ---------- loose bits along the borders ----------
/** Tufts, pebbles and foam (16 of each, 16 px cells, a row a kind) scattered where grounds meet. */
export const BITS = "battle/surface/edge_bits.png";
const TUFTS = new Set(["grass", "moss_grass"]), PEBBLES = new Set(["shingle", "high", "cobbles", "slate_shelf", "ore_rock", "rubble", "broken_flags", "river_bed"]);
export const TALL = "tall tufts";
/** The tufts' pictures a plan asks for. */
export const tuftsFor = (plan) => (plan.laid ? meetPlan(plan).kinds.map(tuftFile) : []);
/** The pixels of a tuft's kind: its picture, or the green one in the greens of the short grass it stands in. */
export function tuftSheet(plan, tex, t) {
  const all = tex[TALL] || {}; if (t.kind !== "short") return all[t.kind];
  const id = plan.ids[t.of], key = `short ${id}`; if (!all[key] && all.green && tex[id]) all[key] = recoloured(all.green, shortGreens(tex[id].img)); return all[key];
}
const MEADOW = new Set(["grass", "moss_grass"]);
const STEP = 10, RATE = { tuft: 0.5, pebble: 0.34, foam: 0.42 }; // (a chance for each spot, some 10 px apart, that lies on a border)
/** The bits whose cells touch w x h pixels from (x0, y0): [{row, n, x, y, g}], x and y the cell's top left, `g` the ground it
 * belongs to. Each spot asks only the map, so two pieces side by side agree on a bit that lies across both. */
export function bitsOf(plan, x0, y0, w, h) {
  const out = [], { seed, fam, cols, rows } = plan;
  for (let j = Math.floor((y0 - 4) / STEP) - 1; j * STEP < y0 + h + 24; j++) for (let i = Math.floor((x0 - 16) / STEP) - 1; i * STEP < x0 + w + 16; i++) {
    const r = hash(seed + 61, i, j), x = i * STEP + (r & 7), y = j * STEP + ((r >>> 3) & 7);
    if (x < 4 || y < 4 || x >= cols * T - 4 || y >= rows * T - 4) continue;
    const me = pick(plan, plan.low, x, y, false); if (!me) continue;
    let other = 0; for (const [dx, dy] of [[0, 3], [3, 0], [-3, 0], [0, -3]]) { const k = pick(plan, plan.low, x + dx, y + dy, false); if (k && k !== me) { other = k; break; } }
    if (!other || (plan.laid && meetsBy(plan, me, other))) continue; // (those have rules of their own: groundmeets.js)
    const id = plan.ids[me], roll = ((r >>> 6) & 1023) / 1024, n = (r >>> 17) & 15, wet = (k) => fam[k] === "water";
    if (wet(me)) { if (!wet(other) && fam[other] !== "raised" && roll < RATE.foam) out.push({ row: 2, n, x: x - 8, y: y - 12, g: me }); }
    else if (TUFTS.has(id) && !wet(other)) { if (roll < RATE.tuft) out.push({ row: 0, n, x: x - 8, y: y - 12, g: me }); }
    else if ((PEBBLES.has(id) || PEBBLES.has(plan.ids[other])) && roll < RATE.pebble) out.push({ row: 1, n, x: x - 8, y: y - 10, g: me });
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

// ---------- which ground a pixel shows ----------
const NONE = 254; // (in `alike` below: a tile whose surroundings differ)
const SLOPE = 10.6, clampTo = (v, m) => (v < 0 ? 0 : v >= m ? m - 1 : v); // (SLOPE: how many px a whole step of weight is, across a straight border)
/** Tile by tile: the one ground a tile and its eight neighbours all are (walls apart), or NONE. */
export function alike(g, cols, rows, isOver) {
  const out = new Uint8Array(g.length);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const own = g[y * cols + x]; let one = own === 255 ? 0 : own, mixed = false;
    for (let j = -1; j <= 1 && !mixed; j++) for (let i = -1; i <= 1; i++) { const k = g[clampTo(y + j, rows) * cols + clampTo(x + i, cols)]; if (k === 255) continue; if (!one && !isOver) one = k; else if (k !== one) { mixed = true; break; } }
    out[y * cols + x] = mixed ? NONE : one;
  }
  return out;
}
/** Tile by tile: how much more a tile weighs than another. A ground's lone tile (none of its kind beside it), or the end of
 * a row, would melt away under its neighbours' weight: a pool one tile wide must stay a pool one can see. */
export function lifted(g, cols, rows) {
  const out = new Float64Array(g.length).fill(1);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const own = g[y * cols + x]; if (!own || own === 255) continue;
    let up = 0, side = 0;
    if (y && g[(y - 1) * cols + x] === own) up++; if (y < rows - 1 && g[(y + 1) * cols + x] === own) up++;
    if (x && g[y * cols + x - 1] === own) side++; if (x < cols - 1 && g[y * cols + x + 1] === own) side++;
    if (!up || !side) out[y * cols + x] = !up && !side ? LONE : THIN;
  }
  return out;
}
const LONE = 1.6, THIN = 1.15; // (THIN: a strip one tile wide)
const wt = new Float64Array(256), kinds = new Uint8Array(9); // (scratch: the weights round one spot)
const slot = new Uint8Array(9), heavy = new Float64Array(9); let nineOf = null, nineLift = null, nineX = 0, nineY = 0, nineN = 0;
let first = -1, second = -1, lead = 0;
/** The weights of the nine tiles round world spot (qx, qy): the heaviest ground, the next, and by how much it leads. */
function weigh(g, lift, cols, rows, qx, qy) {
  const fx = qx / T - 0.5, fy = qy / T - 0.5, i0 = Math.floor(fx + 0.5), j0 = Math.floor(fy + 0.5), u = fx - i0, v = fy - j0;
  const x0 = 0.5 * (0.5 - u) * (0.5 - u), x1 = 0.75 - u * u, x2 = 0.5 * (0.5 + u) * (0.5 + u), y0 = 0.5 * (0.5 - v) * (0.5 - v), y1 = 0.75 - v * v, y2 = 0.5 * (0.5 + v) * (0.5 + v);
  if (g !== nineOf || i0 !== nineX || j0 !== nineY || lift !== nineLift) { // (which tiles those nine are: the same from pixel to pixel)
    nineOf = g; nineX = i0; nineY = j0; nineLift = lift; nineN = 0;
    for (let j = 0, m = 0; j < 3; j++) for (let i = 0, ty = clampTo(j0 + j - 1, rows); i < 3; i++, m++) {
      const at = ty * cols + clampTo(i0 + i - 1, cols), k = g[at]; if (k === 255) { slot[m] = 255; continue; }
      let q = 0; while (q < nineN && kinds[q] !== k) q++; if (q === nineN) kinds[nineN++] = k; slot[m] = k; heavy[m] = lift[at];
    }
  }
  const n = nineN; for (let q = 0; q < n; q++) wt[kinds[q]] = 0;
  if (slot[0] !== 255) wt[slot[0]] += x0 * y0 * heavy[0]; if (slot[1] !== 255) wt[slot[1]] += x1 * y0 * heavy[1]; if (slot[2] !== 255) wt[slot[2]] += x2 * y0 * heavy[2];
  if (slot[3] !== 255) wt[slot[3]] += x0 * y1 * heavy[3]; if (slot[4] !== 255) wt[slot[4]] += x1 * y1 * heavy[4]; if (slot[5] !== 255) wt[slot[5]] += x2 * y1 * heavy[5];
  if (slot[6] !== 255) wt[slot[6]] += x0 * y2 * heavy[6]; if (slot[7] !== 255) wt[slot[7]] += x1 * y2 * heavy[7]; if (slot[8] !== 255) wt[slot[8]] += x2 * y2 * heavy[8];
  first = second = -1;
  for (let q = 0; q < n; q++) { const k = kinds[q]; if (first < 0 || wt[k] > wt[first]) { second = first; first = k; } else if (second < 0 || wt[k] > wt[second]) second = k; }
  lead = first < 0 ? 0 : second < 0 ? 1 : wt[first] - wt[second];
}
const N1 = corner(), N2 = corner(), N3 = corner(), N4 = corner(), N5 = corner();
/** The ground drawn at world pixel (x, y) from the tile layer `g` (plan.low or plan.over). */
function pick(plan, g, x, y, isOver) {
  const { cols, rows, seed, rank: R } = plan, N = plan.ids.length, same = isOver ? plan.sameOver : plan.sameLow, lift = isOver ? plan.liftOver : plan.liftLow;
  const tx = clampTo(x >> 4, cols), ty = clampTo(y >> 4, rows), at = ty * cols + tx;
  if (same[at] !== NONE) return same[at];
  const own = g[at];
  weigh(g, lift, cols, rows, x + 0.5, y + 0.5);
  const a = first, b = second;
  if (a < 0) return own === 255 ? 0 : own;
  if (b < 0) return a;
  const top = !b ? a : !a ? b : R[a] >= R[b] ? a : b, base = top === a ? b : a, P = base ? plan.pair[top * N + base] : plan.alone[top];
  if (a === own && lead * SLOPE > P.bend * 3 + P.crumb + P.blades) return a; // (well inside: no bend reaches it)
  // the border bent, then its bits and blades: all in pixels, turned into weight by the slope a straight border has
  const bx = (softIn(N1, seed + 1, x, y, 27) + softIn(N2, seed + 2, x, y, 10) * 0.5) * 1.5, by = (softIn(N3, seed + 3, x, y, 27) + softIn(N4, seed + 4, x, y, 10) * 0.5) * 1.5;
  weigh(g, lift, cols, rows, x + 0.5 + bx * P.bend, y + 0.5 + by * P.bend);
  const p = first, q = second;
  let s = (p === top ? lead : p === base ? -lead : 0) * SLOPE; // (px inside the top ground)
  if (p !== top && p !== base) { if (p < 0) return own === 255 ? a : own; return within(plan, g, own, p, tx, ty, x, y) ? p : own; }
  if (q >= 0 && q !== top && q !== base) s = p === top ? Math.max(s, 0.01) : Math.min(s, 0);
  s += softIn(N5, seed + 41, x, y, P.grain) * P.crumb;
  if (P.blades) s += ((hash(seed + 42, x, Math.floor(y / 7)) & 255) / 128 - 1) * P.blades;
  const got = s > 0 ? top : base;
  return got === own || own === 255 || within(plan, g, own, got, tx, ty, x, y) ? got : own;
}
/** Whether ground `got` lies near enough to pixel (x, y) of an `own` tile to be drawn there. */
function within(plan, g, own, got, tx, ty, x, y) {
  if (own === 255) return true;
  const r = own && got ? plan.reachOf[own * plan.ids.length + got] : REACH.hard, u = x - tx * T, v = y - ty * T;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    if ((!i && !j) || g[clampTo(ty + j, plan.rows) * plan.cols + clampTo(tx + i, plan.cols)] !== got) continue;
    const dx = i < 0 ? u + 0.5 : i > 0 ? T - u - 0.5 : 0, dy = j < 0 ? v + 0.5 : j > 0 ? T - v - 0.5 : 0;
    if (dx * dx + dy * dy <= r * r) return true;
  }
  return false;
}

/** Which ground each of a tile's 256 pixels shows, worked out once a tile: the ground's pieces, their margins, the water
 * and the banks all ask for the same tiles. Kept by the tile layer itself (a changed map has new ones). A tile whose
 * surroundings are all one ground is a number. */
const TILES = new WeakMap(), KEEP_TILES = 6000; // (at most 1.5 MB)
function tileOf(plan, g, tx, ty, isOver) {
  const { cols, rows } = plan, same = (isOver ? plan.sameOver : plan.sameLow)[clampTo(ty, rows) * cols + clampTo(tx, cols)]; if (same !== NONE) return same;
  let m = TILES.get(g); if (!m) TILES.set(g, m = new Map());
  const key = (ty + 64) * 65536 + tx + 64; let t = m.get(key);
  if (!t) {
    t = new Uint8Array(T * T); for (let y = 0, i = 0; y < T; y++) for (let x = 0; x < T; x++, i++) t[i] = pick(plan, g, tx * T + x, ty * T + y, isOver);
    if (m.size >= KEEP_TILES) m.clear(); m.set(key, t);
  }
  return t;
}
function layerOver(plan, g, x0, y0, w, h, isOver, out = new Uint8Array(w * h)) {
  for (let ty = y0 >> 4; ty * T < y0 + h; ty++) for (let tx = x0 >> 4; tx * T < x0 + w; tx++) {
    const t = tileOf(plan, g, tx, ty, isOver), a = Math.max(x0, tx * T), b = Math.min(x0 + w, (tx + 1) * T), c = Math.max(y0, ty * T), d = Math.min(y0 + h, (ty + 1) * T);
    for (let y = c; y < d; y++) { const o = (y - y0) * w - x0; if (typeof t === "number") out.fill(t, o + a, o + b); else { const q = (y & 15) * T; for (let x = a; x < b; x++) out[o + x] = t[q + (x & 15)]; } }
  }
  return out;
}
/** The grounds alone (no see-through ones). */
export const lows = (plan, x0, y0, w, h) => layerOver(plan, plan.low, x0, y0, w, h, false);
/** The grounds (indexes into plan.ids) drawn over w x h pixels from (x0, y0): {low, over}. */
const tops = (plan, x0, y0, w, h) => { const low = lows(plan, x0, y0, w, h), k = plan.laid ? plan.ids.indexOf("tall_grass") : -1; if (k > 0) { const o = layerOver(plan, plan.over, x0, y0, w, h, true); for (let i = 0; i < o.length; i++) if (o[i] === k) low[i] = k; } return low; }; // (the tall grass lies over its ground)
export const grounds = (plan, x0, y0, w, h) => ({ low: lows(plan, x0, y0, w, h), over: layerOver(plan, plan.over, x0, y0, w, h, true) });

/** A ground's colour in dusk's shadow. */
const DUSK = new Map();
function dusky(c) { let k = DUSK.get(c); if (k === undefined) { k = near((c >> 16) * 0.5, ((c >> 8) & 255) * 0.62, (c & 255) * 0.68 + 6); if (k === 0x2e222f) k = (c & 255) > ((c >> 8) & 255) + 4 ? 0x3e3546 : 0x313638; DUSK.set(c, k); } return k; } // (never black)

/** A colour between two others, on the palette. */
const MIXED = new Map(); function between(a, b, share) { const key = `${a}|${b}|${share}`; let k = MIXED.get(key); if (k === undefined) { const m = (n) => ((a >> n) & 255) * (1 - share) + ((b >> n) & 255) * share; if (MIXED.size > 4000) MIXED.clear(); MIXED.set(key, k = near(m(16), m(8), m(0))); } return k; }
/** A colour of the rock deep inside it. */
const DIM = new Map(); function dim(c) { let k = DIM.get(c); if (k === undefined) DIM.set(c, k = near((c >> 16) * 0.5, ((c >> 8) & 255) * 0.48, (c & 255) * 0.56)); return k; }

// ---------- the flower fields ----------
/** Pink, yellow, white and violet, each [open, half open, bud] as pixels round its middle: [dx, dy, colour]. */
const BLOOMS = [[0xed8099, 0xf04f78, 0xfbff86], [0xf9c22b, 0xfbb954, 0xffffff], [0xffffff, 0xc7dcd0, 0xf9c22b], [0xa884f3, 0x905ea9, 0xfbff86]].map(([a, b, eye]) => [
  [[0, -1, a], [-1, 0, a], [1, 0, b], [0, 1, b], [0, 0, eye], [1, 1, 0x165a4c]], [[0, 0, a], [1, 0, a], [0, 1, b], [1, 1, eye], [0, 2, 0x165a4c]], [[0, 0, a], [0, 1, b]]]);
/** Where they stand over w x h px from (x0, y0) and just round it: thick in places and thin in others, mostly one kind to
 * a clump. By the place alone, so two pieces side by side agree. */
export function blossoms(seed, x0, y0, w, h) {
  const out = [], G = 4;
  for (let j = Math.floor((y0 - 2) / G) - 1; j * G < y0 + h + 2; j++) for (let i = Math.floor((x0 - 2) / G) - 1; i * G < x0 + w + 2; i++) {
    const r = hash(seed + 71, i, j), x = i * G + (r & 3), y = j * G + ((r >>> 2) & 3); if (x < x0 - 2 || y < y0 - 2 || x >= x0 + w + 2 || y >= y0 + h + 2) continue;
    const thick = 0.62 + soft(seed + 72, x, y, 30) * 0.75; if (((r >>> 4) & 255) / 256 > thick) continue;
    const main = Math.min(3, Math.floor((soft(seed + 73, x, y, 44) + 0.75) * 2.7)), kind = ((r >>> 12) & 7) < 5 ? Math.max(0, main) : (r >>> 15) & 3, s = (r >>> 17) & 7;
    out.push({ x, y, kind, size: s < 4 ? 0 : s < 6 ? 1 : 2, stray: ((r >>> 20) & 3) === 0 });
  }
  return out;
}

/** The picture itself. `tex`: ground id -> texture(). `out`: a Uint8ClampedArray of w * h * 4. `g`: grounds() over the
 * same place with EDGE px more all round (worked out once for a moving piece's four frames); `again`: `out` holds another
 * frame, only the moving grounds are laid anew. */
export function paint(plan, tex, x0, y0, w, h, frame = 0, out = new Uint8ClampedArray(w * h * 4), g = grounds(plan, x0 - EDGE, y0 - EDGE, w + 2 * EDGE, h + 2 * EDGE), again = false) {
  const W = w + 2 * EDGE, P = patches(plan.seed, x0, y0, w, h), tx = plan.ids.map((id) => (id ? tex[id] : null)), { fam, rank: R, seed } = plan, { low, over } = g;
  const put = (o, c) => { out[o] = c >> 16; out[o + 1] = (c >> 8) & 255; out[o + 2] = c & 255; out[o + 3] = 255; };
  const tallK = plan.laid ? plan.ids.indexOf("tall_grass") : -1;
  /** Steps from i to the first pixel of another ground along `d` (99: none in reach); that ground in `hit`. */
  let hit = 0;
  const to = (L, i, d, far) => { const me = L[i]; for (let k = 1; k <= far; k++) if (L[i + d * k] !== me) { hit = L[i + d * k]; return k; } return 99; };
  if (plan.laid && plan.rockDeep === undefined) plan.rockDeep = rockDepth(plan);
  const deepRock = plan.laid ? plan.rockDeep : null;
  const cliff = plan.laid && tex.cliff, lavaAt = plan.laid ? plan.ids.indexOf("lava") : -1, hot = lavaAt > 0 && tex.lava_crust && low.includes(lavaAt) ? lavaPixels({ low, W, H: h + 2 * EDGE, M: EDGE, lava: lavaAt, x0, y0, seed, open: tex.lava.img, crust: tex.lava_crust.img }) : null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y + EDGE) * W + x + EDGE, o = (y * w + x) * 4, X = x0 + x, Y = y0 + y, me = low[i], t = tx[me];
    if (!t) { out[o + 3] = 0; continue; }
    if (again && !plan.anim[me] && !plan.anim[over[i]]) continue;
    if (hot && plan.laid && plan.ids[me] === "lava") { put(o, hot(x, y, frame)); continue; }
    const q = texel(t, seed, X, Y, frame, P), d = t.img.data;
    out[o] = d[q]; out[o + 1] = d[q + 1]; out[o + 2] = d[q + 2]; out[o + 3] = d[q + 3];
    if (deepRock && fam[me] === "raised" && (plan.ids[me] === "cave_rock" || plan.ids[me] === "red_cave_wall") && deepIn(plan, deepRock, X, Y)) { put(o, dim((out[o] << 16) | (out[o + 1] << 8) | out[o + 2])); continue; }
    if (plan.laid && fam[me] === "hot") cooled(out, o, seed, X, Y, frame);
    if (low[i - 1] !== me || low[i + 1] !== me || low[i - W] !== me || low[i + W] !== me || low[i + W * 4] !== me || low[i - W * 3] !== me || low[i + W * 2] !== me || low[i + 2] !== me || low[i - 2] !== me || (cliff && fam[me] === "raised" && low[i + W * (FACE + 1)] !== me)) edge(low, i, o, X, Y, me, t);
    const ov = over[i], v = ov && tx[ov];
    if (v && fam[ov] === "veil") { // (dusk's shadow: the ground itself, darker, with its own specks: every colour on the palette)
      const k = texel(v, seed, X, Y, frame, P), e = v.img.data;
      if (e[k + 3] > 200 && e[k + 1] > 60) put(o, near(e[k], e[k + 1], e[k + 2])); else put(o, dusky((out[o] << 16) | (out[o + 1] << 8) | out[o + 2]));
    } else if (v) {
      const k = texel(v, seed, X, Y, frame, P), e = v.img.data;
      if (e[k + 3] > 100) { out[o] = e[k]; out[o + 1] = e[k + 1]; out[o + 2] = e[k + 2]; }
      if (ov === tallK) { /* (its own edge: groundmeets.js) */ } else if (over[i + W] !== ov) put(o, v.shade); else if (over[i - W] !== ov) put(o, v.light); else if (over[i + 2 * W] !== ov && (X + Y) & 1) put(o, v.shade);
    } else if (over[i - W] && over[i - W] !== tallK && tx[over[i - W]] && fam[over[i - W]] !== "veil" && plan.ids[over[i - W]] !== "flowers") put(o, t.shade);
  }
  if (plan.laid && !again) { // (snow and ice: snowground.js)
    const dp = tex.ice; winterOver(plan, x0, y0, w, h, { lows: (X, Y, a, b) => tops(plan, X, Y, a, b), deep: (X, Y) => { const q = texel(dp, seed, X, Y, 0, P), d = dp.img.data; return deeper((d[q] << 16) | (d[q + 1] << 8) | d[q + 2]); },
      get: (x, y) => { const o = (y * w + x) * 4; return (out[o] << 16) | (out[o + 1] << 8) | out[o + 2]; }, put: (x, y, c) => put((y * w + x) * 4, c) });
  }
  const at1 = (k, X, Y) => { const t = tx[k], q = texel(t, seed, X, Y, 0, P), d = t.img.data; return (d[q] << 16) | (d[q + 1] << 8) | d[q + 2]; }, got = (x, y) => { const o = (y * w + x) * 4; return (out[o] << 16) | (out[o + 1] << 8) | out[o + 2]; }, set1 = (x, y, c) => put((y * w + x) * 4, c), lows1 = (X, Y, a, b) => tops(plan, X, Y, a, b);
  if (plan.laid && !again) meetsOver(plan, x0, y0, w, h, { lows: lows1, ground: (X, Y, a, b) => lows(plan, X, Y, a, b), at: at1, tones: (k) => [tx[k].dark, tx[k].low, tx[k].mid, tx[k].light], mix: between, get: got, put: set1 });
  if (hot && !again) hot.glow((x, y) => { const k = low[(y + EDGE) * W + x + EDGE]; return k && fam[k] !== "water"; }, (x, y, c) => put((y * w + x) * 4, c), w, h);
  if (plan.laid && !again) smallThings(plan, x0, y0, w, h, (x, y) => { const i = (y - y0 + EDGE) * W + x - x0 + EDGE; return !over[i] && MEADOW.has(plan.ids[low[i]]); }, (x, y, c) => put(((y - y0) * w + x - x0) * 4, c));
  const bed = plan.ids.indexOf("flowers");
  if (bed > 0 && tx[bed] && tx[bed].big) for (const b of blossoms(seed, x0, y0, w, h)) { // (the calmer flowers' picture is plain grass: the blossoms lie on it, loosely)
    const i = (b.y - y0 + EDGE) * W + b.x - x0 + EDGE, here = over[i] === bed || low[i] === bed, by = !here && b.stray && !over[i] && fam[low[i]] === "plant" && [3, -3, 3 * W, -3 * W].some((d) => over[i + d] === bed || low[i + d] === bed);
    if (here || by) for (const [dx, dy, c] of BLOOMS[b.kind][b.size]) { const x = b.x + dx - x0, y = b.y + dy - y0; if (x >= 0 && y >= 0 && x < w && y < h) put((y * w + x) * 4, c); }
  }
  if (tex[BITS]) for (const b of bitsOf(plan, x0, y0, w, h)) {
    const im = tex[BITS], t = tx[b.g], sway = b.row === 2 && plan.anim[b.g] && ((b.n + frame) & 2) ? 1 : 0; // (the foam breathes: a pixel out, a pixel in)
    for (let v = 0; v < T; v++) for (let u = 0; u < T; u++) {
      const x = b.x + u - x0, y = b.y + v + sway - y0; if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const q = ((b.row * T + v) * im.width + b.n * T + u) * 4; if (im.data[q + 3] < 200) continue;
      const k = low[(y + EDGE) * W + x + EDGE]; if (!k || (fam[k] === "water") !== (b.row === 2) || fam[k] === "hot" || (plan.anim[b.g] && !plan.anim[k])) continue; // (foam on water, the rest on land: a bit never hides what a tile is)
      const o = (y * w + x) * 4, g = im.data[q + 1];
      if (b.row) { out[o] = im.data[q]; out[o + 1] = g; out[o + 2] = im.data[q + 2]; }
      else put(o, g < 100 ? t.dark : g < 120 ? t.low : g < 150 ? t.mid : t.light); // (a tuft in the colours of the grass it grows out of)
    }
  }
  if (tex[TALL] && plan.laid && !again) { const g = (i) => low[i] === tallK || over[i] === tallK; layTufts(plan, x0, y0, w, h, { lows: lows1, ground: (X, Y, a, b) => lows(plan, X, Y, a, b), sheet: (t) => tuftSheet(plan, tex, t), get: got, put: set1, dim: (c, x, y) => { const t = tx[low[(y + EDGE) * W + x + EDGE]]; return t ? (lum(c) > lum(t.low) ? t.low : t.dark) : c; }, tall: (x, y) => { const i = (y + EDGE) * W + x + EDGE; return g(i) && g(i - 3) && g(i + 3) && g(i - 3 * W) && g(i + 3 * W); } }); }
  function edge(L, i, o, X, Y, me, t) {
    const f = fam[me], n = to(L, i, -W, 3), nb = hit, s = to(L, i, W, 4), sb = hit, e = to(L, i, 1, 2), eb = hit, z = to(L, i, -1, 2), zb = hit;
    if (plan.laid && [n < 99 && nb, s < 99 && sb, e < 99 && eb, z < 99 && zb].every((k) => !k || k === me || meetsBy(plan, me, k))) return; // (no line where two grounds grow into each other)
    if (plan.laid && WINTRY.has(plan.ids[me]) && [n < 99 && nb, s < 99 && sb, e < 99 && eb, z < 99 && zb].every((k) => !k || WINTRY.has(plan.ids[k])) && (plan.ids[me] === "snow" || plan.ids[me] === "ice" || [n < 99 && nb, s < 99 && sb, e < 99 && eb, z < 99 && zb].some((k) => k && (plan.ids[k] === "snow" || plan.ids[k] === "ice")))) return; // (no line where snow meets a path or ice)
    const up = (k) => k && R[me] > R[k], bits = hash(seed + 51, X >> 1, Y >> 1) & 7;
    if (f === "raised" && cliff && plan.ids[me] !== "cave_rock") { // (the approved rock: a flat top, its dark face only under the lower edge, up to FACE px; on a narrow one less)
      const low2 = s > 4 ? to(L, i, W, FACE + 1) : s, sb2 = hit, up2 = low2 <= FACE + 1 && up(sb2) ? to(L, i, -W, FACE) : 99, tall = up2 + low2 < 26 ? Math.round((up2 + low2) * 0.5) : FACE;
      if (low2 <= tall + 1 && up(sb2)) {
        if (low2 === tall + 1) return put(o, t.light);
        if (low2 === tall || low2 === 1) return put(o, 0x2e222f);
        const own = plan.ids[me] === "red_cave_wall", c = own ? t : cliff, q = texel(c, seed, X, Y, 0, P), d = c.img.data;
        return put(o, own ? near(d[q] * 0.62, d[q + 1] * 0.6, d[q + 2] * 0.68) : (d[q] << 16) | (d[q + 1] << 8) | d[q + 2]);
      }
      if ((n === 1 && up(nb)) || (z === 1 && up(zb))) return put(o, t.light);
      if (e === 1 && up(eb)) return put(o, t.shade);
      return;
    }
    if (f === "raised") { // a lip of light, then its face to the south
      if (s <= 4 && up(sb)) { put(o, s === 4 ? t.light : s === 1 ? t.deep : (hash(seed + 52, X >> 1, 0) & 3) === 0 ? t.deep : t.shade); return; }
      if ((n === 1 && up(nb)) || (z === 1 && up(zb))) return put(o, t.light);
      if (e === 1 && up(eb)) return put(o, t.shade);
    }
    if (n <= 2 && nb && fam[nb] === "raised" && R[nb] > R[me]) return put(o, t.deep); // (its shadow on what lies below)
    if (f === "water") {
      const land = (k) => k && fam[k] !== "water" && fam[k] !== "raised", fr = plan.anim[me] ? frame : 0; // (river stones hold still, their foam too)
      if (n === 1 && land(nb)) return put(o, t.shade);
      if (s <= 1 && land(sb)) return put(o, bits > (fr & 1) + 1 ? (bits > 4 ? 0xffffff : 0xc7dcd0) : t.light);
      if (Math.min(e, z) === 1 && land(e === 1 ? eb : zb)) return put(o, (hash(seed + 54, X >> 1, Y >> 2) & 3) === (fr >> 1) ? 0xc7dcd0 : t.light);
      const near2 = s === 2 && land(sb) ? 1 : (e === 2 && land(eb)) || (z === 2 && land(zb)) ? 1 : 0;
      if (near2 && ((hash(seed + 53, (X + fr) >> 2, Y >> 1) & 3) === 0)) return put(o, 0xc7dcd0);
      if (up(nb) && n === 1 && fam[nb] === "water") return put(o, t.shade);
      if (up(sb) && s === 1 && fam[sb] === "water" && bits > 3) return put(o, t.light);
      return;
    }
    // land with water at its side: a dark wet bank above it, a wet line elsewhere
    const wet = (k) => k && fam[k] === "water" && !plan.dry; // (`dry`: new water draws its own shore)
    if (s <= 2 && wet(sb)) return put(o, s === 1 ? t.deep : t.shade);
    if ((n === 1 && wet(nb)) || (e === 1 && wet(eb)) || (z === 1 && wet(zb))) return put(o, t.shade);
    const hotBy = (k) => k && fam[k] === "hot" && !(hot && k === lavaAt); // (the approved lava has its own bank, hot line and glow)
    if (f !== "hot" && ((s <= 2 && hotBy(sb)) || (n === 1 && hotBy(nb)) || (e === 1 && hotBy(eb)) || (z === 1 && hotBy(zb)))) return put(o, t.deep);
    if (f === "hot") { if (n === 1) put(o, t.dark); else if (s === 1 && bits > 2) put(o, t.light); return; }
    if (f === "plant" || f === "stone") {
      if (s === 1 && up(sb)) return put(o, t.shade);
      if (n === 1 && up(nb) && (f === "plant" || bits > 2)) return put(o, t.light);
    }
    if (n === 1 && nb && R[nb] > R[me] && (fam[nb] === "plant" || fam[nb] === "stone")) return put(o, t.shade); // (what lies on it throws a little shade)
    if (f === "earth" && s === 1 && up(sb) && bits > 3) put(o, t.dark);
  }
  return out;
}
/** Which 16 px cells of a piece hold moving ground (one byte each, row by row). */
export function movingCells(plan, g, w, h) {
  const W = w + 2 * EDGE, cw = Math.ceil(w / T), out = new Uint8Array(cw * Math.ceil(h / T)); let any = false;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y + EDGE) * W + x + EDGE; if (plan.anim[g.low[i]] || plan.anim[g.over[i]]) { out[(y >> 4) * cw + (x >> 4)] = 1; any = true; } }
  return any ? out : null;
}
export { EDGE };

// ---------- the battle screen's side ----------
/** The soft ground of each map being drawn (the tide asks for it: advhazards-draw.js; water() is waterOf its plan). */
export const SOFT = new WeakMap();
const ANIM_MS = 200, FRAMES = 4;
/** Laying: ROWS of a piece in one go; how many ms a frame for what lies ahead (less while nobody walks), for ground that changed in the window, and
 * before the arena shows; how far round the window (px) it is laid ahead; how many pieces (64 KB each, and their water) stay. */
const ROWS = 32, STEP_MS = 2.5, REST_MS = 1.2, CHANGE_MS = 6, HURRY_MS = 4, START_MS = 24, SEA_MS = 8, AHEAD = 112, KEEP = 40;
/**
 *   map, BM    the map and battlemap.js
 *   want       file -> picture or null; `ready()`: every picture of the arena is in
 *   calm       the still grounds from their large calmer pieces (SURFACES), else today's own tiles
 *   layer      (g, layer, x, y, now): draws one built piece; `decals(g)`: the little things on the ground
 * Returns { paint(g), step(view), moving(ctx, view, now), built } : paint(g) false until the pictures are in (the old
 * ground is drawn meanwhile); after a change of the map it lays only the pieces that changed. step() lays what the view
 * shows now and a few ms of what lies round it a frame, never the whole map (an area has 250 pieces, and laying them all
 * took a slowed phone the first minute of every fight). `own`: the pieces keep their own pictures, drawn by draw(), so no
 * canvas as large as the map is needed; else they are laid onto paint()'s.
 */
export function softDrawer({ map, BM, want, ready, layer, decals, calm = false, still = () => false, water = null, light = () => [1, 1, 1], extra = [], own = false }) {
  const cave = calm && isCave(map), large = (id) => (calm ? surfacesOf(id, cave) : null), sheet = (id) => BM.SHEETS[realOf(id)] || null, planOf = (m) => softPlan(m, BM, calm);
  /** The pictures ground `id` is laid from: its large ones, else its tiles (and their moving frames). */
  const picsOf = (id) => { const l = large(id), sh = sheet(id); return l || !sh ? l || [] : sh.anim && !(water && famOf(id) === "water") ? [sh.fill, sh.fill.replace(".png", "_anim.png")] : [sh.fill]; };
  const W = map.cols * T, H = map.rows * T, across = Math.ceil(W / PIECE), down = Math.ceil(H / PIECE), pieces = Array.from({ length: across * down }, () => null);
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const DECKS = deckDrawer({ image: () => want(DECK), canvas, ride: () => { const l = RIDES.map((f) => want(f)); return l.every(Boolean) ? l : null; } });
  const reader = canvas(1, 1), spent = new Set(), data = (img) => { reader.width = img.width; reader.height = img.height; const g = reader.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0); return g.getImageData(0, 0, img.width, img.height); };
  const tex = {}; let plan = null, onto = null, broken = false, marks = 0, tides = new Map(), scratch = null, sg = null;
  const stats = { ms: 0, pieces: 0, bytes: 0, worst: 0, dropped: 0, late: 0 };
  let glints = null; // (the crystals': [picture][frame] the pixels that shine then, as [offset in its picture, colour])
  function glintsOf(im) { const side = im.width, n = side * side * 4, d = im.data; return [1, 2, 3].map((f) => { const out = []; for (let o = 0; o < n; o += 4) { const q = f * n + o; if (d[q] !== d[o] || d[q + 1] !== d[o + 1] || d[q + 2] !== d[o + 2]) out.push([o >> 2, `rgb(${d[q]}, ${d[q + 1]}, ${d[q + 2]})`]); } return out; }); }
  /** Where they shine in a piece: for each frame [x, y, colour] (none: null). */
  function shining(p, g, S, x0, y0, w, h) {
    const k = p.ids.indexOf("crystals"); if (k < 1 || !glints || !g.low.includes(k)) return null; const t = tex.crystals, side = t.img.width, P = patches(p.seed, x0, y0, w, h);
    return [0, 1, 2].map((f) => { const out = []; glints.forEach((pic, two) => pic[f].forEach(([o, c]) => { for (let y = Math.floor(y0 / side) * side + Math.floor(o / side); y < y0 + h; y += side) for (let x = Math.floor(x0 / side) * side + (o % side); x < x0 + w; x += side) if (x >= x0 && y >= y0 && g.low[(y - y0 + EDGE) * S + x - x0 + EDGE] === k && texel(t, p.seed, x, y, 0, P) === (o + two * side * side) * 4) out.push([x, y, c]); })); return out.sort((a, b) => (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0)); }); // (by colour: one pen for many)
  }
  const pics = new Map(); // (the tufts as pictures, for the grass before a creature's legs)
  function tuftPic(t) { const key = t.kind === "short" ? `short_${plan.ids[t.of]}` : t.kind; let c = pics.get(key); if (!c) { const im = tuftSheet(plan, tex, t); if (!im) return null; c = canvas(im.width, im.height); c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(im.data), im.width, im.height), 0, 0); pics.set(key, c); } return c; }
  const tuftsAt = (p, x, y, w, h) => tuftsIn(p, x, y, w, h, (X, Y, a, b) => tops(p, X, Y, a, b), (X, Y, a, b) => lows(p, X, Y, a, b)), hideLegs = calm ? legHider({ canvas, tufts: (x, y, w, h) => (plan && plan.laid && plan.ids.includes("tall_grass") ? tuftsAt(plan, x, y, w, h) : []), pic: tuftPic, of: () => plan }) : null;
  /** The reeds of tall grass that stand in the water's edge: over the water, as the marsh's. */
  function tuftReeds(c, p, x0, y0, w, h) { if (p.laid && meetPlan(p).kinds.includes("reed")) for (const t of tuftsAt(p, x0, y0, w, h)) if (t.kind === "reed") { const im = tuftPic(t); if (im) c.drawImage(im, t.n * 20, t.row * 20, 20, 20, t.x - 10, t.y - 18, 20, 20); } }
  let reeds = null; // (the marsh's, a step lighter than they are drawn)
  function paler(img) { const d = data(img), c = canvas(img.width, img.height); for (let i = 0; i < d.data.length; i += 4) { const to = REED_TO[((d.data[i] << 16) | (d.data[i + 1] << 8) | d.data[i + 2]).toString(16).padStart(6, "0")]; if (to && d.data[i + 3]) { const k = parseInt(to, 16); d.data[i] = k >> 16; d.data[i + 1] = (k >> 8) & 255; d.data[i + 2] = k & 255; } } c.getContext("2d").putImageData(d, 0, 0); return c; }
  /** What a boss's own room has on its ground besides (softrooms.js), over a piece's pixels; and the reeds along the marsh. */
  function dressRooms(p, g, S, x0, y0, w, h, out) {
    const lit = p.ids.includes("lamp_plate") ? p.ids.indexOf("lamp_plate") : p.ids.indexOf("lamp_floor"), wall = p.ids.indexOf("lamp_wall"), moss = p.ids.indexOf("marsh_moss"); if (wall < 0 && moss < 0) return;
    const at = (x, y) => g.low[(y - y0 + EDGE) * S + x - x0 + EDGE], put = (x, y, c) => { const o = ((y - y0) * w + x - x0) * 4; out[o] = c >> 16; out[o + 1] = (c >> 8) & 255; out[o + 2] = c & 255; out[o + 3] = 255; };
    if (wall > 0 && (g.low.includes(wall) || (lit > 0 && g.low.includes(lit)))) lampOver(p.lamp || (p.lamp = lampRoom(p, map.rooms.find((r) => r.id === "lamp_heart"))), x0, y0, w, h, { floorTex: (tex.lamp_plate || tex.lamp_floor).img, bandTex: tex.lamp_wall.img, mine: (x, y) => { const k = at(x, y); return k === wall || k === lit; }, put });
    if (moss > 0 && g.low.includes(moss)) { const M = p.marsh || (p.marsh = marshRoom(p, map.rooms.find((r) => r.id === "marsh_twice"))); for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (at(x, y) === moss) { const o = ((y - y0) * w + x - x0) * 4, c = (out[o] << 16) | (out[o + 1] << 8) | out[o + 2], k = marshOver(M, x, y, c); if (k !== c) put(x, y, k); } }
  }
  function reedsOn(c, p, x0, y0, w, h) { tuftReeds(c, p, x0, y0, w, h); if (reeds && p.ids.includes("marsh_moss")) for (const q of reedsOf(p, map.rooms.find((r) => r.id === "marsh_twice"), x0, y0, w, h)) c.drawImage(reeds[q.n], q.x, q.y - reeds[q.n].height); }
  /** Every picture the plan asks for, read once; false while one isn't in. `slowly`: a few ms of them a call (the start). */
  function textures(p, slowly = false) {
    const t0 = performance.now();
    for (const id of [...needs(p), ...extras(p)]) {
      if (tex[id]) continue;
      const l = large(id), files = picsOf(id), pics = files.map((f) => want(f)); if (!pics.length || pics.some((q) => !q)) return false;
      if (slowly && performance.now() - t0 > (slowly === true ? START_MS : slowly)) return false;
      tex[id] = texture(id, { fill: data(pics[0]), two: l && pics[1] ? data(pics[1]) : null, anim: !l && pics[1] ? data(pics[1]) : null, snap: calm }); if (l) files.forEach((f) => spent.add(f)); // (a ground without a large picture yet stays today's)
    }
    if (p.gems && GEMS.some((f) => !want(f))) return false;
    if (p.laid) for (const kind of meetPlan(p).kinds) { const all = tex[TALL] || (tex[TALL] = {}); if (all[kind]) continue; const im = want(tuftFile(kind)); if (!im) return false; all[kind] = data(im); spent.add(tuftFile(kind)); }
    if (glintsIn(p) && !glints) { const l = GLINTS.map((f) => want(f)); if (l.some((q) => !q)) return false; glints = l.map((im) => glintsOf(data(im))); GLINTS.forEach((f) => spent.add(f)); }
    if (p.decks && (!want(DECK) || (p.decks.list.some(isRide) && RIDES.some((f) => !want(f))))) return false;
    if (p.ids.includes("marsh_moss") && !reeds) { const l = REEDS.map((f) => want(f)); if (l.some((q) => !q)) return false; reeds = l.map(paler); REEDS.forEach((f) => spent.add(f)); }
    if (!tex[BITS]) { const b = want(BITS); if (!b) return false; tex[BITS] = data(b); spent.add(BITS); }
    reader.width = reader.height = 1; // (as large as the largest of them till now)
    return true;
  }
  /** Every picture the ground will ask for, so the level can wait for them (livebattle-ui.js): its own, the water's, `extra`. */
  function files() {
    if (!plan && !early) early = { p: planOf(map), tiles: map.tiles.slice() };
    const out = new Set([BITS, ...extra]), p = plan ? planOf(map) : early.p; if (p.gems) GEMS.forEach((f) => out.add(f)); if (p.decks) { out.add(DECK); if (p.decks.list.some(isRide)) RIDES.forEach((f) => out.add(f)); } tuftsFor(p).forEach((f) => out.add(f)); if (glintsIn(p)) GLINTS.forEach((f) => out.add(f)); if (p.ids.includes("marsh_moss")) REEDS.forEach((f) => out.add(f));
    for (const id of [...needs(p), ...extras(p)]) for (const f of picsOf(id)) out.add(f);
    return [...out];
  }
  function paintAll(g) {
    if (broken || !ready()) return false;
    try {
      if (plan && own) { if (redo) again = true; else redo = redoing(); return true; } // (step() works it out, a few ms a frame; the ground stays as it is until then)
      if (!plan && (asked || (asked = files())).some((f) => !want(f))) return false; // (a slow phone asks this every frame while its pictures come in: only the list, not the whole plan)
      if (!plan && early && early.tiles.some((id, i) => id !== map.tiles[i])) early = null; // (the map changed while its pictures were read)
      const next = plan ? planOf(map) : (early = early || { p: planOf(map), tiles: map.tiles.slice() }).p;
      if (!textures(next, !plan)) return false;
      early = null;
      if (plan) { // (a wall broken open, a ground changed by a move: only the pieces near it)
        next.seed = plan.seed;
        for (let i = 0; i < next.low.length; i++) if (map.tiles[i] !== was[i]) stale(i % map.cols, Math.floor(i / map.cols));
        (map.decals || []).slice(marks).forEach((d) => stale(Math.floor(d.x / T), Math.floor(d.y / T)));
      }
      plan = next; onto = g; if (AQUA) AQUA.of(plan); job = null; was = map.tiles.slice(); marks = (map.decals || []).length;
      if (!SOFT.has(map)) SOFT.set(map, { tide, tideSoon, tideGone, sea, stats, aqua: AQUA, water: () => waterOf(plan), hill: calm ? (pic, q) => softHill(pic, { ...q, tex, seed: plan.seed, canvas, palette: nearest }) : null });
      if (map.high && !SOFT.has(map.high)) SOFT.set(map.high, SOFT.get(map)); // (the hills' drawer knows the hills alone)
      return true;
    } catch (e) { broken = true; console.warn("soft ground:", e); return false; } // (the ground as it always was, never a black arena)
  }
  const AQUA = water ? waterLayer({ ...water, map, BM, want, tex, canvas, layer, plan: () => plan }) : null; // (prototype adv_new_water)
  /** The plan anew after a change of the map, a little at a time: until it is worked out the old one stays in force. */
  let redo = null, again = false; // (`again`: it changed once more meanwhile. This plan is finished first: a sea drawing back changes it many times in a row)
  function* redoing() {
    const tiles = map.tiles.slice(), next = yield* planning({ ...map, tiles, under: map.under ? map.under.slice() : map.under }, BM, calm);
    while (!textures(next, HURRY_MS)) yield false; yield true;
    if (AQUA) { yield* waters(next); yield true; AQUA.early(next); yield true; }
    next.seed = plan.seed; next.map = map;
    for (let i = 0; i < next.low.length; i++) if (tiles[i] !== was[i]) stale(i % map.cols, Math.floor(i / map.cols));
    (map.decals || []).slice(marks).forEach((d) => stale(Math.floor(d.x / T), Math.floor(d.y / T)));
    plan = next; if (AQUA) AQUA.of(plan); job = null; was = tiles; marks = (map.decals || []).length;
  }
  /** Some ms of it; true when the new plan is in. */
  function replan() {
    const t0 = performance.now();
    try { for (;;) { const r = redo.next(); if (r.done) { redo = again ? redoing() : null; again = false; return true; } if (r.value === false || performance.now() - t0 >= HURRY_MS) return false; } } catch (e) { redo = null; broken = true; console.warn("soft ground:", e); return false; }
  }
  let asked = null, early = null, was = null, job = null; // (`job`: the piece being laid step by step)
  /** The pieces round tile (x, y) are out of date: they stay up until the new ones are laid. */
  function stale(x, y) { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const px = Math.floor(((x + i) * T) / PIECE), py = Math.floor(((y + j) * T) / PIECE); if (px >= 0 && py >= 0 && px < across && py < down) { const p = pieces[py * across + px]; if (p) { p.old = true; p.next = null; } } } }
  function surface() { if (!scratch) { scratch = canvas(PIECE, PIECE); sg = scratch.getContext("2d", { willReadFrequently: true }); sg.imageSmoothingEnabled = false; } return sg; }
  /** One piece's strips of moving ground: a row of cells as one strip, its four frames one under another. */
  function stripsOf(p, g, w, h) {
    const cells = movingCells(p, g, w, h); if (!cells) return null;
    const cw = Math.ceil(w / T), rows = [];
    for (let y = 0; y < Math.ceil(h / T); y++) { let a = -1, b = -1; for (let x = 0; x < cw; x++) if (cells[y * cw + x]) { if (a < 0) a = x; b = x; } if (a >= 0) rows.push({ y, a, n: b - a + 1 }); }
    const c = canvas(w, rows.length * T * FRAMES); stats.bytes += c.width * c.height * 4;
    return { c, rows };
  }
  function addFrame(m, from, f) { const g = m.c.getContext("2d"); m.rows.forEach((r, k) => g.drawImage(from, r.a * T, r.y * T, r.n * T, T, r.a * T, (f * m.rows.length + k) * T, r.n * T, T)); }
  /** One piece, a step at a time (rows of the ground, each frame, the water): so a slow phone never stops for a whole one. */
  function* laying(k) {
    const x0 = (k % across) * PIECE, y0 = Math.floor(k / across) * PIECE, w = Math.min(PIECE, W - x0), h = Math.min(PIECE, H - y0), p = plan;
    const S = w + 2 * EDGE, all = h + 2 * EDGE, aqua = AQUA && AQUA.piece(p, x0, y0, w, h), g = { low: new Uint8Array(S * all), over: new Uint8Array(S * all) };
    for (let y = 0; y < all; y += ROWS) { const part = grounds(p, x0 - EDGE, y0 - EDGE + y, S, Math.min(ROWS, all - y)); g.low.set(part.low, y * S); g.over.set(part.over, y * S); yield; }
    const bands = []; for (let y = 0; y < h; y += ROWS) { const n = Math.min(ROWS, h - y); bands.push({ y, n, g: { low: g.low.subarray(y * S, (y + n + 2 * EDGE) * S), over: g.over.subarray(y * S, (y + n + 2 * EDGE) * S) } }); }
    const out = new Uint8ClampedArray(w * h * 4), built = [], later = [];
    for (let cy = y0 / T; cy <= Math.ceil((y0 + h) / T); cy++) for (let cx = x0 / T; cx <= Math.ceil((x0 + w) / T); cx++) {
      const ls = p.kept(cx, cy); if (!ls.length) continue;
      const m = ls.findIndex((l) => BM.SHEETS[l.terrain] && BM.SHEETS[l.terrain].anim), x = cx * T - T / 2, y = cy * T - T / 2; // (built things that move, a fountain, the spikes: each frame, as ever)
      for (const l of m < 0 ? ls : ls.slice(0, m)) built.push([l, x, y]);
      if (m >= 0) later.push({ x, y, layers: ls.slice(m) });
    }
    yield;
    const veil = veilOver(p, x0, y0, w, h), vg = veil && canvas(w, h).getContext("2d");
    if (veil) yield;
    const frame = function* (f) {
      for (const b of bands) { paint(p, tex, x0, y0 + b.y, w, b.n, f, out.subarray(b.y * w * 4, (b.y + b.n) * w * 4), b.g, f > 0); yield; }
      if (!f && p.laid && map.rooms) { dressRooms(p, g, S, x0, y0, w, h, out); yield; }
      const s = surface();
      if (aqua && !f) aqua.land(out); s.setTransform(1, 0, 0, 1, 0, 0); s.putImageData(new ImageData(out, w, h), 0, 0); s.setTransform(1, 0, 0, 1, -x0, -y0);
      for (const [l, x, y] of built) layer(s, l, x, y, 0);
      if (aqua && !f) aqua.floors(s);
      if (p.laid) { // (sand blown over a paved floor)
        let im = null; const P = patches(p.seed, x0, y0, w, h);
        driftOver(p, x0, y0, w, h, (id, X, Y) => { const t = tex[id]; if (!t) return null; const q = texel(t, p.seed, X, Y, 0, P), d = t.img.data; return (d[q] << 16) | (d[q + 1] << 8) | d[q + 2]; }, (X, Y, c) => {
          if (!im) im = s.getImageData(0, 0, w, h); const o = ((Y - y0) * w + X - x0) * 4, d = im.data;
          if (c === null) { const k = nearest(d[o] * 0.62, d[o + 1] * 0.6, d[o + 2] * 0.68); d[o] = k >> 16; d[o + 1] = (k >> 8) & 255; d[o + 2] = k & 255; } else { d[o] = c >> 16; d[o + 1] = (c >> 8) & 255; d[o + 2] = c & 255; }
        });
        if (im) s.putImageData(im, 0, 0);
      }
      if (p.gems) for (const q of gemsOn(p, x0, y0, w, h)) { gemLight(p, q, (x, y, c) => { if (p.low[clampTo(y >> 4, p.rows) * p.cols + clampTo(x >> 4, p.cols)] === 255) return; s.fillStyle = c; s.fillRect(x, y, 1, 1); }); if (q.n >= 0) { const im = want(GEMS[q.n]); s.drawImage(im, q.x - (im.width >> 1), q.y - im.height); } }
      if (p.decks) DECKS.draw(s, p.decks, { x: x0, y: y0, w, h });
      if (veil) { vg.putImageData(new ImageData(veil, w, h), 0, 0); s.drawImage(vg.canvas, 0, 0, w, h, x0, y0, w, h); }
      decals(s, x0, y0, w, h); reedsOn(s, p, x0, y0, w, h);
      return scratch;
    };
    // (the scratch canvas is one for all pieces: from its first stroke to its copy nothing else is laid, frame() yields only before it)
    const st = stripsOf(p, g, w, h), still = own ? pool.pop() || canvas(PIECE, PIECE) : canvas(w, h), sc = still.getContext("2d");
    for (let f = 0; f < (st ? FRAMES : 1); f++) { const from = yield* frame(f); if (!f) { sc.globalCompositeOperation = "copy"; sc.drawImage(from, 0, 0, w, h, 0, 0, w, h); } if (st) addFrame(st, from, f); yield; }
    let wet = null; if (aqua) { aqua.cover(built, (c, ...q) => { if (p.decks) DECKS.draw(c, p.decks, { x: x0, y: y0, w, h }); decals(c, ...q); reedsOn(c, p, x0, y0, w, h); }); yield; wet = yield* aqua.first(); }
    stats.pieces++;
    return { x0, y0, w, h, later, moving: st, wet, still, shine: shining(p, g, S, x0, y0, w, h) };
  }
  /** Runs a piece's steps: all of them (`ms` 0), or for so many ms. The piece when it is laid, else null. */
  function run(it, ms) {
    const from = performance.now(); let r, t0 = from;
    do { r = it.next(); const t = performance.now(), took = t - t0; stats.ms += took; stats.worst = Math.max(stats.worst, took); t0 = t; } while (!r.done && (!ms || t0 - from < ms));
    return r.done ? r.value : null;
  }
  /** A laid piece takes its place (all at once: the ground and its moving water change together). */
  function place(k, p) {
    const was = pieces[k]; if (was) gone(was); pieces[k] = p;
    if (!own) { onto.drawImage(p.still, p.x0, p.y0); p.still = null; }
  }
  const pool = [];
  function gone(p) { if (p.still && own && pool.length < 6) pool.push(p.still); p.still = null; if (p.moving) stats.bytes -= p.moving.c.width * p.moving.c.height * 4; }
  const seen = (p, v) => p.x0 < v.x + v.w && p.y0 < v.y + v.h && p.x0 + p.w > v.x && p.y0 + p.h > v.y;
  /** The numbers of the pieces the window `v` touches, and `by` px round it. */
  function inside(v, by = 0) {
    const a0 = Math.max(0, Math.floor((v.x - by) / PIECE)), a1 = Math.min(across - 1, Math.floor((v.x + v.w + by) / PIECE)), b0 = Math.max(0, Math.floor((v.y - by) / PIECE)), b1 = Math.min(down - 1, Math.floor((v.y + v.h + by) / PIECE)), out = [];
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) out.push(b * across + a);
    return out;
  }
  /** Whether all the window shows is laid. */
  const whole = (v) => !!plan && inside(v).every((k) => pieces[k]);
  let from = null; const way = { x: 0, y: 0 }; // (where the window was, and which way it has been going)
  /** How many ms a frame for the ground round the window: more, up to HURRY_MS, when the window is about to reach some that isn't laid. */
  function pace(v, ring) {
    const sx = Math.abs(way.x), sy = Math.abs(way.y); if (sx + sy <= 0.1) return REST_MS;
    let n = 0, frames = 1e9;
    for (const k of ring) {
      const p = pieces[k]; if (p && !p.old) continue; const x = (k % across) * PIECE, y = Math.floor(k / across) * PIECE;
      const gx = way.x > 0 ? x - v.x - v.w : v.x - x - PIECE, gy = way.y > 0 ? y - v.y - v.h : v.y - y - PIECE, t = Math.max(gx > 0 ? gx / Math.max(sx, 0.01) : 0, gy > 0 ? gy / Math.max(sy, 0.01) : 0); // (frames until it shows, the way it goes now)
      if (t < 240) { n++; frames = Math.min(frames, t); }
    }
    return n ? Math.max(STEP_MS, Math.min(HURRY_MS, (n * (stats.pieces ? stats.ms / stats.pieces : 12)) / Math.max(1, frames))) : STEP_MS;
  }
  /**
   * Lays what the window shows, then what lies just round it, the side it moves towards first; the rest of the map waits
   * until somebody goes there, and what is far behind is given back. A few ms a frame. `patient`: the arena is not on
   * screen yet, so what the window shows is laid in short turns too, and nothing stands still for it. `next`: the windows
   * somewhere else that the player will be taken to (a boss's own room), made ready while there is nothing nearer to do. True when a change of the map has just been taken in.
   */
  function step(v, patient = false, next = null) {
    if (!plan) return false;
    const t0 = performance.now(), anew = !!redo && !(AQUA && AQUA.cover.holds(performance.now())) && replan(), busy = !!redo || anew; if (broken) return false;
    lay(v, patient, next, busy); if (AQUA) AQUA.took(performance.now() - t0); return anew;
  }
  function lay(v, patient, next, busy) {
    const hop = !!from && Math.abs(v.x - from.x) + Math.abs(v.y - from.y) > 64; // (there all at once: nobody is to see its ground change)
    const now = inside(v), miss = now.filter((k) => !pieces[k] || (hop && pieces[k].old));
    if (from) { way.x += (v.x - from.x - way.x) * 0.1; way.y += (v.y - from.y - way.y) * 0.1; } from = { x: v.x, y: v.y };
    const go = (k, ms) => { if (!job || job.k !== k) job = { k, it: laying(k) }; const p = run(job.it, ms); if (p) job = null; return p; };
    if (miss.length) {
      if (!patient) { if (job && miss.includes(job.k)) place(job.k, go(job.k, 0)); for (const k of miss) if (!pieces[k] || pieces[k].old) { place(k, go(k, 0)); stats.late++; } return; }
      const t0 = performance.now(); for (const k of job && miss.includes(job.k) ? [job.k, ...miss.filter((q) => q !== job.k)] : miss) { const left = START_MS - (performance.now() - t0); if (left <= 0) return; const p = go(k, left); if (p) place(k, p); }
      return;
    }
    if (busy) return;
    const old = now.filter((k) => pieces[k].old); // (changed ground in the window: laid beside it, then all of it shows at once)
    if (old.length) {
      const k = old.find((q) => !pieces[q].next); if (k !== undefined) { const p = go(k, AQUA && AQUA.late() ? HURRY_MS : CHANGE_MS); if (p) pieces[k].next = p; }
      if (AQUA && AQUA.cover.opening()) { if (k !== undefined && pieces[k].next) place(k, pieces[k].next); } // (the sea hides it still)
      else if (old.every((q) => pieces[q].next)) for (const q of old) place(q, pieces[q].next);
      return;
    }
    if (AQUA && AQUA.more(now.map((k) => pieces[k]).filter((p) => p.wet), v)) return;
    if (AQUA && AQUA.cover.opening()) { const e = AQUA.cover.list().find((q) => { const p = pieces[q.b * across + q.a]; return !p || p.old; }); if (e) { const k = e.b * across + e.a, p = go(k, SEA_MS); if (p) place(k, p); return; } } // (the way that is about to lie bare, from its near end on)
    const cx = v.x + v.w / 2 + way.x * 60, cy = v.y + v.h / 2 + way.y * 60, far = (k) => Math.max(Math.abs((k % across + 0.5) * PIECE - cx) - v.w / 2, Math.abs((Math.floor(k / across) + 0.5) * PIECE - cy) - v.h / 2);
    const ring = inside(v, AHEAD); let best = job && ring.includes(job.k) ? job.k : -1;
    if (best < 0) { let bd = 1e9; for (const k of ring) { const p = pieces[k]; if (p && !p.old) continue; const d = far(k); if (d < bd) { bd = d; best = k; } } }
    if (best >= 0) { const p = go(best, pace(v, ring)); if (p) place(best, p); return; }
    const then = next ? [...new Set(next.flatMap((q) => inside(q, 16)))] : []; // (where one is taken next)
    if (next) { const k = job && then.includes(job.k) ? job.k : then.find((q) => !pieces[q] || pieces[q].old); if (k !== undefined) { const p = go(k, next[0].soon ? HURRY_MS : REST_MS); if (p) place(k, p); return; } }
    if (own) { // (what is far behind)
      let n = 0, worst = -1, wd = 0; for (let k = 0; k < pieces.length; k++) if (pieces[k]) { n++; const d = far(k); if (d > wd && !ring.includes(k) && !then.includes(k)) { wd = d; worst = k; } }
      if (n > KEEP && worst >= 0) { gone(pieces[worst]); pieces[worst] = null; stats.dropped++; }
    }
  }
  /** The ground itself in the window `v` (`own`: the pieces keep their own pictures; else they were laid onto paint()'s). */
  function draw(ctx, v) { for (const p of pieces) if (p && p.still && seen(p, v)) ctx.drawImage(p.still, 0, 0, p.w, p.h, p.x0, p.y0, p.w, p.h); }
  /** What the new water shows of the pieces in view. */
  const wets = (v) => pieces.filter((p) => p && p.wet && seen(p, v)).map((p) => p.wet);
  function strip(ctx, m, x0, y0, f, v) { m.rows.forEach((r, k) => { const y = y0 + r.y * T; if (y < v.y + v.h && y + T > v.y) ctx.drawImage(m.c, r.a * T, (f * m.rows.length + k) * T, r.n * T, T, x0 + r.a * T, y, r.n * T, T); }); }
  function moving(ctx, v, now) {
    const f = still() ? 0 : Math.floor(now / (AQUA ? HOT_MS : ANIM_MS)) % FRAMES; // (with the new water only lava and coals are left in the strips)
    for (const p of pieces) if (p && p.moving && seen(p, v)) strip(ctx, p.moving, p.x0, p.y0, f, v);
    const tick = still() ? 0 : Math.floor(now / 180) % 6; if (tick > 0 && tick < 4) for (const p of pieces) if (p && p.shine && seen(p, v)) { let pen = ""; for (const [x, y, c] of p.shine[tick - 1]) { if (c !== pen) ctx.fillStyle = pen = c; ctx.fillRect(x, y, 1, 1); } } // (the crystals' tips)
    if (AQUA) { AQUA.draw(ctx, wets(v), v, now); if (plan && plan.decks) DECKS.shadows(ctx, plan.decks, v, calm ? 0 : now); }
    for (const p of pieces) if (p && p.later.length && seen(p, v)) for (const m of p.later) for (const l of m.layers) layer(ctx, l, m.x, m.y, now);
  }
  function* tidePlan(tiles, under) { const wet = yield* planning({ ...map, tiles, under }, BM, calm); wet.seed = plan.seed; return textures(wet) ? wet : null; }
  /** The tide's next water, while its foam still runs (new water only): made ahead, a few ms a frame. */
  function tideGone(ctx, now, view) { if (AQUA && plan && !broken) AQUA.gone(ctx, now, view); }
  function tideSoon(low, now, view) { if (AQUA && plan && !broken) AQUA.soon(low, now, view, tidePlan); }
  /** The sea over a way that lies bare for a while (seacover.js); null: not this one's to draw. */
  function sea(ctx, w, now, view) {
    if (!AQUA || !plan || broken || !AQUA.world) return null;
    const i0 = w.path[0][0], fresh = !redo && was[i0] === map.tiles[i0];
    return AQUA.cover.draw(ctx, w, now, view, tidePlan, (k, a, b) => { const p = pieces[b * across + a]; return fresh && (!p || !p.old); });
  }
  /** Lantern bay's tide in the same hand (advhazards-draw.js tide): the low tiles as shallow water, its edge as any other
   * shore's; before it comes in, only the foam line. False: not this one's to draw. */
  function tide(ctx, t, now, alpha, water, view) {
    if (!plan || broken) return false;
    if (AQUA) return AQUA.tide(ctx, t, now, alpha, water, view, tidePlan);
    if (!tex.shallows) return false;
    let q = tides.get(t.low);
    if (!q) {
      if (tides.size > 3) tides = new Map();
      const tiles = map.tiles.slice(), under = map.under ? map.under.slice() : null;
      for (const i of t.low) { tiles[i] = "shallows"; if (under) under[i] = null; }
      const wet = planOf({ ...map, tiles, under }); wet.seed = plan.seed;
      if (!textures(wet)) return false;
      const at = new Set(); for (const i of t.low) for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = Math.floor(((i % map.cols) * T + 8 + dx * 16) / PIECE), y = Math.floor((Math.floor(i / map.cols) * T + 8 + dy * 16) / PIECE); if (x >= 0 && y >= 0 && x < across && y < down) at.add(y * across + x); }
      tides.set(t.low, (q = { wet, at: [...at], got: new Map() }));
    }
    const v = Number.isFinite(view.x0) ? { x: view.x0, y: view.y0, w: view.x1 - view.x0, h: view.y1 - view.y0 } : { x: 0, y: 0, w: W, h: H }, f = Math.floor(now / ANIM_MS) % FRAMES;
    ctx.save(); ctx.globalAlpha = alpha;
    for (const k of q.at) {
      const x0 = (k % across) * PIECE, y0 = Math.floor(k / across) * PIECE; if (!seen({ x0, y0, w: PIECE, h: PIECE }, v)) continue;
      if (!q.got.has(k)) q.got.set(k, flood(q.wet, x0, y0));
      const p = q.got.get(k), m = water ? p.water : p.foam;
      if (m) strip(ctx, m, x0, y0, f, v);
    }
    ctx.restore();
    return true;
  }
  function flood(wet, x0, y0) {
    const w = Math.min(PIECE, W - x0), h = Math.min(PIECE, H - y0), s = surface(), g = grounds(wet, x0 - EDGE, y0 - EDGE, w + 2 * EDGE, h + 2 * EDGE), dry = grounds(plan, x0 - EDGE, y0 - EDGE, w + 2 * EDGE, h + 2 * EDGE);
    const out = new Uint8ClampedArray(w * h * 4), S = w + 2 * EDGE, sea = (p, id) => p.fam[id] === "water", inW = (i) => sea(wet, g.low[i]), inD = (i) => sea(plan, dry.low[i]);
    const make = (foam) => { const st = stripsOf(wet, g, w, h); for (let f = 0; st && f < FRAMES; f++) {
      paint(wet, tex, x0, y0, w, h, f, out, g, f > 0); const shown = new Uint8ClampedArray(out);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y + EDGE) * S + x + EDGE, o = (y * w + x) * 4; let rim = 9;
        if (inW(i) && !inD(i)) for (let d = 1; d <= 3 && rim > 8; d++) if (!inW(i + d) || !inW(i - d) || !inW(i + d * S) || !inW(i - d * S)) rim = d;
        if (foam) { if (rim > 2 || (rim === 2 && (hash(wet.seed + 55, (x0 + x + f) >> 1, (y0 + y) >> 1) & 1))) shown[o + 3] = 0; else { shown[o] = shown[o + 1] = shown[o + 2] = 255; } }
        else if (!inW(i) || inD(i)) shown[o + 3] = 0; // (what is dry, or water already, stays as it is)
      }
      s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, PIECE, PIECE); s.putImageData(new ImageData(shown, w, h), 0, 0);
      addFrame(st, scratch, f);
    } return st; };
    return { water: make(false), foam: make(true) };
  }
  /** How light the ground is at a spot (0 to 255), -1 on water or a floor. */
  function groundAt(x, y) { const X = Math.round(x), Y = Math.round(y); if (!plan || X < 0 || Y < 0 || X >= W || Y >= H || !natural(map.tiles[(Y >> 4) * map.cols + (X >> 4)])) return -1; const k = lows(plan, X, Y, 1, 1)[0], t = k && plan.fam[k] !== "water" && tex[plan.ids[k]]; return t ? lum(t.flat) / 10 : -1; }
  /** What colour a tile has on the small map ("#rrggbb"), or null for the one it always had. */
  function mini(id) {
    const wet = AQUA && famOf(id) === "water" ? AQUA.mini(id, BM.TERRAIN[realOf(id)].walk === false) : null, t = large(id) && tex[id], c = wet != null ? wet : t ? t.flat : -1;
    return c < 0 ? null : `#${c.toString(16).padStart(6, "0")}`;
  }
  /** Adventure's things drawn over new water: what wades, what the moon must not shine through (softwater.js); else as ever. */
  const means = new Map(), rgbOf = (c) => [c >> 16, (c >> 8) & 255, c & 255];
  /** The colour of the ground at a spot (clearview.js), from its tile: the hill's top, the soft ground, water, or a floor's own picture; null: none. */
  function groundOf(x, y) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T); if (!plan || tx < 0 || ty < 0 || tx >= map.cols || ty >= map.rows) return null;
    const i = ty * map.cols + tx, k = plan.over[i] && plan.fam[plan.over[i]] !== "veil" ? plan.over[i] : plan.low[i], up = map.high && map.high.level[i] && HILL_TOP[map.high.set], id = up || (k === 255 || !k || (plan.decks && map.tiles[i] === "bridge") ? map.tiles[i] : plan.ids[k]), key = !up && plan.over[i] && plan.fam[plan.over[i]] === "veil" ? `${id}~` : id;
    if (!means.has(key)) {
      const wet = famOf(id) === "water", t = tex[id], sh = BM.SHEETS[id]; let c = null;
      if (wet && AQUA) { const m = AQUA.mini(id, BM.TERRAIN[realOf(id)].walk === false); c = m == null ? null : rgbOf(m); } else if (t && t.flat !== undefined) c = rgbOf(t.flat);
      else if (sh) { const im = want(sh.fill); if (!im) return null; c = rgbOf(texture(id, { fill: data(im) }).flat); }
      if (c && key !== id) c = [c[0] * 0.5, c[1] * 0.62, c[2] * 0.68];
      if (c) c.wet = wet; means.set(key, c);
    }
    return means.get(key);
  }
  const pale = calm ? paleShadows({ canvas, groundAt }) : null, under = calm ? standOut({ canvas, groundOf, light, pale }) : null, inGrass = (ctx, v, th, draw) => { // (whoever walks: the player's, foes, helpers, bosses; not what flies, leaps or lies)
    const o = th.k === 2 ? v[th.o] : th.k === 8 || th.k === 10 ? th.o : null; if (!hideLegs || !o || o.air || o.under || o.thrown || o.fly || o.hop || o.hidden || o.mount) return draw();
    return hideLegs(ctx, o.x, o.y, th.k === 10 ? (o.size || 32) * 0.6 : v.raid && th.o === "foe" ? 48 : 24, draw);
  }, things = (ctx, v, list, one, now, view) => { const each = under ? (th) => inGrass(ctx, v, th, () => under(ctx, v, th, one, now)) : one; if (AQUA && plan) AQUA.things(ctx, v, list, each, now, view); else list.forEach((th) => each(th)); }, glow = (ctx, share) => { if (AQUA && plan) AQUA.glow(ctx, share); };
  return { paint: paintAll, files, /** The pictures whose pixels are read: nobody draws them again. */ spent: () => [...spent], clear: calm, step, whole, draw, moving, stats, things, glow, mini, /** Draws a creature with its feet at (x, y), and the tall grass before its legs. */ legs: hideLegs, aqua: AQUA, get on() { return !!plan && !broken; }, get failed() { return broken; }, get waiting() { return !plan && !broken && ready(); } };
}
