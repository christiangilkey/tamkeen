// Adventure without teleport stones (prototype "adv_boss_places"; the owner, 2026-12-28: "The teleport stones. I thought we got
// rid of that"): the lines that name a Waystone wherever one is, in words that name none. A way in's own lines are its row's
// (bossplaces.js PLACES way); here is only what is said of no one area. Off, every line is as it was.
import { feature } from "../prototype.js";

export const NO_STONE = {
  "The map shows satchels and the Waystone": "The map shows satchels and the way to the boss",
  "Both ends turn at once. Behind the door a road goes on: it waits for you after the Waystone.": "Both ends turn at once. Behind the door a road goes on: it waits for you at the end of this area.",
  "The portal wakes. After the Waystone, a road to the Lost Steps opens.": "The portal wakes. At the end of this area, a road to the Lost Steps opens.",
  "The Waystone will remember where you stopped.": "The road will remember where you stopped.",
  "Lighting Waystones": "Lighting word jars",
  "Carry on from the last Waystone": "Carry on where you stopped",
  "From the last Waystone": "From where you stopped",
};
/** `line` (English, for t()) as it is said now. */
export const said = (line) => (Object.hasOwn(NO_STONE, line) && feature("adv_boss_places") ? NO_STONE[line] : line);
