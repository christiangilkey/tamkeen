// How rare the gym leaders' looks are (gyms.js LOOKS), on one scale from 0 (anyone has it soon) to 3 (the hardest): for
// choosing the looks and for the test that they grow rarer gym by gym (tests/js/gyms.test.mjs). Only for that: nothing
// shows a colouring's rank (colourings have no rarity, the owner's rule: rarity.js), and the game plays the same.
// Nothing in the app loads this file. It stands apart from gyms.js because rarity.js comes back round to gyms.js (through
// cottage.js and loot.js to rules.js, which loads gyms.js): with the ranks in gyms.js, loading cottage.js first broke.
//   colourings  how hard each is to unlock: Usual and Twin 0; Nocturne (a late night), Storybook (a book), Broadcast and
//               Chorus (10 episodes) 1; Champion (a flawless or comeback win), Synthwave (10 hours), Glyph (200 words)
//               2; Holofoil (1000 cards), Raidforged (a raid boss with a guild) and the Collector's five skins (beating
//               the Word Collector in Adventure) 3
//   things      the thing's rarity (rarity.js itemTier, the 6 tiers) spread over the same 0-3: Common 0, Uncommon and
//               Rare 1, Epic and Legendary 2, Mythic 3. (Counting Uncommon as 0 put Hale's looks below Rowan's.)

import { ITEMS } from "./data.js";
import { itemTier } from "./rarity.js";

export const COLOURING_RANK = { twin: 0, nocturne: 1, papercut: 1, broadcast: 1, chorus: 1, champion: 2, synth: 2, glyph: 2, holo: 3, molten: 3,
  inkbound: 3, jarlight: 3, unwritten: 3, fogwalker: 3, sealed: 3 };
/** How rare colouring `id` is (0-3; Usual, null, is 0). */
export const colouringRank = (id) => (id ? COLOURING_RANK[id] ?? 3 : 0);
/** How rare thing to wear `it` (a data.ITEMS entry) is (0-3), from its rarity (rarity.js). */
export const itemRank = (it) => (it ? Math.round((itemTier(it) * 3) / 5) : 0);
/** How rare a leader's looks are on the whole: each creature's colouring and its rarest thing, added, averaged. */
export const lookRank = (leader) => leader.team.reduce((sum, m) => sum + colouringRank(m.look.colouring)
  + Math.max(0, ...(m.look.wear || []).map((id) => itemRank(ITEMS.find((it) => it.id === id)))), 0) / leader.team.length;
