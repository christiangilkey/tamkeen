// How the battle screen moves a creature's body as it attacks (livebattle-ui.js draws what this hands it). Two things
// share it, each behind its own switch:
//   prototype "battle_motion"     the looks of today's attacks (attackmotion.js): flips, jumps, spins, rolls, skids,
//                                 a sky dive off the top of the view, a burrow's dig, crack and burst
//   prototype "battle_moves_new"  the six attacks that travel a path of their own (pathmoves.js pathPose)
// Only the picture: the battle (livebattle.js) decides where a creature is and what it hits. With less movement asked
// for on the device (`calm`), nothing here moves a body: a blink fades, a hop is drawn as high as it is, a burrow
// leaves its crack, and that is all.
import { STILL, crackLine, digPose, divePose, leapPose, motionPose, startMotion } from "./attackmotion.js";
import { pathPose } from "./pathmoves.js";

/** A body at rest, with every part of a pose (see attackmotion.js motionPose and pathmoves.js pathPose). */
export const REST = Object.freeze({ wx: 0, wy: 0, bx: 0, by: 0, dx: 0, lift: 0, turn: 0, flip: 1, sx: 1, sy: 1, alpha: 1, sink: 0, shade: 1, face: 0,
  fly: false, own: false, hide: false, dig: false, landed: false, trail: 0, mark: null, spot: null });
export const AWAY = 14;           // px off its spot from which a body counts as away: a faint copy stays on the spot, and a hit brings it back
export const HOME_ALPHA = 0.32;   // how solid that copy is
export const SPOT = { from: 7, to: 24, flat: 0.42, color: "20, 10, 38", alpha: 0.6 }; // a diving creature's shadow on the ground: px wide (half) from, to; the art's shadow colour #140a26
export const CRACK_FADE_S = 0.7;  // a burrow's crack closes this long after the creature is out
const CRACK = { dark: "36, 22, 30", rim: "82, 48, 44", crumb: "136, 88, 60" }; // (the ground tiles' own dirt colours: #24161e, #52302c, #88583c)
export const TRAIL_GAP_S = 0.045; // an afterimage shows where the body was this long ago, the next twice as long ago ...
export const TRAIL_KEEP_S = 0.4;
export const DRAWN_ALPHA = 0.85;  // a creature with a drawn attack never fades further than this

/**
 * `looks`: prototype "battle_motion" is on. `play(kind, element, x, y)` puts one of the screen's own effects down;
 * `shakeBy(k)` trembles the view; `calm()` is the device's "less movement"; `time()` the battle's clock (seconds: it
 * stops while a question is open, and so does every motion); `index(side)` which of a side's creatures is out and
 * `species(side)` its body plan; `ctx` the arena's canvas (world px) and `surface(x, y)` what the ground is there
 * ("ground", "water" or null for a wall): a crack is only drawn on ground; `sky(y)` how far above feet at world `y`
 * the top of the view is, in the body's own px; `fx()` the battle's effects now (its bolts: {kind, id, side, x, y}).
 *
 * `drawn(side)`: its creature has an attack drawn for it (drawnattack.js). Then nothing here turns it, rolls it, spins it
 * or fades it: it goes the same way in the same time, upright, so that the drawn blow is what is seen, and a body
 * slam is that blow alone.
 *
 * `wx`/`wy` in a pose move the whole drawing, shadow and all (a dive, a dig). `bx`/`by` move the body alone, in world
 * px: its shadow stays on its spot, which is where it can be hit.
 */
export function motionDrawer({ looks = false, play = () => {}, shakeBy = () => {}, calm = () => false, time = () => 0, index = () => 0,
  species = () => null, drawn = () => false, ctx = null, surface = () => "ground", sky = () => 240, fx = () => [] } = {}) {
  const bodies = { me: null, foe: null }, heavyUse = { me: false, foe: false };
  const lean = { me: null, foe: null };  // how far the view leans after a body (world px), from its last pose
  const trips = { me: null, foe: null }; // a sky dive or a burrow under way: {kind, move, t0, from, end, at}
  const spots = { me: null, foe: null }; // where a diving creature's shadow is growing: {x, y, k 0..1}
  const held = { me: null, foe: null };  // the battle's time when a creature was first found underground with nothing yet shown of it
  const past = { me: [], foe: [] }; // where each body was drawn lately: {t, x, y, lift, turn, sx, sy, face}

  /** One of the battle's events (livebattle-ui.js show): a motion of today's attacks starts, dust at a path's corner. */
  function on(ev) {
    if (!ev || (ev.side !== "me" && ev.side !== "foe")) return;
    if (ev.kind === "attack") { heavyUse[ev.side] = !!ev.heavy; return; }
    // Hit while its body is away from its spot: it is put back there at once, so what is hit is what is seen.
    if (ev.kind === "hit" && (ev.target === "me" || ev.target === "foe") && bodies[ev.target] && bodies[ev.target].away) bodies[ev.target] = null;
    if (ev.kind === "turn" || ev.kind === "blink" || ev.kind === "blink-in") { if (!calm()) play("dust", null, ev.x, ev.y); return; }
    if (ev.kind === "hop-land") { play("dust", null, ev.x, ev.y); if (ev.last) { play("impact", ev.element, ev.x, ev.y - 8); shakeBy(0.1); } return; } // (one of three hops comes down)
    if (!looks) return;
    if (ev.kind === "skydive" && !ev.hop) trips[ev.side] = { kind: "dive", move: ev.move, t0: time() };
    else if (ev.kind === "burrow") trips[ev.side] = { kind: "burrow", move: ev.move, t0: time(), from: { x: ev.x, y: ev.y }, end: null, at: null };
    else if (ev.kind === "erupt" && trips[ev.side] && trips[ev.side].kind === "burrow") Object.assign(trips[ev.side], { end: time(), at: { x: ev.x, y: ev.y } });
    else if (ev.kind === "crash") trips[ev.side] = null;
    const m = calm() ? null : startMotion(ev, time(), { heavy: heavyUse[ev.side], species: species(ev.side) }); // (less movement asked for: none)
    if (m && m.id === "cannon_roll" && drawn(ev.side)) { bodies[ev.side] = null; return; } // (its drawn attack, on its feet)
    if (m) bodies[ev.side] = { ...m, index: index(ev.side), dusted: false, puffs: 0, away: false };
  }

  /** The pose of a motion of today's attacks now (attackmotion.js), or null: at rest, or doing something of the battle's own. */
  function lookPose(side, c, winged) {
    const m = bodies[side];
    lean[side] = null;
    if (!m) return null;
    const live = m.index === index(side) && !c.air && !c.thrown && !c.fainted && !calm();
    const shot = live && m.shot != null ? (fx() || []).find((s) => s && s.kind === "projectile" && s.id === m.shot && s.side === side) || null : null;
    const pose = live ? motionPose(m, time(), { dashing: !!c.dashing, winged, shot, at: c }) : null;
    if (!pose) { bodies[side] = null; return null; }
    // Off its spot along its attack's line (`fwd`), or wherever a lunge has taken it (`off`): the body alone.
    const d = m.dir || { x: c.face < 0 ? -1 : 1, y: 0 };
    const fwd = pose.fwd || 0;
    const bx = (pose.off ? pose.off.x : 0) + d.x * fwd, by = (pose.off ? pose.off.y : 0) + d.y * fwd;
    m.away = Math.hypot(bx, by) > AWAY;
    if (pose.landed && !m.dusted) { m.dusted = true; play("dust", null, c.x + bx, c.y + by); }
    if ((pose.puff || 0) > m.puffs) { m.puffs = pose.puff; play("dust", null, c.x + bx, c.y + by); } // (dust at its heels as it skids)
    if (pose.thud && !m.thud) { m.thud = true; shakeBy(pose.thud); }
    if (pose.push) lean[side] = { x: d.x * pose.push, y: d.y * pose.push };
    return { ...pose, bx, by, mark: pose.mark || m.away };
  }

  /** A creature the battle has out of reach: up on a sky dive or a leap, or just gone under on a burrow (attackmotion.js). */
  function tripPose(side, c, winged) {
    const trip = trips[side];
    if (calm()) return null;
    if (c.under) {
      if (trip && trip.kind === "burrow" && trip.end == null) return digPose(c, trip.from, time() - trip.t0);
      // The battle holds its clock for a moment as a move goes off (the answer is still on the screen): by the rules it
      // is under already, but nothing has been seen to happen. It stands where it is until the clock moves, and then
      // digs down; left to the screen it would vanish, wait, and only then throw up its first earth.
      if (held[side] == null) held[side] = time();
      return time() === held[side] ? { ...STILL, own: true, dig: true } : null;
    }
    held[side] = null;
    const a = c.air;
    if (trip && trip.kind === "dive" && a && !a.hop && !a.blink && a.hops == null && a.h == null) { // (`h`: Adventure's own jump, not ours)
      return trip.move === "leap" ? leapPose(c, { winged }) : divePose(c, { sky: sky(a.t < a.rise ? a.from.y : a.to.y), winged });
    }
    return null;
  }

  /**
   * What lies on the ground under everything (livebattle-ui.js drawMarks): the crack a burrowing creature leaves from
   * where it went down to where it is, closing again once it is out. `v` is the battle's picture.
   */
  function ground(v) {
    if (!looks || !ctx) return;
    const now = time();
    for (const side of ["me", "foe"]) {
      const sp = spots[side], up = v[side] && v[side].air;
      if (sp && up) { // the shadow of a creature diving from above: small and faint at first, wide and dark as it arrives
        const r = SPOT.from + (SPOT.to - SPOT.from) * sp.k;
        ctx.fillStyle = `rgba(${SPOT.color}, ${SPOT.alpha * (0.5 + 0.5 * sp.k)})`;
        ctx.beginPath();
        ctx.ellipse(Math.round(sp.x), Math.round(sp.y), r, r * SPOT.flat, 0, 0, Math.PI * 2);
        ctx.fill();
      } else spots[side] = null;
      const trip = trips[side];
      if (!trip || trip.kind !== "burrow") continue;
      const c = v[side];
      const head = trip.end != null ? trip.at : c && c.under ? { x: c.x, y: c.y } : null;
      const fade = trip.end == null ? 1 : 1 - (now - trip.end) / CRACK_FADE_S;
      if (!head || fade <= 0 || now < trip.t0) { trips[side] = null; continue; } // (closed again, or it never came up: it fainted)
      // Which px of ground the crack covers: worked out each frame while it grows, kept once the creature is out. Each
      // colour is then laid in one go (a colour set per px would cost a weak phone more than the drawing itself).
      let line = trip.line;
      if (!line) {
        line = { px: [], crumbs: [] };
        const pts = crackLine(trip.from, head);
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2));
          for (let k = 0; k < n; k++) { // (2 px a step: each mark is 2 px wide)
            const x = Math.round(a.x + ((b.x - a.x) * k) / n), y = Math.round(a.y + ((b.y - a.y) * k) / n);
            if (surface(x, y) === "ground") line.px.push(x, y);
          }
          const cx = Math.round(b.x) + (i % 4 === 1 ? 3 : -3), cy = Math.round(b.y) + (i % 4 === 1 ? -3 : 3);
          if (i % 2 && surface(cx, cy) === "ground") line.crumbs.push(cx, cy); // crumbs of earth beside it
        }
        if (trip.end != null) trip.line = line;
      }
      const { px, crumbs } = line;
      ctx.fillStyle = `rgba(${CRACK.rim}, ${0.75 * fade})`;
      for (let k = 0; k < px.length; k += 2) ctx.fillRect(px[k], px[k + 1] - 2, 2, 5);
      ctx.fillStyle = `rgba(${CRACK.dark}, ${0.92 * fade})`;
      for (let k = 0; k < px.length; k += 2) ctx.fillRect(px[k], px[k + 1] - 1, 2, 3);
      ctx.fillStyle = `rgba(${CRACK.crumb}, ${0.8 * fade})`;
      for (let k = 0; k < crumbs.length; k += 2) ctx.fillRect(crumbs[k], crumbs[k + 1], 1, 1);
    }
  }

  /**
   * How to draw side's creature `c` (the battle's picture of it) now: a whole pose (REST's parts) with `ghosts`, the
   * afterimages to draw under it ({x, y, dx, lift, turn, sx, sy, face, alpha}), or null to draw it as the screen always has.
   */
  function pose(side, c, { winged = false, face = 1 } = {}) {
    const now = time();
    const trail = past[side];
    while (trail.length && (now - trail[0].t > TRAIL_KEEP_S || now < trail[0].t)) trail.shift();
    const part = c.fainted || c.thrown ? null : pathPose(c, { winged, calm: calm() }) || (looks ? tripPose(side, c, winged) || lookPose(side, c, winged) : null);
    if (!part) { trail.length = 0; return null; }
    const p = { ...REST, ...part };
    if (drawn(side)) { p.turn = 0; p.flip = 1; p.alpha = Math.max(p.alpha, DRAWN_ALPHA); }
    spots[side] = p.spot;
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
    if (p.mark === true) ghosts.unshift({ x: c.x, y: c.y, dx: 0, lift: 0, turn: 0, sx: 1, sy: 1, face: looking, alpha: HOME_ALPHA }); // (away from its spot: a faint copy stays where it can be hit)
    else if (p.mark) ghosts.push({ x: p.mark.x, y: p.mark.y, dx: 0, lift: 0, turn: 0, sx: 0.25 + 0.75 * p.mark.k, sy: 1.2 - 0.2 * p.mark.k, face: -looking, alpha: 0.12 + 0.5 * p.mark.k });
    if (!p.hide) trail.push({ t: now, x: c.x + p.wx + p.bx, y: c.y + p.wy + p.by, dx: p.dx, lift: p.lift, turn: p.turn, sx: p.sx * p.flip, sy: p.sy, face: looking });
    return { ...p, ghosts };
  }

  /** Where the view should look while `c` (my creature) is on a path attack: the middle of the path, which keeps the
   * ground still under a circle or a loop; for a blink, half way between where it vanishes and where it will come
   * out, so both are in sight (the battle holds its clock for a moment as a move goes off: a view sent straight to
   * the far end would leave before the creature had been seen to go). Otherwise the creature itself, with a light
   * lean after a body that has gone out along its attack's line. */
  function eye(c) {
    const d = c.dash, a = c.air;
    if (a && a.blink) return { x: (c.x + a.to.x) / 2, y: (c.y + a.to.y) / 2 };
    if (d && d.path && d.path.phase === "round" && d.path.c) return d.path.c;
    if (d && d.path && d.path.from) return d.path.from;
    const l = lean[c.side === "foe" ? "foe" : "me"]; // (a light push of the view after a lunge, or along a beam as it fires)
    return l && !calm() ? { x: c.x + l.x, y: c.y + l.y } : c;
  }

  return { on, pose, eye, ground };
}
