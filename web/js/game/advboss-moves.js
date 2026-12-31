// The new bosses' fights (prototype "adv_bosses_new"): their rows, attacks and behaviour. No screen code, and nothing
// imported from advbattle.js or advfoemoves.js: those two take these tables in (advfoes.js GUARDIANS, advfoemoves.js
// FOE_MOVES, ROLES, TICK, HURT, AFTER). The body and its poses are in advboss-witness.js.
//
// El Testigo ("the witness"), the boss of Cíbola, the red canyon; `witness` in the code. Every bargain of the road was made
// before it and cut in stone, so that nobody could say later they had promised something else. The fog took the words.
// The one idea: IT ONLY WANTS TO HEAR THE OLD WORDS AGAIN, SO READ THEM TO IT (made over 2026-12-25; before, one hit its
// open chest while its disc was away).
//   asleep       a carved pillar in the middle of its court, four blank stones round it, there from the start of the area
//   the stones   one of them lights up with writing, the furthest from you still in sight: go there and read it out. That is ONE real
//                card, and answering is what counts, never whether it was right. It takes a big piece of the witness's
//                health, one of its limbs folds away and is stone again, and the word you read stays cut in the stone
//   its hands    two limbs folded, it can't walk any more. From now on the writing is on its own hand: it stamps at you, the
//                hand stays in the ground for a moment, and you step back in and read it there
//   the last     no limb left to strike with: it bows its head and does nothing more. The last words are on its chest.
//                Read them, and it has been listened to: it is a pillar again, and all the stones round it are lit
// Hitting it always hurts it, and folds its limbs too as its health goes, only slower. It is never stunned.
import { answer } from "./advmini-kit.js";
import { LIMB_ORDER, limbFor } from "./advboss-witness.js";
import { MEANS2, NAMES2 } from "./advfoes2.js";
import { junkLeft } from "./advboss-static.js";

/** Every number of the fight that may still move (tools/game_sim/boss-fixes-sim.mjs measures them). */
export const WITNESS_TUNE = {
  hp: 500, atk: 33, def: 18, every: 1.9,
  speed: 0.3, roam: 26,               // a share of a creature's walk; how far from the middle of its court it comes
  read: 0.1,                         // what a piece read out takes, a share of its health
  whole: 0.72, bowed: 1.5, last: 0.05,            // what a hit counts for; once it has bowed its head; what no hit takes it below before that
  folds: [0.7, 0.42, 0.2, 0.08],      // a limb folds by itself when its health has come down to this
  wakeS: 3.4, hearS: 0.5,             // how long it takes to wake; how long it bends to hear you once the word has struck
  strikeS: 0.6,                       // how long the word flies from where it was read to the limb it turns to stone
  restS: 2.6,                         // from its last word to its rest
  lights: 2.4,                        // how long after one stone the next lights up
  stuckS: 3.6, armS: 1.5,             // how long its hand stays in the ground; how long before the other arm strikes again
  afterS: 1,                          // ...and at least this long after a card on it was put away unanswered
  discOut: 1.1, discBack: 0.9,        // the disc: how long before it turns, and its warning on the way back
};
/** What one limb turned to stone means, under Jump (Chris, 2026-12-30: "it's not really clear to me what it did"): by how many
 * are stone now, read to it or only hit. The two at the back go first (LIMB_ORDER): those are its legs. */
export const LIMB_SAYS = {
  read: ["It heard you. One leg turned to stone, 3 to go.", "It heard you. 2 to go, and it can't walk any more.", "It heard you. One arm turned to stone, 1 to go.", "It bows its head. Read the last words on its chest."],
  hit: ["One leg turned to stone, 3 to go.", "2 to go, and it can't walk any more.", "One arm turned to stone, 1 to go.", "It bows its head. Read the last words on its chest."],
};
/** Where the four stones stand, from the middle of the court (a phone shows about 240 x 197 round the player). */
export const SLABS = [[-70, -34], [70, -34], [-70, 46], [70, 46]];
/** Which area each new boss belongs to. Off (or an area not here), the area keeps its guardian. */
export const BOSS_OF = { wells: "witness", canyon: "witness" };

const row = (id, name, element, power, zone, opts) => ({ id, name, element, power, zone, warn: 1, then: null, after: null, foeOnly: true, ...opts });
export const BOSS_FOE_MOVES = [
  row("witness_stamp", "Heavy Stamp", "stone", 46, { kind: "circle", r: 27, at: "target" }, { warn: 1.25, push: 22, after: "witness_stamp", text: "It lifts one long limb over you, then brings it down. Leave the mark, and mind the crack that runs on past it." }),
  row("witness_crack", "Ground Crack", "stone", 24, { kind: "row", n: 5, r: 13, step: 0.09 }, { warn: 0.5, text: "A crack runs along the ground from the stamp. Jump it, or step to the side." }),
  row("witness_sweep", "Long Sweep", "stone", 36, { kind: "cone", deg: 130, r: 88 }, { warn: 1.15, push: 30, text: "It draws one limb back and drags it low across the ground in front of it. Jump it, or get back." }),
  row("witness_disc", "Rolling Disc", "stone", 38, { kind: "line", w: 24, len: 250 }, { warn: 1.15, after: "witness_disc", text: "It takes the disc off its chest and bowls it along a line. Jump it or step off the line: it rolls back the same way." }),
  row("witness_disc_back", "Disc Back", "stone", 30, { kind: "line", w: 24, len: 250 }, { warn: 0.9, text: "The disc rolls back the way it came. Stay off its line." }),
  row("witness_rocks", "Tumbling Steps", "stone", 32, { kind: "circle", r: 23, at: "target" }, { warn: 1.35, text: "Two flights of steps break off and come tumbling past, big blocks first. Stand in the lane between them, or step right out." }),
];

/** Its row in GUARDIANS (advfoes.js). */
export const WITNESS_ROW = {
  boss: "stone_witness", name: NAMES2.witness, means: MEANS2.witness, element: "stone", hp: WITNESS_TUNE.hp, atk: WITNESS_TUNE.atk, def: WITNESS_TUNE.def, spd: 16, speed: WITNESS_TUNE.speed, size: 128, tall: 116, reach: 200,
  moves: ["witness_stamp", "witness_sweep", "witness_disc", "witness_rocks"], every: WITNESS_TUNE.every, letters: 60, art: "parts", rig: "witness", asleep: true,
  choose: "guardian", role: "witness", tick: "witness", wornTick: true, hurt: "witness", breaks: [...WITNESS_TUNE.folds.slice(0, 3), 0],
  phases: [{ at: 1, moves: ["witness_stamp", "witness_sweep", "witness_disc", "witness_rocks"] }],
};

const mem = (f) => f.adv || (f.adv = { reads: 0 });
/** What the drawing needs to know (advbattle.js foeView passes it on as `show`). `still`: the limbs folded away, in the
 * order they went; `stuck`: {limb, x, y} the hand in the ground; `heard`: the last word read, on its way to `limb`, there at
 * `hit`; `struck`: {limb, at} the limb it struck last; `cut`: {limb: the word cut in it}. */
const show = (f) => f.show || (f.show = { rig: "witness", pose: null, limb: null, still: [], stuck: null, heard: null, disc: true, now: 0 });
/** Zones of a move laid straight down, outside its own attack (the crack after the stamp, the disc on its way back). */
function lay(ctx, mv, from, shapes) {
  const { a, f } = ctx;
  for (const s of shapes) a.zones.push({ id: ++a.seq, move: mv.id, element: mv.element, foe: f.id, t: 0, warn: mv.warn, landed: false, hit: false, look: null, after: null,
    ...(from.miss ? { miss: true } : {}), ...("high" in from ? { high: !!s.high } : {}), ...("lv" in from ? { lv: from.lv, onRamp: from.onRamp, cross: false } : {}), ...s });
}
const moveRow = (id) => BOSS_FOE_MOVES.find((m) => m.id === id);
const inMap = (a, v, max) => Math.max(8, Math.min(max - 8, v));
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

/** The tumbling steps: two flights of three blocks each, the big one first, going past the player and on. One flight comes
 * right over where they stand, the other beside it, with a lane between the two. */
function tumble(ctx) {
  const { a, f, me, api } = ctx, z = a.zones.find((q) => q.foe === f.id && !q.landed && q.move === "witness_rocks" && q.t === 0);
  if (!z) return;
  const n = far(me, f) || 1, ux = (me.x - f.x) / n, uy = (me.y - f.y) / n, side = api.rand() < 0.5 ? -1 : 1, out = [];
  for (const off of [0, 54 * side]) [[-34, 21], [2, 18], [34, 14]].forEach(([along, r], i) => out.push({ kind: "circle", r, warn: z.warn + i * 0.2 + (off ? 0.1 : 0), flight: { ux, uy, i }, high: true,
    x: inMap(a, z.x + ux * along - uy * off, a.width), y: inMap(a, z.y + uy * along + ux * off, a.height) }));
  a.zones = a.zones.filter((q) => q !== z);
  lay(ctx, moveRow("witness_rocks"), z, out);
}

export const BOSS_AFTER = {
  /** The stamp lands: a crack runs on from it, straight away from the witness. Once it can't walk any more, the hand stays
   * in the ground, its writing up. */
  witness_stamp: {
    landed(ctx) {
      const { a, f, z, api } = ctx, s = mem(f), v = show(f), mv = moveRow("witness_crack"), d = Math.hypot(z.x - f.x, z.y - f.y) || 1, ux = (z.x - f.x) / d, uy = (z.y - f.y) / d;
      const out = [];
      for (let i = 1; i <= mv.zone.n; i++) out.push({ kind: "circle", x: inMap(a, z.x + ux * (18 + i * 21), a.width), y: inMap(a, z.y + uy * (18 + i * 21), a.height), r: mv.zone.r, warn: mv.warn + i * mv.zone.step });
      lay(ctx, mv, z, out);
      if (v.still.length < 2 || v.still.length > 3 || s.stuck) return;
      const limb = v.use || limbFor(z, f, v.still), at = { x: Math.round(z.x), y: Math.round(z.y + 4) };
      s.stuck = { limb, until: api.time + WITNESS_TUNE.stuckS, thing: words(ctx, { ...at, hand: true }) };
      v.stuck = { limb, ...at };
      f.nextAt = api.time + (v.still.length < 3 ? WITNESS_TUNE.armS : WITNESS_TUNE.stuckS + 0.4);
    },
  },
  /** The disc is out: it turns at the end of its line and comes back (TICK.witness lays that line). */
  witness_disc: { landed(ctx) { const { f, z, api } = ctx, s = mem(f); s.disc = { at: api.time, back: api.time + WITNESS_TUNE.discOut, line: { x: z.x, y: z.y, dx: z.dx, dy: z.dy, len: z.len, miss: z.miss, ...("high" in z ? { high: false } : {}), ...("lv" in z ? { lv: z.lv, onRamp: z.onRamp } : {}) } }; } },
};

/** Writing to be read out where there is no stone (its hand, its chest): a word stone's one real card. */
function words({ a, f }, o) { const t = { id: ++a.seq, kind: "stone", look: "limb", of: f.id, open: false, told: false, secret: false, lit: false, ...o }; a.things.push(t); return t.id; }
const drop = (a, id) => { a.things = a.things.filter((t) => t.id !== id); };

export const BOSS_ROLES = {
  /** It keeps to its court and strikes at whoever is in it: near, the stamp and the sweep; further off, the disc and the
   * steps. Never the same twice running. */
  witness: {
    think(ctx) {
      const { f, me, d, api } = ctx, s = mem(f), v = show(f);
      if (s.disc) return; // (it waits for the disc)
      if (v.still.length < 2 && d > 84 && far(f, s.at) < WITNESS_TUNE.roam) api.follow({ x: me.x, y: me.y }, 1);
      if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
      if (!api.canAttack() || d > WITNESS_ROW.reach) return;
      const id = CHOOSE_WITNESS(ctx);
      if (!id) return;
      v.use = id === "witness_stamp" ? limbFor(me, f, v.still) : null; // (which hand it is, for the drawing too)
      api.attack(id);
      if (id === "witness_rocks") tumble(ctx);
    },
  },
};
/** Whether a limb can really come down there: its joints only turn so far, so not straight behind it, nor far below it on
 * the screen (measured: inside this the drawn foot is within 18 px of the mark's middle, the mark being 27 across). */
export const canStamp = (dx, dy) => (dx / 105) ** 2 + ((dy - 12) / 54) ** 2 <= 1 && !(dy < -12 && Math.abs(dx) < 36);
/** Its next attack. With its writing on its own hands it stamps every other time, as long as it can reach. */
export function CHOOSE_WITNESS(ctx) {
  const { f, me, d, api } = ctx, s = mem(f), k = show(f).still.length, reach = canStamp(me.x - f.x, me.y - f.y);
  if (k >= 2 && reach && s.last !== "witness_stamp" && !s.stuck) return (s.last = "witness_stamp");
  const list = (d <= 92 ? [...(reach && !s.stuck ? ["witness_stamp"] : []), "witness_sweep", "witness_disc"] : ["witness_disc", "witness_rocks"])
    .filter((m) => !(k >= 3 && (m === "witness_sweep" || m === "witness_rocks")) && !(s.stuck && m === "witness_rocks"));
  const pool = list.filter((m) => m !== s.last || list.length === 1);
  return (s.last = pool[Math.floor(api.rand() * pool.length)] || null);
}

export const BOSS_TICK = {
  /** Waking, the stones, the words heard, the hand in the ground, the end. True: it does nothing else this moment. */
  witness(ctx) {
    const { a, f, me, api } = ctx, s = mem(f), v = show(f), T = api.time, W = WITNESS_TUNE;
    v.now = T;
    if (s.wakeAt == null) {
      s.wakeAt = T; s.at = { x: f.x, y: f.y }; s.lightAt = T + W.wakeS + 0.4;
      f.nextAt = Math.max(f.nextAt, T + W.wakeS + 1.2);
      for (const t of a.things) if (t.slab) t.of = f.id;
      api.event({ kind: "boss-wake", x: f.x, y: f.y });
    }
    v.disc = !s.disc;
    if (T < s.wakeAt + W.wakeS) { v.pose = "wake"; v.t = (T - s.wakeAt) / W.wakeS; f.rising = true; return true; }
    v.pose = null; f.rising = false;
    if (v.heard && T - v.heard.at > 1.4) v.heard = null;
    if (s.due && T >= s.due.at) strike(ctx);
    if (f.worn) { s.disc = null; v.disc = true; if (!reading(a, s)) letGo(ctx); v.pose = "down"; v.limb = LIMB_ORDER.find((l) => !v.still.includes(l)) || "fl"; return true; } // (worn down, adv_finishers: nothing of its attack goes on)
    for (const t of a.things) if (t.of === f.id && t.lit && !t.heard) { hear(ctx, t); if (f.leave) return true; }
    // a limb folds by itself as its health goes (with finishing moves: as each of its breaks is struck through)
    const share = f.hp / Math.max(1, f.max), due = a.finish ? f.brk || 0 : W.folds.filter((b) => share <= b).length;
    if (v.still.length < Math.min(4, due) && !(s.foldAt > T) && !reading(a, s)) { fold(ctx); s.foldAt = T + (due >= 4 ? 0.3 : 0.8); }
    if (a.finish) f.brk = Math.max(f.brk || 0, v.still.length); // (a limb read away is a break it no longer has)
    const k = v.still.length;
    if (k >= 4) return bow(ctx);
    // the disc comes back along its own line
    if (s.disc && T >= s.disc.back) {
      const L = s.disc.line, mv = moveRow("witness_disc_back");
      if (!s.disc.laid) { s.disc.laid = true; lay(ctx, mv, L, [{ kind: "line", x: L.x + L.dx * L.len, y: L.y + L.dy * L.len, dx: -L.dx, dy: -L.dy, w: mv.zone.w, len: L.len, blocked: false }]); }
      else if (T >= s.disc.back + mv.warn + 0.35) s.disc = null;
    }
    if (s.disc) { const D = s.disc, L = D.line, mv = moveRow("witness_disc_back"), out = Math.min(1, (T - D.at) / 0.45), home = D.laid ? Math.max(0, Math.min(1, (T - D.back - mv.warn) / 0.35)) : 0, q = out - home; v.roll = { x: L.x + L.dx * L.len * q, y: L.y + L.dy * L.len * q, turn: Math.floor((T - D.at) * 14) % 8, still: out >= 1 && home <= 0 }; } else v.roll = null;
    // the writing: on a stone of the court, then on its own hand
    if (k < 2) {
      if (!a.things.some((t) => t.slab && t.of === f.id && !t.secret) && T >= s.lightAt && me) {
        const seen = (q) => (Math.abs(q.x - me.x) < 104 && Math.abs(q.y - me.y) < 84 ? 0 : 1); // (one a phone shows from where you stand, if there is one)
        const t = a.things.filter((q) => q.slab && q.of === f.id && !q.heard).sort((p, q) => seen(p) - seen(q) || (seen(p) ? far(p, me) - far(q, me) : far(q, me) - far(p, me)))[0];
        if (t) { t.secret = false; t.at = T; if (!s.told) { s.told = true; if (!a.met.has("stone_witness")) answer(a, api, "The old words light up. Each one you read turns a limb to stone!", "", { taught: "stone_witness" }); } }
      }
    } else for (const t of a.things) if (t.slab && t.of === f.id && !t.heard) t.secret = true;
    if (reading(a, s)) s.stuck.until = Math.max(s.stuck.until, T + W.afterS); // (its time doesn't run while the card is open)
    if (s.stuck && T >= s.stuck.until && !s.due) letGo(ctx); // (read there: it stays till the word has struck it)
    if (T < (s.hearing || 0)) { v.pose = "listen"; return true; }
    return false;
  },
};
/** The words on its hand are being read right now (their card is open), or just were: the hand waits. Without this it went after
 * `stuckS`, and an answer that took longer was thrown away; with one arm left the fight couldn't be won (Chris, 2026-12-30). */
function reading(a, s) { const id = s.stuck && s.stuck.thing; return !!id && ((!!a.seal && a.seal.thing === id) || a.things.some((t) => t.id === id && t.lit && !t.heard)); }
/** Its hand comes out of the ground again, and the writing with it. */
function letGo({ a, f }) { const s = mem(f); if (s.stuck) drop(a, s.stuck.thing); s.stuck = null; show(f).stuck = null; }
/** One limb folds up against the pillar and is stone again: `limb`, or the next in order. */
function fold({ a, f, api }, limb = null, read = false, dmg = 0) {
  const v = show(f), id = limb || LIMB_ORDER.find((l) => !v.still.includes(l));
  if (!id || v.still.includes(id)) return;
  letGo({ a, f });
  v.still = [...v.still, id];
  v.foldAt = api.time;
  api.event({ kind: "limb", limb: id, x: f.x, y: f.y, ...(dmg ? { dmg } : {}) });
  api.event({ kind: "say", text: LIMB_SAYS[read ? "read" : "hit"][v.still.length - 1] });
  if (v.still.length === 2) { mem(f).last = null; f.nextAt = Math.max(f.nextAt, api.time + 0.9); }
}
/** Its attack stops where it is. */
function quiet({ a, f }) { const s = mem(f); a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed); f.act = null; f.repeat = null; s.disc = null; show(f).roll = null; show(f).disc = true; }
/** The word has reached it: that limb is stone, and a piece of its health goes with it. */
function strike(ctx) {
  const { a, f, api } = ctx, s = mem(f), v = show(f), T = api.time, { limb, word } = s.due, fin = a.finish, hp = f.hp;
  s.due = null;
  v.struck = { limb, at: T }; v.cut = { ...v.cut, [limb]: word };
  a.finish = false; // (prototype adv_finishers: this is no attack, so no line of its health holds it up)
  api.pass(f, Math.min(f.max * WITNESS_TUNE.read, Math.max(0, f.hp - 1)), true); // (its number: "limb")
  a.finish = fin;
  fold(ctx, limb, true, Math.round(hp - f.hp));
}
/** The limb a word turns to stone: of the pair whose turn it is, the one on the side it was read from, where the reader
 * sees it. */
function nextLimb(still, dx) {
  const left = LIMB_ORDER.filter((l) => !still.includes(l)), pair = left.filter((l) => l[0] === left[0][0]);
  return pair.find((l) => l[1] === (dx < 0 ? "l" : "r")) || pair[0];
}
/** A piece was read out to it. */
function hear(ctx, t) {
  const { a, f, api } = ctx, s = mem(f), v = show(f), T = api.time, W = WITNESS_TUNE, last = !!t.chest, limb = (t.hand && s.stuck ? s.stuck.limb : null) || nextLimb(v.still, t.x - f.x);
  if (s.due) strike(ctx);
  t.heard = true; t.secret = true;
  s.reads++;
  quiet(ctx);
  v.heard = last ? null : { at: T, x: t.x, y: t.y, word: t.said || null, limb, hit: T + W.strikeS };
  // the word is cut in a stone of the court again: the one it was read from, or the next one still blank
  const slab = t.slab ? t : a.things.find((q) => q.slab && q.of === f.id && !q.heard);
  if (slab) { slab.heard = true; slab.secret = true; slab.word = t.said || null; slab.cutAt = T; }
  if (!t.slab) drop(a, t.id);
  if (last) { v.word = t.said || null; v.peace = true; s.overAt = T + W.restS; return; } // (bow() ends it)
  s.due = { at: T + W.strikeS, limb, word: t.said || null };
  s.foldAt = T + W.strikeS + 0.8; s.hearing = T + W.strikeS + W.hearS; s.lightAt = T + W.lights;
  f.nextAt = Math.max(f.nextAt, s.hearing + 0.5);
}
/** All four limbs folded: it bows its head and strikes no more. The last words are on its chest. */
function bow(ctx) {
  const { a, f, api } = ctx, s = mem(f), v = show(f), W = WITNESS_TUNE;
  if (!s.bowed) { s.bowed = true; quiet(ctx); v.bowAt = api.time; words(ctx, { x: Math.round(f.x), y: Math.round(f.y + 16), chest: true }); }
  v.pose = v.peace ? "rest" : "bow";
  if (s.overAt == null) return true;
  f.rising = true; if (a.engaged === f.id) a.engaged = null; // (nobody aims at it any more, and no card is spent on it)
  // it has been listened to: the stones of its court light up one after another, and then it is a pillar again
  const slabs = a.things.filter((t) => t.slab && t.of === f.id);
  slabs.forEach((t, i) => { if (api.time > s.overAt - W.restS + 0.5 + i * 0.35) t.peace = true; });
  if (!s.said && api.time > s.overAt - W.restS + 0.5) { s.said = true; api.event({ kind: "say", text: v.word ? "It heard every word. Now it can rest." : "Now it can rest." }); }
  if (api.time >= s.overAt) { const fin = a.finish; a.finish = false; api.pass(f, f.hp + 1, true); a.finish = fin; }
  return true;
}
export const BOSS_HURT = {
  witness(ctx) {
    const { a, f, api } = ctx, W = WITNESS_TUNE, s = mem(f);
    if (!ctx.burn) ctx.dmg *= s.bowed ? W.bowed : W.whole;
    if (!s.bowed && !a.finish) ctx.dmg = Math.max(1, Math.min(ctx.dmg, f.hp - f.max * W.last)); // (however hard the blow, it bows its head first: nobody misses the end by accident)
    if (s.overAt != null) ctx.dmg = 0; // (it is on its way to rest)
    else if (s.bowed && !a.finish && ctx.dmg >= f.hp) { // (hit, not read to, at the very end: it goes to rest the same quiet way, without its last words)
      ctx.dmg = Math.max(0, f.hp - 1); s.overAt = api.time + W.restS; show(f).peace = true;
      for (const t of a.things) if (t.of === f.id && t.chest) { t.heard = true; t.secret = true; }
    }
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
  for (const [dx, dy] of SLABS) for (const [ex, ey] of [[0, 0], [0, 10], [0, -10], [12, 0], [-12, 0], [18, 14], [-18, 14]]) { // (its four stones, blank till it wakes; `of`: nobody's to press)
    const x = t.x + dx + ex, y = t.y + dy + ey;
    if (!stand(x, y) || (w && Math.abs(w.x - x) < 44 && Math.abs(w.y - y) < 26)) continue;
    a.things.push({ id: ++a.seq, kind: "stone", look: "limb", slab: true, of: -1, x, y, secret: true, open: false, told: false, lit: false });
    break;
  }
  return t;
}
/** Where the boss stands up: its statue's own spot (the statue goes; its low plinth stays). */
export function wakeSleeper(a) {
  const t = a.things.find((x) => x.kind === "sleeping_boss");
  if (!t) return null;
  t.kind = "boss_plinth";
  return { x: t.x, y: t.y };
}
/** Beaten: a pillar again, where it stopped, its limbs folded, listened to at last (or, hit till it fell, only quiet). */
export function restSleeper(a, f) {
  const info = f.show;
  if (info && (info.storm || info.hears || info.halves)) a.things.push({ id: ++a.seq, kind: "boss_rest", rig: info.storm ? "marid" : info.hears ? "mumbler" : "nasnas", ...(info.hears === "ears" ? { more: true } : {}), of: f.id, face: info.side || f.face, x: Math.round(f.x), y: Math.round(f.y), secret: true, open: false, at: a.inst.time, from: a.inst.time + 1.15 }); // (his lamp stays, or he lies there quietly, or its two half faces; with their drawn pictures on)
  if (info && info.page) a.things.push({ id: ++a.seq, kind: "boss_rest", rig: "page", of: f.id, face: -1, x: Math.round(f.x), y: Math.round(f.y), secret: true, open: false, at: a.inst.time, from: a.inst.time + 1.15 }); // (a closed scroll; its picture faces one way only)
  if (info && (info.storm || info.hears || info.halves || info.junk || info.page)) info.fell = { x: f.x, y: f.y }; // (where its drawn picture goes: a beaten foe walks off, but these stay where they fell)
  if (info && info.junk) for (const q of junkLeft(f)) a.things.push({ id: ++a.seq, kind: "boss_rest", rig: q.part === "heap" ? "static" : `static_${q.part}`, i: ["door", "barrel", "shield", "horn"].indexOf(q.id), of: f.id, face: q.flip ? 1 : -1, x: q.x, y: q.y, secret: true, open: false, at: a.inst.time, from: a.inst.time + 1.15 }); // (all of his junk stays as it fell)
  if (!info || info.rig !== "witness") return;
  const s = mem(f);
  a.things = a.things.filter((t) => t.of !== f.id || t.slab); // (nobody left to read to)
  for (const t of a.things) if (t.of === f.id) { t.secret = true; t.peace = s.reads > 0; }
  a.things.push({ id: ++a.seq, kind: "sleeping_boss", rig: "witness", x: Math.round(f.x), y: Math.round(f.y), secret: true, open: false, told: true, peace: s.reads, word: info.word || null, at: a.inst.time, from: a.inst.time + 1.1 });
}
