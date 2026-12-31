// THE DAHU, a mini boss at High pass (prototype "adv_minibosses"; France, the Alps): a mountain goat whose legs are shorter
// on one side, from walking round the mountain always the same way; turn it round and it falls over
// (connexionfrance.com, "The legend of the dahu"). No screen code; how it plugs in: advminiboss.js MORE.
//
//   The trick: BREAK OUT OF ITS RING. It runs rings round you, always the same way, kicking stones in, and ends each ring
//   with a charge through the middle. Run right out of the ring and it has to turn after you: it topples, and lies kicking.
//   In our world: it walked the ledge ringing its bell so climbers knew the path. It has forgotten the way back round.
import { answer, away, hpOf, incoming, local, once, rest, row, runTo, say } from "./advmini-kit.js";

export const DAHU = {
  hits: 8, strong: 0.55, open: 1.35,      // ordinary attacks to fall; what one counts for on its feet, and toppled
  r: 72, w: 1.35, quick: 1.7, squash: 0.8, // its ring: how wide (px), radians a second, below half its health; seen from above at a slant
  drift: 26, out: 14, downS: 4.4, slipS: 1.5, // how fast the ring follows you (px a second: a slow creature on snow still walks at twice that); how far past it counts as out; toppled; and the once it slips by itself, to show it
  legs: 3, legS: 1.05, stopS: 1.25,         // a ring is run in legs, with a stop after each to kick stones: that is when it can be hit at all. (Faster, every swing missed, and a swing costs a card)
  wake: 100, leash: 420,
};
const lap = (s, f, me, T) => { s.mode = "lap"; s.c = { x: me.x, y: me.y }; s.th = Math.atan2((f.y - me.y) / DAHU.squash, f.x - me.x); s.r = Math.max(40, Math.hypot(f.x - me.x, (f.y - me.y) / DAHU.squash)); s.t0 = T; s.leg = 0; s.until = T + DAHU.legS; s.stop = 0; s.last = null; };

export default {
  id: "dahu",
  names: { dahu: "Dahu" },
  foes: { dahu: local("dahu", "Dahu", "pass", { element: "gale", size: 64, hp: hpOf(DAHU.hits, 18), atk: 22, def: 18, spd: 22, speed: 0.8, reach: 120, every: 1.6, band: "medium", hits: DAHU.hits, tall: 62,
    moves: ["dahu_charge", "dahu_stones"], look: { fill: "#9babb2", hi: "#ffffff" } }) },
  bosses: { dahu: { id: "dahu", area: "pass", drops: "ledge_bell", sign: { kind: "lopsided_track", step: 40, looks: 2 } } },
  keys: { ledge_bell: { name: "Ledge bell", from: "dahu", got: "A dented goat bell! Hung in the right place, it will ring again.", look: "#ab947a" } },
  moves: [
    row("dahu_charge", "Ring Charge", "gale", 46, { kind: "line", w: 22, len: 170 }, { warn: 0.9, push: 40, after: "dahu_charge", text: "It leaves its ring and runs through the middle. Step off the line, or jump it." }),
    row("dahu_stones", "Kick Stones", "stone", 46, { kind: "circles", n: 4, r: 17 }, { warn: 1, text: "It kicks stones in as it runs. Move off the marks." }),
  ],
  roles: { dahu: { think() {} } }, // (it does everything by its own clock, below)
  after: { dahu_charge: { landed({ f, z, api }) { runTo(z, api, 24); const s = f.adv; if (s) { s.mode = "wait"; s.at = api.time; } } } },
  tick: { dahu(ctx) {
    const { a, f, me, api } = ctx, h = a.h || 1 / 30, s = f.adv || (f.adv = {}), v = f.show || (f.show = { rig: "dahu", side: 1, gone: [] }), T = api.time;
    v.now = T; v.air = -1; v.dizzy = false;
    if (rest(ctx, s, v, T, DAHU, () => { s.mode = "wait"; s.at = T; answer(a, api, "It can't turn round. Run right out of its ring!"); })) return true;
    const low = f.hp < f.max * 0.5;
    if (s.mode === "wait") { v.pose = null; if (T > s.at + 0.7) { f.act = null; lap(s, f, me, T); } return !f.act; }
    if (s.mode === "charge") { v.pose = null; if (!f.act && T > s.at + 2) { s.mode = "wait"; s.at = T; } return false; }
    if (s.mode === "down") { v.pose = "down"; v.dizzy = true; if (T > s.at + (s.slip ? DAHU.slipS : DAHU.downS)) { s.slip = false; v.pose = null; s.mode = "wait"; s.at = T; } return true; }
    // round it goes
    const gx = me.x - s.c.x, gy = me.y - s.c.y, g = Math.hypot(gx, gy) || 1, step = Math.min(g, DAHU.drift * h);
    s.c.x += (gx / g) * step; s.c.y += (gy / g) * step;
    const outside = Math.hypot(me.x - s.c.x, (me.y - s.c.y) / DAHU.squash) > s.r + DAHU.out && T > s.t0 + 0.5;
    if (s.stop && !outside) { // stopped to kick
      v.pose = "kick"; v.t = 1 - (s.stop - T) / DAHU.stopS; if (T < s.stop) return true;
      s.stop = 0; s.leg++; s.until = T + DAHU.legS;
      if (s.leg >= DAHU.legs) { s.mode = "charge"; s.at = T; v.pose = null; f.act = null; f.nextAt = T; api.attack("dahu_charge"); return false; }
    }
    if (!outside && incoming(a, me)) { v.pose = "stand"; s.until += h; return true; } // (it pulls up and looks)
    s.r += (DAHU.r - s.r) * Math.min(1, h * 3); s.th += (low ? DAHU.quick : DAHU.w) * h;
    const x = s.c.x + Math.cos(s.th) * s.r, y = s.c.y + Math.sin(s.th) * s.r * DAHU.squash;
    v.pose = "run"; v.dir = Math.sign(x - f.x) || 1; f.face = v.dir;
    api.teleport(x, y);
    s.over = api.canStand(x, y) ? 0 : (s.over || 0) + h; // (a goat: over a rock or a pool it leaps)
    if (s.over) v.air = Math.min(0.5, s.over * 2);
    if (!s.last || away(f, s.last) > 13) { s.n = (s.n || 0) + 1; (v.prints || (v.prints = [])).push({ x: f.x, y: f.y, short: s.n % 2 === 0, at: T }); if (v.prints.length > 40) v.prints.shift(); s.last = { x: f.x, y: f.y }; }
    if (outside) { // out of the ring: it tries to turn
      s.mode = "down"; s.at = T; f.act = null;
      if (!api.fromMe(f.x, f.y)) { const p = nearest(api, f, me); api.teleport(p.x, p.y); }
      once(s, "fell", () => say(api, "It tried to turn round, and its short legs let it down. Now!"));
      return true;
    }
    if (T > s.until - 0.3 && !s.slipped && api.fromMe(f.x, f.y)) { s.slipped = s.slip = true; s.mode = "down"; s.at = T; f.act = null; f.face = v.dir = -v.dir; return true; } // (once, by itself, it tries to turn the other way: its short legs fold)
    if (T > s.until && api.fromMe(f.x, f.y)) { s.stop = T + DAHU.stopS; f.nextAt = T; f.act = null; api.attack("dahu_stones"); f.act = null; }
    return true;
  } },
  hurt: { dahu(ctx) { const s = ctx.f.adv || (ctx.f.adv = {}); s.hit = true; if (!ctx.burn) ctx.dmg *= s.mode === "down" ? DAHU.open : DAHU.strong; } },
};
function nearest(api, f, me) { for (let k = 1; k <= 10; k++) { const x = f.x + ((me.x - f.x) * k) / 10, y = f.y + ((me.y - f.y) * k) / 10; if (api.fromMe(x, y)) return { x, y }; } return { x: me.x, y: me.y }; } // (you stand in water, say: then right by you)
