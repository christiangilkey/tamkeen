// A creature's drawn attack, in a fight: which of its frames shows now (the creatures drawn afresh; prototype
// "creatures_new_art"). Only the picture: when an attack leaves, what it hits and where the creature stands are the
// battle's own (livebattle.js), untouched. The frames wind up, strike once and come back; the strike (the frame that
// is held longest) is laid on the moment the battle's attack happens: at once for a bolt, when the warning on the ground
// runs out for a beam, a cone or an area, when the gathering is done for a move that charges, for as long as it lasts
// for a rush. A creature without a drawn attack gets null here and attacks as it always did.
import { moveById } from "./data.js";
import { drawingOf } from "./render.js";

export const RELEASE_S = 0.08; // a bolt leaves at once: its wind-up is this short
const AWAY = new Set(["skydive", "burrow", "hop"]); // up in the air or under the ground: the battle moves the body itself

/** The frame of an attack that is its blow: the one held longest. */
export const strikeFrame = (a) => a.ms.indexOf(Math.max(...a.ms));

/**
 * `clip` = {t0, strike} (seconds: when it began, when the blow falls) at time `now`: the frame of attack `a` (beasts_new.js),
 * or -1 once it is over.
 */
export function attackFrame(a, clip, now) {
  const k = strikeFrame(a);
  const pre = a.ms.slice(0, k).reduce((s, v) => s + v, 0) / 1000;
  if (now < clip.strike) { // winding up: at its own pace, then held back ready; hurried when there is less time
    const total = clip.strike - clip.t0, e = Math.max(0, now - clip.t0) * (total < pre ? pre / total : 1) * 1000;
    let f = 0;
    for (let t = e; f < k - 1 && t >= a.ms[f]; f++) t -= a.ms[f];
    return Math.min(f, Math.max(0, k - 1));
  }
  let t = (now - clip.strike) * 1000;
  for (let f = k; f < a.frames; f++) { if (t < a.ms[f]) return f; t -= a.ms[f]; }
  return -1;
}

/** The two sides' attacks: {on(ev), pose(side, look, c, index, body)}. `time()`: the battle's clock, seconds.
 * `calm()`: the player asked for less motion: no leaps (the pose's `down`: how many px lower to draw it) and no sparks. */
export function attackDrawer({ time = () => 0, calm = () => false } = {}) {
  const clips = { me: null, foe: null };
  function on(ev) {
    if (!ev || (ev.side !== "me" && ev.side !== "foe")) return;
    const now = time(), clip = clips[ev.side];
    if (ev.kind === "attack") { const m = moveById(ev.move); clips[ev.side] = m && m.kind === "attack" ? { t0: now, strike: now + RELEASE_S } : null; return; }
    if (!clip) return;
    if (ev.kind === "charge") { clip.strike = now + (ev.total || 0); clip.held = true; } // (gathering: then what it lets go says when)
    else if (ev.kind === "projectile" || ev.kind === "dash") clip.strike = clip.held ? now : Math.min(clip.strike, now + RELEASE_S);
    else if (ev.kind === "beam" || ev.kind === "cone" || ev.kind === "area") clip.strike = now + Math.max(0, ev.warn || 0);
    else if (AWAY.has(ev.kind)) clips[ev.side] = null;
  }
  /** The pose ({anim, frame, eyes}) of `side`'s attack now, or null: none on, or no picture for it. `c`: the creature in
   * the battle's picture (livebattle.js view), `body`: how motiondraw.js holds it, if it does. */
  function pose(side, look, c, index = 0, body = null) {
    const clip = clips[side];
    if (!clip) return null;
    const a = drawingOf(look).anims.attack;
    if (clip.index == null) clip.index = index;
    const hurt = c.act && c.act.kind !== "lunge";
    if (!a || clip.index !== index || c.air || c.under || c.thrown || c.fainted || hurt) { clips[side] = null; return null; }
    const now = time();
    if (c.dashing && now >= clip.strike) clip.strike = now; // (a rush holds its blow until it ends)
    const frame = attackFrame(a, clip, now);
    if (frame < 0 || (c.moving && !c.dashing && frame > strikeFrame(a))) { clips[side] = null; return null; }
    // (head over heels, spinning, or half in the ground: its everyday picture, as those moves were made with)
    if (body && (Math.abs(body.turn || 0) > 0.35 || (body.flip ?? 1) !== 1 || body.sink > 0 || body.hide || body.dig)) return null;
    const less = calm(), show = less && a.calm ? a.calm[frame] : frame;
    return { anim: "attack", frame: show, eyes: "open", ...(less && a.up ? { down: a.up[show] } : {}) };
  }
  return { on, pose };
}
