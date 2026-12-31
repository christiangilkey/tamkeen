// Adventure mode: every area after Willow falls, as data (prototype rows "adventure_spots", "adventure_deep",
// "adventure_archive"; the plan, game/ADVENTURE-PLAN.md sections 4, 4.1, 4.2 and 6.6). No screen code, no imports.
//
// In plain words. Each area is one of the battle maps' themes (battlemap.js generateMap) dressed in its own ground,
// props, landmark and hazard, so a screenshot tells you where you are (the owner, 2026-12-10: "I want each area to be
// quite visually distinct and have its own assets and feel"). Its ground and props are built round the three local
// foes who live there (the owner's 14 A and 15 A, section 6.6): the Lampshells' sand mounds and broken lanterns, the
// Vent toads' vents, the Static sprites' iron rods, and so on. Nothing here is written as story text: the places tell
// it (decision 17 C).
//
// Art: until the asset chat draws a piece (game/adventure-art-briefs/), each new ground and prop is drawn as an
// existing one (`stand`), and `drawn: false` says so. When a picture lands, set `drawn: true` (and `anim: true` for a
// moving ground with its _anim sheets): registerGround() then hands it to battlemap.js, which draws it as itself.
// `soon: true`: its art is in, but it shows only in areas made with the prototype adv_level_art on, or adv_floors for the
// four levels with a second floor (dressMap's `soon`), so the areas everyone plays stay as they are. When that is
// released, `soon` becomes `drawn`. (`soonLike`, `soonOpts`: what it does from then on, where that changes too: the ink
// pool blocks the way, as deep water does.) A picture itself waits at the gate, artgate.js. An area's own `soon...`
// fields work only then too: soonRecipe (more steps), soonBase, soonWays, soonProps and soonDecals (more of them),
// soonWater (the shallows that lie under its deep water), soonBed (the ground that runs on under the see-through
// patches beside it), soonAfter (grounds the jump's own spots are laid in).
// The game always keeps the real ground's id in `map.advTiles`, so the hazards and secrets work either way.
//
//   const map = dressMap(battlemap.generateMap(seed, {theme: AREAS[id].theme, cols, rows}), id, rand, battlemap, variant)
//   areaOpen(id, {feature, pondOpen, known})    doorsFor(run, rand, {open, ...})    pickVariant(id, seed, loop)

import { KIND } from "./groundjoin.js";

// ---------- the new ground ----------
// Each: its name, what it does (the effect options are battlemap.js terrain()'s, and the text reuses an existing
// terrain's text where the effect is the same, so most need no new translation), the existing ground it is drawn as
// until its art arrives, and the foe whose story it carries. `like`: an existing terrain whose numbers it copies.
export const GROUND = {
  // Lantern bay shore
  wet_sand: { name: "Wet sand", drawn: true, like: "sand", stand: "sand", area: "shore", story: "lampshell", text: "A little slower." },
  shingle: { name: "Shingle", drawn: true, stand: "dirt", area: "shore", text: "A little faster. Stone creatures hit harder and defend better.", opts: { speed: 1.1, favours: { stone: 1.2 }, bonus: { stone: { def: 1.1 } }, status: "rock" } },
  rock_pool: { name: "Rock pool", drawn: true, anim: true, like: "shallows", stand: "shallows", area: "shore", story: "tide_jelly", watery: true },
  kelp_bed: { name: "Kelp bed", drawn: true, anim: true, like: "mud", stand: "mud", area: "shore", watery: true, text: "Much slower. Tide creatures wade through it more easily." },
  // Ember springs
  cooled_crust: { name: "Cooled crust", drawn: true, stand: "dirt", area: "ember", story: "cinder_newt", text: "A path of cooled lava, safe to walk.", opts: { status: "rock" } },
  mineral_pool: { name: "Mineral spring", drawn: true, anim: true, like: "spring", stand: "spring", area: "ember", watery: true },
  // Stormwatch tarn
  heather: { name: "Heather", soon: true, like: "tall_grass", stand: "tall_grass", area: "storm", story: "storm_ram" },
  peat: { name: "Peat", soon: true, like: "mud", stand: "mud", area: "storm" },
  slate_shelf: { name: "Slate shelf", soon: true, like: "high", stand: "high", area: "storm" },
  tarn_shallows: { name: "Tarn shallows", soon: true, anim: true, like: "shallows", stand: "shallows", area: "storm", watery: true },
  // Crystal grotto
  crystal_floor: { name: "Crystal floor", soon: true, like: "crystals", stand: "crystals", area: "grotto", story: "geode_beetle" },
  still_pool: { name: "Still pool", soon: true, anim: true, like: "shallows", stand: "shallows", area: "grotto", watery: true },
  glow_moss: { name: "Glow-moss", soon: true, stand: "tall_grass", area: "grotto", story: "glow_bat", text: "Glows softly in the dark.", opts: { status: "leaf" } },
  cave_floor_low: { name: "Wet cave floor", soon: true, like: "cave_floor", stand: "cave_floor", area: "grotto" }, // (the floor under the caves, grotto and mines: advfloors.js)
  // Mistmere
  marsh: { name: "Marsh", soon: true, like: "mud", stand: "mud", area: "mistmere" },
  boardwalk: { name: "Boardwalk", soon: true, stand: "wood_floor", area: "mistmere", story: "bog_maw", text: "", opts: { fixed: true }, soonOpts: { under: "black_water" } }, // (its water goes on under it, as under a bridge)
  reed_bed: { name: "Reed bed", soon: true, like: "tall_grass", stand: "tall_grass", area: "mistmere" },
  black_water: { name: "Black water", soon: true, anim: true, like: "deep_water", stand: "deep_water", area: "mistmere", story: "bog_maw", watery: true, soonOpts: { under: "black_shallows" } },
  black_shallows: { name: "Dark shallows", soon: true, anim: true, like: "shallows", stand: "shallows", area: "mistmere", watery: true }, // (its banks, with the black water: soonRecipe)
  // Sunken dungeon
  flooded_floor: { name: "Flooded floor", soon: true, anim: true, like: "shallows", stand: "shallows", area: "dungeon", story: "gargoyle", watery: true },
  drain_grate: { name: "Drain grate", soon: true, stand: "cobbles", area: "dungeon", story: "grate_rats", text: "", opts: {} },
  dungeon_lower_floor: { name: "Wet flagstones", soon: true, like: "stone_floor", stand: "stone_floor", area: "dungeon" }, // (the drowned hall's own ground, advfloors.js)
  // Old fort
  broken_flags: { name: "Broken flagstones", soon: true, like: "cobbles", stand: "cobbles", area: "fort" },
  rubble: { name: "Rubble", soon: true, stand: "dirt", area: "fort", story: "shield_guard", text: "A little slower.", opts: { speed: 0.85 } },
  scorched_floor: { name: "Scorched floor", soon: true, stand: "ash", area: "fort", text: "", opts: {} },
  // Echo mines (a new theme: tunnels with rails)
  rails: { name: "Rails", soon: true, stand: "cobbles", area: "mines", text: "A cart runs along these when the bell rings.", opts: {} },
  timber_floor: { name: "Timber floor", soon: true, stand: "wood_floor", area: "mines", text: "", opts: {} },
  ore_rock: { name: "Ore vein", soon: true, like: "high", stand: "high", area: "mines", story: "ore_slinger" },
  // The Archive (a new theme: shelves for walls)
  ink_boards: { name: "Ink-stained boards", soon: true, stand: "wood_floor", area: "archive", text: "", opts: {} },
  parchment_floor: { name: "Parchment floor", soon: true, stand: "sand", area: "archive", text: "", opts: {} },
  ink_pool: { name: "Ink pool", soon: true, anim: true, like: "mud", soonLike: "deep_water", soonOpts: { under: null }, stand: "mud", area: "archive", story: "inkling" },
  shelf_wall: { name: "Shelves", soon: true, like: "dungeon_wall", stand: "dungeon_wall", area: "archive", story: "shelf_golem" },
  // the starting areas made from what is already there (prototype adv_starts): one ground of its own each, the same
  // to walk on as the ground it is drawn as, so the art chat has a tile to draw
  // Cíbola, the canyon (advcanyon.js lays it out by hand; notes: adventure-canyon-art-brief.md (b), (c), (d)). The valley's
  // six grounds are drawn; the court's flags, the temple's floor and the caves' floor still stand as existing tiles.
  red_earth: { name: "Red earth", drawn: true, like: "dirt", stand: "dirt", area: "wells", story: "thornhog" },
  // (a paler look of the red earth, laid over it in wide loose patches by advcanyon.js: the picture only. `of` says whose
  // look it is; the map's advTiles go on saying red_earth there, and it is the same to walk on)
  red_earth_pale: { name: "Red earth", drawn: true, like: "dirt", stand: "dirt", area: "wells", of: "red_earth" },
  // (walked as the art brief's table says, adventure-canyon-art-brief.md b1: bare rock a little faster, as cobbles; the
  // river bed as plain earth; the sand a little slower; the stream as shallow water. `stand` is now only where each is
  // drawn in a cell and its colour on the mini-map)
  slickrock: { name: "Slickrock", drawn: true, like: "cobbles", stand: "dirt", area: "wells" },
  river_bed: { name: "Dry river bed", drawn: true, like: "dirt", stand: "cobbles", area: "wells", story: "lampshell" },
  thin_stream: { name: "Thin stream", drawn: true, anim: true, like: "shallows", stand: "shallows", area: "wells", watery: true },
  red_sand: { name: "Red sand", drawn: true, like: "sand", stand: "sand", area: "wells" }, // (only in pockets, each round a sand pit)
  court_flags: { name: "Court flagstones", drawn: true, like: "stone_floor", stand: "stone_floor", area: "wells" },
  // (`rareFill`: its fourth fill tile, the carved ring, lies on one tile in about two hundred: a find, one or two to a screen, battlemap.js fillIndex)
  temple_floor: { name: "Temple floor", drawn: true, like: "stone_floor", stand: "stone_floor", area: "wells", opts: { rareFill: [3, 48] } },
  red_cave_floor: { name: "Red cave floor", drawn: true, like: "cave_floor", stand: "cave_floor", area: "wells", story: "fog_gull" },
  // (a pool where water seeps from the cave's wall: shallow, waded through like the stream)
  seep_pool: { name: "Seep pool", drawn: true, anim: true, like: "shallows", stand: "shallows", area: "wells", watery: true },
  // (the insides' own walls, the picture only: the map's advTiles go on saying the engine's wall there, as `of` says)
  temple_wall: { name: "Temple wall", drawn: true, like: "dungeon_wall", stand: "dungeon_wall", area: "wells", of: "dungeon_wall" },
  red_cave_wall: { name: "Red cave wall", drawn: true, like: "dungeon_wall", stand: "dungeon_wall", area: "wells", of: "dungeon_wall" },
  bare_ground: { name: "Bare ground", soon: true, like: "dirt", stand: "dirt", area: "pass", story: "thornhog" }, // (where the snow is trodden away: the one ground here that is not slow)
  snow_fence: { name: "Snowed-in fence", soon: true, like: "fence", stand: "fence", area: "pass" }, // (round the jump plot: soonAfter)
  // (the new ground goes here)
  // the hidden places
  packed_earth: { name: "Packed earth", soon: true, stand: "dirt", area: "market", text: "", opts: {} },
  worn_steps: { name: "Worn steps", soon: true, like: "cobbles", stand: "cobbles", area: "steps" },
};
for (const [id, g] of Object.entries(GROUND)) { g.id = id; g.drawn = !!g.drawn; }
/** Whether a ground, prop or decal shows as itself: its art is in, and what it waits for is on. */
const shows = (row, soon) => !!row && (row.drawn || (!!row.soon && !!soon));
export const GROUND_IDS = Object.keys(GROUND);

// ---------- the new props ----------
// `size` [w, h] px and `foot` tiles as battlemap.js prop(); `stand`: the existing prop drawn until its art exists;
// `frames`/`variants` as battlemap; `water`: it stands in shallow water; `story`: the foe it is there because of.
// `breaks` (prototype breakable_props): the family a shot, beam or rolling foe breaks it as (stone, wood, plant,
// crystal); none: it never breaks (landmarks, a secret's props, hazard parts, buildings and anything old and carved).
const P = (name, w, h, foot, stand, o = {}) => ({ name, size: [w, h], foot, stand, frames: 1, variants: 1, ...o });
export const AREA_PROPS = {
  // Lantern bay shore: "salt, lamps, dusk"
  mooring_post: P("Mooring post", 16, 32, 1, "pillar", { story: "fog_gull", breaks: "wood" , drawn: true }),
  net_pole: P("Net pole", 16, 48, 1, "lamp_post", { story: "fog_gull", breaks: "wood" , drawn: true }),
  lobster_pot: P("Lobster pot", 16, 16, 1, "crate", { variants: 2, breaks: "wood" , drawn: true }),
  rowboat: P("Beached rowboat", 48, 32, 3, "log_fallen", { variants: 2, breaks: "wood" , drawn: true }),
  driftwood_arch: P("Driftwood arch", 32, 32, 2, "pillar_fallen", { drawn: true }),
  gull_nest: P("Gull nest", 16, 16, 1, "bush_dry", { story: "fog_gull", breaks: "plant" , drawn: true }),
  wreck_rock: P("Black wreck-rock", 32, 32, 2, "rock_big", { variants: 2, breaks: "stone" , drawn: true }),
  harbour_stump: P("Harbour stump", 16, 32, 1, "pillar", { story: "fog_gull", breaks: "wood" , drawn: true }),
  // the drowned Old Harbour (the World Bible 4.1: the tower itself stands across the water, in the cove)
  old_harbour: P("The drowned Old Harbour", 64, 80, 4, "statue", { landmark: true, drawn: true }),
  // placed by their secrets, not scattered: the beacon chain's four cairns (alt: lit), drawn by the chain itself; and
  // Lou's wreck, the Little Gull (`once`: dressMap puts one on the map, well away from the start, for its secret)
  beacon_cairn: P("Beacon cairn", 16, 32, 1, "stalagmite", { alt: true, area: "shore", secret: "beacon", drawn: true }),
  // (`on`: the ground it is placed on, its whole footing: washed up on the beach, never on the grass; the owner's 8 A)
  little_gull: P("The Little Gull, Lou's wreck", 64, 32, 4, "log_fallen", { area: "shore", secret: "wreck", once: true, drawn: true, on: ["sand", "wet_sand", "shingle"] }),
  // Ember springs: "ash and steam"
  crag: P("Crag", 32, 32, 2, "rock_big_cracked", { variants: 2, breaks: "stone", drawn: true }),
  basin_rim: P("Basin rim", 32, 16, 2, "rock_big_flat", { drawn: true }),
  charred_shrub: P("Charred shrub", 16, 16, 1, "bush_dry", { story: "cinder_newt", breaks: "plant", drawn: true }),
  kiln: P("Potters' kiln", 32, 32, 2, "well", { variants: 2, lit: 4, drawn: true }),
  jar_stack: P("Stack of unfinished jars", 16, 32, 1, "barrel", { story: "jar_keeper", variants: 2, breaks: "stone", drawn: true }),
  lava_fall: P("Lava fall", 96, 96, 6, "obsidian_big", { landmark: true, frames: 4, drawn: true }),
  // Stormwatch tarn: "wind and lightning"
  watchtower_ruin: P("Ruined watchtower", 32, 64, 2, "pillar", { soon: true, story: "tower_rook", variants: 2 }),
  bent_pine: P("Wind-bent pine", 32, 64, 2, "pine_dead", { soon: true, breaks: "wood" }),
  cairn: P("Cairn", 16, 32, 1, "stalagmite", { soon: true, breaks: "stone" }),
  iron_rod: P("Iron rod", 16, 48, 1, "lamp_post", { story: "static_sprite", hazard: "rod" }), // (placed by the hazard)
  great_watchtower: P("Great watchtower with the great bell", 48, 112, 3, "statue_knight", { soon: true, landmark: true }),
  // the bell puzzle: three towers' bells, rung in the order carved on a slate (alt: ringing)
  tower_bell: P("Watch bell", 16, 32, 1, "lamp_post", { soon: true, alt: true, area: "storm", secret: "bells" }),
  carved_slate: P("Carved slate", 16, 16, 1, "boulder", { soon: true, area: "storm", secret: "bells" }),
  // Crystal grotto: "dark, glittering, cold"
  stalactite: P("Stalactite", 16, 32, 1, "stalagmite", { soon: true, breaks: "stone" }),
  geode: P("Geode", 32, 32, 2, "rock_big_cluster", { soon: true, story: "geode_beetle", variants: 2, breaks: "crystal" }),
  glow_thread: P("Glow-worm threads", 16, 32, 1, "crystal", { soon: true, story: "glow_bat", breaks: "plant" }),
  geode_chamber: P("Geode chamber", 96, 80, 6, "rock_big_cracked", { soon: true, landmark: true }),
  singing_crystal: P("Singing crystal", 16, 32, 1, "crystal", { soon: true, frames: 3, alt: true, area: "grotto", secret: "echo" }),
  // Mistmere: "fog, moon, marsh"
  standing_stone: P("Standing stone", 16, 48, 1, "pillar", { soon: true, alt: true }),
  broken_arch: P("Broken arch", 48, 48, 3, "pillar_fallen", { soon: true }),
  blue_caps: P("Blue caps", 16, 16, 1, "mushroom", { soon: true, breaks: "plant" }),
  sunken_statue: P("Sunken statue", 16, 32, 1, "statue_gargoyle", { soon: true, water: true }),
  stone_ring: P("Ring of standing stones", 96, 64, 6, "pillar", { soon: true, landmark: true }),
  half_jar: P("The half jar", 16, 32, 1, "barrel", { soon: true, area: "mistmere", secret: "half_jar" }),
  // Sunken dungeon: "stone, chains, torchlight"
  sluice_gate: P("Sluice gate", 16, 32, 1, "cage", { story: "grate_rats", hazard: "gate" }),
  drowned_candles: P("Drowned candles", 16, 16, 1, "brazier", { soon: true }),
  gargoyle_spout: P("Gargoyle spout", 16, 32, 1, "statue_gargoyle", { soon: true, story: "gargoyle" }),
  name_wall: P("The name wall", 96, 64, 6, "statue_knight", { soon: true, landmark: true, alt: true }), // alt: a name come back
  // Old fort: "banners, walls, wind"
  collector_banner: P("The Collector's banner", 16, 48, 1, "banner", { soon: true, story: "banner_bearer" }),
  broken_gate: P("Broken gate", 48, 32, 3, "pillar_fallen", { soon: true }),
  jar_cart: P("Cart of jars", 32, 32, 2, "cart", { soon: true, story: "jar_keeper", breaks: "wood" }),
  signal_horn: P("Signal horn", 32, 32, 2, "statue", { soon: true }),
  straw_target: P("Straw target", 16, 32, 1, "scarecrow", { soon: true, story: "crossbow_scarecrow", breaks: "plant" }),
  keep_banner: P("The Collector's keep", 64, 112, 4, "throne", { soon: true, landmark: true }),
  // Echo mines: "rails and echoes"
  mine_cart: P("Mine cart", 32, 24, 2, "cart", { soon: true, breaks: "wood" }),
  timber_prop: P("Timber prop", 16, 48, 1, "pillar", { soon: true, story: "echo_bat" }),
  ore_heap: P("Ore heap", 32, 16, 2, "rock_big_flat", { soon: true, story: "ore_slinger", breaks: "stone" }),
  hook_lantern: P("Lantern on a hook", 16, 32, 1, "lamp_post", { soon: true }),
  winch: P("Winch", 32, 32, 2, "well", { soon: true }),
  great_shaft: P("The great shaft", 80, 80, 5, "well", { soon: true, landmark: true }),
  // the marks of two chains, placed by their secrets (advsecrets.js): the fort's numbered pennant (alt: standing) and the
  // mines' chalk arrow (alt: glowing)
  flag: P("Numbered pennant", 16, 32, 1, "banner", { soon: true, alt: true, area: "fort", secret: "map_room" }),
  arrow: P("Chalk arrow", 16, 16, 1, "boulder", { soon: true, alt: true, area: "mines", secret: "chalk" }),
  // The Archive: "ink and jars"
  ladder: P("Ladder", 16, 48, 1, "pillar", { soon: true, breaks: "wood" }),
  book_stack: P("Book stack", 16, 16, 1, "crate", { soon: true, variants: 3, breaks: "wood" }),
  word_jar: P("Word jar", 16, 32, 1, "barrel", { soon: true, story: "jar_keeper", frames: 4 }),
  wax_door: P("Wax-sealed door", 32, 48, 2, "statue", { story: "wax_seal" }),
  giant_quill: P("Giant quill", 16, 64, 1, "banner", { soon: true, story: "quill_knight" }),
  tall_clock: P("Tall clock", 16, 48, 1, "pillar", { soon: true, frames: 2 }),
  reading_hall: P("The reading hall of jars", 112, 96, 7, "shelf_books", { soon: true, landmark: true }),
  collector_desk: P("The Collector's desk", 48, 32, 3, "crate", { soon: true, area: "archive", secret: "desk" }),
  // his secret study (prototype adv_boss_places, bossplaces.js): nowhere else
  study_desk: P("The Collector's desk", 64, 48, 4, "crate", { soon: true }),
  study_shelf: P("Bookshelf", 48, 64, 3, "shelf_books", { soon: true, variants: 2 }),
  ice_pillar: P("Ice pillar", 32, 64, 2, "rock_big_ice", { soon: true, variants: 2 }),
  study_candles: P("Candle stand", 16, 32, 1, "lamp_post", { soon: true, frames: 4 }),
  // the starting areas made from what is already there (prototype adv_starts): existing props under their own names,
  // drawn as the prop they `stand` as until the art chat draws them
  // Cíbola (advcanyon.js stands them where its layout says; sizes are the art brief's)
  canyon_tree: P("Canyon tree", 48, 64, 2, "tree_round", { variants: 2, breaks: "wood", fade: true, drawn: true }),
  canyon_tree_small: P("Young canyon tree", 32, 48, 1, "tree_birch", { breaks: "wood", drawn: true }),
  twisted_tree: P("Twisted tree", 32, 48, 2, "tree_dead", { variants: 2, breaks: "wood", drawn: true }),
  sage_brush: P("Sage brush", 16, 16, 1, "bush", { variants: 3, story: "thornhog", breaks: "plant", drawn: true }),
  dry_brush: P("Dry brush", 16, 16, 1, "bush_dry", { variants: 2, breaks: "plant", drawn: true }),
  spike_plant: P("Spike plant", 16, 32, 1, "cactus_round", { variants: 2, breaks: "plant", drawn: true }),
  reeds_dry: P("Dry reeds", 16, 16, 1, "reeds", { variants: 2, breaks: "plant", drawn: true }),
  hoodoo: P("Rock spire", 16, 48, 1, "stalagmite", { variants: 3, drawn: true }),
  hoodoo_big: P("Rock spires", 32, 64, 2, "rock_big_sandstone", { variants: 2, fade: true, drawn: true }),
  balanced_rock: P("Balanced rock", 32, 48, 2, "rock_big_sandstone", { drawn: true }),
  rock_arch: P("Rock arch", 64, 64, 4, "rock_big_sandstone", { fade: true, drawn: true }), // (seen, not walked through: the arch over the neck is advcanyon-draw.js's)
  red_boulder: P("Red boulder", 16, 16, 1, "boulder", { variants: 3, breaks: "stone", drawn: true }),
  red_rock_big: P("Red rock", 32, 32, 2, "rock_big_sandstone", { variants: 2, drawn: true }),
  red_rock_low: P("Low red rock", 32, 16, 2, "rock_big_flat", { variants: 2, drawn: true }),
  pit_stake: P("Warning stake", 16, 32, 1, "banner", { variants: 2, drawn: true }),
  old_bones: P("Old bones", 32, 16, 2, "rock_big_cluster", { variants: 2, drawn: true }),
  wagon_wreck: P("Wagon wreck", 32, 32, 2, "cart", { variants: 2, breaks: "wood", drawn: true }),
  wagon_wheel: P("Wagon wheel", 16, 16, 1, "crate", { variants: 2, breaks: "wood", drawn: true }),
  trail_cairn: P("Trail cairn", 16, 16, 1, "boulder", { variants: 2, breaks: "stone", drawn: true }),
  // (in the caves)
  red_stalagmite: P("Red stalagmite", 16, 32, 1, "stalagmite", { variants: 3, drawn: true }),
  cave_rubble: P("Fallen roof slabs", 32, 16, 2, "rock_big_flat", { variants: 2, breaks: "stone", drawn: true }),
  cave_roots: P("Dry roots", 16, 32, 1, "stalagmite", { variants: 2, drawn: true }),
  ...Object.fromEntries([1, 2, 3].map((k) => [`mossy_column_${k}`, P("Broken column", 48, 64, 1, "pillar", { drawn: true })])), // (the Mumbler's hall)
  carved_post: P("Carved post", 16, 32, 1, "pillar", { variants: 3, drawn: true }),
  lamp_bowl: P("Lamp bowl", 16, 32, 1, "brazier", { frames: 4, drawn: true }),
  fallen_block: P("Fallen block", 16, 16, 1, "boulder", { variants: 2, drawn: true }),
  broken_column: P("Broken column", 32, 32, 2, "pillar_fallen", { variants: 2, drawn: true }),
  old_camp: P("A long-cold camp", 32, 32, 2, "sacks", { drawn: true }),
  // (inside the temple: what its keepers left)
  temple_brazier: P("Temple brazier", 16, 32, 1, "brazier", { frames: 4, drawn: true }),
  temple_jar: P("Clay jar", 16, 16, 1, "barrel", { variants: 3, drawn: true }),
  temple_bench: P("Stone bench", 32, 16, 2, "bench", { drawn: true }),
  temple_shrine: P("The shrine on the temple", 96, 80, 6, "rock_big_sandstone", { landmark: true }),
  pass_post: P("Way post", 16, 32, 1, "lamp_post", { soon: true, frames: 2 }), // (a lit post until drawn: a tavern's sign has no place on a mountain)
  snow_cairn: P("Snow cairn", 16, 32, 1, "rock_big_cluster", { soon: true, breaks: "stone" }),
  pass_stone: P("Milestone, its name worn off", 16, 32, 1, "boulder_ice", { soon: true }),
  pass_marker: P("The pass marker", 96, 112, 6, "rock_big_ice", { soon: true, landmark: true }),
  // (with the new art only: AREAS.pass soonProps)
  snow_rock: P("Snow-capped rock", 32, 32, 2, "rock_big", { soon: true, variants: 2 }),
  snow_rock_low: P("Drifted rock shelf", 32, 16, 2, "rock_big_flat", { soon: true, variants: 2 }),
  snow_boulder: P("Snowy boulder", 16, 16, 1, "boulder", { soon: true, variants: 2, breaks: "stone" }),
  frost_brush: P("Frozen brush", 16, 16, 1, "bush_dry", { soon: true, variants: 2, breaks: "plant" }),
  // High pass's frosted trees (the owner, 2026-12-23: "the trees need to be frosted trees", then "twice as big").
  // The six small ones are drawn (the art chat, 97f0de963; the winter village uses the same pictures, so they stay as
  // they are). The double-size ones High pass stands carry the same names ending in _big (notes:
  // adventure-canyon-art-brief.md (a)): all six are drawn (five in 008181b41, the bare tree in 30887b1e4).
  // `fade`: twice a creature's height and more, so one thins while the player's creature or a foe is behind its
  // crown (livebattle-ui.js drawProp). `apart`: tiles kept between two of these, so the big crowns stand alone.
  frost_pine: P("Frosted pine", 32, 64, 2, "pine_snowy", { breaks: "wood", drawn: true }),
  frost_spruce: P("Frosted spruce", 32, 80, 2, "pine_tall", { breaks: "wood", drawn: true }),
  snow_ghost: P("Buried fir", 32, 48, 2, "pine", { breaks: "wood", drawn: true }),
  hoarfrost_tree: P("Hoarfrost tree", 48, 64, 2, "tree_bare_snowy", { breaks: "wood", drawn: true }),
  frost_sapling: P("Frosted sapling", 16, 32, 1, "pine_dead", { breaks: "wood", drawn: true }),
  frost_log: P("Frosted log", 48, 32, 3, "log_fallen", { breaks: "wood", drawn: true }),
  frost_pine_big: P("Frosted pine", 64, 128, 2, "frost_pine", { breaks: "wood", fade: true, apart: 4, drawn: true }),
  frost_spruce_big: P("Frosted spruce", 64, 160, 2, "frost_spruce", { breaks: "wood", fade: true, apart: 4, drawn: true }),
  snow_ghost_big: P("Buried fir", 64, 96, 3, "snow_ghost", { breaks: "wood", fade: true, apart: 4, drawn: true }),
  hoarfrost_tree_big: P("Hoarfrost tree", 96, 128, 2, "hoarfrost_tree", { breaks: "wood", fade: true, apart: 5, drawn: true }),
  frost_sapling_big: P("Frosted sapling", 32, 64, 1, "frost_sapling", { breaks: "wood", drawn: true }),
  frost_log_big: P("Frosted log", 96, 64, 4, "frost_log", { breaks: "wood", drawn: true }),
  // (the new props go here)
  // The Quiet Market
  caravan_wagon: P("Caravan wagon", 48, 48, 3, "vendor_cart", { soon: true }),
  hollin_wagon: P("Hollin's wagon, hung with lanterns", 64, 64, 4, "vendor_cart", { soon: true, landmark: true, frames: 4 }),
  // The Lost Steps
  broken_railing: P("Broken railing", 32, 16, 2, "pillar_fallen", { soon: true }),
  milestone: P("Carved milestone", 16, 32, 1, "pillar", { soon: true }),
  fog_view: P("Where the fog came from", 96, 96, 6, "rock_big_ice", { soon: true, landmark: true }),
  washing_shrine: P("The washing shrine", 32, 48, 2, "statue", { soon: true, frames: 4, area: "steps", secret: "wash" }),
};
for (const [id, p] of Object.entries(AREA_PROPS)) { p.id = id; p.drawn = !!p.drawn; }
/** Decals (lying flat, blocking nothing): `on` the grounds they may lie on; `stand` the existing decal drawn till then. */
export const AREA_DECALS = {
  ink_marks: { on: ["cave_floor", "crystal_floor"], stand: "pebbles", soon: true, story: "quill_knight" },
  sea_glass: { on: ["wet_sand", "sand", "shingle"], stand: "shells", drawn: true, story: "lampshell" },
  broken_lantern: { on: ["wet_sand", "sand", "shingle"], stand: "pebbles", drawn: true, story: "lampshell" },
  sand_mound: { on: ["wet_sand", "sand"], stand: "pebbles", drawn: true, story: "lampshell" }, // (dig one: advsecrets "mound")
  heather_ring: { on: ["heather"], stand: "tuft", soon: true, story: "storm_ram" },
  coal_bed: { on: ["ash"], stand: "cinders", drawn: true, story: "ember_tick" },
  moon_lily: { on: ["marsh", "black_water", "still_pool"], stand: "lily_pads", soon: true, water: true, story: "moon_moth" },
  dropped_shield: { on: ["broken_flags", "rubble", "dirt", "grass"], stand: "rubble", soon: true, story: "shield_guard" },
  chalk_arrow: { on: ["timber_floor", "cave_floor", "rubble"], stand: "crack", soon: true, story: "echo_bat" },
  ink_crumbs: { on: ["ink_boards", "parchment_floor"], stand: "pebbles", soon: true, story: "index_mites" },
  half_label: { on: ["ink_boards", "parchment_floor"], stand: "straw", soon: true, story: "index_mites" },
  footprints: { on: ["stone_floor", "flooded_floor"], stand: "crack", soon: true, story: "empty_helm" },
  frost_grass: { on: ["snow", "bare_ground"], stand: "tuft", soon: true }, // (AREAS.pass soonDecals)
  rug: { on: ["packed_earth"], stand: "rug" },
  // Cíbola (advcanyon.js lays them where its layout says; each stands in for the built-in decal named)
  pebbles_red: { on: ["red_earth", "red_earth_pale", "river_bed"], stand: "pebbles", drawn: true },
  earth_cracks: { on: ["red_earth", "red_earth_pale"], stand: "crack", drawn: true },
  scree: { on: ["red_earth", "red_earth_pale", "slickrock"], stand: "rubble", drawn: true }, // (directly below a wall)
  sand_drift: { on: ["red_earth", "red_earth_pale", "court_flags"], stand: "pebbles", drawn: true },
  dry_tuft: { on: ["red_earth", "red_earth_pale"], stand: "tuft", drawn: true },
  canyon_grass: { on: ["red_earth", "red_earth_pale"], stand: "tuft", drawn: true },
  stream_pebbles: { on: ["river_bed"], stand: "pebbles", drawn: true },
  old_tracks: { on: ["red_earth", "red_earth_pale"], stand: "twigs", drawn: true },
  small_bones: { on: ["red_earth", "red_earth_pale", "red_cave_floor"], stand: "bones", drawn: true },
  court_weeds: { on: ["court_flags"], stand: "tuft", drawn: true },
  court_broken_flag: { on: ["court_flags"], stand: "crack", drawn: true },
  court_carving: { on: ["court_flags"], stand: "crack", drawn: true },
  temple_dust: { on: ["temple_floor"], stand: "rubble", drawn: true }, // (directly below a wall)
  floor_dust: { on: ["temple_floor"], stand: "crack", drawn: true },
  cave_stones: { on: ["red_cave_floor"], stand: "pebbles", drawn: true },
  cracked_pan: { on: ["red_earth", "red_earth_pale"], stand: "crack", size: [32, 32], drawn: true }, // (two tiles each way)
  sand_ripples: { on: ["red_sand", "red_earth"], stand: "pebbles", size: [32, 32], drawn: true },
};
for (const [id, d] of Object.entries(AREA_DECALS)) { d.id = id; d.drawn = !!d.drawn; }

// ---------- the areas ----------
// tier: 1-3 a run's first three zones, 4 the deep places (its last zones: RUN_STAGES), 5 the Archive (final),
// 0 a hidden place behind the sealed third door (the clock stops there). flag: the prototype row it needs.
// theme: the battle map theme it is built on (its own `adv_*` theme once battlemap.js has one). pond: the fishing pond
// whose spot it is (locked until that pond is open: fishing progress opens areas, never strength). word: the road's
// name on its door, as meanings to look up in the language you're learning, first found wins (4.1). ramps: Resurrect
// 64 colours it leans on (4.2). light / weather: the screen's (pondscenes.js weather names where they match).
// hazard: advhazards.js AREA_HAZARDS. foes: advfoes.js AREA_FOES (the foes team's). guardian: the advfoes.js GUARDIANS
// key (the area's own id), boss: its art. secrets: advsecrets.js SECRET_KINDS rows, which the engine places.
/** How often an area of tier 2-4 hides a fog portal to the Lost Steps (advsecrets.js portal; the doors then show it). */
export const PORTAL_CHANCE = 0.2;
export const AREAS = {
  shore: {
    name: "Lantern bay shore", tier: 1, flag: "adventure_spots", theme: "shore", cols: 84, rows: 50, pond: "tide", element: "tide",
    word: ["sea", "beach", "light"], feel: "the coast the light can't reach", light: "dusk", weather: "rain",
    ramps: ["0b5e65", "0b8a8f", "30e1b9", "ab947a", "e6904e", "f9c22b"],
    recipe: [
      ["coast", ["sand"], "wet_sand", ["deep_water", "shallows"], 3, 0.9], // (wet sand along the open sea only: openSea)
      ["blob", ["shallows"], "kelp_bed", 4, 2],
      ["blob", ["sand", "wet_sand"], "rock_pool", 5, 1.2],
      ["noise", ["sand"], "shingle", 0.18, 6],
    ],
    props: [["mooring_post", 2], ["harbour_stump", 2], ["wreck_rock", 2], ["net_pole", 1.5], ["lobster_pot", 2], ["rowboat", 1], ["driftwood_arch", 1], ["gull_nest", 1.5]],
    propOn: ["sand", "wet_sand", "shingle", "grass"], density: 0.012,
    decals: [["sea_glass", 2], ["broken_lantern", 2], ["sand_mound", 1]], landmark: "old_harbour",
    air: ["spray", "gull_shadow", "lamp_glow"], sound: "surf, a buoy bell clanking off-beat, gull cries that stop halfway", hazard: "tide",
    variants: [
      { id: "dusk", light: "dusk", weather: "rain" },
      { id: "high_tide", light: "dusk", weather: "none", tune: { tide: { every: [60, 75], reach: 5 } }, look: "flooded" },
      { id: "night", light: "night", weather: "rain", loop: true },
    ],
    guardian: "shore", boss: "tide_leviathan",
    secrets: [{ kind: "beacon" }, { kind: "wreck" }, { kind: "stair" }, { kind: "mound", n: 3 }, { kind: "tide_gates", chance: 0.5 }],
  },
  willow: { // (built by the engine lead: battlemap.js theme "willow", advbattle.js; listed here so doors and the run can name it)
    name: "Willow falls", tier: 1, flag: "adventure", theme: "willow", cols: 84, rows: 50, pond: "grove", element: "grove",
    word: ["river", "water", "tree"], feel: "green, wet, loud", light: "day", weather: "rain",
    ramps: ["165a4c", "239063", "1ebc73", "0b8a8f", "ffffff"], recipe: [], props: [], decals: [], landmark: "great_falls",
    air: ["spray", "firefly", "rainbow"], sound: "the falls' roar", hazard: "current",
    variants: [{ id: "day", light: "day", weather: "rain" }, { id: "dusk", light: "dusk", weather: "none" }, { id: "night", light: "night", weather: "rain", loop: true }],
    guardian: "willow", boss: "silat", built: true,
    // (the engine reads these rows: advbattle.js SECRETS, CROSSINGS and MARKS; numbers tuned by the engine lead's sim)
    secrets: [
      { kind: "tunnel", guard: "thornhog", guards: 2, r: 0 },
      { kind: "fairy", guard: "puffcap", guards: 1, r: 22, heal: 0.04 },
      { kind: "falls", guards: 0 },
    ],
    crossings: { bridges: 2, logs: 1, race: 1, pads: 1 },
    marks: { trails: 1, nests: 3, nestLetters: 8, logEvery: [7, 11], logsMax: 3, logHit: 0.04 },
  },
  // ---- the starting areas made from what is already there (prototype adv_starts; the owner, 2026-12-23: "We should
  // also have some variety in starting stages too ... we should create more"). Each is an existing map theme with
  // existing tiles, props (under names of their own, AREA_PROPS) and three borrowed first-area foes (advfoes.js
  // BORROWED), and borrows a first-area guardian until the art chat draws its own. Where runs may start: advstarts.js.
  wells: { // (Cíbola, the canyon: laid out by hand, advcanyon.js; the id is Dry wells', which it replaces, so saves and the other builders' rows keep working)
    name: "Cíbola", // (decided by the owner, 2026-12-23; with the accent, never translated; kept in this one place)
    tier: 1, flag: "adv_starts", theme: "desert", built: true, layout: "canyon", cols: 100, rows: 67, pond: null, element: "ember",
    word: ["canyon", "river", "gold"], feel: "the city they came looking for, and never found", light: "day", weather: "none",
    ramps: ["6e2727", "b33831", "cd683d", "fbb954"],
    recipe: [], props: [], propOn: [], density: 0, decals: [], landmark: "temple_shrine",
    air: ["dust", "heat_shimmer"], sound: "wind in the canyon, a thin stream over stones", hazard: null,
    redGround: true, // (its floor is red and orange: attack marks get a white edge in place of the red one, loose letters and red or orange foes a thin pale rim by day and at dusk; advbattle view().adv.redGround)
    pace: 0.5, // (the foe director's speed here: a canyon's narrow ways bring every foe to the creature sooner, so at the usual speed it paid and hurt more than a first area may; measured by --real)
    variants: [
      { id: "day", light: "day", weather: "none" },
      { id: "golden", light: "warm", weather: "dust", glow: 0.35 }, // (late in the day: dust in the low light, and the glint of gold on the shrine's roof shows; `glow`: about a third of a warm look's orange glow, as the ground here is orange already and things sank into it)
      { id: "after_rain", light: "day", weather: "none", look: "flooded" }, // (the whole river bed runs)
      { id: "night", light: "night", weather: "none", loop: true },
    ],
    guardian: "willow", boss: "silat", // (borrowed until the foes session's El Testigo is merged)
    secrets: [], // (its secrets stand where the layout says: advcanyon.js, placed by advbattle.js layCanyon)
  },
  pass: { // (the snow map: snow, ice and frozen pools under dark pines; snow is slow to walk, the bare patches are not)
    name: "High pass", // (a working name, kept in this one place: every place's name is being chosen again from the cultures of the app's languages)
    tier: 1, flag: "adv_starts", theme: "snow", cols: 84, rows: 50, pond: null, element: "tide",
    word: ["snow", "mountain", "road"], feel: "the road the fog came down", light: "day", weather: "snow",
    ramps: ["c7dcd0", "9babb2", "7f708a", "0b8a8f"],
    recipe: [["noise", ["snow"], "bare_ground", 0.2, 5]],
    soonProps: [["snow_rock", 1.4], ["snow_rock_low", 1.2], ["snow_boulder", 1.6], ["frost_brush", 1.6]], soonDecals: [["frost_grass", 1]], soonAfter: { fence: "snow_fence" },
    // (fewer, bigger trees: the snow map's own pines and bare trees go, about 130 of them, and about 45 frosted
    // ones twice the size stand in their place, each alone, with saplings and a log or two between)
    clear: ["pine", "pine_snowy", "pine_tall", "pine_dead", "tree_bare_snowy"],
    props: [["frost_pine_big", 3], ["frost_spruce_big", 2], ["snow_ghost_big", 1.5], ["hoarfrost_tree_big", 1.2], ["frost_sapling_big", 2.5], ["frost_log_big", 0.8], ["pass_post", 0.7], ["snow_cairn", 1.4], ["pass_stone", 1.4]],
    propOn: ["snow", "bare_ground"], density: 0.02,
    decals: [], landmark: "pass_marker",
    air: ["snowfall"], sound: "wind over the pass, snow sliding off a branch", hazard: null,
    variants: [
      { id: "snow", light: "day", weather: "snow" },
      { id: "clear", light: "day", weather: "none" },
      { id: "thaw", light: "day", weather: "none", look: "flooded" },
      { id: "night", light: "night", weather: "snow", loop: true },
    ],
    guardian: "shore", boss: "tide_leviathan", // (borrowed: the Tide leviathan, by the frozen water)
    secrets: [{ kind: "cairn", guards: 2 }], // (a cairn kept by two of its foes: a satchel tucked inside)
  },
  // (the new rows go here, one area a commit)
  ember: {
    name: "Ember springs", tier: 2, flag: "adventure_spots", theme: "volcanic", cols: 84, rows: 50, pond: "ember", element: "ember",
    word: ["fire", "hot", "stone"], feel: "the fires that lost their rhythm", light: "warm", weather: "steam",
    ramps: ["3e3546", "625565", "b33831", "fb6b1d", "f9c22b", "0b5e65", "0b8a8f"],
    recipe: [
      ["near", ["ash", "dirt"], "cooled_crust", ["lava"], 1, 0.35],
      ["swap", ["dirt"], "cooled_crust", 1],
      ["blob", ["ash"], "mineral_pool", 3, 1.6],
    ],
    props: [["crag", 3], ["basin_rim", 1.5], ["charred_shrub", 2], ["kiln", 1], ["jar_stack", 1.5]], propOn: ["ash", "cooled_crust", "high"], density: 0.012,
    decals: [["coal_bed", 2]], landmark: "lava_fall",
    air: ["embers", "heat_shimmer", "steam_column"], sound: "slow deep breathing from the vents, hiss and crackle", hazard: "vents",
    variants: [
      { id: "steam", light: "warm", weather: "steam" },
      { id: "burnt", light: "warm", weather: "ash", look: "burnt", tune: { vents: { count: [7, 9] } } },
      { id: "night", light: "night", weather: "steam", loop: true },
    ],
    guardian: "ember", boss: "ifrit",
    secrets: [{ kind: "lava_tube", guards: 2, guard: "vent_toad" }, { kind: "kiln" }, { kind: "bathhouse", chance: 0.5 }, { kind: "portal", chance: PORTAL_CHANCE }],
  },
  storm: {
    name: "Stormwatch tarn", tier: 2, flag: "adventure_spots", theme: "meadow", cols: 84, rows: 50, pond: "spark", element: "spark",
    word: ["storm", "rain", "wind"], feel: "the watch with no one to call it", light: "dusk", weather: "storm",
    ramps: ["323353", "484a77", "4d65b4", "676633", "a2a947", "f9c22b"],
    recipe: [
      ["swap", ["grass", "flowers"], "heather", 0.55],
      ["swap", ["tall_grass"], "heather", 1],
      ["swap", ["mud"], "peat", 1],
      ["swap", ["high"], "slate_shelf", 1],
      ["swap", ["shallows"], "tarn_shallows", 1],
    ],
    soonWater: "tarn_shallows",
    props: [["watchtower_ruin", 1.5], ["bent_pine", 3], ["cairn", 2]], propOn: ["heather", "grass", "slate_shelf", "peat"], density: 0.012,
    decals: [["heather_ring", 2]], landmark: "great_watchtower",
    air: ["slanting_rain", "mist", "flash"], sound: "wind across the heather, a cracked bell, thunder", hazard: "lightning",
    variants: [
      { id: "rain", light: "dusk", weather: "storm" },
      { id: "thunder", light: "night", weather: "storm", tune: { lightning: { every: [3, 5] } } },
      { id: "mist", light: "day", weather: "fog", tune: { lightning: { every: [6, 9] } } },
    ],
    guardian: "storm", boss: "marid",
    secrets: [{ kind: "bells" }, { kind: "cairn", guards: 2, guard: "storm_ram" }, { kind: "word_stones", chance: 0.5 }, { kind: "portal", chance: PORTAL_CHANCE }],
  },
  grotto: {
    name: "Crystal grotto", tier: 3, flag: "adventure_spots", theme: "cave", cols: 84, rows: 50, pond: "stone", element: "stone",
    word: ["cave", "stone", "dark"], feel: "the dark under the hill", light: "dark", weather: "drips",
    ramps: ["323353", "484a77", "4d9be6", "8fd3ff", "cf657f", "f68181"],
    recipe: [
      ["swap", ["crystals"], "crystal_floor", 1],
      ["swap", ["shallows"], "still_pool", 1],
      ["noise", ["shadow", "cave_floor"], "glow_moss", 0.08, 5],
    ],
    soonWater: "still_pool",
    props: [["stalactite", 3], ["geode", 2], ["glow_thread", 2]], propOn: ["cave_floor", "shadow", "crystal_floor", "glow_moss"], density: 0.014,
    decals: [["ink_marks", 1]], landmark: "geode_chamber",
    air: ["drips", "crystal_glint"], sound: "drips, and a hum that changes note past each crystal", hazard: "dark",
    variants: [
      { id: "dark", light: "dark", weather: "drips" },
      { id: "flooded", light: "dark", weather: "drips", look: "flooded" },
      { id: "deep", light: "dark", weather: "none", loop: true, tune: { dark: { see: 64 } } },
    ],
    guardian: "grotto", boss: "geode_warden",
    secrets: [{ kind: "echo" }, { kind: "ink_shaft" }, { kind: "portal", chance: PORTAL_CHANCE }],
  },
  mistmere: {
    name: "Mistmere", tier: 3, flag: "adventure_spots", theme: "night", cols: 84, rows: 50, pond: "dusk", element: "dusk",
    word: ["fog", "moon", "night"], feel: "where the wisps lost their places", light: "night", weather: "fog",
    ramps: ["45293f", "6b3e75", "a884f3", "c7dcd0", "ffffff", "4d9be6"],
    recipe: [
      ["swap", ["grass"], "marsh", 0.5],
      ["swap", ["tall_grass"], "reed_bed", 1],
      ["swap", ["deep_water"], "black_water", 1],
      ["swap", ["bridge"], "boardwalk", 1],
    ],
    soonRecipe: [["swap", ["shallows"], "black_shallows", 1]], soonWater: "black_shallows", soonBed: "marsh", soonAfter: { deep_water: "black_water" },
    props: [["standing_stone", 2.5], ["broken_arch", 1], ["blue_caps", 2.5], ["sunken_statue", 0.8]], propOn: ["grass", "marsh", "shadow", "flowers"], density: 0.012,
    decals: [["moon_lily", 3]], landmark: "stone_ring",
    air: ["fog_bank", "wisps", "moon_glow"], sound: "almost none: muffled steps, the music drops away, a far bell", hazard: "fog",
    variants: [
      { id: "fog", light: "night", weather: "fog" },
      { id: "moonlit", light: "night", weather: "none", tune: { fog: { banks: [1, 2] } } },
      { id: "drowned", light: "night", weather: "rain", look: "flooded" },
    ],
    guardian: "mistmere", boss: "nasnas",
    secrets: [{ kind: "ring" }, { kind: "half_jar" }, { kind: "word_stones", chance: 0.5 }, { kind: "portal", chance: PORTAL_CHANCE }],
  },
  dungeon: {
    name: "Sunken dungeon", tier: 4, flag: "adventure_deep", theme: "dungeon", cols: 84, rows: 50, pond: null, element: "mixed",
    word: ["prison", "chain", "key"], feel: "the names under the road", light: "dim", weather: "drips",
    ramps: ["3e3546", "625565", "9babb2", "fb6b1d", "547e64"],
    recipe: [
      ["near", ["stone_floor"], "flooded_floor", ["dungeon_wall"], 1, 0.25],
      ["blob", ["stone_floor"], "flooded_floor", 5, 2.5],
      ["noise", ["stone_floor"], "drain_grate", 0.03, 2],
    ],
    soonRecipe: [["swap", ["shallows"], "flooded_floor", 1]], // (with the new art: one water, not two)
    props: [["drowned_candles", 2], ["gargoyle_spout", 1.5]], propOn: ["stone_floor", "cobbles"], density: 0.008,
    decals: [["footprints", 1]], landmark: "name_wall",
    air: ["torch_flicker", "drips", "dust"], sound: "a low murmur, almost words; dripping; chains", hazard: "gates",
    variants: [
      { id: "torchlit", light: "dim", weather: "drips" },
      { id: "flooded", light: "dim", weather: "drips", look: "flooded" },
      { id: "dark", light: "dark", weather: "none", loop: true },
    ],
    guardian: "dungeon", boss: "mumbler",
    secrets: [{ kind: "grate" }, { kind: "sluice" }, { kind: "plates", chance: 0.6 }, { kind: "portal", chance: PORTAL_CHANCE }],
  },
  fort: {
    name: "Old fort", tier: 4, flag: "adventure_deep", theme: "fortress", cols: 84, rows: 50, pond: null, element: "mixed",
    word: ["castle", "wall", "flag"], feel: "the Collector's stronghold", light: "dusk", weather: "wind",
    ramps: ["625565", "9babb2", "6b3e75", "905ea9", "ae2334", "e83b3b"],
    recipe: [
      ["swap", ["cobbles"], "broken_flags", 1],
      ["noise", ["stone_floor", "dirt"], "rubble", 0.12, 4],
      ["noise", ["grass", "dirt"], "scorched_floor", 0.06, 5],
    ],
    props: [["collector_banner", 2], ["jar_cart", 1], ["signal_horn", 0.5], ["straw_target", 1.5], ["broken_gate", 0.6]], propOn: ["grass", "dirt", "broken_flags", "stone_floor", "rubble"], density: 0.01,
    decals: [["dropped_shield", 2]], landmark: "keep_banner",
    air: ["flags", "ash"], sound: "banners snapping, a horn's crackling noise", hazard: "slits",
    variants: [
      { id: "dusk", light: "dusk", weather: "wind" },
      { id: "burnt", light: "warm", weather: "ash", look: "burnt" },
      { id: "night", light: "night", weather: "wind", loop: true },
    ],
    guardian: "fort", boss: "static",
    secrets: [{ kind: "postern", guards: 3, guard: "shield_guard" }, { kind: "map_room" }, { kind: "plates", chance: 0.6 }, { kind: "portal", chance: PORTAL_CHANCE }],
  },
  mines: {
    name: "Echo mines", tier: 4, flag: "adventure_deep", theme: "cave", cols: 84, rows: 50, pond: null, element: "stone",
    word: ["mine", "gold", "stone"], feel: "the mines that echo the wrong thing", light: "dark", weather: "dust",
    ramps: ["4c3e24", "9e4539", "cd683d", "f9c22b", "c7dcd0", "625565"],
    recipe: [
      ["swap", ["crystals"], "ore_rock", 1],
      ["swap", ["shadow"], "timber_floor", 0.5],
      ["swap", ["ice"], "cave_floor", 1],
      ["lines", ["cave_floor", "timber_floor", "shadow", "ore_rock", "high"], "rails", 3, 14],
    ],
    props: [["mine_cart", 1], ["timber_prop", 3], ["ore_heap", 2], ["hook_lantern", 1.5], ["winch", 0.5]], propOn: ["cave_floor", "timber_floor", "shadow"], density: 0.012,
    decals: [["chalk_arrow", 1.5]], landmark: "great_shaft",
    air: ["dust_motes", "lantern_swing"], sound: "your own footsteps coming back a moment late; rails creaking", hazard: "carts",
    variants: [
      { id: "lanterns", light: "dark", weather: "dust" },
      { id: "collapsed", light: "dark", weather: "dust", look: "collapsed", tune: { rock: { every: [4, 7] } } },
      { id: "flooded", light: "dark", weather: "drips", look: "flooded" },
    ],
    guardian: "mines", boss: "blank_page",
    secrets: [{ kind: "shaft", guards: 2, guard: "ore_slinger" }, { kind: "chalk" }, { kind: "lantern_chain", chance: 0.6 }, { kind: "portal", chance: PORTAL_CHANCE }],
  },
  archive: {
    name: "The Archive", tier: 5, flag: "adventure_archive", theme: "dungeon", cols: 84, rows: 50, pond: null, element: "all",
    word: ["library", "book", "word"], feel: "the Collector's house", light: "purple", weather: "none",
    ramps: ["2e222f", "45293f", "6b3e75", "a884f3", "c7dcd0", "ae2334"],
    recipe: [
      ["swap", ["dungeon_wall"], "shelf_wall", 1],
      ["swap", ["stone_floor", "cobbles", "cave_floor"], "ink_boards", 1],
      ["noise", ["ink_boards"], "parchment_floor", 0.25, 6],
      ["swap", ["shallows"], "ink_pool", 1],
      ["swap", ["spikes"], "ink_boards", 1],
    ],
    soonBase: "ink_boards", soonWays: { over: "ink_pool", with: "ink_boards" }, // (with the new art: the boards lie under everything; and as ink blocks the way then, boards run through it wherever it would cut one)
    props: [["book_stack", 3], ["word_jar", 2], ["ladder", 1.5], ["giant_quill", 0.6], ["tall_clock", 0.4]], propOn: ["ink_boards", "parchment_floor"], density: 0.012,
    decals: [["ink_crumbs", 2], ["half_label", 1.5]], landmark: "reading_hall",
    air: ["floating_letters", "jar_dust"], sound: "silence, a clock ticking, a pen scratching somewhere", hazard: "ink",
    variants: [{ id: "jars", light: "purple", weather: "none" }, { id: "ink_flood", light: "purple", weather: "none", tune: { ink: { every: [12, 18] } } }],
    guardian: "archive", boss: "word_collector",
    secrets: [{ kind: "desk" }],
  },
  market: {
    name: "The Quiet Market", tier: 0, flag: "adventure_deep", theme: "village", cols: 44, rows: 28, pond: null, element: null, hidden: true,
    word: ["market", "shop", "lantern"], feel: "the caravan in the fog", light: "dusk", weather: "fog",
    ramps: ["ae2334", "e83b3b", "fdcbb0", "f9c22b", "905ea9", "a884f3"],
    recipe: [["swap", ["grass", "dirt", "tall_grass", "flowers"], "packed_earth", 0.7]],
    props: [["caravan_wagon", 2]], propOn: ["packed_earth", "grass"], density: 0.01, decals: [["rug", 2]], landmark: "hollin_wagon",
    air: ["slow_wisps"], sound: "Lark's song, soft, from the middle of the ring", hazard: null, clockStops: true, variants: [{ id: "lanterns", light: "dusk", weather: "fog" }], guardian: null,
  },
  steps: {
    // (`words`: the door to it turns up only once this many words are known, glyph chapters kept: the owner's answer on
    // the Lost Steps, 2026-12-13, "A" at 1,000 words; the village's own North Road steps open at the same 1,000, glyph.js
    // CHAPTERS, swapped with the Lantern Tower the same day)
    name: "The Lost Steps", tier: 0, flag: "adventure_archive", words: 1000, theme: "snow", cols: 44, rows: 28, pond: null, element: "dusk", hidden: true,
    word: ["stairs", "road", "snow"], feel: "the road beyond the Overlook", light: "dusk", weather: "snow",
    ramps: ["ffffff", "c7dcd0", "8fd3ff", "4d9be6", "a884f3"],
    recipe: [["swap", ["high", "ice"], "worn_steps", 0.8]],
    props: [["broken_railing", 2], ["milestone", 1.5]], propOn: ["snow", "worn_steps"], density: 0.01, decals: [], landmark: "fog_view", soonAfter: { fence: "snow_fence" },
    air: ["snowfall", "wisps"], sound: "wind over snow, small wisp chimes", hazard: null, clockStops: true, variants: [{ id: "snowfall", light: "dusk", weather: "snow" }, { id: "clear", light: "night", weather: "none" }],
    guardian: null,
    secrets: [{ kind: "wash" }],
  },
};
for (const [id, a] of Object.entries(AREAS)) a.id = id;
export const AREA_IDS = Object.keys(AREAS);
/** The foes who live in each area (plan 6.6), named here so the art and the ground can be checked against them; the
 * foes team's advfoes.js AREA_FOES is what the game plays. */
export const LOCALS = {
  shore: ["lampshell", "tide_jelly", "fog_gull"], willow: ["thornhog", "puffcap", "lily_leaper"],
  ember: ["cinder_newt", "ember_tick", "vent_toad"], storm: ["static_sprite", "storm_ram", "tower_rook"],
  grotto: ["geode_beetle", "glow_bat", "crystal_lurker"], mistmere: ["lure_wisp", "bog_maw", "moon_moth"],
  dungeon: ["empty_helm", "grate_rats", "gargoyle"], fort: ["banner_bearer", "crossbow_scarecrow", "shield_guard"],
  mines: ["echo_bat", "cave_grub", "ore_slinger"], archive: ["index_mites", "shelf_golem"], market: [], steps: [],
  // (the starting areas, prototype adv_starts: borrowed foes, advfoes.js BORROWED)
  pass: ["thornhog", "tide_jelly", "lampshell"],
  wells: ["lampshell", "thornhog", "fog_gull"],
};
export const MAKINGS = ["inkling", "page_wisp", "jar_keeper", "hush_moth", "wax_seal", "quill_knight"];

// ---------- which areas can be played ----------
/**
 * Whether area `id` can be played: its prototype row is on, and its fishing spot's pond is open (a spot stays locked in
 * Adventure until its pond is open in fishing, the plan 4). `feature(id)` and `pondOpen(pondId)` come from the game.
 */
export function areaOpen(id, opts = {}) {
  return !lockOf(id, opts);
}
/** Why an area is locked, for the door's glimpse: {flag}, {pond} or {words} (known words still needed: `known()`
 * gives how many the player knows, as the glyph chapters kept count them; not given, no area waits on words), or null. */
export function lockOf(id, { feature = () => false, pondOpen = () => true, known = () => Infinity } = {}) {
  const a = AREAS[id];
  if (!a) return { missing: true };
  if (!feature("adventure") || (a.flag !== "adventure" && !feature(a.flag))) return { flag: a.flag };
  if (a.pond && !pondOpen(a.pond)) return { pond: a.pond };
  if (a.words && !(Number(known()) >= a.words)) return { words: a.words };
  return null;
}

// ---------- seeds and variants ----------
/** A small seeded random (mulberry32), so an area's dressing is the same for the same seed. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** The area's look this time: one of its variants by the seed; loop 2 and on ("Go deeper") brings the night ones.
 * `mixed` (prototype adv_looks): a run's area seeds are always a multiple of 8 (adventure.js areaSeed), so by the seed's
 * own remainder an area with two looks only ever wore the first: no high tide at Lantern bay, no dusk at Willow falls.
 * With it the seed is stirred first and every look has its turn. The map's own seed, and so its ground, stays the same. */
export function pickVariant(id, seed = 0, loop = 0, mixed = false) {
  const a = AREAS[id];
  if (!a || !a.variants.length) return null;
  const pool = loop > 0 ? a.variants.filter((v) => v.loop || v.light === "night") : a.variants.filter((v) => !v.loop);
  const list = pool.length ? pool : a.variants;
  return list[(mixed ? Math.floor(seeded(seed ^ 0x10075)() * list.length) : seed >>> 0) % list.length];
}

// ---------- dressing a map ----------
const NEAR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** A smooth noise 0..1 over tiles, `scale` tiles across a lump. */
function noise(rand, cols, rows, scale) {
  const gw = Math.ceil(cols / scale) + 2, gh = Math.ceil(rows / scale) + 2, g = Array.from({ length: gw * gh }, () => rand());
  return (x, y) => {
    const fx = x / scale, fy = y / scale, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy;
    const s = (a, b) => g[(iy + b) * gw + ix + a];
    const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
    return (s(0, 0) * (1 - su) + s(1, 0) * su) * (1 - sv) + (s(0, 1) * (1 - su) + s(1, 1) * su) * sv;
  };
}
/**
 * Hand every drawn new ground to battlemap.js (`ground` is that module) as a terrain of its own: the numbers of the
 * terrain it is `like` (else its stand-in), its own `opts`, name, text and `anim`, drawn just above its stand-in.
 * Needs battlemap's addGround(id, name, text, opts, rankAs); without it (or before the art) the stand-in shows.
 * Safe to call again: a ground battlemap already knows is left alone. Returns the ids it added.
 */
const SKIP = new Set(["id", "name", "text", "art", "likes", "hinders", "fills"]);
export function registerGround(ground, soon = false) {
  const added = [];
  if (!ground || typeof ground.addGround !== "function" || !ground.TERRAIN) return added;
  for (const g of Object.values(GROUND)) {
    if (!shows(g, soon) || ground.TERRAIN[g.id]) continue;
    const base = ground.TERRAIN[g.soonLike || g.like || g.stand];
    if (!base) continue;
    const o = {};
    for (const [k, v] of Object.entries(base)) if (!SKIP.has(k)) o[k] = v && typeof v === "object" ? structuredClone(v) : v;
    Object.assign(o, g.opts || {}, g.soonOpts || {}, { anim: !!g.anim, stands: g.stand }); // (`stands`: the built-in ground whose colour it takes on the mini-map)
    ground.addGround(g.id, g.name, g.text || base.text, o, g.stand);
    if (g.soon && g.watery && ground.WATERY) ground.WATERY.add(g.id); // (water as the shallows are: no fenced plot in it, no landing on it)
    added.push(g.id);
  }
  return added;
}

/**
 * Hand every drawn new prop to battlemap.js as a prop of its own (its size, foot, frames and looks), the way
 * registerGround does the grounds. Needs battlemap's addProp(id, name, w, h, foot, {frames, variants}); without it the
 * stand-in shows. Safe to call again. Returns the ids it added.
 */
export function registerProps(ground, soon = false) {
  const added = [];
  if (!ground || typeof ground.addProp !== "function" || !ground.PROPS) return added;
  for (const p of Object.values(AREA_PROPS)) {
    if (!shows(p, soon) || ground.PROPS[p.id]) continue;
    ground.addProp(p.id, p.name, p.size[0], p.size[1], p.foot, { frames: p.frames || 1, variants: p.variants || 1, looks: p.alt ? 2 : 1, lit: p.lit });
    added.push(p.id);
  }
  return added;
}

/**
 * Hand every drawn new decal (64x16, 4 looks) to battlemap.js, as registerGround does the grounds. Needs battlemap's
 * addDecal(id, on, {water}); without it the stand-in shows. Safe to call again. Returns the ids it added.
 */
export function registerDecals(ground, soon = false) {
  const added = [];
  if (!ground || typeof ground.addDecal !== "function" || !ground.DECALS) return added;
  for (const d of Object.values(AREA_DECALS)) {
    if (!shows(d, soon) || ground.DECALS[d.id]) continue;
    ground.addDecal(d.id, d.on.slice(), { water: !!d.water, ...(d.size ? { size: d.size.slice() } : {}) });
    added.push(d.id);
  }
  return added;
}

/**
 * A ground that blocks the way (`over`: the ink) never cuts a place off: wherever two stretches of floor meet only
 * across it, a way of `with` (boards), three tiles wide, is laid through it at its narrowest. `adv`: the map's ground ids,
 * changed in place; `walks(id)`: whether one walks on it. No random draws.
 */
export function openWays(map, adv, { over, with: boards }, walks) {
  const { cols, rows } = map, n = cols * rows;
  const near = (i) => { const x = i % cols, out = []; if (x > 0) out.push(i - 1); if (x < cols - 1) out.push(i + 1); if (i >= cols) out.push(i - cols); if (i < n - cols) out.push(i + cols); return out; };
  const floor = (i) => !(map.propTiles && map.propTiles[i]) && walks(adv[i]);
  const st = map.starts && map.starts.me, from = st ? Math.floor(st.y / 16) * cols + Math.floor(st.x / 16) : -1;
  for (let guard = 0; guard < 60; guard++) {
    // the stretches of floor as they are now; the one the team steps into (else the biggest) is home
    const of = new Int32Array(n).fill(-1), size = [];
    for (let i = 0; i < n; i++) {
      if (of[i] >= 0 || !floor(i)) continue;
      const k = size.length, todo = [i]; of[i] = k; size.push(0);
      while (todo.length) { const j = todo.pop(); size[k]++; for (const q of near(j)) if (of[q] < 0 && floor(q)) { of[q] = k; todo.push(q); } }
    }
    if (size.length < 2) return;
    const home = from >= 0 && of[from] >= 0 ? of[from] : size.indexOf(Math.max(...size));
    // out from home over floor and ink, the fewest ink tiles first, to the nearest other stretch
    const back = new Int32Array(n).fill(-1), seen = new Uint8Array(n);
    let ring = []; for (let i = 0; i < n; i++) if (of[i] === home) { ring.push(i); seen[i] = 1; }
    let end = -1;
    while (ring.length && end < 0) {
      const next = [];
      for (const i of ring) { for (const q of near(i)) { if (seen[q]) continue; if (of[q] >= 0) { back[q] = i; end = q; break; } if (adv[q] === over && !(map.propTiles && map.propTiles[q])) { seen[q] = 1; back[q] = i; next.push(q); } } if (end >= 0) break; }
      ring = next;
    }
    if (end < 0) return; // (whatever is still apart is apart for another reason)
    for (let i = back[end]; i >= 0 && of[i] !== home; i = back[i]) {
      const x = i % cols, y = Math.floor(i / cols);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < cols && y + dy >= 0 && y + dy < rows && adv[(y + dy) * cols + x + dx] === over) adv[(y + dy) * cols + x + dx] = boards;
    }
  }
}

/**
 * Dress a generated map as area `id`: its ground recipe, signature props, decals and landmark, and the variant's look.
 * The map's own tiles get each new ground's id when battlemap.js knows it (`ground.TERRAIN[id]`, once registered), else
 * its stand-in; `map.advTiles` always keeps the real ids. Props too: the real prop once `ground.PROPS` has it, else the
 * stand-in. Props are only put where they can't cut a way off: every prop stands in a ring of open, prop-free ground.
 * Never on the ground kept round the starts. Returns the map (changed in place), with `map.area` and `map.variant`.
 * `soon`: with the art that waits for a prototype, adv_level_art or adv_floors (the rows marked `soon`).
 */
export function dressMap(map, id, rand = Math.random, ground = null, variant = null, soon = false) {
  const a = AREAS[id];
  if (!map || !a || a.built) return map;
  const { cols, rows } = map;
  registerGround(ground, soon); // (the grounds whose art has landed: drawn as themselves)
  registerProps(ground, soon); // (and the props, and the decals)
  registerDecals(ground, soon);
  const waits = (row) => !!row && !!row.soon && !soon; // (registered by an earlier area made with the switch on: still not shown in this one)
  const known = (g) => !!(ground && ground.TERRAIN && ground.TERRAIN[g]) && !waits(GROUND[g]);
  const show = (g) => (GROUND[g] ? (known(g) ? g : GROUND[g].stand) : g);
  const adv = map.tiles.slice();
  const st = map.starts ? [map.starts.me, map.starts.foe].filter(Boolean) : [];
  const kept = (i) => st.some((s) => Math.hypot(s.x - ((i % cols) * 16 + 8), s.y - (Math.floor(i / cols) * 16 + 8)) < 6 * 16);
  const set = (i, g) => { adv[i] = g; };
  const v = variant || pickVariant(id, map.seedNum || 0, 0) || {};
  if (a.clear && a.clear.length) { // (the map's own props this area has its own pieces for: High pass's small pines, for its big frosted trees)
    map.propTiles = map.propTiles.slice();
    map.props = map.props.filter((q) => {
      if (!a.clear.includes(q.id) || q.landmark || q.taken) return true;
      for (let k = 0; k < (q.w || 1); k++) map.propTiles[q.y * cols + q.x + k] = null;
      return false;
    });
  }
  const recipe = [...a.recipe, ...(LOOKS[v.look] ? LOOKS[v.look](id) : []), ...((soon && a.soonRecipe) || [])];
  for (const [op, on, to, ...args] of recipe) {
    const isOn = (i) => on.includes(adv[i]);
    if (op === "swap") { const [chance] = args; const f = noise(rand, cols, rows, 5); for (let i = 0; i < adv.length; i++) if (isOn(i) && f(i % cols, Math.floor(i / cols)) < chance) set(i, to); }
    else if (op === "noise") { const [cover, scale] = args; const f = noise(rand, cols, rows, scale); for (let i = 0; i < adv.length; i++) if (isOn(i) && f(i % cols, Math.floor(i / cols)) > 1 - cover * 1.6) set(i, to); }
    else if (op === "near" || op === "coast") { // ("coast": near the open sea only, never round an inland pool)
      const [nearSet, d, chance] = args;
      const sea = op === "coast" ? openSea(map.tiles, cols, rows, (g) => nearSet.includes(g)) : null;
      for (let i = 0; i < adv.length; i++) {
        if (!isOn(i) || rand() > chance) continue;
        const x = i % cols, y = Math.floor(i / cols);
        let close = false;
        for (let dy = -d; dy <= d && !close; dy++) for (let dx = -d; dx <= d && !close; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < cols && yy < rows && nearSet.includes(map.tiles[yy * cols + xx]) && (!sea || sea[yy * cols + xx])) close = true; }
        if (close) set(i, to);
      }
    } else if (op === "blob") {
      const [count, r] = args;
      const cand = []; for (let i = 0; i < adv.length; i++) if (isOn(i) && !kept(i)) cand.push(i);
      for (let k = 0; k < count && cand.length; k++) {
        const c = cand[Math.floor(rand() * cand.length)], cx = c % cols, cy = Math.floor(c / cols), rr = r + rand() * 0.8;
        for (let dy = -Math.ceil(rr); dy <= Math.ceil(rr); dy++) for (let dx = -Math.ceil(rr); dx <= Math.ceil(rr); dx++) {
          const xx = cx + dx, yy = cy + dy, j = yy * cols + xx;
          if (xx < 0 || yy < 0 || xx >= cols || yy >= rows || Math.hypot(dx, dy) > rr || !on.includes(adv[j]) || kept(j)) continue;
          set(j, to);
        }
      }
    } else if (op === "lines") {
      // straight rail lines across open floor, each at least `min` tiles long (the Echo mines' carts run on them)
      const [count, min] = args;
      for (let k = 0, tries = 0; k < count && tries < 60; tries++) {
        const horiz = rand() < 0.6, y0 = 2 + Math.floor(rand() * (rows - 4)), x0 = 2 + Math.floor(rand() * (cols - 4));
        let best = null, run = [];
        const len = horiz ? cols : rows;
        for (let s = 0; s <= len; s++) {
          const i = horiz ? y0 * cols + s : s * cols + x0;
          if (s < len && on.includes(adv[i]) && !map.propTiles?.[i]) run.push(i);
          else { if (run.length >= min && (!best || run.length > best.length)) best = run; run = []; }
        }
        if (!best || best.some((i) => kept(i))) continue;
        for (const i of best) set(i, to);
        k++;
      }
    }
  }
  if (soon && a.soonWays && known(a.soonWays.over)) openWays(map, adv, a.soonWays, (g) => { const t = ground.TERRAIN[show(g)]; return !!t && t.walk; });
  if (soon && a.soonBase && known(a.soonBase)) map.base = a.soonBase;
  // the tiles as drawn: the real ground where battlemap knows it, else its stand-in
  for (let i = 0; i < adv.length; i++) if (adv[i] !== map.tiles[i]) map.tiles[i] = show(adv[i]);
  map.advTiles = adv;
  if (soon && Array.isArray(map.under)) { // (what lies under a patch is swapped as the ground on top was, where all of it was)
    const whole = {};
    for (const [op, from, to, share] of recipe) if (op === "swap" && share === 1 && known(to)) for (const f of from) whole[f] = to;
    map.under = map.under.map((u) => (u && u.some((g) => whole[g]) ? u.map((g) => whole[g] || g) : u));
  }
  if (soon && a.soonBed && known(a.soonBed)) bedUnder(map, a.soonBed);
  if (soon && a.soonWater && known(a.soonWater)) { // (one water: the area's own shallows round its deep water too, not the lake's)
    if (!Array.isArray(map.under)) map.under = new Array(cols * rows).fill(null);
    map.tiles.forEach((g, i) => { if (g === "deep_water") map.under[i] = [a.soonWater]; else if (g === "bridge" && !map.under[i]) map.under[i] = [a.soonWater, "deep_water"]; else if (map.under[i] && map.under[i].includes("shallows")) map.under[i] = map.under[i].map((u) => (u === "shallows" ? a.soonWater : u)); }); // (under a bridge too)
  }
  // props: the landmark first (far from the starts, toward the map's top), then the signature props
  const free = (i, foot) => {
    const x = i % cols, y = Math.floor(i / cols);
    if (x < 1 || y < 1 || x + foot >= cols || y + 1 >= rows) return false;
    for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + foot; xx++) {
      const j = yy * cols + xx, g = adv[j];
      if (map.propTiles[j] || kept(j) || !g || /wall|deep_water|black_water|lava|fence|fountain|rails|boardwalk|bridge/.test(g)) return false;
      if (GROUND[g] && GROUND[g].watery) return false;
      if (ground && ground.TERRAIN && ground.TERRAIN[map.tiles[j]] && (!ground.TERRAIN[map.tiles[j]].walk || ground.TERRAIN[map.tiles[j]].fixed)) return false;
    }
    return true;
  };
  const placeOne = (pid, i, extra = {}) => {
    const p = AREA_PROPS[pid];
    const real = !!(ground && ground.PROPS && ground.PROPS[pid]) && !waits(p);
    const shown = real ? pid : p.stand;
    const foot = real ? ground.PROPS[pid].foot : ground && ground.PROPS && ground.PROPS[p.stand] ? ground.PROPS[p.stand].foot : p.foot;
    if (!free(i, foot)) return null;
    // (a tall picture stands far enough down that it never hangs off the map's top edge)
    const tall = (ground && ground.PROPS && ground.PROPS[shown] && ground.PROPS[shown].size[1]) || p.size[1];
    if (Math.floor(i / cols) < Math.ceil((p.fade ? Math.max(tall, p.size[1]) : tall) / 16) - 1) return null; // (a big tree: room for the size it will be drawn at, while a smaller picture stands in)
    if (p.apart) { // (a big crown stands alone: none of its kind within `apart` tiles to either side, or 3 rows up or down)
      const x = i % cols, y = Math.floor(i / cols);
      if (map.advProps.some((q) => q.apart && Math.abs(q.x - x) < Math.max(p.apart, q.apart) + foot && Math.abs(q.y - y) < 3)) return null;
    }
    for (let k = 0; k < foot; k++) map.propTiles[i + k] = shown;
    const prop = { id: shown, x: i % cols, y: Math.floor(i / cols), w: foot, flip: rand() < 0.5, adv: pid, ...(p.breaks && !extra.landmark ? { breaks: p.breaks } : {}), ...(p.fade ? { fade: true } : {}), ...(p.apart ? { apart: p.apart } : {}), ...extra };
    map.props.push(prop);
    return prop;
  };
  map.advProps = [];
  if (a.landmark && AREA_PROPS[a.landmark]) {
    const cand = [];
    for (let i = 0; i < adv.length; i++) if (a.propOn.includes(adv[i])) cand.push(i);
    const far = (i) => Math.min(...st.map((s) => Math.hypot(s.x - ((i % cols) * 16 + 8), s.y - (Math.floor(i / cols) * 16 + 8))), 9999);
    cand.sort((p, q) => far(q) - far(p));
    for (const i of cand.slice(0, 400)) { const pr = placeOne(a.landmark, i, { landmark: true }); if (pr) { map.advProps.push(pr); break; } }
  }
  // a secret's own prop (`once`: the Little Gull), one on the map when the area has that secret, away from the start
  for (const [pid, p] of Object.entries(AREA_PROPS)) {
    if (!p.once || p.area !== id || !(a.secrets || []).some((s) => s.kind === p.secret)) continue;
    const cand = [], on = p.on || a.propOn;
    const footing = (i) => { // (the tiles it stands on, and the row behind them: all of its own ground)
      const x = i % cols;
      for (let k = 0; k < p.foot; k++) for (const j of [i + k, i + k - cols]) if (x + k >= cols || j < 0 || !on.includes(adv[j])) return false;
      return true;
    };
    for (let i = 0; i < adv.length; i++) if (on.includes(adv[i]) && !kept(i) && (!p.on || footing(i))) cand.push(i);
    const near = (i) => Math.min(...st.map((s) => Math.hypot(s.x - ((i % cols) * 16 + 8), s.y - (Math.floor(i / cols) * 16 + 8))), 9999);
    const far = cand.filter((i) => near(i) > 14 * 16);
    const pool = far.length ? far : cand;
    for (let t = 0; t < 80 && pool.length; t++) { const pr = placeOne(pid, pool[Math.floor(rand() * pool.length)], { taken: false }); if (pr) { map.advProps.push(pr); break; } }
  }
  const props = soon && a.soonProps ? [...a.props, ...a.soonProps] : a.props, decals = soon && a.soonDecals ? [...a.decals, ...a.soonDecals] : a.decals;
  if (props.length) {
    const total = props.reduce((s, [, w]) => s + w, 0);
    const want = Math.round(cols * rows * (a.density || 0.01));
    // (picked among the tiles a prop may stand on, so a walled place like the dungeon is as dressed as an open one)
    const on = [];
    for (let i = 0; i < adv.length; i++) if (a.propOn.includes(adv[i])) on.push(i);
    for (let k = 0, tries = 0; on.length && k < want && tries < want * 12; tries++) {
      const i = on[Math.floor(rand() * on.length)];
      let roll = rand() * total, pid = props[0][0];
      for (const [id2, w] of props) { roll -= w; if (roll <= 0) { pid = id2; break; } }
      const pr = placeOne(pid, i);
      if (pr) { map.advProps.push(pr); k++; }
    }
  }
  map.props.sort((p, q) => p.y - q.y || p.x - q.x);
  // decals, flat on the ground
  if (decals.length) {
    const total = decals.reduce((s, [, w]) => s + w, 0);
    const want = Math.round(cols * rows * 0.01);
    for (let k = 0, tries = 0; k < want && tries < want * 10; tries++) {
      const i = Math.floor(rand() * adv.length);
      let roll = rand() * total, did = decals[0][0];
      for (const [id2, w] of decals) { roll -= w; if (roll <= 0) { did = id2; break; } }
      const d = AREA_DECALS[did];
      if (!d || !d.on.includes(adv[i]) || map.propTiles[i]) continue;
      const real = !!(ground && ground.DECALS && ground.DECALS[did]) && !waits(d);
      map.decals.push({ id: real ? did : d.stand, v: Math.floor(rand() * 4), x: (i % cols) * 16, y: Math.floor(i / cols) * 16, flip: rand() < 0.5, adv: did });
      k++;
    }
    map.decals.sort((p, q) => p.y - q.y || p.x - q.x);
  }
  map.area = id;
  map.variant = v.id || null;
  map.light = v.light || a.light;
  map.weather = v.weather || a.weather;
  return map;
}
/** The see-through patches (reeds, flowers, shade) beside `bed` lie on it, not on the map's base: each takes the ground
 * nearest to it, the bed first where two are as near. Else the base's bright green shows as a rim round every patch. */
function bedUnder(map, bed) {
  if (!Array.isArray(map.under)) map.under = new Array(map.tiles.length).fill(null);
  const { cols, tiles, under } = map, see = (i) => [...(under[i] || []), tiles[i]].every((g) => KIND[g] === "overlay");
  const from = new Int8Array(tiles.length); // (1 the bed, 2 any other ground, 0 not reached)
  let edge = [];
  for (const [n, is] of [[1, (g) => g === bed], [2, (g) => g === map.base]]) tiles.forEach((g, i) => { if (is(g)) { from[i] = n; edge.push(i); } });
  while (edge.length) {
    const next = [];
    for (const n of [1, 2]) for (const i of edge) if (from[i] === n) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { // (corners too: the four tiles round a point are drawn together)
        const x = (i % cols) + dx, j = i + dy * cols + dx;
        if (x >= 0 && x < cols && j >= 0 && j < tiles.length && !from[j] && see(j)) { from[j] = n; next.push(j); }
      }
    }
    edge = next;
  }
  tiles.forEach((g, i) => { if (g !== bed && from[i] === 1) under[i] = [bed, ...(under[i] || [])]; });
}
/** The grounds laid into a dressed map afterwards (the jump's fenced plot and islet, advjump.js), as the area's own where
 * its new art is on (`soonAfter`, `soonWater`). The map's tiles, and what lies under them, are changed in place. */
export function ownGrounds(map, id, ground) {
  const { soonAfter: own, soonWater: water } = AREAS[id] || {}, { tiles } = map, known = (g) => !!(ground && ground.TERRAIN && ground.TERRAIN[g]);
  if (water && known(water) && tiles.includes("deep_water")) {
    if (!Array.isArray(map.under)) map.under = new Array(tiles.length).fill(null);
    tiles.forEach((g, i) => { if (g === "deep_water" && !(map.under[i] && map.under[i].includes(water))) map.under[i] = [water]; });
  }
  if (own) for (let i = 0; i < tiles.length; i++) if (own[tiles[i]] && known(own[tiles[i]])) tiles[i] = own[tiles[i]];
}
/** The smallest body of water reaching the map's edge that counts as open sea (tiles). */
export const SEA_MIN = 40;
/** The open sea on a map (the owner, 2026-12-12: a coast "only where the land actually faces the open ocean, never
 * around small inland pockets"): the water tiles (`isWater(id)`, joined side to side) in the biggest body of water,
 * or in any body of at least SEA_MIN tiles that reaches the map's edge. Small pools and puddles, inland or at the
 * edge, are not the sea. A Uint8Array, 1 per sea tile. */
export function openSea(tiles, cols, rows, isWater) {
  const comp = new Int32Array(cols * rows).fill(-1), size = [], edge = [];
  for (let s = 0; s < cols * rows; s++) {
    if (comp[s] >= 0 || !isWater(tiles[s])) continue;
    const id = size.length, q = [s];
    let atEdge = false;
    comp[s] = id;
    for (let k = 0; k < q.length; k++) {
      const c = q[k], x = c % cols, y = (c - x) / cols;
      if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) atEdge = true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy, j = yy * cols + xx;
        if (xx < 0 || yy < 0 || xx >= cols || yy >= rows || comp[j] >= 0 || !isWater(tiles[j])) continue;
        comp[j] = id; q.push(j);
      }
    }
    size.push(q.length); edge.push(atEdge);
  }
  const big = size.length ? size.indexOf(Math.max(...size)) : -1;
  const out = new Uint8Array(cols * rows);
  for (let i = 0; i < out.length; i++) { const c = comp[i]; if (c >= 0 && (c === big || (edge[c] && size[c] >= SEA_MIN))) out[i] = 1; }
  return out;
}
/** A variant's look, as more recipe steps: "flooded" (more water), "burnt" (scorched ground), "collapsed" (rubble). */
const LOOKS = {
  flooded: (id) => ({
    shore: [["coast", ["wet_sand", "sand"], "rock_pool", ["deep_water", "shallows"], 1, 0.45]],
    grotto: [["blob", ["cave_floor", "shadow"], "still_pool", 5, 2]],
    mistmere: [["swap", ["marsh", "grass"], "black_water", 0.12]],
    dungeon: [["blob", ["stone_floor"], "flooded_floor", 8, 3]],
    mines: [["blob", ["cave_floor", "timber_floor"], "shallows", 4, 2]],
    pass: [["swap", ["ice"], "shallows", 0.45]],
  }[id] || []),
  burnt: (id) => ({
    ember: [["noise", ["ash"], "coals", 0.12, 4]],
    fort: [["noise", ["grass", "dirt", "broken_flags"], "scorched_floor", 0.2, 5]],
  }[id] || []),
  collapsed: () => [["noise", ["cave_floor", "timber_floor"], "rubble", 0.15, 4]],
};

// ---------- the doors (4.1) ----------
export const DOORS = {
  fogChance: 0.2,      // now and then one of the two names is still under fog (decision 12 C): richer, harder behind it
  fogFrom: 1,          // ...from the second Waystone on (areas cleared before the choice)
  fogChests: 1,        // ...one more big chest
  fogGuardian: 1.25,   // ...and a harder guardian
  sealedChance: 0.35,  // the sealed third door, at most once a run
  sealedCards: 5,      // five real cards open it, as what wakes a boss (Chris, 2026-12-30: "Sealed door should be 5 flashcards") (advsecrets.js keeps the seal, adventure.js newSeal)
  chests: 4,           // the satchels a stone "remembers" (the glimpse through the arch)
};
/** The areas of tier `tier` that can be played. */
export const tierAreas = (tier, opts) => AREA_IDS.filter((id) => AREAS[id].tier === tier && areaOpen(id, opts));
/** The first area of a run: tier 1, one of those open (Willow falls is always there with "adventure"). */
export function firstArea(rand = Math.random, opts = {}) {
  const open = tierAreas(1, opts);
  return open.length ? open[Math.floor(rand() * open.length)] : "willow";
}
/** How many stages a run has, the Archive the last (Chris, 2026-12-30: "I feel like the run was too short ... It should be
 * maybe 1 or 2 longer", then "just maybe 1 extra stage"; it was four). The only place that says so. */
export const RUN_STAGES = 5;
/** The zones a run has been in, each once, the one it is in included; hidden places and the Archive aren't zones. */
export const zonesOf = (run) => [...new Set([...((run && run.seen) || []), run && run.area])].filter((id) => AREAS[id] && AREAS[id].tier >= 1 && AREAS[id].tier <= 4);
/** The stage a run is at, 1 to RUN_STAGES (a hidden place: the one it was reached from). */
export const stageOf = (run) => (run && (AREAS[run.area] || {}).tier === 5 ? RUN_STAGES : Math.max(1, Math.min(RUN_STAGES - 1, zonesOf(run).length)));
/**
 * The doors at a Waystone, once its guardian is beaten (the plan 4.1). `run`: {area, cleared (areas done, this one
 * included), seen: [areas played], sealedShown, loop}. Returns {doors: [{area, fogged, word, loop}], sealed}:
 *   - two word-arches to the next tier's areas: tier 1, 2, 3, then the deep places (tier 4) until RUN_STAGES - 1 zones are
 *     done, never one twice. If only one is open, one door; if none, an open zone of another tier not yet played.
 *   - now and then one of them fogged (from the second Waystone on): its name hidden, the place richer and harder.
 *   - at most once a run, a sealed third door (1 real card) to a hidden place: the Quiet Market or the Lost Steps.
 *     A hidden place doesn't count as an area: after it, the two doors wait again.
 *   - the Archive is the last door (one arch), when its row is on; without it the run ends after the last zone.
 */
export function doorsFor(run, rand = Math.random, opts = {}) {
  const r = run || {};
  const here = AREAS[r.area] || AREAS.willow;
  const seen = new Set(r.seen || []), zones = zonesOf(r);
  // a hidden place keeps the tier of the road you left by (the last real area walked), so the doors after it go on
  const before = (r.seen || []).map((id) => AREAS[id]).filter((x) => x && x.tier > 0).pop();
  const tier = here.tier === 0 ? (before ? before.tier : r.tier || 1) : here.tier;
  let doors = [];
  if (tier !== 5) {
    let pool = [];
    if (zones.length < RUN_STAGES - 1) {
      const fresh = (id) => !zones.includes(id) && AREAS[id].flag !== "adv_starts"; // (a starting area is where a run begins, never a road on: it has no door word)
      pool = tierAreas(Math.min(4, tier + 1), opts).filter(fresh);
      if (!pool.length) pool = [1, 2, 3, 4].flatMap((n) => tierAreas(n, opts)).filter(fresh);
    }
    for (let k = pool.length - 1; k > 0; k--) { const j = Math.floor(rand() * (k + 1)); [pool[k], pool[j]] = [pool[j], pool[k]]; }
    doors = pool.length ? pool.slice(0, 2) : areaOpen("archive", opts) ? ["archive"] : [];
  }
  const out = doors.map((id) => ({ area: id, fogged: false, word: AREAS[id].word, hard: (r.loop || 0) > 0, element: AREAS[id].element,
    weather: AREAS[id].weather, guardian: AREAS[id].guardian, chests: DOORS.chests }));
  if (out.length === 2 && (r.cleared || 0) >= DOORS.fogFrom + 1 - 1 && (r.cleared || 0) >= 2 && rand() < DOORS.fogChance) {
    const d = out[Math.floor(rand() * 2)];
    d.fogged = true; d.chests = DOORS.chests + DOORS.fogChests; d.guardianX = DOORS.fogGuardian;
  }
  // a fog portal woken in this area (advsecrets.js): one more road, to its hidden place, with nothing to pay
  const portal = r.portal && AREAS[r.portal] && AREAS[r.portal].hidden && !seen.has(r.portal) && areaOpen(r.portal, opts) && out.length && here.tier !== 0
    ? { area: r.portal, portal: true, fogged: false, word: null, element: AREAS[r.portal].element, weather: AREAS[r.portal].weather, guardian: null, chests: DOORS.chests } : null;
  if (portal) out.push(portal);
  let sealed = null;
  const hidden = ["market", "steps"].filter((id) => areaOpen(id, opts) && !seen.has(id) && !(portal && id === portal.area));
  if (!r.sealedShown && hidden.length && out.length && here.tier !== 0 && rand() < DOORS.sealedChance) {
    sealed = { area: hidden.length > 1 && rand() < 0.4 ? hidden[1] : hidden[0], cards: DOORS.sealedCards, word: null };
  }
  return { doors: out, sealed };
}
/** (prototype road_fork) A saved road ({area, fogged, portal}) as doorsFor gives it. */
export const doorOf = ({ area, fogged = false, portal = false }, loop = 0) => ({ area, fogged, ...(portal ? { portal: true } : {}), word: portal ? null : AREAS[area].word, hard: loop > 0, element: AREAS[area].element, weather: AREAS[area].weather,
  guardian: portal ? null : AREAS[area].guardian, chests: DOORS.chests + (fogged ? DOORS.fogChests : 0), ...(fogged ? { guardianX: DOORS.fogGuardian } : {}) });
/** What a door shows (for the screen): the road's word to look up, or nothing under fog; its sign and weather. */
export function doorFace(door, lookup = () => null) {
  if (!door) return null;
  if (door.fogged) return { fogged: true, word: null, meaning: null, element: null, weather: null, guardian: null, chests: door.chests };
  let word = null, meaning = null;
  for (const m of door.word || []) { const w = lookup(m, { hard: door.hard }); if (w) { word = w; meaning = m; break; } }
  return { fogged: false, word, meaning, name: AREAS[door.area].name, element: door.element, weather: door.weather, guardian: door.guardian, chests: door.chests };
}
