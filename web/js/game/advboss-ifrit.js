// THE IFRIT, the fire you put out (prototype "adv_boss_ideas"; the hub's idea, 2026-12-24). In the old Arabic tales an
// ifrit is a jinn of smokeless fire; this one kept the potters' kilns under the Ember springs, and what it fears is the
// cold (game/WORLD-BIBLE.md 12.3). The springs' own steam vents are the whole fight (advhazards.js):
//   it burns      a hit does it a little less than usual
//   the vents     a few crack open round the fight as it comes. They are quiet until its own heat is on one: it steps on a
//                 vent, the vent boils, and bursts. It walks after you, so stand past a vent and it walks onto it
//   put out       it shrinks, smokes and can't attack, and every hit counts for more than the last. Then it flares up
//                 A vent that has burst is dry for a moment, then ready again
//   half beaten   he has learned: he walks round the vents now, and a used one stays dry for much longer. But he leaps at
//                 you, and comes down where you stood: so stand ON a vent, and step off
// The first burst comes up under its own feet, so it shows this once by itself. The steam hurts the player as it always did,
// a little, with its usual warning. No card, no jump. No screen code. Drawing: advboss-dress.js. Today's: `ember`.
import { clearFor } from "./advsight.js";
import { HIT_UP, away, once, pending, row } from "./advmini-kit.js";

/** Every number of the fight that may still move (tools/game_sim/ideas-sim.mjs measures them). */
export const FIRE = {
  hp: 650, atk: 23, def: 22, every: 2.2,
  vents: 4, ring: 74, apart: 74, first: 0.6,              // how many open, how far out, how far apart; the first boils this soon
  clearX: 36, clearY: 24, least: 3, far: 2.8,                      // the open ground a vent needs round it (px each way), how many there must be, and how far out one may lie (x ring)
  step: 20,                                               // how near its feet a vent boils
  catch: 40, keep: 50,                                    // how near a bursting vent puts it out; how close it walks up to you
  outS: 4.4, out1: 2.2, flareS: 0.9, dry1: 7, dry2: 20,                       // how long it is out (the first time, that only shows the trick, not for long); how long it takes to flare up; how long a used vent is dry, and later in the fight
  burns: 0.28, out: 2.2, more: 1, most: 4,               // what a hit counts for while it burns; the first one while it is out, how much more each after it, at most
  half: 0.5, warn: 1.5, land: 30, boil2: 1.5,                // (land: how near a vent his leap must end; boil2: how long it boils then)
};
export const FIRE_MOVES = [
  row("fire_leap", "Blazing Leap", "ember", 52, { kind: "circle", r: 32, at: "target" }, { warn: 1.5, push: 20, after: "fire_leap", text: "He leaps at the spot where you stand. Step out of the circle: stand on a steam vent first, and he lands on it." }),
  row("fire_cinders", "Falling Cinders", "ember", 40, { kind: "circles", n: 4, r: 21 }, { warn: 1.3, text: "Cinders come down in circles round you. Move off them." }),
];
export const FIRE_ROW = {
  boss: "ifrit", name: "The Ifrit", element: "ember", hp: FIRE.hp, atk: FIRE.atk, def: FIRE.def, spd: 16, speed: 0.7, size: 96, reach: 160, every: FIRE.every, letters: 60,
  moves: ["smoke_breath", "fire_cinders", "flare", "fire_leap"], choose: "guardian", phases: [{ at: 1, moves: ["smoke_breath", "fire_cinders"] }, { at: 0.5, moves: ["smoke_breath", "fire_leap", "flare"] }],
  role: "fire", tick: "fire", hurt: "fire", fair: true,
};
const mem = (f) => f.adv || (f.adv = { mode: null, at: 0, vents: [], seen: new Set(), last: null, hits: 0, dry: {} });
const show = (f) => f.show || (f.show = { fire: "burns", t: 0, vents: [] });
const partOf = (a) => (a.hazard && a.hazard.parts && a.hazard.parts.vents) || null;
const listOf = (a) => (partOf(a) ? partOf(a).list : []);

/** Room for a vent at (x, y): its picture (48 x 48, its ground 4 px above the bottom) with nothing over it or against it,
 * and a tile of open ground all round its rocks that anyone can walk on (`less`: px less of that). */
function room({ a, api }, x, y, slab, less = 0) {
  for (let v = less - FIRE.clearY; v <= FIRE.clearY - less; v += 8) for (let u = less - FIRE.clearX; u <= FIRE.clearX - less; u += 8) if (!api.canStand(x + u, y + v) || !api.treads(x + u, y + v)) return false;
  return clearFor(a, x, y, { side: 26, up: 46, down: 14, flat: 22, slab }) && listOf(a).every((o) => away(o, { x, y }) > 52) && api.fromMe(x, y);
}
/** Four vents crack open in a ring, the first where it stands. */
function crack(ctx, s) {
  const { a, f, api } = ctx, p = partOf(a), w = f.home, from = Math.atan2(f.y - w.y, f.x - w.x), spots = [];
  if (!p) return;
  const open = (x, y) => api.canStand(x, y) && api.treads(x, y) && [0, 1, 2, 3, 4, 5].filter((q) => api.canStand(x + Math.cos(q * 1.047) * 26, y + Math.sin(q * 1.047) * 22)).length >= 5 && !(Math.abs(x - w.x) < 30 && Math.abs(y - w.y) < 24);
  // clear places only: the nearest one in each quarter of the ring, and where a quarter has none, the nearest of all the rest
  const free = (x, y) => !spots.some((o) => away(o, { x, y }) < FIRE.apart), seek = (mid, wide, far = FIRE.far, less = 0) => {
    for (const [least, most, slab] of [[1, 1.5, false], [1, 1.5, true], [1.5, far, true]]) for (let r = least; r <= most; r += 0.06) for (let q = 0; q * 0.05 <= wide; q++) { // (on the Waystone's bare slab sooner than far off)
      const g = mid + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 0.1, x = Math.round(w.x + Math.cos(g) * FIRE.ring * r * 1.15), y = Math.round(w.y + Math.sin(g) * FIRE.ring * r);
      if (free(x, y) && room(ctx, x, y, slab, less)) return { x, y };
    }
    return null;
  };
  for (let k = 0; k < FIRE.vents; k++) { const at = seek(from + (k * Math.PI * 2) / FIRE.vents, 0.8); if (at) spots.push(at); }
  while (spots.length < FIRE.vents) { const at = seek(from, Math.PI) || (spots.length < FIRE.least && (seek(from, Math.PI, FIRE.far * 1.5) || seek(from, Math.PI, FIRE.far, 10))); if (!at) break; spots.push(at); }
  for (let k = 0; k < 90 && spots.length < FIRE.least; k++) { // (a level with hardly any clear ground: any open place will do, so that there is a fight)
    const g = from + k * 2.4, r = FIRE.ring * (1 + k * 0.012), x = Math.round(w.x + Math.cos(g) * r * 1.15), y = Math.round(w.y + Math.sin(g) * r);
    if (open(x, y) && free(x, y)) spots.push({ x, y });
  }
  const top = Math.max(0, ...p.list.map((v) => v.id));
  spots.forEach((o, k) => { const v = { id: top + 1 + k, x: Math.round(o.x), y: Math.round(o.y), beat: 1e6, next: 1e6, quiet: false, boss: true }; p.list.push(v); s.vents.push(v.id); });
}
/** Its vents that are ready, the nearest to (x, y) first. */
export const readyVents = (a, s, x, y) => listOf(a).filter((v) => s.vents.includes(v.id) && !v.quiet).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y));

export const FIRE_ROLES = {
  fire: { think(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f);
    if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
    if (d > FIRE.keep) { // (later on he goes round a vent that is ready, never over it)
      const v = s.act2 && readyVents(a, s, f.x, f.y)[0], u = v ? Math.atan2(v.y - f.y, v.x - f.x) : 0, w = Math.atan2(me.y - f.y, me.x - f.x), turn = Math.atan2(Math.sin(u - w), Math.cos(u - w));
      if (v && away(v, f) < 46 && Math.abs(turn) < 1.2) api.walkTo({ x: f.x + Math.cos(u - (turn < 0 ? -1.6 : 1.6)) * 20, y: f.y + Math.sin(u - (turn < 0 ? -1.6 : 1.6)) * 20 }, 1);
      else api.follow({ x: me.x, y: me.y }, 1);
    }
    if (d > FIRE_ROW.reach || !api.canAttack() || pending(a, f)) return;
    const list = (s.act2 ? ["smoke_breath", "flare"] : ["smoke_breath", "fire_cinders"]).filter((id) => id !== s.last);
    s.last = s.act2 && s.last !== "fire_leap" ? "fire_leap" : list[Math.floor(api.rand() * list.length)]; // (the leap every other time)
    api.attack(s.last);
  } },
};
export const FIRE_AFTER = {
  /** He comes down where you stood; on a ready vent, his feet are in it, and it boils. */
  fire_leap: { landed(ctx) {
    const { a, f, z, api } = ctx, s = mem(f), x = z.x, y = z.y + HIT_UP;
    if (api.canStand(x, y)) api.moveTo(x, y);
    f.nextAt = Math.max(f.nextAt, api.time + 0.9);
    const v = readyVents(a, s, f.x, f.y)[0];
    if (v && !v.telling && away(v, f) <= FIRE.land) { v.next = FIRE.boil2; s.hold = api.time + FIRE.boil2 + 0.2; s.boilAt = s.hold; f.x = v.x; f.y = v.y - 2; }
  } },
};
export const FIRE_TICK = {
  fire(ctx) {
    const { a, f, api } = ctx, s = mem(f), v = show(f), T = api.time, all = listOf(a);
    v.now = T;
    if ((f.rose || 0) !== (s.rose || 0)) { s.rose = f.rose; if (s.mode === "out" || s.mode === "flares") { s.mode = "flares"; s.at = T - FIRE.flareS; s.back = (s.back || 0) + 1; f.dizzy = 0; } } // (up again after a stun he burns anew: each part of the fight asks for a vent)
    if (!s.mode) { s.mode = "burns"; crack(ctx, s); s.boilAt = T + FIRE.first; f.nextAt = T + 3; const one = all.find((q) => q.id === s.vents[0]); if (one) { api.teleport(one.x, one.y - 2); s.hold = T + FIRE.first + FIRE.warn + 0.2; } }
    // its heat on a vent: the vent boils, and bursts as any vent does, its warning first
    for (const o of all) if (s.vents.includes(o.id)) {
      if (o.quiet && T > (s.dry[o.id] || 0) && away(o, f) > 56) o.quiet = false; // (and never again under it while it stays there)
      if (!o.quiet && !o.telling && s.mode === "burns" && !s.act2 && T >= (s.boilAt || 0) && away(o, f) <= FIRE.step) { o.next = FIRE.warn; s.boilAt = T + FIRE.warn + 0.3; }
    }
    v.vents = all.filter((o) => s.vents.includes(o.id)).map((o) => ({ x: o.x, y: o.y, ready: !o.quiet, boils: !!o.telling }));
    // steam, and it stands in it
    const was = s.was || f; let by = null; // (where it stood as the steam came: a burst shoves whatever it catches)
    for (const c of (a.hazard && a.hazard.cues) || []) if (c.part === "vents" && c.acted && !s.seen.has(c.id)) { s.seen.add(c.id); const o = all.find((q) => q.id === c.vent); if (o && o.boss) { o.quiet = true; s.dry[o.id] = T + (s.act2 ? FIRE.dry2 : FIRE.dry1); } if (away(c.shape, was) <= FIRE.catch) by = c; }
    if (by && s.was) api.teleport(s.was.x, s.was.y); // (it sinks down in the steam where it is)
    s.was = { x: f.x, y: f.y };
    if (by && s.mode === "burns") {
      s.mode = "out"; s.at = v.outAt = T; s.hits = 0; f.act = null;
      a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed); // (what it was about to do goes out with it)
      f.nextAt = Math.max(f.nextAt, T + FIRE.outS + FIRE.flareS + 0.8);
      once(s, "toldOut", () => { if (!a.met.has("ifrit")) api.event({ kind: "say", text: "His fire is out. Now strike!", taught: "ifrit" }); });
    }
    if (s.mode === "out") {
      const long = s.back ? FIRE.outS : FIRE.out1;
      v.fire = "out"; v.t = Math.min(1, (T - s.at) / long); f.dizzy = Math.max(f.dizzy || 0, 0.12);
      if (T < s.at + long) return true;
      s.mode = "flares"; s.at = T; f.dizzy = 0; s.back = (s.back || 0) + 1;
    }
    if (s.mode === "flares") {
      v.fire = "flares"; v.t = Math.min(1, (T - s.at) / FIRE.flareS);
      if (v.t < 1) return true;
      s.mode = "burns";
    }
    v.fire = "burns"; v.big = Math.min(3, s.back || 0);
    if (!s.act2 && f.hp <= f.max * FIRE.half) s.act2 = true;
    return T < (s.hold || 0); // (it comes up through the first vent, and is still standing on it)
  },
};
/** Its vents go with it. */
function shut({ a }, s) { const p = partOf(a); if (p) { p.list = p.list.filter((v) => !v.boss || !s.vents.includes(v.id)); a.hazard.cues = a.hazard.cues.filter((c) => c.part !== "vents" || !s.vents.includes(c.vent)); } }
export const FIRE_HURT = {
  fire(ctx) {
    const { f } = ctx, s = mem(f);
    if (!(ctx.dmg > 0)) return;
    if (s.mode === "out" || s.mode === "flares") { if (ctx.burn) ctx.dmg *= FIRE.out; else { ctx.dmg *= Math.min(FIRE.most, FIRE.out + FIRE.more * s.hits); s.hits++; } } else ctx.dmg *= FIRE.burns;
    if (!ctx.a.finish && f.hp <= ctx.dmg) shut(ctx, s);
  },
};
/** ...as he is beaten. (Not before: worn down to his mark he still needs them.) */
export const FIRE_GONE = { fire(ctx) { shut(ctx, mem(ctx.f)); } };
