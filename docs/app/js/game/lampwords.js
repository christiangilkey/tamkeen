// The Marid comes out of a lamp, not a bottle (the owner, 2026-12-28). His words change together with his drawn pictures
// (prototype adv_boss_art); switched off, every word is the one shown today. Only words: the ids stay as they are.
import { feature } from "../prototype.js";

export const LAMP = feature("adv_boss_art");
/** `was`: the words shown today; `now`: the lamp's. */
export const lamp = (was, now) => (LAMP ? now : was);
