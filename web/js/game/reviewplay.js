// "Review while you play" (prototype "review_play"). The owner, 2026-11-27: "The split view doesn't need to be the exact
// same as the current vocab review but it absolutely must have all the same functionality and allow the user to get
// just as much from playing a game as they would from using the normal vocab reviewer", and "Side by side on computer
// stacked on phone and four meanings only for spot checks".
//
// On the fishing pond and the farm page the vocab reviewer itself (pages/review.js openReview, docked) sits over the
// game on a phone and beside it on a computer: the same cards and scheduling, answers, Undo, editing, audio, notes and
// mnemonics, the Important mark, rolls, XP, glow, the day's goal and the reviewer's settings, because it is the same code.
// The game only reacts: a card turned gets it ready (a cast, a walk to the next plot), and each card answered plays one
// game moment (a reel on the fish, a watering, a harvest, a planting), the same for "Remembered" and "Not remembered", so an
// honest "Not remembered" never costs anything in the game. About one "Remembered" card in six gets a spot check a
// couple of cards later (game/spotcheck.js): the word and four meanings, 8 seconds. Right is "Sharp!" and a
// luckier next catch or harvest; wrong, that card becomes "Not remembered" (nothing else). The memory calls meter, how
// often "Remembered" holds up, raises the odds of rare fish and golden crops. No speech checks (the owner's "4 no").
// The reviewer is always there: there is no mode without the cards (the owner, 2026-11-28: "There shouldn't be a Quick play
// button to bring it back to how it was", and "That entire option shouldn't be available"). With nothing due
// it says so ("All caught up", with "Learn more" when new words are waiting), and its Done closes the game page.
//
// The game's word choice (prototype "practice_again"; a DLI student, 2026-12-08: choosing a chapter as the game's words
// didn't help, the game asked other words already learned): with folders chosen as the game's words and nothing due,
// the docked reviewer opens a practice round on those folders' cards (pages/review.js, review/practice.js) instead of
// "All caught up", and Review on the summary asks those words too. Each practice answer is told with `again: true`
// and plays a moment that gives nothing (`again` below): no catch, harvest or growth, no XP, rolls, luck, coins or
// battle strength, and no spot check.

import { api, h, toast } from "../app.js";
import { t } from "../i18n.js";
import { askName } from "../components/modal.js";
import { fitSteps } from "../components/steady.js";
import { detectLanguage, setLang } from "../languages.js";
import { snippetPlayer } from "../snippetplayer.js";
import { cardSayer, stopDevice } from "../voiceplay.js";
import { loadLog, newPerDay, openReview, reviewAutoplay } from "../pages/review.js";
import { plan, states } from "../review/deck.js";
import { dayNumber } from "../review/fsrs.js";
import { sortFolders } from "../review/vocabedit.js";
import { practiceDeck } from "../review/practice.js";
import { keepGoing } from "../review/keepgoing.js";
import { hideBack, offerBack } from "./fightback.js";
import { SETTLE_S } from "./safewindow.js";
import { picksName } from "../review/folderpicks.js";
import { battlePicks, setBattlePicks, setWords } from "./rules.js";
import { getGame, saveGame, sfx } from "./game.js";
import { answerPart } from "./answersay.js";
import { CALLS_LUCK_MAX, CALLS_MIN, CHECK_AFTER, CHECK_SECONDS, SHARP_LUCK, callShare, callsLuck, callsOf, checkFor, clockWhile, dueCheck, nextPractice, noteCall,
  oweCheck, owedCheck, wantsCheck } from "./spotcheck.js";
import { feature } from "../prototype.js";
import { icon } from "./render.js";
import { appAway } from "./away.js";

/** A box the keyboard types in (as review.js TYPED): one on a docked card takes the cards full screen on a phone. */
const TYPING = "input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=range]), textarea, select, [contenteditable]:not([contenteditable=false])";

/** The longest the next question waits for an answer's word to be said (a long recording is cut short by it). */
const AUDIO_WAIT_MS = 4000;
/** With "Hear answers in a sentence" on (answersay.js), the wait for the sentence: a course sentence takes 1.7 s (2.3 s
 * for nine in ten), so most are heard out; a longer one plays on while the game goes on, and never holds it up longer
 * than a word could. */
const SENTENCE_WAIT_MS = 2500;

/** The spot check's time as 8 gold blocks that go out one by one (the owner's pick of the arcade look, 2026-11-28). */
const TIME_BLOCKS = "<i></i>".repeat(8);

/** What covers the play: a box opened from the game (the seed stand, the barn, the pond's fish, luck and pearl boxes, a
 * choice box), the tour, or the app hidden. The cards' own countdown waits for the same boxes (pages/review.js holdFacts). */
const COVERS = ".tour, .game-sheet-wrap, .modal-back, [role=\"alertdialog\"], .cue-box";
// (the app away asked afresh, game/away.js: a phone that never said "shown" again stopped the spot checks' clocks for good;
// and a box only while it is on screen: one left in the page but not shown held them for good too, as in pages/review.js)
const covered = () => appAway() || [...document.querySelectorAll(COVERS)].some((box) => box.getClientRects().length > 0);
/** A spot check's or a Keep playing question's clock (spotcheck.js playClock): it waits while something covers the play
 * (the owner, 2026-11-30: "Opening the seed stand should pause the countdown of the game"). */
const playClock = () => clockWhile(() => performance.now(), covered);

/** How many cards the reviewer would ask now (due ones and the day's new ones), as it plans them. */
export async function cardsWaiting() {
  try {
    const [vocab, log] = await Promise.all([api("/vocab"), loadLog()]);
    const p = plan(vocab, states(log), dayNumber(), newPerDay());
    return p.due.length + p.fresh.length;
  } catch { return 0; }
}

/**
 * Dock the reviewer on a game page.
 *   wrap   the page (its .live-wrap): the reviewer goes in at its start, over the game on a phone, beside it on a computer
 *   foot   the part under the game's scene: the game's line (the meter, what it is doing) goes there
 *   kind   "fish" or "farm": what a passed check makes luckier, in its words
 *   turn(word)          a card is turned; returns a few words for what the game does ("The line flies out…"), or ""
 *   act(answer, luck)   an answer (onAnswer's, below): one game moment at `luck` (the meter's, and a passed check's);
 *                       resolves to {text: what it did, lucky: whether `luck` was used}
 *   ended()             the reviewer has gone (Done at the end of the cards, or "All caught up"): the page closes
 *   practiceAct({right, late, word})  optional: hears every "Keep playing" answer, right or wrong (`late`: none in time), and
 *                       plays the game's step for it, resolving like act; without it a right answer is act(answer, 1)
 *                       and a wrong one is nothing (the farm). The pond takes turns with it: cast, then reel in.
 *   relaid()            optional: the game's part of the page has a new size (Keep playing's compact box on a phone
 *                       has come or gone), for a game that sizes its picture itself (the farm's field)
 *   evenLuck            optional: a missed card rolls for luck as a remembered one, with no streak (review.js)
 *   again(answer)       optional: a practice round's answer (prototype "practice_again"): a moment that changes nothing
 *                       in the game (a cast reeled back in, a look over the plots); resolves like act. Without it,
 *                       nothing happens in the game for those answers
 *   same                optional {uid}: the card on the table is kept there when the reviewer goes with it unmarked, and the
 *                       next one docked with it opens on that card (prototype cancel_card: cancelling is no way to look for
 *                       an easier one)
 *   look                optional: a class of the dock's, for a look of its own ("papyrus": review.css .rp-dock.papyrus)
 *   count               optional () => {got, need}: the cards of the thing they open, on the reviewer's bar
 *   moves               optional {in, out, wait}: the game deals the cards in and takes them off (pages/review.js cardMoves); `wait()`: one is
 *                       still on its way in, and nothing on it can be pressed yet
 *   say(text)           optional (prototype practice_cards): a fight's own place for the one line "All cards done. Now practice."
 *                       (and `wrap.lbLeaveTo`: a fight's own way of being left for another page of the app, livebattle-ui.js)
 * With prototype practice_cards the cards never run out: words already learned follow as practice (review/keepgoing.js).
 * Their answers play the game's moment as any card's do, whatever the mark (at the pond and the farm the smaller
 * practice catches and harvests, PRACTICE_TOP_TIER); under a second they don't count.
 * Resolves to {close, reviewing}, or to null when the words couldn't be loaded.
 */
/** A game's step for an answer went wrong: the cards go on as before, and the console says why (the owner's farm,
 * 2026-11-30: a stall left no trace, as these were swallowed). */
export function stepFailed(kind, e) {
  try { console.warn(`[game step: ${kind}]`, e && e.stack ? e.stack : e); } catch { /* no console */ }
}

/** The game's word choice when it is folders (prototype "practice_again"): {title, words, own}: the picked folders'
 * words that have a meaning, named as the picker names them; null for another choice, or none to show as cards. */
export function chosenSet(vocab, game, folders = []) {
  if (!game || game.battleMode !== "folder") return null;
  const picks = battlePicks(game);
  const words = setWords(vocab, "folder", { folder: picks });
  if (!practiceDeck(words).length) return null;
  const nameOf = (uid) => (folders.find((f) => f.uid === uid) || {}).name;
  return { title: picksName(picks, nameOf, t("Not in a folder")), words, own: true };
}

export async function dockReview({ wrap, foot, kind, turn, act, ended, practiceAct = null, relaid = null, again = null, evenLuck = false, hold = null, same = null, look = "", moves = null, say: sayLine = null, count = null }) {
  let vocab, log, fl;
  try { [vocab, log, fl] = await Promise.all([api("/vocab"), loadLog(), api("/vocab/folders").catch(() => [])]); } catch { return null; }
  const folders = sortFolders(Array.isArray(fl) ? fl : []);
  // (practice_cards) With folders chosen as the games' words the cards come from them: due, new and practice alike (the
  // owner, 2026-12-29: "pick from a folder"). `deck`: those words; without the switch, or a choice, every word.
  const KEEP = feature("practice_cards"), deck = KEEP ? [] : vocab;
  let chosen = null;
  const fillDeck = () => {
    chosen = KEEP || feature("practice_again") ? chosenSet(vocab, getGame(), folders) : null;
    if (deck !== vocab) { deck.length = 0; for (const v of chosen ? chosen.words : vocab) deck.push(v); }
  };
  fillDeck();
  const p = plan(deck, states(log), dayNumber(), newPerDay());
  // (the reviewer is built in the next frame: what is due among some thousand words was this one's work)
  await new Promise((r) => { if (typeof requestAnimationFrame !== "function") { r(); return; } const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
  if (!wrap.isConnected || document.querySelector(".rv")) return null;
  const waiting = p.due.length + p.fresh.length; // (none: the reviewer says "All caught up")
  // The game's chosen folders (prototype "practice_again"): with nothing due, the cards keep to them as a practice round
  const practiseChosen = Boolean(chosen && !waiting && !KEEP);
  const player = snippetPlayer();
  const say = cardSayer(player.playSnippet, { popup: false }); // (never a popup over the play: voiceplay.js)
  /** Once a spot check (or a practice question) is answered, right, wrong or out of time, the word is said as its card
   * says it: its own recording, or the voice for cards without one (the owner, 2026-11-28: "the audio should still play
   * the correct answer's audio in this screen after an answer is selected"). Never while the time is running, and not
   * when the reviewer's "Play audio automatically" is off. Resolves when it has been said (at most AUDIO_WAIT_MS on). */
  const sayAnswer = (v) => {
    if (!v || closed || !reviewAutoplay()) return Promise.resolve();
    const part = answerPart(v, getGame()); // (the word, or its sentence)
    const said = Promise.resolve().then(() => say(v, part)).then((playing) => (playing && playing.ended) || null).catch(() => null);
    return Promise.race([said, new Promise((r) => setTimeout(r, part === "sentence" ? SENTENCE_WAIT_MS : AUDIO_WAIT_MS))]);
  };
  /** The next question, or the cards, after an answer: once `ms` have passed and the word has been said. */
  const afterAnswer = (heard, ms, then) => Promise.all([heard, new Promise((r) => setTimeout(r, ms))]).then(then);

  const dock = h(`<div class="rp-dock"></div>`);
  if (look) dock.classList.add(look);
  const bar = h(`<div class="rp-bar">
    <button type="button" class="rp-calls"></button>
    <span class="rp-doing" role="status"></span>
  </div>`);
  // a spot check covers the cards, all of them, while it is open; the game beside them stays as it is (the owner,
  // 2026-11-28: "The spot checks should cover the card section, not the game section ... a clean cover")
  const box = h(`<div class="rp-check" role="group" aria-label="Spot check" hidden></div>`);
  // (an attack's card on a phone: built out of sight first, the fight as it was, and in its place in the next frame,
  // papyruscard.js `in`. Both in one frame were 300 ms and more on a slow phone, at every attack; measured 2026-12-29)
  const ahead = !!(moves && moves.ahead && moves.ahead()) && window.matchMedia("(max-width: 899px) and (orientation: portrait)").matches;
  const reveal = () => { if (!closed && dock.classList.contains("rp-prep")) { dock.classList.remove("rp-prep"); wrap.classList.add("rp-on"); } };
  wrap.classList.toggle("rp-count", !!(count && count()));
  if (ahead) dock.classList.add("rp-prep"); else wrap.classList.add("rp-on");
  wrap.prepend(dock);
  foot.append(bar);
  dock.append(box);

  let closed = false;
  let sharp = false;      // a check was passed: the next catch or harvest is luckier
  let answers = 0;        // cards answered since it docked
  const checks = [];      // spot checks to come: {word, at (the answer after which it is asked)}
  let checking = null;    // the check on screen: {q, word, buttons, done, timer, shownAt}
  let moments = Promise.resolve(); // the game's moments, one after another
  let practising = practiseChosen; // a "Practise again" round is on (practice_again): no spot checks, no luck to show
  if (KEEP) hideBack(); // (a game is on again: the way back to the one that was left goes)
  // (Content opened from the end screen of the pond or the farm, which keep all they have: a button brings the player back)
  const leaveTo = !KEEP ? null : wrap.lbLeaveTo ? (hash) => wrap.lbLeaveTo(hash, () => handle.close())
    : kind === "adventure" ? null : (hash) => { handle.close(); location.hash = hash; offerBack(kind); };
  const going = KEEP ? keepGoing({ icon: { fish: "fishing", farm: "basket" }[kind], place: kind === "adventure" ? "" : kind, words: () => vocab, pool: () => (chosen ? chosen.words : null),
    began: () => { const line = t("All cards done. Now practice."); if (sayLine) sayLine(line); else doing(line); },
    note: kind === "adventure" ? t("Your fight is saved until you are back.") : wrap.lbLeaveTo ? t("Content ends this battle: it can't be saved.") : "" }) : null;
  /** Words that came in meanwhile (synced from another device, added in another window): looked for now and then in practice. */
  let looked = 0;
  function lookForWords() {
    if (++looked % 8) return;
    api("/vocab").then((list) => {
      if (closed || !Array.isArray(list)) return;
      const have = new Set(vocab.map((v) => String(v.uid || v.id)));
      for (const v of list) if (!have.has(String(v.uid || v.id))) vocab.push(v);
      if (vocab.length > have.size) fillDeck();
    }).catch(() => {});
  }
  /** The folders the cards come from, for the end screen's "Pick from a folder": the same setting as Game words. */
  const pickFolder = {
    now: () => (chosen ? battlePicks(getGame()) : []),
    /** False: nothing in it is due or was ever learned, so its new words are what there is. */
    set(id) {
      const game = getGame();
      if (id) { setBattlePicks(game, [id]); game.battleMode = "folder"; } else if (game.battleMode === "folder") game.battleMode = "last100"; // (the usual choice; the cards then come from every word)
      saveGame();
      fillDeck();
      const cards = states(log), due = plan(deck, cards, dayNumber(), 0).due.length > 0;
      if (due) going.again();
      return due || deck.some((v) => cards.has(String(v.uid || v.id)));
    },
    /** New cards made while folders are chosen: their folder is one of them from now on, or they would never come back. */
    added(cards) {
      const game = getGame(), ids = cards.length ? cards[0].folders || [] : [];
      if (chosen && ids.length && !battlePicks(game).some((x) => ids.includes(x))) { setBattlePicks(game, [...battlePicks(game), ids[0]]); saveGame(); }
      fillDeck();
      api("/vocab/folders").then((list) => { if (Array.isArray(list)) folders.splice(0, folders.length, ...sortFolders(list)); }).catch(() => {});
    },
  };
  // (practice_cards) The pond and the farm wait while the end screen is up, as the fights do, and a moment after it
  // (livebattle-ui.js readWindows): the picture stands still under "Paused", then "Ready". A card turned ends the moment.
  let settleAt = 0, stoodAt = 0, sign = null;
  function gameTime(now, moving) {
    if (!KEEP || closed) return now;
    const up = !!dock.querySelector(".rv-panel:not([hidden]) > .rv-finish");
    if (up) settleAt = now + SETTLE_S * 1000;
    const waits = up || now < settleAt, says = up ? (moving ? "" : t("Paused")) : waits ? t("Ready") : "";
    if (says !== (sign ? sign.lastElementChild.textContent : "")) {
      if (sign) sign.remove();
      sign = says ? h(`<div class="lb-paused${up ? "" : " ready"}" role="status"><i aria-hidden="true"></i><span></span></div>`) : null;
      if (sign) { sign.lastElementChild.textContent = says; wrap.querySelector(".fish-stage, .farmp-stage").append(sign); }
    }
    stoodAt = waits && !moving ? stoodAt || now : 0;
    return stoodAt || now;
  }
  let covers = 0;         // game moments that have the whole screen (a big catch): the cards and the spot checks wait under them

  /** What the game is doing, whole and in a place of one size: a longer line in smaller letters (review.css .rp-doing). */
  function doing(text) {
    if (!text || closed) return;
    const line = bar.querySelector(".rp-doing");
    line.textContent = text;
    fitDoing();
  }
  function fitDoing() {
    const line = bar.querySelector(".rp-doing");
    if (line && line.clientHeight) fitSteps(line, () => line.scrollHeight > line.clientHeight + 1 || line.scrollWidth > line.clientWidth + 1);
  }
  // The spot checks' meter (the owner, 2026-11-28, who didn't see what "Memory calls 80%" did): what it is and what it
  // gives, "Spot checks 80% · Luck ×1.25"; before its first CALLS_MIN checks "Spot checks · Luck after 5"; at or under
  // the floor "Spot checks 55% · No luck bonus".
  const HOW = () => t("Spot checks test the words you mark Remembered. The more you get right, the more luck you have on every catch and harvest (up to ×{0}).", CALLS_LUCK_MAX);
  function paintCalls() {
    const g = getGame();
    const share = callShare(g), luck = callsLuck(g);
    const b = bar.querySelector(".rp-calls");
    b.hidden = practising; // (a practice round gives no luck, so the meter would promise what it can't give)
    if (practising) return;
    b.textContent = share === null || callsOf(g).length < CALLS_MIN ? t("Spot checks · Luck after {0}", CALLS_MIN)
      : luck > 1 ? t("Spot checks {0}% · Luck ×{1}", Math.round(share * 100), luck) : t("Spot checks {0}% · No luck bonus", Math.round(share * 100));
    b.title = HOW();
  }
  bar.querySelector(".rp-calls").onclick = () => {
    toast(HOW());
  };

  // ----- each answer: one game moment, the same whichever answer; now and then a spot check -----
  function answered(a) {
    answers++;
    dock.classList.remove("rp-full"); // (a card answered: back under the game, if typing had taken it full screen)
    if (a.again) { // a practice round's answer: a moment that gives nothing, and never a spot check
      if (!practising) { practising = true; paintCalls(); }
      if (KEEP) {
        lookForWords();
        if (a.redo) return;
        if (kind !== "adventure" && a.ms < 1000) return; // (never a player's own answer: the buttons aren't live before, review/cardbuttons.js)
        const step = kind === "adventure" ? () => again(a) : practiceAct ? () => practiceAct({ right: true, late: false, word: a.word }) : () => act({ ...a, practice: true }, 1);
        moments = moments.then(() => (closed ? null : step())).then((r) => { if (r && r.text) doing(r.text); }).catch((e) => stepFailed(kind, e));
        return;
      }
      if (!a.redo && again) {
        moments = moments.then(() => (closed ? null : again(a))).then((r) => { if (r && r.text) doing(r.text); })
          .catch((e) => stepFailed(kind, e));
      }
      return;
    }
    if (KEEP && practising) { practising = false; paintCalls(); } // (a card due again took over)
    if (!a.redo) {
      const luck = callsLuck(getGame()) * (sharp ? SHARP_LUCK : 1);
      moments = moments.then(() => (closed ? null : act(a, luck))).then((r) => {
        if (r && r.lucky) sharp = false;
        if (r && r.text) doing(r.text);
      }).catch((e) => stepFailed(kind, e)); // (a moment that went wrong never stops the cards; its cause goes to the console)
      // (`hold`, Adventure's prototype adv_progress: the cards are opening a thing, so a check is owed rather than asked
      // in the middle of them; at most one at a time, asked by settle() once the thing is done: spotcheck.js oweCheck)
      // (never of a reading check: a miss would change the word's schedule, which a reading check leaves alone)
      if (a.remembered && !a.check && wantsCheck()) { if (hold) oweCheck(hold.owed, a.word); else checks.push({ word: a.word, at: answers + CHECK_AFTER }); }
    }
    if (!checking && !hold) { const c = dueCheck(checks, answers); if (c) setTimeout(() => ask(c.word), 450); }
  }

  /** The time left on the box: the head's seconds, and its blocks going out one by one (the arcade look's timer). */
  function paintTime(left) {
    const blocks = box.querySelectorAll(".rp-check-bar i");
    const on = Math.ceil((Math.max(0, left) / CHECK_SECONDS) * blocks.length);
    blocks.forEach((b, k) => b.classList.toggle("off", k >= on));
    const s = box.querySelector(".rp-check-left");
    if (s) s.textContent = `${Math.max(0, Math.ceil(left))} s`;
  }

  /**
   * The box is one size for every question, the cards' half, and its text gets smaller until it all fits (the owner,
   * 2026-12-18, of spot checks: "It cuts off the text at the bottom a lot of the time ... We shouldn't change the size
   * of the window. Instead, we should change the size of the text"). The word, the line under it and each meaning's
   * button have places of one size whatever they say, so nothing moves from one question to the next or when the answer
   * shows; the stylesheet gives each step its size (`data-fit`: review.css).
   * The four meanings share ONE size, the one the longest of them needs: alone in smaller letters, or in another font,
   * a long one would stand out and hint at the answer. A step counts as fitting only when no word of any meaning is
   * broken across lines (a comma had ended up on a line of its own). At the last step, the smallest, a word may break,
   * and only what still doesn't fit is cut with "…" (the whole text is its title).
   */
  const OPTION_STEPS = 6;
  function fitText() {
    if (box.hidden) return;
    const word = box.querySelector(".rp-check-word"), options = box.querySelector(".rp-check-options");
    if (!word || !options) return;
    const out = (el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
    fitSteps(word, () => out(word));
    fitLine();
    const texts = [...options.querySelectorAll(".rp-opt-text")];
    const room = (el) => {
      const b = el.parentElement, cs = getComputedStyle(b);
      return b.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    };
    for (const el of texts) { el.title = el.textContent; el.style.removeProperty("--rp-lines"); }
    fitSteps(options, () => texts.some((el) => el.scrollHeight > room(el) + 1 || el.scrollWidth > el.clientWidth + 1), OPTION_STEPS);
    if (options.dataset.fit !== String(OPTION_STEPS)) return;
    for (const el of texts) el.style.setProperty("--rp-lines", Math.max(1, Math.floor((room(el) + 1) / parseFloat(getComputedStyle(el).lineHeight))));
  }
  /** The line under the word: the question, and the result in the same place once it is answered, as large as fits. */
  function fitLine() {
    const line = box.querySelector(".rp-check-line");
    if (!line || !line.clientHeight) return; // (a phone's practice box has none: its result shows in the top row)
    for (const p of line.children) if (!p.hidden) fitSteps(p, () => p.scrollHeight > line.clientHeight + 1 || p.scrollWidth > line.clientWidth + 1);
  }
  /** The result, in the question's place. */
  function showVerdict(ok, text) {
    box.querySelector(".rp-check-ask").hidden = true;
    const verdict = box.querySelector(".rp-check-verdict");
    verdict.hidden = false;
    verdict.className = `rp-check-verdict ${ok ? "ok" : "no"}`;
    verdict.textContent = text;
    fitLine();
  }
  /** The box's parts under its bar, the same for a spot check and a practice question. `note`: a line above the word. */
  function layQuestion(head, note, ask, q, choose) {
    box.innerHTML = `<div class="rp-check-head">${head}</div>
      <div class="rp-check-bar">${TIME_BLOCKS}</div>
      ${note ? `<p class="rp-practice-note"></p>` : ""}
      <div class="rp-check-word" translate="no"></div>
      <div class="rp-check-line"><p class="rp-check-ask" translate="no"></p><p class="rp-check-verdict" role="status" translate="no" hidden></p></div>
      <div class="rp-check-options"></div>`;
    if (note) box.querySelector(".rp-practice-note").textContent = note;
    box.querySelector(".rp-check-ask").textContent = ask;
    const shown = box.querySelector(".rp-check-word");
    shown.textContent = q.word;
    setLang(shown, detectLanguage(q.word));
    const buttons = q.options.map((text, i) => {
      const b = h(`<button type="button" class="rp-opt"><span class="rp-key" translate="no">${i + 1}</span><span class="rp-opt-text" dir="auto" translate="no"></span></button>`);
      b.lastElementChild.textContent = text;
      b.onclick = () => choose(i);
      box.querySelector(".rp-check-options").append(b);
      return b;
    });
    box.classList.remove("rp-ok", "rp-no");
    box.hidden = false;
    fitText();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!closed && buttons[0].isConnected) fitText(); }).catch(() => {});
    return buttons;
  }
  // (the box a new size, the phone turned or a window dragged: its text fitted again. The text never changes the box's
  // size, so this can't go round in circles.)
  const refit = typeof ResizeObserver === "function" ? new ResizeObserver(() => { fitText(); fitDoing(); }) : null;
  if (refit) { refit.observe(box); refit.observe(bar); refit.observe(bar.querySelector(".rp-doing")); } // (its line too: the meter beside it says more or less)
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!closed) fitDoing(); }).catch(() => {});

  /** A spot check on `word`: its four meanings over the cards; the cards wait for it under it (openReview's `hold`). */
  function ask(word) {
    if (covers > 0 && !closed && !checking) { setTimeout(() => ask(word), 300); return; } // (once the big catch is put away)
    const q = closed || checking ? null : checkFor(word, vocab);
    if (!q) return;
    const buttons = layQuestion(`<b>${icon("type_spark", 16)}<span>Spot check</span></b><span class="rp-check-left" translate="no"></span>`,
      "", t("You said you remembered this. Which meaning is it?"), q, choose);
    checking = { q, word, buttons, done: false, shownAt: performance.now(), timer: 0 };
    dock.classList.add("rp-held"); // (the cards wait, out of sight under it, while it is open)
    sfx("tick");
    const c = checking;
    const ran = playClock(); // (it waits while a box covers the play)
    c.timer = setInterval(() => {
      const left = CHECK_SECONDS - ran() / 1000;
      paintTime(left);
      if (left <= 0) choose(null);
    }, 100);
  }
  /** The check answered (`i`), or not in time (null). */
  function choose(i) {
    const c = checking;
    if (!c || c.done) return;
    c.done = true;
    clearInterval(c.timer);
    const ok = i === c.q.answer;
    noteCall(getGame(), ok);
    saveGame();
    for (const b of c.buttons) b.disabled = true;
    c.buttons[c.q.answer].classList.add("right");
    if (i !== null && !ok) c.buttons[i].classList.add("wrong");
    if (ok) sharp = true;
    else if (handle) handle.regrade(c.word);
    box.classList.add(ok ? "rp-ok" : "rp-no");
    // (in a run nothing is caught: a check passed there gives what every passed check gives, a better share on the spot
    // checks' meter, which is luck at the pond and the farm; adventure-ui.js takes no luck from it. It said "Your next
    // catch is luckier." there until 2026-12-23)
    showVerdict(ok, ok ? (kind === "farm" ? t("Sharp! Your next harvest is luckier.") : kind === "adventure" ? t("Sharp! It counts toward your luck at the pond and the farm.") : t("Sharp! Your next catch is luckier."))
      : i === null ? t("Out of time: that card comes back for another look.") : t("Not quite: that card comes back for another look."));
    sfx(ok ? "common" : "surprise");
    paintCalls();
    afterAnswer(sayAnswer(c.word), ok ? 900 : 1700, () => {
      if (checking !== c) return;
      checking = null;
      dock.classList.remove("rp-held");
      if (closed) return;
      box.hidden = true;
      const next = dueCheck(checks, answers);
      if (next) setTimeout(() => ask(next.word), 300);
    });
  }
  const onKey = (e) => {
    if (!checking || checking.done || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-4]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); choose(Number(e.key) - 1); }
  };
  document.addEventListener("keydown", onKey, true);

  // ----- practice ("Keep playing", prototype "practice_round") -----
  // The owner, 2026-11-28: with the cards done, the summary under a game offers "Keep playing": words already learned,
  // spot-check style, the weakest and the ones just missed first (spotcheck.js nextPractice), never the same twice in a
  // row, until Done. It records nothing: no review, no memory call, nothing toward the day's goal or the streak, and
  // one line under the top row of every question says so (below). A right answer is one game moment,
  // a smaller one (Common or Uncommon at most: the games' PRACTICE_TOP_TIER); a wrong one, nothing. At the pond the
  // answers take turns (practiceAct): one casts, the next reels in (the owner, 2026-11-28).
  let practice = null; // {asked: uid -> times, last: uid, q, buttons, done, timer, only}
  // `only` (prototype "word_play"): Play on one of the games' word choices (battle-ui.js openWordChoice) starts the
  // practice on the words the games will now ask (the owner, 2026-12-01: "a play button on each which allows the user
  // to jump back into the game"); when none of them is learned yet, on every learned word as before.
  function startPractice(only = null) {
    if (closed || practice || checking) return;
    // (with the game's folders chosen, prototype "practice_again": the summary's Review asks their words)
    if (!only && chosen) only = chosen.words.map((v) => String(v.uid || v.id));
    practice = { asked: new Map(), last: "", q: null, buttons: [], done: true, timer: 0, only: only && only.length ? new Set(only.map(String)) : null };
    wrap.classList.add("rp-practising"); // (on a phone the box is only as tall as it needs: the game gets the rest)
    sfx("tick");
    practiceAsk();
    if (relaid) requestAnimationFrame(() => { if (!closed) relaid(); });
  }
  function practiceAsk() {
    if (closed || !practice) return;
    const only = practice.only;
    let v = only ? nextPractice(vocab.filter((w) => only.has(String(w.uid || w.id))), states(log), practice.asked, practice.last) : null;
    if (!v) v = nextPractice(vocab, states(log), practice.asked, practice.last);
    const back = same && same.uid ? vocab.find((w) => String(w.uid || w.id) === same.uid) : null; // (the question cancelled last time)
    if (same) same.uid = "";
    if (back && checkFor(back, vocab)) v = back;
    const q = v ? checkFor(v, vocab) : null;
    if (!q) { endPractice(); toast(t("Nothing to practise yet: learn a few words first.")); return; }
    practice.v = v;
    practice.last = q.uid;
    practice.asked.set(q.uid, (practice.asked.get(q.uid) || 0) + 1);
    // One slim top row: the badge, the time left and Done (the owner, 2026-11-29: "Right now in the keep playing, it
    // covers a lot of the minigame"). Its title is "Review", as the summary's button that opens it (the owner,
    // 2026-11-30: "Keep playing should be called Review", and the box too).
    // Right under that row, one calm line says that this round is practice and counts for nothing in the flashcards'
    // schedule (the owner, 2026-12-01: "Review should have a note that says doesn't count towards card review
    // schedule"). It was a teal pill last in the box, "Practice · doesn't change your schedule", and on a phone it gave
    // its place to the verdict after every answer. Now it is there from the first question to the last: on a phone the
    // verdict shows in the top row instead, where the time left was (.rp-check-said, review.css), so the box is no
    // taller and nothing moves. A spot check (ask, above) has no such line: a miss there does change the schedule.
    const p = practice;
    p.q = q;
    p.done = false;
    p.buttons = layQuestion(`<b>${icon("type_spark", 16)}<span>Review</span></b><span class="rp-check-said" role="status" hidden></span><span class="rp-check-left" translate="no"></span><button type="button" class="rp-practice-done">Done</button>`,
      t("Practice · doesn't count toward your card review schedule"), t("Which meaning is it?"), q, practiceChoose);
    box.querySelector(".rp-practice-done").onclick = () => { sfx("tick"); endPractice(); };
    dock.classList.add("rp-held");
    const ran = playClock(); // (it waits while a box covers the play)
    clearInterval(p.timer);
    p.timer = setInterval(() => {
      if (practice !== p) { clearInterval(p.timer); return; }
      const left = CHECK_SECONDS - ran() / 1000;
      paintTime(left);
      if (left <= 0) practiceChoose(null);
    }, 100);
  }
  /** A practice question answered (`i`), or not in time (null): nothing is recorded; right, one game moment. */
  function practiceChoose(i) {
    const p = practice;
    if (!p || p.done) return;
    p.done = true;
    clearInterval(p.timer);
    const ok = i === p.q.answer;
    for (const b of p.buttons) b.disabled = true;
    p.buttons[p.q.answer].classList.add("right");
    if (i !== null && !ok) p.buttons[i].classList.add("wrong");
    showVerdict(ok, ok ? t("Right!") : t("Not quite"));
    // (the same words for the top row: a phone's compact box shows them there, and not under the meanings)
    const said = box.querySelector(".rp-check-said");
    said.hidden = false;
    said.className = `rp-check-said ${ok ? "ok" : "no"}`;
    said.textContent = ok ? t("Right!") : t("Not quite");
    const head = said.parentElement;
    fitSteps(said, () => head.scrollWidth > head.clientWidth + 1);
    box.classList.add(ok ? "rp-ok" : "rp-no");
    sfx(ok ? "common" : "surprise");
    // (the pond hears every answer, to take turns casting and reeling in; otherwise only a right one is a moment)
    const a = { practice: true, remembered: true, word: p.q.word, uid: p.q.uid };
    const step = practiceAct ? () => practiceAct({ right: ok, late: i === null, word: p.q.word }) : ok ? () => act(a, 1) : null;
    if (step) {
      moments = moments.then(() => (closed ? null : step())).then((r) => { if (r && r.text) doing(r.text); })
        .catch((e) => stepFailed(kind, e)); // (nor practice)
    }
    afterAnswer(sayAnswer(p.v), ok ? 900 : 1700, () => { if (practice === p && p.done) practiceAsk(); });
  }
  function endPractice() {
    const p = practice;
    if (!p) return;
    clearInterval(p.timer);
    practice = null;
    wrap.classList.remove("rp-practising");
    box.hidden = true;
    dock.classList.remove("rp-held");
    if (relaid) requestAnimationFrame(() => { if (!closed) relaid(); });
  }
  const onPracticeKey = (e) => {
    if (!practice || practice.done || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-4]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); practiceChoose(Number(e.key) - 1); }
  };
  document.addEventListener("keydown", onPracticeKey, true);

  // Typing on a card, on a phone, the cards take the whole screen (the owner, 2026-11-28: "When editing sections in the
  // small card viewer, it cuts it off a lot. So when editing sections, it should expand to the full-screen view so the
  // user can see more"): sized to what the keyboard leaves (visualViewport), the box being typed in brought into view.
  // They go back under the game when typing stops (the box left, the card answered). The game carries on under them.
  const vv = window.visualViewport;
  const sizeFull = () => {
    if (!vv) return;
    dock.style.setProperty("--rp-vv-top", `${Math.round(vv.offsetTop)}px`);
    dock.style.setProperty("--rp-vv-h", `${Math.round(vv.height)}px`);
    const el = document.activeElement; // (the keyboard coming up: the box being typed in stays in view)
    if (dock.classList.contains("rp-full") && el instanceof Element && dock.contains(el) && el.matches(TYPING)) requestAnimationFrame(() => el.scrollIntoView({ block: "nearest" }));
  };
  /** Still editing: the keyboard is in a box on the card, or a button of the card's own (Paste…) was just pressed. */
  const editing = (el) => el instanceof Element && dock.contains(el) && (el.matches(TYPING) || (!!el.closest(".rv-card") && dock.classList.contains("rp-full")));
  const onFocusIn = (e) => {
    const el = e.target;
    if (!(el instanceof Element) || !el.matches(TYPING) || !window.matchMedia("(max-width: 899px)").matches) return;
    sizeFull();
    dock.classList.add("rp-full");
    setTimeout(() => { if (document.activeElement === el) el.scrollIntoView({ block: "center" }); }, 80);
  };
  const onFocusOut = () => setTimeout(() => { if (!closed && !editing(document.activeElement)) dock.classList.remove("rp-full"); }, 0);
  dock.addEventListener("focusin", onFocusIn);
  dock.addEventListener("focusout", onFocusOut);
  if (vv) { vv.addEventListener("resize", sizeFull); vv.addEventListener("scroll", sizeFull); }

  // ----- the reviewer, docked: the same one the Vocab page opens -----
  let handle = null;
  handle = openReview({
    dock, evenLuck, words: deck, allWords: vocab, log, playSnippet: player.playSnippet, say,
    stopAudio: () => { try { player.stop(); } catch { /* nothing playing */ } stopDevice(); },
    onDelete: (v) => { const i = vocab.indexOf(v); if (i >= 0) vocab.splice(i, 1); const k = deck.indexOf(v); if (k >= 0) deck.splice(k, 1); },
    folders: () => folders,
    setFolder: async (w, uid, on) => { // (as the Vocab page's Folders tool: vocab.js applyFolder)
      try {
        await api("/vocab/bulk-folders", { method: "POST", body: { ids: [w.id], add: on ? [uid] : [], remove: on ? [] : [uid] } });
        const set = new Set(w.folders || []);
        if (on) set.add(uid); else set.delete(uid);
        w.folders = [...set].sort();
        w.updated_at = Date.now() / 1000;
        return true;
      } catch (e) { toast(e.message, { error: true }); return false; }
    },
    newFolder: async () => { // (as the Vocab page's New folder)
      const name = await askName(t("New folder"), t("Name for the new folder"));
      if (!name) return null;
      try {
        const f = await api("/vocab/folders", { method: "POST", body: { name } });
        folders.push(f);
        folders.splice(0, folders.length, ...sortFolders(folders));
        return f;
      } catch (e) { toast(e.message, { error: true }); return null; }
    },
    onClose: () => end(),
    first: same ? same.uid : "",
    cardMoves: moves && { in: (card) => moves.in(card, dock, reveal), out: moves.out }, count,
    onTurn: (v) => { settleAt = 0; try { doing(turn(v)); } catch { /* the cards go on */ } },
    onAnswer: answered,
    hold: () => !!checking || !!practice || covers > 0 || !!(moves && moves.wait && moves.wait()),
    keepGoing: going, pickFolder: KEEP ? pickFolder : null, leaveTo,
    onPractice: feature("practice_round") && !KEEP ? () => startPractice() : null, // ("Keep playing" on the summary)
    // (prototype "practice_again": a practice round straight away on the chosen folders when nothing is due; and the
    // summary's Practise again offers them first)
    practice: practiseChosen ? chosen : null,
    practiceFirst: chosen ? () => chosen : null,
    // ("Get more words" on "All caught up", prototype "more_words": the games' word choice opens over the game, which
    // stays; battle-ui.js loaded when asked for, so this file doesn't pull in the battle screens)
    // (prototype "word_play": each choice has a Play, which starts the practice round on that choice's words)
    chooseFolder: () => { import("./battle-ui.js").then((m) => { if (!closed) m.openWordChoice({ play: (uids) => { if (!closed) startPractice(uids); } }); }).catch(() => {}); },
  });
  if (!handle) { end(true); return null; }
  if (ahead && !(moves.wait && moves.wait())) reveal(); // (no card came: "All cards done")
  paintCalls();
  if (kind === "adventure") doing(""); // (a fight has its own lines)
  else if (waiting) doing(kind === "farm" ? t("Turn a card: each answer tends a plot.") : t("Turn a card: each answer reels a fish in. Bigger fish take more."));
  else if (practiseChosen) doing(kind === "farm" ? t("Practice round: nothing is due, so these are your chosen words. Nothing grows from them.")
    : t("Practice round: nothing is due, so these are your chosen words. Nothing is caught."));

  function end(quiet = false) {
    if (closed) return;
    closed = true;
    if (same && !quiet) same.uid = practice ? (practice.done ? "" : String(practice.last)) : (handle && handle.current()) || "";
    if (checking) clearInterval(checking.timer);
    checking = null;
    document.removeEventListener("keydown", onKey, true);
    document.removeEventListener("keydown", onPracticeKey, true);
    if (practice) { clearInterval(practice.timer); practice = null; }
    if (refit) refit.disconnect();
    wrap.classList.remove("rp-practising");
    if (window.visualViewport) { window.visualViewport.removeEventListener("resize", sizeFull); window.visualViewport.removeEventListener("scroll", sizeFull); }
    try { player.stop(); } catch { /* nothing playing */ }
    stopDevice();
    dock.remove();
    bar.remove();
    box.remove();
    wrap.classList.remove("rp-on", "rp-done", "rp-count");
    if (!quiet) ended();
  }
  return { close: () => { if (!closed) handle.close(); }, reviewing: () => !closed,
    /** The game's own time for this frame: `now`, or while it waits (the end screen) the moment it stopped at. `moving`:
     * something is still on its way (the last card's catch, a watering), which plays to its end first. */
    time: gameTime,
    /** A game moment has the whole screen until `done` settles (a big catch, until it is tapped away): the cards and
     * their clocks wait under it, and no spot check opens. */
    cover(done) {
      covers++;
      Promise.resolve(done).catch(() => {}).then(() => { covers = Math.max(0, covers - 1); });
    },
    /** Resolves once no spot check is on screen: a moment that takes the screen waits its turn, never over a timed question. */
    quiet: () => new Promise((r) => { const look = () => (closed || !checking ? r() : setTimeout(look, 150)); look(); }),
    /** (`hold`) The thing the cards were opening is done: the spot check owed, if there is one, is asked now, over the
     * cards as any other; resolves once it is answered (at once with none owed). While something has the whole screen
     * it stays owed. */
    settle: () => new Promise((r) => {
      const c = hold && !closed && !checking && covers === 0 ? owedCheck(hold.owed) : null;
      if (c) ask(c.word);
      const look = () => (closed || !checking ? r() : setTimeout(look, 150));
      look();
    }) };
}
