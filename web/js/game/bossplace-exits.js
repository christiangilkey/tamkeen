// The ways out that rise out of a boss's place and are walked (Chris, 2026-12-30: "the exits need to be logical and actually
// like aesthetically pleasing and integrated into the world"). One row a way out; bossplaces.js names it (`out.exit`), the rules are
// bossplace-stair.js, the drawing bossplace-stair-draw.js. A new one is a row here and its pictures:
//   on      the switch (advbattle.js newArea); off, the place keeps its old way out with its button
//   mark    the thing's `look` in the world; ends in "_stairs"
//   lays    the ground under the steps where there was water, lava or wall
//   shape   what differs from ICE (bossplace-stair.js): how wide it is, how far apart its steps, how high the opening, where its top
//           edge lies or how many steps it has, the rows its foot may be in
//   cools   {what, to}: that ground turns into the other from him outward once he is beaten (bossplace-cool.js)
//   art     its pictures in web/game-art/adventure/things/: `hole` and `foot`, `step` + a, b, c, `chunk` + 1 .. 4 (their measures:
//           bossplace-stair-draw.js); or `steps`, a picture for each step, the lowest first, when the whole stair is one drawing: then
//           `hole`, `foot` and all the steps lie on one canvas of the same size, `at` is the spot of it on the middle of the lowest
//           step's front edge, and `rows` the first and the last row of it each step's picture has, columns and all: it comes up from
//           behind the last
//   look    colours of what is code: `crack` over the wall before it breaks, `spray` at every step, `dust` round it (a stair in one drawing), `drift` in the light for
//           good (`rises`: it goes up), `beam` and `warm` the light, `blows` past the opening, `glow` its light on the dark place,
//           `fills` the picture as one goes out, `glint` on the last step, `bright` how strong the light
//           is, `clean`: nothing falls down as it opens, `sky`: the opening is a picture of the sky and no light lies over it
//   sounds  thud, last, roof (game.js sfx)
export const EXITS = {
  /** The lake under High pass. */
  ice: {
    on: "iceStairs", mark: "ice_stairs", lays: "snow", shape: {},
    art: { hole: "ice_hole", foot: "ice_foot", step: "ice_step_", chunk: "ice_chunk_" },
    look: { crack: ["#ffffff", "#8fd3ff"], spray: ["#8fd3ff", "#ffffff", "#c7dcd0"], drift: ["#c7dcd0", "#ffffff"], rises: false, beam: "255, 244, 210", warm: "255, 232, 170", blows: ["#9babb2", "#c7dcd0"], glow: [255, 240, 205], fills: ["#ffffff", "255, 255, 255", "255, 236, 179"], glint: true, bright: 1 },
    sounds: { thud: "ice_thud", last: "break_stone", roof: "break_crystal" },
  },
  /** The Ifrit's crater: his fire goes out of the place, and steps of basalt come up out of the lava, up to its rim. */
  lava: {
    on: "lavaStairs", mark: "lava_stairs", lays: "cooled_crust", shape: { wide: 3, half: 24, edges: [0, 14, 31, 48, 65, 81, 97, 114, 138], n: 8, door: 48, flank: 2, keep: 9, rows: [10, 11], more: 1 }, cools: { what: "lava", to: "cooled_crust" },
    art: { hole: "crater_gap", foot: "crater_foot", steps: [1, 2, 3, 4, 5, 6, 7, 8].map((k) => `crater_step_${k}`), at: [64, 203], rows: [[171, 225], [160, 221], [148, 216], [129, 226], [102, 224], [81, 133], [65, 189], [65, 227]], chunk: "crater_chunk_" },
    look: { crack: ["#fb6b1d", "#ea4f36"], spray: ["#fb6b1d", "#625565", "#45293f"], dust: ["#7f708a", "#9babb2", "#625565"], drift: ["#fb6b1d", "#f9c22b"], rises: true, beam: "253, 203, 176", warm: "251, 185, 84", blows: null, glow: [255, 190, 130], fills: ["#fca790", "252, 167, 144", "251, 185, 84"], glint: false, bright: 0.45, sky: [[23, 39, 88, 24], [47, 41, 86, 3], [50, 43, 84, 3], [53, 46, 80, 3], [56, 48, 80, 8]] },
    sounds: { thud: "lava_thud", last: "break_stone", roof: "break_stone" },
  },
};
/** The Geode warden's hall: his back wall is the way out (bossplace-hall-draw.js), its steps there from the start, shut above them.
 * `across`: how wide the lowest step is drawn, px. */
EXITS.geode = {
  on: "geodeHall", mark: "geode_stairs", lays: "cave_floor", shape: { wide: 4, half: 32, edges: [0, 30, 47, 61, 75, 87, 96, 107], n: 7, door: 120, flank: 1, narrow: 45, across: 87, flat: 13, there: true },
  art: { chunk: "ice_chunk_", hall: { w: 544, h: 240, at: [269, 240], sides: [14, 16], stages: ["geode_wall_shut", "geode_wall_1", "geode_wall_2", "geode_wall_3", "geode_wall_open"], joins: [{ name: "geode_join_left", at: [122, 0] }, { name: "geode_join_right", at: [378, 0] }], ground: { at: [-320, 0], pieces: [{ name: "geode_ground", at: [0, 0], w: 640, h: 320 }] } } },
  look: { crack: ["#ffffff", "#8fd3ff"], spray: ["#8fd3ff", "#f68181", "#ffffff"], drift: ["#fdcbb0", "#8fd3ff"], rises: false, beam: "143, 211, 255", warm: "255, 244, 210", blows: null, glow: [190, 225, 255], fills: ["#ffffff", "255, 255, 255", "143, 211, 255"], glint: false, bright: 0.3 },
  sounds: { thud: "ice_thud", last: "break_crystal", roof: "break_stone" },
};
/** The Marid's lamp: its mouth is in the back wall, shut by a lid that slides aside; steps up to it, clouds passing outside. */
EXITS.lamp = {
  room: { down: 185, rx: 243, ry: 166, neck: { half: 40 } }, // (its round floor, bossplaces.js inRound; `neck`: {half}, a passage between the steps and the round, once it is drawn so)
  on: "lampHall", mark: "lamp_stairs", lays: "temple_floor", shape: { wide: 3, half: 24, edges: [0, 11, 21, 30, 35, 40, 46], n: 6, door: 46, flank: 1, narrow: 37, across: 66, there: true },
  art: { chunk: "ice_chunk_", hall: { w: 544, h: 188, at: [270, 99], back: { ink: "#2e222f", box: [-640, -240, 1360, 640] }, stages: ["lamp_wall_shut", "lamp_wall_1", "lamp_wall_2", "lamp_wall_3", "lamp_wall_open"], layers: [{ file: "adventure/things/lamp_sky.png", at: [243, 6], w: 50, h: 46, wide: 256, slide: 4, under: true, round: true }],
    ground: { at: [-301, 1], over: true, sides: [48, 48], pieces: [{ name: "lamp_ground", at: [0, 0], w: 608, h: 368 }] } } },
  look: { spray: ["#f9c22b", "#e6904e", "#cd683d"], drift: ["#fbff86", "#fbb954"], rises: false, beam: "255, 244, 210", warm: "251, 185, 84", blows: null, glow: [255, 225, 170], fills: ["#ffffff", "255, 255, 255", "143, 211, 255"], glint: false, bright: 0.3, clean: true, cone: { up: 74, down: 100, from: 22, to: 78 } },
  sounds: { thud: "lava_thud", last: "lava_thud", roof: "lucky" },
};
/** El Testigo's court: two carved leaves of stone in the back wall, shut; they draw apart on the canyon behind. (Its size follows the
 * gap, not the steps: the largest creature has to fit between the leaves.) */
EXITS.court = {
  on: "testigoHall", mark: "court_stairs", lays: "court_flags", shape: { wide: 4, half: 32, edges: [0, 12, 22, 30, 40], n: 4, door: 170, flank: 1, narrow: 49, across: 88, there: true },
  art: { chunk: "crater_chunk_", hall: { w: 544, h: 240, at: [265, 215], stages: ["court_wall_shut", "court_wall_1", "court_wall_2", "court_wall_3", "court_wall_open"], ground: { at: [-272, -29], pieces: [{ name: "court_ground", at: [0, 0], w: 560, h: 304 }] } } },
  look: { spray: ["#fbb954", "#cd683d", "#9e4539"], drift: ["#fdcbb0", "#fbb954"], rises: false, beam: "253, 203, 176", warm: "251, 185, 84", blows: null, glow: [255, 215, 160], fills: ["#fdcbb0", "253, 203, 176", "251, 185, 84"], glint: false, bright: 0.25, clean: true },
  sounds: { thud: "lava_thud", last: "lava_thud", roof: "break_stone" },
};
/** Static's junkyard: a cracked wall behind a heap of scrap; the wall breaks open, and the heap is the ramp up to the breach. (No even
 * steps: its edges lie where the plates and pipes do, and one is lifted only a little on each.) */
EXITS.yard = {
  on: "staticHall", mark: "yard_stairs", lays: "broken_flags", shape: { wide: 4, half: 32, edges: [0, 13, 30, 41, 60, 73, 93, 106, 118, 137, 155], n: 10, door: 72, flank: 1, narrow: 62, across: 112, lift: 2, there: true },
  art: { chunk: "crater_chunk_", hall: { w: 544, h: 240, at: [273, 235], stages: ["junk_wall_shut", "junk_wall_1", "junk_wall_2", "junk_wall_3", "junk_wall_open"], joins: [{ name: "junk_pipe", at: [128, 0] }, { name: "junk_pipe", at: [368, 0] }], apron: { name: "junk_apron", at: [168, 240] } } },
  look: { spray: ["#fbb954", "#cd683d", "#7f708a"], drift: ["#fdcbb0", "#9babb2"], rises: false, beam: "255, 244, 210", warm: "251, 185, 84", blows: null, glow: [235, 235, 225], fills: ["#ffffff", "255, 255, 255", "143, 211, 255"], glint: false, bright: 0.25, clean: true },
  sounds: { thud: "lava_thud", last: "break_stone", roof: "break_stone" },
};
/** The Mumbler's hall: a round grate high in the back wall, steps up to it between two falls of water; its whole floor is one wet
 * picture with moving reflections, and the four basins in it run dry as the grate swings open. `flat`: so far from the foot there are
 * no steps yet, only the hall's flagstones. */
EXITS.names = {
  on: "mumblerHall", mark: "names_stairs", lays: "dungeon_lower_floor", shape: { wide: 5, half: 40, edges: [0, 52, 62, 77, 89, 103, 115, 127, 139, 150, 163, 173, 180], n: 12, door: 66, flank: 1, narrow: 54, across: 94, flat: 52, there: true },
  art: { chunk: "crater_chunk_", hall: { w: 592, h: 240, at: [296, 240], sides: [24, 38], stages: ["names_wall_shut", "names_wall_1", "names_wall_2", "names_wall_3", "names_wall_open"], joins: [{ name: "names_foot_2", at: [380, 224] }], apron: { name: "names_foot", at: [4, 224] },
    layers: [{ file: "adventure/things/names_falls.png", at: [209, 68], w: 168, h: 172, n: 8, always: true }, { file: "adventure/things/names_spill_left.png", at: [47, 80], w: 24, h: 100, n: 8, always: true }, { file: "adventure/things/names_spill_right.png", at: [502, 143], w: 24, h: 41, n: 8, always: true }, { file: "adventure/things/names_river.png", at: [255, 0], w: 80, h: 68, n: 8 }], // (the falls run from the start; the river is only there once the grate is open)
    // (washed-up things at the wall's foot, beside the way to the steps, never on it. No uprights over the joins: Chris, 2026-12-30, "atrocious"; the wall is drawn across them)
    ground: { at: [-296, 0], pieces: [{ name: "names_ground", at: [0, 0], w: 592, h: 320 }], layers: [{ file: "adventure/things/names_basins.png", at: [0, 0], w: 592, h: 320, n: 8, fps: 6, gone: true }, { file: "adventure/things/names_shine.png", at: [0, 0], w: 592, h: 320, n: 8, fps: 6, inset: 14 }] } } },
  look: { spray: ["#8fd3ff", "#c7dcd0", "#7f708a"], drift: ["#c7dcd0", "#8fd3ff"], rises: false, beam: "255, 244, 210", warm: "253, 203, 176", blows: null, glow: [220, 235, 240], fills: ["#ffffff", "255, 255, 255", "143, 211, 255"], glint: false, bright: 0.35, clean: true },
  sounds: { thud: "lava_thud", last: "break_stone", roof: "break_stone" },
};
/** The Nasnas's shore: the feet of a broken arch in the fog. Beaten, it grows together, the fog turns to dawn and a causeway of planks
 * leads out over the water: a flat way, nothing to step up on (`lift` 0). */
EXITS.marsh = {
  // fog off, stone upon stone, the keystone lets the sun in (`roof`), light over the land (`lit` s), the planks, back to the creature
  times: { first: 0.35, last: 0.9, from: 0.9, roof: 2.7, lit: 0.8, glint: 2.75, back: 3.75, ends: 4.4 },
  on: "nasnasHall", mark: "marsh_stairs", lays: "grass", shape: { wide: 3, half: 24, edges: [0, 15, 30, 45, 60, 75, 90], n: 6, door: 80, flank: 1, narrow: 42, across: 66, lift: 0, there: true },
  art: { chunk: "crater_chunk_", hall: { w: 544, h: 240, at: [264, 240], stages: ["marsh_wall_shut", "marsh_wall_1", "marsh_wall_2", "marsh_wall_3", "marsh_wall_open"], fade: true, joins: [{ name: "marsh_snag", at: [120, 32] }, { name: "marsh_snag", at: [376, 32] }],
    ground: { at: [-416, 0], pieces: [{ name: "marsh_ground", at: [0, 0], w: 832, h: 464 }] } } },
  look: { spray: ["#c7dcd0", "#9babb2", "#92a984"], drift: ["#fdcbb0", "#c7dcd0"], rises: false, beam: "253, 203, 176", warm: "253, 203, 176", blows: null, glow: [255, 225, 205], fills: ["#fdcbb0", "253, 203, 176", "199, 220, 208"], glint: false, bright: 0.25, clean: true },
  sounds: { thud: "lava_thud", last: "break_stone", roof: "lucky" },
};
/** The way out of a boss's place (a row of bossplaces.js PLACES) that rises, or null: it has none, or its switch is off. */
export const exitOn = (a, row) => { const e = row && row.out && EXITS[row.out.exit]; return e && a[e.on] ? e : null; };
/** Every switch, for newArea. */
export const exitSwitches = Object.values(EXITS).map((e) => e.on);
