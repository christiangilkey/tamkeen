// THE SI'LAT, the boss that turns into you (prototype "adv_boss_ideas"; the owner, 2026-12-24: "some really good, memorable
// bosses"). The Si'lat of the old Arabic tales is the cleverest of the jinn, a changer of shapes; hers is the Willow
// falls. Everything here is Adventure's own: her raid (raid.js) is another fight and is not touched. No card is asked.
//   she looks you over   a moment as herself, then leaves whirl and your own creature steps out of them
//   she is you           she watches what you do. The attack you have used most of your last few she knows by heart: it
//                        does half as much to her, and she sends it back at you, drawn on the ground like any other.
//                        Do something else and it counts in full. When she has sent one back her own face slips out:
//                        the opening, longer if she missed you
//   there are two of you from half her health, now and then: she and a bush in your shape. She has NO SHADOW, and small
//                        THORNS come up where she steps; the bush has a shadow and keeps still. Strike her and she is
//                        found out: that blow counts for much more and she reels. Strike the bush and she feels a
//                        little of it, and it goes up in thorns (a ring you can walk out of). Nobody has to wait: after
//                        a few seconds she attacks, and that gives her away too
// No screen code, and nothing imported from the battle or the foes' tables. Her drawing: advboss-silat-draw.js.

import { HIT_UP, answer, away, once, pending, row, say } from "./advmini-kit.js";

/** Every number of the fight that may still move (tools/game_sim/silat-sim.mjs measures them). */
export const SILAT = {
  hp: 650, atk: 25, def: 18, every: 2.2,             // (today's Si'lat: 590, 19, 18, 2.6; a player who changes attacks and finds her strikes harder now)
  arriveS: 1.1, turnS: 0.8,                          // as herself; the leaves
  memory: 6, knows: 0.6, least: 3,                   // she knows an attack that is this share of your last `memory`, once used `least` times
  known: 0.5, slip: 1.5,                             // what a hit counts for: with the attack she knows; while her face shows
  slipS: 1.4, slipMissS: 2.4,                        // how long it shows: she hit you; she missed
  two: 0.6, twoEvery: 9, twoS: 5,                   // the bush trick: from this share of her health; how often; how long before she gives herself away
  hideS: 0.6, apart: 62,                             // gone among the leaves; how far from you each of the two stands
  found: 3, foundS: 3, bush: 0.4,                  // the blow that finds her; how long she reels; what a hit on the bush does to her
  stepPx: 11, stepS: 5, paceEvery: 1.1, pace: 16,    // a sprout this often as she walks, how long it stays; her small steps beside the bush
  reach: 140,
};
const MOVE_OF = { // how one of your attacks looks when she sends it back (livebattle.js forms)
  line: ["shot", "homing", "orb", "skyorb", "beam", "sling"], rush: ["dash", "slam", "slash", "throw", "boomerang", "zigzag"], near: ["cone", "ring", "burst", "orbit"], leap: ["drop", "skydive", "leap", "burrow", "blink", "hops"],
};
export const echoOf = (form) => `silat_${Object.keys(MOVE_OF).find((k) => MOVE_OF[k].includes(form)) || "line"}`;
export const ECHOES = ["silat_line", "silat_rush", "silat_near", "silat_leap"];
export const SILAT_MOVES = [
  row("silat_line", "Your Own Shot", "grove", 60, { kind: "line", w: 26, len: 170 }, { warn: 1.2, after: "silat_echo", text: "She sends your own attack back along a line. Step off it." }),
  row("silat_rush", "Your Own Rush", "grove", 60, { kind: "line", w: 28, len: 130 }, { warn: 1.2, push: 24, after: "silat_echo", text: "She comes at you as you come at her. Step off the line." }),
  row("silat_near", "Your Own Sweep", "grove", 60, { kind: "cone", deg: 100, r: 78 }, { warn: 1.45, after: "silat_echo", text: "She strikes in front of her as you do. Get back, or round behind her." }),
  row("silat_leap", "Your Own Leap", "grove", 60, { kind: "circle", r: 32, at: "target" }, { warn: 1.35, after: "silat_echo", text: "She leaps where you stand. Leave the circle." }),
  row("silat_thorns", "Bush of Thorns", "grove", 44, { kind: "circle", r: 36, at: "self" }, { warn: 1.3, text: "It was only a bush, and it goes up in thorns. Get out of the ring." }),
];
/** Her row in GUARDIANS (advfoes.js), in place of `willow` while the prototype is on. */
export const SILAT_ROW = {
  boss: "silat", name: "The Si'lat", element: "grove", hp: SILAT.hp, atk: SILAT.atk, def: SILAT.def, spd: 16, speed: 0.6, size: 96, reach: SILAT.reach, every: SILAT.every, letters: 60,
  moves: ["thorn_lash", "bramble_snare", "silat_line"], choose: "guardian", phases: [{ at: 1, moves: ["thorn_lash", "bramble_snare", "silat_line"] }],
  role: "silat", tick: "silat", hurt: "silat", fair: true,
};
/** The bush in your shape: a foe of its own, so it can be walked up to, tapped and struck like her. */
export const SILAT_FOES = {
  silat_bush: { name: "The Si'lat", family: "local", element: "grove", size: 48, hp: 999, atk: 1, def: SILAT.def, spd: 1, speed: 0, role: "silat_bush", tick: "silat_bush", hurt: "silat_bush", reach: 0, keep: 0, every: 99, letters: 0, rooted: true,
    moves: ["silat_thorns", "silat_thorns"], nameless: true, part: true, fresh: true, traits: {}, left: null, ground: null, tier: 1, look: { fill: "#239063", hi: "#91db69" } },
};

const mem = (f) => f.adv || (f.adv = { mode: "arrive", at: null, seen: 0, used: [], last: null });
/** What the drawing needs (advbattle.js foeView hands it on). */
const show = (f) => f.show || (f.show = { silat: "self", t: 0, steps: [], knows: false, burst: null });
const tally = (used) => used.reduce((by, id) => ({ ...by, [id]: (by[id] || 0) + 1 }), {});
/** The one you have used most lately (the latest of equals), for her to send back. */
export function most(used) {
  const by = tally(used); let best = null;
  for (const id of used) if (!best || by[id] >= by[best]) best = id;
  return best;
}
/** The attack of yours she knows by heart, or null. */
export function known(used) {
  const id = most(used), n = id ? tally(used)[id] : 0;
  return n >= SILAT.least && n / used.length >= SILAT.knows ? id : null;
}
const bushOf = (a, f) => a.foes.find((o) => o.kind === "silat_bush" && o.of === f.id);
function dropBush(ctx, { thorns = false } = {}) {
  const { a, f, api } = ctx, b = bushOf(a, f), v = show(f);
  if (!b) return;
  a.foes = a.foes.filter((o) => o !== b);
  if (a.engaged === b.id) a.engaged = null;
  if (a.picked === b.id) a.picked = null;
  v.burst = { x: b.x, y: b.y, at: api.time };
  if (thorns) { const mv = SILAT_MOVES.find((m) => m.id === "silat_thorns"); a.zones.push({ id: ++a.seq, kind: "circle", x: b.x, y: b.y - HIT_UP, r: mv.zone.r, move: mv.id, element: mv.element, foe: f.id, t: 0, warn: mv.warn, landed: false, hit: false, look: null, after: null, ...(a.jumpOn ? { high: false } : {}) }); }
}
/** Her own face slips out: she stands dazed, and every hit counts for more. */
function slip(ctx, s, secs) {
  const { f, api } = ctx;
  s.mode = "slip"; s.until = api.time + secs; f.act = null;
  f.nextAt = Math.max(f.nextAt, s.until + 0.9);
}
const paceOk = (api, x, y) => api.canStand(x, y) && api.clearAt(x, y);
/** Somewhere open, `r` px or so from the player, with nothing between, and no more than `up` px above them (what she says
 * is written across the top of the screen, and would lie over it; with a screen, `clearAt` knows just where). Always in plain
 * sight: no tree in front, and nothing of the screen's over it (advsight.js). */
function placeBy(ctx, ang, r, up) {
  const { me, api } = ctx;
  for (const k of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) for (const q of [1, 0.8, 1.2, 1.35]) {
    const x = me.x + Math.cos(ang + k) * r * q, y = me.y + Math.sin(ang + k) * r * q * 0.8;
    if (y > me.y - up && api.canStand(x, y) && api.canStand(x + 10, y) && api.canStand(x - 10, y) && !api.blocked(me.x, me.y - HIT_UP, x, y - HIT_UP) && api.clearAt(x, y) && [1, -1].some((o) => paceOk(api, x + o * SILAT.pace, y))) return { x, y };
  }
  return null;
}

export const SILAT_ROLES = {
  silat: { think(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f);
    if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
    if (d > 74) api.follow({ x: me.x, y: me.y }, 1);
    if (d > SILAT.reach || !api.canAttack() || pending(a, f)) return;
    // what you do most comes back every other time; between them her own two, never the same one twice running
    const fav = most(s.used), own = ["thorn_lash", "bramble_snare"].filter((id) => id !== s.last);
    const id = fav && !s.echo ? echoOf(a.formOf(fav)) : own[Math.floor(api.rand() * own.length)];
    s.echo = ECHOES.includes(id); s.last = id;
    api.attack(id);
  } },
  silat_bush: { think() {} },
};
export const SILAT_AFTER = {
  /** She has sent it back: after a rush or a leap she is where it ended, and either way her own face slips out. */
  silat_echo: { landed(ctx) {
    const { f, z, api } = ctx, s = mem(f);
    if (z.move === "silat_leap" && api.canStand(z.x, z.y + HIT_UP)) api.moveTo(z.x, z.y + HIT_UP);
    if (z.move === "silat_rush") for (let k = z.len; k > 20; k -= 10) { const x = z.x + z.dx * k, y = z.y + HIT_UP + z.dy * k; if (api.canStand(x, y)) { api.moveTo(x, y); break; } }
    s.struck = z; s.struckAt = api.time;
  } },
};
export const SILAT_TICK = {
  silat(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f), v = show(f), T = api.time, turnS = a.drawn ? 1.3 : SILAT.turnS; // (in her new pictures the curtain takes that long to shut: prototype adv_boss_art)
    if (s.at == null) { s.at = T; f.nextAt = T + SILAT.arriveS + turnS + 1; }
    if ((f.rose || 0) !== (s.rose || 0)) { s.rose = f.rose; if (s.mode === "you" || s.mode === "turn") { s.mode = "turn"; s.at = T; f.nextAt = Math.max(f.nextAt, T + turnS + 0.6); } } // (she lay there as herself: once she is up she turns into you again)
    // what she has seen you do
    const mine = a.myLast;
    if (mine && mine.n !== s.seen) { s.seen = mine.n; s.used.push(mine.id); if (s.used.length > SILAT.memory) s.used.shift(); }
    s.fav = known(s.used); v.knows = !!s.fav;
    if (s.fav) once(s, "toldKnows", () => answer(a, api, "She knows that attack by heart now. Try another one.", "She knows that attack by heart now."));
    // the thorns that come up where she steps (never where the bush stands)
    v.now = T;
    while (v.steps.length && T - v.steps[0].at > SILAT.stepS) v.steps.shift();
    if ((s.mode === "you" || s.mode === "two") && (!s.step || away(s.step, f) > SILAT.stepPx)) { s.step = { x: f.x, y: f.y }; v.steps.push({ x: f.x, y: f.y, at: T }); if (v.steps.length > 18) v.steps.shift(); }
    if (v.burst && T - v.burst.at > 0.6) v.burst = null;

    if (s.mode === "arrive") {
      v.silat = "self";
      if (T < s.at + SILAT.arriveS) return true;
      s.mode = "turn"; s.at = T; say(api, "She looks you over, and turns into you!");
    }
    if (s.mode === "turn") { v.silat = "turn"; v.t = (T - s.at) / turnS; if (v.t < 1) return true; s.mode = "you"; }
    if (s.mode === "slip") {
      v.silat = "slip"; f.dizzy = Math.max(f.dizzy || 0, 0.12);
      if (T < s.until) return true;
      s.mode = "turn"; s.at = T; v.t = 0; f.dizzy = 0;
      return true;
    }
    if (s.mode === "hide") {
      v.silat = "hide"; v.t = (T - s.at) / SILAT.hideS;
      if (v.t < 1) return true;
      api.hide(false);
      const spots = [], up = a.seeing ? 60 : 14;
      for (let k = 0; k < 60 && !spots.length; k++) { const ang = api.rand() * Math.PI * 2, p = placeBy(ctx, ang, SILAT.apart, up), q = p && placeBy(ctx, ang + Math.PI * (0.35 + 1.3 * api.rand()), SILAT.apart, up); if (p && q && away(p, q) > 58) spots.push(p, q); }
      const b = spots.length ? api.spawn("silat_bush", spots[1])[0] : null;
      if (!b) { s.mode = "you"; f.nextAt = T + 1; return true; } // (no room for two in plain sight: she comes back alone, and tries again later)
      if (api.rand() < 0.5) spots.reverse();
      api.teleport(spots[0].x, spots[0].y);
      Object.assign(b, { x: spots[1].x, y: spots[1].y, of: f.id, hp: f.hp, max: f.max, level: f.level, face: spots[1].x > me.x ? -1 : 1, state: "chase", show: { silat: "bush" } });
      s.mode = "two"; s.at = T; s.home = { x: f.x, y: f.y }; s.step = null; s.paceAt = T + 0.3; s.paceTo = null; s.found = null; v.silat = "two";
      once(s, "toldTwo", () => (a.met.has("silat") ? say(api, "There are two of you!") : answer(a, api, "There are two of you! Only the bush has a shadow. The other one is her.", "There are two of you!", { taught: "silat" }))); // (the whole hint once ever; after that, finding her is the player's own)
      return true;
    }
    if (s.mode === "two") {
      const b = bushOf(a, f);
      v.silat = "two"; f.face = me.x < f.x ? -1 : 1;
      if (b && a.picked == null) { const db = away(b, me), other = a.engaged === f.id ? db + 8 < d : a.engaged === b.id ? d + 8 < db : true; if (other) a.engaged = db < d ? b.id : f.id; } // (the aim goes to the one you walk up to; a tap picks one, as always)
      if (b) { b.hp = f.hp; b.max = f.max; b.face = me.x < b.x ? -1 : 1; }
      if (s.found === "her") { dropBush(ctx); s.found = null; s.twoAt = T; slip(ctx, s, SILAT.foundS); once(s, "toldFound", () => say(api, "You found her! Now, while she reels!")); return true; }
      if (s.found === "bush") { dropBush(ctx, { thorns: true }); s.found = null; s.twoAt = T; s.mode = "you"; f.nextAt = T + 1.9; once(s, "toldBush", () => answer(a, api, "Only a bush! She is the one with no shadow, where thorns come up.", "Only a bush!")); return true; }
      if (!b) { s.twoAt = T; s.mode = "you"; f.nextAt = Math.max(f.nextAt, T + 0.4); return false; }
      if (T > s.at + SILAT.twoS) { s.twoAt = T; dropBush(ctx); s.mode = "you"; f.nextAt = T; return false; } // (tired of waiting, she comes at you)
      if (T > s.paceAt) { s.paceAt = T + SILAT.paceEvery; s.paceTo = { x: s.home.x + (away(f, s.home) > 5 ? 0 : (api.rand() < 0.5 ? -1 : 1) * SILAT.pace), y: s.home.y + (api.rand() - 0.5) * 8 }; if (!paceOk(api, s.paceTo.x, s.paceTo.y)) s.paceTo = { x: s.home.x * 2 - s.paceTo.x, y: s.home.y }; if (!paceOk(api, s.paceTo.x, s.paceTo.y)) s.paceTo = { ...s.home }; } // (never a step behind a tree)
      v.walks = !!s.paceTo && away(f, s.paceTo) > 2;
      if (v.walks) api.walkTo(s.paceTo, 0.5);
      return true;
    }
    // she is you
    v.silat = "you";
    if (s.struck && T > s.struckAt + 0.12) { const hit = s.struck.hit; s.struck = null; slip(ctx, s, hit ? SILAT.slipS : SILAT.slipMissS); once(s, "toldSlip", () => answer(a, api, "Her own face slipped out. Hit her now!", "Her own face slipped out.")); return true; }
    if (f.hp <= f.max * SILAT.two && !f.act && !pending(a, f) && !api.shielded() && d < 200 && T > (s.twoAt ? s.twoAt + SILAT.twoEvery : 0)) {
      s.mode = "hide"; s.at = T; s.twoAt = T; v.silat = "hide"; v.t = 0; v.burst = null; api.hide(true);
      return true;
    }
    return false;
  },
  /** The bush does nothing at all, and goes when she does. */
  silat_bush({ a, f }) {
    const o = a.foes.find((x) => x.id === f.of);
    if (!o || o.leave || o.worn) a.foes = a.foes.filter((x) => x !== f);
    return true;
  },
};
export const SILAT_HURT = {
  silat(ctx) {
    const { a, f } = ctx, s = mem(f);
    if (ctx.burn) { if (f.hp <= ctx.dmg) dropBush(ctx); return; } // (a fire on the ground finds nobody out)
    let k = 1;
    if (s.mode === "two" && !s.found) { s.found = "her"; k = SILAT.found; } else if (s.mode === "slip") k = SILAT.slip;
    if (k !== SILAT.found && s.fav && a.myLast && a.myLast.id === s.fav) k *= SILAT.known;
    ctx.dmg *= k;
    if (s.found === "her" || f.hp <= ctx.dmg) dropBush(ctx); // (at once: after the last blow nothing of hers moves on)
  },
  silat_bush(ctx) {
    const { a, f, api } = ctx, o = a.foes.find((x) => x.id === f.of), s = o && mem(o);
    if (!ctx.burn && s && s.mode === "two" && !s.found) { s.found = "bush"; api.pass(o, ctx.dmg * SILAT.bush, true); if (o.hp <= 0 || o.leave || o.worn) dropBush({ ...ctx, f: o }); }
    ctx.dmg = 0;
  },
};
