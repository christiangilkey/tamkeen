// Attacks whose user travels a path of its own (prototype "battle_moves_new"; the owner, 2026-12-23: "many of the
// moves in the battle mode are just like too static and boring. Like the player just stays still and shoots a thing at
// somebody, or maybe lunges for them directly", then: "one that launches and circles around the enemy then attacks
// it"). Six shapes, each a way of moving, none a copy of another game's move:
//
//   boomerang  out through the other creature on one side of a leaf-shaped loop and back through it on the other,
//              ending where it began: up to two hits
//   zigzag     a rush in three legs, leaning left then right of the line to the other creature and re-aiming at
//              each corner, the last leg straight in: one hit, a knock back
//   orbit      in to a ring's distance, one full circle round the other creature, then a cut straight in: one hit,
//              a heavy knock back and a moment's daze
//   sling      a hop back, then straight through the other creature and far past it: one hit
//   blink      out of sight where it stands, back in sight just past the other creature, and a cut back through it
//   hops       three quick hops at the other creature, out of reach of shots while up; each landing hits what is under it
//
// livebattle.js owns the battle; this file only says how these six move, and is given what it needs of the battle
// (`kit`: slide, touching, hit, miss, nearestFit, faceToward, unit, dist, aimed, KNOCK), so neither file imports the
// other's insides. A rush keeps its state in `f.dash.path` and a jump in `f.air` (plain numbers, so the picture of a
// battle sent to another device carries them as it carries any rush or jump).

export const PATH_RUSH = ["boomerang", "zigzag", "orbit", "sling"]; // the user runs: a wall stops it
export const PATH_AIR = ["blink", "hops"];                           // the user is out of reach on the way
export const PATH_FORMS = new Set([...PATH_RUSH, ...PATH_AIR]);
export const FLAT = 0.72;      // a circle on the ground is drawn (and run) this much flatter up and down, as the bodies are
export const CUT_PAST = 40;    // px past the middle of its circle a ring-around's cut reaches
export const BLINK_GAP = 14;   // px: nearer the other creature than this, a blink comes out no further behind it
const TAU = Math.PI * 2;
const turned = (v, a) => ({ x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) });

/** How far from the user's feet to the rival's feet one of these lands (`body`: the two bodies' reach in that direction). */
export function pathReach(lm, body) {
  switch (lm.form) {
    case "boomerang": return lm.range + body;
    case "zigzag": return lm.range * Math.cos(lm.lean) * 0.94 + body; // (its legs lean: the straight distance is shorter)
    case "orbit": return lm.range + lm.ring;
    case "sling": return lm.range - lm.back + body;
    case "blink": return lm.range + body;
    case "hops": return lm.range + lm.r + 6;
    default: return lm.range || 0;
  }
}

/** One of these attacks leaves: the creature starts on its path. `aim` is livebattle's (a line, or for a blink and
 * the hops a point). */
export function launchPath(kit, b, f, o, lm, aim, shot, events) {
  const el = shot.element || "plain";
  const hand = kit.aimed(b, f);                  // the player's own aim: the path keeps to it
  const follow = !hand && !o.fainted;            // else it follows the other creature on the way
  const at = hand || (o.fainted ? null : { x: o.x, y: o.y });
  const here = { x: f.x, y: f.y };
  f.vx = 0; f.vy = 0;
  if (lm.form === "blink") {
    const far = kit.dist(f, aim);
    const u = far > 2 ? kit.unit(aim.x - f.x, aim.y - f.y) : { x: f.face, y: 0 };
    const past = far < BLINK_GAP ? 0 : lm.behind;
    const to = kit.nearestFit(b, f, aim.x + u.x * past, aim.y + u.y * past);
    f.air = { move: shot.move, shot, r: 0, daze: 0, to, from: here, t: 0, total: lm.rise, rise: lm.rise, blink: true, strike: lm.strike, speed: lm.speed, back: { x: -u.x, y: -u.y } };
    events.push({ kind: "blink", side: f.side, move: shot.move, element: el, x: f.x, y: f.y, to });
    return;
  }
  if (lm.form === "hops") {
    const reach = lm.range / lm.hops;
    const to = hopTo(kit, b, f, aim, reach);
    f.air = { move: shot.move, shot, r: lm.r, daze: 0, to, from: here, t: 0, total: lm.rise + lm.fall, rise: lm.rise, track: follow ? reach : 0,
              hops: lm.hops - 1, of: lm.hops, reach, h: lm.high || 26, hitAny: false };
    events.push({ kind: "skydive", side: f.side, move: shot.move, element: el, x: f.x, y: f.y, to, r: lm.r, hop: 1 });
    return;
  }
  const d = { move: shot.move, form: lm.form, dx: aim.dx, dy: aim.dy, left: lm.range, speed: lm.speed, shot, knock: lm.knock || 1, daze: lm.daze || 0, toss: 0, struck: false, pass: false };
  const far = at ? kit.dist(f, at) : lm.range;
  if (lm.form === "boomerang") {
    const L = Math.max(30, Math.min(lm.range, far + 38)); // (past the other creature, so it is run through both ways)
    const side = b.rand() < 0.5 ? 1 : -1;
    d.pass = true;
    d.path = { phase: "out", s: 0, from: here, dir: { x: aim.dx, y: aim.dy }, L, W: lm.wide * side, T: (2 * L + 1.2 * lm.wide) / lm.speed, hits: 0 };
  } else if (lm.form === "zigzag") {
    d.path = { phase: "zig", leg: 0, legs: lm.legs, side: b.rand() < 0.5 ? 1 : -1, lean: lm.lean, legLeft: 0, follow, at: at || { x: f.x + aim.dx * lm.range, y: f.y + aim.dy * lm.range } };
    zigLeg(kit, f, o, d, events);
  } else if (lm.form === "orbit") {
    d.path = { phase: "in", ring: lm.ring, turn: b.rand() < 0.5 ? 1 : -1, a: 0, rho: lm.ring, swept: 0, c: null, follow, at: at || { x: f.x + aim.dx * lm.ring, y: f.y + aim.dy * lm.ring } };
  } else if (lm.form === "sling") {
    d.path = { phase: "back", t: 0, total: lm.rise, back: lm.back, gone: 0, follow, run: lm.range };
  }
  f.dash = d;
  events.push({ kind: "dash", side: f.side, move: shot.move, form: lm.form, element: el, x: f.x, y: f.y, dir: { x: d.dx, y: d.dy }, path: d.path.phase });
}

/** Where a hop comes down: at the point, as far as one hop reaches. */
function hopTo(kit, b, f, p, reach) {
  const far = kit.dist(f, p);
  const k = far > reach ? reach / far : 1;
  return kit.nearestFit(b, f, f.x + (p.x - f.x) * k, f.y + (p.y - f.y) * k);
}

const endRush = (f, k = 0.2) => { f.dash = null; f.vx *= k; f.vy *= k; };
const missed = (kit, b, f, d, events) => kit.miss(b, { side: f.side, move: d.move, x: f.x, y: f.y }, "dodged", events);

/** A zigzag's next leg: toward where the other creature is now, leaning to one side (the last leg straight in). */
function zigLeg(kit, f, o, d, events) {
  const p = d.path;
  const to = p.follow && !o.fainted ? o : p.at;
  const far = Math.hypot(to.x - f.x, to.y - f.y);
  const straight = far > 1 ? kit.unit(to.x - f.x, to.y - f.y) : { x: d.dx, y: d.dy };
  const legsLeft = p.legs - p.leg;
  let u = straight;
  if (legsLeft > 1 && far > 24) {
    u = turned(straight, p.lean * p.side);
    p.legLeft = Math.min(d.left, far / legsLeft / Math.cos(p.lean));
    p.side = -p.side;
  } else { p.leg = p.legs - 1; p.legLeft = d.left; } // (close already, or the last leg: straight in, as far as it still reaches)
  d.dx = u.x; d.dy = u.y;
  if (p.leg > 0) events.push({ kind: "turn", side: f.side, element: d.shot.element || "plain", x: f.x, y: f.y, dir: u });
}

/** The hit of a rush that stops on its target: knocked back, dazed. */
function slamInto(kit, b, f, o, d, events) {
  const dir = { x: d.dx, y: d.dy };
  if (kit.hit(b, d.shot, o, dir, events)) {
    o.vx += d.dx * kit.KNOCK * (d.knock - 1);
    o.vy += d.dy * kit.KNOCK * (d.knock - 1);
    o.stun = Math.max(o.stun, d.daze);
    events.push({ kind: "slam", side: f.side, target: o.side, element: d.shot.element || "plain", x: o.x, y: o.y, dir });
  }
  endRush(f);
}

/** One step of a path rush (livebattle.js dashOn hands these over: `f.dash.path`). */
export function pathOn(kit, b, f, o, h, events) {
  const d = f.dash, p = d.path;
  const x0 = f.x, y0 = f.y;
  const el = d.shot.element || "plain";
  const heading = () => { const m = Math.hypot(f.x - x0, f.y - y0); if (m > 0.2) { d.dx = (f.x - x0) / m; d.dy = (f.y - y0) / m; } f.vx = d.dx * d.speed; f.vy = d.dy * d.speed; };
  const touch = () => !o.fainted && kit.touching(f, o, 6);

  if (d.form === "boomerang") {
    p.s = Math.min(1, p.s + h / p.T);
    const along = Math.sin(Math.PI * p.s) * p.L, across = Math.sin(TAU * p.s) * p.W;
    kit.slide(b, f, p.from.x + p.dir.x * along - p.dir.y * across - f.x, p.from.y + p.dir.y * along + p.dir.x * across - f.y);
    heading();
    if (p.phase === "out" && p.s >= 0.5) { p.phase = "back"; d.struck = false; events.push({ kind: "turn", side: f.side, element: el, x: f.x, y: f.y, dir: { x: -p.dir.x, y: -p.dir.y } }); }
    if (!d.struck && touch() && kit.hit(b, d.shot, o, { x: d.dx, y: d.dy }, events)) {
      d.struck = true; p.hits++;
      events.push({ kind: "slash", side: f.side, target: o.side, element: el, x: o.x, y: o.y - 4, dir: { x: d.dx, y: d.dy } });
    }
    if (p.s >= 1) { if (!p.hits) missed(kit, b, f, d, events); endRush(f, 0); }
    return;
  }

  if (d.form === "zigzag") {
    const len = Math.min(p.legLeft, d.left, d.speed * h);
    const whole = kit.slide(b, f, d.dx * len, d.dy * len);
    p.legLeft -= len; d.left -= len;
    f.vx = d.dx * d.speed; f.vy = d.dy * d.speed;
    if (touch()) { slamInto(kit, b, f, o, d, events); return; }
    const stuck = !whole || Math.hypot(f.x - x0, f.y - y0) < 0.5;
    if (d.left <= 0 || (stuck && p.leg >= p.legs - 1)) { missed(kit, b, f, d, events); endRush(f, 0.3); return; }
    if (p.legLeft <= 0 || stuck) { p.leg++; zigLeg(kit, f, o, d, events); }
    return;
  }

  if (d.form === "orbit") {
    if (p.phase === "in") {
      const to = p.follow && !o.fainted ? o : p.at;
      const far = Math.hypot(to.x - f.x, (to.y - f.y) / FLAT);
      const len = Math.min(d.left, d.speed * h, Math.max(0, far - p.ring));
      const u = far > 1 ? kit.unit(to.x - f.x, to.y - f.y) : { x: d.dx, y: d.dy };
      const whole = len > 0 ? kit.slide(b, f, u.x * len, u.y * len) : true;
      d.left -= len;
      d.dx = u.x; d.dy = u.y; f.vx = u.x * d.speed; f.vy = u.y * d.speed;
      const near = Math.hypot(to.x - f.x, (to.y - f.y) / FLAT);
      if (near <= p.ring + 1 || d.left <= 0 || !whole) {
        // The circle: round the other creature where it stands now (out of reach: round the ground ahead instead).
        p.c = near <= p.ring + 10 ? { x: to.x, y: to.y } : { x: f.x + u.x * p.ring, y: f.y + u.y * p.ring * FLAT };
        p.rho = Math.max(26, Math.min(p.ring + 10, Math.hypot(f.x - p.c.x, (f.y - p.c.y) / FLAT)));
        p.a = Math.atan2((f.y - p.c.y) / FLAT, f.x - p.c.x);
        p.phase = "round"; d.pass = true;
        events.push({ kind: "circle", side: f.side, element: el, x: p.c.x, y: p.c.y, r: p.rho, turn: p.turn });
      }
      return;
    }
    if (p.phase === "round") {
      const w = (d.speed / p.rho) * h;
      p.a += p.turn * w; p.swept += w;
      kit.slide(b, f, p.c.x + Math.cos(p.a) * p.rho - f.x, p.c.y + Math.sin(p.a) * p.rho * FLAT - f.y); // (a wall in the way: it waits there for the circle to come round)
      heading();
      if (p.swept < TAU) return;
      const to = p.follow && !o.fainted ? o : p.c;
      const u = kit.unit(to.x - f.x, to.y - f.y);
      d.dx = u.x; d.dy = u.y; d.left = Math.min(p.rho + CUT_PAST, Math.hypot(to.x - f.x, to.y - f.y) + 30); d.speed *= 1.1; d.pass = false; // (to the middle of its circle and a little past: what has left the circle is out of reach)
      p.phase = "cut";
      kit.faceToward(f, to);
      events.push({ kind: "dash", side: f.side, move: d.move, form: "orbit", element: el, x: f.x, y: f.y, dir: u, path: "cut" });
      return;
    }
    const len = Math.min(d.left, d.speed * h);
    const whole = kit.slide(b, f, d.dx * len, d.dy * len);
    d.left -= len; f.vx = d.dx * d.speed; f.vy = d.dy * d.speed;
    if (touch()) { slamInto(kit, b, f, o, d, events); return; }
    if (d.left <= 0 || !whole || Math.hypot(f.x - x0, f.y - y0) < 0.5) { missed(kit, b, f, d, events); endRush(f, 0.3); }
    return;
  }

  if (d.form === "sling") {
    if (p.phase === "back") {
      p.t += h;
      const k = Math.min(1, p.t / p.total), want = p.back * (1 - (1 - k) ** 2); // (quick at first, slowing: a body pulled back)
      kit.slide(b, f, -d.dx * (want - p.gone), -d.dy * (want - p.gone));
      p.gone = want;
      f.vx = 0; f.vy = 0;
      if (k < 1) return;
      if (p.follow && !o.fainted && kit.dist(f, o) > 2) { const u = kit.unit(o.x - f.x, o.y - f.y); d.dx = u.x; d.dy = u.y; kit.faceToward(f, o); }
      p.phase = "go"; d.left = p.run; d.pass = true;
      events.push({ kind: "dash", side: f.side, move: d.move, form: "sling", element: el, x: f.x, y: f.y, dir: { x: d.dx, y: d.dy }, path: "go" });
      return;
    }
    const len = Math.min(d.left, d.speed * h);
    const whole = kit.slide(b, f, d.dx * len, d.dy * len);
    d.left -= len; f.vx = d.dx * d.speed; f.vy = d.dy * d.speed;
    if (!d.struck && touch() && kit.hit(b, d.shot, o, { x: d.dx, y: d.dy }, events)) {
      d.struck = true;
      events.push({ kind: "slash", side: f.side, target: o.side, element: el, x: o.x, y: o.y - 4, dir: { x: d.dx, y: d.dy } });
    }
    if (d.left <= 0 || !whole || Math.hypot(f.x - x0, f.y - y0) < 0.5) { if (!d.struck) missed(kit, b, f, d, events); endRush(f, 0.3); }
  }
}

/** A blink's wait out of sight, or a hop's landing (livebattle.js airOn hands these over: `f.air.blink`, `f.air.hops`). */
export function airPath(kit, b, f, o, h, events) {
  const a = f.air;
  const el = a.shot.element || "plain";
  f.vx = 0; f.vy = 0;
  if (a.blink) {
    if (a.t < a.total) return;
    f.x = a.to.x; f.y = a.to.y;
    f.air = null;
    const to = o.fainted ? null : o;
    const u = to && kit.dist(f, to) > 2 ? kit.unit(to.x - f.x, to.y - f.y) : a.back;
    f.face = u.x < 0 ? -1 : 1;
    // The cut back: a slash, as any other (livebattle.js dashOn), as long as it takes to pass through.
    f.dash = { move: a.move, form: "slash", dx: u.x, dy: u.y, left: a.strike, speed: a.speed, shot: a.shot, knock: 1, daze: 0, toss: 0, struck: false, blink: true };
    events.push({ kind: "blink-in", side: f.side, move: a.move, element: el, x: f.x, y: f.y, dir: u });
    return;
  }
  // A hop lands: what is under it is hit, and the next hop starts at once (the last one rests a moment).
  f.x = a.to.x; f.y = a.to.y;
  kit.faceToward(f, o.fainted ? null : o);
  const n = a.of - a.hops;
  events.push({ kind: "hop-land", side: f.side, move: a.move, element: el, x: f.x, y: f.y, r: a.r, hop: n, last: a.hops <= 0 });
  const under = !o.fainted && Math.hypot(o.x - f.x, o.y - f.y) <= a.r + 6;
  if (under && kit.hit(b, a.shot, o, kit.unit(o.x - f.x, o.y - f.y), events)) a.hitAny = true;
  if (a.hops > 0 && !o.fainted && !f.fainted) {
    const to = a.track ? hopTo(kit, b, f, o, a.reach) : hopTo(kit, b, f, { x: f.x + (a.to.x - a.from.x), y: f.y + (a.to.y - a.from.y) }, a.reach);
    f.air = { ...a, t: 0, from: { x: f.x, y: f.y }, to, hops: a.hops - 1 };
    events.push({ kind: "skydive", side: f.side, move: a.move, element: el, x: f.x, y: f.y, to, r: a.r, hop: n + 1 });
    return;
  }
  f.air = null;
  f.recover = Math.max(f.recover, 0.3);
  if (!a.hitAny) kit.miss(b, { side: f.side, move: a.move, x: f.x, y: f.y }, "dodged", events);
}

// ---------- how a creature on one of these holds its body (the screen: motiondraw.js) ----------
// From the battle's own picture of it (livebattle.js view: `c.dash`, `c.air`), so two devices showing one battle agree.
// The pose is in the creature's own space, facing right, as the looks of today's attacks are: `lift` px up, `turn` radians clockwise
// round the middle of its body, `sx`/`sy` a stretch from its feet, `alpha` how solid it is, `fly` its flying drawing
// for a winged creature, `trail` how many afterimages follow it, `face` the way it looks (0: as the battle has it),
// `own` when the pose gives the whole lift itself, `hide` when nothing of the body shows, `shade` its shadow's size,
// `mark` a faint copy of it somewhere else ({x, y, k 0..1}: where a blink will come out).
export const BLINK_FADE = 0.45;  // the share of a blink's time out of sight spent fading out, and again fading in
const ease = (p) => p * p * (3 - 2 * p);
const hopLift = (a) => { const h = a.h || 26; return a.t < a.rise ? h * (1 - (1 - a.t / a.rise) ** 2) : h * (1 - ((a.t - a.rise) / (1 - a.rise)) ** 2); };

export function pathPose(c, { winged = false, calm = false } = {}) {
  const a = c.air, d = c.dash;
  if (a && a.blink) { // thinner and fainter until it is gone; a faint copy grows where it will come out (also with less movement asked for: a fade)
    const k = Math.min(1, a.t / BLINK_FADE), back = Math.max(0, (a.t - (1 - BLINK_FADE)) / BLINK_FADE);
    return { own: true, lift: 0, sx: calm ? 1 : 1 - 0.8 * k, sy: calm ? 1 : 1 + 0.25 * k, alpha: 1 - k, hide: k >= 1, shade: 1 - k,
             mark: back > 0 ? { x: a.to.x, y: a.to.y, k: back } : null };
  }
  if (a && a.hops != null) { // short hops; the last one turns a forward roll (a winged creature keeps level and beats its wings)
    const last = a.hops === 0, up = a.t < a.rise;
    if (calm) return { own: true, lift: hopLift(a) };
    return { own: true, lift: hopLift(a), fly: true, sx: up ? 0.92 : 1.04, sy: up ? 1.1 : 0.96, turn: last && !winged ? Math.PI * 2 * ease(a.t) : winged ? 0.15 : 0, trail: last ? 2 : 0 };
  }
  if (calm || !d || !(d.path || d.blink)) return null;
  const face = Math.abs(d.dir.x) > 0.25 ? Math.sign(d.dir.x) : 0;       // it looks where it is going
  const tip = 0.5 * Math.atan2(d.dir.y, Math.abs(d.dir.x) + 0.2);       // nose up or down with its heading, half way
  if (d.blink) return { face, turn: tip, sx: 1.25, sy: 0.85, trail: 3, fly: winged };
  const p = d.path;
  switch (d.form) {
    case "boomerang": return { face, fly: winged, turn: tip + 0.2, sx: 1.18, sy: 0.88, lift: winged ? 6 : 0, trail: 3 };
    case "zigzag": return { face, fly: winged, turn: tip + 0.26, sx: 1.12, sy: 0.9, lift: winged ? 4 : 0, trail: 2 };
    case "orbit":
      if (p.phase === "round") return { face, fly: winged, turn: tip + 0.32, lift: winged ? 8 : 0, trail: 5 };
      return p.phase === "cut" ? { face, fly: winged, turn: tip + 0.1, sx: 1.25, sy: 0.84, trail: 3 } : { face, fly: winged, turn: tip + 0.2, trail: 2 };
    case "sling":
      if (p.phase === "back") { const k = p.t || 0; return { sx: 1 + 0.2 * k, sy: 1 - 0.24 * k, turn: -0.25 * k }; } // pulled back, squashed down like a spring
      return { face, fly: winged, turn: tip, sx: 1.32, sy: 0.8, trail: 4 };
    default: return null;
  }
}
