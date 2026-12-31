// The game as it was before the New Year update (2026-12-29), for tests that switch its parts on one at a time, or that
// promise "switched off, everything is as before". Import it FIRST: it takes the update's switches back in this test
// file alone. ON says what the app itself has: ON.adv_jump is true once it is released for everyone.
// The whole update together, as players have it: tests without this line (the boss fights, for example, take realRules()).
import { PROTOTYPES } from "../../../web/js/prototype.js";

export const NEW_YEAR = [
  "first_egg", "creature_rug", "battle_motion", "battle_moves_new", "move_meet", "creature_names_new",
  "creatures_new_art", "creature_shirts", "creature_legends", "creatures_lively", "vocab_fill_missing",
  "battle_same", "papyrus_cards", "battle_stone", "cards_hand", "cards_morph", "cards_seals", "cards_join",
  "cards_backs", "reading_in_games", "raid_cards", "slim_moves", "practice_cards", "map_tap", "cancel_card",
  "adv_jump", "adv_progress", "adv_high_ground", "adv_level_art", "adv_floors", "walk_stairs", "adv_crew",
  "adv_starts", "adv_light", "calm_finds", "card_marks", "card_drag", "popup_ask", "adv_big_areas",
  "adv_secrets_new", "adv_shops", "adv_finishers", "adv_combos", "adv_move_ups", "adv_card_moments", "adv_foe_art",
  "own_effects", "adv_ground_warn", "adv_boss_art", "adv_foes_new", "adv_bosses_new", "adv_minibosses",
  "adv_collector_room", "adv_mini_art", "adv_boss_ideas", "adv_fair_warnings", "adv_echo_bat", "adv_boss_places",
  "adv_geode_look", "adv_looks", "adv_soft_ground", "adv_ground_calm", "adv_new_water", "magic_shield", "new_ground",
  "adv_new_props", "fish_new_look", "raid_boss_art", "raid_fx", "raid_elements", "adv_resume", "raid_fair",
  "lantern_path", "burrow", "run_end", "reward_skin", "boss_hints", "shot_looks", "grammar_notes",
  "adv_leviathan_island", "hill_stairs", "ice_stairs", "lava_stairs", "road_fork", "tide_walk", "walk_in_ways", "way_arrow", "last_ending", "collector_forms", "grand_ways", "mumbler_hall", "testigo_hall", "lamp_hall",
  "geode_hall", "static_hall", "nasnas_hall", "silat_hall", "notes_card",
];
export const ON = Object.fromEntries(Object.entries(PROTOTYPES).map(([id, f]) => [id, f.released === true]));
for (const id of NEW_YEAR) PROTOTYPES[id].released = false;
globalThis.SWITCHES_AS_SET = true; // (tools/game_sim/real-rules.mjs: don't ask the published branch either)
