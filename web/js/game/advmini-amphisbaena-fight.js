// THE AMPHISBAENA, a mini boss in the Sunken dungeon and the Old fort (prototype "adv_minibosses"; Latin: Lucan, Pliny,
// Isidore): a serpent with a head at each end, that goes either way or rolls along like a hoop, one head holding the
// other's neck; its eyes shine like lamps (en.wikipedia.org/wiki/Amphisbaena). No screen code; it plugs in at advminiboss.js MORE.
//
//   The trick: SET ITS HEADS ON EACH OTHER. One fights and the other sleeps. Run round the coils and hit the sleeper: it
//   wakes cross and bites the other, which takes a piece of their health; and now that one sleeps, at the far end, so round
//   you go again. It turns to keep its waking head to you, but slowly. A blow on the waking head counts for half.
//   Half beaten it bites its own neck and rolls at you; step off its line and it comes to lie with the sleeper at your side.
//   In our world: one head watched while the other slept, and they told each other what they saw. They have no word now
//   for "your turn".
//   The foe the game knows (what is aimed at and hit) stands at whichever head is nearer you; its body lies about `mid`.
import { answer, hpOf, incoming, local, once, rest, row, say } from "./advmini-kit.js";

export const AMPHISBAENA = {
  hits: 11, asleep: 1, awake: 0.4,          // ordinary attacks to fall; what one counts for on the sleeping head, and on the waking one
  bite: 0.2, biteS: 0.4,                  // what the woken head's bite takes, a share of their health; when in the change it comes
  long: 46, turn: 0.3, quick: 0.42,        // from its middle to a head (px); radians a second it can turn; below half its health
  coils: 24,                               // its middle is solid (px): go round it, or hop over
  room: 0.85, haul: 56, haulS: 2.5,          // the open floor it wants about it, a share; how fast it hauls itself there (px a second), and for how long at most
  climb: 0.5, climbS: 1.2,                 // drawn, it can lie across a doorway: lean on its coils this long and you climb over, for so long
  whip: { x: 6, y: 10, r: 44 },            // drawn, its coil sweep reaches as far as that head is seen to: how far to its side, how far up, how wide
  bed: 170,                                // and it lies down where it fits, within this of its spot
  over: -0.5, turnS: 0.4, set: 0.8,         // drawn, it lies left or right only: it turns over once it would point this far to the other side (a cosine); how long that takes; and how long before it strikes again
  crawl: 26, near: 74, swapS: 0.7, rollEvery: 7, lieS: 1.2, wake: 112, leash: 420, // `lieS`: how long it lies there when it has rolled
};
const mem = (f) => f.adv || (f.adv = {});
/** The way it lies: as it turns, or (in its drawn pictures, `a.miniArt`) `flat`: its waking head to the left or to the right. */
const lay = (s) => s.flat ?? s.ang, flatOf = (ang) => (Math.cos(ang) >= 0 ? 0 : Math.PI);
/** Where a head is: 1 the waking one, -1 the other; closer in where a wall is in the way, drawn in to its middle where nothing fits. */
const headAt = (s, way, api) => { for (let r = AMPHISBAENA.long; r > 20; r -= 8) { const x = s.c.x + Math.cos(lay(s)) * r * way, y = s.c.y + Math.sin(lay(s)) * r * way * 0.85; if (api.canStand(x, y)) return { x, y }; } return { ...s.c }; };
const armsAt = (c, ang, way) => ({ x: c.x + Math.cos(ang) * AMPHISBAENA.long * way, y: c.y + Math.sin(ang) * AMPHISBAENA.long * way * 0.85 });
/** The open floor about a spot, 0 to 1: the fight is running round it, so it must not lie across a doorway or against a pillar. */
const ROUND = Array.from({ length: 12 }, (_, i) => [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6) * 0.85]);
const roomAt = (api, x, y) => { let n = 0; for (const [u, w] of ROUND) n += (api.canStand(x + u * 44, y + w * 44) ? 2 : 0) + (api.canStand(x + u * 62, y + w * 62) ? 1 : 0); return n / 36; };
/** Lying flat it needs both its ends on floor, a way round above or below, and no doorway its coils would close: how much of that is missing here, 0 to 1.4. */
const cramped = (api, x, y) => { const ok = (u, w) => api.canStand(x + u, y + w), L = AMPHISBAENA.long, way = (w) => [-L - 14, -L / 2, 0, L / 2, L + 14].every((u) => ok(u, w * 40)), door = (w) => ok(0, w * 34) && !ok(L, w * 34) && !ok(-L, w * 34); return (door(1) || door(-1) ? 0.4 : 0) + (ok(L, 0) && ok(-L, 0) ? 0 : 0.6) + (way(1) || way(-1) ? 0 : 0.4); };
/** Where it lies down flat: the nearest spot to its own that you can walk to and it fits, or the one it fits best. */
function bed(api, home) {
  const G = 12, seen = new Set(["0,0"]), todo = [[0, 0]]; let best = null, least = 9;
  for (let i = 0; i < todo.length; i++) {
    const [u, w] = todo[i], x = home.x + u * G, y = home.y + w * G, c = cramped(api, x, y); if (c < least) { least = c; best = { x, y }; if (!c) break; }
    for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${u + p},${w + q}`; if (seen.has(k) || Math.hypot(u + p, w + q) * G > AMPHISBAENA.bed) continue; seen.add(k); if (api.canStand(home.x + (u + p) * G, home.y + (w + q) * G)) todo.push([u + p, w + q]); }
  }
  return best;
}
/** Somewhere near with more of it, that it can crawl to straight, with nothing solid between it and you; or null: here is well enough. */
function opener(api, s, f, me, T) {
  const tight = (x, y) => (s.flat == null ? 0 : cramped(api, x, y)), here = roomAt(api, s.c.x, s.c.y) - tight(s.c.x, s.c.y), cover = api.blocked(f.x, f.y - 4, me.x, me.y - 4);
  if (here >= AMPHISBAENA.room && !cover) return null;
  let best = null, most = here - (cover ? 0.25 : 0) + 0.1;
  for (const [u, w] of ROUND) for (let k = 8; k <= 96; k += 8) {
    const x = s.c.x + u * k, y = s.c.y + w * k;
    if (!api.canStand(x, y)) break;
    if (k % 16) continue;
    const v = roomAt(api, x, y) - tight(x, y) - k / 600; if (v <= most) continue;
    const n = v - (api.blocked(x, y - 4, me.x, me.y - 4) ? 0.25 : 0); if (n > most) { most = n; best = { x, y, till: T + AMPHISBAENA.haulS }; }
  }
  return best;
}

export default {
  id: "amphisbaena",
  names: { amphisbaena: "Amphisbaena" },
  foes: { amphisbaena: local("amphisbaena", "Amphisbaena", "dungeon", { element: "dusk", size: 48, hp: hpOf(AMPHISBAENA.hits, 18), atk: 22, def: 18, spd: 20, speed: 0.6, reach: 220, every: 1.3, band: "medium", hits: AMPHISBAENA.hits, tall: 34,
    moves: ["amphisbaena_lunge", "amphisbaena_coil", "amphisbaena_spit", "amphisbaena_hoop"], look: { fill: "#239063", hi: "#f9c22b" } }) },
  bosses: { amphisbaena: { id: "amphisbaena", area: "dungeon", also: ["fort"], drops: "double_key", sign: { kind: "shed_skin", step: 76, looks: 1 } } },
  keys: { double_key: { name: "Double key", from: "amphisbaena", got: "A green key with teeth at both ends! It opens something that has two locks.", look: "#239063" } },
  moves: [
    row("amphisbaena_lunge", "Lunge", "dusk", 30, { kind: "line", w: 22, len: 104 }, { warn: 0.85, push: 24, text: "The waking head strikes straight out. Step aside, or hop." }),
    row("amphisbaena_coil", "Coil Sweep", "stone", 28, { kind: "circle", r: 38, at: "self" }, { warn: 0.95, push: 30, text: "Its middle thrashes round. Keep off the coils as you go by." }),
    row("amphisbaena_spit", "Cold Venom", "dusk", 24, { kind: "circles", n: 3, r: 17 }, { warn: 1, then: "slow", text: "The waking head spits. Move off the marks." }),
    row("amphisbaena_hoop", "Hoop Roll", "stone", 34, { kind: "line", w: 30, len: 210 }, { warn: 1.15, push: 44, after: "amphisbaena_hoop", text: "It bites its own neck and rolls. Get off its line: it stops with its sleeping head by you." }),
  ],
  roles: { amphisbaena: { think(ctx) {
    const { a, f, me, api } = ctx, s = mem(f), T = api.time;
    if (!api.canAttack() || !s.c || s.mode !== "up") return;
    const d = Math.hypot(me.x - s.c.x, me.y - s.c.y), low = f.hp < f.max * 0.5, roll = low && T > (s.rollAt || 0);
    s.n = (s.n || 0) + 1;
    const to = Math.atan2(me.y - s.c.y, me.x - s.c.x) - lay(s), front = Math.cos(to) > 0.25; // (never back across its own body)
    const id = roll ? "amphisbaena_hoop" : d < 44 || (!front && d < 66) ? "amphisbaena_coil" : d > 124 || !front || s.n % 3 === 0 ? "amphisbaena_spit" : "amphisbaena_lunge";
    api.attack(id);
    if (id === "amphisbaena_spit") return;
    const z = a.zones.filter((q) => q.foe === f.id && q.move === id).pop(); if (!z) return;
    const from = id === "amphisbaena_lunge" ? headAt(s, 1, api) : s.c; // (from the waking head, or from its middle: not from the sleeper, where the game has it)
    z.x = from.x; z.y = from.y - 4;
    if (id === "amphisbaena_coil" && s.flat != null) { z.x += AMPHISBAENA.whip.x * Math.cos(s.flat) * -s.end; z.y -= AMPHISBAENA.whip.y; z.r = AMPHISBAENA.whip.r; } // (drawn: the scarred head whips out low to its own side, then the body drops)
    if (z.kind === "line") { const u = Math.hypot(me.x - z.x, me.y - z.y) || 1; z.dx = (me.x - z.x) / u; z.dy = (me.y - z.y) / u; z.len = AMPHI_LEN[id]; let k = 12; while (k < z.len && !api.blocked(z.x, z.y, z.x + z.dx * k, z.y + z.dy * k)) k += 8; z.len = Math.min(z.len, Math.max(24, k)); }
    if (roll) { s.mode = "roll"; s.at = T; s.rollAt = T + AMPHISBAENA.rollEvery; }
  } } },
  after: { amphisbaena_hoop: { landed({ f, me, z, api }) {
    const s = mem(f); let to = { ...s.c }, least = 9;
    for (let k = z.len; k > 20; k -= 10) { const x = z.x + z.dx * k, y = z.y + 4 + z.dy * k; if (!api.canStand(x, y)) continue; const c = s.flat == null ? 0 : cramped(api, x, y); if (c < least) { least = c; to = { x, y }; } if (!least) break; } // (lying flat: the farthest it fits)
    s.c = to; s.mode = "up"; s.on = -1; f.act = null; f.nextAt = Math.max(f.nextAt, api.time + AMPHISBAENA.lieS); s.lie = api.time + AMPHISBAENA.lieS;
    s.ang = Math.atan2(s.c.y - me.y, s.c.x - me.x); if (s.flat != null) s.flat = flatOf(s.ang); // (the sleeper is on your side)
  } } },
  tick: { amphisbaena(ctx) {
    const { a, f, me, api } = ctx, h = a.h || 1 / 30, s = mem(f), v = f.show || (f.show = { rig: "amphisbaena", gone: [], end: 1, awake: false }), T = api.time;
    v.now = T;
    const slide = () => { // (a head against a wall: it slides off it, so neither head is ever in one)
      const wall = [1, -1].filter((w) => { const p = armsAt(s.c, lay(s), w); return !api.canStand(p.x, p.y); });
      if (wall.length !== 1) return;
      const n = Math.min(4, AMPHISBAENA.long * 2.5 * h), x = s.c.x - Math.cos(lay(s)) * wall[0] * n, y = s.c.y - Math.sin(lay(s)) * wall[0] * n; if (api.canStand(x, y)) s.c = { x, y };
    };
    const put = () => { slide(); const p = headAt(s, s.on || -1, api); api.teleport(p.x, p.y); const m = v.mid || (v.mid = { ...s.c }), k = Math.min(1, h * 9); m.x += (s.c.x - m.x) * k; m.y += (s.c.y - m.y) * k; v.ang = (lay(s) * 180) / Math.PI; v.end = s.end; };
    if (!s.c || (s.mode && s.mode !== "rest" && Math.hypot(me.x - s.c.x, me.y - s.c.y) > AMPHISBAENA.leash)) { // (its sleeping head lies on its own spot, its body beside it, on the side there is room)
      const lies = (a.miniArt ? [0, Math.PI] : [0, Math.PI, 0.6, -0.6, Math.PI - 0.6, Math.PI + 0.6, Math.PI / 2, -Math.PI / 2]).map((ang) => { const c = armsAt(f.home, ang, 1), h2 = armsAt(c, ang, 1); return { ang, c, room: (api.canStand(c.x, c.y) ? 2 : 0) + (api.canStand(h2.x, h2.y) ? 1 : 0) }; });
      const best = lies.find((q) => q.room === 3) || lies.find((q) => q.room === 2) || lies[0]; s.c = best.c; s.ang = best.ang; s.flat = a.miniArt ? flatOf(s.ang) : null; s.turnAt = null; v.turnK = null; s.end = 1; v.mid = null; if (s.mode) { s.mode = null; f.hp = f.max; }
      if (s.flat != null) { const c = bed(api, s.c.x === f.home.x ? f.home : api.canStand(s.c.x, s.c.y) ? s.c : f.home), fit = (g) => api.canStand(armsAt(c, g, -1).x, c.y); s.c = c; if (!fit(s.flat) && fit(Math.PI - s.flat)) s.ang = s.flat = Math.PI - s.flat; const q = headAt(s, -1, api); f.home = { ...f.home, x: q.x, y: q.y }; } }
    if (rest({ ...ctx, d: Math.hypot(me.x - s.c.x, me.y - s.c.y) }, s, v, T, { ...AMPHISBAENA, leash: 1e9 }, () => { s.mode = "up"; s.rollAt = T + 2; s.on = 1; s.lie = 0; answer(a, api, "Run round and hit the sleeping head: it wakes and bites the other!"); })) { v.pose = "rest"; v.awake = false; v.mid = { ...s.c }; v.ang = (lay(s) * 180) / Math.PI; v.end = s.end; f.x = f.home.x; f.y = f.home.y; return true; }
    const mx = me.x - s.c.x, my = me.y - s.c.y, m = Math.hypot(mx, my);
    const lean = m < AMPHISBAENA.coils + 2 && s.flat != null && s.mode !== "roll"; s.lean = lean ? (s.lean || 0) + h : Math.max(0, (s.lean || 0) - h); if (s.lean > AMPHISBAENA.climb) { s.lean = 0; s.climb = T + AMPHISBAENA.climbS; }
    if (!(T < s.climb) && m < AMPHISBAENA.coils && m > 0.5 && s.mode !== "roll" && !me.dash && !me.air && !(a.jump && a.jump.who === me)) { const x = s.c.x + (mx / m) * AMPHISBAENA.coils, y = s.c.y + (my / m) * AMPHISBAENA.coils; if (api.canStand(x, y)) { me.x = x; me.y = y; } }
    v.awake = true; v.dizzy = false; v.pose = null; v.stir = s.flat != null && (v.turnK != null || !!(f.act && f.act.move === "amphisbaena_coil") || T < (s.lie || 0) - AMPHISBAENA.lieS + 0.6); // (both heads are up for the while: no Zzz)
    v.sleeper = headAt(s, -1, api);
    if (s.mode === "roll") { v.sleeper = null; put(); if (!f.act && T > s.at + 2.4) s.mode = "up"; return false; }
    if (s.mode === "swap") { // the woken head snaps at the other, and that one sulks and sleeps
      v.pose = "bite"; v.biteK = Math.min(1, (T - s.at) / AMPHISBAENA.biteS); v.sleeper = null; put();
      if (s.bite && T > s.at + AMPHISBAENA.biteS) { s.bite = false; const p = headAt(s, 1, api); v.bit = { at: T, x: p.x, y: p.y - (s.flat != null ? 48 : 0) }; /* (drawn, its neck is that much higher) */ api.pass(f, f.max * AMPHISBAENA.bite); if (f.leave || f.worn) return true; once(s, "toldBit", () => say(api, "The woken head bit the other! Now that one sleeps: hit it too.")); }
      if (T < s.at + AMPHISBAENA.swapS) return true;
      s.ang = lay(s) + Math.PI; if (s.flat != null) s.flat = flatOf(s.ang); s.end = -s.end; s.on = 1; s.mode = "up"; s.struck = false; f.nextAt = Math.max(f.nextAt, T + 0.7); put(); return true;
    }
    if (s.struck && !incoming(a, me)) { s.struck = false; s.turnAt = null; v.turnK = null; s.mode = "swap"; s.bite = true; s.at = T; f.act = null; a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed || z.move === "amphisbaena_spit"); put(); return true; }
    if (!incoming(a, me)) { const p = headAt(s, 1, api), q = headAt(s, -1, api), to = Math.hypot(p.x - me.x, p.y - me.y) - Math.hypot(q.x - me.x, q.y - me.y); if (Math.abs(to) > 8) s.on = to < 0 ? 1 : -1; } // (the head you are at is the one you hit)
    if (T < (s.lie || 0)) { put(); return true; }
    if (!f.act && T > (s.lookAt || 0)) { s.lookAt = T + 0.6; s.goal = opener(api, s, f, me, T) || s.goal; }
    if (s.goal && !f.act) { // out of the doorway: it hauls itself to open floor before it strikes again
      const n = Math.hypot(s.goal.x - s.c.x, s.goal.y - s.c.y), k = AMPHISBAENA.haul * h, x = s.c.x + ((s.goal.x - s.c.x) / (n || 1)) * k, y = s.c.y + ((s.goal.y - s.c.y) / (n || 1)) * k;
      if (n <= k || T > s.goal.till || !api.canStand(x, y)) s.goal = null; else if (!incoming(a, me)) { s.c = { x, y }; f.nextAt = Math.max(f.nextAt, T + 0.3); }
    }
    if (!f.act) { // it turns its waking head to you, slowly, and crawls after you if you go far
      const want = Math.atan2(me.y - s.c.y, me.x - s.c.x), off = Math.atan2(Math.sin(want - s.ang), Math.cos(want - s.ang)), most = (f.hp < f.max * 0.5 ? AMPHISBAENA.quick : AMPHISBAENA.turn) * h;
      s.ang += Math.max(-most, Math.min(most, off));
      const d = Math.hypot(me.x - s.c.x, me.y - s.c.y); if (d > AMPHISBAENA.near && !s.goal) { const n = (AMPHISBAENA.crawl * h) / d, x = s.c.x + (me.x - s.c.x) * n, y = s.c.y + (me.y - s.c.y) * n; if (api.canStand(x, y) && roomAt(api, x, y) >= Math.min(AMPHISBAENA.room, roomAt(api, s.c.x, s.c.y)) && (s.flat == null || cramped(api, x, y) <= cramped(api, s.c.x, s.c.y))) s.c = { x, y }; } // (never after you into a passage)
    }
    if (s.flat != null) { // (lying left or right: it curls up and comes out the other way round, and takes a moment before it strikes)
      if (s.turnAt == null && !f.act && !incoming(a, me) && Math.cos(s.ang) * Math.cos(s.flat) < AMPHISBAENA.over) { s.turnAt = T; f.nextAt = Math.max(f.nextAt, T + AMPHISBAENA.set); }
      if (s.turnAt != null) { v.turnK = (T - s.turnAt) / AMPHISBAENA.turnS; if (v.turnK >= 0.5) s.flat = flatOf(s.ang); if (v.turnK >= 1) { s.turnAt = null; v.turnK = null; } }
    }
    put();
    return false;
  } },
  hurt: { amphisbaena(ctx) { const s = mem(ctx.f); s.hit = true; if (ctx.burn) return; const up = s.on === 1; ctx.dmg *= up ? AMPHISBAENA.awake : AMPHISBAENA.asleep; if (!up && s.mode === "up") s.struck = true; } },
};
const AMPHI_LEN = { amphisbaena_lunge: 104, amphisbaena_hoop: 210 };
