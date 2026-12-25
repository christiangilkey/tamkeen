// How long an Adventure guardian's attack warns (prototype "adv_fair_warnings"; the skill boss-design's floor,
// 2026-12-24: every attack has a clear way out). Its moves are the raids' own rows (raid.js BOSS_MOVES), where friends
// spread out and many creatures are quick; alone, a slow creature that sees a big circle land on its feet could not
// walk out of it in a second. These are the warnings that let it, measured by tools/game_sim/boss-floor.mjs --fair
// (0.3 s to react, the shortest straight way out, no jump). The raids keep theirs: nothing here is read by them.
// A switch of its own, so that fairness can go out before the new fights do; a new fight (a guardian's row marked `fair`,
// advboss-*.js) always warns this long.
export const FAIR_WARN = {
  tidal_slam: 1.4,                                          // the Tide leviathan
  borrowed_voice: 1.5, thorn_lash: 1.5, bramble_snare: 1.2, thicket_ring: 1.7, // the Si'lat
  smoke_breath: 1.4, flare: 1.6,                            // the Ifrit
  stopper_slam: 1.4,                                        // the Marid
  geode_slam: 1.4, shard_spray: 1.5,                        // the Geode warden
  hop_crash: 1.4, half_shadow: 1.4,                         // the Nasnas
  mumble_wave: 1.5, chain_of_words: 1.6,                    // the Mumbler
  alarm_cone: 1.4,                                          // Static
  page_fold: 1.4, erase: 1.4,                               // Blank Page
  ink_tide: 2.3,                                            // the Word Collector
};
/** The way through a guardian's rolling ring, px across at the least: 28 leaves 18 for a creature's body to pass. */
export const FAIR_GAP = 44;
/** This attack's warning, in seconds: `fair` for a guardian while the prototype is on, and for the new fights always. */
export const warnOf = (mv, fair = false) => (fair && FAIR_WARN[mv.id]) || mv.warn || 1;
