// One of the player's own flashcards for one attack: the real reviewer (reviewplay.js dockReview) beside or under the
// fight, and the world standing still until the card is marked. Adventure's fights have asked this way since 2026-12-18;
// with prototype battle_same the wild creatures, the champions and the rental duels do too, through the same code.
//
//   openFightCard  the card itself, as Adventure opens it (adventure-ui.js fightCard) and as cardFight below does
//   cardFight      the whole of it for a battle of livebattle.js in card mode: opening, marking, Cancel, the keys

import { h, toast } from "../app.js";
import { t } from "../i18n.js";
import { feature } from "../prototype.js";
import { topBox } from "../gamepad.js";
import { CARD_FAST_MS, cancelWait, cardAnswer, cardCancel } from "./livebattle.js";
import { sfx } from "./game.js";
import { cardShow, cardsBusy } from "./papyruscard.js";

/** The win screens' line of how many of them there were. */
export const cardsInFights = (n) => (n === 1 ? t("1 card answered in fights") : t("{0} cards answered in fights", n));

/** The card of an attack that was cancelled (prototype cancel_card): the next attack brings it back until it is marked,
 *  in whichever battle that is. */
export const SAME_CARD = { uid: "" };

/**
 * Open the cards for one attack.
 *   answer({remembered, word, ms})  a card marked, `ms` after it was turned up; returns true when the attack has its
 *                                   card (the cards then close), false for one more (marked too quickly, a finishing move)
 *   ended()                         the cards have gone, marked or not
 *   say(text)                       the fight's own place for a line (dockReview's)
 *   same                            SAME_CARD, where an attack can be cancelled
 * Resolves to the dock ({close, cancel: closed by the player, the cards back into the button first}), or null when the
 * words couldn't be loaded. With prototype papyrus_cards the card is dealt, burnt and drawn over the creature by the
 * battle's show (papyruscard.js): the engine hears of the marking when that is over, with the time the word was looked at.
 */
export async function openFightCard({ wrap, foot, same = null, answer, ended, say = null }) {
  const { dockReview } = await import("./reviewplay.js");
  let shownAt = 0, dock = null, gone = false;
  const show = cardShow();
  if (show) show.open();
  // One press, one flashcard, always (Chris, 2026-12-29: "no move should be more than one card ever"): the cards close after
  // the one answer, whatever the engine made of it. `ms`: how long the card was up, the reviewer's own count (ans.ms).
  const tell = async (ans) => {
    const m = show && show.mark(); // (papyrus_cards: the attack goes off once the show is over)
    if (m) await m.done;
    try { if (!gone) answer({ remembered: !!ans.remembered, word: ans.word, ms: ans.ms ?? performance.now() - shownAt }); }
    finally { setTimeout(() => { if (dock) dock.close(); if (m) m.over(); }, 0); }
    return { text: "" };
  };
  dock = await dockReview({
    wrap, foot, kind: "adventure", same, say,
    evenLuck: true, // (both answers roll the same: game/loot.js LUCK)
    look: feature("papyrus_cards") ? "papyrus" : "",
    moves: show && { in: (card, el, reveal) => show.in(card, el, reveal), ahead: () => show.ahead(), out: (card, from) => show.mark(from).gone, wait: show.waits },
    turn: () => { shownAt = performance.now(); if (show) show.turn(); return ""; },
    act: async (ans) => tell(ans),
    again: async (ans) => tell(ans),
    practiceAct: async (p) => tell({ remembered: !!(p && p.right), word: p && p.word }),
    ended: () => { gone = true; if (show) show.end(); ended(); },
  });
  if (!show) return dock && { ...dock, cancel: dock.close };
  if (!dock) { show.end(); return null; }
  if (!gone) show.docked(wrap.querySelector(".rp-dock"));
  const cancel = () => {
    if (cardsBusy()) return;
    const away = show.back();
    dock.cover(away); // (nothing on the card can be pressed on its way back)
    away.then(() => dock.close());
  };
  return { ...dock, cancel };
}

/**
 * The cards of a battle `b` (livebattle.js, option cardMode) on the screen `wrap`.
 *   tell(events)  what the engine said happened, for the screen to show
 *   over()        the battle is over or closed
 *   engine        a practice raid's own cardAnswer, cardCancel and cancelWait (raidlive.js practiceNet)
 * Returns {open, place, stop}: `open` on the engine's "card-open", `place` every frame, `stop` as the screen closes.
 */
export function cardFight({ b, wrap, arena, canvas, foot, tell, over, engine = { cardAnswer, cardCancel, cancelWait } }) {
  const CANCEL = feature("cancel_card");
  let dock = null, opening = false, stopped = false, sayTimer = 0, boxOver = false;
  const say = h(`<div class="lb-say" dir="auto" hidden></div>`);
  const cancel = h(`<button type="button" class="card-cancel lb-cardcancel" hidden></button>`);
  cancel.textContent = t("Cancel");
  const ROW = wrap.classList.contains("stone") && feature("card_words") && feature("card_magic"); // (it lies on the stone, between the picture and the card)
  arena.append(say);
  (ROW ? wrap : arena).append(cancel);
  const put = () => { if (dock) dock.close(); }; // (closing it unmarked cancels: `ended`)
  let pressedAt = -1e9;
  const press = () => { if (cancel.hidden || !dock || cardsBusy()) return; cancel.hidden = true; sfx("tick"); dock.cancel(); };
  cancel.addEventListener("pointerdown", (e) => { if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); pressedAt = performance.now(); press(); });
  cancel.addEventListener("click", () => { if (performance.now() - pressedAt > 700) press(); });

  // While a card is open the battle's own keys (window) don't hear the keyboard: the card's keys and typing reach the card
  // first, then stop here. (A menu is gone again before this hears the key that closed it: seen first, on the window.)
  const seeBox = (e) => { boxOver = e.key === "Escape" && !!topBox(); };
  const keys = (e) => {
    if (!wrap.classList.contains("card-fight")) return;
    if (e.key === "Escape" && !e.defaultPrevented && !e.repeat && !boxOver && !document.querySelector(".modal-back, .game-sheet-wrap, .tour")) press();
    e.stopPropagation();
  };
  window.addEventListener("keydown", seeBox, true);
  document.addEventListener("keydown", keys);

  const speak = (text, ms) => { if (wrap.stSay) { wrap.stSay(text, ms); return; } say.textContent = text; say.hidden = false; clearTimeout(sayTimer); sayTimer = setTimeout(() => { say.hidden = true; }, ms); };
  const waiting = () => !!(b.quiz && b.quiz.card);
  function answer(ans) {
    if (ans.ms < CARD_FAST_MS) return false; // (never a player's own answer: the buttons aren't live before, review/cardbuttons.js)
    try { tell(engine.cardAnswer(b, ans)); } catch (err) { console.error("Battle: a card's attack went wrong:", err); }
    return !waiting(); // (gone, whatever became of the attack: the cards go too)
  }
  function ended() {
    dock = null;
    cancel.hidden = true;
    wrap.classList.remove("card-fight");
    if (stopped || !waiting()) return;
    engine.cardCancel(b); // (put away unmarked: the attack doesn't go off and isn't used up)
    if (CANCEL) engine.cancelWait(b);
  }
  async function open() {
    if (dock || opening || stopped || over()) return;
    opening = true;
    wrap.classList.add("card-fight");
    let d = null;
    try { d = await openFightCard({ wrap, foot, same: CANCEL ? SAME_CARD : null, answer, ended, say: (text) => speak(text, 2600) }); } catch { d = null; }
    opening = false;
    if (stopped) { if (d) d.close(); return; }
    dock = d;
    if (d) return;
    wrap.classList.remove("card-fight");
    engine.cardCancel(b);
    engine.cancelWait(b);
    toast(t("Your words couldn't be loaded. Try again in a moment."));
  }
  /** Cancel at the foot of the picture while a card is up (the picture can be shorter than its box). */
  function place() {
    if (dock && !opening && over() && !cardsBusy()) put(); // (prototype raid_cards: the raid can end while a card is open; unmarked, it stays due. A papyrus card on its way in or burning is let finish)
    const hide = !(CANCEL && dock && waiting() && !over() && !cardsBusy());
    if (cancel.hidden !== hide) cancel.hidden = hide;
    if (ROW) { if (hide) delete wrap.dataset.row; else wrap.dataset.row = "one"; return; }
    if (hide) return;
    const top = `${Math.max(0, canvas.offsetTop + canvas.offsetHeight - cancel.offsetHeight - 6)}px`;
    if (cancel.style.top !== top) cancel.style.top = top;
  }
  function stop() {
    stopped = true;
    clearTimeout(sayTimer);
    window.removeEventListener("keydown", seeBox, true);
    document.removeEventListener("keydown", keys);
    put();
    if (ROW) { cancel.remove(); delete wrap.dataset.row; }
  }
  return { open, place, stop };
}
