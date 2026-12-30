// THE NASNAS, whose other half is hunting you too (prototype "adv_boss_ideas"; the hub's idea, 2026-12-24). In the old
// Arabic tales a nasnas is half a person: one arm, one leg, half a face, hopping (game/WORLD-BIBLE.md 12.3). In Mistmere
// the fog has made it another half, and the two can't find each other. Where you stand is the whole fight:
//   two halves     one of flesh, one of fog, on opposite sides of you. They take turns, and never attack together. Alone
//                  each is only half there: a hit does it less than usual, but always some
//   its leap       goes straight through where you stand and on. Its other half is behind you: step out from between
//                  them, and they run into each other
//   whole          stuck together, it is solid and dazed, and every hit counts for more than the last. Then it splits
//   half beaten    the fog half has learned to keep out of it. It sits at a distance and throws drops of fog, and only the
//                  other hunts you. So go to it yourself, and have the hunter leap at you there
// Nothing here is about cards (its raid is, and is another fight). While it fights, the level's fog keeps away from the
// two of them and from you: the fog half has drunk it (advhazards.js partFog), so it never lies over a warning.
// No card, no jump. No screen code. Drawing: advboss-dress2.js. Today's: `mistmere`.
import { HIT_UP, away, once, row, runTo } from "./advmini-kit.js";
import { SHOW, showing, toShow } from "./bossshows.js";

/** Every number of the fight that may still move (tools/game_sim/ideas-sim.mjs measures them). */
export const HALVES = {
  hp: 650, atk: 22, def: 20, rest: 0.75,                   // (rest: from one half's attack landing to the other's next)
  out: 60, len: 176, meet: 24,                             // how far from you each keeps; how far it leaps; how near its line the other must be
  wholeS: 4.2, whole1: 2.6,                                // how long they stay stuck (the first time)
  alone: 0.72, whole: 1.4, more: 0.7, most: 3,             // what a hit counts for on a half; the first on the whole, how much more each after it, at most
  half: 0.5, far: 108, moveEvery: 14,           // how far off the fog half sits later on; it moves on after this long
  clear: 190,                                              // the fog keeps this far away
};
export const HALVES_MOVES = [
  row("nas_leap", "Leap for the Other Half", "dusk", 50, { kind: "line", w: 26, len: HALVES.len }, { warn: 1.4, after: "nas_leap", text: "It leaps through your spot toward its other half. Step out from between them and they run into each other." }),
  row("nas_claw", "One Long Arm", "dusk", 38, { kind: "cone", deg: 70, r: 84 }, { warn: 1.4, text: "A swipe of its one long arm. Get back, or round it." }),
  row("nas_drops", "Drops of Fog", "dusk", 34, { kind: "circles", n: 3, r: 22 }, { warn: 1.4, text: "Fog comes down in heavy drops, one on you. Move off it." }),
];
export const HALVES_ROW = {
  boss: "nasnas", name: "The Nasnas", element: "dusk", hp: HALVES.hp, atk: HALVES.atk, def: HALVES.def, spd: 16, speed: 0.8, size: 96, reach: 190, every: 0.5, letters: 60,
  moves: ["nas_leap", "nas_claw", "nas_drops"], choose: "guardian", phases: [{ at: 1, moves: ["nas_leap", "nas_claw", "nas_drops"] }],
  role: "halves", tick: "halves", hurt: "halves", fair: true,
};
/** Its fog half: a foe of its own, so it can be walked up to, tapped and struck like the other. */
export const HALVES_FOES = {
  nasnas_half: { name: "The Nasnas", family: "local", element: "dusk", size: 96, hp: 999, atk: HALVES.atk, def: HALVES.def, spd: 16, speed: 0.8, role: "nasnas_half", tick: "nasnas_half", hurt: "nasnas_half", reach: 190, keep: 0, every: 0.5, letters: 0,
    moves: ["nas_claw", "nas_leap"], nameless: true, part: true, fresh: true, traits: {}, left: null, ground: null, tier: 1, look: { fill: "#6b3e75", hi: "#a884f3" } },
};
const mem = (f) => f.adv || (f.adv = { mode: null, at: 0, hits: 0, turn: "flesh", n: 0 });
const show = (f) => f.show || (f.show = { halves: "flesh", t: 0 });
const otherOf = (a, f) => a.foes.find((o) => o.kind === "nasnas_half" && o.of === f.id && !o.leave) || null;
const busy = (a, ...them) => them.some((o) => o && (o.act || a.zones.some((z) => z.foe === o.id && !z.landed)));
function drop(ctx) { const { a, f } = ctx, b = otherOf(a, f); if (!b) return; a.foes = a.foes.filter((o) => o !== b); a.zones = a.zones.filter((z) => z.foe !== b.id || z.landed); if (a.engaged === b.id) a.engaged = f.id; if (a.picked === b.id) a.picked = null; }

/** Where the fog half goes: straight across from you, or later a place of its own, in plain sight and within a walk. */
function across({ f, me, api }, out) {
  const g = Math.atan2(me.y - f.y, me.x - f.x);
  for (const clear of [true, false]) for (const r of [out, out * 0.8, out * 1.2]) for (const k of [0, 0.3, -0.3, 0.6, -0.6, 1, -1, 1.5, -1.5]) { const x = me.x + Math.cos(g + k) * r, y = me.y + Math.sin(g + k) * r; if (api.canStand(x, y) && !api.blocked(me.x, me.y - HIT_UP, x, y - HIT_UP) && (!clear || api.clearAt(x, y))) return { x, y }; }
  return null;
}
function perchFor(ctx, s) {
  const { me, f, api } = ctx, from = api.rand() * Math.PI * 2;
  let best = null;
  for (let k = 0; k < 40; k++) {
    const g = from + k * 2.399, r = HALVES.far - (k % 3) * 9, x = me.x + Math.cos(g) * r, y = me.y + Math.sin(g) * r * 0.85;
    if (!api.canStand(x, y) || api.blocked(me.x, me.y - HIT_UP, x, y - HIT_UP) || (s.perch && away(s.perch, { x, y }) < 60)) continue;
    const room = [0, 1, 2, 3, 4, 5, 6, 7].filter((q) => api.canStand(x + Math.cos(q * 0.785) * 44, y + Math.sin(q * 0.785) * 40)).length, score = room + (api.clearAt(x, y) ? 6 : 0) + Math.min(3, away(f, { x, y }) / 50);
    if (!best || score > best.score) best = { x, y, score };
  }
  return best;
}
function split(ctx, s) {
  const { a, f, me, api } = ctx, at = s.act2 ? (s.perch = perchFor(ctx, s)) : across(ctx, HALVES.out);
  const b = api.spawn("nasnas_half", at || { x: f.x, y: f.y })[0];
  if (!b) return null;
  const from = { x: f.x, y: f.y }, to = at || from;
  Object.assign(b, { x: to.x, y: to.y, of: f.id, hp: f.hp, max: f.max, atk: f.atk, def: f.def, level: f.level, face: to.x > me.x ? -1 : 1, state: "chase", nextAt: api.time + 0.6, slide: { x0: from.x, y0: from.y, t: 0 }, show: { halves: "fog", t: 0 } });
  return b;
}
/** Does the leap of `it` through `me` end in `o`? */
function inLine(it, o, me, api) {
  const n = away(me, it), u = o.x - it.x, v = o.y - it.y; if (n < 6) return false;
  const dx = (me.x - it.x) / n, dy = (me.y - it.y) / n, along = u * dx + v * dy;
  return along > n + 12 && along < HALVES.len && Math.abs(u * dy - v * dx) < HALVES.meet - 6 && !api.blocked(it.x, it.y - HIT_UP, o.x, o.y - HIT_UP);
}
/** Both of them: whose turn it is, and what it does. `who`: "flesh" or "fog"; `it` and `o`: this half and the other. */
function act(ctx, s, boss, who) {
  const { a, f: it, me, d, api } = ctx, o = who === "flesh" ? otherOf(a, boss) : boss;
  if (Math.abs(me.x - it.x) > 2) it.face = me.x < it.x ? -1 : 1;
  if (busy(a, it, o)) return; // (one winds up: the other waits its turn, and stays where it is)
  const sits = who === "fog" && s.act2;
  if (!sits) { // round to the far side of you from its other half
    const g = o && !(s.act2 && away(o, me) > 58) ? Math.atan2(me.y - o.y, me.x - o.x) : Math.atan2(it.y - me.y, it.x - me.x), to = { x: me.x + Math.cos(g) * HALVES.out, y: me.y + Math.sin(g) * HALVES.out };
    if (away(it, to) > 6) { const side = Math.atan2(it.y - me.y, it.x - me.x), turn = Math.atan2(Math.sin(g - side), Math.cos(g - side)); if (Math.abs(turn) > 0.9 && d < HALVES.out + 24) { const q = side + Math.sign(turn) * 0.7; api.walkTo({ x: me.x + Math.cos(q) * HALVES.out, y: me.y + Math.sin(q) * HALVES.out }, 1); } else if (d > 130) api.follow(to, 1); else api.walkTo(to, 1); }
  }
  if (!o || api.time < s.turnAt || s.turn !== who || d > HALVES_ROW.reach || !api.canAttack()) return;
  const move = sits ? "nas_drops" : who === "flesh" && s.act2 ? (s.leapt2 ? "nas_claw" : "nas_leap") : s.n % 3 === 2 ? "nas_claw" : "nas_leap";
  if (who === "flesh" && s.act2) s.leapt2 = move === "nas_leap" && (s.rowOf = (s.rowOf || 0) + 1) % 2 === 0;
  const shows = move === "nas_leap" && toShow(a, s) && !s.act2;
  if (shows && !inLine(it, o, me, api)) { if (s.showBy == null) s.showBy = api.time + SHOW.waitS; if (api.time < s.showBy) return; }
  s.showBy = null;
  api.attack(move); s.n++;
  if (shows && inLine(it, o, me, api)) showing(a, it, s, SHOW.leapS);
  s.turn = who === "flesh" ? "fog" : "flesh"; s.turnAt = api.time + 1.4 + HALVES.rest;
}
export const HALVES_ROLES = {
  halves: { think(ctx) { act(ctx, mem(ctx.f), ctx.f, "flesh"); } },
  nasnas_half: { think(ctx) { const o = ctx.a.foes.find((q) => q.id === ctx.f.of); if (o) act(ctx, mem(o), o, "fog"); } },
};
export const HALVES_AFTER = {
  nas_leap: { landed(ctx) { const { a, f, z, api } = ctx, boss = f.guardian ? f : a.foes.find((q) => q.id === f.of); if (boss) mem(boss).leapt = { z, id: f.id, at: api.time }; } },
};
/** Its leap is over: into its other half, into you, or into nothing. */
function leapt(ctx, s) {
  const { a, f, me, api } = ctx, { z, id } = s.leapt, b = otherOf(a, f), it = id === f.id ? f : b, o = it === f ? b : f, T = api.time;
  s.leapt = null;
  if (!it) return;
  if (z.hit) { const k = Math.max(0, (me.x - z.x) * z.dx + (me.y - HIT_UP - z.y) * z.dy - 24), x = z.x + z.dx * k, y = z.y + HIT_UP + z.dy * k; if (api.canStand(x, y)) { it.slide = { x0: it.x, y0: it.y, t: 0 }; it.x = x; it.y = y; } return; }
  const u = o ? o.x - z.x : 0, v = o ? o.y - HIT_UP - z.y : 0, along = u * z.dx + v * z.dy, across1 = Math.abs(u * z.dy - v * z.dx);
  if (o && along > 24 && along < z.len + 20 && across1 <= HALVES.meet) {
    const x = o.x, y = o.y;
    drop(ctx); if (it === f) api.moveTo(x, y);
    s.mode = "whole"; s.at = T; s.hits = 0; s.shown = !!z.shows; f.act = null; show(f).met = { x, y, at: T }; show(f).metAt = T;
    f.nextAt = Math.max(f.nextAt, T + (s.times ? HALVES.wholeS : HALVES.whole1) + 0.8);
    once(s, "toldWhole", () => { if (!a.met.has("nasnas")) api.event({ kind: "say", text: "They ran into each other. Now!", taught: "nasnas" }); });
    return;
  }
  runTo(z, { ...api, moveTo: (px, py) => { it.slide = { x0: it.x, y0: it.y, t: 0 }; it.x = px; it.y = py; } }, 20, Math.min(z.len, HALVES.out * 2));
}
export const HALVES_TICK = {
  halves(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f), v = show(f), T = api.time;
    v.now = T;
    if (api.hz.partFog && a.hazard) api.hz.partFog(a.hazard, { x: me.x, y: me.y, r: HALVES.clear * Math.min(1, (T - (s.from = s.from == null ? T : s.from)) / 1.2) });
    if (!s.mode) { s.mode = "splits"; s.at = T; f.nextAt = T + 1; v.came = T; v.side = me.x < f.x ? -1 : 1; } // (came, side, metAt, sits: only for the drawing, advboss-nasnas-draw.js)
    if (v.met && T - v.met.at > 0.5) v.met = null;
    if (s.leapt && T > s.leapt.at + 0.1) leapt(ctx, s);
    if (s.mode === "whole") {
      const long = s.times ? HALVES.wholeS : HALVES.whole1;
      v.halves = "whole"; v.t = Math.min(1, (T - s.at) / long); f.dizzy = Math.max(f.dizzy || 0, 0.12);
      if (T < s.at + long) return true;
      s.mode = "splits"; s.at = T; f.dizzy = 0; s.times = (s.times || 0) + 1;
      if (f.hp <= f.max * HALVES.half) s.act2 = true;
    }
    if (s.mode === "splits") {
      v.halves = "splits"; v.t = Math.min(1, (T - s.at) / 0.6);
      if (v.t < 1) return true;
      if (!split(ctx, s)) { s.at = T; return true; }
      s.mode = "apart"; s.turnAt = T + 1; s.turn = "flesh"; s.movedAt = T;
    }
    v.halves = "flesh"; v.t = 0;
    let b = otherOf(a, f);
    if (!b) { s.mode = "splits"; s.at = T; return true; } // (worn down and up again: its other half comes back)
    if (Math.abs(f.x - b.x) > 8) v.side = f.x < b.x ? -1 : 1; // (on which side of the other this half is)
    show(b).sits = !!s.act2 && !!s.perch;
    b.hp = f.hp; b.max = f.max; b.nextAt = Math.min(b.nextAt, s.turnAt);
    if (a.picked == null) { const db = away(b, me), other = a.engaged === f.id ? db + 8 < d : a.engaged === b.id ? d + 8 < db : true; if (other) a.engaged = db < d ? b.id : f.id; } // (the aim goes to the one you walk up to; a tap picks one, as always)
    if (!s.act2 && f.hp <= f.max * HALVES.half && !busy(a, f, b)) { s.act2 = true; s.perch = null; s.movedAt = -1e9; }
    if (s.act2 && !busy(a, f, b) && (T > s.movedAt + HALVES.moveEvery || away(b, me) > 175)) { const p = perchFor(ctx, s); s.movedAt = T; if (p) { s.perch = p; b.slide = { x0: b.x, y0: b.y, t: 0 }; b.x = p.x; b.y = p.y; s.turnAt = Math.max(s.turnAt, T + 0.8); } }
    return false;
  },
  nasnas_half({ a, f }) {
    const o = a.foes.find((x) => x.id === f.of);
    if (!o || o.leave || o.worn) { a.foes = a.foes.filter((x) => x !== f); a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed); return true; }
    return false;
  },
};
export const HALVES_HURT = {
  halves(ctx) {
    const { a, f, api } = ctx, s = mem(f);
    if (!(ctx.dmg > 0)) return;
    if (s.mode === "whole") { if (ctx.burn) ctx.dmg *= HALVES.whole; else { ctx.dmg *= Math.min(HALVES.most, HALVES.whole + HALVES.more * s.hits); s.hits++; } } else ctx.dmg *= HALVES.alone;
    if (f.hp <= ctx.dmg) { drop(ctx); if (a.hazard && api.hz.partFog) api.hz.partFog(a.hazard, null); }
  },
  /** A blow on the fog half is felt by the other. */
  nasnas_half(ctx) {
    const { a, f, api } = ctx, o = a.foes.find((x) => x.id === f.of);
    if (o && !o.leave && !o.worn) { f.hurt = 0.2; const n = a.fired.length; api.pass(o, ctx.dmg * HALVES.alone, true); for (const e of a.fired.slice(n)) if (e.kind === "foe-hit") Object.assign(e, { x: f.x, y: f.y }); // (the number shows where it was struck)
      if (o.hp <= 0 || o.leave || o.worn) { drop({ a, f: o }); if (o.leave && a.hazard && api.hz.partFog) api.hz.partFog(a.hazard, null); } }
    ctx.dmg = 0;
  },
};
