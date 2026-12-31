// How a walking Muffle looks (Chris, 2026-12-29: "The muffles walks are like super jittery and weird"): the one place that turns
// where it goes into what is shown, for those who walk a run with you (advcrew.js) and those of the village and the cove
// (habitat.js). Fed with the way it really went each frame, whatever moved it:
//   - it walks once it goes at a walking pace, and stands once it has all but stopped: never both by turns;
//   - it turns, and shows its side, front or back, only after some pixels that way;
//   - its feet go by the ground covered, not by the clock, with longer steps the faster it goes;
//   - stopped, it stays the way it went for a moment before it faces you.
// Pure (tests/js/mufflewalk.test.mjs; measured by tools/game_sim/muffle-steady.mjs).

/** `on` / `off`: px a second to begin walking, and to stand; `turn`: px the other way before it turns round, and the px over which its
 * heading is smoothed; `hold`: s a
 * Muffle keeps the way it went when it stops; `foot`: px walked for each picture of a four-picture step at a stroll, `run`: how
 * much longer that gets for each px a second; `whole`, `more`: the same for the whole step of a walk with pictures of its own,
 * whose shoes lift only a pixel: shorter steps; `breath`: ms for each picture of a breath. */
export const GAIT = { on: 10, off: 4, turn: 6, hold: 0.35, foot: 5, run: 0.045, whole: 13, more: 0.2, breath: 260 };
/** The Muffles drawn anew by PixelLab (switch "muffles_new", off until all 24 are there; packed by tools/pack_muffle.py):
 * muffle/new/<id>.png, a strip like the old one, and muffle/new/<id>_walk.png, 40 x 40 frames in four rows: side (looking right),
 * towards you, away, each one whole step (left foot, right foot) as many pictures long as the file is wide; then the breath of one
 * who stands, 4 pictures. The others have two walking pictures in their strip (muffles.js POSE), shown with the standing one between. */
// (The first two, lampkeeper and villager1, wait in game/muffles-new/, just as PixelLab drew them: their colours are off the
// game's 68, so they don't ship. Put them back into web/game-art/muffle/new/, on the palette, and their ids in here.)
export const WALKS = new Set([]);
const isNew = (id, fresh) => !!fresh && WALKS.has(id);
export const stripFile = (id, fresh = false) => `muffle/${isNew(id, fresh) ? "new/" : ""}${id}.png`;
export const walkFile = (id, fresh = false) => (isNew(id, fresh) ? `muffle/new/${id}_walk.png` : null);
/** What a walk's file holds: {frames: in a step, breath: pictures of the breath}. None (or not loaded yet): the old strip's. */
export const sheetOf = (img) => (img && img.width >= 40 ? { frames: Math.floor(img.width / 40), breath: img.height >= 160 ? 4 : 0 } : { frames: 0, breath: 0 });
const ROWS = { side: 0, front: 1, back: 2 }, BREATH_ROW = 3, OLD = { side: [4, 3, 5, 3], front: [1, 0, 2, 0], back: [7, 6, 8, 6] }, STAND = { side: 3, front: 0, back: 6 };

/** `own`: it has a walk of its own (sheetOf frames). */
export const newGait = (look = 1) => ({ own: false, walking: false, v: 0, hx: look, hy: 0, look, back: 0, row: "front", step: 0, still: 9 });
/** It went (dx, dy) px in `h` seconds. A leap (put somewhere else) is no walk. */
export function gaitTick(g, dx, dy, h) {
  if (!(h > 0)) return g;
  const d = Math.hypot(dx, dy);
  if (d > 40) { g.v = 0; g.walking = false; g.still = 9; return g; }
  g.v += (d / h - g.v) * (1 - Math.exp(-h / 0.08));
  if (d > 0) {
    const w = 1 - Math.exp(-d / GAIT.turn);
    g.hx += (dx / d - g.hx) * w; g.hy += (dy / d - g.hy) * w;
    g.back = Math.max(0, g.back - dx * g.look); // (px gone the other way, whatever steps to and fro lie between)
    if (g.back >= GAIT.turn) { g.look = -g.look; g.back = 0; }
  }
  const was = g.walking;
  g.walking = was ? g.v > GAIT.off : g.v > GAIT.on;
  if (!g.walking) { g.still += h; if (was) g.still = 0; return g; }
  const x = Math.abs(g.hx), y = Math.abs(g.hy), upDown = !was || g.row === "side" ? y > x * 1.6 : y > x * 1.1;
  g.row = upDown ? (g.hy < 0 ? "back" : "front") : "side";
  g.step = (g.step + d / (g.own ? GAIT.whole + GAIT.more * g.v : 4 * (GAIT.foot + GAIT.run * g.v))) % 1; // (a share of one whole step, whatever the number of pictures)
  return g;
}
/** The picture to show: {frame, dir (1 looks right), row, walk}. `frames`: pictures in a row of its own walk's file (0: the old
 * strip): then `row` is that file's row while it walks; -1: the frame is the strip's. `breath`: pictures of its breath there, `now` ms. */
export function gaitShown(g, frames = 0, breath = 0, now = 0) {
  const dir = g.row === "side" ? g.look : 1;
  if (g.walking) return frames ? { frame: Math.floor(g.step * frames) % frames, row: ROWS[g.row], dir, walk: true } : { frame: OLD[g.row][Math.floor(g.step * 4) % 4], row: -1, dir, walk: true };
  if (g.still < GAIT.hold) return { frame: STAND[g.row], row: -1, dir, walk: false };
  return breath ? { frame: Math.floor(now / GAIT.breath) % breath, row: BREATH_ROW, dir: 1, walk: false } : { frame: 0, row: -1, dir: 1, walk: false };
}

/** Its place on the screen, in whole pixels of the ground's own grid. Both it and the window glide by parts of a pixel, and rounded
 * each by itself they fall out of step: it trembled a pixel to and fro. Walking, it keeps its place in the window until it is really
 * more than half a pixel off it; standing, it is fixed to the ground. `p`: where it was drawn last ({sx, sy}, kept by the caller);
 * `cam`: the window's corner, unrounded, and `at`: that corner as drawn (steadywindow.js; none: `cam` rounded). */
export function steadyAt(p, x, y, cam, walking) {
  if (!cam || !walking) { p.sx = null; return { x: Math.round(x), y: Math.round(y) }; }
  const at = cam.at || { x: Math.round(cam.x), y: Math.round(cam.y) };
  const wx = x - cam.x, wy = y - cam.y, keep = (was, now) => (was === null || was === undefined || Math.abs(now - was) > 0.8 ? Math.round(now) : was);
  if (p.sx === null || p.sx === undefined) { p.sx = Math.round(x) - at.x; p.sy = Math.round(y) - at.y; }
  p.sx = keep(p.sx, wx); p.sy = keep(p.sy, wy);
  return { x: p.sx + at.x, y: p.sy + at.y };
}

/** Px a second of a Muffle strolling about the village or the cove (it was 9: its feet trod on the spot), and how softly it sets off
 * and comes to rest. */
export const STROLL = { speed: 14, gain: 28, least: 14 };
/** One who wanders in its box `f.walk` ([x0, y0, x1, y1]): stands a while, picks a spot at least STROLL.least px off, walks there.
 * `left`: no further left than this; `rand` () => [0, 1). */
export function stroll(f, dt, { left = 0, rand = Math.random } = {}) {
  if (f.to && f.to.x < left) f.to = null;
  if (!f.to) {
    f.v = 0;
    if ((f.rest -= dt) > 0) return;
    const [bx, y0, x1, y1] = f.walk, x0 = Math.max(bx, left);
    for (let i = 0; i < 6; i++) { f.to = { x: x0 + rand() * (x1 - x0), y: y0 + rand() * (y1 - y0) }; if (Math.hypot(f.to.x - f.x, f.to.y - f.y) >= STROLL.least) break; }
  }
  const dx = f.to.x - f.x, dy = f.to.y - f.y, d = Math.hypot(dx, dy);
  if (d < 0.5) { f.to = null; f.v = 0; f.rest = 3 + rand() * 6; return; }
  f.v = Math.min(f.speed || STROLL.speed, (f.v || 0) + STROLL.gain * dt, Math.sqrt(2 * STROLL.gain * d) + 1);
  const step = Math.min(d, f.v * dt);
  f.x += (dx / d) * step; f.y += (dy / d) * step;
}
