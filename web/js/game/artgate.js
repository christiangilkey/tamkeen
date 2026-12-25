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
import { feature } from "../prototype.js";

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
const WAITS = new Map();
const wait = (names, any) => { for (const [dir, list] of Object.entries(names)) for (const n of list.trim().split(/\s+/)) WAITS.set(`${dir}/${n}.png`, any); };
/** Held back whatever the switches say: these are bigger than the marks today's code cuts them up as. The boss helper's
 * drawing (branch boss-ideas, advhazards-draw.js FRAMES) reads their size off the picture: once that is joined, empty this list. */
const HELD = ["strike_mark", "rockfall", "rail_spark"].map((n) => `adventure/fx/${n}.png`);
wait(DEEP, ["adv_level_art", "adv_floors"]);
wait(LEVELS, ["adv_level_art"]);
for (const f of HELD) WAITS.set(f, []);
/** The hills' and cliffs' sets, by the look they belong to (the canyon's own are asked for by its own switch, adv_starts). */
const CLIFFS = /^adventure\/cliffs\/(willow|meadow|shore|snow|volcanic|marsh|rampart)_/;

/** The switches a picture waits for (any one of them is enough; none: held back for all), or null: a picture everyone sees. `file`: its name
 * under game-art/. */
export const artSwitches = (file) => WAITS.get(file) || (CLIFFS.test(file) ? ["adv_high_ground"] : null);
/** Whether a picture must not show for this player yet. */
export const artWaits = (file) => { const any = artSwitches(file); return !!any && !any.some((id) => feature(id)); };
/** Every picture listed by name (for the tests). */
export const waitingArt = () => [...WAITS.keys()];
