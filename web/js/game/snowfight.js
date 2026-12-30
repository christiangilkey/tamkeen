// The snowball fight in the village while there is snow (prototype "winter_theme"; the owner, 2026-12-23: "Maybe have
// some muffles doing a snowball fight in the village"). Moss and Pebble, the cove's children, against Hettie with her
// basket, on the open snow below the tavern. Pure: who stands where and what flies, from the clock alone, so nothing is
// kept or saved (theme-ui.js draws it). They are only to look at: they aren't villagers (muffles.js FOLK), so they stand
// in nobody's way, take no tap, and give nothing.

const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const glide = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

/** The players (art: muffle/<id>.png) and the middle of the ground each keeps to (its feet, world px); `side` 1 throws to
 * the right, -1 to the left. ROAM: how far from there they shuffle. */
export const FIGHTERS = [
  { id: "child1", x: 574, y: 123, side: 1 }, { id: "child2", x: 590, y: 136, side: 1 },
  { id: "basket", x: 652, y: 130, side: -1 }, // (clear of the festival's guest at x 548: festival-ui.js GUESTS)
];
const ROAM = { x: 7, y: 4 };
/** One throw, in ms from its start: the arm goes back, the ball leaves the hand, lands; a duck lasts from `duck` to
 * `up`; whoever finds it funny laughs until `laugh`; then they shuffle to new places. */
export const THROW = { wind: 350, go: 800, land: 1450, duck: 1150, up: 1950, laugh: 2700, round: 3200 };
/** A game: PLAY throws, then REST throws' length of catching their breath. */
export const PLAY = 11, REST = 5;
const BURST = 360; // (how long a ball's burst shows)
const HAND = 15, CHEST = 11, ARC = 13; // (how high a ball leaves the hand and lands, and its arc's rise, px)
const PAST = 26; // (how far behind a ducking Muffle the ball lands)

const spot = (i, round) => ({ x: FIGHTERS[i].x + Math.round((hash(round, i * 7 + 1) * 2 - 1) * ROAM.x), y: FIGHTERS[i].y + Math.round((hash(round, i * 7 + 2) * 2 - 1) * ROAM.y) });

/** The throw of round `n` (null in a rest): who throws, at whom, and whether it is a hit or ducked under. */
export function throwOf(n) {
  if (n % (PLAY + REST) >= PLAY) return null;
  const by = n % 2 ? 2 : hash(n, 31) < 0.5 ? 0 : 1; // (the sides take turns)
  return { by, at: by === 2 ? (hash(n, 32) < 0.5 ? 0 : 1) : 2, hit: hash(n, 33) < 0.55 };
}

/** The whole fight at `ms`: folk [{id, x, y, pose, gone (px of its shuffle so far), at (its place unrounded), dir, dy, squash, hand}] (`pose`: stand, side, walk, windup, laugh;
 * `dy` px up; `squash` ducking; `hand`: a ball held), ball {x, y, up} or null (`up`: above the ground at y), burst
 * {x, y, up, k} or null (k 0 to 1). `still` (reduce motion): they stand facing each other, nothing thrown. */
export function fightAt(ms, still = false) {
  const n = Math.floor(ms / THROW.round), t = ms - n * THROW.round, now = still ? null : throwOf(n);
  const folk = FIGHTERS.map((f, i) => {
    const a = spot(i, still ? 0 : n), b = spot(i, still ? 0 : n + 1), k = still ? 0 : glide((t - THROW.laugh) / (THROW.round - THROW.laugh));
    const walking = k > 0 && k < 1 && (a.x !== b.x || a.y !== b.y);
    const far = Math.abs(b.x - a.x), dir = walking && far >= 6 ? Math.sign(b.x - a.x) : f.side; // (a shuffle of a few px is no reason to turn round)
    return { id: f.id, x: Math.round(a.x + (b.x - a.x) * k), y: Math.round(a.y + (b.y - a.y) * k), gone: Math.hypot(b.x - a.x, b.y - a.y) * k, at: { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }, pose: walking ? "walk" : now || still ? "side" : "stand", dir, dy: 0, squash: false, hand: false };
  });
  let ball = null, burst = null;
  if (now) {
    const by = folk[now.by], at = folk[now.at], to = FIGHTERS[now.by].side;
    if (t >= THROW.wind && t < THROW.go) { by.pose = "windup"; by.hand = true; }
    else if (t >= THROW.go && t < THROW.go + 160) by.x += to; // (leaning into it)
    const x0 = by.x + to * 6, end = now.hit ? at.x - to * 4 : at.x + to * PAST, yEnd = at.y;
    // (a miss flies on over the ducking head to the ground behind: a little longer in the air)
    const land = now.hit ? THROW.land : THROW.land + 250, up1 = now.hit ? CHEST : 0;
    if (t >= THROW.go && t < land) {
      const k = (t - THROW.go) / (land - THROW.go);
      ball = { x: Math.round(x0 + (end - x0) * k), y: Math.round(by.y + (yEnd - by.y) * k), up: Math.round(HAND + (up1 - HAND) * k + Math.sin(k * Math.PI) * ARC) };
    } else if (t >= land && t < land + BURST) burst = { x: end, y: yEnd, up: up1, k: (t - land) / BURST };
    if (!now.hit && t >= THROW.duck && t < THROW.up) at.squash = true;
    if (now.hit && t >= THROW.land && t < THROW.land + 300) at.x += to * (t < THROW.land + 150 ? 2 : 1); // (knocked back a step)
    // the laughing: the one who hit and the one who was hit, or the one who ducked
    const from = now.hit ? THROW.land + 300 : THROW.up;
    if (t >= from && t < THROW.laugh) for (const f of now.hit ? [by, at] : [at]) { f.pose = "laugh"; f.dy = Math.floor((t - from) / 130) % 2 ? 2 : 0; }
  }
  return { folk, ball, burst };
}
