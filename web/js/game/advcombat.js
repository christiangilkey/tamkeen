// Adventure's free attacks and finishing moves (prototype "adv_finishers"). The owner, 2026-12-23: "As it stands, I feel
// like one card per attack feels like too much. Maybe you should be able to attack enemies, and then once they get low
// enough, then you should be able to do like a finishing move on them, and that maybe that will take a card."
//
// In plain words:
//   - An attack costs no card. (A guard, a heal and a power-up still open one each, as before.)
//   - No foe falls to a free attack: its health stops at the worn line and it is WORN DOWN. It stands still, attacks
//     nothing, and nothing more can hurt it.
//   - Any attack button is then the FINISHING MOVE: one real card, the world holding still as in every card fight, and
//     marked right or wrong the same blow lands and never misses. Only this pays what a beaten foe pays.
//   - Left alone for FIN.wornS seconds it gets its breath back (FIN.breath of its health) and fights on.
//   - The other worn-down foes close by (FIN.group px) go down with it, on the same card.
//   - A guardian is worn down several times (FIN.breaks: shares of its health): the first ones ask one finishing blow, the last a few. Each
//     blow is a press of its own and one card (Chris, 2026-12-29: "no move should be more than one card ever"): the hand is
//     back between them and the guardian stays down, its time to get its breath back beginning anew with every blow. A blow
//     that landed is kept if it does get up. Between its breaks it fights on, no weaker.
// So a foe can never be beaten without a card, however hard it is hit and whatever hits it (a trap, fire, a Muffle).
//
// No screen code, and no import of advbattle.js (which calls these with `kit`, its own functions: beaten, use).
import { STUN } from "./advstun.js";

/** The numbers, tuned by tools/game_sim/adventure-run-sim.mjs --real --finishers --study (--fin group=0,... to try one). */
export const FIN = {
  worn: 0.2,          // the worn line: this share of its health
  // (Chris, 2026-12-29: "when bosses stagger, they stagger for far too long". It was 10; 6 is a walk up from across a boss's
  // room at the slowest creature's pace, measured: tools/game_sim/stagger-walk.mjs)
  wornS: 6,           // s it stays worn down before it gets its breath back
  breath: 0.5,        // ...and the health it has then
  group: 80,          // px: other worn-down foes this near the one finished go with it (0: each foe its own card)
  heavyCard: false,   // (a held attack asks a card too: one of the options measured)
  // The blows a worn-down foe takes, one card each. One for every ordinary foe (the owner, 2026-12-24: "they are on their last hit, and that
  // will take a card"); before that a big one and a Fog-crowned one asked 2: bigCards: 2, crownCards: 2 puts it back.
  closeCards: 1, bigCards: 1, crownCards: 1,
  miniCards: 2,       // a mini boss
  breaks: [0.75, 0.5, 0.25, 0], // a guardian is worn down at these shares of its health
  // The cards that free attacks take out of a run, asked for here instead (the owner, 2026-12-24: "Chests and bosses, ask a
  // few more, sure"). The chests ask one again since 2026-12-29 (adventure.js
  // FIND_CARDS). The first three of a boss end with one hard blow, and it is up again in its next part; the last is the finale
  // (2026-12-29, with wornS above; [4, 4, 4, 4] puts four back everywhere).
  breakCards: [1, 1, 1, 4], // ...and each of them asks this many blows, one card each
  bossBreath: 0.08,   // a guardian left alone gets this share of its health back (never past the break before)
  // The blow, in seconds: the creature gathers itself, its move goes off, and the blow lands when the move hits, or at the
  // latest `hitS` after the card; the others of a group follow one by one, `beat` apart (never more than `allS` for them all).
  // With the fall itself (`leaveS`) and the screen's short freeze it is over in about 0.9 s.
  windS: 0.14, hitS: 0.42, beat: 0.1, allS: 0.2, leaveS: 0.4,
  mercy: 0.7,         // s after a finishing card closes in which no foe begins an attack: the player was reading
  spawn: 1.6,         // foes come in this many times as fast (advbattle.js director): each one is a card
  hp: 1, atk: 1.2, guardHp: 1, guardAtk: 1, // foes' health and blows on top of the card fights' (advbattle.js CARD_TUNE)
};
/** What a foe's health is multiplied by so that `hits` ordinary attacks bring it to its worn line, not past it. */
export const hpK = () => FIN.hp / (1 - FIN.worn);

const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
/** A thing, not a foe (a jar, a planted banner): it never attacks. It breaks to free attacks, and pays nothing. */
export const isThing = (row) => !!row && !!row.part && !(row.moves || []).length;
export const breaksOf = (row) => (row && row.breaks) || FIN.breaks;
/** The health a free attack can't take this foe below: its worn line, a guardian's next break (never under 1). */
export function lineOf(f, row) {
  if (!f.guardian) return Math.max(1, Math.ceil(f.max * FIN.worn));
  const b = breaksOf(row);
  return Math.max(1, Math.round(f.max * b[Math.min(b.length - 1, f.brk || 0)]));
}
/** The finishing blows it takes, a press and a card each. */
export const isBig = (row) => !!row && (row.hits || 0) >= (row.band === "far" ? 2 : 4);
/** ...of a guardian, worn down for the `k`-th time (from 0). */
export const breakBlows = (k, row = null) => { const n = (row && row.breakCards) || FIN.breakCards; return Array.isArray(n) ? n[Math.min(n.length - 1, k)] : n; };
/** ...to beat it, all in all. */
export const bossBlows = (row = null) => breaksOf(row).reduce((n, _, k) => n + breakBlows(k, row), 0);
export const cardsOf = (f, row) => Math.max(1, Math.round(f.guardian ? breakBlows(f.brk || 0, row)
  : row && row.mini ? row.breakCards || FIN.miniCards : Math.max(f.elite ? FIN.crownCards : 1, isBig(row) ? FIN.bigCards : 1, row && row.band === "close" && row.hits > 1 ? FIN.closeCards : 1)));
/** One of a guardian's openings that isn't the last: it fights on afterwards. */
export const moreOf = (f, row) => !!f.guardian && (f.brk || 0) < breaksOf(row).length - 1;
/** The foe the player's attacks would finish now: the one aimed at, worn down. */
export const target = (a) => (a.finish ? a.foes.find((f) => f.id === a.engaged && f.worn && !f.leave) || null : null);

/** A foe hurt for `dmg` with this on: its health after, stopped at the line; the foe is worn down as it reaches it. True
 * when this was the whole story (the caller does nothing more), false for a thing, which breaks as before. */
export function take(a, f, row, dmg, events, { quiet = false, hurtS = 0.3, weak = false } = {}) {
  if (isThing(row)) return false;
  if (f.worn) return true; // (nothing more hurts it)
  const line = lineOf(f, row);
  if (weak && f.hp - dmg <= line) { f.hp = Math.min(f.hp, line + 1); f.hurt = hurtS; return true; } // (a boss struck without its trick: down to the mark, never over it)
  f.hp = Math.max(line, f.hp - dmg);
  f.hurt = hurtS;
  if (f.hp <= line) wear(a, f, events);
  else if (!quiet) events.push({ kind: "foe-hit", foe: f.id, dmg: Math.round(dmg), x: f.x, y: f.y });
  return true;
}
/** Up again (its breath back, or a guardian's part of the fight over): for STUN.up seconds it only shakes itself, so that nobody
 * is struck out of the blue. Its next attack waited longer than that already. */
function gettingUp(a, f, events) {
  f.upAt = a.inst.time + STUN.up; f.rose = (f.rose || 0) + 1;
  events.push({ kind: "foe-up", foe: f.id, x: f.x, y: f.y, guardian: !!f.guardian });
}
function wear(a, f, events) {
  f.upAt = null;
  Object.assign(f, { worn: { at: a.inst.time, until: a.inst.time + FIN.wornS, got: 0 }, act: null, repeat: null, burn: null, confused: null, dizzy: 0, path: null });
  a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed); // (its attack on the way is dropped)
  events.push({ kind: "foe-worn", foe: f.id, x: f.x, y: f.y, guardian: !!f.guardian });
}
/** A worn-down foe's moment: it does nothing but get its breath back in the end (not while its finishing blow is on its
 * way). Returns true while it is worn. */
export function wornTick(a, f, row, events) {
  if (!f.worn) return false;
  if (a.inst.quiz && a.inst.quiz.finish === f.id) f.worn.until = Math.max(f.worn.until, a.inst.time + FIN.wornS); // (never while its card is open, also where the world goes on)
  if (a.inst.time < f.worn.until || (a.finishing && a.finishing.foes.includes(f.id))) return true;
  const got = f.worn.got;
  f.worn = null;
  if (f.guardian) { const b = breaksOf(row), k = f.brk || 0; f.hp = Math.min(Math.round(f.max * (k ? b[k - 1] : 1)), f.hp + Math.round(f.max * FIN.bossBreath)); }
  else f.hp = Math.max(f.hp, Math.round(f.max * FIN.breath));
  f.kept = got; // (the blows landed are kept)
  gettingUp(a, f, events);
  f.nextAt = Math.max(f.nextAt, a.inst.time + 1);
  events.push({ kind: "foe-breath", foe: f.id, x: f.x, y: f.y });
  return false;
}

/** livebattle.js asks this as a move is pressed: "finish" (a card, whatever the move's cooldown), "free", or "card". */
export function costOf(a, moveKind, heavy, heldCard = false) {
  if (!a.finish) return "card";
  if (moveKind !== "attack") return "card";
  if (a.finishing) return "wait";
  if (target(a)) return "finish";
  return heavy && (FIN.heavyCard || heldCard) ? "card" : "free";
}
/** The finishing move's card opens (`version` "heavy" when the button was held: the same finish, the move's heavy look). */
export function open(a, move, version, events, rowOf) {
  const f = target(a), m = a.inst.mine[a.inst.me];
  if (!f || a.inst.quiz || a.inst.aiming || !m || m.fainted) return false;
  m.hold = null;
  a.inst.quiz = { side: "me", move, card: true, finish: f.id, timeLeft: Infinity, total: Infinity, version, got: Math.max(f.worn.got, f.kept || 0), need: cardsOf(f, rowOf(f)) }; // (`got` of `need`: the progress pop-up, advprogress.js)
  events.push({ kind: "card-open", side: "me", move, x: m.x, y: m.y, heavy: !!version, finish: true });
  return true;
}
/** One real card answered for a finishing move (advbattle.js cardAnswer has checked it was looked at long enough and
 * counted it): the blow sets off, and no other card opens by itself. `part`: more blows to go, it stays down. */
export function answered(a, rowOf) {
  const qz = a.inst.quiz, f = a.foes.find((x) => x.id === qz.finish);
  a.inst.quiz = null;
  if (!f || !f.worn || f.leave) return [];
  if (f.kept) { f.worn.got = Math.max(f.worn.got, f.kept); f.kept = 0; }
  const need = cardsOf(f, rowOf(f)), got = ++f.worn.got;
  const events = [];
  f.worn.until = a.inst.time + FIN.wornS; // (its whole time anew: enough to walk back to it)
  const m = a.inst.mine[a.inst.me], part = got < need;
  const near = part || f.guardian || !(FIN.group > 0) ? [] : a.foes.filter((o) => o !== f && o.worn && !o.guardian && !o.leave && !o.hidden && dist(o, f) <= FIN.group && cardsOf(o, rowOf(o)) <= need); // (never one that asks more cards by itself)
  near.sort((p, q) => dist(p, f) - dist(q, f)); // (from the one hit outwards)
  a.finishing = { foe: f.id, foes: [f.id, ...near.map((o) => o.id)], move: qz.move, version: qz.version, k: 0, at: a.inst.time, showAt: a.inst.time + FIN.windS, hitAt: a.inst.time + FIN.hitS, ...(part ? { part: { got, need } } : {}) };
  for (const o of a.foes) if (!o.leave) o.nextAt = Math.max(o.nextAt, a.inst.time + FIN.mercy);
  if (m && !m.fainted) events.push({ kind: "finish-wind", move: qz.move, s: FIN.windS, guardian: !!f.guardian, x: m.x, y: m.y });
  return events;
}
/** The finishing move's hit has reached the foe: the blow lands now. */
export const strike = (a, foeId) => { const s = a.finishing; if (s && !s.k && s.showAt == null && s.foe === foeId) s.hitAt = a.inst.time; };
/** Each step: the wind-up over, the move goes off (as it always looks: it can't miss); then the finishing blow lands, and
 * after it the others of the group, one by one. */
export function finishTick(a, rowOf, kit, events) {
  const s = a.finishing;
  if (!s) return;
  if (s.showAt != null && a.inst.time >= s.showAt) { s.showAt = null; events.push(...kit.show(s.move, s.version)); }
  if (a.inst.time < s.hitAt) return;
  let f = null; // (the next of them still standing there worn down)
  while (!f && s.k < s.foes.length) { const id = s.foes[s.k++]; f = a.foes.find((o) => o.id === id && !o.leave && o.worn) || null; }
  if (s.k >= s.foes.length) a.finishing = null; else s.hitAt = a.inst.time + Math.min(FIN.beat, FIN.allS / (s.foes.length - 1));
  if (!f) return;
  if (s.part) { // (it stays down, and the hand is back for the next blow)
    f.hurt = 0.3;
    events.push({ kind: "finish-blow", foe: f.id, move: s.move, ...s.part, x: f.x, y: f.y });
    return;
  }
  const row = rowOf(f), m = a.inst.mine[a.inst.me], more = moreOf(f, row); // (`more`: one of a guardian's openings, it isn't beaten yet)
  const d = m ? Math.max(1, dist(m, f)) : 1, dir = m ? { x: (f.x - m.x) / d, y: (f.y - m.y) / d } : { x: 1, y: 0 }; // (away from the creature)
  s.done = (s.done || 0) + 1;
  events.push({ kind: "finish", foe: f.id, move: s.move, k: s.done - 1, n: s.foes.length, last: !a.finishing, dir, x: f.x, y: f.y, guardian: !!f.guardian, ...(row && row.mini ? { mini: true } : {}), ...(more ? { more: true } : {}) });
  f.worn = null;
  f.kept = 0;
  if (more) { // (it fights on)
    f.brk = (f.brk || 0) + 1;
    f.nextAt = Math.max(f.nextAt, a.inst.time + 1.2);
    f.hurt = 0.3;
    gettingUp(a, f, events);
    return;
  }
  if (f.guardian && row && row.flee && !a.ends) events.push({ kind: "say", text: row.flee, x: f.x, y: f.y, flee: true }); // (the Word Collector's last word)
  f.hp = 0;
  f.fell = { dir }; // (the screen throws it: adventure-draw.js)
  kit.beaten(f, events);
}
/** How long a beaten foe is still on the map: one finished is gone sooner (a guardian keeps its own ending). */
export const leaveS = (f, usual) => (f.fell && !f.guardian ? FIN.leaveS : usual);
/** What the screen needs of a foe: its worn line on the health bar, and while worn how much of its time is left. */
export function wornView(a, f, row) {
  if (!a.finish || isThing(row)) return null;
  const s = f.worn, up = !s && f.upAt != null && f.upAt > a.inst.time ? 1 - (f.upAt - a.inst.time) / STUN.up : null;
  return { line: lineOf(f, row) / Math.max(1, f.max), ...(s ? { worn: Math.max(0, Math.min(1, (s.until - a.inst.time) / FIN.wornS)), got: s.got, need: cardsOf(f, row), down: a.inst.time - s.at } : up != null ? { up } : {}) };
}
