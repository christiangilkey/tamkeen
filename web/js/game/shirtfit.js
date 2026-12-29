// The shirts cut to fit each creature drawn afresh (the owner, 2026-12-28, approving the art session's way and look:
// one shirt drawn for every frame, every pattern laid on it). Prototype "creature_shirts"; while it is off a shirt is
// laid on as before (render.js shirtedFrames). What is downloaded is one small picture of numbers per action
// (<anim>_fit_shirt.png) and the fabrics (cloth.js), both made by tools/game_art/shirts.py: new masks need no code.
import { CLOTH, CLOTH_AT } from "./cloth.js";

const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
const ready = new Map(); // fabric -> { ramps: [[[r, g, b] dark, middle, light], ...], tile: [[key, ...], ...] | null, fine }
/** Shirt `item`'s ("shirt/striped") fabric, ready to lay, or null when it has none. */
export function clothOf(item) {
  const id = String(item || "").replace(/^shirt\//, "");
  if (!Object.prototype.hasOwnProperty.call(CLOTH, id)) return null;
  if (!ready.has(id)) {
    const c = CLOTH[id];
    ready.set(id, {
      ramps: c.ramps.map((r) => r.split(" ").map(rgb)),
      tile: c.tile ? c.tile.split(" ").map((r) => [...r].map(Number)) : null,
      fine: c.fine || 0,
    });
  }
  return ready.get(id);
}

/**
 * Lay fabric `cloth` (clothOf) on an action's frames. `px`: the pixels of its sheet, `w` wide: the frames, their
 * eyelids below (each row of cells `ch` high). `map`: the pixels of its <anim>_fit_shirt.png, as wide, three layers of
 * `ch` rows. `line`: the game's colours by number (skins.js PALETTE), for the creature's own line beside the cloth.
 */
export function layShirt(px, w, ch, map, cloth, line) {
  const layer = w * ch * 4;
  for (let i = 0; i < layer; i += 4) {
    if (!map[2 * layer + i + 3]) continue;
    const what = map[2 * layer + i];
    if (layer + i + 3 < px.length) px[layer + i + 3] = 0; // (no eyelid over the cloth, nor where the creature is hidden)
    if (what === 1) { px[i + 3] = 0; continue; }
    let c;
    if (what > 1) c = rgb(line[what - 2]);
    else {
      const more = map[layer + i];
      let key;
      if (cloth.tile) {
        const row = cloth.tile[(map[i + 1] + CLOTH_AT[1]) % cloth.tile.length];
        key = row[(map[i] + CLOTH_AT[0]) % row.length];
      } else key = (more >> (2 + 2 * cloth.fine)) & 3;
      c = cloth.ramps[key][more & 3];
    }
    px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
  }
}
