// Card backs (prototype "cards_backs"; the owner, 2026-12-28): how the back of the player's own battle cards looks. Looks
// only: no strength, no money, nothing by chance. The plain one, and one each for five of Adventure's bosses, had for good
// the first time that boss is beaten. The save has kept those wins all along (advlore.js flags `guardian-<boss>`, and the
// Item book's wins for the Word Collector: both joined from every device), so a boss beaten before this existed counts too,
// and nothing new is counted. What is new in the save is only the choice: `cardBack` {id, at}, the later one winning between
// two devices (merge.js).

import { feature } from "../prototype.js";
import { flagsOf } from "./advlore.js";

/** `art`: which of the art team's backs (cardsheet.js small_back_ and card_back_); "" the plain one. `glow`: its colours. */
export const BACKS = [
  { id: "plain", name: "Plain papyrus", boss: "", of: "", art: "", glow: "" },
  { id: "waves", name: "Waves", boss: "tide_leviathan", of: "The Tide leviathan", art: "waves", glow: "tide" },
  { id: "leaves", name: "Leaves", boss: "silat", of: "The Si'lat", art: "leaves", glow: "grove" },
  { id: "flames", name: "Flames", boss: "ifrit", of: "The Ifrit", art: "flames", glow: "ember" },
  { id: "crystals", name: "Crystals", boss: "geode_warden", of: "The Geode warden", art: "crystals", glow: "stone" },
  { id: "fog", name: "Fog", boss: "word_collector", of: "The Word Collector", art: "fog", glow: "dusk" },
];
export const backsOn = () => feature("cards_backs") && feature("papyrus_cards");

/** Whether back `b` is had: the plain one always, a boss's once it has been beaten. */
export function hasBack(state, b) {
  if (!b.boss) return true;
  if (b.boss === "word_collector") return Number(state && state.adventure && state.adventure.wins) > 0;
  return flagsOf(state).has(`guardian-${b.boss}`);
}
/** The back worn now: the one chosen, if it is had; else the plain one. */
export function wornBack(state) {
  const b = BACKS.find((x) => x.id === (state && state.cardBack && state.cardBack.id));
  return b && hasBack(state, b) ? b : BACKS[0];
}
/** Choose a back that is had. True when it is worn now. */
export function wearBack(state, id, now = Date.now()) {
  const b = BACKS.find((x) => x.id === id);
  if (!b || !hasBack(state, b)) return false;
  state.cardBack = { id, at: now / 1000 };
  return true;
}
/** The back that beating `boss` gives for the first time, asked BEFORE the win is written down; null for none. */
export function newBack(state, boss) {
  const b = BACKS.find((x) => x.boss && x.boss === boss);
  return b && !hasBack(state, b) ? b : null;
}
