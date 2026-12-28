// Which of the enemies' new pictures (advfoeart.js) wear the thin light-blue rim, and where: the one decided for dark
// creatures on dark ground (darkrim.js; the owner's picture dark-rim.png). Pure numbers; adventure-draw.js draws it.
import { DARK_GROUND, GROUND_LUM, SHADE, groundLum, nightLum } from "./darkrim.js";

/** An enemy wears it when its standing picture is darker than this on average (0 to 255; measured in tests/js/foerim.test.mjs). */
export const RIM_UNDER = 115;
export const RIMMED = new Set(["ore_slinger", "tower_rook", "banner_bearer", "banner", "empty_helm", "shield_guard", "grate_rats", "shelf_golem",
  "bog_maw", "crossbow_scarecrow", "geode_beetle", "crystal_lurker", "storm_ram", "collector_jar", "echo_bat"]);
/** So small that it wears one everywhere: light on dark ground, ink on light ground. */
export const ALWAYS = new Set(["index_mites"]);

/** The Adventure's own grounds, as GROUND_LUM measures the others. */
export const MORE_LUM = { archive_lower_floor: 51, bare_ground: 91, black_shallows: 60, black_water: 46, boardwalk: 97, boardwalk_v: 101, broken_flags: 115,
  cave_floor_low: 44, court_flags: 139, crystal_floor: 74, drain_grate: 89, dungeon_lower_floor: 59, flooded_floor: 53, glow_moss: 75, heather: 70,
  ink_boards: 81, ink_pool: 41, marsh: 76, ore_rock: 93, packed_earth: 146, parchment_floor: 138, peat: 64, rails: 104, red_cave_floor: 67,
  red_cave_wall: 52, reed_bed: 83, rubble: 96, scorched_floor: 56, seep_pool: 75, shelf_wall: 67, slate_shelf: 89, snow_fence: 140, still_pool: 74,
  tarn_shallows: 90, temple_floor: 138, temple_wall: 60, timber_floor: 86, worn_steps: 152 };
/** How light the ground behind a body is: darkrim.js groundLum, with those too; or that at its feet, if that is darker (a
 * light wall top behind its head doesn't make the floor it stands on light). `at(tx, ty)`: a tile's id. */
function behind(at, x, y) {
  let sum = 0, n = 0, feet = null;
  for (const up of [2, 18, 34]) { for (const side of [-14, 0, 14]) { const id = at(Math.floor((x + side) / 16), Math.floor((y - up) / 16)); if (id != null) { sum += GROUND_LUM[id] ?? MORE_LUM[id] ?? 100; n++; } } feet ??= n ? sum / n : null; }
  return n ? Math.min(feet ?? 255, sum / n) : groundLum(at, x, y);
}
/** Whether the ground at (x, y) is dark as it is shown. `night`: how far the night has come (0 to 1; indoors 1), or null
 * where the plain tint `light` lies over it instead; `veil`: under a cave's dark. */
export const darkGround = (at, x, y, { night = null, light = null, veil = false } = {}) => veil || (night === null ? behind(at, x, y) * (SHADE[light] || 1) : nightLum(behind(at, x, y), night)) < DARK_GROUND;
