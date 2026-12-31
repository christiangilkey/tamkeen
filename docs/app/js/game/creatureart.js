// The creatures' new looks (the owner, 2026-12-26/27: all eighteen drawn afresh, each a family of its own egg, its
// baby and its grown look). Prototype "creatures_new_art": while it is off, or for a kind whose new look isn't in yet,
// the game draws what it always did. Both sets of pictures ship side by side until the switch.
// Only drawing asks here. A kind's name, element, body plan (its strength in battle), hue and place in the unlocking
// stay in beasts.js, and nothing about the new look is ever saved.
import { feature } from "../prototype.js";
import { NEW_LOOKS } from "./beasts_new.js";

/** Where a new look's pictures are, under game-art/. */
export const newDir = (id) => `creature/beast/new/${id}/`;

/** Kind `id`'s new look, when it is to be shown; else null. */
export const newLook = (id) => (feature("creatures_new_art") && Object.prototype.hasOwnProperty.call(NEW_LOOKS, id) ? NEW_LOOKS[id] : null);

/** Are shirts cut to fit the new looks (prototype "creature_shirts": shirtfit.js)? */
export const shirtsFit = () => feature("creatures_new_art") && feature("creature_shirts");
/** Has kind `id` no place for a shirt? Only a new look drawn without one (Amabie, a floating bell), once shirts are cut
 * to fit: until then a shirt just doesn't show on it. */
export const noShirt = (id) => shirtsFit() && !!newLook(id) && !newLook(id).shirt;

/** The egg picture of kind `id`, an egg of element `type`: its own when its new look has one, else its element's. */
export const eggArt = (id, type) => (newLook(id)?.egg ? `${newDir(id)}egg.png` : `egg/${type}.png`);
