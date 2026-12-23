// How the battle screen moves a creature's body as it attacks (livebattle-ui.js draws what this hands it). Two things
// share it, each behind its own switch:
//   prototype "battle_motion"     the looks of today's attacks (attackmotion.js): flips, jumps, spins, rolls
//   prototype "battle_moves_new"  the six attacks that travel a path of their own (pathmoves.js pathPose)
// Only the picture: the battle (livebattle.js) decides where a creature is and what it hits. With less movement asked
// for on the device (`calm`), nothing here moves a body: a blink fades, a hop is drawn as high as it is, and that is all.
import { motionPose, startMotion } from "./attackmotion.js";
import { pathPose } from "./pathmoves.js";

/** A body at rest, with every part of a pose (see attackmotion.js motionPose and pathmoves.js pathPose). */
export const REST = Object.freeze({ wx: 0, wy: 0, dx: 0, lift: 0, turn: 0, flip: 1, sx: 1, sy: 1, alpha: 1, sink: 0, shade: 1, face: 0,
  fly: false, own: false, hide: false, landed: false, trail: 0, mark: null });
export const TRAIL_GAP_S = 0.045; // an afterimage shows where the body was this long ago, the next twice as long ago ...
export const TRAIL_KEEP_S = 0.4;

/**
 * `looks`: prototype "battle_motion" is on. `play(kind, element, x, y)` puts one of the screen's own effects down;
 * `shakeBy(k)` trembles the view; `calm()` is the device's "less movement"; `time()` the battle's clock (seconds: it
 * stops while a question is open, and so does every motion); `index(side)` which of a side's creatures is out.
 */
export function motionDrawer({ looks = false, play = () => {}, shakeBy = () => {}, calm = () => false, time = () => 0, index = () => 0 } = {}) {
  const bodies = { me: null, foe: null }, heavyUse = { me: false, foe: false };
  const past = { me: [], foe: [] }; // where each body was drawn lately: {t, x, y, lift, turn, sx, sy, face}

  /** One of the battle's events (livebattle-ui.js show): a motion of today's attacks starts, dust at a path's corner. */
  function on(ev) {
    if (!ev || (ev.side !== "me" && ev.side !== "foe")) return;
    if (ev.kind === "attack") { heavyUse[ev.side] = !!ev.heavy; return; }
    if (ev.kind === "turn" || ev.kind === "blink" || ev.kind === "blink-in") { if (!calm()) play("dust", null, ev.x, ev.y); return; }
    if (ev.kind === "hop-land") { play("dust", null, ev.x, ev.y); if (ev.last) { play("impact", ev.element, ev.x, ev.y - 8); shakeBy(0.1); } return; } // (one of three hops comes down)
    if (!looks) return;
    const m = calm() ? null : startMotion(ev, time(), { heavy: heavyUse[ev.side] }); // (less movement asked for: none)
    if (m) bodies[ev.side] = { ...m, index: index(ev.side), dusted: false };
  }

  /** The pose of a motion of today's attacks now (attackmotion.js), or null: at rest, or doing something of the battle's own. */
  function lookPose(side, c, winged) {
    const m = bodies[side];
    if (!m) return null;
    const pose = m.index !== index(side) || c.air || c.thrown || c.fainted || calm() ? null : motionPose(m, time(), { dashing: !!c.dashing, winged });
    if (!pose) { bodies[side] = null; return null; }
    if (pose.landed && !m.dusted) { m.dusted = true; play("dust", null, c.x, c.y); if (m.id === "stomp_call") shakeBy(0.08); }
    return pose;
  }

  /**
   * How to draw side's creature `c` (the battle's picture of it) now: a whole pose (REST's parts) with `ghosts`, the
   * afterimages to draw under it ({x, y, lift, turn, sx, sy, face, alpha}), or null to draw it as the screen always has.
   */
  function pose(side, c, { winged = false, face = 1 } = {}) {
    const now = time();
    const trail = past[side];
    while (trail.length && (now - trail[0].t > TRAIL_KEEP_S || now < trail[0].t)) trail.shift();
    const part = c.fainted || c.thrown ? null : pathPose(c, { winged, calm: calm() }) || (looks ? lookPose(side, c, winged) : null);
    if (!part) { trail.length = 0; return null; }
    const p = { ...REST, ...part };
    const ghosts = [];
    const looking = p.face || face;
    if (p.trail > 0 && !p.hide) {
      for (let i = 1; i <= p.trail; i++) {
        const want = now - i * TRAIL_GAP_S;
        let best = null;
        for (const g of trail) if (g.t <= want) best = g; else break;
        if (best) ghosts.push({ ...best, alpha: 0.42 * (1 - i / (p.trail + 1)) });
      }
      ghosts.reverse(); // (the oldest first: nearer ones are drawn over it)
    }
    if (p.mark) ghosts.push({ x: p.mark.x, y: p.mark.y, lift: 0, turn: 0, sx: 0.25 + 0.75 * p.mark.k, sy: 1.2 - 0.2 * p.mark.k, face: -looking, alpha: 0.12 + 0.5 * p.mark.k });
    if (!p.hide) trail.push({ t: now, x: c.x + p.wx, y: c.y + p.wy, lift: p.lift, turn: p.turn, sx: p.sx * p.flip, sy: p.sy, face: looking });
    return { ...p, ghosts };
  }

  /** Where the view should look while `c` (my creature) is on a path attack: the middle of the path, which keeps the
   * ground still under a circle or a loop, and where a blink will come out. Otherwise the creature itself. */
  function eye(c) {
    const d = c.dash, a = c.air;
    if (a && a.blink) return a.to;
    if (d && d.path && d.path.phase === "round" && d.path.c) return d.path.c;
    if (d && d.path && d.path.from) return d.path.from;
    return c;
  }

  return { on, pose, eye };
}
