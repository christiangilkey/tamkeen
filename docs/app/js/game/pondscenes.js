// The fishing spots as places in the village's own style (prototype "pond_rework"; the owner, 2026-11-30: "The fishing
// locations and backgrounds need a rework, and they also need to interact with the new lighting and weather systems ...
// they're still remnants of when we were making this a cyberpunk kind of app. Now it's supposed to be more fantasy
// themed"). What each spot is, with nothing that draws (pondscene-ui.js draws them; the tests run this without a browser).
//
// The owner's picks (decision pictures pond-rework-decision-*.png and pond-rework-r2-*.png, 2026-11-30): seen from
// above like the village, looking across the water at the far bank (2 A); the village's rain plus each spot's own
// weather (3 B); new names from the world (4 B); the cyberpunk-sounding fish and rod renamed (5 A); the sixth spot a
// crystal grotto ("I don't like the glyph pool idea"); Mistmere with many new mushrooms, only the blue caps glowing at
// night ("the rest shouldn't. It's too much"). Ember springs (round 3, decision 1 A: "the dark green-teal mineral
// spring"): no volcano ("it should just be like a crag of rocks as the background"), steam "from where the lava touches
// the water", and stone between the lava and anything wooden ("lava shouldn't be touching the wood on the dock").
//
// A spot is a small tile map (20 x 13 tiles of 16 px, drawn 8 px up so its seventh row ends on the waterline, y 104)
// laid with the battle terrain's own tiles, the game's props standing on it, and the new hand-made pieces of
// game-art/fish/pond/ (game/art-src/fish/pond/plans/pond_props.py). The dock (0, 76), the waterline and where the fish
// swim (x 104-306, y 124-170) are where they always were.

import { feature } from "../prototype.js";
import { FISH, PONDS, RODS } from "./fishdata.js";
import { rainSpell, rainyOn } from "./daylight.js";

export const SPOT_W = 320, SPOT_H = 180, SPOT_COLS = 20, SPOT_ROWS = 13;
/** The map is drawn this much higher than its tiles say (row 0 shows its lower half). */
export const SPOT_LIFT = 8;
export const reworkOn = () => feature("pond_rework");

/** A row's letters -> terrain ids (battlemap.js TERRAIN). */
export const SPOT_TILES = {
  g: "grass", f: "forest_floor", t: "tall_grass", w: "deep_water", s: "shallows", h: "high", c: "cave_floor", n: "sand",
  d: "dirt", x: "crystals", F: "flowers", D: "dungeon_wall", z: "stone_floor", a: "ash", o: "coals", l: "lava",
};

const T = "battle/terrain/prop_", N = "fish/pond/";
/** A thing standing with the middle of its foot at (x, y), scene pixels. `fw`: one frame's width in a strip (`frame`:
 * which one); `crop`: [x0, y0, x1, y1] of the picture; `flip`: mirrored; `lit`: its second frame after dark (lamps and
 * windows lit); `anim`: {frames, ms} played in turn. */
const p = (art, x, y, o = {}) => ({ art: `${art}.png`, x, y, ...o });
const VIOLET = [150, 130, 255], BLUE = [110, 190, 255], PINK = [255, 120, 230], GEODE = [200, 120, 255], LAVA = [255, 132, 48];

export const SPOTS = {
  // Lantern bay: Lantern Cove's shore, its houses, lamps and lighthouse; mooring posts and lobster pots by the water.
  tide: {
    base: "grass",
    rows: ["gggggggggggggggggggg", "gggggggggggggggggggg", "ggggggggggdddggggggg", "ddddddddddddddddddgg", "ggggggggnnnnnnnggggg",
      "gggggnnnnnnnnnnnnngg", "ggnnnnnnnssssnnnnnnn", "wwwsssssssssssssswww", "wwwwwwwssssswwwwwwww", "wwwwwwwwwwwwwwwwwwww",
      "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww"],
    props: [p("cove/cottage", 24, 40, { fw: 56, lit: true }), p("cove/cottage", 80, 40, { fw: 56, lit: true }), p("cove/round_house", 150, 42, { fw: 44, lit: true }),
      p("cove/boathouse", 214, 62, { fw: 44, lit: true }), p(`${T}lamp_post`, 110, 58), p(`${T}lamp_post`, 184, 58), p("cove/fish_rack", 140, 84),
      p("cove/boat", 250, 98), p(`${T}barrel`, 100, 80), p(`${T}crate`, 84, 82), p(`${T}bush_flower`, 20, 60), p(`${T}tree_birch`, 10, 44),
      p("cove/lighthouse", 284, 126, { fw: 72, lit: true }), p(`${N}mooring_post`, 236, 112), p(`${N}mooring_post`, 100, 108),
      p(`${N}lobster_pot`, 196, 92), p(`${N}lobster_pot`, 180, 98, { flip: true })],
    lights: [[110, 16, 26, 0.55, 58], [184, 16, 26, 0.55, 58], [14, 26, 14, 0.5, 40], [70, 26, 14, 0.5, 40], [150, 30, 12, 0.45, 42],
      [214, 44, 12, 0.4, 62], [284, 14, 30, 0.8], [300, 86, 10, 0.45, 96]],
    water: ["#0a1d40", "#13396e", "#205b96", "#a2cee6"],
  },
  // Willow falls: the Wellspring Trail's waterfall and its stream, willows, lily pads and reeds.
  grove: {
    base: "grass",
    rows: ["hhhhhhhhhhhhhhhhhhhh", "hhhhhhhhhhhhhhhhhhhh", "ffgggggggsssgggggfff", "fffggggggsssggggFFff", "ggggFFgggsssgggggggg",
      "gggggggggsssgggttggg", "ggttgggssssssggggggg", "wwwsssssswwsssssswww", "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww",
      "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww"],
    flat: [p(`${N}lily_pads`, 150, 122, { crop: [0, 0, 16, 12] }), p(`${N}lily_pads`, 250, 118, { crop: [16, 0, 32, 12] }),
      p(`${N}lily_pads`, 96, 120, { crop: [32, 0, 48, 12] }), p(`${N}lily_pads`, 170, 70, { crop: [16, 0, 32, 12] }), p(`${N}lily_pads`, 276, 124, { crop: [0, 0, 16, 12] })],
    props: [p("cave/waterfall", 168, 46, { fw: 48, anim: { frames: 8, ms: 110 } }), p(`${T}tree_willow`, 100, 76), p(`${T}tree_tall`, 36, 60),
      p(`${T}tree_round`, 236, 62), p(`${T}tree_willow`, 290, 84, { flip: true }), p(`${T}tree`, 70, 44), p(`${T}tree_birch`, 262, 46),
      p(`${T}log_mossy`, 220, 92), p(`${T}mushroom`, 128, 92), p(`${T}stump_mossy`, 60, 92), p(`${T}bush_flower`, 204, 70),
      p(`${T}boulder_mossy`, 150, 98), p(`${T}boulder_mossy`, 196, 102), p(`${T}bush`, 312, 60),
      p(`${N}reeds`, 118, 112), p(`${N}reeds`, 222, 114, { flip: true }), p(`${N}reeds`, 300, 110)],
    lights: [],
    water: ["#0a1d40", "#13396e", "#205b96", "#a2cee6"],
  },
  // Ember springs: a hot mineral spring under a crag of dark rock. Ash, charred trees, obsidian and basalt; lava only
  // on the far side, running into the water in two places, steam rising where it does; flat stones on the near shore
  // (nothing wooden near the lava). Its water is dark green-teal, its glints pale.
  ember: {
    base: "ash",
    rows: ["aaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaoaaaaa", "aaaaaaaaaaaaaaaaaaaa",
      "aaaaaaaaaaaalaaaaaoa", "aaaaaaaaaaaallaaalla", "wwwwwwwwwwwwllwwwllw", "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww",
      "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww"],
    flat: [p(`${N}stone_landing`, 70, 106), p(`${N}stone_landing`, 132, 108, { flip: true }),
      p(`${N}lava_cracks`, 232, 70, { crop: [0, 0, 36, 14] }), p(`${N}lava_cracks`, 290, 66, { crop: [36, 0, 72, 14] }),
      p(`${N}lava_cracks`, 170, 62, { crop: [36, 0, 72, 14], flip: true })],
    props: [p(`${N}crag`, 80, 50), p(`${N}crag`, 240, 52, { flip: true }), p(`${N}basalt`, 150, 84), p(`${N}basalt`, 304, 96, { flip: true }),
      p(`${N}vent`, 250, 88), p(`${N}vent`, 104, 66), p(`${T}tree_charred`, 24, 72), p(`${T}tree_charred`, 296, 66, { flip: true }),
      p(`${T}obsidian_big`, 60, 84), p(`${T}obsidian`, 122, 78), p(`${T}rock_big_cracked`, 180, 72), p(`${T}obsidian`, 226, 100),
      p(`${T}boulder`, 110, 98), p(`${T}tree_dead`, 204, 60)],
    lights: [],
    // (the lava's own light after dark: where it runs into the water, the two vents, the cracks, the crag's seams)
    glows: [[200, 100, 30, 0.42, LAVA], [286, 102, 30, 0.42, LAVA], [200, 84, 18, 0.3, LAVA], [250, 80, 14, 0.55, LAVA], [104, 58, 14, 0.55, LAVA],
      [232, 64, 16, 0.4, LAVA], [290, 60, 16, 0.4, LAVA], [170, 56, 16, 0.4, LAVA], [60, 30, 12, 0.3, LAVA], [150, 26, 12, 0.3, LAVA], [270, 32, 12, 0.3, LAVA]],
    tint: { ramp: [[8, 120, 520], [30, 300, 300], [34, 250, 0]] }, water: ["#08201f", "#124a40", "#2c8068", "#d2f4dc"],
    // (steam: [x, y] of each plume's foot, where lava meets water)
    weather: { rain: "village", steam: [[188, 106], [204, 110], [214, 106], [276, 106], [292, 110], [304, 106]] },
  },
  // Stormwatch tarn: a mountain lake under a rock wall, pines, the ruined watchtower. Mist, more rain, lightning.
  spark: {
    base: "grass",
    rows: ["hhhhhhhhhhhhhhhhhhhh", "hhhhhhhhhhhhhhhhhhhh", "hhhhhhgggghhhhhhhhhh", "gghhggggggggghhhgggg", "gggggggggggggggggggg",
      "ggtggggggggggggttggg", "gggggggggggggggggggg", "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww",
      "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww"],
    props: [p(`${T}pine_tall`, 28, 72), p(`${T}pine`, 60, 58), p(`${T}pine`, 96, 84), p(`${T}pine_tall`, 246, 70), p(`${T}pine`, 284, 90),
      p(`${T}pine_dead`, 214, 88), p(`${T}pine_tall`, 308, 58), p(`${N}watchtower`, 160, 82), p(`${T}pillar_fallen`, 122, 92),
      p(`${T}rock_big_cluster`, 196, 98), p(`${T}rock_big`, 226, 104), p(`${T}boulder`, 70, 98), p(`${T}rock_big_flat`, 190, 100)],
    lights: [],
    tint: [0.62, 0.74, 0.8, 0.78, 0], water: ["#0a1426", "#16263c", "#2a4660", "#c8dcec"],
    weather: { rain: "often", mist: true, lightning: true },
  },
  // Crystal grotto: a cave lit only by its crystals, day and night. Dry; drips from the stalactites.
  stone: {
    base: "cave_floor", dark: true, ambient: [46, 50, 86], // (its own darkness, deeper than the village's blue night)
    rows: ["DDDDDDDDDDDDDDDDDDDD", "DDDDDDDDDDDDDDDDDDDD", "DDDDDDDDDDDDDDDDDDDD", "ccxxccccccccccccxxxc", "cxxccccccxxccccccxxc",
      "cccccccccxcccccccccc", "ccccccccsssccccccccc", "wwwwwwsssssswwwwwwww", "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww",
      "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww"],
    props: [p(`${N}stalactites`, 48, 62), p(`${N}stalactites`, 144, 62, { flip: true }), p(`${N}stalactites`, 240, 62), p(`${N}stalactites`, 336, 62, { flip: true }),
      p(`${N}crystal_spire`, 158, 92), p(`${N}crystal_spire_pink`, 232, 86), p(`${N}crystal_spire`, 290, 78, { flip: true }),
      p(`${N}crystal_spire_pink`, 40, 100, { flip: true }), p(`${N}geode`, 108, 102), p(`${N}geode`, 262, 106, { flip: true }),
      p(`${T}crystal`, 96, 76), p(`${T}crystal_cluster`, 124, 84), p(`${T}stalagmite`, 66, 84), p(`${T}stalagmite`, 204, 98), p(`${T}stalagmite`, 24, 70),
      p(`${T}crystal_cluster`, 196, 74), p(`${T}crystal_cluster`, 76, 100), p(`${T}crystal_cluster`, 306, 102), p(`${T}crystal_cluster`, 180, 100),
      p(`${T}rock_big`, 216, 104)],
    lights: [],
    glows: [[158, 60, 44, 0.75, BLUE], [232, 62, 30, 0.6, PINK], [290, 50, 36, 0.65, BLUE], [40, 78, 30, 0.6, PINK], [108, 94, 18, 0.45, GEODE],
      [262, 98, 18, 0.45, GEODE], [96, 60, 16, 0.4, [90, 150, 255]], [124, 78, 12, 0.35, BLUE], [196, 68, 12, 0.35, BLUE], [76, 94, 12, 0.35, BLUE],
      [306, 96, 12, 0.35, BLUE], [180, 94, 12, 0.35, BLUE], [160, 106, 40, 0.3, [110, 200, 255]]],
    tint: [0.55, 0.62, 0.72, 1, 0], water: ["#060a18", "#0c1630", "#1a2c52", "#a6f0ff"],
    weather: { rain: "never", drips: [[138, 24], [172, 22], [211, 22], [245, 24], [271, 19]] },
  },
  // Mistmere: old stones at the edge of The Forgetting's fog; mushrooms of seven kinds, the blue caps glowing after dark.
  dusk: {
    base: "grass",
    rows: ["tttttttttttttttttttt", "ttttgggttttttgggtttt", "ttgggggggttgggggggtt", "ggggggggggggggggggtt", "ttgggggzzzzggggggggg",
      "gggggggzzzzgggggttgg", "ggttgggggggggggggggg", "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww",
      "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwww"],
    props: [p(`${T}tree_dead_tall`, 40, 70), p(`${T}tree_twisted`, 280, 76), p(`${T}tree_dead`, 232, 52), p("cave/pillar", 118, 66), p("cave/pillar", 180, 66),
      p(`${T}pillar_fallen`, 208, 90), p("cave/waystone", 150, 86), p(`${T}crystal_pink`, 302, 100), p(`${T}tree_dead`, 86, 44),
      p(`${N}shroom_toadstool`, 258, 100), p(`${N}shroom_bluecap`, 70, 98), p(`${N}shroom_amber`, 96, 78), p(`${N}shroom_parasol`, 224, 70),
      p(`${N}shroom_bells`, 30, 84), p(`${N}shroom_puff`, 132, 100), p(`${N}shroom_shelf`, 196, 100), p(`${N}shroom_amber`, 290, 64, { flip: true }),
      p(`${N}shroom_bluecap`, 250, 44), p(`${N}shroom_parasol`, 58, 56, { flip: true }), p(`${N}shroom_bells`, 206, 44, { flip: true }), p(`${N}shroom_puff`, 16, 60),
      p(`${N}shroom_toadstool`, 8, 104), p(`${N}shroom_bluecap`, 164, 44, { flip: true }), p(`${N}shroom_amber`, 312, 82), p(`${N}shroom_puff`, 280, 104, { flip: true }),
      p(`${T}boulder_mossy`, 232, 102), p(`${T}pine_dead`, 312, 56)],
    lights: [],
    // (the owner, 2026-11-30: "the mushrooms shouldn't glow at night. Maybe you could have like one glow at night, like
    // maybe the purple ones": the three blue caps, softly; the waystone and the pink crystal keep their own faint light)
    glows: [[70, 84, 16, 0.45, VIOLET], [250, 30, 16, 0.45, VIOLET], [164, 30, 16, 0.45, VIOLET], [150, 72, 22, 0.35, [110, 200, 255]], [302, 84, 20, 0.4, PINK]],
    tint: [1.25, 0.72, 1.05, 0.9, 40], water: ["#140a26", "#241448", "#40287a", "#e0b8ff"],
    weather: { rain: "village", fog: true },
  },
};
export const spotOf = (pondId) => (reworkOn() ? SPOTS[pondId] || null : null);

/** A spot as a battle map (battlemap.js drawCorners draws its ground). */
const made = new Map();
export function spotMap(id) {
  if (made.has(id)) return made.get(id);
  const spot = SPOTS[id];
  const tiles = [];
  for (const row of spot.rows) for (const ch of row) tiles.push(SPOT_TILES[ch]);
  const map = { seed: `pond-${id}`, seedNum: 20261130 + id.length * 7 + id.charCodeAt(0), theme: "village", cols: SPOT_COLS, rows: SPOT_ROWS,
    width: SPOT_W, height: SPOT_ROWS * 16, base: spot.base, light: "day", tiles, propTiles: tiles.map(() => null), props: [], decals: [], roofs: [] };
  made.set(id, map);
  return map;
}

/** Every picture a spot's props need (game-art paths), each once. */
export const spotArt = (spot) => [...new Set([...(spot.flat || []), ...spot.props].map((q) => q.art))];

/**
 * A water pixel in a spot's own colour: [r, g, b] -> [r, g, b]. `tint`: [red, green, blue factors, how much colour is
 * kept (1 = all), violet added by the pixel's blue]. Only the water's blues are changed (isWater). Or `{ramp}`: the
 * water redrawn in a colour of its own by how light each pixel is (0..1): per channel [dark, slope, glint], the value
 * dark + light * slope + (light over 0.45) * glint (Ember springs: a blue can't be multiplied into dark green-teal).
 */
export const isWater = (r, g, b) => b > r + 18 && b >= g - 6;
export function tintPixel(r, g, b, tint) {
  if (!Array.isArray(tint)) {
    const light = (r * 0.3 + g * 0.5 + b * 0.2) / 255, over = Math.max(0, light - 0.45);
    return tint.ramp.map(([dark, slope, glint]) => Math.min(255, Math.floor(dark + light * slope + over * glint)));
  }
  const [kr, kg, kb, sat, violet] = tint;
  const grey = (r + g + b) / 3;
  const s = [r, g, b].map((c) => grey + (c - grey) * sat);
  return [Math.min(255, Math.floor(s[0] * kr + violet * (b / 255))), Math.min(255, Math.floor(s[1] * kg)), Math.min(255, Math.floor(s[2] * kb))];
}

/**
 * A spot's weather on a day and at a time: {rain, mist, fog, lightning, drips, steam}. Rain is the village's (daylight.js
 * rainyOn: the same showers for everyone); "often" adds a shower of its own on other days (Stormwatch tarn: about twice the village's rain);
 * "never": a cave. Lightning only with rain, after dark.
 */
export function spotWeather(spot, date = new Date(), dark = 0) {
  const w = (spot && spot.weather) || {};
  const village = rainyOn(date);
  const rain = w.rain === "never" ? false : w.rain === "often" ? village || (!rainSpell(date) && rainyOn(date, 1)) : village; // (the tarn: a shower of its own on days the village stays dry: still one spell a day at most)
  return { rain, mist: !!w.mist, fog: !!w.fog, lightning: !!w.lightning && rain && dark > 0, drips: w.drips || null, steam: w.steam || null };
}

// ---------- the names (the owner's decisions 4 B and 5 A: display names only, every id as it was) ----------
export const SPOT_NAMES = { grove: "Willow falls", ember: "Ember springs", spark: "Stormwatch tarn", stone: "Crystal grotto", dusk: "Mistmere" };
export const FISH_NAMES = { angelfish: "Storm angelfish", plasma_lionfish: "Thunder lionfish", static_shrimp: "Spark shrimp" };
export const ROD_NAMES = { neon: "Lantern rod" };
/** Put the new names (and each built spot's water colours, for the picker's swatch and the glints) in place, once, as
 * this file loads: every screen that names a pond, a fish or a rod then shows the same. True if it was. */
export function applyPondRework(on = reworkOn()) {
  if (!on) return false;
  for (const pond of PONDS) {
    if (SPOT_NAMES[pond.id]) pond.name = SPOT_NAMES[pond.id];
    if (SPOTS[pond.id]) pond.water = SPOTS[pond.id].water;
  }
  for (const f of FISH) if (FISH_NAMES[f.id]) f.name = FISH_NAMES[f.id];
  for (const r of RODS) if (ROD_NAMES[r.id]) r.name = ROD_NAMES[r.id];
  return true;
}
applyPondRework();
