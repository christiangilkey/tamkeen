// How two grounds meet on a battle map: the rule table and the blend, for every map that draws its ground through
// battlemap.drawCorners (battles, Adventure, the habitat, the pond, the farm). The areas team's file.
//
// The dual grid draws each ground in a cell with the corners it holds, its outline rounded off; under them all lies
// the map's base ground. Where two grounds each lying straight on the base meet (wet sand by a rock pool, mud by grass,
// dirt by mud), neither covers the gap between their rounded edges, so the base showed through as a thin line of sand
// (or grass) that belongs to neither: the owner, 2026-12-12, "a helper system which makes things blend normally via
// their proximity". The rule: in each cell, the lowest natural ground there (the first drawn after the base) runs under
// the other natural grounds in the cell: it is drawn with every corner any of them holds, its own rounded edge tile
// where the base really is at a corner (so the base shows only at its own tiles: a real beach stays) and its fill where
// none is. The others keep their own outlines over it. Drawing only: where creatures walk and what each tile is never
// change. The lowest is the background ground (land before water, sand before grass before mud), so water never
// spreads and no ground swells into another's shape; the fill follows the grounds' outline, not the cell's square.
//
// A pair rule (PAIRS) can name another ground to run under its partner (a spring in a pool lies in the pool's water,
// not on the grass), with what lies under that ground in its own stack. Built grounds (walls, floors, fences, bridges),
// see-through overlays (tall grass, flowers, shadow) and the high ground (its cliff face) never run under anything.
//
// Where a natural ground meets something solid (SOLID: a cliff, a wall, a floor), it runs on under it, so it reaches
// the solid ground's own edge: the base used to show as a ring of sand round a rock in the sea, a line of grass inside
// a house's walls, a strip of floor between a pool and the wall it lies against (the owner, 2026-12-18).
//
// battlemap.drawCorners calls joinCell(map, out, chains) last; `chains` its four corners' stacks, bottom to top.
// tests/js/groundjoin.test.mjs: every ground has a KIND (a new ground without one fails), every PAIRS entry names
// real grounds, and no map shows its base between two grounds.

/** Every ground's kind. ground: natural, rounded, may run under others. built: square-edged, meets square. overlay:
 * see-through, drawn over what is under it (filling a cell with it would veil or tuft the whole cell). raised: a
 * ground with a face (the high ground's cliff), which must keep its own outline. */
export const KIND = {
  // natural grounds
  grass: "ground", dirt: "ground", sand: "ground", snow: "ground", ash: "ground", cave_floor: "ground", forest_floor: "ground",
  mud: "ground", ice: "ground", moss_grass: "ground", roots: "ground", cobbles: "ground", coals: "ground", lava: "ground",
  shallows: "ground", deep_water: "ground", spring: "ground", river_stones: "ground", falls_pool: "ground",
  current_s: "ground", current_e: "ground",
  // the Adventure areas' own grounds (advareas GROUND, added through battlemap.addGround once drawn)
  wet_sand: "ground", shingle: "ground", rock_pool: "ground", kelp_bed: "ground", cooled_crust: "ground", mineral_pool: "ground",
  peat: "ground", tarn_shallows: "ground", still_pool: "ground", marsh: "ground", black_water: "ground", black_shallows: "ground", flooded_floor: "ground",
  broken_flags: "ground", rubble: "ground", scorched_floor: "ground", parchment_floor: "ground", ink_pool: "ground",
  packed_earth: "ground", worn_steps: "ground", drain_grate: "ground", rails: "overlay", cave_floor_low: "ground",
  // (the starting areas' own grounds, prototype adv_starts: each meets the others as the ground it is drawn as)
  bare_ground: "ground",
  // (Cíbola, the canyon: red earth is its background; rock, sand and the river bed lie on it; the flagstones are built)
  red_earth: "ground", red_earth_pale: "ground", slickrock: "ground", red_sand: "ground", river_bed: "ground", thin_stream: "ground", seep_pool: "ground", red_cave_floor: "ground",
  court_flags: "built", temple_floor: "built", temple_wall: "built", red_cave_wall: "built",
  heather: "overlay", crystal_floor: "overlay", glow_moss: "overlay", reed_bed: "overlay",
  dungeon_lower_floor: "built",
  boardwalk: "built", boardwalk_v: "built", snow_fence: "built", timber_floor: "built", ink_boards: "built", shelf_wall: "built",
  slate_shelf: "raised", ore_rock: "raised",
  // built
  wall: "built", fort_wall: "built", dungeon_wall: "built", house_wall: "built", hall_wall: "built", cracked_wall: "built",
  fence: "built", bridge: "built", bridge_v: "built", wood_floor: "built", stone_floor: "built", carpet: "built",
  farmland: "built", wheat: "built", fountain: "built", spikes: "built",
  // see-through, over what lies under
  tall_grass: "overlay", flowers: "overlay", shadow: "overlay", crystals: "overlay",
  // with a face
  high: "raised",
};

/** The grounds nothing shows through, which natural grounds run on under where they meet. Not a fence, a bridge, a
 * fountain, spikes or a field: what lies round those is seen through them. */
export const SOLID = new Set([...Object.keys(KIND).filter((id) => KIND[id] === "raised"),
  "wall", "fort_wall", "dungeon_wall", "house_wall", "hall_wall", "cracked_wall", "shelf_wall",
  "wood_floor", "stone_floor", "carpet", "timber_floor", "ink_boards", "dungeon_lower_floor", "boardwalk", "court_flags", "temple_floor", "temple_wall", "red_cave_wall"]);

/** Which natural ground is the background, first to last: where two meet, the earlier runs under the later (the
 * later is the patch lying on it: a pool in the sand, a rock in the pool, mud in the grass). Every natural ground has
 * a place here (the test fails on one without). */
export const BACK = [
  "cave_floor", "cave_floor_low", "ash", "scorched_floor", "snow", "sand", "wet_sand", "parchment_floor", "dirt", "bare_ground", "red_earth", "red_earth_pale", "red_cave_floor", "slickrock", "red_sand", "packed_earth", "cooled_crust", "rubble",
  "grass", "moss_grass", "forest_floor", "roots", "mud", "peat", "marsh", "ink_pool",
  "shallows", "tarn_shallows", "still_pool", "flooded_floor", "black_shallows", "rock_pool", "kelp_bed", "falls_pool", "current_s", "current_e",
  "deep_water", "black_water", "spring", "mineral_pool", "ice", "river_stones", "shingle", "river_bed", "thin_stream", "seep_pool",
  "cobbles", "broken_flags", "worn_steps", "drain_grate", "coals", "lava",
];
const BACK_AT = Object.fromEntries(BACK.map((id, k) => [id, k]));

/** Pairs that meet in a special way, keyed "a|b" (sorted). `under`: which of the two runs under the other when both
 * are in a cell (in place of "most corners"). */
export const PAIRS = {
  "deep_water|spring": { under: "deep_water" }, // (a spring in a pool: the pool's water round it, not the grass)
  "shallows|spring": { under: "shallows" },
  "ash|cobbles": { under: "cobbles" }, // (the Old fort's scorched patches lie on its cobbled yard, rounded; not the yard on ash)
  "broken_flags|scorched_floor": { under: "broken_flags" }, // (and with its own grounds drawn)
};
const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const kindOf = (id, map) => KIND[id] || (map && map.groundKinds && map.groundKinds[id]) || null;

/**
 * The blend for one cell: `layers` what drawCorners would draw there (bottom to top, { terrain, mask, fill }),
 * `chains` the four corners' stacks (bottom to top, the base first). Returns the layers to draw (a new list, the same
 * order; the same list where nothing changes).
 */
export function joinCell(map, layers, chains, base = map.base) {
  if (!layers || layers.length < 3) return layers;
  const natural = (l) => l.terrain !== base && kindOf(l.terrain, map) === "ground" && BACK_AT[l.terrain] != null;
  const solid = (l) => l.terrain !== base && SOLID.has(l.terrain);
  const naturals = layers.filter(natural).length;
  if (!naturals || (naturals < 2 && !layers.some(solid))) return layers;
  let out = layers.map((l) => ({ ...l }));
  const of = (id) => out.find((l) => l.terrain === id);
  // which of two runs under the other: a pair rule's, else the earlier in BACK
  const under = (a, b) => { const p = PAIRS[pairKey(a, b)]; return p && (p.under === a || p.under === b) ? p.under : BACK_AT[a] <= BACK_AT[b] ? a : b; };
  // the natural grounds drawn background first, each run of them between other layers sorted on its own (never past a
  // wall, a floor, a fountain or an overlay); not where a corner's own stack says otherwise (deep water on shallows
  // agrees; a painted patch that doesn't keeps its order)
  for (let s0 = 0; s0 < out.length; s0++) {
    if (!natural(out[s0])) continue;
    let s1 = s0;
    while (s1 + 1 < out.length && natural(out[s1 + 1])) s1++;
    if (s1 > s0) {
      const want = out.slice(s0, s1 + 1).sort((x, y) => (under(x.terrain, y.terrain) === x.terrain ? -1 : 1));
      const at = (id) => want.findIndex((l) => l.terrain === id);
      const agrees = (chains || []).every((c) => { const ids = c.filter((id) => at(id) >= 0); return ids.every((id, k) => k === 0 || at(ids[k - 1]) < at(id)); });
      if (agrees) out.splice(s0, want.length, ...want);
    }
    s0 = s1;
  }
  // along each side of the cell, two different grounds at its two corners: the one that runs under (above) takes both
  // corners. Decided by those two alone, so the cell across that side makes the same choice: one colour all along the
  // gap, no step where two cells meet. (Where a corner's stack keeps the other drawn first, that one takes them: a
  // ground drawn later would cover the other.)
  const pos = (id) => out.findIndex((l) => l.terrain === id);
  const tops = (chains || []).map((c) => { for (let k = c.length - 1; k >= 0; k--) if (natural({ terrain: c[k] })) return c[k]; return null; });
  if (tops.length === 4) for (const [i, j] of [[0, 1], [2, 3], [0, 2], [1, 3]]) {
    const a = tops[i], b = tops[j];
    if (!a || !b || a === b) continue;
    let low = under(a, b);
    const high = low === a ? b : a;
    if (pos(low) < 0 || pos(high) < 0) continue;
    if (pos(low) > pos(high)) low = high;
    of(low).mask |= (1 << i) | (1 << j);
  }
  // along a side from a natural ground to a solid one, the natural ground takes both corners: it runs on under the
  // cliff, wall or floor, which is drawn over it. (Also decided by the side's two corners alone.)
  const firm = (chains || []).map((c) => { for (let k = c.length - 1; k > 0; k--) { if (solid({ terrain: c[k] })) return c[k]; if (natural({ terrain: c[k] })) return null; } return null; });
  if (tops.length === 4) for (const [i, j] of [[0, 1], [2, 3], [0, 2], [1, 3]]) {
    if (!firm[i] === !firm[j]) continue;
    const wall = firm[i] || firm[j], ground = firm[i] ? tops[j] : tops[i];
    if (!ground || pos(ground) < 0 || pos(wall) < 0) continue;
    // a ground that lies on that same cliff somewhere on this map (lava running off it, a pond up on it) keeps its own
    // edge by it everywhere: else it would be over the cliff in one cell and under it in the next, a square step
    if (liesOn(map).has(ground + ">" + wall)) continue;
    // (a cave's pool painted over its crystals can come after the cliff: the cliff goes above it)
    if (pos(ground) > pos(wall)) { const at = pos(ground), [l] = out.splice(pos(wall), 1); out.splice(at, 0, l); }
    of(ground).mask |= (1 << i) | (1 << j);
  }
  // inside a cell where no corner is the base, the first natural ground drawn runs under all the others (only the
  // middle is left to show). Where the base is at a corner, its middle is the base's: left as it is.
  if (!chains || chains.length !== 4 || chains.some((c) => !c.length || c[c.length - 1] === base)) return out;
  const first = out.find((l) => l.terrain !== base);
  if (!first || !natural(first)) return out;
  for (const l of out) if (natural(l)) first.mask |= l.mask;
  return out;
}

/** Which grounds lie on which solid ones on this map ("lava>high"), from the tiles' own stacks; worked out once. */
const LIES = new WeakMap();
function liesOn(map) {
  if (!map.under) return NONE;
  let on = LIES.get(map.under);
  if (on) return on;
  LIES.set(map.under, (on = new Set()));
  Object.keys(map.under).forEach((i) => {
    const own = map.under[i];
    if (!own || !own.some((id) => SOLID.has(id))) return;
    const c = [...own, map.tiles[i]];
    c.forEach((id, k) => { if (SOLID.has(id)) for (const up of c.slice(k + 1)) if (!SOLID.has(up)) on.add(up + ">" + id); });
  });
  return on;
}
const NONE = new Set();

/** The grounds a map holds that have no kind (the test fails on any: a new ground must say how it meets others). */
export function unkinded(ids, map = null) {
  return [...new Set(ids)].filter((id) => !kindOf(id, map));
}
