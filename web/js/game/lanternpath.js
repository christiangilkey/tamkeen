// The way to the first Adventure (prototype "lantern_path"): for a player who has never been on a run, lanterns stand along the
// road from the creature's yard down to Lantern Cove's gate, and one small light floats a little ahead of the creature toward
// it. No arrows, no words; nothing is in the way (the creature walks past and behind them), and both are gone with the first
// run. With "reduce motion" the light keeps still at one spot of each place. habitat.js draws them with everything else that
// stands there. The lanterns are the game's own lamp posts (battlemap.PROPS lamp_post).
import { feature } from "../prototype.js";

const T = 16;
/** The lanterns' tiles, in the yard and in the cove (its own posts by the square and the gate's lantern go on from there). */
export const LANTERNS = { yard: [{ x: 5, y: 6 }, { x: 9, y: 4 }, { x: 12, y: 7 }], cove: [{ x: 2, y: 2 }, { x: 6, y: 5 }] };
/** Where the second one stands once the Star Shrine is there (yard.js SHRINE takes its tile). */
const BY_SHRINE = { x: 11, y: 4 };
/** The road to the gate, in px: from the cottage's door and, in the yard, from the village too; down to the cove, and to its gate. */
export const ROADS = {
  yard: [[[56, 84], [196, 88], [216, 108], [216, 138]], [[840, 92], [520, 92], [350, 104], [240, 104], [216, 116], [216, 138]]],
  cove: [[[56, 6], [56, 72], [80, 96], [80, 136]], [[560, 100], [420, 104], [210, 100], [100, 92], [80, 104], [80, 136]]],
};
/** Where the light waits with "reduce motion". */
const STILL = { yard: [216, 116], cove: [80, 112] };
/** The light's picture (a strip of `frames`, each `w` x `h`): the owner's pick of 2026-12-29, "The guiding Wisp, option B". It looks to
 * the right with its tail behind it, and is mirrored on its way to the left. `mid`: the middle of its light in a frame. */
export const WISP = { file: "village/wisp.png", w: 24, h: 24, frames: 6, ms: 120, mid: [15, 10] };
const AHEAD = 44, HIGH = 16;

/** Whether this player has never been out: no run finished, none under way or saved. */
export const neverPlayed = (game) => !(game && game.adventure && game.adventure.runs > 0) && !(game && game.advRun);
/** Whether the way is shown: `place` "yard" or "cove", `gate`: the village gate is there, `egg`: an egg can't go yet. */
export const pathOn = (game, { place, gate, egg }) => !!(feature("lantern_path") && gate && !egg && LANTERNS[place] && neverPlayed(game));
/** The lanterns' tiles in `place`. */
export const lanternsOf = (place, shrine = false) => LANTERNS[place].map((l) => (shrine && place === "yard" && l === LANTERNS.yard[1] ? BY_SHRINE : l));

/** The spot `by` px further along `road` than the place on it nearest to (x, y), and how far off the road (x, y) is. */
export function alongRoad(road, x, y, by = 0) {
  let best = { off: Infinity, s: 0 }, s = 0;
  for (let i = 1; i < road.length; i++) {
    const [ax, ay] = road[i - 1], [bx, by_] = road[i], dx = bx - ax, dy = by_ - ay, len = Math.hypot(dx, dy), k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (len * len)));
    const off = Math.hypot(ax + dx * k - x, ay + dy * k - y); if (off < best.off) best = { off, s: s + k * len }; s += len;
  }
  let left = Math.min(s, best.s + by);
  for (let i = 1; i < road.length; i++) {
    const [ax, ay] = road[i - 1], [bx, by_] = road[i], len = Math.hypot(bx - ax, by_ - ay);
    if (left <= len || i === road.length - 1) { const k = Math.min(1, left / len); return { x: ax + (bx - ax) * k, y: ay + (by_ - ay) * k, off: best.off }; }
    left -= len;
  }
  return { x, y, off: 0 };
}

/** The light of one Home screen: at(place, pet, now, calm) = where it floats ({x, y} its middle, `foot` for the drawing order, `f` its frame,
 * `left`: it is on its way to the left). */
export function newWisp() {
  let was = null, left = false;
  return { at(place, pet, now, calm) {
    if (calm) { was = null; const [x, y] = STILL[place]; return { x, y: y - HIGH, foot: y, f: 0, left: false }; }
    const near = ROADS[place].map((r) => ({ ...alongRoad(r, pet.x, pet.y, AHEAD), road: r })).sort((a, b) => a.off - b.off)[0];
    if (!was || was.place !== place) { was = { place, x: near.x, y: near.y, now }; }
    if (Math.abs(near.x - was.x) > 3) left = near.x < was.x; // (it looks where it flies; waiting, where the road goes on)
    else { const on = alongRoad(near.road, near.x, near.y, AHEAD).x - near.x; if (Math.abs(on) > 4) left = on < 0; }
    const k = 1 - Math.exp(-Math.min(200, Math.max(0, now - was.now)) / 420); // (it drifts after its spot, never jumps)
    was.x += (near.x - was.x) * k; was.y += (near.y - was.y) * k; was.now = now;
    return { x: Math.round(was.x), y: Math.round(was.y) - HIGH + Math.round(2 * Math.sin(now / 700)), foot: was.y, f: Math.floor(now / WISP.ms) % WISP.frames, left };
  } };
}
/** Puts the lanterns and the light into a scene's list. `lamp`: the lamp post's picture; `shown`: how bright the light is (0: out, while
 * the creature's rug lies there). */
export function pathScene(out, { ctx, img, lamp, place, shrine, wisp, shown = 1 }) {
  if (lamp) for (const l of lanternsOf(place, shrine)) { const foot = (l.y + 1) * T; out.push({ y: foot - 1, draw: () => ctx.drawImage(lamp, Math.round(l.x * T + T / 2 - lamp.width / 2), foot - lamp.height) }); }
  const pic = wisp && shown > 0 && WISP.file && img(WISP.file);
  if (pic) out.push({ y: wisp.foot + 400, draw: () => { // (a light in the air: before all that stands there, never behind a house or a tree)
    ctx.save(); ctx.globalAlpha *= shown; ctx.translate(wisp.x, wisp.y - WISP.mid[1]); if (wisp.left) ctx.scale(-1, 1);
    ctx.drawImage(pic, wisp.f * WISP.w, 0, WISP.w, WISP.h, -WISP.mid[0], 0, WISP.w, WISP.h); ctx.restore();
  } });
}
