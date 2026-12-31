// Every attack's effects in its own element (prototype own_effects; the owner, 2026-12-29, of the Tide leviathan: "the
// particle should be specific to the boss and should correspond to like whatever element it is", and "the ground pattern
// didn't change on the attack pattern ... these fixes are done for all the bosses").
//
// What was wrong. The screen looked a boss's attack up among the raid bosses' moves and, for one that isn't there, played
// the dusk element's burst: big purple crystals with pink sparks (battle/fx/dusk_burst.png), whatever the boss. A
// warning's colours fell back to The Forgetting's purple the same way, and a plain hit to the spark element's stars.
//
// Now ONE table says it for each attack of a boss, a mini boss and the new enemies: ATTACKS. A normal enemy's go by the
// element of the move itself. There is no "otherwise": an attack nobody listed, or an element nobody knows, throws in
// tests/js/ownfx.test.mjs, and on the screen shows plain dust, never another element's effect.
//
// Only looks: what an attack strikes, when, and how hard is not in here. No screen code; groundwarn.js and
// livebattle-ui.js read it.
import { feature } from "../prototype.js";

export const OWN_FX = feature("own_effects");

/** The looks besides the six elements' own. `el`: the element whose pictures serve (warn/, and battle/fx's impact, burst,
 * wave); `colours` as groundwarn.js LOOKS: tone, its light one, edge, hottest, mark, and the hit's glow (none: the hottest); `dye`: those pictures' dots in other
 * colours of the 68; `tile`, `puff`: its own ground (64 or 128 square) and burst (warn/<name>_ground, _burst), as drawn, no dye. `fx`: the element of the battle/fx pictures, when it isn't `el`. */
export const LOOKS = {
  // the leviathan: wet sand, pools and foam
  sea: { el: "tide", tile: "sea", colours: ["966c6c", "ab947a", "30e1b9", "8ff8e2", "966c6c", "0eaf9b"], dye: {} },
  // the Si'lat, and the Dokkaebi: bark and leaves, no yellow
  thicket: { el: "grove", colours: ["2e222f", "676633", "91db69", "cddf6c", "4c3e24", "239063"], dye: {} },
  // the Geode warden: the cracks glow like its crystals, not like lava
  crystal: { el: "stone", tile: "crystal", colours: ["323353", "7f708a", "eaaded", "8fd3ff", "323353", "4d9be6"],
    dye: { e83b3b: "8fd3ff", f79617: "eaaded", fbff86: "ffffff", f9c22b: "eaaded", fb6b1d: "8fd3ff", b33831: "4d9be6", ae2334: "4d9be6", "6e2727": "4d65b4", "7a3045": "4d65b4", "45293f": "2e222f" } },
  // wind (Alicanto's wings, the Dahu's charge): blown dust and bent grass
  wind: { el: "stone", tile: "gale", puff: "gale", colours: ["625565", "9babb2", "c7dcd0", "c7dcd0", "625565"],
    dye: { e83b3b: "9babb2", f79617: "c7dcd0", fbff86: "ffffff", f9c22b: "ffffff", fb6b1d: "c7dcd0", b33831: "7f708a", ae2334: "7f708a", "6e2727": "625565", "7a3045": "625565", "45293f": "3e3546" } },
  // paper and rubbing out (Blank Page, paper darts): pale scraps, no fog
  paper: { el: "dusk", tile: "paper", colours: ["625565", "9babb2", "c7dcd0", "c7dcd0", "9babb2"], dye: { "905ea9": "9babb2", a884f3: "c7dcd0", eaaded: "ffffff", "9babb2": "7f708a", "6b3e75": "625565" } },
  // the Word Collector's ink: black, with a violet rim
  ink: { el: "dusk", tile: "ink", colours: ["2e222f", "625565", "a884f3", "eaaded", "2e222f", "6b3e75"], dye: {} },
  // beasts of the dark that aren't fog (rats, bats, moth dust, the Amphisbaena): grey dust
  shade: { el: "dusk", tile: "gale", colours: ["3e3546", "7f708a", "9babb2", "c7dcd0", "3e3546"], dye: { "905ea9": "625565", a884f3: "7f708a", eaaded: "9babb2", "9babb2": "3e3546", "6b3e75": "2e222f", ffffff: "c7dcd0" } },
};
/** The element whose battle/fx pictures stand for each (impact, burst, wave, trail): said for every one there is. "plain"
 * is a bodily hit: stones and dust. */
export const FX_ELEMENT = { ember: "ember", tide: "tide", grove: "grove", spark: "spark", stone: "stone", dusk: "dusk", plain: "stone", gale: "stone", sea: "tide", thicket: "grove", crystal: "stone", wind: "stone", paper: "stone", shade: "stone", ink: "dusk" };
/** The fog's own ground, in place of the curly clouds of warn/dusk_ground. */
export const FOG_TILE = "fog";
/** The water the leviathan throws up where it leaves the sea, and where its head goes in: open in the middle for its body. */
export const LEAP_BURST = { file: "adventure/warn/leap_burst.png", w: 96, h: 64, at: [48, 60], frames: 6 };
export const fxElement = (el) => FX_ELEMENT[el] || "stone";

/** What comes out of the ground: strips drawn for one boss. A cell of `w` x `h`, `at` its point on the spot, `frames`
 * [picture, ms], `files` drawn one over the other, `rows` how many kinds down the sheet, `still` the one
 * picture shown where less movement is asked for (none: the longest), `small` the same for a small spot. */
export const BURSTS = {
  splash: { files: ["adventure/warn/sea_geyser.png"], still: 4, w: 64, h: 80, at: [32, 72], rows: 1, frames: [[0, 70], [1, 70], [2, 80], [3, 100], [4, 100], [5, 100], [6, 110], [7, 120]],
    small: { files: ["adventure/warn/sea_geyser_small.png"], w: 32, h: 48, at: [16, 42] } },
  crystals: { files: ["adventure/fx/geode_sprout.png"], w: 48, h: 64, at: [24, 56], rows: 3, frames: [[1, 40], [2, 40], [3, 50], [4, 60], [5, 260], [4, 60], [3, 50], [2, 50], [1, 50]] },
  ink: { files: ["adventure/fx/ink_puddle.png"], w: 32, h: 32, at: [16, 18], rows: 1, frames: [[0, 90], [1, 130], [2, 260], [3, 160]] },
};

/** The leviathan's crest of foam, facing right: one long piece of `h`, joining on itself; `ms` a frame. */
export const CREST = { file: "adventure/warn/sea_wave_long.png", w: 28, h: 174, frames: 4, ms: 110 };

/** The Geode warden's front of crystals, facing right: three clusters, 4 frames of 32 each (tips, half, full, a glint). */
export const SHARDS = ["a", "b", "c"].map((k) => `adventure/warn/crystal_wave_${k}.png`);

/** A hit with a body, no element in it: a white star and dust, 6 frames of 32. */
export const PLAIN_HIT = "adventure/warn/plain_impact.png";

/** Every attack: [its look or element, what bursts out where it lands, why the ground does not change].
 * Burst: a name of BURSTS; "ground": the element's own out of the ground (groundwarn.js); "drawn": the boss's drawer or
 * boss/fx has a picture of its own for it; "wave": it rolls, and the wave is its picture. */
const A = {
  // the Tide leviathan
  tidal_slam: ["sea", "splash"], undertow: ["sea", "splash"], spray_volley: ["sea", "splash"], whirlpool: ["sea", "wave"], lev_leap: ["sea", "drawn"],
  // the Si'lat, and she as you
  thorn_lash: ["thicket", "ground"], bramble_snare: ["thicket", "ground"], borrowed_voice: ["thicket", "ground"], thicket_ring: ["thicket", "wave"],
  silat_line: ["thicket", "ground"], silat_rush: ["thicket", "ground"], silat_near: ["thicket", "ground"], silat_leap: ["thicket", "ground"], silat_thorns: ["thicket", "ground"],
  // the Ifrit
  smoke_breath: ["ember", "ground"], ember_spit: ["ember", "ground"], ash_fall: ["ember", "ground"], flare: ["ember", "wave"], fire_cinders: ["ember", "ground"], fire_leap: ["ember", "ground"],
  // the Marid
  crackle: ["spark", "drawn"], spilled_words: ["spark", "ground"], stopper_slam: ["spark", "drawn"], bottled_storm: ["spark", "wave"],
  marid_bolt: ["spark", "drawn"], marid_call: ["spark", "drawn"], marid_throw: ["spark", "drawn"],
  // the Geode warden
  crystal_rain: ["crystal", "crystals"], geode_slam: ["crystal", "crystals"], shard_spray: ["crystal", "crystals"], crystal_ring: ["crystal", "wave"], geode_sprout: ["crystal", "drawn"], geode_dark: ["crystal", "drawn"],
  // the Nasnas: half of him is fog
  hop_crash: ["dusk", "ground"], half_shadow: ["dusk", "ground"], wisp_chase: ["dusk", "ground"], split_fog: ["dusk", "wave"], nas_leap: ["dusk", "drawn"], nas_claw: ["dusk", "drawn"], nas_drops: ["dusk", "drawn"],
  // the Mumbler: lost words
  mumble_wave: ["dusk", "wave"], dripping_words: ["dusk", "ground"], chain_of_words: ["dusk", "ground"], drown_out: ["tide", "ground"], mumbler_slam: ["dusk", "drawn"], mumbler_rush: ["dusk", "drawn"], mumbler_ring: ["dusk", "wave"],
  // Static
  static_burst: ["spark", "ground"], feedback_line: ["spark", "ground"], alarm_cone: ["spark", "ground"], white_noise: ["spark", "wave"],
  junk_door: ["stone", "drawn"], junk_barrel: ["stone", "drawn"], junk_shove: ["stone", "drawn"], junk_horn: ["spark", "drawn"], spark_spits: ["spark", "drawn"], spark_pop: ["spark", "drawn"],
  // Blank Page
  erase: ["paper", "drawn"], margin_lines: ["paper", "drawn"], page_fold: ["paper", "drawn"], page_rub: ["paper", "drawn"], page_half: ["paper", "drawn"],
  blank_out: ["paper", "drawn"],
  // the Word Collector: ink and purple fog, his borrowed tricks too
  jar_toss: ["dusk", "ground"], quill_storm: ["ink", "ink"], ink_tide: ["ink", "ink"], the_collection: ["dusk", "ground"], coll_leap: ["ink", "ink"], coll_bolt: ["ink", "ink"], coll_dark: ["dusk", "drawn"], coll_storm: ["dusk", "drawn"], coll_claws: ["ink", "ink"],
  set_jars: ["dusk", "ground", "It hurts nobody: a sign at his feet (livebattle-ui.js atFeet)"], call_makings: ["dusk", "ground", "It hurts nobody: a sign at his feet (livebattle-ui.js atFeet)"],
  // El Testigo
  witness_stamp: ["stone", "drawn"], witness_crack: ["stone", "drawn"], witness_sweep: ["stone", "drawn"], witness_disc: ["stone", "drawn"], witness_disc_back: ["stone", "drawn"], witness_rocks: ["stone", "drawn"],
  // the mini bosses, and the new enemies of Cíbola
  alicanto_dash: ["wind", "drawn"], alicanto_beat: ["wind", "ground"], alicanto_spit: ["ember", "drawn"],
  dokkaebi_grab: ["thicket", "drawn"], dokkaebi_stones: ["stone", "drawn"], dokkaebi_slam: ["thicket", "drawn"],
  kui_hop: ["spark", "drawn"], kui_bellow: ["tide", "drawn"], kui_rain: ["spark", "drawn"],
  kui_ring: ["spark", "drawn", "It drums three times a bar with 0.3 s of warning: a whole floor changing each time would hide the fight, so rings of dots run out along its way instead (advmini-kui.js)"],
  dahu_charge: ["wind", "drawn"], dahu_stones: ["stone", "drawn"],
  karkadann_charge: ["ember", "drawn"], karkadann_stamp: ["stone", "drawn"], karkadann_rake: ["ember", "drawn"],
  bluecap_tub: ["stone", "drawn"], bluecap_picks: ["stone", "drawn"], bluecap_fall: ["stone", "drawn"],
  berberoka_slap: ["stone", "drawn"], berberoka_mud: ["stone", "drawn"], berberoka_flood: ["tide", "drawn"],
  amphisbaena_lunge: ["shade", "drawn"], amphisbaena_coil: ["stone", "drawn"], amphisbaena_spit: ["shade", "drawn"], amphisbaena_hoop: ["stone", "drawn"],
  golem_fist: ["stone", "drawn"], golem_throw: ["stone", "drawn"], golem_drop: ["stone", "drawn"], chip_hop: ["stone", "drawn"],
};
export const ATTACKS = Object.fromEntries(Object.entries(A).map(([id, [look, burst, why]]) => [id, { look, burst, why: why || null }]));
/** A normal enemy's attack whose look isn't simply its element's: paper is paper, a rat is no fog. */
export const FOE_LOOK = { area_ink: "ink", paper_cuts: "paper", dust_flick: "shade", hush_dust: "shade", bat_bite: "shade", shriek: "shade", rat_nip: "shade", rat_lunge: "shade", wing_clip: "shade", echo: "shade", wing_buffet: "shade" };

/** An attack's row, or null (a normal enemy's, a creature's). */
export const attackRow = (move) => (Object.prototype.hasOwnProperty.call(ATTACKS, move) ? ATTACKS[move] : null);
/** The look a move wears, or null: its element's own. */
export const lookNameOf = (move) => (attackRow(move) || {}).look || FOE_LOOK[move] || null;
/** Kinds that reach across the window: painted dot by dot (groundwarn.js) one would hold a phone's picture up as it
 * starts, so their ground is laid as a pattern instead (livebattle-ui.js drawZones). */
export const PATTERNED = new Set(["ring", "safe"]);
/** Does this attack's ground change with the switch on, and how: "dots" (groundwarn.js), "pattern", or null (its `why`). */
export function groundOf(move, kind) {
  const row = attackRow(move);
  return !row || row.why ? null : PATTERNED.has(kind) ? "pattern" : "dots";
}
