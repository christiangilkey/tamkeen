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
 * wave); `colours` as groundwarn.js LOOKS: tone, its light one, edge, hottest, mark; `dye`: those pictures' dots in other
 * colours of the 68. `fx`: the element of the battle/fx pictures, when it isn't `el`. */
export const LOOKS = {
  // the leviathan: wet sand, pools and foam
  sea: { el: "tide", colours: ["966c6c", "ab947a", "30e1b9", "8ff8e2", "966c6c"], dye: {} },
  // the Geode warden: the cracks glow like its crystals, not like lava
  crystal: { el: "stone", colours: ["484a77", "7f708a", "eaaded", "8fd3ff", "4d65b4"],
    dye: { e83b3b: "4d9be6", f79617: "8fd3ff", fbff86: "ffffff", f9c22b: "eaaded", fb6b1d: "8fd3ff", b33831: "484a77", ae2334: "484a77", "6e2727": "323353", "7a3045": "484a77", "45293f": "323353" } },
  // wind (Alicanto's wings, the Dahu's charge): cracks full of pale dust
  wind: { el: "stone", colours: ["625565", "9babb2", "c7dcd0", "c7dcd0", "625565"],
    dye: { e83b3b: "9babb2", f79617: "c7dcd0", fbff86: "ffffff", f9c22b: "ffffff", fb6b1d: "c7dcd0", b33831: "7f708a", ae2334: "7f708a", "6e2727": "625565", "7a3045": "625565", "45293f": "3e3546" } },
  // paper and rubbing out (Blank Page, paper darts): pale scraps, no fog
  paper: { el: "dusk", colours: ["625565", "9babb2", "c7dcd0", "c7dcd0", "9babb2"], dye: { "905ea9": "9babb2", a884f3: "c7dcd0", eaaded: "ffffff", "9babb2": "7f708a", "6b3e75": "625565" } },
  // beasts of the dark that aren't fog (rats, bats, moth dust, the Amphisbaena): grey dust
  shade: { el: "dusk", colours: ["3e3546", "7f708a", "9babb2", "c7dcd0", "3e3546"], dye: { "905ea9": "625565", a884f3: "7f708a", eaaded: "9babb2", "9babb2": "3e3546", "6b3e75": "2e222f", ffffff: "c7dcd0" } },
};
/** The element whose battle/fx pictures stand for each (impact, burst, wave, trail): said for every one there is. "plain"
 * is a bodily hit: stones and dust. */
export const FX_ELEMENT = { ember: "ember", tide: "tide", grove: "grove", spark: "spark", stone: "stone", dusk: "dusk", plain: "stone", gale: "stone", sea: "tide", crystal: "stone", wind: "stone", paper: "stone", shade: "stone" };
export const fxElement = (el) => FX_ELEMENT[el] || "stone";

/** What comes out of the ground: strips drawn for one boss. A cell of `w` x `h`, `at` its point on the spot, `frames`
 * [picture, ms], `files` drawn one over the other, `rows` how many kinds side by side down the sheet. */
export const BURSTS = {
  splash: { files: ["boss/lantern_eel/fx/splash_small_back.png", "boss/lantern_eel/fx/splash_small_front.png"], w: 96, h: 64, at: [48, 48], rows: 1, frames: [[0, 80], [1, 90], [2, 150], [3, 120], [4, 140]] },
  crystals: { files: ["adventure/fx/geode_sprout.png"], w: 48, h: 64, at: [24, 56], rows: 3, frames: [[1, 40], [2, 40], [3, 50], [4, 60], [5, 260], [4, 60], [3, 50], [2, 50], [1, 50]] },
  ink: { files: ["adventure/fx/ink_puddle.png"], w: 32, h: 32, at: [16, 18], rows: 1, frames: [[0, 90], [1, 130], [2, 260], [3, 160]] },
};

/** Every attack: [its look or element, what bursts out where it lands, why the ground does not change].
 * Burst: a name of BURSTS; "ground": the element's own out of the ground (groundwarn.js); "drawn": the boss's drawer or
 * boss/fx has a picture of its own for it; "wave": it rolls, and the wave is its picture. */
const A = {
  // the Tide leviathan
  tidal_slam: ["sea", "splash"], undertow: ["sea", "splash"], spray_volley: ["sea", "splash"], whirlpool: ["sea", "wave"], lev_leap: ["sea", "drawn"],
  // the Si'lat, and she as you
  thorn_lash: ["grove", "ground"], bramble_snare: ["grove", "ground"], borrowed_voice: ["grove", "ground"], thicket_ring: ["grove", "wave"],
  silat_line: ["grove", "ground"], silat_rush: ["grove", "ground"], silat_near: ["grove", "ground"], silat_leap: ["grove", "ground"], silat_thorns: ["grove", "ground"],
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
  blank_out: ["paper", "drawn", "It wipes the whole page white but for one spot: the empty page is the attack, so nothing may be painted on it"],
  // the Word Collector: ink and purple fog, his borrowed tricks too
  jar_toss: ["dusk", "ground"], quill_storm: ["dusk", "ink"], ink_tide: ["dusk", "ink"], the_collection: ["dusk", "ground"], coll_leap: ["dusk", "ink"], coll_bolt: ["dusk", "ink"], coll_dark: ["dusk", "drawn"],
  set_jars: ["dusk", "ground", "It hurts nobody: he puts his jars down"], call_makings: ["dusk", "ground", "It hurts nobody: he calls his makings"],
  // El Testigo
  witness_stamp: ["stone", "drawn"], witness_crack: ["stone", "drawn"], witness_sweep: ["stone", "drawn"], witness_disc: ["stone", "drawn"], witness_disc_back: ["stone", "drawn"], witness_rocks: ["stone", "drawn"],
  // the mini bosses, and the new enemies of Cíbola
  alicanto_dash: ["wind", "drawn"], alicanto_beat: ["wind", "drawn"], alicanto_spit: ["ember", "drawn"],
  dokkaebi_grab: ["grove", "drawn"], dokkaebi_stones: ["stone", "drawn"], dokkaebi_slam: ["grove", "drawn"],
  kui_hop: ["spark", "drawn"], kui_bellow: ["tide", "drawn"], kui_rain: ["spark", "drawn"],
  kui_ring: ["spark", "drawn", "It drums three times a bar with a warning of its own: a warning across the whole floor each time would hide the fight"],
  dahu_charge: ["wind", "drawn"], dahu_stones: ["stone", "drawn"],
  karkadann_charge: ["ember", "drawn"], karkadann_stamp: ["stone", "drawn"], karkadann_rake: ["ember", "drawn"],
  bluecap_tub: ["stone", "drawn"], bluecap_picks: ["stone", "drawn"], bluecap_fall: ["stone", "drawn"],
  berberoka_slap: ["stone", "drawn"], berberoka_mud: ["stone", "drawn"], berberoka_flood: ["tide", "drawn"],
  amphisbaena_lunge: ["shade", "drawn"], amphisbaena_coil: ["stone", "drawn"], amphisbaena_spit: ["shade", "drawn"], amphisbaena_hoop: ["stone", "drawn"],
  golem_fist: ["stone", "drawn"], golem_throw: ["stone", "drawn"], golem_drop: ["stone", "drawn"], chip_hop: ["stone", "drawn"],
};
export const ATTACKS = Object.fromEntries(Object.entries(A).map(([id, [look, burst, why]]) => [id, { look, burst, why: why || null }]));
/** A normal enemy's attack whose look isn't simply its element's: paper is paper, a rat is no fog. */
export const FOE_LOOK = { paper_cuts: "paper", dust_flick: "shade", hush_dust: "shade", bat_bite: "shade", shriek: "shade", rat_nip: "shade", rat_lunge: "shade", wing_clip: "shade", echo: "shade", wing_buffet: "shade" };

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
