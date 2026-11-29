// Drawing the Forgetting's last wisps (prototype "fog_wisps"; glyphfog.js says where and how thick). habitat.js calls
// fogScene last, over everything in the view (after the night and the lights, so the mist still shows after dark), in
// world px. Each wisp drifts slowly sideways, bobs, breathes its opacity and ripples through its 3 frames. With "reduce
// motion" they hang still.

import { calm } from "./daylight-ui.js";
import { wispAlpha, wispCount } from "./glyphfog.js";

const CW = 48, CH = 16;

/** The wisps of `place` at `strength` (0..1) at time `now` (ms). */
export function fogScene(ctx, { img, place, strength, now = 0 }) {
  const pic = img("glyph/fog_wisps.png");
  if (!pic || !place || !(strength > 0)) return;
  const still = calm();
  const n = wispCount(place.wisps.length, strength);
  const alpha = wispAlpha(strength);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const w = place.wisps[i];
    const t = now / 1000 + w.phase * 7;
    const dx = still ? 0 : Math.sin(t * 0.35) * 6;
    const dy = still ? 0 : Math.sin(t * 0.9) * 1.2;
    const frame = still ? 0 : Math.floor(now / 700 + w.phase * 3) % 3;
    ctx.globalAlpha = alpha * (still ? 1 : 0.85 + 0.15 * Math.sin(t * 0.6));
    ctx.drawImage(pic, frame * CW, w.shape * CH, CW, CH, Math.round(w.x - CW / 2 + dx), Math.round(w.y - CH / 2 + dy), CW, CH);
  }
  ctx.restore();
}
