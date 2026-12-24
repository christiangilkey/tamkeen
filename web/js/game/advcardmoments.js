// Adventure's held attacks (prototype "adv_card_moments", only with adv_finishers on). Attacks are free (advcombat.js);
// HOLDING one is the player's way to pay for more: one real card, and it hits twice as hard. The owner, 2026-12-24:
// "Held attacks. Sure." (A rest after a fight was built too, and he turned it down the same day: "I don't like the
// resting idea".)
//
// The rules it keeps: marked right or wrong gives exactly the same; no streaks; the card can always be skipped, and the
// attack then goes off as a held attack always did; nothing is paid for it but the blow.
//
// No screen code, and no import of advbattle.js.

export const MOM = { mult: 2 }; // what a held attack's damage is multiplied by once its card is answered
const USE_S = 0.8; // s after its first hit: what still belongs to the same use of a move (a fan, a volley)
/** What an area keeps for them: `paid`, the held attack a card was answered for; `using`, the use whose hits are strong now. */
export const newMoments = () => ({ paid: null, using: null });

/** A held attack's card was answered: this move's next hit is the strong one (a miss costs nothing: it is kept). */
export const power = (a, move) => { a.chosen.paid = move; };
/** What a hit of the player's is multiplied by. Every hit of that one use counts. */
export function hitMult(a, e, foe) {
  const S = a.chosen;
  if (S.using && S.using.move === e.move && a.inst.time < S.using.until) return MOM.mult;
  if (!foe || foe.worn || !S.paid || S.paid !== e.move) return 1;
  S.paid = null;
  S.using = { move: e.move, until: a.inst.time + USE_S };
  return MOM.mult;
}
/** For the screen: what holding an attack is worth. */
export const view = () => ({ held: MOM.mult });
