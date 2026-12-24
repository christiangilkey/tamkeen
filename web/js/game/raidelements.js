// The element of a raid boss (prototypes "raid_fx" and "raid_elements"; the owner, 2026-12-23: "the element or type that
// the raid bosses turn into, they should change the attack animation as well ... And different elements like are
// stronger versus different creatures"). A raid boss never comes in its normal colours (raidvariants.js LOOKS), and the
// version it comes in looks like an element: Burning Pages is on fire. Until now every version of a boss still counted
// as its first element (The Forgetting always dusk). Here each version has its own.
//   raid_fx        its attacks look like that element
//   raid_elements  and count as it: the boss is that element, so are its attacks, and who hits whom hard goes by it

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
