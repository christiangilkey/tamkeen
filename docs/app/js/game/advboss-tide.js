// THE TIDE LEVIATHAN, the boss you leave stranded (prototype "adv_boss_ideas"; the hub's idea, the owner, 2026-12-24:
// "Do what you think's best"). The first boss many players meet, so simple, slow and kind. Lantern bay's own tide comes
// up the beach with it (advhazards.js callTide), and the edge of the water is the whole fight:
//   in the water   it swims, and a hit does it a little less than usual
//   on the sand    it can only lie there and gasp. Every hit rolls it further over and counts for more than the last, so
//                  the more you get in before it is back in the water, the better: one attack over and over has to rest
// It leaps where you stand. So stand on dry sand, step out of the circle, and it has stranded itself. Its first leap
// always comes while you are on dry ground, so it shows this once by itself.
//   half beaten    the tide comes in all round and leaves only a few sandbars; the sand it crashes on is washed away
//                  for a while, so you look for another bar each time
// Nothing here asks a card, needs a jump, or hides anything behind a colour: water has waves, foam and a slower walk.
// No screen code. Drawing: advboss-dress.js. Today's fight stays in advfoes.js (`shore`), and is what plays when it is off.
import { HIT_UP, away, once, pending, row } from "./advmini-kit.js";
import { TERRAIN, TILE, WATERY } from "./battlemap.js";
import { levelAt } from "./advheight.js";
import { LEAP } from "./bossstrips.js";
import { ISLE, goRound, isleOf, leapFrom, leapWay, ontoSand, round, roundAt, strike, rising } from "./advboss-isle.js";

/** Every number of the fight that may still move (tools/game_sim/ideas-sim.mjs measures them). */
export const TIDE = {
  hp: 650, atk: 18, def: 19, every: 2,                         // (as today's, but for `def` 17 and `every` 2.6)
  comes: 3,                                                    // the foam runs up the sand this long before the water (s)
  out: 84, rx: 96, ry: 74,                                     // the first water: how far from the Waystone its middle lies, toward the sea, and its half sizes
  out2: 46, rx2: 168, ry2: 132, bars: 4, bar: 27, half: 0.5,   // the second: all round, but for the sandbars
  reach: 170, dry: 1.2, more: 0.6, most: 3, wet: 0.6, strandS: 4.2, backS: 0.7,   // how far it leaps; what the first hit counts for on sand, how much more each one after it, and at most; in water; how long it lies there; how long it takes to get back
  ashore: 40, // how far up the sand it may slide as it lands, to lie clear of the water (px)
  washR: 30, washS: 16,                                        // the sand it crashes on goes under, and comes back
  flyS: 0.35,                                                  // the end of its warning, spent in the air: out of the water and over to where it comes down
  sprayAt: 34,                                                 // it keeps this far from you in the water
};
/** Worn down in the water: how far off the sand's edge may be that it is washed up on (px), and how long that takes (s). */
const FELL = { far: 150, s: 0.5 };
export const TIDE_MOVES = [
  row("lev_leap", "Beach Leap", "tide", 50, { kind: "circle", r: 32, at: "target" }, { warn: 1.7, push: 20, after: "lev_leap", text: "It dives, then leaps at the spot where you stood. Stand on dry sand and step out of the circle: it can't get back by itself." }),
];
export const TIDE_ROW = {
  boss: "tide_leviathan", name: "The Tide leviathan", element: "tide", hp: TIDE.hp, atk: TIDE.atk, def: TIDE.def, spd: 16, speed: 0.6, size: 96, reach: 240, every: TIDE.every, letters: 60,
  moves: ["lev_leap", "spray_volley", "undertow"], choose: "guardian", phases: [{ at: 1, moves: ["lev_leap", "spray_volley", "undertow"] }],
  role: "lev", tick: "lev", hurt: "lev", wornTick: true, fair: true, art: "new",
};

/** With its new pictures (prototype adv_boss_art, `a.drawn`) the leap is seen whole, so it takes as long as they do: more
 * time to step out of the same circle, the same blow, the same time on the sand. How far along its flight it is, each 100 ms. */
const LONGER = LEAP.warn - 1.7, DRAWN_BACK = 0.96, UPRIGHT = 5 / 8, TURN_S = 0.4, FLOWN = [0, 0, 0.04, 0.13, 0.28, 0.46, 0.64, 0.79, 0.9, 1], NOSE = 40, SLIDES = 21; // (its head comes down on the spot, this far ahead of its middle; then it slides on this far)
const flown = (t) => { const q = Math.max(0, Math.min(9, (t / LEAP.fly) * 9.1)), i = Math.min(8, Math.floor(q)); return FLOWN[i] + (FLOWN[i + 1] - FLOWN[i]) * Math.min(1, q - i); };
/** Where it comes up for a leap at (x, y): in the water, on its own side of it, as far off as it leaps in its pictures;
 * where there is no such water, nearer to where it dived, or right there. The whole way there is water too. */
function comesUp({ a, api }, s, f, x, y) {
  const side = f.x >= x ? 1 : -1, gx = x + side * (78 + NOSE), gy = y - 18;
  for (const k of [1, 0.75, 0.5, 0.25]) {
    const px = f.x + (gx - f.x) * k, py = f.y + (gy - f.y) * k; let ok = api.canStand(px, py) && length(a, s, px, py) >= LONG;
    for (let q = 1; ok && q <= 8; q++) ok = wetAt(a, s, f.x + (px - f.x) * (q / 8), f.y + (py - f.y) * (q / 8));
    if (ok) return { x: px, y: py };
  }
  return { x: f.x, y: f.y };
}

/** Worn down to the mark, where only the sand helps: a leap at somebody at the water's edge comes down on the dry sand beside
 * them (every attack of theirs carries them a step into the water, and it would never strand). */
function toDry({ a, api }, s, z) {
  const dry = (x, y) => !wetAt(a, s, x, y) && !wetAt(a, s, x, y - 8) && api.canStand(x, y), y0 = z.y + HIT_UP; if (dry(z.x, y0)) return;
  for (let r = 8; r <= 72; r += 8) for (let k = 0; k < 16; k++) { const x = z.x + Math.cos(k * 0.3927) * r, y = y0 + Math.sin(k * 0.3927) * r; if (dry(x, y) && dry(x + 10, y) && dry(x - 10, y)) { z.x = Math.round(x); z.y = Math.round(y - HIT_UP); return; } }
}
const mem = (f) => f.adv || (f.adv = { mode: null, at: 0, set: null, washed: [], last: null });
const show = (f) => f.show || (f.show = { tide: "gone", t: 0 });
const tileOf = (a, x, y) => Math.floor(y / TILE) * a.map.cols + Math.floor(x / TILE);
/** Is there water here: the level's own, or what came in with it? */
export function wetAt(a, s, x, y) {
  const i = tileOf(a, x, y), t = (a.map.advTiles || a.map.tiles)[i];
  return !!(s.set && s.set.has(i)) || WATERY.has(t) || /pool$|kelp/.test(t || "");
}
/** The tiles of an oval of water, over whatever can be walked on, less `keep` (sandbars: [{x, y, r}]). `foot`: where the
 * fight is; the water never climbs a hill above that (prototype adv_high_ground). */
function oval(a, foot, cx, cy, rx, ry, keep = []) {
  const out = new Set(), cols = a.map.cols, T = a.map.tiles, top = a.high ? levelAt(a.high, foot.x, foot.y) : 0;
  for (let ty = Math.max(1, Math.floor((cy - ry) / TILE)); ty <= Math.min(a.map.rows - 2, Math.floor((cy + ry) / TILE)); ty++) for (let tx = Math.max(1, Math.floor((cx - rx) / TILE)); tx <= Math.min(cols - 2, Math.floor((cx + rx) / TILE)); tx++) {
    const x = tx * TILE + 8, y = ty * TILE + 8, i = ty * cols + tx;
    if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1 || !TERRAIN[T[i]] || !TERRAIN[T[i]].walk || (a.high && a.high.level[i] > top)) continue;
    if (!keep.some((b) => Math.hypot(b.x - x, b.y - y) < b.r)) out.add(i);
  }
  return out;
}
/** Where the water comes in: toward the sea from where it woke, where most of the ground is open. */
function lay(ctx) {
  const { a, f, api } = ctx, w = f.home, T = a.map.advTiles || a.map.tiles, cols = a.map.cols;
  let sea = null, best = 1e9;
  for (let i = 0; i < T.length; i++) if (/deep_water|shallows/.test(T[i] || "")) { const x = (i % cols) * TILE + 8, y = Math.floor(i / cols) * TILE + 8, d = Math.hypot(x - w.x, y - w.y); if (d < best) { best = d; sea = Math.atan2(y - w.y, x - w.x); } }
  if (sea == null) sea = -Math.PI / 2;
  let pick = null;
  for (let k = 0; k < 12; k++) {
    const ang = sea + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.52, cx = w.x + Math.cos(ang) * TIDE.out * 1.15, cy = w.y + Math.sin(ang) * TIDE.out * 0.9;
    let open = 0, n = 0;
    for (let q = 0; q < 40; q++) { const r = Math.sqrt(q / 40), g = q * 2.4; n++; if (api.canStand(cx + Math.cos(g) * r * TIDE.rx, cy + Math.sin(g) * r * TIDE.ry)) open++; }
    const score = open / n - k * 0.02;
    if (!pick || score > pick.score) pick = { score, ang, cx, cy };
    if (open / n > 0.85) break;
  }
  return pick;
}
/** The sandbars of the second water: open ground, apart from each other, where a creature can stand and step off. */
function barsIn(ctx, cx, cy) {
  const { a, api } = ctx, out = [], land = (x, y) => api.canStand(x, y) && api.treads(x, y) && !wetAt(a, {}, x, y); // (never on a pool of the beach's own, nor out in the deep, where only it can stand)
  for (let k = 0; k < 240 && out.length < TIDE.bars; k++) {
    const g = k * 2.399, r = 0.35 + 0.45 * ((k * 7) % 12) / 12, x = cx + Math.cos(g) * TIDE.rx2 * r, y = cy + Math.sin(g) * TIDE.ry2 * r;
    if (out.some((b) => away(b, { x, y }) < 88)) continue;
    let ok = 0; for (let q = 0; q < 8; q++) if (land(x + Math.cos(q * 0.785) * 18, y + Math.sin(q * 0.785) * 18)) ok++;
    if (ok >= 7 && land(x, y)) out.push({ x, y, r: TIDE.bar });
  }
  return out;
}
/** The water as it is now: the oval of this part of the fight, and the sand that has been washed away. */
function pour(ctx, s, warn) {
  const { a, api } = ctx, set = new Set(s.base);
  for (const q of s.washed) for (const i of q.tiles) set.add(i);
  s.next = set; s.nextAt = api.time + warn;
  if (api.hz.callTide) api.hz.callTide(a.hazard, set, warn);
}
/** A level with no tide of its own (High pass borrows this guardian): the tide comes for the fight alone, so that its water
 * is drawn, foams first and slows whoever wades, as at the bay. It never comes again by itself. */
function lendTide({ a, api }) {
  if (a.hazard || !api.hz.newHazard) return;
  a.hazard = api.hz.newHazard(a.area, a.map, a.rand, { parts: ["tide"], tune: { tide: { ebb: 1e9 } } });
  if (a.hazard) Object.assign(a.hazard.parts.tide, { low: new Set(), state: "low", next: 1e9 });
}
const letGo = ({ a, f, api }) => { if (api.hz.letTide) api.hz.letTide(a.hazard, 1.2, () => !!f.leave); }; // (once it has gone under: it dives into its own water. Only worn down, adv_finishers, it keeps it: it may get its breath back)
/** How much of its length would be over water at (x, y): 0 to 8, eight places along its 128 px. */
const length = (a, s, x, y) => { let n = 0; for (let dx = -56; dx <= 56; dx += 16) if (wetAt(a, s, x + dx, y)) n++; return n; };
const LONG = 6; // (so much of it, and it lies in water: a puddle or a strait two tiles wide is no place for it)
/** The nearest water to (x, y) with room for it, for it to slip back into; without any, the widest there is. */
function waterNear(ctx, s, x, y, far = 200) {
  let best = null;
  for (let r = 8; r <= far; r += 8) for (let q = 0; q < 16; q++) {
    const px = x + Math.cos(q * 0.3927) * r, py = y + Math.sin(q * 0.3927) * r;
    if (!wetAt(ctx.a, s, px, py) || !wetAt(ctx.a, s, px, py + 8) || !ctx.api.canStand(px, py)) continue;
    const n = length(ctx.a, s, px, py);
    if (n >= LONG) return { x: px, y: py };
    if (!best || n > best.n) best = { x: px, y: py, n };
  }
  return best;
}
/** Which of its parts are over water, for the drawing: 16 places along its 128 px picture (faces left), and how far it is
 * drawn back from the sand it is nosing at, so that its neck comes up out of water (px). */
function parts({ a, f }, s, h) {
  const ahead = f.face > 0 ? 1 : -1; let to = 0;
  while (to < 28 && !wetAt(a, s, f.x + ahead * (24 - to), f.y)) to += 4;
  const was = s.nudge || 0; s.nudge = was + Math.max(-60 * h, Math.min(60 * h, to - was));
  return { nudge: -ahead * s.nudge, wet: Array.from({ length: 16 }, (_, i) => wetAt(a, s, f.x - ahead * (s.nudge + i * 8 + 4 - 64), f.y)) };
}
/** One stroke toward (or, too near, away from) the player, never out of the water. */
function swim(ctx, s) {
  const { a, f, me, d, api } = ctx, to = Math.atan2(me.y - f.y, me.x - f.x) + (d < TIDE.sprayAt ? Math.PI : 0);
  if (d >= TIDE.sprayAt && d < TIDE.sprayAt + 22) return;
  const room = Math.min(LONG, length(a, s, f.x, f.y));
  for (const k of [0, 0.6, -0.6, 1.2, -1.2]) {
    const x = f.x + Math.cos(to + k) * 14, y = f.y + Math.sin(to + k) * 14;
    if (!wetAt(a, s, x, y) || !api.canStand(x, y) || length(a, s, x, y) < room) continue;
    const was = { x: f.x, y: f.y };
    api.walkTo({ x, y }, 1);
    if (wetAt(a, s, f.x, f.y)) return;
    f.x = was.x; f.y = was.y; // (that way led over a corner of the sand)
  }
}

/** Where it is washed up as it is worn down in the water: the nearest place with its head on the sand's edge and its tail in the
 * water, never over the player. Null: no such edge near, it floats there on its back. */
function edgeNear({ a, f, me, api }, s) {
  let best = null; const dry = (x, y) => !wetAt(a, s, x, y) && api.canStand(x, y);
  for (let r = 0; r <= FELL.far; r += 8) for (let q = 0; q < (r ? 24 : 1); q++) for (const side of [-1, 1]) {
    const x = f.x + Math.cos(q * 0.2618) * r, y = f.y + Math.sin(q * 0.2618) * r;
    if (!api.canStand(x, y) || !dry(x + side * 34, y) || !dry(x + side * 50, y) || !wetAt(a, s, x - side * 24, y) || !wetAt(a, s, x - side * 48, y)) continue;
    const on = me && Math.abs(me.x - x) < 76 && me.y - y > -46 && me.y - y < 20, d = r + (on ? 200 : 0) + (side === f.face ? 0 : 6);
    if (!best || d < best.d) best = { x, y, side, d };
  }
  return best;
}
/** Worn down (adv_finishers): stranded where it lies, or washed up on its back at the sand's edge. */
function fell(ctx, s, v) {
  const { a, f, api } = ctx, T = api.time; v.now = T;
  if (s.mode === "dry") { v.tide = "dry"; f.under = false; return true; }
  if (s.mode !== "fell") {
    const p = edgeNear(ctx, s) || { x: f.x, y: f.y, side: f.face || -1 };
    s.mode = "fell"; s.at = T; s.from = { x: f.x, y: f.y }; s.to = p; s.fly = v.fly = v.leap = v.isle = v.under = v.splash = null; v.dive = 0; f.under = false; f.act = null; api.hide(false); f.face = p.side;
  }
  const k = Math.min(1, (T - s.at) / FELL.s), e = 1 - (1 - k) ** 2;
  api.teleport(s.from.x + (s.to.x - s.from.x) * e, s.from.y + (s.to.y - s.from.y) * e);
  v.tide = "fell"; v.nudge = 0; v.wet = Array.from({ length: 16 }, (_, i) => wetAt(a, s, f.x + f.face * (64 - (i * 8 + 4)), f.y));
  return true;
}
/** On its back or stranded: it heaves itself off, into the water. */
function heave(ctx, s) {
  const { f, api } = ctx;
  s.mode = "back"; s.at = api.time; s.from = { x: f.x, y: f.y }; s.lay = f.face;
  s.to = s.isle ? roundAt(s.isle, f.x < s.isle.x ? Math.PI : 0) : waterNear(ctx, s, f.x, f.y) || { x: s.mid.cx, y: s.mid.cy };
}

export const TIDE_ROLES = {
  lev: { think(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f);
    if (s.isle) { strike(ctx, s); return; } // (prototype adv_leviathan_island: advboss-isle.js)
    if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
    swim(ctx, s);
    if (a.drawn && f.face !== s.faced) { if (api.time - (s.turned ?? -9) < TURN_S) f.face = s.faced; else { s.faced = f.face; s.turned = api.time; } } // (it never turns there and back within a picture or two)
    if (d > TIDE_ROW.reach || !api.canAttack() || pending(a, f)) return;
    // the leap comes every other time; between them the spray, and later the surge too. Never the same one twice running
    const others = s.act2 ? ["spray_volley", "undertow"] : ["spray_volley"];
    const id = s.last !== "lev_leap" && d < TIDE.reach ? "lev_leap" : others[(s.n = (s.n || 0) + 1) % others.length];
    s.last = id;
    api.attack(id);
  } },
};
/** Clear of the water with its whole length (it lies 128 px long), so that it plainly is on the sand: the nearest such spot
 * within a few steps, or the driest of them. */
function ashore({ a, api }, s, x, y) {
  const wet = (px, py) => { let n = 0; for (const dx of [-52, -26, 0, 26, 52]) for (const dy of [-22, -6, 12]) n += wetAt(a, s, px + dx, py + dy) ? 1 : 0; return n; };
  let best = { x, y }, least = wet(x, y);
  for (let r = 8; least && r <= TIDE.ashore; r += 8) for (let q = 0; q < 12; q++) {
    const p = { x: Math.round(x + Math.cos(q * 0.5236) * r), y: Math.round(y + Math.sin(q * 0.5236) * r) };
    if (wetAt(a, s, p.x, p.y) || !api.canStand(p.x, p.y) || !api.treads(p.x, p.y)) continue; // (never into the water itself)
    const n = wet(p.x, p.y);
    if (n < least) { least = n; best = p; }
  }
  return best;
}
export const TIDE_AFTER = {
  /** It comes down where you stood: on sand it lies there; in the water it is back at home at once. */
  lev_leap: { landed(ctx) {
    const { a, f, z, api } = ctx, s = mem(f), x = z.x, y = z.y + HIT_UP, L = show(f).leap; show(f).leap = null;
    if (L && !wetAt(a, s, x, y) && s.fly && s.fly.go) { // (its middle lies behind its head; whether it is stranded goes by the spot itself, as ever)
      const side = L.x1 >= x ? 1 : -1, was = { x: x + side * NOSE, y }, lie = { x: x + side * (NOSE - SLIDES), y }, on = api.canStand(lie.x, lie.y) && !wetAt(a, s, lie.x, lie.y) ? lie : { x, y };
      s.fly = show(f).fly = null; s.mode = "dry"; s.at = api.time; s.hits = 0; f.act = null;
      const up = ashore(ctx, s, on.x, on.y); api.moveTo(up.x, up.y); f.face = -side; show(f).slide = { dx: was.x - f.x, dy: was.y - f.y, at: api.time };
      f.nextAt = Math.max(f.nextAt, api.time + TIDE.strandS + DRAWN_BACK + 0.6);
      once(s, "toldDry", () => { if (!a.met.has("tide_leviathan")) api.event({ kind: "say", text: "It has stranded itself on the sand. Now!", taught: "tide_leviathan" }); });
      return;
    }
    if (s.fly ? s.fly.go : api.canStand(x, y)) api.moveTo(x, y, { slide: !s.fly });
    s.fly = show(f).fly = null;
    s.mode = wetAt(a, s, f.x, f.y) ? "swim" : "dry"; s.at = api.time; s.hits = 0; f.act = null;
    if (s.mode === "swim") { if (s.isle) goRound(ctx, s); show(f).splash = { x: f.x, y: f.y, at: api.time }; f.nextAt = Math.max(f.nextAt, api.time + 0.9); return; }
    const up = ashore(ctx, s, f.x, f.y); if (up.x !== f.x || up.y !== f.y) api.moveTo(up.x, up.y);
    f.nextAt = Math.max(f.nextAt, api.time + TIDE.strandS + TIDE.backS + 0.6);
    once(s, "toldDry", () => { if (!a.met.has("tide_leviathan")) api.event({ kind: "say", text: "It has stranded itself on the sand. Now!", taught: "tide_leviathan" }); });
  } },
};
export const TIDE_TICK = {
  lev(ctx, h = 0) {
    const { a, f, api } = ctx, s = mem(f), v = show(f), T = api.time;
    v.now = T;
    if (f.worn) return fell(ctx, s, v);
    if (s.mode === "fell") { heave(ctx, s); s.soft = true; }
    if (s.next && (s.isle && a.hazard && a.hazard.parts.tide ? !a.hazard.parts.tide.coming : T >= s.nextAt)) { s.set = s.next; s.next = null; } // (on the island exactly as it is drawn, however long a window was open)
    if (v.splash && T - v.splash.at > 0.7) v.splash = null;
    if (!s.mode && isleOf(a) && a.place.state === "arena" && T - a.place.fightAt < 1.2) { v.tide = "gone"; f.under = true; api.hide(true); f.nextAt = Math.max(f.nextAt, T + 1.2); return true; } // (the picture of it rising behind the island is still to be seen, bossplace-looks.js: never two of it)
    if (!s.mode && (s.isle = isleOf(a))) { // (prototype adv_leviathan_island: the sea is all round already)
      lendTide(ctx); if (api.hz.callTide) api.hz.callTide(a.hazard, new Set(), 0); // (the beach's own tide rests meanwhile)
      { const k = f.hp / f.max; f.max = Math.round(f.max * ISLE.hp); f.hp = f.max * k; }
      api.hide(false); s.mode = "swim"; s.mid = { cx: s.isle.x, cy: s.isle.y - s.isle.ry - 40 }; s.base = new Set(); v.tide = "swim";
      api.teleport(s.mid.cx, s.mid.cy); goRound(ctx, s);
    }
    if (!s.mode) { // the foam runs up the sand; it comes in with the water
      lendTide(ctx);
      const at = lay(ctx);
      s.mode = "comes"; s.at = T; s.mid = at; s.base = oval(a, f.home, at.cx, at.cy, TIDE.rx, TIDE.ry);
      pour(ctx, s, TIDE.comes);
      api.hide(true);
    }
    if (s.mode === "comes") {
      v.tide = "gone";
      if (T < s.at + TIDE.comes) return true;
      const p = api.canStand(s.mid.cx, s.mid.cy) ? { x: s.mid.cx, y: s.mid.cy } : waterNear(ctx, s, s.mid.cx, s.mid.cy) || s.mid;
      api.hide(false); api.teleport(p.x, p.y);
      v.splash = { x: f.x, y: f.y, at: T };
      s.mode = "swim"; v.tide = "swim"; f.nextAt = T + 1; // (shown swimming from its first moment: else one frame of the plain figure)
      return true;
    }
    if (s.isle) rising(ctx, s, (warn) => pour(ctx, s, warn));
    if (s.isle && (s.mode === "dry" || s.mode === "back")) f.under = false;
    if (s.mode === "dry") {
      v.tide = "dry"; v.t = Math.min(1, (T - s.at) / TIDE.strandS); f.dizzy = Math.max(f.dizzy || 0, 0.12);
      if (T < s.at + TIDE.strandS && !(s.isle && !s.act2 && f.hp <= f.max / 2)) return true; // (on the island half its health gone gets it back into the sea at once: the tide is never skipped)
      f.dizzy = 0;
      if (s.act2 && !s.isle) { // the sand it lay on goes with it, for a while
        s.washed.push({ until: T + TIDE.washS, tiles: oval(a, f.home, f.x, f.y, TIDE.washR, TIDE.washR) });
        pour(ctx, s, 0.6);
      }
      if (s.isle && s.act2) s.turnSide = true; // (the other side comes up, then this one goes under)
      heave(ctx, s); s.soft = false;
    }
    if (s.mode === "back") { // it heaves itself off
      const k = Math.min(1, (T - s.at) / (a.drawn ? DRAWN_BACK : TIDE.backS));
      v.tide = "back"; v.t = k; f.face = a.drawn && k < UPRIGHT ? s.lay : s.to.x < s.from.x ? -1 : 1; // (on its back it slides as it lay; it turns as it comes upright, not in one picture on its back)
      const x = s.from.x + (s.to.x - s.from.x) * k, y = s.from.y + (s.to.y - s.from.y) * k;
      api.teleport(x, y);
      const sea = v.sea; v.sea = !!a.drawn && wetAt(a, s, f.x, f.y); if (v.sea && !sea) v.splash = { x: f.x, y: f.y, at: T }; // (over water from here on: it slides in)
      if (k < 1) return true;
      if (s.isle) goRound(ctx, s);
      s.mode = "swim"; if (!v.sea) v.splash = { x: f.x, y: f.y, at: T }; v.sea = false; s.faced = f.face; s.turned = T;
    }
    v.tide = "swim";
    v.dive = f.act && f.act.move === "lev_leap" ? Math.min(1, f.act.t / 0.5) : 0;
    const z = a.zones.find((q) => q.foe === f.id && !q.landed && q.move === "lev_leap"), left = z ? z.warn - z.t : null, flyS = a.drawn ? LEAP.fly : TIDE.flyS;
    if (s.isle) { if (z || s.fly) v.isle = null; else if (round(ctx, s, v)) return true; }
    if (z && s.atMark != null && !z.eased) { z.eased = true; toDry(ctx, s, z); }
    if (z && a.drawn) { // seen whole: under the water to where it will come up, its body where its shape is
      if (!v.leap || v.leap.z !== z.id) {
        z.warn += LONGER; if (f.act) { f.act.warn += LONGER; f.act.dur += LONGER; } f.nextAt += LONGER;
        const x0 = f.x + (v.nudge || 0), at = wetAt(a, s, x0, f.y) && api.canStand(x0, f.y) ? x0 : f.x; api.teleport(at, f.y); s.nudge = v.nudge = 0;
        if (s.isle) ontoSand(s, z, HIT_UP);
        const up = s.isle ? leapFrom(f, s, z.x, z.y + HIT_UP) : comesUp(ctx, s, f, z.x, z.y + HIT_UP); if (s.isle) { s.up = up; z.warn += up.more; if (f.act) { f.act.warn += up.more; f.act.dur += up.more; } f.nextAt += up.more; } v.leap = { z: z.id, t: 0, warn: z.warn, x0: f.x, y0: f.y, x1: up.x, y1: up.y, hx: z.x, hy: z.y + HIT_UP, wet: wetAt(a, s, z.x, z.y + HIT_UP) }; // (`wet`: its head goes into water there, for the picture)
        f.face = z.x < up.x ? -1 : 1;
      }
      const L = v.leap; L.t = z.t; L.warn = z.warn; v.splash = null;
      const k = Math.max(0, Math.min(1, (z.t - LEAP.dive) / Math.max(0.1, z.warn - LEAP.fly - LEAP.swell - LEAP.dive)));
      if (s.isle) { const p = leapWay(s, s.up, k); api.teleport(p.x, p.y); f.under = z.t > LEAP.dive && z.warn - z.t > flyS; }
      else api.teleport(L.x0 + (L.x1 - L.x0) * k, L.y0 + (L.y1 - L.y0) * k);
      if (z.warn - z.t > flyS) return true;
    } else if (v.leap && !z) v.leap = null;
    v.under = z ? { t: z.t, till: z.warn - flyS } : null; // (its dive: how long it has been at it, and when it comes up again)
    if (z && left <= flyS) { // out of the water, and over: its body is where it is drawn
      if (!s.fly) { s.mode = "leaps"; const x = z.x, y = z.y + HIT_UP; s.fly = { x0: f.x, y0: f.y, x, y, go: api.canStand(x, y) }; if (!a.drawn) v.splash = { x: f.x, y: f.y, at: T }; if (s.fly.go) f.face = x < f.x ? -1 : 1; }
      v.fly = Math.max(0, Math.min(1, 1 - left / flyS)); if (s.isle) f.under = true; // (nothing wears it down in the air, where it would hang)
      if (a.drawn) { const p = s.fly, side = v.leap.x1 >= p.x ? 1 : -1, k = p.go ? flown(flyS - left) : 0; api.teleport(p.x0 + (p.x + side * NOSE - p.x0) * k, p.y0 + (p.y - p.y0) * k); return true; }
      const p = s.fly, k = p.go ? Math.max(0, (v.fly - 0.3) / 0.7) : 0;
      api.teleport(p.x0 + (p.x - p.x0) * k, p.y0 + (p.y - p.y0) * k);
      return true;
    }
    if (s.fly) { // (stopped in the air: back into the nearest water)
      const w = wetAt(a, s, f.x, f.y) ? f : waterNear(ctx, s, f.x, f.y) || { x: s.fly.x0, y: s.fly.y0 };
      s.mode = "swim"; s.fly = v.fly = null; f.under = false; api.teleport(w.x, w.y); v.splash = { x: f.x, y: f.y, at: T };
    }
    Object.assign(v, parts(ctx, s, h));
    if (s.washed.some((q) => T > q.until) && !s.next) { s.washed = s.washed.filter((q) => T <= q.until); pour(ctx, s, 0.8); }
    if (!s.isle && !s.act2 && f.hp <= f.max * TIDE.half && !pending(a, f) && !f.act && !api.shielded()) {
      const at = s.mid, w = f.home, cx = w.x + Math.cos(at.ang) * TIDE.out2, cy = w.y + Math.sin(at.ang) * TIDE.out2;
      s.act2 = true; s.bars = barsIn(ctx, cx, cy); s.mid = { ...at, cx, cy };
      s.base = new Set([...s.base, ...oval(a, w, cx, cy, TIDE.rx2, TIDE.ry2, s.bars)]);
      for (const b of s.bars) for (const i of oval(a, w, b.x, b.y, b.r, b.r)) s.base.delete(i); // (a bar may stand where the first water was)
      pour(ctx, s, TIDE.comes);
      f.nextAt = Math.max(f.nextAt, T + TIDE.comes + 0.8); // (nothing is said: the foam runs up the sand all round, and it keeps still till the water is in)
    }
    return false;
  },
};
export const TIDE_HURT = {
  lev(ctx) {
    const { f } = ctx, s = mem(f);
    if (!(ctx.dmg > 0)) return;
    const wet = s.isle ? ISLE.wet : TIDE.wet; // (round the island it is seldom up: each blow counts for more)
    if (ctx.burn) ctx.dmg *= s.mode === "dry" ? TIDE.dry : wet;
    else if (s.mode === "dry" || (s.mode === "back" && !s.soft)) { ctx.dmg *= Math.min(TIDE.most, TIDE.dry + TIDE.more * s.hits); s.hits++; show(f).roll = s.hits; }
    else ctx.dmg *= wet;
    if (f.hp <= ctx.dmg) letGo(ctx);
  },
};
