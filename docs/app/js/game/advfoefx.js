// Adventure mode: each foe attack's own effect (prototype "adv_foe_fx"; the owner, 2026-12-13: "I want actual specific
// particle effects for each enemy, right now they reuse the purple goop looking attack animation"). Until now every
// foe move landed with the dusk element's burst (battle/fx/dusk_burst.png, the "purple goop"), because the screen looks
// a move up among the raid bosses' and a foe's is not there. Here each foe, guardian and Word Collector move belongs to
// a family of look-alike attacks, and a family's strips are shared by all its moves.
//
// Art (game-art/adventure/foefx/, hand-drawn in Aseprite on Resurrect 64 by the asset chat; frames side by side):
//   <family>_land.png  where the attack lands, on the ground: 8 frames of 64x64, played once; the frame's point
//                      (32, 48) goes on the spot. Copies are spread over a big shape (fxSpots), so draw one burst,
//                      not the whole area.
//   <family>_hit.png   on the creature it hits: 6 frames of 48x48, played once, centred on its body.
//   <family>_fly.png   only for the families in FLY: the shot itself as it flies after the creature, 4 frames of
//                      32x32, a loop, centred, round (it is not turned).
// A strip not drawn yet: the old look stays (the dusk burst, the element's impact, the plain orb), so the game plays
// the same while the art arrives one family at a time.
//
// No screen code here: livebattle-ui.js (landings and hits) and adventure-draw.js (the flying shot) ask this file.

/** The families: what each looks like and where it plays, for the art brief, and the moves that use it. */
export const FAMILIES = {
  bite: { look: "snapping jaws: two white tooth crescents closing, a fleck of spit", where: "just in front of the foe",
    moves: ["ink_nip", "claw_pinch", "gull_peck", "tick_nip", "bat_bite", "maw_chomp", "rat_nip", "rat_lunge", "mite_nibble",
      "mandible", "tortoise_bite", "rook_peck", "magpie_peck"] },
  claw: { look: "three quick slash streaks, pale, fading fast", where: "just in front of the foe, or on you (a blink-slash)",
    moves: ["tail_whip", "stone_claw", "shovel_swipe", "straw_swat", "wing_clip", "double_slash"] },
  thud: { look: "a heavy landing: a ring of dust and a few pebbles kicked up", where: "in front of the foe, or where it lands on you",
    moves: ["jar_bump", "seal_bump", "headbutt", "grub_bump", "shelf_slam", "gargoyle_slam", "hop_crash", "marid_throw", "junk_door", "junk_barrel", "nas_leap", "nas_claw", "plant_banner", "witness_stamp", "witness_sweep", "witness_disc", "witness_disc_back", "golem_fist", "golem_drop", "chip_hop", "alicanto_dash", "alicanto_beat", "dokkaebi_slam", "dokkaebi_grab", "kui_hop", "dahu_charge", "amphisbaena_lunge", "amphisbaena_coil", "amphisbaena_hoop", "berberoka_slap", "berberoka_flood", "bluecap_tub", "karkadann_charge", "karkadann_stamp"] },
  clang: { look: "metal on metal: a white-gold star and sparks flying off", where: "in front of the foe, and along a crossbow bolt's line",
    moves: ["helm_bash", "junk_shove", "shield_bash", "chain_sweep", "bolt"] },
  ink: { look: "a splash of black-blue ink with drops and a glossy rim", where: "where it lands on you, and all along ink lines and waves",
    moves: ["coll_leap", "coll_bolt", "blot_hop", "nib_jab", "inkline", "ink_wave", "quill_storm", "ink_tide", "maw_spit"] },
  paper: { look: "torn paper scraps and paper darts fluttering out", where: "along the darts' fan and over a folded-page cone",
    moves: ["paper_cuts", "page_fold", "margin_lines"] },
  blank: { look: "a white flash that wipes the colour out, eraser crumbs drifting", where: "where you stand (Blank Page's erasing)",
    moves: ["erase", "blank_out", "page_rub", "page_half"] },
  dust: { look: "a puff of pale grey moth dust with a few glints", where: "where you stand", moves: ["dust_flick", "hush_dust"] },
  wax: { look: "a splat of hot red wax, a seal's ring pressed in it", where: "where you stand", moves: ["stamp", "drip_splat"] },
  glass: { look: "a jar shattering: glass shards and a burst of trapped light", where: "where a jar lands, and along a jar's light beam",
    moves: ["jar_light", "jar_toss", "set_jars", "the_collection"] },
  splash: { look: "a splash of sea water: a crown of drops and foam", where: "where it lands, along water jets, round water rings",
    moves: ["jelly_sting", "tide_pulse", "tongue_flick", "lily_leap", "barnacle_lob", "tidal_slam", "undertow", "spray_volley",
      "whirlpool", "lev_leap", "drown_out", "kui_bellow"] },
  spores: { look: "a soft green puff of spores, little motes floating up", where: "where you stand, and round a Puffcap's moss ring",
    moves: ["spore_puff", "moss_ring"] },
  thorns: { look: "thorny brambles stabbing up out of the ground, a few leaves", where: "along a thorn roll and the Si'lat's lashes",
    moves: ["bramble_jab", "thorn_roll", "thorn_lash", "bramble_snare", "thicket_ring", "silat_line", "silat_rush", "silat_near", "silat_leap", "silat_thorns"] },
  fire: { look: "a burst of orange flame and embers", where: "where a fireball or lava lands, round a ring of fire",
    moves: ["cinder_spit", "tick_pop", "lava_lob", "vent_burst", "ember_spit", "flare", "fire_cinders", "fire_leap"] },
  smoke: { look: "rolling dark smoke with falling ash flakes", where: "over the Ifrit's smoke cone and ash circles",
    moves: ["smoke_breath", "ash_fall"] },
  static: { look: "yellow electric zigzags crackling over the ground", where: "on the ground where it strikes, along feedback lines",
    moves: ["static_zap", "spark_ball", "spark_chain", "static_burst", "feedback_line", "white_noise", "spilled_words", "bottled_storm", "marid_bolt", "spark_spits", "spark_pop", "junk_horn"] },
  lightning: { look: "a bolt striking down from the sky, a bright flash at its foot", where: "where each lightning mark lands",
    moves: ["bell_strike", "thunder_ring", "crackle", "stopper_slam", "kui_ring", "kui_rain", "marid_call"] },
  gust: { look: "white wind streaks and a couple of feathers", where: "along a dive's line and in front of beating wings",
    moves: ["gull_dive", "wing_buffet"] },
  sound: { look: "curved sound waves rippling out, a little shake to them", where: "over a shriek's or an alarm's cone, and where an echo lands",
    moves: ["shriek", "echo", "alarm_cone"] },
  crystal: { look: "violet-blue crystal shards bursting, a sparkle on each", where: "where crystals fall or burst, round crystal rings",
    moves: ["crystal_spike", "crystal_shard", "geode_roll", "crystal_rain", "geode_slam", "shard_spray", "crystal_ring", "geode_sprout"] },
  rocks: { look: "rocks crashing down and breaking into rubble and dust", where: "where each rock or bomb lands, round a falling roof",
    moves: ["rock_bombs", "roof_fall", "ore_drop", "witness_rocks", "witness_crack", "golem_throw", "alicanto_spit", "dokkaebi_stones", "dahu_stones", "amphisbaena_spit", "berberoka_mud", "bluecap_picks", "bluecap_fall", "karkadann_rake"] },
  moon: { look: "a pale silver-lilac glow bursting, moth-wing scales drifting", where: "at each of the moth's orbs, and the wisp's touch",
    moves: ["twin_orbs", "wisp_touch"] },
  fog: { look: "grey-violet fog curling open, a wisp's two eyes in it", where: "over the Nasnas's fans and rings, and its chasing wisp",
    moves: ["half_shadow", "wisp_chase", "split_fog", "borrowed_voice", "nas_drops", "geode_dark"] },
  letters: { look: "loose letters scattering and spinning out, a little ink", where: "where words drip and round word rings and chains",
    moves: ["mumble_wave", "mumbler_slam", "mumbler_rush", "mumbler_ring", "chain_of_words", "dripping_words", "call_makings", "coll_dark", "coll_storm", "coll_claws"] },
};
/** The families whose shot flies after the creature (an orb), and so also have a <family>_fly.png. */
export const FLY = new Set(["fire", "static", "crystal", "fog"]);
const OF = {};
for (const [fam, f] of Object.entries(FAMILIES)) for (const m of f.moves) OF[m] = fam;
/** A move's family, or null (a creature's move, or one not sorted yet). */
export const familyOf = (move) => OF[move] || null;
/** Moves whose landing is drawn by advboss-draw.js itself (the parts-built foes): never the old dusk burst on top. */
export const drawsOwn = (move) => /^(witness|golem|chip|alicanto|dokkaebi|kui|dahu|karkadann|bluecap|berberoka|amphisbaena)_/.test(move || "");
/** Moves whose warning is drawn there too, the usual one left out: the Kui's ring comes three times a bar, and a warning
 * over the whole screen each time would hide the fight. */
export const warnsOwn = (move) => move === "kui_ring";
/** A family strip's file (part: "land", "hit" or "fly"). */
export const fxFile = (family, part) => `adventure/foefx/${family}_${part}.png`;
/** How each part plays (the screen's FX_INFO rows): ms per frame and the anchor, a share of the frame's size. */
export const FX_PLAY = {
  foeland: { ms: [60, 60, 70, 70, 80, 90, 100, 110], at: [0.5, 0.75] },
  foehit: { ms: [50, 60, 70, 80, 90, 110], at: [0.5, 0.5] },
  foefly: { ms: 90, loop: true, at: [0.5, 0.5] },
};

const STEP = 36; // px between copies along a line or a ring (a 64 px burst overlaps its neighbours a little)
/** Where one landing plays its burst: a list of {x, y, delay} (delay in seconds) spread over the zone's shape, so a big
 * area shows many small bursts rather than one stretched one, and a line's run along it. At most 16. */
export function fxSpots(z) {
  const out = [];
  const add = (x, y, delay = 0) => { if (out.length < 16) out.push({ x, y, delay }); };
  switch (z.kind) {
    case "orb": break; // (it flies, then hits: the fly strip and the hit, nothing where it starts)
    case "line": case "sweep": {
      const dx = z.kind === "sweep" ? Math.cos(z.a0 + z.turn) : z.dx, dy = z.kind === "sweep" ? Math.sin(z.a0 + z.turn) : z.dy;
      const n = Math.max(1, Math.min(16, Math.round(z.len / STEP)));
      for (let i = 0; i < n; i++) { const d = (i + 0.5) * (z.len / n); add(z.x + dx * d, z.y + dy * d, i * 0.04); } // (racing out along it)
      break;
    }
    case "cone": {
      const ang = Math.atan2(z.dy, z.dx);
      for (const k of [0.4, 0.75]) for (const s of [-0.6, 0, 0.6]) add(z.x + Math.cos(ang + s * z.half) * z.r * k, z.y + Math.sin(ang + s * z.half) * z.r * k, k * 0.15);
      break;
    }
    case "ring": { // two rounds of bursts on the rolling wave (drawZones: it rolls from r0 to r1 in 0.8 s), none in its gap
      const gap = z.gap ? z.gap / Math.max(z.r1, 1) / 2 + 0.15 : 0;
      for (const [share, delay] of [[0.45, 0.3], [0.95, 0.72]]) {
        const r = z.r0 + (z.r1 - z.r0) * share, n = Math.max(6, Math.min(8, Math.round((2 * Math.PI * r) / (STEP * 2))));
        for (let i = 0; i < n; i++) {
          const a = (z.gapAt || 0) + Math.PI / n + (i * 2 * Math.PI) / n;
          const off = Math.abs(Math.atan2(Math.sin(a - (z.gapAt || 0)), Math.cos(a - (z.gapAt || 0))));
          if (gap && off < gap) continue;
          add(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, (delay * (z.roll || 0.8)) / 0.8);
        }
      }
      break;
    }
    case "safe": { // everywhere but the spot: two rounds outside it
      for (const [k, n] of [[1.8, 6], [3.2, 8]]) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + k; add(z.x + Math.cos(a) * z.r * k, z.y + Math.sin(a) * z.r * k, (k - 1.8) * 0.1); }
      break;
    }
    default: { // a circle (and anything else): one in the middle, more round it when it is big
      add(z.x, z.y);
      const r = z.r || 0;
      if (r > 34) { const n = r > 60 ? 6 : 4; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.6; add(z.x + Math.cos(a) * r * 0.55, z.y + Math.sin(a) * r * 0.5, 0.05); } }
    }
  }
  return out;
}
