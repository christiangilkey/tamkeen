// THE MARID, the boss you beat with his own lightning (prototype "adv_boss_ideas"; the hub's idea, 2026-12-24). A marid
// of the old Arabic tales is a proud jinn of the storm, shut up in a lamp; this one's lamp was opened over Stormwatch
// tarn (game/WORLD-BIBLE.md 12.3). The level's iron rods, that draw the lightning, are the whole fight:
//   his bolt      goes down a line from him to you. A rod standing on that line catches it: the line ends there, for all
//                 to see, and as it lands the bolt goes back up the line and into him. So put a rod between you and him
//   struck        his own bolt takes one big piece of his health, there and then. He is too proud to stop for it: no
//                 stunned moment, he fights straight on. The rod is the big hit, and you go on dodging
//   a used rod    lies bent over for a while, then stands up again
//   half beaten   he tears all the rods out of the ground. From then on he throws them at you, one at a time: step aside,
//                 and the rod stands where it stuck, good for one bolt. You choose where he puts them
// He sends the first bolt into a rod by himself, so the fight shows this once. He is the storm here: while he fights, no
// lightning falls from the sky but his. No card, no jump. No screen code. Drawing: advboss-dress2.js. Today's: `storm`.
import { HIT_UP, away, once, pending, row } from "./advmini-kit.js";

/** Every number of the fight that may still move (tools/game_sim/ideas-sim.mjs measures them). */
export const STORM = {
  hp: 650, atk: 31, def: 25, every: 1.5,
  rods: 4, ring: 56, apart: 56, catch: 13, past: 14,               // how many stand, how far out, how far apart; how near its line a rod catches a bolt; how far past you it goes
  bentS: 7, rootS: 0.3,                                    // how long a used rod lies bent; how soon a thrown one is ready
  back: 0.15, back1: 0.07,                                 // what his own bolt takes from him, a share of his health (the first only shows the trick)
  whole: 0.75,                                              // what a hit of yours counts for: the bolt is the big one
  half: 0.5, keep: 74, stand: 3,                           // he keeps this far from you later on; so many thrown rods stand at once
};
export const STORM_MOVES = [
  row("marid_bolt", "Lamp Bolt", "spark", 52, { kind: "line", w: 22, len: 230 }, { warn: 1.4, after: "marid_bolt", text: "He throws a bolt down a line at you. A rod on the line catches it and sends it back to him: stand behind one." }),
  row("marid_call", "Called Lightning", "spark", 40, { kind: "circles", n: 3, r: 21 }, { warn: 1.4, text: "Lightning comes down in circles, one of them on you. Move off it." }),
  row("marid_throw", "Thrown Rod", "spark", 40, { kind: "circle", r: 24, at: "target" }, { warn: 1.4, after: "marid_throw", text: "He hurls an iron rod at your spot. Step aside: it stays standing there, and catches a bolt." }),
];
export const STORM_ROW = {
  boss: "marid", name: "The Marid", element: "spark", hp: STORM.hp, atk: STORM.atk, def: STORM.def, spd: 16, speed: 0.55, size: 96, reach: 200, every: STORM.every, letters: 60,
  moves: ["marid_bolt", "marid_call", "marid_throw"], choose: "guardian", phases: [{ at: 1, moves: ["marid_bolt", "marid_call"] }, { at: 0.5, moves: ["marid_bolt", "marid_call", "marid_throw"] }],
  role: "rods", tick: "rods", hurt: "rods", fair: true, // (not "storm": today's Marid is the row of that name, and would take these hooks for its own)
};
const mem = (f) => f.adv || (f.adv = { mode: null, rods: [], n: 0, back: 0 });
const show = (f) => f.show || (f.show = { storm: "well", rods: [], back: null });

/** The rod that would catch a bolt from (x, y) along (dx, dy), the first one it meets: {rod, along} or null. */
export function catcher(rods, x, y, dx, dy, len) {
  let best = null;
  for (const r of rods) {
    if (r.state !== "up") continue;
    const u = r.x - x, v = r.y - HIT_UP - y, along = u * dx + v * dy, across = Math.abs(u * dy - v * dx);
    if (along < 18 || along > len + 6 || across > STORM.catch) continue;
    if (!best || along < best.along) best = { rod: r, along };
  }
  return best;
}
/** Where he makes his stand: in plain sight of you, not behind the Waystone, a tree or the mini-map, so that his first bolt
 * is seen (advsight.js). Nowhere like that: where he woke. */
function settle(ctx) {
  const { f, me, api } = ctx, w = f.home;
  for (const r of [78, 88, 70, 98]) for (let q = 0; q < 16; q++) {
    const g = Math.atan2(w.y - me.y, w.x - me.x) + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 0.39, x = me.x + Math.cos(g) * r, y = me.y + Math.sin(g) * r * 0.8;
    if (!api.canStand(x, y) || !api.clearAt(x, y) || !api.clearAt(x, y - 34) || [0, 1, 2, 3, 4, 5, 6, 7].some((k) => !api.canStand(x + Math.cos(k * 0.785) * 30, y + Math.sin(k * 0.785) * 26))) continue;
    api.teleport(x, y); f.home = { x, y }; return;
  }
}
/** Four rods stand round the fight. */
function plant(ctx, s) {
  const { a, f, api } = ctx, w = f.home, from = api.rand() * Math.PI * 2;
  const open = (x, y) => api.canStand(x, y) && [0, 1, 2, 3, 4, 5, 6, 7].filter((q) => api.canStand(x + Math.cos(q * 0.785) * 24, y + Math.sin(q * 0.785) * 20)).length >= 6 && !api.blocked(w.x, w.y - HIT_UP, x, y - HIT_UP) && !(Math.abs(x - w.x) < 26 && Math.abs(y - w.y) < 30)
    && !(x > w.x - 74 && x < w.x + 6 && y > w.y - 30 && y < w.y + 14); // (nor on his lamp, which stands to the left of his place)
  // the level's own rods round here are his too, so that every rod in sight does the same thing (they come back at the end)
  const p = a.hazard && a.hazard.parts && a.hazard.parts.lightning;
  if (p) {
    s.levels = p.rods.filter((r) => away(r, w) < 320); p.rods = p.rods.filter((r) => away(r, w) >= 320);
    for (const r of s.levels) if (away(r, w) < 150 && api.canStand(r.x, r.y)) s.rods.push({ id: ++s.n, x: r.x, y: r.y, state: "up", at: api.time, until: 0 });
  }
  const slab = a.things.find((t) => t.kind === "waystone");
  for (let k = 0; k < STORM.rods; k++) for (let q = 0; q < 36; q++) {
    const g = from + (k * Math.PI * 2) / STORM.rods + ((q % 6) - 2.5) * 0.17, r = STORM.ring * (1 + ((q / 6) | 0) * 0.1), x = w.x + Math.cos(g) * r * 1.1, y = w.y + Math.sin(g) * r;
    if (!open(x, y) || s.rods.some((o) => away(o, { x, y }) < STORM.apart) || (slab && Math.hypot(slab.x - x, slab.y - y) < 24)) continue;
    s.rods.push({ id: ++s.n, x: Math.round(x), y: Math.round(y), state: "up", at: api.time, until: 0 });
    break;
  }
}
/** The bolt he has just aimed: cut short where a rod stands on it. `to`: at that rod itself (his first, a wild one). */
function aim(ctx, s, to = null) {
  const { a, f, me } = ctx, z = a.zones.find((q) => q.foe === f.id && !q.landed && q.move === "marid_bolt" && q.t === 0);
  if (!z) return;
  if (to) { const u = to.x - z.x, v = to.y - HIT_UP - z.y, n = Math.hypot(u, v) || 1; z.dx = u / n; z.dy = v / n; z.len = n; f.face = u < 0 ? -1 : 1; }
  else z.len = Math.min(z.len, Math.max(60, away(f, me) + STORM.past)); // (it is aimed at you and goes no further: a rod behind you catches nothing)
  const c = catcher(s.rods, z.x, z.y, z.dx, z.dy, z.len);
  if (c) { z.len = Math.max(12, c.along - 5); z.rod = c.rod.id; c.rod.called = true; }
}

export const STORM_ROLES = {
  rods: { think(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f);
    if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
    if (!s.act2) { if (away(f, f.home) > 6) api.walkTo(f.home, 0.8); } // (he keeps to the middle of his rods, and you go round)
    else if (d > STORM.keep + 14) api.follow({ x: me.x, y: me.y }, 1); else if (d < STORM.keep - 22) api.backOff(0.6);
    if (d > STORM_ROW.reach || !api.canAttack() || pending(a, f)) return;
    const up = s.rods.filter((r) => r.state === "up");
    if (!s.wild) { // his first bolt goes astray, into the nearest rod that isn't over you (nor right by him, where none could catch it; none like that, his next)
      const off = (r) => { const n = away(r, f) || 1, u = (r.x - f.x) / n, v = (r.y - f.y) / n, k = (me.x - f.x) * u + (me.y - f.y) * v; return k < 0 || k > n + 20 ? 99 : Math.abs((me.x - f.x) * v - (me.y - f.y) * u); };
      const side = up.filter((r) => off(r) > 20 && away(r, f) > 32).sort((p, q) => (api.clearAt(q.x, q.y) ? 1 : 0) - (api.clearAt(p.x, p.y) ? 1 : 0) || away(p, me) - away(q, me))[0]; // (one you can see, but not where you stand)
      if (side) { s.wild = true; api.attack("marid_bolt"); aim(ctx, s, side); s.last = "marid_bolt"; return; }
    }
    const id = s.act2 && !up.length ? "marid_throw" : s.last === "marid_bolt" ? (s.act2 && s.rods.length < STORM.stand && !s.threw ? "marid_throw" : "marid_call") : "marid_bolt";
    s.threw = id === "marid_throw"; s.last = id;
    api.attack(id);
    if (id === "marid_bolt") aim(ctx, s);
    const at = id === "marid_throw" && a.zones.find((z) => z.foe === f.id && !z.landed); // (you may be running past him: he looks where the rod will come down)
    if (at && Math.abs(at.x - f.x) > 2) f.face = at.x < f.x ? -1 : 1;
  } },
};
export const STORM_AFTER = {
  /** The bolt lands. In a rod: back up the line it goes. */
  marid_bolt: { landed(ctx) {
    const { a, f, z, api } = ctx, s = mem(f), v = show(f), T = api.time, r = z.rod && s.rods.find((o) => o.id === z.rod && o.state === "up");
    for (const o of s.rods) o.called = false;
    if (!r) return;
    if (s.act2) { s.rods = s.rods.filter((o) => o !== r); v.snap = { x: r.x, y: r.y, at: T }; } else { r.state = "bent"; r.until = T + STORM.bentS; r.at = T; }
    v.back = { x0: r.x, y0: r.y - 34, x1: f.x, y1: f.y - 40, at: T };
    s.back++;
    api.pass(f, Math.min(f.max * (s.back > 1 ? STORM.back : STORM.back1), Math.max(0, f.hp - 1))); // (the last blow is yours, never his own)
    once(s, "toldOut", () => { if (!a.met.has("marid")) api.event({ kind: "say", text: "The rod threw his bolt back! Get behind another.", taught: "marid" }); });
  } },
  /** The rod sticks where it came down. */
  marid_throw: { landed(ctx) {
    const { f, z, api } = ctx, s = mem(f), x = Math.round(z.x), y = Math.round(z.y + HIT_UP);
    if (api.canStand(x, y)) s.rods.push({ id: ++s.n, x, y, state: "stuck", at: api.time, until: api.time + STORM.rootS, thrown: true });
    if (s.rods.length > STORM.stand) s.rods.shift();
  } },
};
export const STORM_TICK = {
  rods(ctx) {
    const { a, f, api } = ctx, s = mem(f), v = show(f), T = api.time;
    v.now = T;
    if (!s.mode) { s.mode = "well"; v.came = T; settle(ctx); plant(ctx, s); f.nextAt = T + 1.4; if (a.hazard && api.hz.calmStorm) { s.calm = a.hazard.calmUntil; api.hz.calmStorm(a.hazard, 1e6); a.hazard.cues = a.hazard.cues.filter((c) => c.part !== "lightning" || c.acted); } }
    for (const r of s.rods) if (r.state !== "up" && T > r.until) { r.state = "up"; r.at = T; }
    v.rods = s.rods.map((r) => ({ id: r.id, x: r.x, y: r.y, state: r.state, at: r.at, until: r.until, thrown: !!r.thrown, called: !!r.called && a.zones.some((z) => z.foe === f.id && !z.landed && z.rod === r.id) }));
    if (v.back && T - v.back.at > 0.45) v.back = null;
    if (v.snap && T - v.snap.at > 0.6) v.snap = null;
    v.storm = v.back ? "jolt" : "well"; // (his hair on end for a moment: he goes on fighting through it)
    if (!s.act2 && f.hp <= f.max * STORM.half && !f.act && !pending(a, f) && !api.shielded()) { // out of the ground with them, every one
      s.act2 = true; v.pull = { at: T, rods: s.rods.map((r) => ({ x: r.x, y: r.y })) }; s.rods = []; s.last = "marid_bolt"; s.threw = false; f.nextAt = Math.max(f.nextAt, T + 1.5);
    }
    if (v.pull && T - v.pull.at > 1.3) v.pull = null;
    v.holds = s.act2 && !v.pull && (!f.act || f.act.move === "marid_throw"); // (the next one is in his hand)
    return !!v.pull;
  },
};
export const STORM_HURT = {
  rods(ctx) {
    const { a, f } = ctx, s = mem(f);
    if (!(ctx.dmg > 0)) return;
    ctx.dmg *= STORM.whole;
    if (f.hp <= ctx.dmg && a.hazard) { a.hazard.calmUntil = a.hazard.t + 10; const p = a.hazard.parts && a.hazard.parts.lightning; if (p && s.levels) { p.rods.push(...s.levels); s.levels = null; } } // (the sky is its own again, and its rods stand where they stood)
  },
};
