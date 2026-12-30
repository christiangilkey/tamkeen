// STATIC, the giant you take apart (prototype "adv_boss_ideas"; the hub's idea, 2026-12-24). The Old fort's signal horns
// lost their calls and the fog filled them with noise (game/WORLD-BIBLE.md 4.8). A spark of that noise, no bigger than a
// fist and frightened of everything, has pulled the fort's junk over itself to look big. So the fight is demolition:
//   four pieces    a door on its left, a barrel on its right, a shield in front, the horn on top. A blow lands on the
//                  piece on the side you strike from. Enough of them and it comes off, for good. On a side that is bare
//                  already a blow only shakes the frame, so go round to the next piece
//   less of it     each piece is one of its attacks: off with the horn, and it can blare no more. You choose what it loses
//                  first. And with less to carry, it gets smaller and quicker
//   the spark      with the last piece the whole thing falls in, and out runs the spark. Now it is a chase: it dives into
//                  the junk you knocked off, wherever that lies. Strike the piece it hides in and that is smashed; with
//                  nothing left to hide in it can only run in circles
//   the same blow twice running it has braced for (as the spark: it hops aside), and it does less
// Nothing here stuns it, nothing grows back. No card, no jump. No screen code. Drawing: advboss-dress3.js. Today's: `fort`.
import { answer, away, floorBy, once, pending, row } from "./advmini-kit.js";
import { SHOW, toShow } from "./bossshows.js";

/** Every number of the fight that may still move (tools/game_sim/ideas-sim.mjs measures them). */
export const JUNK = {
  hp: 640, atk: 30, def: 22, every: 2,
  piece: 0.155,                                    // each piece's share of its health; what is left when all four are off is the spark's
  on: 1.8, bare: 0.55, same: 0.65, least: 0.5,                  // what a blow counts for on a piece, on a bare side; the same attack twice running; never less than this
  speed: 0.42, quicker: 0.16, sooner: 0.2,         // how fast it walks whole; how much faster for each piece off; how much sooner it strikes again
  near: 44, reach: 190, fallS: 1,                  // how near it comes; how far it strikes; how long it takes to fall in
  dash: 92, hideS: 2.3, scaredS: 1.1, seen: 34, found: 1.35, // the spark: px a second; how long it stays hidden, and with you beside it; how near that is; what the blow that finds it counts for
};
/** Where each piece sits, and the attack that goes with it. */
export const PIECES = [
  { id: "door", at: Math.PI, move: "junk_door" }, { id: "barrel", at: 0, move: "junk_barrel" },
  { id: "shield", at: Math.PI / 2, move: "junk_shove" }, { id: "horn", at: -Math.PI / 2, move: "junk_horn" },
];
export const JUNK_MOVES = [
  row("junk_door", "Slammed Door", "stone", 50, { kind: "circle", r: 34, at: "target" }, { warn: 1.4, text: "It swings its door up and brings it down where you stand. Leave the circle." }),
  row("junk_barrel", "Rolling Barrel", "stone", 46, { kind: "line", w: 28, len: 190 }, { warn: 1.35, text: "A barrel rolls along a line at you. Step off the line, or jump it." }),
  row("junk_shove", "Shield Shove", "stone", 44, { kind: "line", w: 52, len: 74 }, { warn: 1.4, push: 30, text: "It shoves its shield out in front of it. Get back, or go round." }),
  row("junk_horn", "Broken Alarm", "spark", 40, { kind: "cone", deg: 56, r: 128 }, { warn: 1.5, text: "The horn blares noise in front of it. Step out to the side." }),
  row("spark_spits", "Spitting Sparks", "spark", 34, { kind: "circles", n: 3, r: 20 }, { warn: 1.3, text: "Sparks jump out and come down in circles, one of them on you. Move off it." }),
  row("spark_pop", "Frightened Crackle", "spark", 34, { kind: "circle", r: 38, at: "self" }, { warn: 1.25, text: "It is so frightened that it goes off. Get out of the ring round it, or jump." }),
];
export const JUNK_ROW = {
  boss: "static", name: "Static", element: "spark", hp: JUNK.hp, atk: JUNK.atk, def: JUNK.def, spd: 16, speed: 0.6, size: 96, reach: JUNK.reach, every: JUNK.every, letters: 60,
  moves: ["junk_door", "junk_barrel", "junk_horn"], choose: "guardian", phases: [{ at: 1, moves: ["junk_door", "junk_barrel", "junk_shove", "junk_horn"] }, { at: 0.38, moves: ["spark_spits", "spark_pop"] }],
  role: "junk", tick: "junk", hurt: "junk", fair: true,
};
const mem = (f) => f.adv || (f.adv = { mode: null, at: 0, on: [], lying: [], n: 0 });
const show = (f) => f.show || (f.show = { junk: "whole", t: 0, on: [], lying: [], off: 0 });

/** The side of it that (x, y) is on. */
export function sideOf(f, x, y) {
  const g = Math.atan2(y - f.y, x - f.x); let best = null;
  for (const p of PIECES) { const d = Math.abs(Math.atan2(Math.sin(g - p.at), Math.cos(g - p.at))); if (!best || d < best.d) best = { id: p.id, d }; }
  return best.id;
}
/** What is left of him where, for the drawing alone (advboss-static-draw.js): the heap his frame fell into, the pieces off him (those
 * still on him when he goes: at their own sides), what the smashed ones broke into, and the spark: [{part, id, x, y, at}]. */
export function junkLeft(f) {
  const s = f.show; if (s.fell) f = { ...f, ...s.fell };
  const whole = s.junk !== "spark", out = [], at = (o) => ({ x: Math.round(o.x), y: Math.round(o.y) });
  if (whole || s.heap) out.push({ part: "heap", ...at(whole ? f : s.heap) });
  for (const q of s.lying || []) out.push({ part: "piece", id: q.id, ...at(q) });
  for (const p of s.on || []) { const d = PIECES.find((q) => q.id === p.id); out.push({ part: "piece", id: p.id, ...at({ x: f.x + Math.cos(d.at) * 46, y: f.y + Math.sin(d.at) * 38 }) }); }
  for (const b of s.bits || []) out.push({ part: "bits", id: b.id, ...at(b), at: b.at });
  if (!whole) out.push({ part: "spark", ...at(f), flip: f.face > 0 });
  return out;
}
/** A piece comes off and lies where it fell, out on its own side. */
function dropPiece(ctx, s, p) {
  const { f, me, a, api } = ctx, def = PIECES.find((q) => q.id === p.id), out = p.id === "horn" ? 40 : p.id === "shield" ? 42 : 50;
  s.on = s.on.filter((q) => q !== p);
  const to = floorBy(api, f.x + Math.cos(def.at) * out, f.y + Math.sin(def.at) * out * 0.9) || { x: f.x, y: f.y + 8 };
  s.lying.push({ id: p.id, x: to.x, y: to.y, at: api.time, from: { x: f.x + Math.cos(def.at) * 22, y: f.y - 30 + Math.sin(def.at) * 22 } });
  s.last = null; s.gone = p.id; f.home = { x: f.home.x, y: f.home.y };
  if (f.act && f.act.move === def.move) { f.act = null; a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed); } // (the attack goes with it, even half made)
  if (me && s.on.length === 3) once(s, "told", () => { if (!a.met.has("static")) answer(a, api, "One piece off! Go round to the next.", "One piece off!", { taught: "static" }); });
}

/** Its run: the way to `to` round walls and whatever else stands there, and by when it must have come through. Null: no way there. */
function runOff(ctx, to, id = null) {
  const { f, api } = ctx, path = api.route(to), end = path && (path[path.length - 1] || f);
  if (!end || away(end, to) > 12) return null;
  let far = 0, from = f; for (const p of path) { far += away(from, p); from = p; }
  return { x: to.x, y: to.y, id, path, until: api.time + far / JUNK.dash + 1.2 };
}
/** One step along it. True when there; false when something it can't get past stands in the way. */
function runOn(ctx, r, step) {
  const { f, api } = ctx, lost = !api.canStand(f.x, f.y); // (somewhere it can't stand itself: straight out of there)
  for (let left = step; left > 0.01;) {
    const p = r.path[0]; if (!p) return true;
    const n = away(p, f); if (n < 1) { r.path.shift(); continue; }
    const k = Math.min(n, left), ux = (p.x - f.x) / n, uy = (p.y - f.y) / n, to = [[ux, uy], [Math.sign(ux), 0], [0, Math.sign(uy)]].map(([u, w]) => ({ x: f.x + u * k, y: f.y + w * k })).find((q) => (q.x !== f.x || q.y !== f.y) && (lost || api.canStand(q.x, q.y)));
    if (!to) return false;
    if (Math.abs(ux) > 0.2) f.face = ux < 0 ? -1 : 1;
    f.x = to.x; f.y = to.y; left -= k;
  }
  return !r.path.length;
}

export const JUNK_ROLES = {
  junk: { think(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f), T = api.time;
    if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
    if (s.mode === "whole") {
      const off = PIECES.length - s.on.length;
      if (d > JUNK.near) api.follow({ x: me.x, y: me.y }, (JUNK.speed + JUNK.quicker * off) / JUNK_ROW.speed);
      if (d > JUNK.reach || !api.canAttack() || pending(a, f)) return;
      let list = PIECES.filter((p) => s.on.some((q) => q.id === p.id)).map((p) => p.move).filter((m) => m !== "junk_shove" || d < 66).filter((m) => m !== "junk_horn" || d < 118);
      if (off) list.push("spark_spits");
      list = list.filter((m) => m !== s.last); if (!list.length) list = ["spark_spits"];
      const id = list[Math.floor(api.rand() * list.length)]; s.last = id; api.attack(id); f.nextAt -= JUNK.sooner * off;
      return;
    }
    if (s.mode !== "spark" || !api.canAttack() || pending(a, f)) return;
    const id = !s.hid && d < 44 && s.last !== "spark_pop" ? "spark_pop" : "spark_spits"; // (from its hiding place it spits; out in the open, with you beside it, it goes off)
    if (d > 150) return;
    s.last = id; api.attack(id);
  } },
};
export const JUNK_TICK = {
  junk(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f), v = show(f), T = api.time, h = Math.min(0.1, T - (s.was || T)); s.was = T;
    v.now = T;
    if (!s.mode) { s.mode = "whole"; v.came = T; s.on = PIECES.map((p) => ({ id: p.id, left: f.max * JUNK.piece, full: f.max * JUNK.piece })); f.nextAt = T + (toShow(a, s) ? SHOW.shakeS : 1.3); }
    if (s.mode === "whole" && me && toShow(a, s)) { // (the piece on your side swings loose; walk round, and it is the next one)
      const side = sideOf(f, me.x, me.y); if (!s.loose || (s.loose.id !== side && T > s.loose.at + 0.6)) s.loose = { id: side, at: T };
    } else s.loose = null;
    if (f.leave) return false;
    // one piece is looser than the others, on the side away from you: only from there a blow gets it past its mark (advtrick.js)
    if (s.mode === "whole" && me && s.on.length && (!s.on.some((p) => p.id === s.lit) || s.litFor !== (f.rose || 0))) {
      const g = Math.atan2(me.y - f.y, me.x - f.x), off = (p) => { const q = PIECES.find((o) => o.id === p.id).at - g; return Math.abs(Math.atan2(Math.sin(q), Math.cos(q))); };
      s.lit = s.on.slice().sort((p, q) => off(q) - off(p))[0].id; s.litFor = f.rose || 0;
    }
    if (s.mode === "whole" && !s.on.length) { s.mode = "falls"; s.at = T; v.heap = { x: f.x, y: f.y }; f.act = null; a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed); f.nextAt = T + JUNK.fallS + 1.2; }
    if (s.mode === "falls" && T > s.at + JUNK.fallS) { s.mode = "spark"; s.last = null; s.move = null; s.runs = null; s.hid = null; s.flees = true; }
    if (s.runs && (f.act || api.shielded())) { s.runs.until += h; if (s.runs.rest) s.runs.rest += h; } // (it stands still for an attack of its own, and while a shield is up: that isn't running time)
    if (s.mode === "spark" && me && !api.shielded() && !f.act) {
      const place = (id) => s.lying.find((q) => q.id === id);
      if (s.hid && !place(s.hid.id)) s.hid = null;
      if (s.hid) { // in the junk, shaking; out it comes after a moment, sooner with you beside it
        const by = away(me, f) < JUNK.seen; if (by && !s.hid.by) s.hid.by = T; if (!by) s.hid.by = 0;
        if (T > s.hid.at + JUNK.hideS || (s.hid.by && T > s.hid.by + JUNK.scaredS)) { s.avoid = s.hid.id; s.hid = null; s.runs = null; }
      }
      if (!s.hid) {
        if (!s.runs || T > s.runs.until) { // off to the junk that is furthest from you, or, with none left, round and round
          if (s.runs && s.runs.id) s.avoid = s.runs.id; // (it never got there)
          s.runs = null;
          for (const l of s.lying.filter((q) => q.id !== s.avoid || s.lying.length === 1).filter((q) => away(q, f) > 12).sort((p, q) => (away(q, me) - away(q, f) * 0.4) - (away(p, me) - away(p, f) * 0.4))) if ((s.runs = runOff(ctx, l, l.id))) break;
          if (!s.runs) { const g = Math.atan2(f.y - me.y, f.x - me.x) + (s.turn = -(s.turn || 1)) * 0.9, to = floorBy(api, me.x + Math.cos(g) * 84, me.y + Math.sin(g) * 70); s.runs = { ...((to && runOff(ctx, to)) || { x: f.x, y: f.y, path: [] }), until: T + 1.5, rest: T + 0.75 }; }
        }
        if (!(s.runs.rest && T > s.runs.rest)) { // (with nowhere left to go it stops to catch its breath between dashes)
          const x = f.x, y = f.y, there = runOn(ctx, s.runs, JUNK.dash * h);
          f.moving = f.x !== x || f.y !== y;
          if (there) { if (s.runs.id) { s.hid = { id: s.runs.id, at: T, by: 0 }; s.runs = null; } }
          else if (!f.moving) s.runs = { ...s.runs, path: [], id: null, rest: T, until: T + 0.75 }; // (stuck fast: it stops for breath, out in the open, and runs again from there)
        }
      }
    }
    v.junk = s.mode; v.t = s.mode === "falls" ? Math.min(1, (T - s.at) / JUNK.fallS) : 0; v.off = PIECES.length - s.on.length; v.hid = s.hid ? s.hid.id : null; v.runs = !!(s.runs && !(s.runs.rest && T > s.runs.rest));
    v.on = s.on.map((p) => (s.loose && s.loose.id === p.id ? { id: p.id, k: SHOW.loose, at: s.loose.at + Math.floor((T - s.loose.at) / 1.2) * 1.2, loose: true } : { id: p.id, k: p.left / p.full, at: p.at || 0 })); v.lying = s.lying.map((q) => ({ ...q, hid: !!s.hid && s.hid.id === q.id }));
    if (v.smash && T - v.smash.at > 0.7) v.smash = null;
    if (s.mode === "spark") { f.path = null; return false; }
    return s.mode === "falls";
  },
};
export const JUNK_HURT = {
  junk(ctx) {
    const { a, f, me, api } = ctx, s = mem(f), v = show(f), T = api.time;
    if (!(ctx.dmg > 0) || !s.mode) return;
    const mine = ctx.burn ? null : a.myLast, again = !!mine && (mine.n === s.moveN ? s.again : mine.id === s.move);
    if (mine) { s.move = mine.id; s.moveN = mine.n; s.again = again; }
    if (s.mode === "spark") {
      ctx.dmg *= again ? JUNK.same : 1;
      if (ctx.burn) return;
      if (s.hid) { ctx.dmg *= JUNK.found; const q = s.lying.find((o) => o.id === s.hid.id); s.lying = s.lying.filter((o) => o !== q); v.smash = { id: s.hid.id, x: f.x, y: f.y, at: T }; v.bits = [...(v.bits || []), v.smash]; s.hid = null; }
      s.runs = null; s.avoid = null; // (struck, it bolts)
      return;
    }
    if (s.mode === "falls") { ctx.dmg = Math.min(ctx.dmg * JUNK.bare, Math.max(1, f.hp - f.max * (1 - JUNK.piece * PIECES.length) * 0.9)); return; }
    const from = ctx.from || me || f, side = sideOf(f, from.x, from.y), hit = !ctx.burn && s.on.find((p) => p.id === side), least = s.on.slice().sort((p, q) => p.left - q.left);
    ctx.dmg *= Math.max(JUNK.least, (hit ? JUNK.on : JUNK.bare) * (again ? JUNK.same : 1));
    const shows = !!hit && !ctx.burn && toShow(a, s); if (shows) { s.showed = true; ctx.dmg = Math.max(ctx.dmg, hit.left); } // (the first blow brings the loose piece down)
    v.struck = { side, bare: !hit, again, at: T, ...(shows ? { shown: true } : {}) };
    let left = ctx.dmg; // (what is left over once a piece is off goes into the next: nothing is wasted)
    for (const p of [...(hit ? [hit] : []), ...least.filter((q) => q !== hit)]) {
      if (left <= 0) break;
      const n = Math.min(left, p.left); p.left -= n; left -= n; p.at = T;
      if (p.left <= 0.01) dropPiece(ctx, s, p);
    }
    if (left > 0) ctx.dmg -= left; // (the last piece off: the spark itself isn't touched yet)
  },
};
