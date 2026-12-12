// The village gate in Lantern Cove (prototype "adventure"; the owner's pick, 2026-12-12: on the cove's south side, by a
// low wall; glyphcove.js GATE has where each part stands). Drawn with the cove's own pieces, sorted by their feet:
// the low wall, the gate's two leaves (closed, or opening as the creature goes out), the lantern post, and the sign.
// The art is the asset chat's (game-art/village/): village_wall.png 8 tiles of 16 x 16, village_gate.png 5 frames of
// 32 x 32, village_post.png two 16 x 32 posts (plain, lantern), village_sign.png 16 x 32.
import { GATE } from "./glyphcove.js";
import { HABITAT } from "./data.js";

const [, H] = HABITAT.size;
const T = 16;
export const GATE_FRAMES = 5;
export const GATE_OPEN_MS = 500; // (the leaves swing open, frame by frame)

/** The gate's frame `ms` after it began to open (null: shut). */
export const gateFrame = (since, now, calm = false) => (since == null ? 0 : calm ? GATE_FRAMES - 1
  : Math.min(GATE_FRAMES - 1, Math.floor(((now - since) / GATE_OPEN_MS) * (GATE_FRAMES - 1) + 0.0001)));

/** Push the gate's parts into the cove's sorted list. `img(path)` gives a loaded picture (or null while it loads);
 * `opened`: when the gate began to open (performance.now), or null; `dark`: the night's lantern glow 0..1. */
export function gateScene(out, { ctx, img, opened = null, now = 0, calm = false, dark = 0 }) {
  const wall = img("village/village_wall.png");
  if (wall) for (const [c, tile] of GATE.wall) out.push({ y: H - 2, draw: () => ctx.drawImage(wall, tile * T, 0, T, T, c * T, H - T, T, T) });
  const gate = img("village/village_gate.png");
  if (gate) {
    const f = gateFrame(opened, now, calm);
    out.push({ y: GATE.foot - 1, draw: () => ctx.drawImage(gate, f * 32, 0, 32, 32, GATE.x0, GATE.foot - 32, 32, 32) });
  }
  const post = img("village/village_post.png");
  if (post) out.push({ y: GATE.post.foot - 0.5, draw: () => {
    ctx.drawImage(post, 16, 0, 16, 32, GATE.post.x - 8, GATE.post.foot - 32, 16, 32); // (the lantern post)
    if (dark > 0.25) { // its lantern lit at dusk: a soft glow round it
      ctx.save(); ctx.globalAlpha = Math.min(0.5, dark * 0.6); ctx.fillStyle = "#f9c22b";
      ctx.beginPath(); ctx.arc(GATE.post.x, GATE.post.foot - 22, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  } });
  const sign = img("village/village_sign.png");
  if (sign) out.push({ y: GATE.sign.foot, draw: () => ctx.drawImage(sign, GATE.sign.x - 8, GATE.sign.foot - 32) });
}
