// The element of a raid boss (prototypes "raid_fx" and "raid_elements"; the owner, 2026-12-23: "the element or type that
// the raid bosses turn into, they should change the attack animation as well ... And different elements like are
// stronger versus different creatures"). A raid boss never comes in its normal colours (raidvariants.js LOOKS), and the
// version it comes in looks like an element: Burning Pages is on fire. Until now every version of a boss still counted
// as its first element (The Forgetting always dusk). Here each version has its own.
//   raid_fx        its attacks look like that element
//   raid_elements  and count as it: the boss is that element, so are its attacks, and who hits whom hard goes by it

import { matchup } from "./data.js";
import { RAID_BOSSES } from "./raid.js";

export const VERSION_ELEMENT = {
  "forgetting/whiteout": "tide", "forgetting/burningpages": "ember", "forgetting/stolengold": "stone",
  "marid/thunderhead": "spark", "marid/seaglass": "tide", "marid/nightbottle": "dusk",
  "ifrit/blueflame": "spark", "ifrit/ghostflame": "dusk", "ifrit/whitehot": "ember",
  "silat/autumn": "grove", "silat/moonlit": "dusk", "silat/rosethorn": "grove",
  "nasnas/ashen": "dusk", "nasnas/desert": "stone", "nasnas/drowned": "tide",
};
/** The element this boss is in this version (its own for a version with none, or an unknown one). */
export const elementOfVersion = (boss, look) => VERSION_ELEMENT[`${boss}/${look}`] || (RAID_BOSSES[boss] && RAID_BOSSES[boss].element) || "dusk";

/**
 * A raid's strong and weak hits, both ways: the same chart as every battle (data.js matchup), gentler numbers. A raid
 * lasts minutes against one boss, so an ordinary battle's 1.5 and 0.67 would decide it before it began for somebody
 * whose one creature is the wrong element (measured: tools/raid-sim.mjs with ELEMENTS=1; the numbers are in the commit).
 */
export const RAID_STRONG = 1.2, RAID_WEAK = 0.9, BOSS_STRONG = 1.1, BOSS_WEAK = 0.9;
/** A player's attack on the boss. */
export const raidMatchup = (attack, defend) => { const k = matchup(attack, defend); return k > 1 ? RAID_STRONG : k < 1 ? RAID_WEAK : 1; };
/** The boss's attack on a player's creature: gentler still, as it adds up over a whole raid. */
export const bossMatchup = (attack, defend) => { const k = matchup(attack, defend); return k > 1 ? BOSS_STRONG : k < 1 ? BOSS_WEAK : 1; };
/** How a creature of element `mine` stands against a boss of element `boss`: { hits, takes }, each "strong", "weak" or
 * null (its own element's attacks on the boss; the boss's attacks on it). */
export function standing(mine, boss) {
  const word = (k) => (k > 1 ? "strong" : k < 1 ? "weak" : null);
  return { hits: word(matchup(mine, boss)), takes: word(matchup(boss, mine)) };
}
