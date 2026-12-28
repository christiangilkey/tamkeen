// Fair warnings in raids (prototype "raid_fair"; the skill boss-design's floor, asked for by the hub, 2026-12-25: every
// attack has a clear way out). A raid boss's attack may warn longer here, set its aim earlier or be a little smaller than
// its row in raid.js says; nothing else about it changes. Adventure's guardians use the same rows and have their own
// table (advfair.js), so the rows themselves stay as they are.
//
// Who decides: the host, alone. It sends every danger zone with its own warning and its own size (crowdbattle.js
// snapshot), and every app, older ones too, draws exactly what it is sent. So one device with this on and one without
// it never disagree about where or when an attack lands (tests/js/raidfair.test.mjs, tools/game_sim/raid-mixed.mjs).
//
// Measured with tools/game_sim/raid-floor.mjs --fair: 0.3 s to notice, the slowest creatures, on the arena's own ground,
// and once more with --late 0.25: a player on another device sees it later, and their steps arrive later.

/** By attack: `warn` seconds it warns; `step` the same for a pattern's second part; `lock` when one that follows stops
 * following, seconds after it shows; `zone` sizes in place of its own. */
export const RAID_FAIR = {
  // The Forgetting
  babble_wave: { warn: 1.6, zone: { gap: 44 } }, garble_rain: { warn: 1.3 }, fog_bank: { warn: 1.4 }, lost_word: { step: 1.5 },
  echo_fog: { warn: 1.6, lock: 0.35 }, swarm_chaser: { warn: 1.3, lock: 0.4 },
  // The Marid
  stopper_slam: { warn: 1.5 }, bottled_storm: { warn: 1.8 }, chain_lightning: { warn: 1.6, zone: { r: 60 } },
  // (its closing ring used to end at the boss's own body, with its way through always on the far side: now it runs out
  // before it gets there, so close by the Marid is out of it too)
  bottle_undertow: { warn: 1.6, zone: { r0: 210, r1: 70, gap: 44 } },
  // The Ifrit
  smoke_breath: { warn: 1.6, zone: { deg: 34 } }, ember_spit: { warn: 1.4, lock: 0.4 }, ash_fall: { warn: 1.3 }, flare: { warn: 1.7, zone: { gap: 44 } },
  // The Si'lat
  thorn_lash: { warn: 1.7, zone: { deg: 44 } }, bramble_snare: { warn: 1.3 }, borrowed_voice: { warn: 1.5 }, thicket_ring: { warn: 1.8, zone: { gap: 44 } }, root_net: { warn: 1.3 },
  // The Nasnas
  hop_crash: { warn: 1.5 }, half_shadow: { warn: 1.7, zone: { deg: 31 } }, wisp_chase: { warn: 1.4, lock: 0.4 }, split_fog: { warn: 1.8 }, shadow_step: { warn: 1.4, lock: 0.35 },
};
/** A longer warning is taken off the boss's rest after the attack, down to this many seconds of rest: it attacks as often
 * as it did, so a raid isn't made easy by its warnings. */
export const FAIR_REST = 1.5;
/** This attack as a fair raid makes it (the row itself when it needs nothing). */
export function fairMove(m) {
  const f = m && Object.prototype.hasOwnProperty.call(RAID_FAIR, m.id) ? RAID_FAIR[m.id] : null;
  return f ? { ...m, ...f, zone: { ...m.zone, ...(f.zone || {}) } } : m;
}
