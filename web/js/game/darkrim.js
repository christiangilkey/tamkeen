// A dark creature on dark ground (Bayun, black fur in a cave): a thin cool rim round it, so its shape can be seen
// without its drawing being touched. Part of the creatures' new looks (prototype "creatures_new_art"): off, nothing
// here is used. Pure: numbers and pixels only (render.js drawLiving puts the rim on; the places say how dark they are).

const TILE = 16; // (battlemap.js TILE: not imported, that file is only for the places that have an arena)
/** The rim's colour, one of the game's 64. */
export const RIM = [143, 211, 255];
/** How bright a colour is, 0 to 255. */
export const lumOf = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

// A creature is dark when at least this share of the pixels inside its outline is as dark as the outline nearly is.
// Measured on the eighteen: Bayun 0.84, Alitaptap 0.52, Laurin just under 0.40; the next one is 0.34.
export const DARK_PIXEL = 60, DARK_SHARE = 0.38;

/** The share of dark pixels inside the outline of the picture in `px` (RGBA, `w` x `h`), or of its part `w0` wide. */
export function darkShare(px, w, h, w0 = w) {
  const solid = (x, y) => x >= 0 && y >= 0 && x < w0 && y < h && px[(y * w + x) * 4 + 3] > 0;
  let dark = 0, all = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w0; x++) {
      if (!(solid(x, y) && solid(x + 1, y) && solid(x - 1, y) && solid(x, y + 1) && solid(x, y - 1))) continue;
      const i = (y * w + x) * 4;
      all++;
      if (lumOf(px[i], px[i + 1], px[i + 2]) < DARK_PIXEL) dark++;
    }
  }
  return all ? dark / all : 0;
}

/** Puts the rim into `px`: every empty pixel beside a solid one, in `colour`. */
export function rimPixels(px, w, h, colour = RIM) {
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] > 0;
  const edge = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!solid(x, y) && (solid(x + 1, y) || solid(x - 1, y) || solid(x, y + 1) || solid(x, y - 1))) edge.push((y * w + x) * 4);
  for (const i of edge) { [px[i], px[i + 1], px[i + 2]] = colour; px[i + 3] = 255; }
  return edge.length;
}

/** How bright each ground is (the mean of its tile, battle/terrain/<id>_fill.png; tests/test_creature_new_art.py). */
export const GROUND_LUM = {
  ash: 49, bridge: 77, bridge_v: 77, carpet: 79, cave_floor: 50, coals: 36, cobbles: 113, cooled_crust: 56,
  cracked_wall: 37, crystals: 49, current_e: 102, current_s: 102, deep_water: 52, dirt: 81, dungeon_wall: 42,
  falls_pool: 79, farmland: 72, fence: 61, flowers: 94, forest_floor: 41, fort_wall: 157, fountain: 111, grass: 85,
  hall_wall: 120, high: 99, house_wall: 71, ice: 185, kelp_bed: 74, lava: 148, mineral_pool: 100, moss_grass: 78,
  mud: 42, red_earth: 92, red_earth_pale: 96, red_sand: 158, river_bed: 150, river_stones: 100, rock_pool: 99,
  roots: 91, sand: 173, shadow: 20, shallows: 113, shingle: 99, slickrock: 124, snow: 229, spikes: 53, spring: 172,
  stone_floor: 87, tall_grass: 72, thin_stream: 104, wall: 89, wet_sand: 151, wheat: 130, wood_floor: 107,
};
const PLAIN = 100; // (one not in the list)
/** What is left of that under an arena's light (livebattle-ui.js LIGHT and UNLIT), and at night outdoors. */
export const SHADE = { night: 0.7, dim: 0.78, dark: 0.78, purple: 0.8, dusk: 0.88 };
export const NIGHT_LEFT = 0.6;
/** Ground of brightness `lum` outdoors when the night has come `share` of the way (daylight.nightShare). */
export const nightLum = (lum, share) => lum * (1 - (1 - NIGHT_LEFT) * Math.max(0, Math.min(1, share)));

// Dark ground: under DARK_GROUND. Once the rim is on it stays until the ground is LIGHT_GROUND, and it never changes
// more than once in RIM_MS, so that it doesn't come and go as the creature runs over a few dark tiles.
export const DARK_GROUND = 68, LIGHT_GROUND = 80, RIM_MS = 900;

/** How bright the ground behind a creature is: the tiles its body is seen against, its feet at (x, y). `at(tx, ty)`:
 * the id of a tile (null: off the map). */
export function groundLum(at, x, y) {
  let sum = 0, n = 0;
  for (const up of [2, 18, 34]) {
    for (const side of [-14, 0, 14]) {
      const id = at(Math.floor((x + side) / TILE), Math.floor((y - up) / TILE));
      if (id == null) continue;
      sum += GROUND_LUM[id] ?? PLAIN; n++;
    }
  }
  return n ? sum / n : PLAIN;
}

/** One creature's rim, on or off: call it each frame with how bright the ground is and the time in ms. */
export function rimWatch() {
  let on = null, at = 0;
  return (lum, now) => {
    const want = lum < (on ? LIGHT_GROUND : DARK_GROUND);
    if (on === null || (want !== on && now - at >= RIM_MS)) { on = want; at = now; }
    return on;
  };
}
