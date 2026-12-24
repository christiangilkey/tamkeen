// Adventure's card moments (prototype "adv_card_moments", only with adv_finishers on). With free attacks and finishing
// moves (advcombat.js) the cards follow the foes beaten, so a run asks fewer of them, and fewest of all from a slow or
// clumsy player, who beats fewer foes and opens fewer satchels. These are cards the player CHOOSES, because they are
// worth it. (The owner, 2026-12-23: "one card per attack feels like too much": so nothing here is ever asked for.)
//
// Two of them; MOM.on says which are in the game (tools/game_sim/adventure-run-sim.mjs --moments):
//   rest    after a fight, with no foe near: "Rest". Up to MOM.rest.most cards, one after the other, each one healing the
//           team a little and making one of the next attacks strong. Close the cards whenever you like: every one counts.
//   held    a held attack opens a card and hits much harder. Close the card and it goes off as an ordinary held attack.
// (A third, a card that threw a foe's coat over the others, was measured and taken out: 15 cards a run.)
//
// The rules they keep: marked right or wrong gives exactly the same; no streaks; nothing is taken from a player who
// leaves them alone; no letters, no items, and no strength that outlasts the area.
//
// No screen code, and no import of advbattle.js.

export const MOM = {
  on: { rest: true, held: true },
  rest: { after: 0.8, clear: 170, most: 5, heal: 0.03, charge: 2, bank: 5 }, // s with no foe within `clear` px; cards a rest; the team's health a card; a strong hit's damage ×; how many can wait
  held: { mult: 2 },
};
const USE_S = 0.8; // s after its first hit: what still belongs to the same use of a move (a fan, a volley)
/** What an area keeps for them: `owed`, there has been a fight since the last rest; `calm`, s since a foe was near;
 * `charges`, strong attacks waiting; `paid`, the held attack a card was answered for; `using`, the use whose hits are strong now; `got`, cards answered in the rest that is open. */
export const newMoments = () => ({ owed: false, calm: 0, charges: 0, got: 0, paid: null, using: null });
const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
const me = (a) => a.inst.mine[a.inst.me];
const hurt = (a) => a.inst.mine.some((m) => !m.fainted && m.hp < m.max * 0.995);
const foeNear = (a, m, r) => a.foes.some((f) => !f.leave && !f.hidden && dist(f, m) < r);
/** Would a rest's card give anything now? */
const worthRest = (a) => a.chosen.charges < MOM.rest.bank || hurt(a);

/** The card moment on offer now ({kind, left}), or null. */
export function offer(a) {
  const S = a.chosen, m = me(a);
  if (!S || a.over || a.seal || a.inst.quiz || a.inst.aiming || a.finishing || !m || m.fainted || a.jump) return null;
  if (MOM.on.rest && S.owed && a.phase !== "guardian" && S.calm >= MOM.rest.after && worthRest(a)) return { kind: "rest", left: MOM.rest.most };
  return null;
}
/** The player takes it: a card opens, and the world holds still as in every card fight. */
export function take(a, events) {
  const o = offer(a), m = me(a);
  if (!o) return false;
  a.chosen.got = 0;
  a.inst.quiz = { side: "me", move: null, card: true, moment: o.kind, timeLeft: Infinity, total: Infinity };
  events.push({ kind: "card-open", side: "me", move: null, moment: o.kind, x: m.x, y: m.y });
  return true;
}
/** Its card answered (looked at long enough: advbattle.js checked and counted it), right or wrong the same. */
export function answered(a, events) {
  const qz = a.inst.quiz, S = a.chosen, m = me(a);
  a.inst.quiz = null;
  S.got++; S.owed = false;
  for (const x of a.inst.mine) if (!x.fainted) x.hp = Math.min(x.max, x.hp + x.max * MOM.rest.heal);
  S.charges = Math.min(MOM.rest.bank, S.charges + 1);
  events.push({ kind: "card-moment", what: "rest", got: S.got, most: MOM.rest.most, charges: S.charges, x: m.x, y: m.y });
  if (S.got < MOM.rest.most && worthRest(a)) a.inst.quiz = { ...qz }; // (the next is open at once; closing the cards ends the rest)
}

/** A foe was hit by the player's side: the next calm moment offers a rest. */
export const fought = (a) => { a.chosen.owed = true; };
/** Each step. */
export function tick(a, h) {
  const S = a.chosen, m = me(a);
  if (m) S.calm = !m.fainted && !foeNear(a, m, MOM.rest.clear) ? S.calm + h : 0;
}
/** What a hit of the player's is multiplied by: a held attack that was paid for, or a strong attack waiting. Both are kept
 * until one lands (a miss costs nothing), and every hit of that one use counts. */
export function hitMult(a, e, foe) {
  const S = a.chosen;
  if (S.using && S.using.move === e.move && a.inst.time < S.using.until) return S.using.mult;
  if (!foe || foe.worn || (S.paid !== e.move && !(S.charges > 0))) return 1;
  const paid = S.paid === e.move;
  if (paid) S.paid = null; else S.charges--;
  S.using = { move: e.move, until: a.inst.time + USE_S, mult: paid ? MOM.held.mult : MOM.rest.charge };
  return S.using.mult;
}
/** A held attack's card was answered: this use hits MOM.held.mult times as hard. */
export const power = (a, move) => { a.chosen.paid = move; };
/** For the screen. */
export const view = (a) => ({ offer: offer(a), charges: a.chosen.charges, mult: MOM.rest.charge, held: MOM.on.held ? MOM.held.mult : 0 });
