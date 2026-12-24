// The new bosses' fights (prototype "adv_bosses_new"): their rows, attacks and behaviour. No screen code, and nothing
// imported from advbattle.js or advfoemoves.js: those two take these tables in (advfoes.js GUARDIANS, advfoemoves.js
// FOE_MOVES, ROLES, TICK, HURT, AFTER). The body and its poses are in advboss-witness.js.
//
// El Testigo ("the witness"), the boss of Cíbola, the red canyon; `witness` in the code. The one thing to learn: IT WEARS ITS ONLY SOFT SPOT UNDER THE DISC. It bowls
// the disc at you (jump it, or step off the line), and until the disc has rolled back its chest is open and every hit
// counts for half as much again. How the fight goes:
//   asleep      a carved pillar by the Waystone, there from the start of the area; it wakes when the Waystone does
//   four limbs  the stamp (a mark where you stand; then a crack runs on along the ground), the low sweep, the disc
//   worn down   at 3/4, 1/2 and 1/4 of its health a limb gives way and it goes down on that side for a moment. That is
//               the opening the finishing move is for (adventure-contracts.md: guardians' `breaks`, `f.worn`): the
//               limb breaks off as it gets up. With no finishing moves in the game it breaks by itself after DOWN_S
//   two limbs   it drops its lowest block and hauls itself along by its arms; the sweep is gone, falling rock comes
//   one limb    it can't walk any more: the disc and the falling rock from where it lies
// A broken limb lies where it fell with old writing on it: stand there and answer ONE real card (reading it out) and
// the witness stops and listens for LISTEN_S, its chest open. Answering counts, never whether it was right.
import { LIMB_ORDER } from "./advboss-witness.js";
import { MEANS2, NAMES2 } from "./advfoes2.js";

/** Every number of the fight that may still move (tools/game_sim/adventure-newfoes-sim.mjs measures them). */
export const WITNESS_TUNE = {
  hp: 620, atk: 33, def: 18, every: 2.2,
  speed: { 0: 0.36, 1: 0.34, 2: 0 },  // a share of a creature's walk, by how far the fight is on
  breaks: [0.75, 0.5, 0.25],          // a limb goes as its health passes each (the contracts' guardian breaks)
  wakeS: 3.4, downS: 1.8,             // how long it takes to wake; how long it stays down when nothing finishes it
  open: 1.5,                          // a hit on its open chest counts this much
  discOut: 1.1, discBack: 0.9,        // the disc: how long before it turns, and its warning on the way back
  listenS: 6,
};
/** Which area each new boss belongs to. Off (or an area not here), the area keeps its guardian. */
export const BOSS_OF = { wells: "witness", canyon: "witness" };

const row = (id, name, element, power, zone, opts) => ({ id, name, element, power, zone, warn: 1, then: null, after: null, foeOnly: true, ...opts });
export const BOSS_FOE_MOVES = [
  row("witness_stamp", "Heavy Stamp", "stone", 46, { kind: "circle", r: 27, at: "target" }, { warn: 1.25, push: 22, after: "witness_stamp", text: "It lifts one long limb over you, then brings it down. Leave the mark, and mind the crack that runs on past it." }),
  row("witness_crack", "Ground Crack", "stone", 24, { kind: "row", n: 5, r: 13, step: 0.09 }, { warn: 0.5, text: "A crack runs along the ground from the stamp. Jump it, or step to the side." }),
  row("witness_sweep", "Long Sweep", "stone", 36, { kind: "cone", deg: 130, r: 88 }, { warn: 1.15, push: 30, text: "It draws one limb back and drags it low across the ground in front of it. Jump it, or get back." }),
  row("witness_disc", "Rolling Disc", "stone", 38, { kind: "line", w: 24, len: 250 }, { warn: 1.15, after: "witness_disc", text: "It takes the disc off its chest and bowls it along a line. Jump it or step off the line, and hit its open chest until the disc is back." }),
  row("witness_disc_back", "Disc Back", "stone", 30, { kind: "line", w: 24, len: 250 }, { warn: 0.9, text: "The disc rolls back the way it came. Stay off its line." }),
  row("witness_rocks", "Falling Rock", "stone", 32, { kind: "circles", n: 6, r: 21 }, { warn: 1.35, text: "It drops its weight on both front limbs and the rock above comes loose. Move off the circles." }),
];

/** Its row in GUARDIANS (advfoes.js): three moves, and the falling rock from half its health. */
export const WITNESS_ROW = {
  boss: "stone_witness", name: NAMES2.witness, means: MEANS2.witness, element: "stone", hp: WITNESS_TUNE.hp, atk: WITNESS_TUNE.atk, def: WITNESS_TUNE.def, spd: 16, speed: WITNESS_TUNE.speed[0], size: 128, tall: 116, reach: 180,
  moves: ["witness_stamp", "witness_sweep", "witness_disc", "witness_rocks"], every: WITNESS_TUNE.every, letters: 60, art: "parts", rig: "witness", asleep: true,
  choose: "guardian", role: "witness", tick: "witness", wornTick: true, hurt: "witness", breaks: [...WITNESS_TUNE.breaks, 0],
  phases: [{ at: 1, moves: ["witness_stamp", "witness_sweep", "witness_disc"] }, { at: 0.5, moves: ["witness_stamp", "witness_disc", "witness_rocks"], open: "witness_rocks" }, { at: 0.25, moves: ["witness_disc", "witness_rocks"], open: "witness_disc" }],
};

const mem = (f) => f.adv || (f.adv = {});
/** What the drawing needs to know (advbattle.js foeView passes it on as `show`). */
const show = (f) => f.show || (f.show = { rig: "witness", pose: null, limb: null, gone: [], cracked: [], disc: true, open: false, limbs: {} });
/** Zones of a move laid straight down, outside its own attack (the crack after the stamp, the disc on its way back). */
function lay(ctx, mv, from, shapes) {
  const { a, f } = ctx;
  for (const s of shapes) a.zones.push({ id: ++a.seq, move: mv.id, element: mv.element, foe: f.id, t: 0, warn: mv.warn, landed: false, hit: false, look: null, after: null,
    ...(from.miss ? { miss: true } : {}), ...("high" in from ? { high: false } : {}), ...("lv" in from ? { lv: from.lv, onRamp: from.onRamp, cross: false } : {}), ...s });
}
const moveRow = (id) => BOSS_FOE_MOVES.find((m) => m.id === id);
const inMap = (a, v, max) => Math.max(8, Math.min(max - 8, v));

export const BOSS_AFTER = {
  /** The stamp lands: a crack runs on from it, straight away from the witness. */
  witness_stamp: {
    landed(ctx) {
      const { a, f, z } = ctx, mv = moveRow("witness_crack"), d = Math.hypot(z.x - f.x, z.y - f.y) || 1, ux = (z.x - f.x) / d, uy = (z.y - f.y) / d;
      const out = [];
      for (let i = 1; i <= mv.zone.n; i++) out.push({ kind: "circle", x: inMap(a, z.x + ux * (18 + i * 21), a.width), y: inMap(a, z.y + uy * (18 + i * 21), a.height), r: mv.zone.r, warn: mv.warn + i * mv.zone.step });
      lay(ctx, mv, z, out);
    },
  },
  /** The disc is out: it turns at the end of its line and comes back (TICK.witness lays that line). */
  witness_disc: { landed(ctx) { const { f, z, api } = ctx, s = mem(f); s.disc = { at: api.time, back: api.time + WITNESS_TUNE.discOut, line: { x: z.x, y: z.y, dx: z.dx, dy: z.dy, len: z.len, miss: z.miss, ...("high" in z ? { high: false } : {}), ...("lv" in z ? { lv: z.lv, onRamp: z.onRamp } : {}) } }; } },
};

export const BOSS_ROLES = {
  /** It walks up slowly, stamps and sweeps what is near, and bowls the disc or shakes the rock down on what is not. */
  witness: {
    think(ctx) {
      const { f, me, d, api } = ctx, s = mem(f), stage = Math.max(0, f.stage || 0);
      if (s.disc) return; // (it waits for the disc)
      const speed = WITNESS_TUNE.speed[Math.min(2, stage)] / WITNESS_TUNE.speed[0];
      if (speed > 0 && d > 78) api.follow({ x: me.x, y: me.y }, speed);
      if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
      if (!api.canAttack() || d > 180) return;
      const id = CHOOSE_WITNESS(ctx);
      if (id) api.attack(id);
    },
  },
};
/** Whether a limb can really come down there: its joints only turn so far, so not straight behind it, nor far below it on
 * the screen (measured: inside this the drawn foot is within 18 px of the mark's middle, the mark being 27 across). */
export const canStamp = (dx, dy) => (dx / 105) ** 2 + ((dy - 12) / 54) ** 2 <= 1 && !(dy < -12 && Math.abs(dx) < 36);
/** Near: the stamp or the sweep. Out of a limb's reach: the disc, or the falling rock once it has it. Entering a phase it opens with that phase's move. */
export function CHOOSE_WITNESS(ctx) {
  const { f, info, me, d, api } = ctx, s = mem(f), share = f.hp / Math.max(1, f.max);
  let k = 0;
  info.phases.forEach((p, i) => { if (share <= p.at) k = i; });
  const p = info.phases[k];
  if (s.phase !== k) { s.phase = k; f.stage = k; if (p.open) return (s.last = p.open); }
  const reach = d <= 104 ? p.moves.filter((m) => m !== "witness_stamp" || canStamp(me.x - f.x, me.y - f.y)) : p.moves.filter((m) => m === "witness_disc" || m === "witness_rocks");
  const pool = reach.filter((m) => m !== s.last || reach.length === 1); // (never the same one twice running)
  return (s.last = pool[Math.floor(api.rand() * pool.length)] || null);
}

export const BOSS_TICK = {
  /** Waking, going down as a limb gives way, the disc's way back, listening. True: it does nothing else this moment. */
  witness(ctx) {
    const { a, f, api } = ctx, s = mem(f), v = show(f), T = api.time;
    if (s.wakeAt == null) { s.wakeAt = T; f.nextAt = Math.max(f.nextAt, T + WITNESS_TUNE.wakeS + 0.7); api.event({ kind: "boss-wake", x: f.x, y: f.y }); }
    if (f.worn) s.disc = null; // (worn down, adv_finishers: nothing of its attack goes on)
    v.open = !!s.disc || T < (s.listenUntil || 0);
    v.disc = !s.disc;
    if (T < s.wakeAt + WITNESS_TUNE.wakeS) { v.pose = "wake"; v.t = (T - s.wakeAt) / WITNESS_TUNE.wakeS; f.rising = true; return true; }
    v.pose = null; f.rising = false;
    if (f.act && f.act.move !== s.actMove) s.actMove = f.act.move;
    // the disc comes back along its own line
    if (s.disc && T >= s.disc.back) {
      const L = s.disc.line, mv = moveRow("witness_disc_back");
      if (!s.disc.laid) { s.disc.laid = true; lay(ctx, mv, L, [{ kind: "line", x: L.x + L.dx * L.len, y: L.y + L.dy * L.len, dx: -L.dx, dy: -L.dy, w: mv.zone.w, len: L.len, blocked: false }]); }
      else if (T >= s.disc.back + mv.warn + 0.35) s.disc = null;
    }
    if (s.disc) { const D = s.disc, L = D.line, mv = moveRow("witness_disc_back"), out = Math.min(1, (T - D.at) / 0.45), home = D.laid ? Math.max(0, Math.min(1, (T - D.back - mv.warn) / 0.35)) : 0, k = out - home; v.roll = { x: L.x + L.dx * L.len * k, y: L.y + L.dy * L.len * k, turn: Math.floor((T - D.at) * 14) % 8, still: out >= 1 && home <= 0 }; } else v.roll = null;
    // a limb gives way as its health passes a break
    const share = f.hp / Math.max(1, f.max), near = 0.6 / Math.max(1, f.max), passed = WITNESS_TUNE.breaks.filter((b) => share <= b + near).length; // (`near`: a worn-down guardian stops at the break to the nearest whole point of health)
    if (!s.down && passed > v.gone.length && v.gone.length < LIMB_ORDER.length) {
      const limb = LIMB_ORDER[v.gone.length];
      s.down = { limb, until: T + WITNESS_TUNE.downS };
      a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed); // (what it was about to do goes with the limb)
      f.act = null; f.repeat = null; s.disc = null;
      api.event({ kind: "boss-limb", limb, x: f.x, y: f.y });
    }
    if (s.down) {
      v.pose = "down"; v.limb = s.down.limb;
      const over = f.worn ? false : s.wasWorn ? true : T >= s.down.until; // (worn down, adv_finishers: it is down for as long as that lasts)
      s.wasWorn = !!f.worn || s.wasWorn;
      f.dizzy = Math.max(f.dizzy || 0, 0.15);
      if (!over) return true;
      const limb = s.down.limb;
      s.down = null; s.wasWorn = false; f.dizzy = 0; v.limb = null;
      if (share > WITNESS_TUNE.breaks[v.gone.length] + near) { if (!v.cracked.includes(limb)) v.cracked.push(limb); } // (it got its breath back: cracked, still on)
      else breakOff(ctx, limb);
      f.nextAt = Math.max(f.nextAt, T + 0.9);
    }
    if (f.worn) { v.pose = "down"; v.limb = "fl"; f.dizzy = Math.max(f.dizzy || 0, 0.15); return true; } // (its last opening: on the one limb it has left)
    // someone reads the writing on a broken limb out loud: it stops and listens
    for (const t of a.things) if (t.of === f.id && t.lit && !t.heard) { t.heard = true; s.listenUntil = T + WITNESS_TUNE.listenS; f.act = null; a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed); api.event({ kind: "boss-listen", x: f.x, y: f.y }); }
    if (T < (s.listenUntil || 0)) { v.pose = "listen"; f.nextAt = Math.max(f.nextAt, s.listenUntil + 0.6); return true; }
    return false;
  },
};
/** The limb is off: it lies on the ground beside the witness, its writing up (a word stone's one real card). */
function breakOff(ctx, limb) {
  const { a, f, api } = ctx, v = show(f), s = limb.endsWith("l") ? -1 : 1;
  v.gone.push(limb);
  v.cracked = v.cracked.filter((x) => x !== limb);
  let at = null;
  for (const [dx, dy] of [[62, 6], [56, 42], [74, -32], [30, 58], [30, -48], [100, 10], [104, 46]]) if (api.canStand(f.x + s * dx, f.y + dy) && !a.things.some((t) => t.of === f.id && Math.hypot(t.x - f.x - s * dx, t.y - f.y - dy) < 34)) { at = { x: f.x + s * dx, y: f.y + dy }; break; }
  if (at) a.things.push({ id: ++a.seq, kind: "stone", look: "limb", of: f.id, x: Math.round(at.x), y: Math.round(at.y), open: false, told: false, secret: false });
  api.event({ kind: "boss-break", limb, x: f.x + s * 40, y: f.y });
}
export const BOSS_HURT = {
  /** Its open chest is the soft spot. */
  witness(ctx) {
    const { f, api } = ctx;
    if (show(f).open && !ctx.burn) { ctx.dmg *= WITNESS_TUNE.open; api.event({ kind: "boss-open-hit", x: f.x, y: f.y - 40 }); }
  },
};

/** A thing marked `secret` only so that nobody can press it: a boss's statue or plinth, what lies about a mini boss's
 * nest, a moment (advmoments.js) whose time hasn't come. Nothing that shows hidden things points at these. */
export const onlyThere = (t) => t.of != null || t.kind === "sleeping_boss" || t.kind === "boss_plinth" || (!!t.moment && !t.on);

// ---------- asleep by the Waystone, and waking (called by advbattle.js) ----------
/** The statue, set down with the area's things: at the map's own `bossSpot` (in front of the canyon's temple), or
 * beside the Waystone, where every guardian comes. Nothing without a boss that sleeps. */
export function placeSleeper(a, info, stand) {
  if (!info || !info.asleep) return null;
  const w = a.things.find((t) => t.kind === "waystone"), spot = a.map.bossSpot;
  const at = spot && stand(spot.x, spot.y) ? { x: spot.x, y: spot.y } : w ? [[64, -26], [-64, -26], [70, 14], [-70, 14], [0, -52]].map(([dx, dy]) => ({ x: w.x + dx, y: w.y + dy })).find((p) => stand(p.x, p.y)) || null : null;
  if (!at) return null;
  const t = { id: ++a.seq, kind: "sleeping_boss", rig: info.rig, x: Math.round(at.x), y: Math.round(at.y), secret: true, open: false, told: false }; // (`secret`: never offered as something to use, advbattle.js nearThing)
  a.things.push(t);
  return t;
}
/** Where the boss stands up: its statue's own spot (the statue goes; its low plinth stays). */
export function wakeSleeper(a) {
  const t = a.things.find((x) => x.kind === "sleeping_boss");
  if (!t) return null;
  t.kind = "boss_plinth";
  return { x: t.x, y: t.y };
}
/** Beaten: a pillar again, whole of what is left of it, quiet, where it stopped. */
export function restSleeper(a, f) {
  const info = f.show;
  if (!info || info.rig !== "witness") return;
  for (const t of a.things) if (t.of === f.id) { t.open = true; t.heard = true; } // (nobody left to read to)
  a.things.push({ id: ++a.seq, kind: "sleeping_boss", rig: "witness", x: Math.round(f.x), y: Math.round(f.y), secret: true, open: false, told: true, gone: [...info.gone], from: a.inst.time + 1.1 });
}
