// The steam boat (prototype "boat"). The owner, 2026-11-27: "I think the pier should be a dock for a small animated steam
// fishing boat, the creature will use that to take it to the other fishing spots, that means the fishing screen in the
// other spots should show the creature standing on the old fishing boat." Then, 2026-11-28: "more wooden and less decks",
// the creature "a bit smaller on it" (the village's size, two thirds), and sailing away as suggested: it steams off to
// the right when another pond is picked and steams in on arrival, with no loading screen. One dock: the village pier,
// where Lantern bay is fished from the dock as before.
//
// The art: game-art/village/boat.png, four frames of 96 x 76 side by side (the wheel turning an eighth of a turn, the
// smoke rising), drawn by hand in Aseprite (game/art-src/boat/paddleboat.aseprite). Where it is moored in the village:
// yard.js BOAT_YARD. Pure: no screen code (boat-ui.js draws it in the village, fishing-ui.js on the water).

import { feature } from "../prototype.js";
import { FISH, LANTERN_BAY, PONDS } from "./fishdata.js";

export const boatOn = () => feature("boat");

/** With the boat (prototype mode until it is released), the starting pond is Lantern bay: its name, backdrop and water,
 * and its two "Neon" fish named plainly (fishdata.js LANTERN_BAY). Put in place once, as this file loads (fishing.js
 * loads it), so every screen that names a pond or a fish shows the same. True if it was. */
export function applyLanternBay(on = boatOn()) {
  if (!on) return false;
  Object.assign(PONDS.find((p) => p.id === LANTERN_BAY.pond.id), LANTERN_BAY.pond);
  for (const f of LANTERN_BAY.fish) Object.assign(FISH.find((x) => x.id === f.id), f);
  return true;
}
applyLanternBay();

export const BOAT_ART = "village/boat.png";
/** One frame's size, and the picture's row on the waterline. */
export const BOAT_W = 96;
export const BOAT_H = 76;
export const BOAT_LINE = 74;
/** Where a creature's feet go on its foredeck, behind the bow rail (picture px). */
export const BOAT_DECK = { x: 76, y: 55 };
/** Its lights after dark (picture px): the cabin's window, the door's little window, the bow lantern: [x, y, radius,
 * strength]. */
export const BOAT_LIGHTS = [[16, 48, 10, 0.5], [32, 47, 8, 0.45], [84, 34, 20, 0.7]];

/** The pond fished from the village pier, with no boat: Lantern bay. Every other pond is reached by boat. */
export const HOME_POND = "tide";
export const byBoat = (pondId) => pondId !== HOME_POND;

/** Its frame at time `now` (ms): moored, a puff now and then and the wheel barely turning; under way, twice as fast. */
export const boatFrame = (now, going = false) => Math.floor(now / (going ? 120 : 260)) % 4;
/** Its bob on the water, 0 or 1 px: slow, and not in step with the frames. */
export const boatBob = (now) => Math.floor(now / 700) % 2;

/** A trip between ponds on the fishing screen: it steams off to the right (TRIP_OUT ms), the scene changes, and it
 * steams in from the left (TRIP_IN ms) to where it rests. */
export const TRIP_OUT = 1400;
export const TRIP_IN = 1600;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
/** Where the boat's left edge is at `now` on a trip (`trip`: {phase: "out" | "in", t0}), on a scene `w` wide with its
 * resting place at `rest`: speeding up as it leaves, slowing as it comes in. `done`: that part of the trip is over. */
export function tripAt(trip, now, rest, w) {
  if (trip.phase === "out") {
    const p = clamp01((now - trip.t0) / TRIP_OUT);
    return { x: Math.round(rest + (w + 8 - rest) * p * p), done: p >= 1 };
  }
  const p = clamp01((now - trip.t0) / TRIP_IN);
  const q = 1 - (1 - p) * (1 - p);
  return { x: Math.round(-BOAT_W - 8 + (rest + BOAT_W + 8) * q), done: p >= 1 };
}
/** How one pond is reached from another: "steam" (out to the right, then in from the left), "leave" (out, then the
 * pier's dock), "arrive" (in from the left, from the pier), or "" (the pier to the pier). */
export const tripKind = (from, to) => (byBoat(from) ? (byBoat(to) ? "steam" : "leave") : byBoat(to) ? "arrive" : "");
/** Where the boat takes the creature from the village: the pond it last fished by boat while that is still open, else
 * the first open one reached by boat (`isOpen(id)`; `ponds`: fishdata.PONDS). Null if none is open. */
export function boatPond(last, isOpen, ponds) {
  if (last && byBoat(last) && isOpen(last)) return last;
  const p = ponds.find((x) => byBoat(x.id) && isOpen(x.id));
  return p ? p.id : null;
}
