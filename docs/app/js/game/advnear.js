// Enemies belong round the player, not round the map (Chris, 2026-12-29: "creatures should spawn somewhat closer to the
// player and not just randomly around the world"), and how many come goes by how far the run has got and by what the
// player can handle, never by the clock (the same day: "the spawn rate should be more dictated by the level and like
// how many people you're probably able to handle"). No screen code.
//
// WHERE: the first two or three stand a short walk from the start and the rest by what lies on the way. After that
// somebody comes in just out of view whenever the player has been alone for a moment, mostly from the way they walk. If
// the area is full, one far away that has met nobody is taken off there and comes in here instead. A short breather
// after each fight.
//
// HOW MANY: `wantOf`, the most there may be near the player: a base by the areas behind them (2 in the first), times
// `hand` (0.7 to 1.3), what this player can handle: how quickly their last fights went, how much health each cost, how
// much is left. It moves slowly, a step a fight. With little health left or a creature down it never rises, and one
// fewer comes. Only fighting time counts, and the area stands still while a card is open: reading slowly changes nothing.
//
// The engine (advbattle.js) calls startSpot as an area is made and comeIn from its director; tuned by
// tools/game_sim/adventure-meet-sim.mjs. The state is kept beside the area, so a saved run holds only `run.hand`.
import { TILE, WATERY } from "./battlemap.js";
import { walksFrom } from "./advreach.js";

export const NEAR = {
  start: [340, 420],   // px from the start: the first ones stand here
  ring: [345, 430],    // px: where one comes in. A window shows at most 280 to 316 px each way (livebattle-ui.js VIEW_LONG)
  ways: [120, 220],    // px from a chest or a find: where the other first ones stand
  walk: 1.7,           // the walk to the player is at most this many times the straight way, so nobody comes in behind a wall
  ahead: 0.8,          // this share come from the way the player walks, the rest from anywhere
  reach: 450,          // px: these count as near the player
  sight: 230,          // px: about what a phone shows; one this close and the player is not alone
  alone: 1.2,          // s without one in sight before the next comes in
  between: 6,          // s between two while somebody is near (fewer with a higher `wantOf`)
  pair: 1.2,           // s between two while none is in sight yet: they come as a pair, up to `wantOf`
  rest: 2.5,           // s of rest after a fight
  long: [7, 0.7, 4.5], // s alone (by the areas behind the player: from, less for each, at least): the ones counted as near
                       // are plainly not coming (behind a wall, out of the way), so one more comes, and one that isn't paid for yet too
  wide: [1.5, 1.3],    // and it may come in from this much farther, by this much more of a way round
  far: 540,            // px: one this far off that has met nobody may come in nearer instead
  bossRoom: 420,       // px round the boss's way in, once it stands open: left empty
  bossMost: 3,         // enemies in the whole area while the boss waits
  most: 14,            // enemies on one floor in all, guards and sleepers too
  debt: 20,            // points: a new one may come this much before it is paid for (advbattle.js director)
};
/** Points a second for new enemies, before rateOf and the area's own pace. */
export const POINTS = 1.0;
/** More of them are met than when they stood all over the map, so each leaves this share of the letters: a minute pays as before. */
export const LETTERS = 0.85;
/** How many near the player at most, by the areas behind them; and how the points for new ones grow with it. */
export const CROWD_BY = { alone: 1.8, first: 2.6, base: 2, each: 0.5, most: 6, rate: 0.12 };
/** What the player can handle: its range, the step a fight moves it, and what counts as an ordinary fight. */
export const HAND = { low: 0.7, high: 1.3, step: 0.15, fightS: 6, cost: 0.05, weak: 0.4 };

const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const states = new WeakMap();
const stateOf = (a) => { let s = states.get(a); if (!s) states.set(a, (s = { x: null, y: null, hx: 0, hy: 0, alone: 0, restTill: 0, cameAt: -99, tryAt: 0, hand: a.run.hand > 0 ? clamp(a.run.hand, HAND.low, HAND.high) : 1, fought: 0, lost: 0, hp: null, beaten: null })); return s; };
const teamHp = (a) => a.inst.mine.reduce((n, c) => n + clamp(c.hp / Math.max(1, c.max), 0, 1), 0) / a.inst.mine.length;
/** Little health left, or a creature down. */
export const weak = (a) => teamHp(a) < HAND.weak || a.inst.mine.some((c) => c.fainted);
/** Why nobody is coming in just now (tools/game_sim/adventure-gap-sim.mjs). */
export const whyOf = (a) => stateOf(a).why || null;
export const handOf = (a) => stateOf(a).hand;
/** The most there may be near the player just now. */
export function wantOf(a) {
  if (a.phase === "guardian") return 1;
  const alone = a.inst.mine.length === 1 && (a.run.cleared || 0) < 2 && handOf(a) <= 1; // (a creature all alone, in its first two areas: two at once, not three, until it handles them well)
  const base = alone ? CROWD_BY.alone : Math.min(CROWD_BY.most, Math.max(CROWD_BY.first, CROWD_BY.base + CROWD_BY.each * Math.max(0, a.run.cleared || 0))); // (`first`: three at once from the start, not two; 1 puts it back)
  return Math.max(1, Math.round(base * handOf(a)) - (weak(a) ? 1 : 0));
}
/** How long the player may be alone before somebody comes whatever else keeps them away (NEAR.long). */
export const longOf = (a) => Math.max(NEAR.long[2], NEAR.long[0] - NEAR.long[1] * Math.max(0, a.run.cleared || 0));

/** How fast the points for new enemies come in: by the areas behind the player and what they can handle, never by the clock. */
export const rateOf = (a) => (1 + CROWD_BY.rate * Math.min(8, a.run.cleared || 0)) * handOf(a);

/** Each step: the last fights read (time with an enemy after the player, health they cost), a step for each one beaten. */
function readFights(a, s, h, fight) {
  const hp = teamHp(a), beaten = Object.values(a.run.beaten || {}).reduce((n, x) => n + x, 0);
  if (fight) s.fought += h;
  if (s.hp != null && hp < s.hp) s.lost += s.hp - hp;
  s.hp = hp;
  if (s.beaten == null || beaten <= s.beaten) { s.beaten = beaten; return; }
  const n = beaten - s.beaten;
  s.beaten = beaten;
  const quick = clamp(1 - s.fought / n / HAND.fightS, -1, 1), cheap = clamp(1 - s.lost / n / HAND.cost, -1, 1);
  const to = clamp(1 + 0.15 * quick + 0.15 * cheap + 0.1 * Math.min(quick, cheap), HAND.low, HAND.high);
  if (to < s.hand || !weak(a)) s.hand += (to - s.hand) * HAND.step; // (never more of them for one who is nearly down)
  s.fought = 0; s.lost = 0;
}

/** The spots (tile middles) `lo` to `hi` px from `from` that can be walked to by about the straight way. */
function ringSpots(a, from, [lo, hi], api, round = NEAR.walk) {
  const R = Math.ceil(hi / TILE) + 2, walks = walksFrom(a.map, from.x, from.y, api.stand, R), out = [];
  const cx = Math.floor(from.x / TILE), cy = Math.floor(from.y / TILE);
  for (let ty = cy - R; ty <= cy + R; ty++) for (let tx = cx - R; tx <= cx + R; tx++) {
    const p = { x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE }, d = dist(p, from);
    if (d < lo || d > hi || !api.room(p) || walks.far(p.x, p.y) > d * round + 40) continue;
    if (!api.stand(p.x - TILE, p.y) || !api.stand(p.x + TILE, p.y) || !api.stand(p.x, p.y - TILE) || !api.stand(p.x, p.y + TILE)) continue;
    if (a.map.tiles && WATERY.has(a.map.tiles[ty * a.map.cols + tx])) continue;
    out.push(p);
  }
  return out;
}
const oneOf = (a, list) => (list.length ? list[Math.floor(a.rand() * list.length)] : null);
const apartFrom = (a, list, d) => list.filter((p) => !a.foes.some((f) => !f.leave && dist(f, p) < d));

/** Where the `k`-th of an area's first enemies stands (k from 0), or null: the engine picks a spot of its own. */
export function startSpot(a, k, from, api) {
  const n = clamp(wantOf(a), 2, 3);
  if (k < n) return oneOf(a, apartFrom(a, ringSpots(a, from, NEAR.start, api), 110));
  // the rest by the nearest chests, finds and stones, one each
  const ways = a.things.filter((t) => !t.hidden && api.room(t) && dist(t, from) > NEAR.start[0]).sort((p, q) => dist(p, from) - dist(q, from)), t = ways[k - n];
  return t ? oneOf(a, apartFrom(a, ringSpots(a, t, NEAR.ways, api), 60).filter((p) => dist(p, from) >= NEAR.start[0])) : null;
}

/** Every step while enemies may come in: who comes, and where. Returns null, or {at, move, late, came}: `move` the far one to
 * bring nearer (null: a new one); `late`: the player has been alone so long that it comes unpaid. `m` the player's creature; `api`: stand(x, y), room(p), floor(p), may(f) (not a
 * guard, a sleeper, one on its ledge...), most (how many the area holds). */
export function comeIn(a, m, h, api) {
  const s = stateOf(a), T = a.inst.time, near = [], all = [];
  const vx = s.x == null ? 0 : m.x - s.x, vy = s.x == null ? 0 : m.y - s.y, k = Math.min(1, h / 0.8);
  if (h > 0 && Math.hypot(vx, vy) < 40) { s.hx += (vx / h - s.hx) * k; s.hy += (vy / h - s.hy) * k; } // (a leap to another floor is not a walk)
  s.x = m.x; s.y = m.y;
  let sight = false, fight = false;
  for (const f of a.foes) {
    if (f.leave || f.guardian || api.floor(f) !== api.floor(m)) continue;
    const d = dist(f, m);
    all.push(f);
    if (d < NEAR.reach) near.push(f);
    if (d < NEAR.sight) { sight = true; if (f.state === "chase" || f.worn) fight = true; }
  }
  readFights(a, s, h, fight);
  const boss = a.phase === "guardian", want = wantOf(a);
  s.alone = sight ? 0 : s.alone + h;
  if (fight && near.length >= Math.ceil(want / 2)) s.restTill = T + NEAR.rest; // (in the later areas a second one may join a fight)
  const late = s.alone >= longOf(a);
  s.why = T < s.restTill ? "rest" : near.length >= want && !late ? "full near" : null; s.seen = sight;
  if (s.why || T < s.tryAt) { if (!s.why) s.why = s.last || "try"; return null; }
  const gap = NEAR.between * Math.min(1.5, 2 / want);
  if (sight ? T - s.cameAt < gap : s.alone < NEAR.alone || T - s.cameAt < NEAR.pair) { s.why = s.last = sight ? "sight" : "alone"; return null; }
  s.tryAt = T + 0.5; // (looked for twice a second at most)
  const mouth = boss && a.place ? a.place.mouth : null;
  if (mouth && dist(m, mouth) < NEAR.bossRoom) { s.why = s.last = "boss door"; return null; }
  const fit = (list) => apartFrom(a, list, 60).filter((p) => !mouth || dist(p, mouth) > NEAR.bossRoom * 0.6);
  let spots = fit(ringSpots(a, m, NEAR.ring, api));
  if (!spots.length && late) spots = fit(ringSpots(a, m, [NEAR.ring[0], NEAR.ring[1] * NEAR.wide[0]], api, NEAR.walk * NEAR.wide[1]));
  if (!spots.length) { s.why = s.last = "nospot"; return null; }
  const v = Math.hypot(s.hx, s.hy), ahead = v > 12 ? spots.filter((p) => ((p.x - m.x) * s.hx + (p.y - m.y) * s.hy) / (v * dist(p, m)) > 0.72) : [];
  const at = oneOf(a, ahead.length && a.rand() < NEAR.ahead ? ahead : spots);
  const far = all.filter((f) => dist(f, m) > NEAR.far && f.state === "wander" && f.hp >= f.max && !f.act && api.may(f)).sort((p, q) => dist(q, m) - dist(p, m))[0] || null;
  if (!far && (all.length >= NEAR.most || all.filter((f) => api.may(f)).length >= (boss ? NEAR.bossMost : api.most))) { s.why = s.last = "area full"; return null; }
  s.why = s.last = "points"; // (guards, sleepers and the like don't keep the others away)
  return { at, move: far, late, came: () => { s.cameAt = T; } };
}
/** It has come in at `at`: it ambles toward where the player is, until it sees them. */
export function amble(f, at, m, T) {
  f.x = at.x; f.y = at.y; f.path = null; f.state = "wander";
  f.home = { x: at.x + (m.x - at.x) * 0.6, y: at.y + (m.y - at.y) * 0.6 };
  f.wanderTo = { ...f.home }; f.wanderAt = T + 8;
}
