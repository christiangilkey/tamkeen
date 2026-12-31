// THE MUMBLER, the boss that can't see you but hears everything (prototype "adv_boss_ideas"; the hub's idea, 2026-12-24).
// The Sunken dungeon was a hall of names, said over and over so that nobody was forgotten. The fog swallowed the murmur
// and became this (game/WORLD-BIBLE.md 4.7): it says every name at once and hears none of them. So the fight is about noise:
//   it hears       every attack of yours makes a sound where you made it, and that is where it goes and strikes. Walking on
//                  dry stone is quiet; a step in the flood splashes; a water gate clanks. The ripples show what it hears
//   unheard        strike from anywhere but the place it is listening to, and it never knew: the blow counts for more, and
//                  more again each time, for as long as it doesn't find you. So: strike, step away, strike. There is no
//                  moment to wait for, and no moment when it can't act. Its finding you is the only thing that ends it
//   a known sound  the same attack twice running it knows at once: it turns to it as it comes, and it does little
//   hiding         only holds it back for a moment: it mumbles a ring of words outward, and what that touches it has found
//   the chains     hang round the fight. Brush one and it rattles, loud: for a while that is all it hears
//   half beaten    its ears open wide. Now it hears your steps too, wherever you walk, so never stand still. But a chain
//                  rattled right beside those ears HURTS it, and falls: have it follow you to one
// Nothing here stuns it. No card, no jump. No screen code. Drawing: advboss-dress3.js. Today's fight: advfoes.js `dungeon`.
import { HIT_UP, answer, away, offAxe, once, pending, row, say } from "./advmini-kit.js";
import { SHOW, showing, toShow } from "./bossshows.js";

/** Every number of the fight that may still move (tools/game_sim/ideas-sim.mjs measures them). */
export const HEAR = {
  hp: 620, atk: 26, def: 22, every: 1.5,
  off: 40,                                        // this far from the place it listens to, you are unheard
  heard: 0.72, known: 0.85, unheard: 1, more: 0.2, most: 4,   // what a hit counts for: heard; of a sound it knows, from somewhere else; the first unheard one, how much more each after it, how many add up
  reach: 170, stop: 34,                           // how far off it can strike; how near it comes to the place it hears
  chains: 4, ring: 74, apart: 64, touch: 15, rattleS: 3, restS: 5, // the chains: how many, how far out, how far apart; how near you brush one; how long it is all it hears; how long till it can rattle again
  half: 0.55, lagS: 0.95, ears: 64, hurt: 0.075,   // the second half: how far behind your steps it hears; how near a chain hurts it, and how much (a share of its health)
  splashS: 0.5, clank: 170, quietS: 4.2,          // steps in the flood heard this often; a gate heard from this far; how long it bears silence before it mumbles
};
export const HEAR_MOVES = [
  row("mumbler_slam", "Blind Slam", "dusk", 50, { kind: "circle", r: 36, at: "target" }, { warn: 1.35, after: "mumbler_hears", text: "It comes down on the place where it last heard you. Don't be there any more." }),
  row("mumbler_rush", "Blind Rush", "dusk", 46, { kind: "line", w: 34, len: 160 }, { warn: 1.35, after: "mumbler_hears", text: "It throws itself along a line at the last sound it heard. Step off the line, or jump it." }),
  row("mumbler_ring", "Searching Murmur", "dusk", 30, { kind: "ring", r0: 24, r1: 150, gap: 44 }, { warn: 1.5, after: "mumbler_hears", text: "It has lost you, and a ring of words rolls out to feel for you. Jump over it, or stay far away." }),
];
export const HEAR_ROW = {
  boss: "mumbler", name: "The Mumbler", element: "dusk", hp: HEAR.hp, atk: HEAR.atk, def: HEAR.def, spd: 16, speed: 0.75, size: 96, reach: HEAR.reach, every: HEAR.every, letters: 60,
  moves: ["mumbler_slam", "mumbler_rush", "mumbler_ring"], choose: "guardian", phases: [{ at: 1, moves: ["mumbler_slam", "mumbler_rush", "mumbler_ring"] }],
  role: "hears", tick: "hears", hurt: "hears", fair: true,
};
const mem = (f) => f.adv || (f.adv = { mode: null, ear: null, chains: [], n: 0, streak: 0, heardN: 0, path: [], quiet: 0 });
const show = (f) => f.show || (f.show = { hears: "listens", ear: null, chains: [], streak: 0 });

/** It hears something at (x, y): that is where it goes now. While a chain rattles it hears nothing else. */
function sound(ctx, s, x, y, what) {
  const T = ctx.api.time;
  if (s.loud && T < s.loud.until && what !== "chain") return false;
  s.ear = { x, y, at: T, what }; s.quiet = T; 
  return true;
}
/** Is it listening somewhere else than where `p` is? (While a chain rattles: always, unless you stand under it.) */
export const unheard = (s, p) => !s.ear || Math.hypot(s.ear.x - p.x, s.ear.y - p.y) > HEAR.off;
/** The attack you have just made: was it unheard, and is it one it knows? Then its sound is where it goes. Judged once each. */
function listen(ctx, s) {
  const { a, me } = ctx, mine = a.myLast;
  if (!mine || !me || mine.n === s.heardN) return;
  s.known = mine.id === s.lastId; s.far = !s.lastId || unheard(s, me); s.free = !s.known && s.far; // (the very first comes out of nowhere)
  s.heardN = mine.n; s.lastId = mine.id;
  sound(ctx, s, me.x, me.y, "blow");
}
/** The chains, round the place where it woke: on open floor, in plain sight, none under the Waystone. */
function hang(ctx, s) {
  const { f, a, api } = ctx, w = f.home, from = api.rand() * Math.PI * 2, slab = a.things.find((t) => t.kind === "waystone");
  for (let k = 0; k < HEAR.chains; k++) for (let q = 0; q < 40; q++) {
    const g = from + (k * Math.PI * 2) / HEAR.chains + ((q % 8) - 3.5) * 0.17, r = HEAR.ring * (1 + ((q / 8) | 0) * 0.13), x = Math.round(w.x + Math.cos(g) * r * 1.15), y = Math.round(w.y + Math.sin(g) * r);
    if (!api.canStand(x, y) || !offAxe(a)(x, y) || api.blocked(w.x, w.y - HIT_UP, x, y - HIT_UP) || [0, 1, 2, 3, 4, 5, 6, 7].filter((o) => api.canStand(x + Math.cos(o * 0.785) * 22, y + Math.sin(o * 0.785) * 18)).length < 7) continue;
    if (s.chains.some((o) => away(o, { x, y }) < HEAR.apart) || (slab && Math.hypot(slab.x - x, slab.y - y) < 40)) continue;
    s.chains.push({ id: ++s.n, x, y, at: -99, state: "hangs" });
    break;
  }
}
/** The showing: the chain furthest from you rattles by itself, and for a while that is all it hears. False: none hangs far enough off. */
function rattles(ctx, s) {
  const { a, f, me, api } = ctx, T = api.time;
  if (!me || !toShow(a, s)) return false;
  const c = s.chains.filter((q) => away(q, me) > SHOW.away && api.clearAt(q.x, q.y)).sort((p, q) => away(q, me) - away(p, me))[0]; if (!c) return false;
  c.at = T; s.loud = { until: T + HEAR.rattleS }; s.shows = true;
  return sound(ctx, s, c.x, c.y, "chain");
}
/** Which way to strike, at the place it hears (never at you: it can't see you). */
function strikeAt(ctx, s, id) {
  const { a, f, api } = ctx;
  api.attack(id);
  const z = a.zones.filter((q) => q.foe === f.id && q.move === id && !q.landed).pop();
  if (!z || id === "mumbler_ring") return;
  const x = s.ear.x, y = s.ear.y - HIT_UP;
  if (z.kind === "circle") { z.x = x; z.y = y; return; }
  const u = x - z.x, v = y - z.y, n = Math.hypot(u, v); // (a little past the place, stopped by a wall like any rush)
  if (n > 4) { z.dx = u / n; z.dy = v / n; }
  let l = 0; const want = Math.min(HEAR.reach, n + 26);
  while (l < want && !api.blocked(z.x, z.y, z.x + z.dx * (l + 8), z.y + z.dy * (l + 8))) l += 8;
  z.len = Math.max(24, l); z.blocked = l < want;
}

export const HEAR_ROLES = {
  hears: { think(ctx) {
    const { a, f, api } = ctx, s = mem(f), T = api.time;
    if (!s.ear) return;
    if (Math.abs(s.ear.x - f.x) > 2) f.face = s.ear.x < f.x ? -1 : 1;
    const d = away(f, s.ear);
    if (s.shows) { s.loud = { until: Math.max(s.loud ? s.loud.until : 0, T + 0.3) }; if (api.canAttack() && !pending(a, f)) { s.shows = false; s.last = "mumbler_slam"; s.struck = 1; strikeAt(ctx, s, "mumbler_slam"); showing(a, f, s); } else if (d > HEAR.stop) api.follow({ x: s.ear.x, y: s.ear.y }, 1); return; } // (at the chain, and at nobody)
    if (d > HEAR.stop) api.follow({ x: s.ear.x, y: s.ear.y }, 1);
    if (!api.canAttack() || pending(a, f)) return;
    // after every second strike, or when it has heard nothing for a while, it mumbles to feel for you
    if (((s.struck || 0) >= 2 || T - s.quiet > HEAR.quietS) && s.last !== "mumbler_ring") { s.last = "mumbler_ring"; s.quiet = T; s.struck = 0; api.attack("mumbler_ring"); return; }
    if (d > HEAR.reach) return;
    const id = s.last === "mumbler_slam" || d > 92 ? (s.last === "mumbler_rush" ? "mumbler_slam" : "mumbler_rush") : "mumbler_slam";
    s.last = id; s.struck = (s.struck || 0) + 1;
    strikeAt(ctx, s, id);
  } },
};
export const HEAR_AFTER = {
  mumbler_hears: { landed({ f, z, api }) { mem(f).landed = { z, at: api.time }; } },
};
export const HEAR_TICK = {
  hears(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f), v = show(f), T = api.time;
    v.now = T;
    if (!s.mode) { s.mode = "one"; v.came = T; s.quiet = T; s.heardN = (a.myLast && a.myLast.n) || 0; hang(ctx, s); f.nextAt = T + 1.2; s.lookFor = T + SHOW.lookS; if (!rattles(ctx, s) && me) sound(ctx, s, me.x, me.y, "step"); }
    else if (s.mode === "one" && T < s.lookFor && !s.two && !s.shows && !s.struck && !f.act && !pending(a, f)) rattles(ctx, s); // (no chain was on the screen as it woke: the first that comes into sight)
    listen(ctx, s);
    // its rush carries it along; whoever it touched it has found
    if (s.landed && T > s.landed.at + 0.1) {
      const z = s.landed.z; s.landed = null;
      if (z.hit && me) { s.streak = 0; sound(ctx, s, me.x, me.y, "found"); v.found = T; }
      if (z.move === "mumbler_rush") { let k = Math.max(0, z.len - 14); for (; k > 12; k -= 10) { const x = z.x + z.dx * k, y = z.y + HIT_UP + z.dy * k; if (api.canStand(x, y)) { api.moveTo(x, y); break; } } }
    }
    if (me && !me.fainted) {
      s.path.push({ t: T, x: me.x, y: me.y }); while (s.path.length > 2 && s.path[1].t <= T - HEAR.lagS) s.path.shift();
      const moved = s.was ? Math.hypot(me.x - s.was.x, me.y - s.was.y) : 0; s.was = { x: me.x, y: me.y };
      if (s.two) { if (T - s.quiet > 0.12) sound(ctx, s, s.path[0].x, s.path[0].y, "step"); } // (it hears where you were a moment ago)
      else if (moved > 0.2 && T > (s.splashAt || 0)) { // a step in the flood
        const g = a.ground.terrainAt ? a.ground.terrainAt(a.map, me.x, me.y) : null;
        if (g && (g.watery || /flooded|shallows|water/.test(g.id || ""))) { s.splashAt = T + HEAR.splashS; if (sound(ctx, s, me.x, me.y, "splash")) v.splash = { x: me.x, y: me.y, at: T }; }
      }
      for (const c of s.chains) {
        if (c.state !== "hangs" || T < c.at + HEAR.restS || (!(s.pull && Math.hypot(c.x - s.pull.x, c.y - s.pull.y) < 2) && (Math.hypot(c.x - me.x, c.y - me.y) > HEAR.touch || moved < 0.2))) continue; // (`pull`: by its button, advtrickuse.js)
        c.at = T;
        if (s.two && away(c, f) <= HEAR.ears) { // right in its ears
          c.state = "falls"; v.ache = { x: c.x, y: c.y, at: T }; f.act = null; a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed); f.nextAt = Math.max(f.nextAt, T + 1);
          s.ear = { x: c.x, y: c.y, at: T, what: "chain" }; s.loud = null;
          const n = away(f, c) || 1, x = f.x + ((f.x - c.x) / n) * 26, y = f.y + ((f.y - c.y) / n) * 26; if (api.canStand(x, y)) api.moveTo(x, y);
          api.pass(f, f.max * HEAR.hurt); once(s, "toldRang", () => say(api, "The chain rang right in its ears. That hurt it!"));
        } else { s.loud = { until: T + HEAR.rattleS }; sound(ctx, s, c.x, c.y, "chain"); }
      }
      s.pull = null;
    }
    // a gate of the level clanks somewhere near
    for (const c of (a.hazard && a.hazard.cues) || []) if (c.part === "gates" && c.acted && c.id !== s.gate && Math.hypot(c.shape.x - f.x, c.shape.y - f.y) < HEAR.clank) { s.gate = c.id; if (!s.two) sound(ctx, s, c.shape.x, c.shape.y, "gate"); }
    if (!s.two && f.hp <= f.max * HEAR.half && !f.act && !pending(a, f)) { s.two = true; v.openAt = T; f.nextAt = Math.max(f.nextAt, T + 1.2); }
    for (const c of s.chains) if (c.state === "falls" && T > c.at + 0.6) c.state = "down";
    v.hears = s.two ? "ears" : "listens"; v.ear = s.ear && { ...s.ear }; v.streak = s.streak; v.off = HEAR.off; v.near = HEAR.ears; v.loud = !!(s.loud && T < s.loud.until);
    v.free = !!(me && unheard(s, me)); v.d = d; v.warns = pending(a, f);
    v.chains = s.chains.map((c) => ({ x: c.x, y: c.y, at: c.at, state: c.state, ready: c.state === "hangs" && T > c.at + HEAR.restS }));
    if (v.ache && T - v.ache.at > 0.7) v.ache = null;
    return !!(v.openAt && T - v.openAt < 0.9);
  },
};
/** The one line, once ever: after two blows it never heard, or after three it did (for whoever hasn't found it out). */
const tell = ({ a, api }, s) => once(s, "told", () => { if (!a.met.has("mumbler")) answer(a, api, "It can't see you, only hear you. Strike, then step away!", "", { taught: "mumbler" }); });
export const HEAR_HURT = {
  hears(ctx) {
    const { a, f, api } = ctx, s = mem(f), v = show(f);
    if (!(ctx.dmg > 0)) return;
    if (ctx.burn) return; // (a fire makes no sound)
    listen(ctx, s);
    const fresh = s.heardN !== s.countedN; s.countedN = s.heardN; // (a second bolt of one attack counts as the first did, and adds nothing)
    if (s.free === false) { ctx.dmg *= s.far ? HEAR.known : HEAR.heard; if (fresh) { s.streak = 0; s.caught = (s.caught || 0) + 1; } v.last = { ok: false, known: !!s.known, at: api.time }; if (s.caught >= 3) tell(ctx, s); return; }
    ctx.dmg *= HEAR.unheard + HEAR.more * Math.min(HEAR.most, fresh ? s.streak : Math.max(0, s.streak - 1));
    if (fresh) s.streak = Math.min(HEAR.most, s.streak + 1);
    v.last = { ok: true, at: api.time };
    if (s.streak >= 2) tell(ctx, s);
  },
};
