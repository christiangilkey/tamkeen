// Where the window on the world stands, in whole art pixels, while it glides after the creature one plays. The rules only
// (the tests run them without a browser): the battle screen (livebattle-ui.js) and the village (habitat.js) ask it once a frame.
//
// Chris, 2026-12-30: "lights jitter whenever I walk". The window and the creature both glide by parts of a pixel. Each was
// rounded by itself, so they fell out of step: the creature, and with it the wide light it carries, trembled one art pixel (up to
// five on the screen) to and fro, some twenty times a second. Now the window keeps step with the creature as drawn: the
// creature holds its place on the screen until it is really most of a pixel off it, and the ground never steps back
// against the way the window glides.

/** How far (px) the creature may be off its place on the screen before it takes a new one. */
export const HOLD = 0.8;
const MAX_OFF = 1.2; // (the drawn window is never further than this from where the window really is)

/** One axis. `p`: kept by the caller, {} at first; `me`: the creature's place, `cam`: the window's edge, both unrounded; `follows`: the
 * window follows this creature now (not a picture's middle, a boss). Returns the window's edge as drawn, a whole number. */
export function steadyEdge(p, me, cam, follows = true) {
  const near = Math.round(cam), was = p.at, glide = p.cam === undefined ? 0 : cam - p.cam;
  p.cam = cam;
  let at = near;
  if (follows && was !== undefined && Math.abs(glide) <= 0.01) at = Math.abs(was - cam) > MAX_OFF ? near : was; // (at rest: it stays)
  else if (follows && was !== undefined && Math.abs(glide) < 12) {
    const m = Math.round(me);
    if (Math.abs(me - cam - p.off) > HOLD) p.off = Math.round(me - cam);
    at = m - p.off;
    if ((at - was) * glide < 0) at = was; // (never back against its own way)
    if (Math.abs(at - cam) > MAX_OFF) at = near;
  }
  p.off = Math.round(me) - at;
  p.at = at;
  return at;
}
