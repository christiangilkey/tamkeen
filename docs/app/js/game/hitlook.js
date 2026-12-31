// How a creature drawn afresh looks when it is hit (prototype "creatures_new_art"): for a moment two steps lighter in
// its own colours, its lines and eyes as they are, instead of all white (2026-12-28).
// With less movement asked for, a short light rim instead. The old drawings, and enemies and bosses with a look of
// their own for this, are not touched. Pixels and times only, so tests can check it: render.js puts it on.
import { OUTLINE, EYE, lighter } from "./skins.js";
import { rimPixels } from "./darkrim.js";

export const HIT_MS = 150;       // how long it shows
export const HIT_EVERY_MS = 500; // from the start of one to the next: never more than twice a second
export const HIT_STEPS = 2;
export const HIT_RIM = [255, 255, 255];

/** Several creatures' hits, by any key: call it each frame with whether it is being hit and the time in ms; "light", "rim"
 * (`calm`: less movement asked for) or null. A hit that comes too soon after the last shows no light, nor later on. */
export function hitWatch() {
  const seen = new Map();
  return (who, hurt, part, now, calm = false) => {
    let s = seen.get(who);
    if (!s) seen.set(who, s = { was: false, part: 0, at: -Infinity });
    if (hurt && (!s.was || part < s.part) && (now - s.at >= HIT_EVERY_MS || now < s.at)) s.at = now;
    s.was = !!hurt; s.part = part;
    return hurt && now >= s.at && now - s.at < HIT_MS ? (calm ? "rim" : "light") : null;
  };
}

/** Lightens `px` (RGBA) where `map` (skins.js readMap, the same size and place) says there is body: not its lines, not its eyes. */
export function lightenBody(px, map) {
  const to = new Map();
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3] || !map[i + 3]) continue;
    const role = map[i + 2] >> 4;
    if (role === OUTLINE || role === EYE) continue;
    const key = (px[i] << 16) | (px[i + 1] << 8) | px[i + 2];
    if (!to.has(key)) to.set(key, lighter([px[i], px[i + 1], px[i + 2]], HIT_STEPS));
    [px[i], px[i + 1], px[i + 2]] = to.get(key);
  }
}

/** The light rim round `px` (`w` x `h`). */
export const hitRim = (px, w, h) => rimPixels(px, w, h, HIT_RIM);
