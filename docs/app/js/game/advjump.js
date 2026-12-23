// Adventure's jump (prototype "adv_jump"; the owner, 2026-12-23: "adding verticality to some of the levels ... jumping
// items that give more jumps ... Something to just add more fun movement to the game"). No screen code.
//
// The smallest piece of the height plan (the main chat's notes, adventure-verticality.md, option A): the player's
// creature hops in an arc with its shadow left on the ground, over whatever an attack can fly over but a creature can't
// walk through: a fence, a brook of deep water, a tongue of lava. A wall, a tree or a rock stops it short, as it stops
// a shot. It always flies its whole length; where it comes down:
//   - on the spot it reached, if its feet fit there, else on the nearest footing within a step of it (FOOT_R px);
//   - with no footing there (the middle of a pond), it turns back in a second, shorter arc to the ground it left, with
//     nothing lost but the moment. So it never lands in water or inside a rock, and a gap too wide says so plainly.
//   - a second jump in the air (one for each Skipping stone, advitems.js) starts from where it is, so two jumps carry
//     it twice as far: over the pond.
//
// A jump and a foe's attack (the owner's answer the same day: "a jump should dodge an attack if the attack is on the
// same level; if the attack is higher and on the same level as the creature then it doesn't dodge"): every attack is
// LOW or HIGH (advfoemoves.js attackHigh). In the middle of its arc (clear, below) the creature is over a low attack,
// which passes under it; a high one lands on it all the same. What lies on the ground is cleared too: an ink puddle,
// a patch of fire, the ground's own slow or burn. A jump pays nothing: no letters, no glow, no coins; tapping it earns
// nothing. Without the items below it is no faster than walking (JUMP.len in JUMP.s is a walk's pace).
//
// The items' own ways of jumping (advitems.js; each a plain number handed in here):
//   - a longer jump (`len`: Springy moss, the Unmoored shoes);
//   - a drift (`drift`, the Thistledown cloak): with Jump held from the top of the arc on, it comes down at half the
//     pace and its landing spot moves on, up to `drift` × its length farther;
//   - a float (`float` seconds, the Wisp bottle): a jump that ends with no footing hangs low over the water, the lava
//     or the fence and goes on the way it is steered at a walk, until its feet fit somewhere or the time is up (then
//     the arc back to the nearest footing);
//   - a dash (`dash`, the Wayfarer's whistle): a quick, low leap; too low to be clear of anything.
//
//   start(from, dir, blocked, n, home, opts) -> the jump   tick(j, h, fits, opts) -> "air" | "float" | "back" | "landed"
//   at(j)   liftAt(j)   clear(j)

/** s: seconds in the air; len: px it carries (a brook of one tile, 16 px, with room to land either side); lift: px it
 * rises on the screen; wait: seconds on the ground before the next jump; again: the share of a jump that must pass
 * before a second one in the air begins (from the top of the arc on, so two jumps always carry at least 66 px; pressed
 * sooner, the second waits for it: advbattle.js jump); back: seconds of the arc back; step: px between the checks along
 * its way. */
export const JUMP = { s: 0.42, len: 44, lift: 18, wait: 0.4, tired: 0.2, again: 0.5, back: 0.3, step: 2, clear: [0.15, 0.85] };

/** Whether the creature is clear of the ground now, so that a LOW attack passes under it (advfoemoves.js attackHigh):
 * the middle of the arc only (JUMP.clear, about 0.3 s of a 0.42 s jump), so the jump has to be timed; a jump begun in
 * the air (a second jump, the turn back) is clear from its start. Taking off and landing, it can be hit. With the wait
 * on the ground after landing (JUMP.wait, and JUMP.tired more for each further jump it made in the air), jumping
 * without looking keeps it clear about a third of the time, and it cannot attack meanwhile. */
export function clear(j) {
  if (!j || !(j.total > 0)) return false;
  if (j.dash || j.float) return false; // (a dash and a float are low: nothing passes under them)
  const k = j.t / j.total;
  return k <= JUMP.clear[1] && (k >= JUMP.clear[0] || j.n > 1 || !!j.back);
}
/** A dash: seconds in the air, px it rises. A float: px over the ground, its pace as a share of a walk, and how near a
 * footing must be for it to settle there when its time is up. */
export const DASH = { s: 0.26, lift: 5 };
export const FLOAT = { lift: 6, pace: 0.8, foot: 24 };
export const FOOT_R = 14; // px: coming down, the nearest footing this close will do (half a fence tile and its feet)

/** Where a jump of `len` px from `from` along the unit vector `dir` reaches: its whole length, or just short of the
 * first point that `blocked(x, y)` (a wall, a tree: what stops a shot). {x, y, len}. */
export function reach(from, dir, len, blocked) {
  let far = 0;
  for (let s = JUMP.step; s <= len + 1e-6; s += JUMP.step) {
    if (blocked(from.x + dir.x * s, from.y + dir.y * s)) break;
    far = s;
  }
  return { x: from.x + dir.x * far, y: from.y + dir.y * far, len: far };
}

/** The footing at `p`: `p` itself where `fits(x, y)` (the creature's feet), else the nearest spot within `r` px, else
 * null. */
export function footing(p, fits, r = FOOT_R) {
  if (fits(p.x, p.y)) return { x: p.x, y: p.y };
  for (let d = 2; d <= r; d += 2) for (let k = 0; k < 16; k++) {
    const x = p.x + Math.cos((k * Math.PI) / 8) * d, y = p.y + Math.sin((k * Math.PI) / 8) * d;
    if (fits(x, y)) return { x, y };
  }
  return null;
}

/** A jump begun at `from` (the creature's feet; for a second jump, where it is in the air) along `dir` (any length; none:
 * a hop on the spot). `n`: which jump of this time in the air; `home`: the ground it left, to turn back to. `opts`:
 * {len: px it carries (JUMP.len), dash: a dash (quick and low)}. */
export function start(from, dir, blocked, n = 1, home = null, opts = {}) {
  const d = Math.hypot(dir ? dir.x : 0, dir ? dir.y : 0);
  const len = opts.len > 0 ? opts.len : JUMP.len;
  const u = d > 0.01 ? { x: dir.x / d, y: dir.y / d } : null;
  const to = u ? reach(from, u, len, blocked) : { x: from.x, y: from.y, len: 0 };
  const j = { from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, len: to.len, t: 0, total: opts.dash ? DASH.s : JUMP.s, n, back: false,
              home: home ? { x: home.x, y: home.y } : { x: from.x, y: from.y } };
  if (opts.len > 0 || opts.dash) Object.assign(j, { dir: u, full: len }); // (the items' jumps keep their heading and their full length)
  if (opts.dash) j.dash = true;
  return j;
}
const turnBack = (j, to) => Object.assign(j, { from: { x: j.to.x, y: j.to.y }, to: { x: to.x, y: to.y }, t: 0, total: JUMP.back, back: true, float: null });

/** The jump goes on by `h` seconds. "air": still up; "landed": down, with `j.to` moved to its footing; "back": it found
 * no footing and has begun the arc back to the ground it left (then "air" again, then "landed" there). */
export function tick(j, h, fits, o = null) {
  if (j.float) return floatOn(j, h, fits, o || {});
  // the Thistledown cloak: Jump held from the top of the arc on. It comes down at half the pace, and where it will
  // land moves on along its heading (never into what stops a jump), up to `drift` × its length farther in all.
  const drifting = !!o && o.drift > 0 && !j.back && !j.dash && j.t >= j.total / 2;
  if (drifting && j.dir && j.full > 0 && !j.driftDone) {
    const most = o.drift * j.full, step = Math.min(most - (j.drifted || 0), (most / j.total) * h);
    const x = j.to.x + j.dir.x * step, y = j.to.y + j.dir.y * step;
    if (step <= 0 || j.len < j.full - 1e-6 || (o.blocked && o.blocked(x, y))) j.driftDone = true; // (all of it, or something in the way)
    else { j.to = { x, y }; j.drifted = (j.drifted || 0) + step; }
  }
  j.t = Math.min(j.total, j.t + h * (drifting ? 0.5 : 1));
  j.drifting = drifting;
  if (j.t < j.total) return "air";
  if (j.back) return "landed";
  const foot = footing(j.to, fits, o && o.foot > FOOT_R ? o.foot : FOOT_R); // (`foot`: the Wayfarers' rope reaches farther for ground)
  if (foot) { j.to = foot; return "landed"; }
  if (o && o.float > 0 && !j.floated) { // the Wisp bottle: it hangs there and goes on (once a time in the air)
    j.floated = true;
    j.float = { left: o.float };
    j.from = { x: j.to.x, y: j.to.y };
    return "float";
  }
  turnBack(j, j.home);
  return "back";
}
/** The float goes on: the way `o.move` steers (else the way it jumped) at `o.speed` px a second, never into what
 * stops a jump; down as soon as its feet fit; when its time is up, back to the footing nearest (`o.nearest(p)`), else
 * to the ground it left. */
function floatOn(j, h, fits, o) {
  j.float.left -= h;
  const m = o.move && (o.move.x || o.move.y) ? o.move : j.dir;
  const d = m ? Math.hypot(m.x, m.y) : 0;
  if (d > 0.01 && o.speed > 0) {
    const x = j.to.x + (m.x / d) * o.speed * h, y = j.to.y + (m.y / d) * o.speed * h;
    if (!(o.blocked && o.blocked(x, y))) { j.to = { x, y }; j.from = { x, y }; }
  }
  if (fits(j.to.x, j.to.y)) { j.float = null; return "landed"; }
  if (j.float.left > 0) return "air";
  const near = footing(j.to, fits, FLOAT.foot) || (o.nearest ? o.nearest(j.to) : null) || j.home;
  turnBack(j, near);
  return "back";
}

/** Whether a second jump may begin now: far enough into this one, and not on the way back. */
export const mayAgain = (j) => !!j && !j.back && j.t >= j.total * JUMP.again;

/** Where the creature's shadow is now: along the ground from where it left to where it comes down, at an even pace. */
export function at(j) {
  const k = j.total > 0 ? Math.min(1, j.t / j.total) : 1;
  return { x: j.from.x + (j.to.x - j.from.x) * k, y: j.from.y + (j.to.y - j.from.y) * k };
}

/** How high it is above its shadow now, in px: up and down once (the battle screen draws the same curve). */
export function liftAt(j) {
  if (j.float) return FLOAT.lift;
  const k = j.total > 0 ? Math.min(1, j.t / j.total) : 1;
  return (j.dash ? DASH.lift : JUMP.lift) * (1 - (2 * k - 1) ** 2) * (j.back ? 0.6 : 1);
}

// ---------- the test spots (existing ground only: a fence, deep water) ----------
/** Two small places that make the jump matter, laid on an area's map when the prototype is on (advbattle.js newArea):
 *   plot   a fenced garden plot, 5 x 5 tiles: a ring of fence round 3 x 3 of ground. One jump clears the fence. The run's
 *          first Skipping stone lies in it.
 *   islet  an islet in a pond, 11 x 11 tiles: four tiles of deep water all round 3 x 3 of ground. One jump falls short
 *          even from the water's very edge (it turns back to the bank); two reach it (64 px of water; one jump is 44 px
 *          and finds footing 14 px on, two are 88 px). Loose letters lie on it.
 * Each is put on plain open ground with no props, clear of the start, as near the start as it finds within its ring. */
export const SPOTS = [
  { id: "plot", size: 5, ring: 1, pad: 1, terrain: "fence", holds: "item" },
  { id: "islet", size: 11, ring: 4, pad: 0, terrain: "deep_water", holds: "letters" },
];
/** Loose letters on the islet (before the fog scales them): about three foes' worth, for a second jump. */
export const ISLET_LETTERS = 24;

/**
 * Lay the test spots on `map` (its tiles changed in place: give it a copy). `open(tx, ty)`: plain dry ground with no
 * prop that has to stay, that anything may be built on. Returns [{id, holds, size, x, y}] (world px, each spot's
 * middle; `size` its side in tiles) for those that fitted.
 * No random draws: the nearest free place to the start, ring by ring, so nothing else in the area moves by chance.
 */
export function laySpots(map, start, open, T = 16) {
  const out = [], taken = [];
  const { cols, rows, tiles } = map;
  const sx = Math.floor(start.x / T), sy = Math.floor(start.y / T);
  for (const spot of SPOTS) {
    const n = spot.size, half = (n - 1) / 2, pad = spot.pad; // (open ground all round the plot, to walk up to it; the pond may lie against anything)
    const free = (cx, cy) => {
      for (let dy = -half - pad; dy <= half + pad; dy++) for (let dx = -half - pad; dx <= half + pad; dx++) {
        const x = cx + dx, y = cy + dy;
        if (x < 1 || y < 1 || x >= cols - 1 || y >= rows - 1 || !open(x, y)) return false;
      }
      return taken.every((p) => Math.max(Math.abs(p.x - cx), Math.abs(p.y - cy)) > p.r + half + 3);
    };
    let found = null;
    for (let r = 8; r <= 44 && !found; r++) { // (from 8 tiles off the start: off the first screen, as short a walk as there is room for)
      for (let k = -r; k <= r && !found; k++) {
        for (const [cx, cy] of [[sx + k, sy - r], [sx + k, sy + r], [sx - r, sy + k], [sx + r, sy + k]]) if (free(cx, cy)) { found = { x: cx, y: cy }; break; }
      }
    }
    if (!found) continue;
    for (let dy = -half; dy <= half; dy++) for (let dx = -half; dx <= half; dx++) {
      const edge = Math.max(Math.abs(dx), Math.abs(dy)) > half - spot.ring;
      if (edge) tiles[(found.y + dy) * cols + found.x + dx] = spot.terrain;
    }
    taken.push({ ...found, r: half });
    out.push({ id: spot.id, holds: spot.holds, size: n, x: (found.x + 0.5) * T, y: (found.y + 0.5) * T });
  }
  return out;
}
