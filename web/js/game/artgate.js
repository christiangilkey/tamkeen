// The gate in front of new level pictures (the hub, 2026-12-24: "With every switch off, the game must load exactly the
// pictures main loads").
//
// In plain words. The game asks for its pictures by file name and draws without one that isn't there. So the moment a
// new picture is put in the folder under a name the code already asks for (the rolling ink wave, the dungeon's water
// gates), everyone would see it, released or not. Every new level picture is therefore listed here with the switch it
// waits for (prototype.js); until that switch is on for this player, render.js loadImage answers for it as for a picture
// that isn't there, without asking the server. No page code here (the tests run it without a browser).
//
// A new level picture: put its name here. tests/js/artgate.test.mjs fails until it is here, or in the list of today's live
// pictures (tests/js/fixtures/live-level-art.txt), which is for one everyone may see at once.
// To release: set the switch `released: true`; later take its names out here and add them to that list.
import { roomArtFiles } from "./collectorart.js";
import { stripFiles } from "./bossstrips.js";
import { BITS } from "./advstorm-draw.js";
import { ENDING_ART } from "./advending-draw.js";
import { miniArtFiles } from "./advmini-art.js";
import { feature } from "../prototype.js";
import { bossArtFiles, LAMP_FOR } from "./bossart.js";
import { foeArtFiles } from "./advfoeart.js";
import { raidArtFiles } from "./raidbossart.js";
import { PIECE_FILES } from "./newprops.js";
import { SHOT_FILES } from "./shotdraw.js";
import { SHIELD_FILES } from "./magicshield.js";

/** The second floors' four levels: shown with the second floors or with the level art, whichever comes first. */
const DEEP = {
  "adventure/fx": `
    crystal_glint drips dust falling_books ink_wave jar_dust rail_spark rockfall roof_settled`,
  "adventure/things": `
    archive_hole archive_hole_light archive_hole_shut archive_stairs_down archive_stairs_shut archive_stairs_up
    collapsed_shaft dungeon_hole dungeon_hole_light dungeon_hole_shut dungeon_stairs_down dungeon_stairs_shut
    dungeon_stairs_up hole hole_light hole_shut ink_shaft loose_grate runaway_cart runaway_cart_v stairs_down
    stairs_shut stairs_up water_gate water_gate_v`,
  "battle/terrain": `
    archive_lower_floor archive_lower_floor_fill cave_floor_low cave_floor_low_fill crystal_floor crystal_floor_fill
    decal_chalk_arrow decal_footprints decal_half_label decal_ink_crumbs decal_ink_marks drain_grate drain_grate_fill
    dungeon_lower_floor dungeon_lower_floor_fill flooded_floor flooded_floor_anim flooded_floor_fill
    flooded_floor_fill_anim glow_moss glow_moss_fill ink_boards ink_boards_fill ink_pool ink_pool_anim ink_pool_fill
    ink_pool_fill_anim ore_rock ore_rock_fill parchment_floor parchment_floor_fill prop_arrow prop_book_stack
    prop_collector_desk prop_drowned_candles prop_gargoyle_spout prop_geode prop_geode_chamber prop_giant_quill
    prop_glow_thread prop_great_shaft prop_hook_lantern prop_ladder prop_mine_cart prop_name_wall prop_ore_heap
    prop_reading_hall prop_singing_crystal prop_stalactite prop_tall_clock prop_timber_prop prop_winch prop_word_jar
    rails rails_fill shelf_wall shelf_wall_fill still_pool still_pool_anim still_pool_fill still_pool_fill_anim
    timber_floor timber_floor_fill`,
};
/** The other levels: with the level art. */
const LEVELS = {
  "adventure/fx": `
    ash bolt crossbow_bolt flag_flutter fog_tile mist pass_snow strike_mark wisps`,
  "adventure/things": `
    arrow_slit drowned_waystone hum_stone iron_rod ledger postern`,
  "battle/terrain": `
    bare_ground bare_ground_fill black_shallows black_shallows_anim black_shallows_fill black_shallows_fill_anim
    black_water black_water_anim black_water_fill black_water_fill_anim boardwalk
    boardwalk_fill boardwalk_v boardwalk_v_fill broken_flags broken_flags_fill decal_dropped_shield decal_frost_grass
    decal_heather_ring decal_moon_lily heather heather_fill marsh marsh_fill packed_earth packed_earth_fill peat
    peat_fill prop_bent_pine prop_blue_caps prop_broken_arch prop_broken_gate prop_broken_railing prop_cairn
    prop_caravan_wagon prop_carved_slate prop_collector_banner prop_flag prop_fog_view prop_frost_brush
    prop_great_watchtower prop_half_jar prop_hollin_wagon prop_jar_cart prop_keep_banner prop_milestone
    prop_pass_marker prop_pass_post prop_pass_stone prop_signal_horn prop_snow_boulder prop_snow_cairn prop_snow_rock
    prop_snow_rock_low prop_standing_stone prop_stone_ring prop_straw_target prop_sunken_statue prop_tower_bell
    prop_washing_shrine prop_watchtower_ruin reed_bed reed_bed_fill rubble rubble_fill scorched_floor
    scorched_floor_fill slate_shelf slate_shelf_fill snow_fence snow_fence_fill tarn_shallows tarn_shallows_anim
    tarn_shallows_fill tarn_shallows_fill_anim worn_steps worn_steps_fill`,
};
/** Cíbola's own (branch levels-hills, notes "cibola-gate-list.md"): its grounds, props and marks are `drawn` rows, which
 * any Adventure level hands to the map, so without a gate they were fetched ahead for everyone; the rest is asked for
 * only inside it. (`adventure/things/cave_mouth.png` is not `cave/cave_mouth.png`, a live picture.) */
const CIBOLA = {
  "adventure/fx": `
    roof_light temple_glint`,
  "adventure/things": `
    arch_span cave_exit cave_mouth cave_mouth_cue cave_mouth_fog floor_plate monument_plinth old_map order_slab
    push_block sand_pit sand_pit_pull sand_pit_small seal_stone sealed_door temple_door_fog temple_exit
    temple_plinth wall_marks`,
  "battle/terrain": `
    court_flags court_flags_fill decal_canyon_grass decal_cave_stones decal_court_broken_flag decal_court_carving
    decal_court_weeds decal_cracked_pan decal_dry_tuft decal_earth_cracks decal_floor_dust decal_old_tracks
    decal_pebbles_red decal_sand_drift decal_sand_ripples decal_scree decal_small_bones decal_stream_pebbles
    decal_temple_dust ornament_temple_torch prop_arch_leg prop_balanced_rock prop_broken_column prop_canyon_tree
    prop_canyon_tree_small prop_carved_post prop_cave_roots prop_cave_rubble prop_dry_brush prop_fallen_block
    prop_hoodoo prop_hoodoo_big prop_lamp_bowl prop_old_bones prop_old_camp prop_pit_stake prop_red_boulder
    prop_red_rock_big prop_red_rock_low prop_red_stalagmite prop_reeds_dry prop_rock_arch prop_sage_brush
    prop_spike_plant prop_temple_bench prop_temple_brazier prop_temple_jar prop_temple_shrine prop_trail_cairn
    prop_twisted_tree prop_wagon_wheel prop_wagon_wreck red_cave_floor red_cave_floor_fill red_cave_wall
    red_cave_wall_fill seep_pool seep_pool_anim seep_pool_fill seep_pool_fill_anim temple_floor temple_floor_fill
    temple_wall temple_wall_fill`,
};
const WAITS = new Map();
const wait = (names, any) => { for (const [dir, list] of Object.entries(names)) for (const n of list.trim().split(/\s+/)) WAITS.set(`${dir}/${n}.png`, any); };
/** Held back whatever the switches say: a picture its code can't draw yet goes here. (Empty: the three marks that waited
 * here, strike_mark, rockfall and rail_spark, are drawn at their own size since advhazards-draw.js FRAMES.) */
const HELD = [];
/** The guardians with one idea each: what only they ask for. */
const BOSSES = {
  boss: "silat/sprout",
  "boss/ifrit": "flare_up out",
  "boss/tide_leviathan": "dive splash stranded swim wake",
  "boss/marid": "struck throw",
  "adventure/fx": "ifrit_steam storm_rod_fly",
  "adventure/things": "ifrit_vent storm_rod storm_rod_bent",
};
/** The boss hints' sign and carved slabs (bosshints-draw.js). */
const HINT_ART = { "adventure/fx": "open_sign", "adventure/things": "slab_blank_page slab_collector slab_geode slab_ifrit slab_leviathan slab_marid slab_mumbler slab_nasnas slab_silat slab_static slab_testigo" };
/** The attack warnings where the ground stirs (groundwarn.js). */
const WARN = {
  "adventure/warn": `
    dusk_burst dusk_ground ember_burst ember_ground ember_small grove_burst grove_ground grove_small spark_burst
    spark_ground spark_small stone_burst stone_ground tide_burst tide_ground tide_small`,
};
wait(DEEP, ["adv_level_art", "adv_floors"]);
wait({ "adventure/stairs": "archive_step_a archive_step_b archive_step_c archive_step_lit archive_step_d1 archive_step_d2 archive_step_d3 archive_step_d4 archive_mat archive_side_w archive_side_e archive_rail_w archive_rail_e archive_post_w archive_post_e archive_front archive_arch archive_glow archive_lamp_w archive_lamp_e archive_shaft dungeon_step_a dungeon_step_b dungeon_step_c dungeon_step_lit dungeon_step_d1 dungeon_step_d2 dungeon_step_d3 dungeon_step_d4 dungeon_mat dungeon_side_w dungeon_side_e dungeon_rail_w dungeon_rail_e dungeon_post_w dungeon_post_e dungeon_front dungeon_arch dungeon_glow dungeon_lamp_w dungeon_lamp_e dungeon_shaft mines_step_a mines_step_b mines_step_c mines_step_lit mines_step_d1 mines_step_d2 mines_step_d3 mines_step_d4 mines_mat mines_side_w mines_side_e mines_rail_w mines_rail_e mines_post_w mines_post_e mines_front mines_arch mines_glow mines_lamp_w mines_lamp_e mines_shaft grotto_steps grotto_hall_w grotto_hall_e grotto_mouth grotto_inside grotto_glow grotto_mat grotto_down grotto_rim_w grotto_rim_e grotto_rim_front grotto_lamp_w grotto_lamp_e archive_ladder fog_door fog_hole" }, ["walk_stairs"]); // (stairs one really walks: advstairs-draw.js)
wait(LEVELS, ["adv_level_art"]);
for (const f of foeArtFiles()) WAITS.set(f, ["adv_foe_art"]); // (the 22 enemies drawn by code until now: advfoeart.js; four had waited for the level art, in older drawings)
wait(WARN, ["adv_ground_warn", "raid_boss_art"]);
wait({ "adventure/fx": "dizzy_star" }, ["adv_finishers"]); // (over a stunned boss: stundraw.js)
wait({ "adventure/warn": "crystal_ground crystal_wave_a crystal_wave_b crystal_wave_c fog_ground gale_burst gale_ground ink_ground leap_burst paper_ground plain_impact sea_geyser sea_geyser_small sea_ground sea_wave_long" }, ["own_effects"]); // (ownfx.js)
wait(CIBOLA, ["adv_starts"]);
wait(BOSSES, ["adv_boss_ideas"]);
wait(HINT_ART, ["boss_hints"]);
for (const f of SHOT_FILES) WAITS.set(f, ["shot_looks"]); // (PixelLab, 2026-12-30; shotdraw.js)
/** The Geode warden's own pictures, all new (the owner, 2026-12-27; advboss-geode-look.js). */
wait({ "boss/geode_beast": "claws crouch hurt idle leave move shell slam", "adventure/fx": "geode_crack geode_dark geode_slam_dust geode_sprout" }, ["adv_geode_look"]);
/** The Geode warden's place, the lamp, the bell and the arch: their own pieces (PixelLab, 2026-12-28). */
wait({ "adventure/things": "crater crystal_steps drain_bank floor_break geode_eyes great_lamp hill_hole ice_fall ice_roof_hole jar_shelf lamp_spout leaf_1 leaf_2 leaf_3 marsh_arch marsh_arch_half mine_tunnel paper_edge paper_floor rails_down rest_fire ride_cart ride_cart_side signpost word_board_wood tide_bell tide_raft wall_breach whisper_stair yard_gate yard_gate_bars" }, ["adv_boss_places"]);
/** The staircase out of the lake under High pass, and the stone stairs up the snow hills (PixelLab, 2026-12-29). */
wait({ "adventure/things": "ice_hole ice_foot ice_step_a ice_step_b ice_step_c ice_chunk_1 ice_chunk_2 ice_chunk_3 ice_chunk_4 pass_cleft" }, ["ice_stairs"]);
/** The light behind the team on the clear screen (PixelLab, 2026-12-30; clearscreen.js). */
wait({ "adventure/fx": "win_light" }, ["run_end"]);
/** The wagon's long bridge (PixelLab, 2026-12-30). */
wait({ "battle/things": "bridge_ride bridge_ride_end bridge_ride_lantern" }, ["new_ground"]);
/** The zones' marks on the maps (brought down from the ways in, 2026-12-30). */
wait({ "adventure/things": "way_marks" }, ["way_arrow"]);
/** The great ways in: the willow and the arch (PixelLab, 2026-12-30). */
wait({ "adventure/things": "willow_way_shut willow_way_open willow_way_light arch_way_shut arch_way_open arch_way_light fog_stone_1 fog_stone_2 fog_stone_3 volcano volcano_lava volcano_smoke keep_way_shut keep_way_open keep_torch sunken_way sunken_way_water sunken_way_bars" }, ["grand_ways"]);
/** The steps out of the Ifrit's crater. PixelLab's flight 1 (Chris's pick). In the art session's own cut (2026-12-30). */
wait({ "adventure/things": "crater_gap crater_foot crater_step_1 crater_step_2 crater_step_3 crater_step_4 crater_step_5 crater_step_6 crater_step_7 crater_step_8 crater_chunk_1 crater_chunk_2 crater_chunk_3 crater_chunk_4" }, ["lava_stairs"]);
/** The Geode warden's hall (PixelLab, 2026-12-30): the wall in five stages, the ground before its steps, the floor. */
wait({ "adventure/things": "geode_wall_shut geode_wall_1 geode_wall_2 geode_wall_3 geode_wall_open geode_hill geode_ground geode_shard_1 geode_shard_2 geode_shard_3 geode_shard_4 geode_shard_5 geode_shard_6", "battle/surface": "geode_floor" }, ["geode_hall"]);
/** The Marid's lamp from inside (PixelLab, 2026-12-30; Chris's pick A): the wall in five stages, the sky behind its mouth, the floor. */
wait({ "adventure/things": "lamp_wall_shut lamp_wall_1 lamp_wall_2 lamp_wall_3 lamp_wall_open lamp_sky lamp_ground", "battle/surface": "lamp_plate" }, ["lamp_hall"]);
/** El Testigo's court (PixelLab, 2026-12-31): the wall with the great door in five stages, its pillars, the whole ground. */
wait({ "adventure/things": "court_wall_shut court_wall_1 court_wall_2 court_wall_3 court_wall_open court_ground court_outcrop", "battle/surface": "court_calm" }, ["testigo_hall"]);
/** Static's junkyard (PixelLab, 2026-12-31): the wall behind the scrap heap in five stages, the pipes over its joins, the ground before it, the floor. */
wait({ "adventure/things": "junk_wall_shut junk_wall_1 junk_wall_2 junk_wall_3 junk_wall_open junk_ground junk_dust junk_lintel junk_brick_1 junk_brick_2 junk_brick_3 junk_brick_4 junk_brick_5 junk_brick_6 junk_brick_7 yard_ruin", "battle/surface": "yard_plate" }, ["static_hall"]);
/** The Mumbler's hall (PixelLab, 2026-12-31): the wall with the grate in five stages, the whole wet floor, the water in its basins and the light on it. */
wait({ "adventure/things": "river_drain river_drain_water names_wall_shut names_wall_1 names_wall_2 names_wall_3 names_wall_open names_foot names_foot_2 names_falls names_spill_left names_spill_right names_river names_ground names_basins names_shine", "battle/terrain": "prop_mossy_column_1 prop_mossy_column_2 prop_mossy_column_3" }, ["mumbler_hall"]);
/** The Nasnas's shore (PixelLab, 2026-12-31): the broken arch in five stages, the dead trees over its joins, the whole island. */
wait({ "adventure/things": "wood_wall_shut wood_wall_1 wood_wall_2 wood_wall_3 wood_wall_open wood_ground willow_gate" }, ["silat_hall"]);
wait({ "adventure/things": "marsh_gate marsh_wall_shut marsh_wall_open marsh_light_1 marsh_light_2 marsh_light_3 marsh_snag marsh_planks marsh_ground marsh_ground_1 marsh_ground_2 marsh_ground_3 marsh_ground_open marsh_stone_1 marsh_stone_2 marsh_stone_3 marsh_stone_4 marsh_stone_5 marsh_stone_6 marsh_stone_7 marsh_stone_8 marsh_stone_9 marsh_stone_10 marsh_stone_11" }, ["nasnas_hall"]);
/** The Lost Steps' portal (PixelLab, 2026-12-30). */
wait({ "adventure/things": "portal_arch portal_mist portal_shut portal_steps portal_wall_left portal_wall_right" }, ["adv_boss_places"]);
/** The small kiln's fire (PixelLab, 2026-12-30). */
wait({ "battle/terrain": "prop_kiln_fire" }, ["new_ground"]);
/** The wagon and the word board of the fork in the road (PixelLab, 2026-12-29). */
wait({ "adventure/things": "wagon_roll wagon_roll_front wagon_turn_left wagon_turn_right word_board_wood" }, ["road_fork"]);
wait({ "adventure/cliffs": "snow_stair_s2 snow_stair_s3 snow_stair_n" }, ["hill_stairs"]);
wait({ "battle/terrain": "prop_ice_pillar prop_study_candles prop_study_desk prop_study_shelf" }, ["adv_boss_places"]);
/** What a boss's own place is made of besides (prototype adv_boss_places): each shows with that switch too. */
const PLACES = {
  "battle/terrain": `
    crystal_floor crystal_floor_fill glow_moss glow_moss_fill prop_geode prop_geode_chamber prop_glow_thread
    prop_singing_crystal prop_stalactite prop_crag prop_bent_pine prop_blue_caps prop_cairn
    temple_floor temple_floor_fill temple_wall temple_wall_fill court_flags court_flags_fill prop_carved_post prop_temple_brazier
    heather heather_fill tarn_shallows tarn_shallows_anim tarn_shallows_fill tarn_shallows_fill_anim prop_watchtower_ruin
    black_water black_water_anim black_water_fill black_water_fill_anim black_shallows black_shallows_anim black_shallows_fill black_shallows_fill_anim
    marsh marsh_fill reed_bed reed_bed_fill boardwalk boardwalk_fill boardwalk_v boardwalk_v_fill prop_standing_stone prop_broken_arch
    wet_sand wet_sand_fill shingle shingle_fill prop_wreck_rock prop_driftwood_arch prop_mooring_post prop_rowboat prop_net_pole prop_gull_nest prop_lobster_pot
    red_cave_wall red_cave_wall_fill dungeon_lower_floor dungeon_lower_floor_fill flooded_floor flooded_floor_anim flooded_floor_fill flooded_floor_fill_anim
    prop_name_wall prop_gargoyle_spout prop_drowned_candles broken_flags broken_flags_fill rubble rubble_fill scorched_floor scorched_floor_fill
    prop_collector_banner prop_signal_horn prop_jar_cart prop_straw_target prop_broken_gate
    rails rails_fill timber_floor timber_floor_fill prop_mine_cart prop_ore_heap prop_timber_prop prop_hook_lantern prop_winch prop_cave_roots
    ink_boards ink_boards_fill parchment_floor parchment_floor_fill shelf_wall shelf_wall_fill prop_book_stack prop_tall_clock prop_giant_quill prop_word_jar`,
};
for (const [dir, list] of Object.entries(PLACES)) for (const n of list.trim().split(/\s+/)) { const f = `${dir}/${n}.png`; if (WAITS.has(f)) WAITS.set(f, [...WAITS.get(f), "adv_boss_places"]); }
wait({ "battle/surface": "edge_bits" }, ["adv_soft_ground", "fish_new_look", "new_ground"]); // (tufts, pebbles and foam along the borders of the soft ground, softground.js)
wait({ "battle/surface": "crystals crystals_2 crystals_anim crystals_2_anim flowers grass lava_crust lava_open moss_grass ash ash_2 cave_floor cave_floor_2 coals coals_2 cooled_crust cooled_crust_2 dirt dirt_2 forest_floor forest_floor_2 high high_2 ice ice_2 mud mud_2 red_cave_floor red_cave_floor_2 red_cave_wall red_cave_wall_2 red_earth red_earth_2 red_earth_pale red_earth_pale_2 red_sand red_sand_2 river_bed river_bed_2 river_stones river_stones_2 roots roots_2 sand sand_2 shingle shingle_2 slickrock slickrock_2 snow snow_2 tall_grass tall_grass_2 wet_sand wet_sand_2",
  "battle/surface/cave": "cave_floor cave_floor_2 cave_wall cave_wall_2 cliff cliff_2 high high_2", "battle/things": "tufts_green tufts_dry tufts_pale tufts_snowy tufts_reed crystal_cluster_21 crystal_cluster_32 crystal_cluster_45 bridge_deck" }, ["adv_ground_calm", "fish_new_look", "new_ground"]); // (its large ground pictures, the caves' own, the crystals)
wait({ "village": "wisp" }, ["lantern_path"]); // (the light on the road to the first Adventure: lanternpath.js)
wait({ "battle/surface": "brass_floor brass_band marsh_moss", "battle/things": "marsh_reeds_0 marsh_reeds_1 marsh_reeds_2", "battle/props": "brass_lamp" }, ["adv_ground_calm"]); // (the bosses' own rooms: softrooms.js)
wait({ "battle/surface": "rubble rubble_2 scorched_floor scorched_floor_2" }, ["adv_ground_calm", "fish_new_look", "new_ground"]); // (Static's junkyard, the old fort)
wait({ "battle/things": "mushrooms_3 mushrooms_50 mushrooms_55 small_daisy_51 small_daisy_61 small_daisy_8 small_pink_33 small_pink_39 small_pink_56 small_poppy_13 small_poppy_36 small_poppy_48", "village": "cottage_A_thatch cottage_A_thatch_snow elder_house elder_house_snow fish_stall fish_stall_snow round_house round_house_snow tiny_hut tiny_hut_snow",
  "battle/props": PIECE_FILES.map((f) => f.slice(13, -4)).join(" ") }, ["new_ground"]); // (flower beds and mushroom groups, the cottage, the new pieces: newprops.js)
wait({ "battle/props": "boulder boulder_b boulder_c boulder_mossy bush bush_b bush_dry bush_flower great_falls lily_pad lily_pad_big mushroom mushroom_b mushroom_giant palm palm_b palm_small pine pine_tall reeds reeds_b rock_big rock_big_cluster rock_big_flat tree_birch tree_round tree_round_b tree_round_c tree_twisted tree_willow tree_willow_b" }, ["adv_new_props"]); // (newprops.js)
wait({ "battle/props": "bush_flower tree_birch" }, ["adv_new_props", "fish_new_look"]); // (these two stand at Lantern bay as well: pondwater.js)
for (const f of bossArtFiles()) WAITS.set(f, ["adv_boss_art"]); // (bosses built from parts: bossart.js)
for (const f of ["marid", "ifrit", "silat"].flatMap((id) => bossArtFiles(id))) WAITS.set(f, ["adv_boss_art", "raid_boss_art"]); // (raid bosses as well: raidstrips-draw.js)
for (const f of [...stripFiles("collector_storm"), ...BITS]) WAITS.set(f, ["collector_forms"]); // (the Word Collector's final form: bossstrips.js)
for (const f of ENDING_ART) WAITS.set(f, ["last_ending"]); // (the run's ending: advending-draw.js)
for (const f of roomArtFiles()) WAITS.set(f, ["adv_collector_room"]); // (the Word Collector's jar, quill and ink: collectorart.js)
for (const f of miniArtFiles()) WAITS.set(f, ["adv_mini_art"]); // (the mini bosses' drawn pictures: advmini-art.js)
for (const f of raidArtFiles()) WAITS.set(f, ["raid_boss_art"]); // (raidbossart.js)
WAITS.set("boss/papyrus_serpent/stand.png", ["adv_boss_art", "raid_boss_art"]); // (his one picture for the lists: raidpic.js)
for (const f of HELD) WAITS.set(f, []);
/** The hills' and cliffs' sets, by the look they belong to and Cíbola's two (its tall canyon wall is an older, live picture). */
const CLIFFS = /^adventure\/cliffs\/(willow|meadow|shore|snow|volcanic|marsh|rampart)_/, CANYON = /^adventure\/cliffs\/(canyon_(?!tall)|temple_)/;

/** The switches a picture waits for (any one of them is enough; none: held back for all), or null: a picture everyone sees. `file`: its name
 * under game-art/. */
export const artSwitches = (file) => WAITS.get(file) || (CLIFFS.test(file) ? ["adv_high_ground"] : CANYON.test(file) ? ["adv_starts"] : null);
/** Whether a picture must not show for this player yet. */
export const artWaits = (file) => { const any = artSwitches(file); return !!any && !any.some((id) => feature(id)); };
for (const f of SHIELD_FILES) WAITS.set(f, ["magic_shield"]); // (the magic shield: magicshield.js)
/** Every picture listed by name (for the tests). */
export const waitingArt = () => [...WAITS.keys()];

/** The file shown for this one: the Marid's bottle and stopper are a lamp and its lid once his drawn pictures are on. */
export const shownFile = (file) => (LAMP_FOR[file] && feature("adv_boss_art") ? LAMP_FOR[file] : file);
