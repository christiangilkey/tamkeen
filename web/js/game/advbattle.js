// One Adventure area, played (prototype "adventure"; game/ADVENTURE-PLAN.md sections 3, 6 and 7). No screen code: the
// battle screen draws view(a) through adventure-ui.js's `net`, as it draws a raid through raidlive.js.
//
// How it is built, in plain words (the plan's advbattle.js, "the trick from crowdbattle.js, the other way round"): the
// player's team has an ordinary live battle (livebattle.js, exactly as every other battle), its creature against a
// stand-in. The whole area is that battle's arena. Foes walk about the map on their own; the one nearest the player's
// creature (once it is close) is "engaged": the stand-in is put where it is, and whatever the player's moves take off
// the stand-in comes off that foe. So walking, moves, aiming, held moves and the questions on each move are the tuned
// ones, unchanged. Foes attack only with their own moves (advfoes.js): a danger zone on the ground first, then it lands
// on whoever is still inside, as raid bosses do.
//
// Real flashcards (the plan, section 7): a satchel asks 1 and the Waystone 5. While the cards are open an energy shield
// is up: nothing can hurt the player's creatures, foes hold their attacks and keep off, and the fog clock stops. When the
// cards close the shield pops, and for one second more nothing can hurt them either.
//
//   const a = newArea({ area: "willow", team, cards, ask, rand, seed, level, run })
//   input(a, cmd)  answer(a, choice)  step(a, dt) -> events  view(a)  result(a)
//   nearThing(a)  openSeal(a, thing) -> {ok, why}  sealAnswer(a, answer) -> events  closeSeal(a)

import * as LB from "./livebattle.js";
import * as battlemap from "./battlemap.js";
import { matchup } from "./data.js";
import { inside, HIT_UP, WAVE_S, SHOW_S } from "./crowdbattle.js";
import { bossMove } from "./raid.js";
import { AREA_FOES, FOES, GUARDIANS, foeCost, foeMove, makingShare } from "./advfoes.js";
import * as A from "./adventure.js";

export const FOE_HIT = 0.42;       // a foe move's power times this, times its attack over the creature's defence (tune by sim)
export const MAX_FOES = 8;         // foes on the map at once (phones: the plan, 6.2)
export const START_FOES = 7;
export const AGGRO = 170;          // px: a foe notices the player's creature this close
export const LEASH = 430;          // ...and gives up past this
export const ENGAGE = 230;         // px: the nearest foe this close is the one the player's moves aim at
export const KEEP_OFF = 64;        // px: while the shield is up, foes keep this far away
export const RIPPLE_S = 0.3;       // a hit landing on the shield: its ripple is drawn this long
export const POP_S = 1;            // after the cards close: this long more with nothing able to hurt
export const SLIDE_S = 0.25;       // a rolling or leaping foe is drawn travelling to where its move put it
export const HURT_S = 0.3;         // a hit foe flinches this long (its hurt strip plays across it)
export const LEAVE_S = 1.2;        // a beaten foe's last moment on the map
export const SECRET_NEAR = 70;     // px: coming this close to a closed secret, the player is told who guards it
/** Each area's secrets (ADVENTURE-PLAN 7.1; prototype, kept as data so they change easily once the owner settles 7.1
 * and W6). A secret stands somewhere quiet, guarded by `guards` of the area's own `guard` foes; beating them all opens it.
 *   tunnel  a bramble tunnel hiding a satchel: the brambles wither and the satchel (letters and a real card, as any) is
 *           there to open. Nothing else behind it yet (W6: story pages, waits for the owner).
 *   fairy   a moss ring kept by a Puffcap: once it is beaten the ring glows and heals the player's creature standing in it,
 *           `heal` of its health a second. No coins, nothing that skips a real card (the reward rules).
 *   falls   the cave behind the great falls (the map's landmark, battlemap's great_falls; no guards): walking into the
 *           curtain finds it, the water parts on the cave mouth and a satchel waits there. Nothing else inside yet
 *           (WORLD-BIBLE: the Si'lat's cracked jars, waiting for their art and the owner). */
export const SECRETS = {
  willow: [
    { kind: "tunnel", guard: "thornhog", guards: 2, r: 0 },
    { kind: "fairy", guard: "puffcap", guards: 1, r: 22, heal: 0.04 },
    { kind: "falls", guards: 0 },
  ],
};
export const PICKUP_R = 18;         // px: letters this close are picked up
export const ROCK_S = 0.6;         // a footbridge rocks this long after something lands by it
export const TIP_S = 0.5;          // ...and a big lily pad tips this long (the current has you again while it does)
/** Each area's crossings (plan 6.6, the Lily leaper's mark on Willow falls): plank footbridges over the river
 * (`bridges`) and over the mill race (`race`), and a row of big lily pads on the current (`pads`). On one the current
 * carries nobody; something landing by it rocks a bridge or tips a pad. */
export const CROSSINGS = { willow: { bridges: 2, logs: 1, race: 1, pads: 1 } };
/** Each area's marks left by its foes (plan 6.6), as data: an Inkling's ink trail leading to one satchel (`trails`,
 * the Collector's cache); Page wisps' paper nests in the willows (`nests`), with the pages their darts pinned to the
 * trunks: stand under one a moment and it shakes down, dropping `nestLetters` worth of loose letters (fog-scaled, as
 * a foe's); logs floating down the river (one every `logEvery` seconds, `logsMax` at once), knocking whoever they meet
 * (foes too) for `logHit` of their health; never through the shield, nor anyone on a footbridge.
 * Tuned by tools/game_sim/adventure-sim.mjs (30 runs x 3 min): a nest is worth one local foe (8, as a Thornhog or a
 * Lily leaper), so hunting nests earns 22-30 letters a minute at best against fighting's 90. Logs (again 2026-12-11,
 * once the river left the great falls' pool, so it runs shorter): a knock of 4%, one every 7-11 s, so a creature that
 * never dodges and lives in the river loses 5.3% a minute (fighting: 9-10%), 8.6% at worst in 10 s, never fainting;
 * a fighter loses 0.4% a minute to logs. Simulate again after any change. */
export const MARKS = { willow: { trails: 1, nests: 3, nestLetters: 8, logEvery: [7, 11], logsMax: 3, logHit: 0.04 } };
export const NEST_STILL = 0.6;     // s standing under a nest before it shakes...
export const NEST_SHAKE = 0.6;     // ...and this long shaking before it falls
export const MAGNET_R = 56;        // ...and letters this close drift toward the creature
export const TOUCH_R = 30;         // px: a satchel or the Waystone this close can be used
export const SATCHELS = 4;
export const DIZZY_S = 2;
export const BIG = 1e6;            // the stand-in's health: it never faints; the foes' own health is kept here
const MAX_ZONES = 40;
const AREAS = { willow: { name: "Willow falls", theme: "willow", cols: 84, rows: 50 } };
export const AREA_IDS = Object.keys(AREAS);
export const areaName = (id) => (AREAS[id] || AREAS.willow).name;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
const unit = (dx, dy) => { const d = Math.hypot(dx, dy); return d > 1e-9 ? { x: dx / d, y: dy / d } : { x: 1, y: 0 }; };

// ---------- starting ----------
/**
 *   area   the area's id (phase 1: "willow")
 *   team   the player's fighters (battle.js fighters()); cards: their saved cards (creatures grow with known words)
 *   ask    the battle's own question for each move (rules.pickQuestion), as in every live battle
 *   run    what the run carries into this area: {items: {id: copies}, letters, minutes, cleared, beaten: {kind: n}}
 *   level  1 Breeze, 2 Rain, 3 Storm
 */
export function newArea({ area = "willow", team = [], cards = 0, v2 = false, ask = null, rand = Math.random, seed = (Math.random() * 2 ** 32) >>> 0,
  level = 1, run = null, ground = battlemap, map = null, auto = false } = {}) {
  const info = AREAS[area] || AREAS.willow;
  const arena = map || ground.generateMap(seed >>> 0, { theme: info.theme, cols: info.cols, rows: info.rows });
  const shared = { ...arena, tiles: arena.tiles.slice(), under: Array.isArray(arena.under) ? arena.under.slice() : arena.under };
  const inst = LB.newLiveBattle({
    mine: team, theirs: [standIn()], map: shared, mode: "adventure", wordMode: "alltime", cards: { me: cards || 0 }, ask, rand, ground,
    remote: true, race: false, walkQuiz: true, aim: true, aimMoment: !auto, v2: !!v2, auto,
  });
  inst.map = shared;
  // hint cards on the ground, as in a wild battle (a remote rival turns them off; Adventure has none)
  inst.nextHint = LB.HINT_FIRST[0] + inst.hintRand() * (LB.HINT_FIRST[1] - LB.HINT_FIRST[0]);
  const proxy = inst.theirs[0];
  proxy.noGround = true;
  const a = {
    area, name: info.name, map: shared, width: inst.width, height: inst.height, rand, ground, inst, time: 0, level: clamp(Math.floor(level) || 1, 1, 3),
    run: { items: {}, letters: 0, minutes: 0, cleared: 0, beaten: {}, cards: 0, ...(run || {}) },
    foes: [], zones: [], drops: [], rings: [], puddles: [], brambles: [], things: [], seq: 0, points: 0, fired: [], events: [],
    engaged: null, seal: null, popUntil: 0, over: false, won: null, phase: "explore", guardian: null, lastHurt: -99, stillFor: 0,
    shell: null, hintAt: inst.nextHint, base: inst.mine.map((f) => ({ atk: f.atk, def: f.def, max: f.max, spd: f.spd })), auto,
  };
  a.park = parkSpot(a);
  placeThings(a);
  placeCrossings(a);
  placeMarks(a);
  placeSecrets(a);
  for (let i = a.foes.length; i < START_FOES; i++) spawn(a, pickFoe(a, true), true); // (the secrets' guards count among the first foes)

  applyItems(a);
  return a;
}

/** The stand-in in the player's battle: never moves by itself, never attacks, never faints (its health is huge). */
function standIn() {
  return { name: "", type: "grove", max: BIG, hp: BIG, atk: 16, def: 14, spd: 18, moves: ["tackle"], look: { species: null } };
}
const me = (a) => LB.current(a.inst, "me");
const fog = (a) => A.fogOf(a.run.minutes, a.level, a.run.cleared);
const walker = (type) => ({ type, species: null });
const shielded = (a) => !!a.seal || a.inst.time < a.popUntil;

/** Where the stand-in waits when no foe is near: the corner of the map furthest from the player's start. */
function parkSpot(a) {
  const s = a.inst.starts.me;
  const corners = [[24, 24], [a.width - 24, 24], [24, a.height - 24], [a.width - 24, a.height - 24]].map(([x, y]) => ({ x, y }));
  corners.sort((p, q) => dist(q, s) - dist(p, s));
  return corners[0];
}

/** A spot on the map someone can walk to from the start: `near` it if given, else somewhere at random between `min`
 * and `max` px from the player's start. */
function spotAt(a, near = null, { min = 0, max = 1e9, type = "grove", tries = 30 } = {}) {
  const from = a.inst.starts.me;
  for (let k = 0; k < tries; k++) {
    const p = near || { x: 24 + a.rand() * (a.width - 48), y: 24 + a.rand() * (a.height - 48) };
    const s = a.ground.safeSpotNear ? a.ground.safeSpotNear(a.map, p.x, p.y, walker(type), { from }) : p;
    if (!s) continue;
    const d = dist(s, from);
    if (d >= min && d <= max) return s;
    if (near) return s;
  }
  return null;
}

/** The Waystone (far from the start) and the satchels, spread out. */
function placeThings(a) {
  const way = spotAt(a, a.inst.starts.foe) || spotAt(a, null, { min: 600 }) || { x: a.width - 40, y: a.height / 2 };
  a.things.push({ id: ++a.seq, kind: "waystone", x: way.x, y: way.y, need: A.WAYSTONE_CARDS, got: 0, awake: false });
  for (let i = 0; i < SATCHELS; i++) {
    let s = null;
    for (let k = 0; k < 12 && !s; k++) {
      const p = spotAt(a, null, { min: 180 });
      if (p && a.things.every((t) => dist(t, p) > 220)) s = p;
    }
    if (s) a.things.push({ id: ++a.seq, kind: "satchel", x: s.x, y: s.y, open: false });
  }
}

/** The footbridges and lily pads (CROSSINGS): bridges across the river's current where it runs in one band, away from
 * the falls pool and the race and from each other; a bridge north to south across the race; a row of pads elsewhere. */
function placeCrossings(a) {
  a.crossings = [];
  const want = CROSSINGS[a.area];
  const { cols, rows, tiles } = a.map;
  if (!want || !cols || !tiles) return;
  const T = battlemap.TILE;
  const at = (x, y) => (x >= 0 && y >= 0 && x < cols && y < rows ? tiles[y * cols + x] : null);
  const rowHas = (y, id) => { for (let x = 0; x < cols; x++) if (at(x, y) === id) return true; return false; };
  const race = []; const pool = [];
  for (let y = 0; y < rows; y++) { if (rowHas(y, "current_e")) race.push(y); if (rowHas(y, "falls_pool")) pool.push(y); }
  const used = [];
  const farFrom = (y, list, d) => list.every((r) => Math.abs(r - y) >= d);
  const band = (y) => { // the river's current in row y, if it runs in one band of 1-3 tiles
    const xs = []; for (let x = 0; x < cols; x++) if (at(x, y) === "current_s") xs.push(x);
    return xs.length && xs.length <= 3 && xs[xs.length - 1] - xs[0] === xs.length - 1 ? xs : null;
  };
  const rowsOk = [];
  for (let y = 1; y < rows - 1; y++) if (band(y) && farFrom(y, race, 3) && farFrom(y, pool, 3)) rowsOk.push(y);
  const pick = (gap) => {
    const free = rowsOk.filter((y) => farFrom(y, used, gap));
    if (!free.length) return null;
    const y = free[Math.floor(a.rand() * free.length)];
    used.push(y);
    return y;
  };
  for (let k = 0; k < want.bridges; k++) {
    const y = pick(8); if (y == null) break;
    const xs = band(y), cx = ((xs[0] + xs[xs.length - 1] + 1) / 2) * T;
    a.crossings.push({ id: ++a.seq, kind: "bridge", x: cx, y: (y + 0.5) * T, w: 48, h: 16, rockUntil: 0 });
  }
  for (let k = 0; k < (want.logs || 0); k++) { // a fallen log across the river (64 px: it reaches further than a footbridge)
    const y = pick(8); if (y == null) break;
    const xs = band(y), cx = ((xs[0] + xs[xs.length - 1] + 1) / 2) * T;
    a.crossings.push({ id: ++a.seq, kind: "log", x: cx, y: (y + 0.5) * T, w: 64, h: 16, rockUntil: 0 });
  }
  for (let k = 0; k < want.pads; k++) {
    const y = pick(5); if (y == null) break;
    for (const x of band(y)) a.crossings.push({ id: ++a.seq, kind: "pad", x: (x + 0.5) * T, y: (y + 0.5) * T, w: 20, h: 14, tipUntil: 0, tip: 0 });
  }
  if (want.race && race.length) {
    const y = race[0], spots = [];
    const river = [];
    for (let yy = Math.max(0, y - 2); yy <= Math.min(rows - 1, y + 2); yy++) for (let x = 0; x < cols; x++) if (battlemap.WATERY.has(at(x, yy)) && at(x, yy) !== "current_e") river.push(x);
    for (let x = 1; x < cols - 1; x++) {
      const land = (yy) => { const t = battlemap.TERRAIN[at(x, yy)]; return t && t.walk && !battlemap.WATERY.has(t.id); };
      const wheel = (a.map.props || []).some((p) => p.id === "water_wheel" && p.y === y && x >= p.x - 3 && x <= p.x + p.w + 2); // (not by the water wheel)
      if (at(x, y) === "current_e" && land(y - 1) && land(y + 1) && !wheel && river.every((r) => Math.abs(r - x) >= 4)) spots.push(x);
    }
    if (spots.length) {
      const x = spots[Math.floor(a.rand() * spots.length)];
      a.crossings.push({ id: ++a.seq, kind: "bridge_v", x: (x + 0.5) * T, y: (y + 0.5) * T, w: 16, h: 48, rockUntil: 0 });
    }
  }
}
/** The foes' marks (MARKS): the ink trail to a satchel, the paper nests in the willows. */
function placeMarks(a) {
  a.trails = []; a.nests = []; a.logs = []; a.nextLog = 0; a.nestTold = false;
  const want = MARKS[a.area];
  if (!want) return;
  const T = battlemap.TILE;
  const land = (x, y) => { const t = a.ground.terrainAt ? a.ground.terrainAt(a.map, x, y) : null; return !t || (t.walk && !battlemap.WATERY.has(t.id)); };
  const satchels = a.things.filter((t) => t.kind === "satchel" && !t.hidden);
  for (let k = 0; k < want.trails && k < satchels.length; k++) {
    const s = satchels[k];
    const drips = (from) => { // every 20 px along a wobbling line to the satchel, only on dry ground
      const out = [], n = Math.floor(dist(from, s) / 20), ux = (s.x - from.x) / dist(from, s), uy = (s.y - from.y) / dist(from, s);
      for (let i = 0; i < n; i++) {
        const k2 = i / n, wob = Math.sin(k2 * Math.PI * 3 + s.id) * 18 * (1 - k2);
        const x = from.x + (s.x - from.x) * k2 - uy * wob, y = from.y + (s.y - from.y) * k2 + ux * wob;
        if (land(x, y)) out.push({ x: Math.round(x), y: Math.round(y), v: Math.floor(a.rand() * 4) });
      }
      return out;
    };
    let best = [];
    for (let i = 0; i < 12; i++) { // the longest dry trail of a few tries (a river would cut it short)
      const ang = a.rand() * Math.PI * 2, r = 260 + a.rand() * 160;
      const p = { x: clamp(s.x + Math.cos(ang) * r, 24, a.width - 24), y: clamp(s.y + Math.sin(ang) * r, 24, a.height - 24) };
      if (!land(p.x, p.y)) continue;
      const d = drips(p);
      if (d.length > best.length) best = d;
    }
    if (!best.length) continue;
    a.trails.push(...best);
    a.trails.push({ x: Math.round(s.x), y: Math.round(s.y) + 2, v: 4, end: s.id }); // (the end blot, under the satchel)
  }
  const from = a.inst.starts.me;
  const trees = (a.map.props || []).filter((p) => { const info = battlemap.PROPS[p.id]; return info && info.kind === "tree" && info.size[0] === 48 && info.size[1] === 64; })
    .map((p) => ({ x: (p.x + p.w / 2) * T, y: (p.y + 1) * T }))
    .filter((p) => dist(p, from) > 220);
  for (let k = 0; k < want.nests && trees.length; k++) {
    const i = Math.floor(a.rand() * trees.length), p = trees.splice(i, 1)[0];
    if (a.nests.some((q) => dist(q, p) < 240)) { k--; continue; }
    const pages = Array.from({ length: 1 + Math.floor(a.rand() * 2) }, (_, j) => ({ dx: j ? 3 : -5, dy: j ? -6 : 0, v: Math.floor(a.rand() * 3) }));
    a.nests.push({ id: ++a.seq, x: p.x, y: p.y, state: "still", until: 0, pages });
  }
}
/** The marks over time: a paper nest shakes down under a creature standing still below it; logs float and knock. */
function marksTick(a, h, events) {
  const want = MARKS[a.area];
  if (!want) return;
  const m = me(a), time = a.inst.time;
  for (const n of a.nests) {
    const under = m && !m.fainted && Math.hypot(m.x - n.x, m.y - (n.y + 6)) < 24;
    if (n.state === "still" && m && !a.nestTold && Math.hypot(m.x - n.x, m.y - n.y) < 70) { a.nestTold = true; events.push({ kind: "nest-near", nest: n.id }); }
    if (n.state === "still" && under && a.stillFor >= NEST_STILL) { n.state = "shaking"; n.until = time + NEST_SHAKE; }
    else if (n.state === "shaking" && time >= n.until) {
      n.state = "fallen";
      const total = A.lettersFor(want.nestLetters, fog(a)), bits = 3;
      for (let i = 0; i < bits; i++) a.drops.push({ id: ++a.seq, kind: "letters", n: Math.round(total / bits), x: n.x + 10 + (i - 1) * 9, y: n.y + 8 + (i % 2) * 5, t: 0, shape: Math.floor(a.rand() * 6) });
      events.push({ kind: "nest", nest: n.id, x: n.x, y: n.y, letters: total });
    }
  }
  // logs: spawned at the river's first current row, carried by the current until it ends
  if (!a.nextLog) a.nextLog = time + want.logEvery[0] * a.rand();
  if (time >= a.nextLog && a.logs.length < want.logsMax) {
    a.nextLog = time + want.logEvery[0] + a.rand() * (want.logEvery[1] - want.logEvery[0]);
    const { cols, rows, tiles } = a.map;
    for (let y = 0; y < rows && cols; y++) {
      const xs = []; for (let x = 0; x < cols; x++) if (tiles[y * cols + x] === "current_s") xs.push(x);
      if (xs.length) { const x = xs[Math.floor(a.rand() * xs.length)]; a.logs.push({ id: ++a.seq, x: (x + 0.5) * battlemap.TILE, y: (y + 0.5) * battlemap.TILE, hit: [] }); break; }
    }
  }
  for (const g of a.logs) {
    const t = a.ground.terrainAt ? a.ground.terrainAt(a.map, g.x, g.y) : null;
    if (!t || !t.flow) { g.gone = true; continue; }
    g.x += t.flow[0] * h; g.y += t.flow[1] * h;
    const hits = (p) => Math.abs(p.x - g.x) < 18 && Math.abs(p.y - g.y) < 10;
    if (m && !m.fainted && !g.hit.includes("me") && !m.steady && hits(m)) {
      g.hit.push("me");
      if (!shielded(a) && !(m.grace > 0)) events.push(...LB.hurtFrom(a.inst, "me", m.max * want.logHit, { move: "log", dir: { x: m.x < g.x ? -1 : 1, y: 0.4 } }).map((e) => ({ ...e, log: g.id })));
    }
    for (const f of a.foes) if (!f.fly && !f.leave && !f.guardian && !g.hit.includes(f.id) && !steadyAt(a, f.x, f.y) && hits(f)) { g.hit.push(f.id); hurtFoe(a, f, f.max * want.logHit, events); }
  }
  a.logs = a.logs.filter((g) => !g.gone && g.y < a.height + 16);
}

/** Whether feet at (x, y) stand on a crossing that holds them (a bridge; a pad that isn't tipping). */
function steadyAt(a, x, y) {
  for (const c of a.crossings || []) {
    if (c.kind === "pad" && a.inst.time < c.tipUntil) continue;
    if (Math.abs(x - c.x) <= c.w / 2 && Math.abs(y - c.y) <= c.h / 2 + 2) return true;
  }
  return false;
}

/** The area's secrets (SECRETS), each away from the start and the other things, with its guards beside it. */
function placeSecrets(a) {
  const quiet = (p) => { // on plain ground, not in the water
    const t = a.ground.terrainAt ? a.ground.terrainAt(a.map, p.x, p.y) : null;
    return !t || !battlemap.WATERY.has(t.id);
  };
  for (const s of SECRETS[a.area] || []) {
    if (s.kind === "falls") { // (at the landmark itself: the curtain is the way in, the satchel at its foot)
      const p = (a.map.props || []).find((q) => q.id === "great_falls");
      if (!p) continue;
      const T = battlemap.TILE, t = { id: ++a.seq, kind: "falls", x: (p.x + 3) * T, y: p.y * T - 6, open: false, told: false, at: [p.x, p.y] };
      a.things.push(t, { id: ++a.seq, kind: "satchel", x: (p.x + 3) * T, y: p.y * T + 13, open: false, hidden: true, in: t.id });
      continue;
    }
    let at = null;
    for (let k = 0; k < 16 && !at; k++) {
      const p = spotAt(a, null, { min: 320 });
      if (p && quiet(p) && a.things.every((t) => dist(t, p) > 200)) at = p;
    }
    if (!at) continue;
    const t = { id: ++a.seq, kind: s.kind, x: at.x, y: at.y, open: false, r: s.r, heal: s.heal || 0, told: false };
    a.things.push(t);
    if (s.kind === "tunnel") a.things.push({ id: ++a.seq, kind: "satchel", x: at.x, y: at.y + 1, open: false, hidden: true, in: t.id });
    for (let g = 0; g < s.guards; g++) {
      const ang = (g / s.guards) * Math.PI * 2 + a.rand(), d = 34 + a.rand() * 16;
      const p = spotAt(a, { x: at.x + Math.cos(ang) * d, y: at.y + Math.sin(ang) * d }, { type: FOES[s.guard] ? FOES[s.guard].element : "grove" });
      const f = p && spawn(a, s.guard, true, p);
      if (f) f.guard = t.id;
    }
  }
}
/** Behind the great falls: the curtain parts on the cave (its second picture) and the satchel there shows. */
function openFalls(a, t, events) {
  t.open = true;
  const p = (a.map.props || []).find((q) => q.id === "great_falls" && q.x === t.at[0] && q.y === t.at[1]);
  if (p) p.alt = true;
  for (const s of a.things) if (s.in === t.id) s.hidden = false;
  events.push({ kind: "secret", what: t.kind, thing: t.id, x: t.x, y: t.y });
}
/** Beating a secret's last guard opens it. */
function guardDown(a, f, events) {
  const t = a.things.find((x) => x.id === f.guard);
  if (!t || t.open || a.foes.some((o) => o.guard === t.id && o !== f && !o.leave)) return;
  t.open = true;
  for (const s of a.things) if (s.in === t.id) s.hidden = false;
  events.push({ kind: "secret", what: t.kind, thing: t.id, x: t.x, y: t.y });
}

// ---------- foes ----------
/** The foe director's next pick: the area's locals, and the Collector's makings more often as the fog thickens. */
function pickFoe(a, first = false) {
  const pool = AREA_FOES[a.area] || AREA_FOES.willow;
  const list = a.rand() < (first ? 0.2 : makingShare(fog(a))) ? pool.makings : pool.locals;
  return list[Math.floor(a.rand() * list.length)];
}
function spawn(a, kind, start = false, place = null) {
  const info = FOES[kind];
  if (!info) return null;
  const at = place || (start ? spotAt(a, null, { min: 300, type: info.element }) : outOfView(a, info.element));
  if (!at) return null;
  const k = A.foeScale(fog(a));
  const f = {
    id: ++a.seq, kind, x: at.x, y: at.y, home: { x: at.x, y: at.y }, max: Math.round(info.hp * k), hp: Math.round(info.hp * k), atk: info.atk * k, def: info.def,
    type: info.element, state: "wander", path: null, replan: 0, wanderTo: null, wanderAt: 0, nextAt: 0.8 + a.rand() * 1.5, act: null, face: -1, hurt: 0,
    dizzy: 0, leave: 0, burn: null, level: A.foeLevel(fog(a)), fly: !!info.fly,
  };
  a.foes.push(f);
  return f;
}
/** Where a new foe comes in: walkable, 260-520 px from the player's creature (off the screen on a phone). */
function outOfView(a, type) {
  const m = me(a);
  for (let k = 0; k < 16; k++) {
    const ang = a.rand() * Math.PI * 2, r = 260 + a.rand() * 260;
    const p = { x: clamp(m.x + Math.cos(ang) * r, 24, a.width - 24), y: clamp(m.y + Math.sin(ang) * r, 24, a.height - 24) };
    const s = a.ground.safeSpotNear ? a.ground.safeSpotNear(a.map, p.x, p.y, walker(type), { from: { x: m.x, y: m.y } }) : p;
    if (s && dist(s, m) > 240) return s;
  }
  return null;
}
const statsOf = (f) => (f.guardian ? GUARDIANS[f.guardian] : FOES[f.kind]);
const moveOf = (id) => foeMove(id) || bossMove(id);

/** A foe walks toward a point at its own pace, sliding along what stops it (fliers float over everything). */
function walkTo(a, f, to, h, share = 1) {
  const info = statsOf(f);
  const top = LB.speedOf(info.spd) * (info.speed || 0.7) * share * h;
  const d = dist(f, to);
  if (d < 1) return true;
  const u = unit(to.x - f.x, to.y - f.y), s = Math.min(top, d);
  const tryAt = (x, y) => f.fly ? x > 8 && y > 8 && x < a.width - 8 && y < a.height - 8 : a.ground.canStand(a.map, x, y, walker(f.type));
  if (tryAt(f.x + u.x * s, f.y + u.y * s)) { f.x += u.x * s; f.y += u.y * s; }
  else if (tryAt(f.x + u.x * s, f.y)) f.x += u.x * s;
  else if (tryAt(f.x, f.y + u.y * s)) f.y += u.y * s;
  if (Math.abs(u.x) > 0.2) f.face = u.x < 0 ? -1 : 1;
  return d <= top;
}
function followPath(a, f, goal, h, share = 1) {
  f.replan -= h;
  if (f.fly) return walkTo(a, f, goal, h, share);
  if (f.replan <= 0 || !f.path) {
    f.replan = 0.8 + a.rand() * 0.4;
    f.path = a.ground.findPath ? a.ground.findPath(a.map, { x: f.x, y: f.y }, goal, walker(f.type)) : [goal];
  }
  if (!f.path || !f.path.length) return walkTo(a, f, goal, h, share);
  if (walkTo(a, f, f.path[0], h, share)) f.path.shift();
  return false;
}

/** A river current under a foe carries it as it carries the team (battlemap.js TERRAIN `flow`, livebattle.js flowFor):
 * Tide foes half as far, flyers not at all, and only onto ground it can stand on. */
function carry(a, f, h) {
  if (f.fly || !a.ground.terrainAt || steadyAt(a, f.x, f.y)) return;
  const t = a.ground.terrainAt(a.map, f.x, f.y);
  if (!t || !t.flow) return;
  const k = f.type === "tide" ? 0.5 : 1;
  const x = f.x + t.flow[0] * k * h, y = f.y + t.flow[1] * k * h;
  if (a.ground.canStand(a.map, x, y, walker(f.type))) { f.x = x; f.y = y; }
}

function foeThink(a, f, h, events) {
  const info = statsOf(f);
  if (f.hurt > 0) f.hurt = Math.max(0, f.hurt - h);
  if (f.slide && (f.slide.t += h) >= SLIDE_S) f.slide = null;
  if (f.burn) { // the Tinder pouch's fire
    if (a.inst.time >= f.burn.until) f.burn = null;
    else hurtFoe(a, f, f.burn.dps * h, events, { burn: true });
  }
  if (f.leave > 0) { // beaten: a local runs home, a making comes apart
    f.leave += h;
    const m = me(a);
    if (!FOES[f.kind] || FOES[f.kind].family !== "making") walkTo(a, f, { x: f.x + (f.x - m.x), y: f.y + (f.y - m.y) }, h, 1.2);
    return;
  }
  carry(a, f, h); // (whatever it is doing: lure one into the river and it drifts off while it aims)
  if (f.act) { // an attack being made: it stands still until it lands
    f.act.t += h;
    if (f.act.t >= f.act.dur) f.act = null;
    return;
  }
  if (f.dizzy > 0) { f.dizzy = Math.max(0, f.dizzy - h); return; }
  const m = me(a);
  const d = m && !m.fainted ? dist(f, m) : 1e9;
  if (f.state === "wander") {
    if (d < (f.guardian ? 600 : AGGRO)) { f.state = "chase"; f.path = null; return; }
    if (d > 900) return; // (far off: it waits, and costs nothing)
    if (!f.wanderTo || a.inst.time >= f.wanderAt) {
      f.wanderAt = a.inst.time + 3 + a.rand() * 3;
      const r = 20 + a.rand() * 60, ang = a.rand() * Math.PI * 2;
      f.wanderTo = { x: clamp(f.home.x + Math.cos(ang) * r, 16, a.width - 16), y: clamp(f.home.y + Math.sin(ang) * r, 16, a.height - 16) };
    }
    walkTo(a, f, f.wanderTo, h, 0.4);
    return;
  }
  // chasing
  if (d > LEASH && !f.guardian) { f.state = "wander"; f.path = null; return; }
  if (shielded(a)) { // the shield is up: it keeps off and holds its attack
    if (d < KEEP_OFF) walkTo(a, f, { x: f.x + (f.x - m.x), y: f.y + (f.y - m.y) }, h, 0.6);
    f.nextAt = Math.max(f.nextAt, a.inst.time + 0.8);
    return;
  }
  const reach = info.reach || 60, keep = info.keep || 0;
  if (keep && d < keep * 0.8) walkTo(a, f, { x: f.x + (f.x - m.x), y: f.y + (f.y - m.y) }, h, 0.7); // (it backs off to its range)
  else if (d > reach * 0.85) followPath(a, f, { x: m.x, y: m.y }, h);
  if (Math.abs(m.x - f.x) > 2) f.face = m.x < f.x ? -1 : 1;
  if (d <= reach && a.inst.time >= f.nextAt && !a.zones.some((z) => z.foe === f.id && !z.landed)) {
    const id = chooseMove(a, f, d);
    if (id) events.push(...attack(a, f, id));
  }
}

/** Which of its moves a foe uses now: its signature where it fits, else its plain hit. */
function chooseMove(a, f, d) {
  if (f.guardian) {
    const g = GUARDIANS[f.guardian];
    const rage = f.hp <= f.max * 0.5;
    const list = rage ? g.moves : g.moves.slice(0, 3);
    return list[Math.floor(a.rand() * list.length)];
  }
  const [plain, sig] = FOES[f.kind].moves;
  const sm = foeMove(sig);
  if (f.kind === "puffcap") { // it grows its ring where friends are near, else puffs spores at you
    const friends = a.foes.some((o) => o !== f && !o.leave && dist(o, f) < 90);
    return friends || a.rand() < 0.3 ? sig : plain;
  }
  if (sm && sm.zone.at === "front") return sig;
  const close = d < 56;
  if (plain === sig) return sig;
  if (close && foeMove(plain).zone.at === "front") return a.rand() < 0.6 ? plain : sig;
  if (f.kind === "lily_leaper" && d < 70) return plain;
  return sig;
}

// ---------- the danger zones ----------
/** A foe's move: its zones go down now and land after their warning. */
function attack(a, f, moveId) {
  const mv = moveOf(moveId);
  const m = me(a);
  if (!mv || !m) return [];
  const info = statsOf(f);
  f.nextAt = a.inst.time + (info.every || 3) * (0.85 + a.rand() * 0.3) + (mv.warn || 1);
  const z = mv.zone;
  const look = FOES[f.kind] ? FOES[f.kind].look : null;
  const base = { move: mv.id, element: mv.element, foe: f.id, t: 0, warn: mv.warn || 1, landed: false, hit: false, look, after: mv.after || null };
  const out = [];
  const put = (o) => { const zz = { ...base, id: ++a.seq, ...o }; out.push(zz); return zz; };
  const dir = unit(m.x - f.x, m.y - f.y);
  const lineTo = (dx, dy, len) => { // a line from the foe, cut short where a wall or a tree stops it
    let l = 0;
    while (l < len && !a.ground.blocksShot(a.map, f.x + dx * (l + 8), f.y - HIT_UP + dy * (l + 8))) l += 8;
    return { len: Math.max(16, l), blocked: l < len };
  };
  switch (z.kind) {
    case "circle": {
      const at = z.at === "self" ? { x: f.x, y: f.y - HIT_UP } : z.at === "front" ? { x: f.x + dir.x * 20, y: f.y - HIT_UP + dir.y * 20 } : { x: m.x, y: m.y - HIT_UP };
      put({ kind: "circle", x: at.x, y: at.y, r: z.r });
      break;
    }
    case "circles": {
      put({ kind: "circle", x: m.x, y: m.y - HIT_UP, r: z.r });
      for (let i = 1; i < (z.n || 3); i++) { const ang = a.rand() * Math.PI * 2, r = 50 + a.rand() * 70; put({ kind: "circle", x: clamp(m.x + Math.cos(ang) * r, 8, a.width - 8), y: clamp(m.y + Math.sin(ang) * r, 8, a.height - 8), r: z.r }); }
      break;
    }
    case "line": {
      const angles = mv.after === "fan" ? [-0.2, 0, 0.2] : [0];
      for (const da of angles) {
        const c = Math.cos(da), s = Math.sin(da), dx = dir.x * c - dir.y * s, dy = dir.x * s + dir.y * c;
        const l = lineTo(dx, dy, z.len);
        put({ kind: "line", x: f.x, y: f.y - HIT_UP, dx, dy, w: z.w, len: l.len, blocked: l.blocked });
      }
      break;
    }
    case "cone": put({ kind: "cone", x: f.x, y: f.y - HIT_UP, dx: dir.x, dy: dir.y, half: ((z.deg || 50) * Math.PI) / 360, r: z.r }); break;
    case "ring": put({ kind: "ring", x: f.x, y: f.y - HIT_UP, r0: z.r0, r1: z.r1, gap: z.gap, gapAt: Math.atan2(dir.y, dir.x) + Math.PI * (0.5 + a.rand()) }); break;
    default: put({ kind: "circle", x: m.x, y: m.y - HIT_UP, r: 20 });
  }
  if (mv.after === "heal") for (const zz of out) zz.heal = true;
  a.zones.push(...out);
  if (a.zones.length > MAX_ZONES) a.zones.splice(0, a.zones.length - MAX_ZONES);
  const longest = Math.max(...out.map((zz) => zz.warn));
  f.act = { kind: "attack", t: 0, dur: longest + 0.25, warn: longest, move: mv.id };
  f.path = null;
  return [{ kind: "foe-move", foe: f.id, move: mv.id, x: f.x, y: f.y }];
}

function zonesTick(a, h, events) {
  const m = me(a);
  for (const z of a.zones) {
    z.t += h;
    if (z.t < z.warn) continue;
    const f = a.foes.find((o) => o.id === z.foe);
    if (!z.landed) {
      z.landed = true;
      events.push({ kind: "zone", id: z.id, move: z.move, x: z.x, y: z.y });
      if (f && !f.leave) landed(a, f, z, events);
    }
    const waves = z.kind === "ring" || z.kind === "sweep";
    if (z.heal || z.hit || z.t > z.warn + (waves ? WAVE_S : 0.05)) continue;
    if (!m || m.fainted || m.air || m.under) continue;
    if (!inside(z, m, a)) continue;
    z.hit = true;
    if (f) events.push(...hitMe(a, f, z));
  }
  a.zones = a.zones.filter((z) => z.t < z.warn + (z.kind === "ring" || z.kind === "sweep" ? WAVE_S : 0) + SHOW_S);
}
/** What follows a move as it lands: the foe hops onto the spot, rolls along its line, grows its ring, blinks. */
function landed(a, f, z, events) {
  const mv = moveOf(z.move);
  if (!mv) return;
  const from = { x: f.x, y: f.y };
  if (mv.after === "hop" || mv.blink) {
    if (f.fly || a.ground.canStand(a.map, z.x, z.y + HIT_UP, walker(f.type))) { f.x = z.x; f.y = z.y + HIT_UP; }
    if (mv.puddle) a.puddles.push({ id: ++a.seq, x: z.x, y: z.y, r: 16, at: a.inst.time, until: a.inst.time + mv.puddle });
    for (const c of a.crossings) { // the landing rocks a footbridge near it and tips a pad it lands on (to the side it lands)
      const d = Math.hypot(c.x - f.x, c.y - f.y);
      if (c.kind !== "pad" && c.kind !== "log" && d < 48) c.rockUntil = a.inst.time + ROCK_S; // (a log doesn't rock)
      if (c.kind === "pad" && d < 20) { c.tipUntil = a.inst.time + TIP_S; c.tip = f.x < c.x ? -1 : 1; }
    }
  }
  if (mv.after === "roll" && z.kind === "line") {
    const x1 = z.x + z.dx * z.len, y1 = z.y + z.dy * z.len + HIT_UP;
    a.brambles.push({ id: ++a.seq, foe: f.id, x0: f.x, y0: f.y, x1, y1, until: a.inst.time + 25 });
    if (a.brambles.length > 24) a.brambles.shift();
    f.x = x1; f.y = y1;
    if (!f.fly && !a.ground.canStand(a.map, f.x, f.y, walker(f.type))) { const s = a.ground.safeSpotNear(a.map, f.x, f.y, walker(f.type)); if (s) { f.x = s.x; f.y = s.y; } }
    if (z.blocked) { f.dizzy = DIZZY_S; events.push({ kind: "dizzy", foe: f.id, x: f.x, y: f.y }); } // (it met a tree)
  }
  // The move puts it at the far end at once; the screen draws it travelling there (a roll, a leap), never a blink.
  if ((mv.after === "hop" || mv.after === "roll") && (f.x !== from.x || f.y !== from.y)) f.slide = { x0: from.x, y0: from.y, t: 0 };
  if (mv.after === "heal") a.rings.push({ id: ++a.seq, foe: f.id, x: z.x, y: z.y, r: z.r, until: a.inst.time + 8, heal: mv.heal || 8, mine: false });
}
/** A foe's move catches the player's creature (not under the shield, not just stepped in). */
function hitMe(a, f, z) {
  const m = me(a);
  if (shielded(a) || m.grace > 0) {
    if (a.seal) a.ripple = { at: a.inst.time, right: z.x > m.x }; // (the shield shows where it was struck)
    return [{ kind: "shielded", x: m.x, y: m.y }];
  }
  const mv = moveOf(z.move);
  if (a.rand() < A.amount(a.run.items, "lucky_feather")) return [{ kind: "dodged", x: m.x, y: m.y }];
  const info = statsOf(f);
  let dmg = Math.max(1, mv.power * FOE_HIT * (f.atk / Math.max(1, m.def)) * matchup(mv.element, m.type));
  if (a.inst.time - a.lastHurt > 6) dmg *= 1 - A.amount(a.run.items, "muffle_scarf");
  a.lastHurt = a.inst.time;
  if (a.shell && a.inst.time < a.shell.until && a.shell.hp > 0) { // the Tide shell's shield takes it first
    const took = Math.min(a.shell.hp, dmg);
    a.shell.hp -= took;
    dmg -= took;
    if (dmg <= 0) return [{ kind: "shielded", x: m.x, y: m.y, shell: true }];
  }
  void info;
  return LB.hurtFrom(a.inst, "me", dmg, { then: mv.then || null, move: mv.id, element: mv.element, dir: unit(m.x - z.x, m.y - z.y) })
    .map((e) => ({ ...e, foe: f.id }));
}

// ---------- the foes being hit ----------
/** A foe takes `dmg` (beaten at 0 health: letters, what it leaves, a secret it guards opened). Exported for the tests. */
export function hurtFoe(a, f, dmg, events, extra = {}) {
  if (f.leave || dmg <= 0) return;
  f.hp = Math.max(0, f.hp - dmg);
  f.hurt = HURT_S;
  if (f.hp <= 0) beaten(a, f, events);
  else if (!extra.burn) events.push({ kind: "foe-hit", foe: f.id, dmg: Math.round(dmg), x: f.x, y: f.y });
}
function beaten(a, f, events) {
  f.leave = 1e-6;
  f.act = null;
  a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed);
  const info = statsOf(f);
  const making = FOES[f.kind] && FOES[f.kind].family === "making";
  a.run.beaten[f.kind] = (a.run.beaten[f.kind] || 0) + 1; // (the guardian by its own name: "silat")
  const n = A.lettersFor(info.letters || 8, fog(a));
  const bits = Math.min(6, Math.max(2, Math.round(n / 4)));
  for (let i = 0; i < bits; i++) {
    const ang = a.rand() * Math.PI * 2, r = 6 + a.rand() * 18;
    a.drops.push({ id: ++a.seq, kind: "letters", n: Math.round(n / bits), x: f.x + Math.cos(ang) * r, y: f.y + Math.sin(ang) * r, t: 0, shape: Math.floor(a.rand() * 6) });
  }
  if (!f.guardian && a.rand() < A.amount(a.run.items, "bright_button")) a.drops.push({ id: ++a.seq, kind: "item", item: A.rollItem(a.rand), x: f.x, y: f.y + 4, t: 0 });
  // when beaten, each one leaves something in its place (the plan, 6.6 "When beaten")
  if (f.kind === "thornhog") a.brambles = a.brambles.filter((b) => b.foe !== f.id); // its brambles wither, opening the path
  if (f.kind === "puffcap") for (const r of a.rings) if (r.foe === f.id) { r.mine = true; r.until = Infinity; } // its ring now heals you
  if (f.guard) guardDown(a, f, events);
  const k = A.amount(a.run.items, "kettle");
  const m = me(a);
  if (k && m && !m.fainted) m.hp = Math.min(m.max, m.hp + m.max * k);
  if (a.engaged === f.id) a.engaged = null;
  events.push({ kind: "foe-down", foe: f.id, what: f.guardian || f.kind, making, x: f.x, y: f.y, letters: n, guardian: !!f.guardian });
  if (f.guardian) { a.phase = "cleared"; end(a, true, events); }
}

/** The foe the player's moves aim at: the one already engaged while it stays near, else the nearest within ENGAGE. */
function engage(a) {
  const m = me(a);
  const alive = a.foes.filter((f) => !f.leave);
  const cur = alive.find((f) => f.id === a.engaged);
  if (cur && m && dist(cur, m) < ENGAGE * 1.3) return cur;
  let best = null, bd = ENGAGE;
  for (const f of alive) { const d = m ? dist(f, m) : 1e9; if (d < bd) { bd = d; best = f; } }
  a.engaged = best ? best.id : null;
  return best;
}

// ---------- the player's items ----------
/** The run's items on the player's creatures (stat items: from each creature's own numbers at the area's start). */
function applyItems(a) {
  const it = a.run.items;
  a.inst.mine.forEach((f, i) => {
    const b0 = a.base[i];
    if (!b0) return;
    const max = Math.round(b0.max * (1 + A.amount(it, "thick_hide")));
    if (max > f.max) f.hp = Math.min(max, f.hp + (max - f.max));
    f.max = max;
    f.atk = b0.atk * (1 + A.amount(it, "pebble_charm"));
    f.spd = b0.spd * (1 + A.amount(it, "quick_sandals"));
    f.def = b0.def;
  });
}
export function addItem(a, id, events = []) {
  if (!A.itemById(id)) return events;
  a.run.items[id] = (a.run.items[id] || 0) + 1;
  applyItems(a);
  events.push({ kind: "item", item: id, copies: a.run.items[id] });
  return events;
}

// ---------- the player's controls ----------
export function input(a, cmd = {}) {
  if (a.over) return;
  const m = me(a);
  if (cmd.attack && (!a.engaged || !m || m.fainted)) cmd = { ...cmd, attack: null }; // (nothing near to aim at)
  LB.input(a.inst, cmd, "me");
  if (cmd.fire === true && a.inst.aiming) a.fired.push(...LB.fire(a.inst));
}
export const answer = (a, choice) => (a.over ? [] : LB.answer(a.inst, choice));
export const fire = (a) => (a.over ? [] : LB.fire(a.inst));

// ---------- satchels, the Waystone, and the real cards ----------
/** The satchel or Waystone the player's creature stands at, with what it costs now: {thing, letters, cards, can, why}. */
export function nearThing(a) {
  const m = me(a);
  if (!m || m.fainted || a.over) return null;
  let best = null;
  for (const t of a.things) {
    if (t.kind === "tunnel" || t.kind === "fairy" || t.kind === "falls" || t.hidden) continue; // (a secret is opened by beating its guards; what it hides waits)
    if (t.kind === "satchel" && t.open) continue;
    if (t.kind === "waystone" && t.awake) continue;
    const d = dist(t, m);
    if (d < TOUCH_R && (!best || d < dist(best, m))) best = t;
  }
  if (!best) return null;
  if (best.kind === "satchel") {
    const letters = A.satchelCost(fog(a));
    return { thing: best.id, kind: "satchel", letters, cards: A.SATCHEL_CARDS, can: a.run.letters >= letters, why: a.run.letters >= letters ? null : "letters" };
  }
  return { thing: best.id, kind: "waystone", letters: 0, cards: best.need - best.got, can: true, why: null };
}
/** The real cards open for a satchel or the Waystone: the shield goes up and the clock stops. */
export function openSeal(a, thingId) {
  const near = nearThing(a);
  if (!near || near.thing !== thingId) return { ok: false, why: "far" };
  if (!near.can) return { ok: false, why: near.why };
  const t = a.things.find((x) => x.id === thingId);
  a.seal = { thing: t.id, kind: t.kind, letters: near.letters, ...A.newSeal(near.cards) };
  return { ok: true };
}
/** One real card answered (review.js's onAnswer payload): returns the events (the satchel opened, the Waystone awake). */
export function sealAnswer(a, ans, now = Date.now()) {
  const s = a.seal;
  if (!s || a.over) return [];
  const t = a.things.find((x) => x.id === s.thing);
  const before = s.got;
  const full = A.sealAnswer(s, ans, now);
  const events = [];
  if (s.got > before) { a.run.cards++; if (t && t.kind === "waystone") t.got = Math.min(t.need, t.got + 1); events.push({ kind: "card", got: s.got, need: s.need }); }
  else if (!ans || !ans.redo) events.push({ kind: "card-fast" });
  if (!full || !t) return events;
  if (t.kind === "satchel") {
    if (a.run.letters < s.letters) { events.push({ kind: "card-short" }); return events; }
    a.run.letters -= s.letters;
    t.open = true;
    const id = A.rollItem(a.rand);
    events.push({ kind: "satchel", thing: t.id, item: id, x: t.x, y: t.y });
    addItem(a, id, events);
  } else {
    t.awake = true;
    a.phase = "guardian";
    events.push({ kind: "waystone", thing: t.id, x: t.x, y: t.y });
    events.push(...wakeGuardian(a, t));
  }
  return events;
}
/** The cards closed (done, or the player closed them early): the shield pops; a Waystone keeps the cards answered. */
export function closeSeal(a) {
  if (!a.seal) return [];
  a.seal = null;
  a.popUntil = a.inst.time + POP_S;
  return [{ kind: "shield-pop" }];
}
function wakeGuardian(a, t) {
  const g = GUARDIANS[a.area] || GUARDIANS.willow;
  const k = A.foeScale(fog(a));
  const at = a.ground.safeSpotNear ? a.ground.safeSpotNear(a.map, t.x + 60, t.y - 30, walker(g.element), { from: { x: t.x, y: t.y } }) : null;
  const f = {
    id: ++a.seq, kind: g.boss, guardian: a.area, boss: g.boss, x: at ? at.x : t.x, y: at ? at.y : t.y - 40, home: { x: t.x, y: t.y }, max: Math.round(g.hp * k), hp: Math.round(g.hp * k),
    atk: g.atk * k, def: g.def, type: g.element, state: "chase", path: null, replan: 0, nextAt: a.inst.time + 2.5, act: null, face: -1, hurt: 0, dizzy: 0, leave: 0, burn: null,
    level: A.foeLevel(fog(a)), fly: false,
  };
  a.foes.push(f);
  a.guardian = f.id;
  return [{ kind: "guardian", foe: f.id, boss: g.boss, x: f.x, y: f.y }];
}

// ---------- the clock ----------
export function step(a, dt) {
  const h = clamp(Number(dt) || 0, 0, 0.25);
  const events = a.fired.splice(0);
  const inst = a.inst;
  if (a.over) { LB.step(inst, h); return events; }
  a.time += h;
  if (!shielded(a)) a.run.minutes += h / 60; // (the clock stops for real cards, as the plan says)
  for (const f of a.foes) foeThink(a, f, h, events);
  zonesTick(a, h, events);
  marksTick(a, h, events);
  // the stand-in: where the engaged foe is, with its numbers (the stand-in's own health never runs out)
  const s = inst.theirs[0];
  const foe = engage(a);
  const at = foe || a.park;
  Object.assign(s, { x: at.x, y: at.y, vx: 0, vy: 0, hp: BIG, max: BIG, fainted: false, face: foe ? foe.face : -1 });
  if (foe) { s.def = foe.def * (foe.dizzy > 0 ? 0.8 : 1); s.type = foe.type; s.name = foe.guardian ? GUARDIANS[foe.guardian].name : FOES[foe.kind].name; }
  if (s.act && s.act.kind === "faint") s.act = null;
  const m0 = me(a);
  const cdBefore = m0 ? { ...m0.cd } : null;
  if (m0) m0.steady = steadyAt(a, m0.x, m0.y); // (on a footbridge the current doesn't carry it: livebattle.js)
  const ev = LB.step(inst, h);
  const taken = BIG - s.hp;
  s.hp = BIG;
  const ink = 1 + A.amount(a.run.items, "ink_drop");
  for (const e of ev) {
    if (e.kind === "end") continue;
    if (e.kind === "hit" && e.target === "foe") {
      if (!foe) continue;
      events.push({ ...e, dmg: Math.round(e.dmg * ink), x: foe.x, y: foe.y });
      if (a.rand() < A.amount(a.run.items, "tinder_pouch")) foe.burn = { until: inst.time + 3, dps: Math.max(1, me(a).atk * 0.2) };
      continue;
    }
    if (e.kind === "swap" && e.side === "me") { const sh = A.amount(a.run.items, "tide_shell"); if (sh) a.shell = { hp: me(a).max * sh, until: inst.time + 4 }; }
    events.push(e);
  }
  if (foe && taken > 0) hurtFoe(a, foe, taken * ink, events);
  const m = me(a);
  // items that work every moment: Root boots (standing still), the Cooling leaf (moves ready sooner)
  if (m && !m.fainted) {
    a.stillFor = (m.speed || 0) < 5 ? a.stillFor + h : 0;
    const rb = A.amount(a.run.items, "root_boots");
    const b0 = a.base[inst.me];
    if (b0) m.def = b0.def * (1 + (a.stillFor >= 1 ? rb : 0));
    const leaf = A.amount(a.run.items, "cooling_leaf");
    if (leaf < 1 && cdBefore) for (const id of Object.keys(m.cd)) if (m.cd[id] > 0 && m.cd[id] < (cdBefore[id] ?? Infinity)) m.cd[id] = Math.max(0, m.cd[id] - h * (1 / leaf - 1));
    for (const p of a.puddles) if (inst.time < p.until && Math.hypot(m.x - p.x, m.y - HIT_UP - p.y) < p.r + 4) m.slow = Math.max(m.slow || 0, 0.3);
    for (const r of a.rings) if (r.mine && Math.hypot(m.x - r.x, m.y - HIT_UP - r.y) < r.r) m.hp = Math.min(m.max, m.hp + m.max * 0.03 * h);
    for (const t of a.things) {
      if (t.kind === "fairy" && t.open && Math.hypot(m.x - t.x, m.y - HIT_UP - t.y) < t.r) m.hp = Math.min(m.max, m.hp + m.max * t.heal * h);
      if ((t.kind === "fairy" || t.kind === "tunnel" || t.kind === "falls") && !t.open && !t.told && dist(t, m) < SECRET_NEAR) { t.told = true; events.push({ kind: "secret-near", what: t.kind, thing: t.id }); }
      if (t.kind === "falls" && !t.open && Math.abs(m.x - t.x) <= battlemap.TILE && m.y < t.y + 6) openFalls(a, t, events); // (walked in behind the curtain)
    }
  }
  // hint cards: the Hint pouch brings the next one sooner
  if (inst.nextHint !== a.hintAt) {
    const hp = A.amount(a.run.items, "hint_pouch");
    if (hp && inst.nextHint > inst.time) inst.nextHint = inst.time + (inst.nextHint - inst.time) / (1 + hp);
    a.hintAt = inst.nextHint;
  }
  // moss rings heal the foes in them
  for (const r of a.rings) {
    if (r.mine || inst.time >= r.until) continue;
    for (const f of a.foes) if (!f.leave && f.hp < f.max && Math.hypot(f.x - r.x, f.y - HIT_UP - r.y) < r.r) f.hp = Math.min(f.max, f.hp + f.max * (r.heal / 100) * h);
  }
  a.rings = a.rings.filter((r) => inst.time < r.until);
  a.puddles = a.puddles.filter((p) => inst.time < p.until);
  a.brambles = a.brambles.filter((b) => inst.time < b.until);
  pickUp(a, h, events);
  a.foes = a.foes.filter((f) => !(f.leave && f.leave > LEAVE_S));
  director(a, h);
  if (inst.over && !inst.won && !a.over) end(a, false, events);
  return events;
}

/** Letters and items on the ground: drawn toward the creature when close, picked up on touch. */
function pickUp(a, h, events) {
  const m = me(a);
  if (!m || m.fainted) return;
  const moth = A.amount(a.run.items, "moth_jar");
  for (const d of a.drops) {
    d.t += h;
    if (d.t < 0.4) continue; // (they scatter first)
    const r = Math.hypot(m.x - d.x, m.y - d.y);
    if (r < MAGNET_R && d.kind === "letters") { const u = unit(m.x - d.x, m.y - d.y), s = Math.min(r, 160 * h); d.x += u.x * s; d.y += u.y * s; }
    if (r < PICKUP_R) {
      d.gone = true;
      if (d.kind === "letters") {
        a.run.letters += d.n;
        if (moth) m.hp = Math.min(m.max, m.hp + m.max * moth);
        events.push({ kind: "letters", n: d.n, x: d.x, y: d.y, total: a.run.letters });
      } else if (d.kind === "item") addItem(a, d.item, events);
    }
  }
  a.drops = a.drops.filter((d) => !d.gone);
}

/** The foe director (RoR2's): points every second, more as the fog thickens, spent on new foes while there is room. */
function director(a, h) {
  if (shielded(a) || a.phase !== "explore") return;
  const awake = a.foes.filter((f) => !f.leave).length;
  a.points += h * 0.9 * (1 + 0.4 * fog(a)) * (awake < 4 ? 2 : 1); // (a quiet map fills up sooner)
  if (awake >= MAX_FOES) { a.points = Math.min(a.points, 40); return; }
  const kind = a.nextKind || (a.nextKind = pickFoe(a));
  const cost = foeCost(kind);
  if (a.points < cost) return;
  if (spawn(a, kind)) { a.points -= cost; a.nextKind = null; }
}

function end(a, won, events) {
  if (a.over) return;
  a.over = true;
  a.won = won;
  a.seal = null;
  const inst = a.inst;
  inst.quiz = null;
  inst.aiming = null;
  inst.over = true;
  inst.won = won;
  a.zones = a.zones.filter((z) => z.landed);
  if (won) a.run.cleared++;
  events.push({ kind: "end", won });
}
/** The player gives up the run (the X, and "Leave the run"). */
export function quit(a) { const ev = []; end(a, false, ev); return ev; }

// ---------- what the screen draws ----------
/** Where the great falls pour into their pool (the middle of the foam, world px), for its spray; null without one. */
function fallsFoot(a) {
  if (a.fallsAt === undefined) { const p = (a.map.props || []).find((q) => q.id === "great_falls"); a.fallsAt = p ? { x: (p.x + 3) * battlemap.TILE, y: p.y * battlemap.TILE + 8 } : null; }
  return a.fallsAt;
}
/** Where fireflies drift (drawing only): round the falls pool, and in the shade under every fourth willow. */
function glowSpots(a) {
  if (a.glowAt === undefined) {
    const T = battlemap.TILE, f = fallsFoot(a), out = [];
    if (f) out.push({ x: f.x - 40, y: f.y + 30 }, { x: f.x + 30, y: f.y + 50 }, { x: f.x - 10, y: f.y + 70 });
    (a.map.props || []).filter((p) => p.id === "tree_willow").forEach((p, i) => { if (i % 4 === 0) out.push({ x: (p.x + p.w / 2) * T, y: p.y * T - 6 }); });
    a.glowAt = out;
  }
  return a.glowAt;
}
const zoneView = (z) => ({ ...z, hit: undefined, warnT: clamp(z.t / z.warn, 0, 1), waiting: z.t < 0, landed: z.t >= z.warn });
function foeView(a, f) {
  const g = f.guardian ? GUARDIANS[f.guardian] : null;
  const info = g || FOES[f.kind];
  const k = f.slide ? clamp(f.slide.t / SLIDE_S, 0, 1) : 1, e = k * (2 - k); // eased: fast, then settling
  const x = f.slide ? f.slide.x0 + (f.x - f.slide.x0) * e : f.x, y = f.slide ? f.slide.y0 + (f.y - f.slide.y0) * e : f.y;
  return { id: f.id, kind: f.kind, boss: g ? g.boss : null, name: info.name, size: info.size, x, y, hop: f.slide && moveOf(f.act && f.act.move)?.after === "hop" ? Math.round(Math.sin(k * Math.PI) * 10) : 0, face: f.face, hp: f.hp, max: f.max,
           level: f.level, engaged: f.id === a.engaged, fly: !!f.fly, dizzy: f.dizzy > 0, burning: !!f.burn, hurt: f.hurt > 0, leaving: f.leave > 0, hurtT: f.hurt > 0 ? clamp(1 - f.hurt / HURT_S, 0, 1) : 0,
           leaveT: f.leave > 0 ? clamp(f.leave / LEAVE_S, 0, 1) : 0, making: !!(FOES[f.kind] && FOES[f.kind].family === "making"),
           moving: !f.act && !f.leave && f.state === "chase", act: f.act ? { kind: f.act.kind, t: clamp(f.act.t / f.act.dur, 0, 1), warnEnd: f.act.warn ? f.act.warn / f.act.dur : 0.8, move: f.act.move } : null };
}
export function view(a) {
  const v = LB.view(a.inst);
  const foe = a.foes.find((f) => f.id === a.engaged && !f.leave);
  v.foe = foe ? { ...v.foe, hp: foe.hp, max: foe.max, x: foe.x, y: foe.y, face: foe.face, type: foe.type, fainted: false } : { ...v.foe, hp: 0, max: 1, none: true };
  v.teams.foe = foe ? [{ hp: foe.hp, max: foe.max, fainted: false }] : [];
  v.zones = a.zones.map(zoneView);
  v.allies = [];
  v.stones = [];
  const f0 = fog(a);
  const near = nearThing(a);
  const sealT = a.seal && a.things.find((t) => t.id === a.seal.thing);
  v.adv = {
    area: a.area, name: a.name, phase: a.phase, letters: a.run.letters, items: { ...a.run.items }, fog: f0, label: A.fogLabel(f0), level: A.foeLevel(f0),
    minutes: a.run.minutes, shield: !!a.seal, time: a.inst.time, falls: fallsFoot(a), glow: glowSpots(a),
    ripple: a.seal && a.ripple && a.inst.time - a.ripple.at < RIPPLE_S ? { t: clamp((a.inst.time - a.ripple.at) / RIPPLE_S, 0, 1), right: a.ripple.right } : null,
    pop: !a.seal && a.inst.time < a.popUntil ? clamp((a.popUntil - a.inst.time) / POP_S, 0, 1) : 0,
    shell: a.shell && a.inst.time < a.shell.until && a.shell.hp > 0,
    foes: a.foes.map((f) => foeView(a, f)), engaged: foe ? foe.id : null,
    things: a.things.map((t) => ({ ...t })), drops: a.drops.map((d) => ({ ...d })), rings: a.rings.map((r) => ({ ...r })), puddles: a.puddles.map((p) => ({ ...p })),
    brambles: a.brambles.map((b) => ({ ...b })), near,
    trails: a.trails || [], nests: (a.nests || []).map((n) => ({ id: n.id, x: n.x, y: n.y, state: n.state, pages: n.pages })),
    logs: (a.logs || []).map((g) => ({ id: g.id, x: g.x, y: g.y })),
    crossings: (a.crossings || []).map((c) => ({ id: c.id, kind: c.kind, x: c.x, y: c.y, rock: a.inst.time < (c.rockUntil || 0), tip: a.inst.time < (c.tipUntil || 0) ? c.tip : 0 })), seal: a.seal ? { kind: a.seal.kind, got: a.seal.got, need: a.seal.need, x: sealT ? sealT.x : 0, y: sealT ? sealT.y : 0 } : null,
    map: Math.min(2, a.run.items.trail_map || 0), holdK: 1 - A.amount(a.run.items, "whetstone"), guardian: a.guardian,
  };
  v.over = a.over;
  v.won = a.won;
  return v;
}
/** For rules.finishBattle once the run is over: mode "adventure" (no rating), won = the guardian beaten. */
export function result(a) {
  const ans = a.inst.answers || { right: 0, wrong: 0 };
  return { mode: "adventure", won: !!a.won, flawless: false, comeback: false, rival: null, right: ans.right || 0, wrong: ans.wrong || 0,
           letters: a.run.letters, items: { ...a.run.items }, beaten: { ...a.run.beaten }, cards: a.run.cards, minutes: a.run.minutes, areas: a.won ? 1 : 0 };
}
