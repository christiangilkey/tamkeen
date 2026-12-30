// THE GEODE WARDEN, the boss whose broken pieces light the cave (prototype "adv_boss_ideas"; the hub's idea, 2026-12-24).
// A beetle grown so old that its geode became a hill (game/WORLD-BIBLE.md 12.3); all the light of the Crystal grotto
// has gone into its back. The level's dark is the whole fight:
//   its crystals   break off as you hit it. Each falls near it and lies there shining, and the cave grows lighter
//   its darkness   it opens its shell and lets the dark out over the whole floor, and only the lights keep it off. The
//                  ground round each light stays clear, and is marked. So get into a light you made
//   cracked        the dark found nobody, and comes back on it: two crystals crack off its back for good, two more lights.
//                  It never stops for it. But the barer its shell, the more every hit of yours counts, to the end
//   half beaten    it goes for your lights: it curls round one to put it out. Knock it off: one more crystal cracks off,
//                  and the light stays
// It never sends the dark out unless a light lies near enough to walk to. It is dim here at first, never blind: the fight
// brings a light of its own, the warden glows, and every warning is drawn over the dark (advhazards.js brighten).
// No card, no jump. No screen code. Drawing: advboss-dress2.js. Today's: `grotto`.
import { HIT_UP, away, once, pending, row } from "./advmini-kit.js";

/** Every number of the fight that may still move (tools/game_sim/ideas-sim.mjs measures them). */
export const GEODE = {
  hp: 650, atk: 28, def: 23, every: 1.9,
  at: [0.99, 0.88, 0.77, 0.66, 0.55, 0.44, 0.33, 0.22, 0.11], most: 5, // a piece comes off as its health passes each of these; so many lie there at once (the one farthest from you burns out)
  r: 37, glow: 66, apart: 78,                                  // the ground a light keeps clear; how far it shines; how far apart they fall
  near: 58,                                                    // no darkness unless a light's clear ground is this close to you
  cracks: 2, crack: 0.03,                                      // how many crack off when its dark finds nobody; what each takes from it, a share of its health
  whole: 0.5, bare: 0.1,                                       // what a hit counts for with its whole shell on; how much more for each crystal that is off
  half: 0.5, curlS: 5, curlEvery: 9, knock: 2,                       // how long it takes to put a light out; how often it tries; how many hits knock it off
  see: 112, veil: 0.62, clear: 0.05,                           // how far you see and how thick the dark is as the fight begins; how much thinner for each piece
};
export const GEODE_MOVES = [
  row("geode_sprout", "Sprouting Crystals", "stone", 42, { kind: "line", w: 26, len: 170 }, { warn: 1.4, text: "Crystals sprout along the floor in a line at you. Step off it, or jump over them." }),
  row("geode_dark", "Let the Dark Out", "dusk", 60, { kind: "safe", r: GEODE.r }, { warn: 2.4, after: "geode_dark", text: "It opens its shell and the dark covers the floor, but not round the lights. Get into a light." }),
];
export const GEODE_ROW = {
  boss: "geode_warden", name: "The Geode warden", element: "stone", hp: GEODE.hp, atk: GEODE.atk, def: GEODE.def, spd: 16, speed: 0.5, size: 96, reach: 150, every: GEODE.every, letters: 60,
  moves: ["geode_slam", "geode_sprout", "geode_dark"], choose: "guardian", phases: [{ at: 1, moves: ["geode_slam", "geode_sprout", "geode_dark"] }],
  role: "geode", tick: "geode", hurt: "geode", fair: true, art: "new",
};
const mem = (f) => f.adv || (f.adv = { mode: null, at: 0, lights: [], off: 0, cracked: 0, n: 0, hits: 0 });
const show = (f) => f.show || (f.show = { geode: "stands", t: 0, lights: [], left: GEODE.at.length });

/** The lights that keep the dark off now. */
export const litSpots = (s) => s.lights.filter((l) => !l.going);
/** How far (x, y) is from standing whole inside the nearest light's clear ground: 0 or less, it is in it. */
export const toLight = (s, x, y) => Math.min(1e9, ...litSpots(s).map((l) => Math.hypot(l.x - x, l.y - y) - (GEODE.r - 9)));
/** Whether they can walk straight into a light in good time. */
function reachable({ me, api }, s) {
  return litSpots(s).some((l) => {
    const d = Math.hypot(l.x - me.x, l.y - me.y), need = d - (GEODE.r - 9);
    if (need > GEODE.near) return false;
    for (let q = 6; q < need; q += 6) if (!api.canStand(me.x + ((l.x - me.x) * q) / d, me.y + ((l.y - me.y) * q) / d)) return false;
    return true;
  });
}
const glowOf = (s, a) => { if (a.hazard && s.lamp) for (const l of s.lights) if (l.lamp) l.lamp.r = GEODE.glow * (l.k == null ? 1 : l.k); };
/** A piece comes off on the side it was hit from, and lies there shining. */
function shed(ctx, s) {
  const { a, f, me, api } = ctx, at = Math.atan2(me.y - f.y, me.x - f.x) || 0;
  const ok = (x, y) => api.canStand(x, y) && [0, 1, 2, 3, 4, 5, 6, 7].filter((q) => api.canStand(x + Math.cos(q * 0.785) * 18, y + Math.sin(q * 0.785) * 16)).length >= 6 && !api.blocked(f.x, f.y - HIT_UP, x, y - HIT_UP) && !s.lights.some((l) => away(l, { x, y }) < GEODE.apart);
  for (const r of [46, 58, 72, 88, 104]) for (const k of [0.7, -0.7, 1.2, -1.2, 0.3, -0.3, 1.8, -1.8, 2.5, -2.5]) {
    const x = f.x + Math.cos(at + k) * r, y = f.y + Math.sin(at + k) * r * 0.9;
    if (!ok(x, y)) continue;
    const l = { id: ++s.n, x: Math.round(x), y: Math.round(y), at: api.time, from: { x: f.x, y: f.y - 30 }, lamp: null };
    if (a.hazard) { l.lamp = { x: l.x, y: l.y - 4, r: GEODE.glow, until: Infinity }; a.hazard.lights.push(l.lamp); }
    s.lights.push(l);
    if (s.lights.length > GEODE.most) quench(ctx, s, s.lights.filter((q) => q !== l && q !== s.after && !q.going).sort((p, q) => away(q, me) - away(p, me))[0] || s.lights[0]); // (never the one you stand in, or have just saved)
    return true;
  }
  return false;
}
/** `n` crystals crack off its back, for good, wherever there is room for their light (nowhere: they go to dust). */
function crack(ctx, s, n) {
  const { f, api } = ctx, v = show(f), k = Math.min(n, GEODE.at.length - s.off);
  for (let i = 0; i < k; i++) { shed(ctx, s); s.off++; s.cracked++; }
  v.crack = { at: api.time, n: k };
  api.pass(f, Math.min(f.max * GEODE.crack * n, Math.max(0, f.hp - 1))); // (the last blow is yours)
}
function quench({ a }, s, l) { s.lights = s.lights.filter((q) => q !== l); if (a.hazard && l.lamp) a.hazard.lights = a.hazard.lights.filter((q) => q !== l.lamp); }

export const GEODE_ROLES = {
  geode: { think(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f);
    if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
    if (d > 58) api.follow({ x: me.x, y: me.y }, 1);
    if (d > GEODE_ROW.reach || !api.canAttack() || pending(a, f)) return;
    const shut = s.atMark != null; // (worn down to the mark: the dark comes again and again, and there is always a light to stand in)
    if (shut && !reachable(ctx, s)) shed(ctx, s);
    const dark = (shut || s.last !== "geode_dark") && reachable(ctx, s), others = ["geode_slam", "geode_sprout"];
    s.last = dark ? "geode_dark" : others[(s.k = (s.k || 0) + 1) % 2];
    api.attack(s.last);
    if (!dark) return;
    const z = a.zones.find((q) => q.foe === f.id && !q.landed && q.move === "geode_dark" && q.t === 0);
    if (z) { z.spots = litSpots(s).map((l) => ({ x: l.x, y: l.y - HIT_UP, r: GEODE.r })); const n = z.spots.slice().sort((p, q) => away(p, me) - away(q, me))[0]; z.x = n.x; z.y = n.y; z.high = true; } // (nobody jumps over the dark)
  } },
};
export const GEODE_AFTER = { geode_dark: { landed(ctx) { const s = mem(ctx.f); s.sent = ctx.z; s.sentAt = ctx.api.time; } } };
export const GEODE_TICK = {
  geode(ctx) {
    const { a, f, api } = ctx, s = mem(f), v = show(f), T = api.time;
    v.now = T;
    if (!s.mode) { s.mode = "stands"; f.nextAt = T + 1.8; if (a.hazard) { s.lamp = { x: f.x, y: f.y, r: 84, until: Infinity }; a.hazard.lights.push(s.lamp); } }
    if (s.lamp) { s.lamp.x = f.x; s.lamp.y = f.y - 14; }
    if (a.hazard && api.hz.brighten) api.hz.brighten(a.hazard, { see: GEODE.see, veil: Math.max(0.2, GEODE.veil - GEODE.clear * s.off) });
    while (s.off < Math.min(GEODE.at.length, GEODE.at.filter((k) => f.hp / f.max <= k).length + s.cracked) && shed(ctx, s)) s.off++;
    if (v.crack && T - v.crack.at > 0.6) v.crack = null;
    v.left = GEODE.at.length - s.off;
    v.lights = s.lights.map((l) => ({ id: l.id, x: l.x, y: l.y, at: l.at, from: l.from, k: l.k == null ? 1 : l.k, going: !!l.going }));
    v.r = GEODE.r;
    if (!s.act2 && f.hp <= f.max * GEODE.half) { s.act2 = true; s.curlAt = T + 1; }
    if (s.sent && T > s.sentAt + 0.1) { // did the dark find you?
      const hit = s.sent.hit; s.sent = null;
      if (!hit) {
        if (ctx.me && toLight(s, ctx.me.x, ctx.me.y) <= 9) s.darks = (s.darks || 0) + 1; // (you stood in a light as it came: advtrick.js)
        crack(ctx, s, GEODE.cracks);
        once(s, "toldLight", () => { if (!a.met.has("geode_warden")) api.event({ kind: "say", text: "Safe in the light, and its shell cracks!", taught: "geode_warden" }); });
      }
    }
    if (s.mode === "goes") { // to the light it is after
      const l = s.after, gone = !s.lights.includes(l);
      v.geode = "stands";
      if (!gone && away(f, l) > 7 && T < s.at + 4) { api.walkTo({ x: l.x, y: l.y }, 1.5); return true; }
      if (gone || away(f, l) > 24) { s.mode = "stands"; if (l) l.going = false; s.curlAt = T + GEODE.curlEvery; }
      else { s.mode = "curls"; s.at = T; s.hits = 0; api.teleport(l.x, l.y + 2); }
    }
    if (s.mode === "curls") {
      const l = s.after, k = Math.min(1, (T - s.at) / GEODE.curlS);
      v.geode = "curls"; v.t = k; l.k = 1 - 0.7 * k; glowOf(s, a);
      if (s.hits >= GEODE.knock) { l.k = 1; l.going = false; glowOf(s, a); s.mode = "stands"; s.curlAt = T + GEODE.curlEvery; api.moveTo(...off(ctx, l)); f.nextAt = Math.max(f.nextAt, T + 0.8); crack(ctx, s, 1); return false; }
      if (k < 1) return true;
      quench(ctx, s, l); s.mode = "stands"; s.curlAt = T + GEODE.curlEvery; f.nextAt = Math.max(f.nextAt, T + 1);
    }
    v.geode = "stands"; v.t = 0;
    v.opens = a.zones.some((z) => z.foe === f.id && z.move === "geode_dark" && !z.landed); // (its shell stands open while the dark comes out)
    if (s.act2 && s.atMark == null && T > (s.curlAt || 0) && !f.act && !pending(a, f) && !api.shielded()) {
      const l = litSpots(s).sort((p, q) => away(p, f) - away(q, f))[0];
      if (l && away(l, f) < 130 && !api.blocked(f.x, f.y - HIT_UP, l.x, l.y - HIT_UP)) { l.going = true; s.after = l; s.mode = "goes"; s.at = T; return true; }
      s.curlAt = T + 2;
    }
    return false;
  },
};
/** Knocked off the light: a step back, away from whoever did it. */
function off({ f, me, api }, l) {
  const g = Math.atan2(l.y - me.y, l.x - me.x);
  for (const k of [0, 0.6, -0.6, 1.2, -1.2, 2, -2]) { const x = l.x + Math.cos(g + k) * 32, y = l.y + Math.sin(g + k) * 28; if (api.canStand(x, y)) return [x, y]; }
  return [f.x, f.y];
}
export const GEODE_HURT = {
  geode(ctx) {
    const { a, f } = ctx, s = mem(f);
    if (!(ctx.dmg > 0)) return;
    ctx.dmg *= GEODE.whole + GEODE.bare * s.off;
    if (s.mode === "curls" && !ctx.burn) s.hits++;
    if (f.hp <= ctx.dmg && a.hazard && s.lamp) s.lamp.r = 60; // (the cave stays as light as you left it)
  },
};
