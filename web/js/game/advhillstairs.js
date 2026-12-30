// The way up a snow hill is a stone stair (prototype hill_stairs; Chris, 2026-12-29: "climb the snow is stupid ... needs to
// be changed to something like staircase"; the hub: still pictures, the snow first, the other zones once Chris has seen it).
// The rules: where they are, how high one is shown on them, and what is kept free. The pictures are whole ones,
// web/game-art/adventure/cliffs/<set>_stair_<s2|s3|n>.png, laid over the hill by adventure-draw.js hillPic: 48 px wide, 8 px
// over the cliff on each side of the two tiles one walks on. s2, s3: through a face two or three tiles tall. n: 48 x 32, over
// the back edge and one row of the hill's top.
//
// Walking, foes, ways and attacks go by the tiles as ever (advheight.js ramps). `heightAt`: how many px one is shown over
// one's flat place; it goes up and back to 0 within every step, so nothing jumps where a stair begins or ends.
import { cliffSetOf } from "./advheight.js";

const T = 16;
/** The cliff sets that have their stair pictures, and which. */
export const STAIR_ART = { snow: ["s2", "s3", "n"] };
export const stairFile = (set, look) => `adventure/cliffs/${set}_stair_${look}.png`;
export const stairFiles = () => Object.entries(STAIR_ART).flatMap(([set, looks]) => looks.map((l) => stairFile(set, l)));
/** Px: a step's depth in the picture; how much one is lifted on it at most. */
export const STEP = 8, LIFT = 3;
/** Tiles kept clear before the foot and behind the head, and beside them. What is tall stays TALL tiles off a front stair's
 * foot: its picture would reach up over the steps. */
export const CLEAR = 2, BESIDE = 1, TALL = 4;

/** The stairs of a map's hills: [{side, set, look, hill (its id), tx, ty, x0, x1, y0, y1 (px: where one walks)}]. */
export function stairsOf(high) {
  const out = [];
  for (const h of (high && high.hills) || []) for (const r of h.ramps || []) {
    const set = cliffSetOf(high, h), side = r.dx ? null : r.dy > 0 ? "s" : "n", len = r.len || 1, look = side === "n" ? "n" : `s${len}`;
    if (!side || !Object.hasOwn(STAIR_ART, set || "") || !STAIR_ART[set].includes(look)) continue;
    out.push({ side, set, look, hill: h.id, tx: r.tx, ty: r.ty, x0: r.tx * T, x1: (r.tx + 2) * T, y0: r.ty * T, y1: (r.ty + len) * T });
  }
  return out;
}
export const stairAt = (stairs, p) => { for (const s of stairs || []) if (p.x >= s.x0 && p.x < s.x1 && p.y >= s.y0 && p.y < s.y1) return s; return null; };
/** Px a spot is shown over its flat place: up onto each step quickly, then along its flat top; 0 off the stairs. */
export function heightAt(stairs, p) {
  const s = stairAt(stairs, p);
  if (!s) return 0;
  const t = (s.y1 - p.y) % STEP, top = s.side === "s" ? 3 : 5; // (px north of this step's edge; a back stair goes down away from the viewer)
  return LIFT * (t < top ? t / top : (STEP - t) / (STEP - top));
}
/** Whether a tile must stay free: on a stair, or before its foot or head. `more`: tiles further before a front one's foot. */
export const inKeep = (stairs, tx, ty, more = 0) => (stairs || []).some((s) => tx >= s.tx - BESIDE && tx < s.tx + 2 + BESIDE && ty >= s.ty - CLEAR && ty < s.y1 / T + CLEAR + (s.side === "s" ? more : 0));
/** The same for a spot in px: nothing is put down here (finds, chests, cages, new foes). */
export const nearStair = (stairs, x, y) => inKeep(stairs, Math.floor(x / T), Math.floor(y / T));
