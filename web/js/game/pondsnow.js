// The fishing spots under snow (theme.js: when; prototype "winter_theme"): which ones it lies on, and what stands there
// then. Pure; pondscene-ui.js draws it. Only the green outdoor places: never the crystal grotto, a cave, nor Ember springs,
// whose hot ground keeps none. The water stays open, or nobody could fish, and which fish bite, when and how is untouched.

import { PROPS } from "./battlemap.js";
import { spotMap } from "./pondscenes.js";
import { SNOWY, snowMap } from "./snowmap.js";

export const snowLies = (spot) => !!spot && spot.base === "grass";
/** Does snow fall there (in place of the village's rain)? Everywhere but in the cave. */
export const snowFalls = (spot) => !!spot && !spot.dark;

const PROP = /^battle\/terrain\/prop_(\w+)\.png$/;
/** The spot as it looks under snow: its trees frosted, on the same foot, the lily pads gone. Everything else is its own. */
export function snowSpot(spot) {
  const props = spot.props.map((q) => {
    const id = (q.art.match(PROP) || [])[1];
    return id && SNOWY[id] ? { ...q, art: PROPS[SNOWY[id]].art, was: id } : q;
  });
  return { ...spot, props, flat: (spot.flat || []).filter((q) => !/lily_pads/.test(q.art)) };
}
/** Its ground under snow, as the village's. */
export const snowSpotMap = (id) => snowMap(spotMap(id));
