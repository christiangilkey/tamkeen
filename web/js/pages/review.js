// The vocab reviewer: flashcards over the Vocab page, scheduled by FSRS (web/js/review/fsrs.js).
//
// A card's front is in the learner's own language: the word's meaning with the translated
// sentence under it. Its back has the answer on top, large and alone (the word, its sentence
// and its audio), and under a clear gap everything else about the word: grammar notes and
// "Memorization notes", the learner's own box for a mnemonic (the meaning is the line under the word). There are two answers,
// "Remembered" and "Not remembered": buttons, a swipe of the card, or the keyboard. A missed
// word comes back a few cards later until it has been remembered once. A slim bar on the card
// fills toward a time goal for it and a clock in the top bar counts the session (both can be
// switched off in the reviewer's settings; review/cardtimer.js).
//
// It opens as a layer over the page, not as a page of its own, so closing it lands on the Vocab
// list exactly as it was. Every answer is sent to /reviews as it is given.
//
// The back can be put right as it is reviewed: under the word its meaning, and under the sentence
// its translation, small (in the learner's own language); a tap on any of the four turns it into a
// text box, and holding a word of the sentence (or of the translation) lights it up as part of what
// is being learned, or puts it out. Both are saved like the note boxes (review/cardedit.js).

import { api, buzz, esc, fmtDate, h, platform, state as app, toast } from "../app.js";
import { detectLanguage, langAttrs, langInfo } from "../languages.js";
import { formatTime } from "../wordlookup.js";
import { stripMarks } from "../cardtext.js";
import { EDITABLE_SELECTOR, editPayload, editValue, editable, fieldOf, holdPayload, meaningLine } from "../review/cardedit.js";
import { firstVisitTour, pageGuide, showGuide } from "../components/tour.js";
import { canSay } from "../cardvoice.js";
import { addReadings } from "../lexicon/readings.js";
import { getGame, reward, rollCard, trackStudy } from "../game/game.js";
import { BOSS_TIER, DUE_LUCK, EPIC, GOLDEN_LUCK, GOLDEN_MS, STREAK_STEPS, TIERS, golden, isBoss, lootState, luckFor } from "../game/loot.js";
import { centreSlot, cornerSlot, notice, reveal, tierBadge } from "../game/reveal.js";
import { calmFinds, placeKey } from "../game/calmfinds.js";
import { foundList } from "../game/foundlist.js";
import { clear as clearFinds } from "../game/haul.js";
import { clock as luckClock, openLuck } from "../game/luck.js";
import { gameOn } from "../components/gameswitch.js";
import { icon as gameIcon } from "../game/render.js";
import { vowelCard } from "../vowels.js";
import { AGAIN, GOOD, dayNumber, nextWait } from "../review/fsrs.js";
import { recordAnswer, regradeAnswer } from "../review/answerstep.js";
import { tipNow } from "../review/edittip.js";
import { controllerArea, highlightMove, highlightOn, highlightedEl, padInUse, padMenu, pressHighlighted } from "../gamepad.js";
import { NEW_CHOICES, NEW_MAX, NEW_PER_DAY, cleanNewPerDay, forecast, plan, prompt, queue, requeue, reviewable, states, strength, uidOf } from "../review/deck.js";
import { seeIt } from "../review/seeit.js";
import { practise, practiseButton } from "../review/pronounce.js";
import { cardScoring } from "../components/pronresult.js";
import { addToNotes } from "../review/mnemonic.js";
import { repairFormMeaning } from "../review/formrepair.js";
import { CARD_ICONS, EDIT_LABELS, HOLD_MS, drawLitLine, learnFromNote, memoPlaceholder, partSeconds, pastedInto,
         textBox } from "../review/cardtools.js";
import { fitWidth } from "../review/fitword.js";
import { wordTools } from "../components/wordtools.js";
import { t, uiLanguage } from "../i18n.js";
import { fitSteps, holdFigures } from "../components/steady.js";
import { cardGoal, deviceTimes, forgetAnswer, looks, model, noteAnswer } from "../review/goal.js";
import { GOAL_CHOICES, GOAL_MAX, GOAL_MIN, clockText, goalSeconds, presence, setClocks, setTimer, stopwatch, timerSettings } from "../review/cardtimer.js";
import { customChip } from "../review/customchip.js";
import { BACK_CHOICES, BACK_MAX, BACK_MIN, BOOST, answered as speedAnswered, barState, loadRecord, saveRecord, setSpeed, speedSettings, timedOut,
         shouldHold, todayBest, useBoost } from "../review/speedstreak.js";
import { icon } from "../icons.js";
import { appOut } from "../appvolume.js";
import { cardPicture, pictureTip } from "../components/cardpic.js";
import { grammarNotes } from "../components/grammarnotes.js";
import { ownNotes } from "../lexicon/grammarrecord.js";
import { notesMic } from "../components/notesmic.js";
import { otherSound, voiceTyping } from "../micturn.js";
import { cardDialect } from "../voiceplay.js";
import { feature } from "../prototype.js";
import { flipAudioSequence } from "../review/flipaudio.js";
import { cardTip } from "../components/firsttips.js";
import { finishCard } from "../review/finishcard.js";
import { habits, recommendNext } from "../review/recommend.js";
import { goalToday, openGoalEditor } from "../review/longgoalview.js";
import { studyLanguage } from "../languages.js";
import { folderShows } from "../folderlang.js";
import { openList, wordLists } from "../wordlists.js";
import { NONE } from "../review/folderpicks.js";
import { langLog } from "../review/longgoal.js";
import { CONTENT_WORDS, moreWordsShown, openMoreWords } from "../review/morewords.js";
import { addTicked, startWords, voicesInto } from "../review/startwords.js";
import { practiceAgain, practiceChoices, practiceDeck } from "../review/practice.js";
import { PRACTICE_NOTE, openPracticePicker } from "../review/practicepick.js";
import { checkFace, fitCheck, readingChecks, readingInGames, wearReverse } from "../review/readcheckview.js";
import { readingLevel, setReadingLevel } from "../review/readcheck.js";
import { cardButtonsShown, waitLeft } from "../review/cardbuttons.js";
import { readingShareControl, readingShareOn } from "../components/readingshare.js";
import { TRANSLATION_KEY, showTranslationOn, translationButton } from "../review/showtranslation.js";
import { askAi, definerConfig } from "../define-service.js";

export const MORE_NEW = 10;      // "Learn 10 more new words" at the end of a session
const KEY_GUARD_MS = 250; // a key held down while the card turns must not answer it too
// (HOLD_MS, how long a word of the sentence is held to light it up, and EDIT_LABELS, what a screen reader
// calls each text box a tap opens, are the shared card tools', review/cardtools.js.)

function pref(key, fallback) {
  try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; }
}
function setPref(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}
/** Does the reviewer say each word when its card turns ("Play audio automatically" in its settings, on unless switched
 * off on this device)? The spot checks under a game follow it too. */
export const reviewAutoplay = () => pref("reviewAutoplay", true) !== false;
/** New words a day, as chosen in the reviewer's settings on this device. */
export function newPerDay() {
  const n = pref("reviewNewPerDay", NEW_PER_DAY);
  return cleanNewPerDay(n) ?? NEW_PER_DAY;
}
/** Change it (the reviewer's settings and the goal bar on the Vocab page share this one setting). */
export function setNewPerDay(n) {
  if (cleanNewPerDay(n) !== null) setPref("reviewNewPerDay", n);
}

/** Every answer ever given, by word: {uid: [[t, rating, day, ms], ...]}. */
export async function loadLog() {
  return (await api("/reviews")).reviews || {};
}

/**
 * Cards left to review today, and on each of the next days if none is reviewed in between, for the
 * number on the app's icon: {day, counts: [today, tomorrow, ...]} (day as in fsrs.dayNumber). The
 * later days let the phone's widget and icon roll over at midnight without the app being opened.
 */
export async function reviewsLeft(days = 7) {
  const [words, log] = await Promise.all([api("/vocab"), loadLog()]);
  const day = dayNumber();
  const counts = [];
  for (let i = 0; i < days; i++) {
    const o = overview(words, log, day + i);
    counts.push(o.due + o.fresh);
  }
  return { day, counts };
}

/** What is waiting among `words` today, for the banner on the Vocab page. */
export function overview(words, log, today = dayNumber()) {
  const cards = states(log);
  const p = plan(words, cards, today, newPerDay());
  const ahead = forecast(words, cards, today, 30);
  const next = ahead.findIndex((n) => n > 0);
  return { due: p.due.length, fresh: p.fresh.length, waiting: p.waiting, next: next < 0 ? null : { days: next + 1, count: ahead[next] },
           askable: (words || []).some(reviewable) };
}

// ----- sound: a few synthesised notes, no audio files (the game's sound switch silences them) -----
let audioCtx = null;
function tone(freq, start, length, type = "sine", volume = 0.07) {
  const s = app.status && app.status.settings;
  if (s && (s.game_sound === false || s.game_enabled === false)) return;  // sound off, or the game off
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + start;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(appOut(audioCtx));
    osc.start(t);
    osc.stop(t + length);
  } catch { /* no sound available */ }
}
const SOUND = {
  flip: () => tone(540, 0, 0.05, "triangle", 0.03),
  // Each answer in a row is a semitone higher than the last, up to an octave.
  yes: (streak) => { const f = 587 * 2 ** (Math.min(streak, 12) / 12); tone(f, 0, 0.1, "triangle"); tone(f * 1.5, 0.07, 0.18, "sine", 0.06); },
  no: () => { tone(233, 0, 0.16, "sine", 0.06); tone(175, 0.09, 0.22, "sine", 0.05); },
  cheer: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3, "triangle", 0.06)),
  undo: () => tone(392, 0, 0.08, "triangle", 0.04),
};

const ICON = {
  close: `<svg data-ic="close" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  undo: `<svg data-ic="undo" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7L4.5 11.5 9 16"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2"/></svg>`,
  gear: `<svg data-ic="settings" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="16" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/></svg>`,
  yes: `<svg data-ic="check" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  no: `<svg data-ic="close" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  paste: CARD_ICONS.paste,
  copy: CARD_ICONS.copy,
  check: CARD_ICONS.check,
  bulb: CARD_ICONS.bulb,
  down: CARD_ICONS.down,
  trash: `<svg data-ic="trash" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 11.2a1.5 1.5 0 0 0 1.5 1.3h6.4a1.5 1.5 0 0 0 1.5-1.3L17.5 7M10 10.8v5.2M14 10.8v5.2"/></svg>`,
  sound: `<svg data-ic="sound" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>`,
  clock: `<svg data-ic="clock" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M10 2.5h4"/></svg>`,
};
/** The banner's icon: two cards, one behind the other. */
export const CARDS_ICON = `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="7.5" y="3.5" width="12" height="15" rx="2.5" transform="rotate(8 13.5 11)"/><rect x="4.5" y="5.5" width="12" height="15" rx="2.5" fill="currentColor" fill-opacity=".22"/></svg>`;

const calm = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Run an animation to its end (at once for someone who has asked for less motion). A window that
 * is hidden or minimised stops drawing, and an animation would then never end by itself, so a
 * timer ends it: the reviewer must never be left waiting on one. */
async function play(el, frames, options) {
  if (calm() || !el.animate) return;
  const anim = el.animate(frames, options);
  let timer;
  try {
    await Promise.race([anim.finished, new Promise((done) => { timer = setTimeout(done, options.duration + 120); })]);
  } catch { /* cut short: carry on */ }
  clearTimeout(timer);
  try { anim.finish(); } catch { /* already over */ }
}

/**
 * Open the reviewer over the page.
 *   words        the words to review (the whole list, or the folder being looked at)
 *   allWords     every saved word: the game is told when none of them is left due today
 *   log          every answer by word (from loadLog); answers given here are added to it
 *   scope        the folder's name when only a folder is being reviewed
 *   playSnippet  (word, start, end) => Promise, the Vocab page's audio
 *   say          (word, "word" | "sentence") => Promise<{ended}>, the Vocab page's way of saying a
 *                card: its own audio, else the voice chosen for cards without (voiceplay.js)
 *   onDelete     (word) => void, told when a word is deleted from its card
 *   folders      () => [{uid, name}], the Vocab page's folders (the back's Folders tool)
 *   setFolder    (word, uid, on) => Promise, puts a word in a folder or takes it out
 *   newFolder    () => Promise<folder | null>, makes a folder (its name asked)
 *   onClose      called when the reviewer is put away
 *   chooseFolder ({close}) => void, "Choose another folder" in "Get more words" on "All caught up" (prototype
 *                "more_words", review/morewords.js): the folder picker for where the reviewer is; `close()` puts the
 *                reviewer away first, for a picker on the page under it (null: no folder row)
 * "Practise again" (prototype "practice_again", review/practice.js): the same cards over a set, shuffled, changing
 * nothing in the schedule and earning nothing:
 *   practice     {title, words}: open straight into a practice round over these cards (null: the day's cards as always)
 *   practiceFirst () => {title, words, own} | null: the set "Practise again" offers first on the summary (the folder
 *                the page has open, or the game's word choice under a game)
 * Docked beside a game (prototype "review_play", game/reviewplay.js), the same reviewer with every card answered the
 * same way (the one `grade` below), drawn in a box of the game's page instead of over the whole screen:
 *   dock         the box to draw it in (null: over the whole screen, as from the Vocab page)
 *   onTurn       (word) => void, told as a card is turned (the game casts, or walks to its plot)
 *   onAnswer     ({word, uid, rating, remembered, entry, lucky, earned, redo, last, check}) => void, told after each answer has done
 *                everything it does in the full-screen reviewer; `redo`: it answers again a card whose answer was
 *                taken back (Undo), so the game doesn't act a second time for it; `check`: a reading check, which has no
 *                entry: the schedule knows nothing of it
 *   hold         () => boolean: while true (a spot check is open in the game) the cards wait: no turning, no answer,
 *                no keys, and the time bar holds
 *   evenLuck     true: a missed card rolls for luck as a remembered one, with no streak (game/loot.js LUCK; Adventure's
 *                fights, prototype adv_cards)
 *   cardMoves    {in (card) => boolean, out (card, from) => Promise}: the game moves the card itself (an attack's card, prototype
 *                papyrus_cards, game/papyruscard.js): dealt in (false: laid as always), and taken off once marked, the same
 *                whatever the mark: then no stamp, no lean and no cheer or sigh of the reviewer's own either
 *   count        () => {got, need} or null: the cards of what the game is opening, on the bar instead of the session's
 *   keepGoing    (prototype practice_cards, review/keepgoing.js) with nothing left to do the cards go on with learned words
 *                instead of the end screen, recording nothing; a card that comes due takes over by itself
 *   leaveTo      (hash) => void: a fight's own way of being left for another page ("Find words in Content")
 *   pickFolder   {now(), set(id), added(cards)}: the folders the games deal from (game/reviewplay.js), for the same end screen
 *   first        a word's uid: its card comes first, if it is one of the session's (a card cancelled in a battle:
 *                game/reviewplay.js `same`)
 * Returns {close, regrade (word) => boolean, current () => the uid of the card on the table until it is marked, or "", el},
 * or null when a reviewer is open already.
 * (The card lights the word in its sentence with the same renderer as the Vocab page: cardtext.js litTextHtml.)
 */
export function openReview({ words, allWords = words, log, scope = "", playSnippet, say = null, onDelete = () => {},
  folders = () => [], setFolder = async () => false, newFolder = async () => null, onClose = () => {}, extraNew = 0,
  practice = null, practiceFirst = null, stopAudio = () => {},
  dock = null, onTurn = null, onAnswer = null, hold = () => false, onPractice = null, chooseFolder = null, evenLuck = false, first = "", cardMoves = null,
  keepGoing = null, leaveTo = null, pickFolder = null, count = null }) {
  if (document.querySelector(".rv")) return null;
  // A practice round on now ({title, words}): see review/practice.js. Nothing below sends an answer, moves a memory
  // state, rolls, pays or counts toward the day while it is set.
  let practising = practice && feature("practice_again") ? { title: String(practice.title || ""), words: practice.words || [] } : null;
  const cards = states(log);
  let perDay = newPerDay();
  // Extra new words allowed this session: asked for at the end of a session ("Learn 10 more"), or by a
  // long-term "new words" goal (`extraNew`, review/longgoal.js goalNewWords). The setting is never changed.
  let bonus = Math.max(0, Math.floor(Number(extraNew) || 0));
  const goalExtra = bonus;             // (a goal's words are today's own work: they don't roll as extras)
  let autoplay = pref("reviewAutoplay", true);
  // Then the sentence too, and the time bar waits for both (prototype flip_audio_sequence: review/flipaudio.js).
  let autoplayBoth = pref("reviewAutoplayBoth", false) === true;
  const bothOn = () => feature("flip_audio_sequence") && autoplay && autoplayBoth;
  let listen = null;                  // the word and sentence playing as the card turned: the clocks wait for it
  let timers = timerSettings();        // the time bar on each card, the session clock, a card's time goal
  let speed = speedSettings();         // the bar as a countdown (speed streak) or calm, seconds on the back, boosts
  let record = loadRecord();           // the speed streak, the best ones and the boosts banked (this device)
  const pace = model(log, deviceTimes());  // how long this learner takes, for the "Auto" time goal
  // Now and then a reading check between the cards (prototype reading_checks, review/readcheckview.js): a known word
  // underlined in a sentence. It changes only its reading score, never a card's schedule. Docked beside a game it is laid
  // on this same card and is one more card to the game (prototype reading_in_games: `check`, gradeCheck).
  const inGame = Boolean(dock);
  const reading = !inGame ? (feature("reading_checks") ? readingChecks({ words: allWords, cards }) : null)
    : readingInGames() ? readingChecks({ words: allWords, cards, inGame }) : null;
  let check = null;                    // the reading check on the table ({word, check}); todo[0] waits under it
  let plainLook = () => {};            // takes its copper look off the table

  const el = h(`<div class="rv${dock ? " rv-docked" : ""}" role="dialog" aria-modal="true" aria-label="Review your vocab">
    <div class="rv-bg"></div><div class="rv-glow"></div>
    <header class="rv-top">
      <button type="button" class="rv-x" title="Close (Esc)" aria-label="Close">${ICON.close}</button>
      <div class="rv-progress" role="progressbar" aria-label="Session progress"><i></i></div>
      <span class="rv-clock" role="timer" title="Time in this session" aria-label="Time in this session" hidden>${ICON.clock}<span>0:00</span></span>
      <span class="rv-left" translate="no"></span>
      ${keepGoing ? `<button type="button" class="rv-newwords" hidden>${t("Other cards")}</button>` : ""}
      <button type="button" class="rv-streak" title="Luck" aria-label="Luck" translate="no" hidden></button>
      <button type="button" class="rv-undo" title="Take back the last answer (Z)" aria-label="Undo the last answer" disabled>${ICON.undo}</button>
      <button type="button" class="rv-gear" title="Reviewer settings" aria-label="Reviewer settings">${ICON.gear}</button>
    </header>
    <div class="rv-settings" hidden>
      <button type="button" class="rv-help" title="How to review">How to review</button>
      <div>
        <h3>New words a day</h3>
        <div class="rv-chips">${NEW_CHOICES.map((n) => `<button type="button" data-n="${n}">${n}</button>`).join("")}</div>
      </div>
      <label class="rv-check"><input type="checkbox" class="rv-auto"> Say the word when the card turns</label>
      <label class="rv-check rv-auto-both" hidden><input type="checkbox"> Then say the sentence, and start the time bar once both have played</label>
      <div class="rv-reading" hidden>
        <h3>Reading checks</h3>
        <div class="rv-chips"><button type="button" data-reading="off">Off</button><button type="button" data-reading="few">A few</button><button type="button" data-reading="more">More often</button></div>
        <p class="rv-note">Now and then a word you know, underlined in a sentence: say what it means. It never changes when a card is due.</p>
      </div>
      <div class="rv-timers">
        <h3>Timers</h3>
        <label class="rv-check"><input type="checkbox" class="rv-bar-on"> A time bar on each card</label>
        <label class="rv-check"><input type="checkbox" class="rv-clock-on"> A clock for the whole session</label>
      </div>
      <div class="rv-speedset">
        <h3>The time bar</h3>
        <div class="rv-chips rv-modes"><button type="button" data-mode="speed">Speed streak</button><button type="button" data-mode="calm">Calm</button></div>
        <p class="rv-note rv-mode-note"></p>
        <h3 class="rv-back-h">Time on the back</h3>
        <div class="rv-chips rv-backs">${BACK_CHOICES.map((n) => `<button type="button" data-back="${n}">${n} s</button>`).join("")}</div>
        <label class="rv-check rv-boosts-row"><input type="checkbox" class="rv-boosts-on"> Time boosts</label>
        <p class="rv-note rv-boosts-note">One for every ${BOOST.every} cards answered in time, up to ${BOOST.max}. Press B or tap +${BOOST.seconds} s to add ${BOOST.seconds} seconds to the bar.</p>
      </div>
      <div class="rv-goal">
        <h3>Time goal for each card</h3>
        <div class="rv-chips">${GOAL_CHOICES.map((c) => `<button type="button" data-goal="${c}">${c === "auto" ? "Auto" : `${c} s`}</button>`).join("")}</div>
        <p class="rv-note rv-goal-auto"></p>
        <p class="rv-note rv-calm-note">Going over is fine: the bar just turns a calmer colour, and nothing else happens.</p>
      </div>
      <p class="rv-keys"><kbd>Space</kbd> turn the card, then remembered · <kbd>1</kbd> or <kbd>←</kbd> not remembered · <kbd>2</kbd> or <kbd>→</kbd> remembered · <kbd>Z</kbd> undo · <kbd>B</kbd> time boost · <kbd>W</kbd> word · <kbd>S</kbd> sentence · <kbd>P</kbd> practise saying it · <kbd>N</kbd> personal notes · <kbd>Del</kbd> delete the word</p>
    </div>
    <main class="rv-stage">
      <div class="rv-wrap">
        <div class="rv-speedline" hidden>
          <span class="rv-speed" role="status" title="Speed streak: cards answered before the bar ran out">${icon("bolt", 16)}<b>0</b></span>
          <span class="rv-mid"><span class="rv-best" translate="no"></span><span class="rv-speedmsg" role="status"></span></span>
          <button type="button" class="rv-boost" title="Add ${BOOST.seconds} seconds to the bar (B)" aria-label="Add ${BOOST.seconds} seconds to the bar">+${BOOST.seconds} s <i></i></button>
        </div>
        <div class="rv-card">
          <div class="rv-timer" aria-hidden="true" hidden><i></i></div>
          <div class="rv-scroll"></div>
          <span class="rv-stamp yes">Remembered</span><span class="rv-stamp no">Again</span>
        </div>
      </div>
      <div class="rv-panel" hidden></div>
    </main>
    <footer class="rv-actions"></footer>
    <div class="rv-fx"></div>
    <div class="rv-loot"></div>
  </div>`);
  if (dock) { el.setAttribute("role", "region"); el.removeAttribute("aria-modal"); }  // (docked: a part of the game's page)
  const $ = (s) => el.querySelector(s);
  const card = $(".rv-card"), face = $(".rv-scroll"), actions = $(".rv-actions"), fx = $(".rv-fx"), panel = $(".rv-panel");
  // The end screen in a game is told by class, while it shows, to the cards (rv-done) and to the game (rp-done): rules
  // that looked for it with :has() made the browser work out the whole reviewer's styles anew at every change on a card,
  // up to 50 ms each time on a phone, twenty times as a card turned (measured 2026-12-29).
  const tellDone = () => {
    const there = !panel.hidden && !!panel.querySelector(":scope > .rv-finish"), game = el.closest(".live-wrap");
    if (el.classList.contains("rv-done") !== there) el.classList.toggle("rv-done", there);
    if (game && game.classList.contains("rp-done") !== there) game.classList.toggle("rp-done", there);
  };
  if (dock && typeof MutationObserver === "function") new MutationObserver(tellDone).observe(panel, { childList: true, attributes: true, attributeFilter: ["hidden"] });

  // ----- the session -----
  let todo = [];            // words still to answer, in order; todo[0] is the card on the table
  let flipped = false;      // the back is showing
  let onTable = "";         // the uid of the card on the table, until it is marked
  let busy = false;         // an animation is running: answers wait
  let flippedAt = 0;
  const session = { answered: 0, firstTry: 0, started: 0, finished: 0, streak: 0, best: 0, xp: 0 };
  const tried = new Set();  // words answered at least once this session
  const undo = [];
  const retaken = new Set();  // words whose answer was taken back: answering one again is no new moment in a game beside
  // Time with the reviewer in front (review/cardtimer.js): the card on the table, and the session.
  const cardWatch = stopwatch(), sessionWatch = stopwatch();
  // The countdown (review/speedstreak.js): each side of the card has its own time; it waits while a text box
  // on the card is open, a text box has the keyboard, a tool under the back (the Mnemonic maker…) is open or scrolled
  // to, the settings are open or any box is over the cards (`held`, speedstreak.js shouldHold), as well as while the
  // app is hidden. The card's own clock (cardWatch) waits at the same moments.
  const sideWatch = stopwatch();
  // The time the card has been on the table with the app in front, whatever the learner was doing with it (typing a
  // note, the Mnemonic maker): what "too fast for a roll" goes by (game/loot.js). The card's own clock leaves those
  // moments out, and a card that had been worked on for half a minute could still read as answered in a second.
  const tableWatch = stopwatch();
  let held = false;         // the countdown is waiting
  // Is the app away (review/cardtimer.js presence)? Worked out afresh at every tick and every event, and never from
  // one event alone: on the owner's phone the page's "shown again" sometimes never came, every clock stayed stopped,
  // the countdown froze and each answer after it read as given in 0 seconds: "Too fast", card after card (v0.88.0).
  const appFront = presence(document);
  let away = appFront.away;    // as the clocks were last set
  el.classList.toggle("away", away);
  /** Set every clock to how things stand now (the app away, something holding the learner: `held`). */
  function syncClocks() {
    const gone = appFront.away;
    setClocks(gone, held, { always: [sessionWatch, tableWatch], attention: [cardWatch, sideWatch] });
    if (gone === away) return;
    away = gone;
    el.classList.toggle("away", away);
    if (!away) { startBar(); tick(); }  // (the countdown drawn again from where it really is)
  }
  /** The learner did something in the reviewer (a card turned or answered, a tap): they are here, whatever the
   * page says about being hidden. */
  function here() {
    appFront.acted();
    if (away) syncClocks();
  }
  el.addEventListener("pointerdown", here, true);
  let sideExtra = 0;        // seconds a boost added to this side
  let sideOut = false;      // this side's time has run out
  let cardOut = false;      // a side of the card on the table ran out: its answer doesn't add to the streak
  let cardKind = "review";  // the card on the table: "new", "review" or "again" (for its time goal)

  // ----- luck (game/loot.js): every remembered card rolls for a reward; game/reveal.js shows it -----
  const lootHost = $(".rv-loot");
  const extras = new Set();          // words learned past the day's number ("Learn 10 more"): they roll as extras
  const finds = TIERS.map(() => 0);  // what this session's rolls found, by tier
  let carryMs = 0;                   // the time already spent on a card whose answer was taken back
  let showing = null;                // a big reveal in progress: the next card waits for it
  const CALM = feature("calm_finds"); // (what was found shows beside the card and holds nothing up: game/calmfinds.js; all of it at the end: game/foundlist.js)
  let listed = null;                 // (its finds the summary has shown: forgotten as the reviewer closes)
  // What an answer earned is shown in the one place on a card that is always empty: its top corner on the far
  // side from the status badge, level with the badge (the owner: "so they do not cover any information on the
  // screen"). One chip at a time, each after the last. Turning the card puts them all away: the back has no
  // empty corner. A big find (Epic and better) doesn't go there: it plays in the card's own place, between two
  // cards, starting at that place's top centre (bigSlot).
  let feed = [];                     // chips waiting their turn: (place) => the chip's Promise
  let feeding = null;                // the chip showing now
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  /** The corner's place on the card on the table (game/lootview.js cornerSlot), or null with no card there. */
  function slot() {
    const wrap = $(".rv-wrap");
    if (wrap.hidden) return null;
    // The card's own box: where it is laid out inside the wrap (layout numbers, which its entrance animation
    // doesn't move), NOT the wrap's box. The wrap also holds the speed streak's line above the card, and measuring
    // the wrap put the chips on that line and the timer bar (v0.56 to v0.65).
    const w = wrap.getBoundingClientRect(), all = el.getBoundingClientRect();
    const badge = flipped ? null : face.querySelector(".rv-kind");
    const first = flipped ? null : face.querySelector(".rv-meaning");
    return cornerSlot({ card: { left: w.left - all.left + card.offsetLeft, top: w.top - all.top + card.offsetTop, width: card.offsetWidth },
      host: { width: all.width },
      badge: badge ? badge.offsetWidth : 0, free: first ? first.offsetTop - face.scrollTop : Infinity,
      rtl: getComputedStyle(el).direction === "rtl" });
  }
  /** Where a big find plays (game/lootview.js centreSlot): the card's own box, empty between two cards, its tile
   * starting at that box's top centre, just under the speed streak's line. The owner, 2026-11-30: "When a big hit
   * happens, it [shouldn't] come from the right corner like the normal rolls, it should come from the center top".
   * Nothing round the card is covered: not that line, not the answer buttons. Null with no card's place there. */
  function bigSlot() {
    const wrap = $(".rv-wrap");
    if (wrap.hidden) return null;
    const w = wrap.getBoundingClientRect(), all = el.getBoundingClientRect();  // (the card's own box, as slot() takes it)
    return centreSlot({ card: { left: w.left - all.left + card.offsetLeft, top: w.top - all.top + card.offsetTop,
      width: card.offsetWidth, height: card.offsetHeight } });
  }
  /** Show the next chip waiting, if the card's front is there to show it on. */
  function nextChip() {
    const make = feed.shift();
    const place = make && !flipped ? slot() : null;
    if (!place) { feed = []; feeding = null; return; }
    const playing = make(place);
    feeding = playing;
    playing.then(() => { if (feeding === playing) nextChip(); });
  }
  /** Queue chips for the card's corner. (Not called `say`: that name is openReview's own `say` option, the
   * Vocab page's voice, and a function by the same name here took its place, so turning a card that says its
   * word threw and left the answer buttons dead: v0.53.0.) */
  function sayChips(chips) {
    feed.push(...chips);
    if (feeding) return;
    // A moment later, not at once: the card has only just been drawn, and the app's translator (i18n.js) rewrites
    // its badge and hint right after. Measured before that, a longer badge ("NEUES WORT") ended up under the chip.
    const waiting = feeding = Promise.resolve();
    queueMicrotask(() => { if (feeding === waiting) nextChip(); });
  }
  /** Put every chip away, waiting or showing (the card is turned, an answer taken back). A big reveal stays. */
  function clearChips() {
    feed = [];
    feeding = null;
    for (const chip of lootHost.querySelectorAll(".loot:not(.show)")) if (chip.lootEnd) chip.lootEnd();
  }
  /** New words past the day's number roll as extras: note which of `fresh` those are (`list`, `allowance`:
   * what the day's own number alone would have planned). */
  function markExtras(fresh, list = words, allowance = perDay + goalExtra) {
    if (bonus <= goalExtra && !(keepGoing && keepGoing.picks(cards).length)) return;
    const within = new Set(plan(list, cards, dayNumber(), Math.max(0, allowance)).fresh.map(uidOf));
    for (const v of fresh) if (!within.has(uidOf(v))) extras.add(uidOf(v));
  }

  /** The cards in their order, `first`'s before them all. */
  const firstOf = (list) => { const i = first ? list.findIndex((w) => uidOf(w) === first) : -1; return i > 0 ? [list[i], ...list.slice(0, i), ...list.slice(i + 1)] : list; };

  function begin() {
    sessionWatch.go();
    tick();
    if (practising && practising.going) practising = null; // (worked out afresh: goOn)
    el.classList.toggle("rv-again", Boolean(practising));
    if (practising) {  // a practice round: its cards shuffled, each once (missed ones come back within it)
      todo = firstOf(practiceDeck(practising.words));
      if (todo.length) show(); else finish();
      return;
    }
    const p = dayPlan();
    markExtras(p.fresh);
    todo = firstOf(queue(p.due, p.fresh));
    if (keepGoing && todo.length) keepGoing.due();
    if (todo.length) show(); else finish();
  }
  /** What there is to do now; under a game also the new words of a folder chosen there, whatever the day's number. */
  function dayPlan() {
    const p = plan(words, cards, dayNumber(), perDay + bonus);
    if (keepGoing) { const has = new Set(p.fresh); for (const v of keepGoing.picks(cards)) if (!has.has(v)) p.fresh.push(v); }
    return p;
  }
  /** (practice_cards) Nothing left to do: the next card. One that is due by now, else a learned word's. False: neither. */
  let keptFirst = first;
  function goOn() {
    if (!keepGoing || closed) return false;
    const p = dayPlan();
    if (p.due.length || p.fresh.length) { begin(); return true; }
    if (!keepGoing.next(cards, log)) return false;
    if (keepGoing.asks()) { finishInGame(); return true; } // (the way on is the player's choice, once)
    const v = keepGoing.next(cards, log, keptFirst);
    keptFirst = "";
    practising = { title: "", words: [], going: true };
    el.classList.add("rv-again");
    keepGoing.started();
    todo = [v];
    show();
    return true;
  }

  /** After the day's allowance changed: work out the rest of the session again around the card on the table. */
  function replan() {
    if (practising && practising.going) { if ($(".rv-wrap").hidden) return; const p = dayPlan(); if (p.due.length || p.fresh.length) begin(); return; }  // (more new words a day: they take over)
    if (practising) { header(); return; }  // (a practice round's cards don't depend on the day's allowance)
    const current = $(".rv-wrap").hidden ? null : todo[0];
    const taken = current && !cards.has(uidOf(current)) ? 1 : 0;
    const p = plan(words.filter((v) => v !== current), cards, dayNumber(), perDay + bonus - taken);
    markExtras(p.fresh, words.filter((v) => v !== current), perDay + goalExtra - taken);
    todo = [...(current ? [current] : []), ...queue(p.due, p.fresh)];
    if (!current) { if (todo.length) show(); else finish(); } else header();
  }

  function header() {
    const total = session.finished + todo.length;
    $(".rv-progress i").style.width = `${total ? (session.finished / total) * 100 : 100}%`;
    // ("N left" at the width of its widest figures, and never narrower within a session: at 10 → 9 it lost a
    // figure's width, and the bar beside it grew)
    const going = Boolean(practising && practising.going), newWords = $(".rv-newwords"); // (practice under a game has no end to count down to: the way to new words stands there)
    if (newWords) { newWords.hidden = !going || !panel.hidden; $(".rv-left").hidden = going; }
    // (in a game the bar tells what the game needs: a thing that takes several cards, how far it is; an attack is one card and
    // practice has no end, so neither has a bar: Chris, 2026-12-29)
    const c = count && count(), line = $(".rv-progress");
    if (c) line.firstElementChild.style.width = `${Math.min(100, (c.got / Math.max(1, c.need)) * 100)}%`;
    line.classList.toggle("rv-nobar", inGame && !c && (going || !!cardMoves));
    holdFigures($(".rv-left"), todo.length ? t("{0} left", todo.length) : "", { never: "narrower" });
    paintLuck();
    $(".rv-undo").disabled = !undo.length;
  }

  /** The top bar's chip: right answers in a row, the luck the card on the table rolls at, and the time
   * left of a Golden hour. A tap opens the Luck sheet. (With the game off: the plain count, as before.) */
  // (in a fight that asks a card for each attack neither the chip nor the speed line is ever seen, adventure-ui.js
  // .adv-cards: nothing of them is measured there, which laid the card out again several times as it opened)
  const unseen = () => !!dock && !!dock.closest(".adv-cards");
  function paintLuck() {
    const chip = $(".rv-streak");
    if (unseen()) return;
    if (practising) { chip.hidden = true; return; }  // (a practice round rolls nothing)
    if (!gameOn()) {
      chip.hidden = session.streak < 2;
      chip.disabled = true;
      chip.textContent = `🔥 ${session.streak}`;
      return;
    }
    const g = getGame();
    const L = lootState(g);
    const v = $(".rv-wrap").hidden ? null : todo[0];
    const extra = !!v && extras.has(uidOf(v));
    const next = luckFor(g, { due: !extra, extra, streak: L.streak + 1 });
    const left = golden(g);
    chip.hidden = false;
    chip.disabled = false;
    chip.classList.toggle("golden", left > 0);
    el.classList.toggle("golden", left > 0);
    // (kept short, for a phone's top bar: the luck shows once it is more or less than a due card's own)
    const run = L.streak >= 2;
    // (With other luck than a due card's own, the run and the luck show side by side: the run's place is then kept
    // while there is no run, so the chip is one width from card to card; review.css.)
    const odd = next.luck !== DUE_LUCK;
    chip.innerHTML = `${run || odd ? `<em${run ? "" : " hidden"}>${gameIcon("combo")}<b>${run ? L.streak : 0}</b></em>` : ""}${!run || odd ? `<span>×${Math.round(next.luck * 100) / 100}</span>` : ""}${left ? `<i>${luckClock(left)}</i>` : ""}`;
    const until = chip.querySelector("i"); // (the Golden hour's clock: as wide at 9:11 as at 9:08)
    if (until) holdFigures(until, until.textContent);
    // (and the chip never gets narrower within a session: beside a run the luck's own figures change, "×6" to "×6.6")
    if (chip.offsetWidth > (Number(chip.dataset.w) || 0)) { chip.dataset.w = chip.offsetWidth; chip.style.minWidth = `${chip.offsetWidth}px`; }
  }

  // ----- the timers: a bar on the card filling toward its time goal, a clock for the session -----
  const bar = $(".rv-timer");
  /** The card on the table's time goal, in seconds. */
  const goalNow = () => goalSeconds(timers.goal, cardGoal(pace, cardKind));
  /** Start the bar for the card on the table, as far along as the card's time already is. */
  function startBar() {
    const fill = bar.firstElementChild;
    bar.hidden = !timers.bar || !!check || $(".rv-wrap").hidden;  // (a reading check has no time goal)
    bar.classList.remove("over", "warn", "low", "out");
    bar.classList.toggle("count", counting());
    fill.style.animation = "none";
    paintSpeed();
    if (bar.hidden) return;
    if (counting()) {
      const seconds = sideSeconds(), ms = sideWatch.ms();
      bar.title = `${flipped ? "Time on the back" : "Time on the front"}: ${seconds} s`;
      const st = barState(ms, seconds);
      if (st.step) bar.classList.add(st.step);
      void fill.offsetWidth;
      if (st.step !== "out") fill.style.animation = `rv-count ${seconds}s linear ${-ms / 1000}s forwards`;
      return;
    }
    const seconds = goalNow();
    bar.title = `Time goal for this card: ${seconds} s`;
    void fill.offsetWidth;  // so the animation starts again from the beginning
    fill.style.animation = `rv-time ${seconds}s linear ${-cardWatch.ms() / 1000}s forwards`;
  }
  bar.firstElementChild.addEventListener("animationend", () => { if (!counting()) bar.classList.add("over"); });
  /** The countdown is on: the bar shown and set to "Speed streak". */
  const streaking = () => !practising && timers.bar && speed.mode === "speed";
  const counting = () => streaking() && !check;  // (a practice round: the calm bar only)
  /** The seconds the side on the table has: the card's time goal on the front, the chosen seconds on the back. */
  const sideSeconds = () => (flipped ? speed.back : goalNow()) + sideExtra;
  /** A side was put on the table (a new card, or the card turned): its countdown starts from full. */
  function startSide() {
    sideExtra = 0;
    sideOut = false;
    sideWatch.start();
    syncClocks();
    startBar();
  }
  /** What holds the learner's attention right now, for review/speedstreak.js shouldHold. */
  const TYPED = "input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=range]), textarea, select, [contenteditable]:not([contenteditable=false])";
  function holdFacts() {
    const f = document.activeElement;
    const toolPanel = flipped ? face.querySelector(".rv-tool-panel") : null;
    const line = flipped ? face.querySelector(".rv-details") : null;
    return {
      // (a box that is on screen: one left in the page but not shown must not hold the countdown for good.
      // .cue-box: a game's choice box, game/cue-ui.js)
      overlay: !settings.hidden || Boolean(asking) || hold() || [...document.querySelectorAll(".tour, .game-sheet-wrap, .modal-back, [role=\"alertdialog\"], .cue-box")].some((box) => box.getClientRects().length > 0),
      editing: Boolean(editing) || mics.some((m) => m.busy()),  // (notes being spoken wait as notes being typed do)
      typing: Boolean(f && f !== el && el.contains(f) && f.matches(TYPED)),
      flipped,
      listening: Boolean(listen) || Boolean(transAsk && transAsk.waiting()),  // (and while the AI writes a translation)
      toolOpen: Boolean(toolPanel && !toolPanel.hidden),
      scrollTop: face.scrollTop,
      lineTop: line ? line.getBoundingClientRect().top - face.getBoundingClientRect().top : Infinity,
      viewHeight: face.clientHeight,
      atEnd: face.scrollTop + face.clientHeight >= face.scrollHeight - 8,
    };
  }
  /** Several times a second: hold the countdown, and the card's own clock (the answer's time, which feeds the time
   * estimates), while something else has the learner's attention (typing, the Mnemonic maker, the tools scrolled
   * to, a box over the cards); colour the countdown as it runs low, and end the streak when it runs out (nothing
   * else happens: the card stays). */
  function watchSide() {
    const hold = shouldHold(holdFacts());
    if (hold !== held) {
      held = hold;
      syncClocks();
      bar.classList.toggle("held", hold);
      if (!hold) startBar();
    }
    if (!counting() || bar.hidden || sideOut) return;
    const st = barState(sideWatch.ms(), sideSeconds());
    for (const c of ["warn", "low", "out"]) bar.classList.toggle(c, st.step === c);
    if (st.step !== "out") return;
    sideOut = true;
    cardOut = true;
    bar.firstElementChild.style.animation = "none";  // (empty, whatever frame the animation was drawn at)
    if (record.streak > 0) {
      record = timedOut(record);
      saveRecord(record);
      speedSay("Time's up: the streak starts again");
    }
    paintSpeed();
  }
  const sideTicker = setInterval(() => { syncClocks(); if (!away) watchSide(); }, 200);
  // What the speed streak has to say is said in its own line above the card (the "Best today" words make way for
  // a moment), never across the card, where it lay over the word (the owner: popups must "not cover anything").
  let speedSaying = 0;
  let speedSaid = { text: "", at: 0 };
  function speedSay(text, pop = "") {
    const line = $(".rv-speedline");
    speedSaid = { text, at: Date.now() };
    if (line.hidden) { shout(text); return; }  // (no card on the table: across the summary, as before)
    line.querySelector(".rv-speedmsg").textContent = text;
    line.classList.add("saying");
    clearTimeout(speedSaying);
    speedSaying = setTimeout(() => {
      line.classList.remove("saying");
      line.querySelector(".rv-speedmsg").textContent = "";
      const b = pop && $(pop);  // (the part of the line it was about springs as it comes back)
      if (b) { b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); }
    }, 2200);
  }
  /** The line above the card: the speed streak, the best ones and the boosts banked. */
  function paintSpeed() {
    const line = $(".rv-speedline");
    line.hidden = !streaking() || $(".rv-wrap").hidden;
    line.classList.toggle("resting", !!check); // (a reading check isn't timed: the line's room stays, so the card keeps its size)
    el.classList.toggle("speed", !line.hidden);
    if (line.hidden || unseen()) return;
    const today = todayBest(record, dayNumber());
    // Nothing on this line slides sideways after an answer (the owner, 2026-12-01): its numbers keep the width of
    // their widest figures and never get narrower, and the words said about the streak (speedSay) lie in the "Best"
    // words' own place (review.css .rv-mid) instead of taking their room.
    holdFigures($(".rv-speed b"), String(record.streak), { never: "narrower", room: 2 });
    holdFigures($(".rv-best"), t("Best today {0} · Best {1}", today, record.best), { never: "narrower", room: 2 });
    const mid = $(".rv-mid"); // (too long for one line on a narrow screen: two smaller ones, all of it shown)
    fitSteps($(".rv-best"), () => mid.scrollWidth > mid.clientWidth + 1 || $(".rv-best").scrollWidth > $(".rv-best").clientWidth + 1, 1);
    const boost = $(".rv-boost");
    boost.hidden = !speed.boosts;
    boost.disabled = !record.boosts || sideOut;
    holdFigures(boost.lastElementChild, `×${record.boosts}`, { never: "narrower" });
  }
  /** Spend a boost: more seconds for the side on the table. */
  function boost() {
    if (!counting() || !speed.boosts || sideOut || $(".rv-wrap").hidden) return;
    const r = useBoost(record);
    if (!r) return;
    record = r;
    saveRecord(record);
    sideExtra += BOOST.seconds;
    startBar();
    const b = $(".rv-boost");
    b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
  }
  $(".rv-boost").onclick = boost;
  /** The session clock's number (and whether it shows at all). */
  function tick() {
    const clock = $(".rv-clock");
    clock.hidden = !timers.clock || (!session.answered && !panel.hidden);  // not on "All caught up"
    if (!clock.hidden) holdFigures(clock.lastElementChild, clockText(sessionWatch.ms())); // (as wide at 0:11 as at 0:08)
    if (el.classList.contains("golden")) paintLuck();  // (a Golden hour counts down)
  }
  const ticker = setInterval(() => { if (!away) tick(); }, 1000);
  // The app hidden (another window in front, the phone showing another app): every clock stops, at once. Coming back
  // starts them again here too, but doesn't depend on it: the countdown's own tick (sideTicker) sets the clocks
  // several times a second, and a card turned or answered does as well (here()).
  const onVisible = () => {
    if (document.hidden) appFront.hid();
    syncClocks();
  };
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("pageshow", onVisible);
  window.addEventListener("focus", onVisible);

  // ----- drawing a card -----
  function front(v) {
    if (editing) closeEditor(true);
    putToolsAway();
    transAsk = null;
    const p = prompt(v), state = cards.get(uidOf(v));
    const boss = bossWord(v);
    const kind = practising ? ["practice", "Practice"] : boss ? ["bossword", "Boss word"] : !state ? ["new", "New word"] : state.learning ? ["again", "Once more"] : ["", "Review"];
    const tip = practising ? "" : cardTip(); // (the first card on this device: how to answer, one quiet line: firsttips.js, prototype "first_lines")
    face.classList.remove("more");
    face.onscroll = null;
    face.innerHTML = `<div class="rv-front">
      <span class="rv-kind ${kind[0]}">${kind[1]}</span>
      <div class="rv-meaning"${p.meaning.length > 34 ? ` style="font-size:clamp(22px, 5.8vw, 30px)"` : ""}>${esc(p.meaning)}</div>
      ${p.sentence.length ? `<div class="rv-sentence">${p.sentence.map(([text, hit]) => (hit ? `<b>${esc(text)}</b>` : esc(text))).join("")}</div>` : ""}
      ${boss ? `<div class="rv-boss-note">Remember it and it pays at least ${TIERS[BOSS_TIER].name}</div>` : ""}
      ${tip ? `<p class="rv-tip">${esc(t(tip))}</p>` : ""}
    </div>`;
    fitBig();
    actions.innerHTML = `<button type="button" class="rv-show"><span>Show the word <kbd>Space</kbd></span></button>`;
    actions.querySelector(".rv-show").onclick = flip;
    // An old card whose meaning is the dictionary's "active participle of …": the translation now (review/formrepair.js).
    repairFormMeaning(v, studyOf(v), (change) => {
      if (closed || todo[0] !== v) return;
      saveCard(v, change);
      const shown = face.querySelector(".rv-front .rv-meaning");
      if (shown) { shown.textContent = prompt(v).meaning; fitWidth(shown); }
      drawMeaning(v);
    });
  }

  /** Is this word a boss (missed on four different days: game/loot.js)? Its card turns gold. */
  const bossWord = (v) => !practising && gameOn() && !extras.has(uidOf(v)) && isBoss(getGame(), uidOf(v));

  // Every card can be heard: its own recording, or the voice chosen for cards without one (cardvoice.js).
  const hasWordAudio = (v) => canSay(v, "word");
  const hasSentenceAudio = (v) => canSay(v, "sentence");
  // How long each stretch plays, with the air the Vocab page's player leaves round it (review/cardtools.js partSeconds).
  const wordSeconds = (v) => partSeconds(v, "word");
  const sentenceSeconds = (v) => partSeconds(v, "sentence");
  // When audio started from this card will have finished: "Say it" must not record over it.
  let audioOverAt = 0;
  const track = (seconds, started) => {
    audioOverAt = Date.now() + seconds * 1000 + 400;  // until it has loaded and started
    return started.then((playing) => {
      audioOverAt = Date.now() + seconds * 1000;
      if (playing && playing.ended) playing.ended.then(() => { audioOverAt = Math.min(audioOverAt, Date.now()); });  // over now
      return playing;  // { ended }: "Say it" waits on it
    }, (e) => { audioOverAt = 0; throw e; });
  };
  // (A page that hands in no `say` plays only cards with a recording of their own.)
  const sayPart = say || ((v, part) => (part === "word" ? playSnippet(v, v.start, v.end ?? v.start + 1)
    : playSnippet(v, v.sent_start, v.sent_end ?? v.sent_start + 3)));
  // (a speaker button, a key or "Say it" ends the word and sentence playing by themselves: the one asked for plays)
  const sayWord = (v, quiet) => { cutListen(); return track(wordSeconds(v), sayPart(v, "word"))
    .catch((e) => { if (!quiet) toast(e.message, { error: true }); }); };
  const saySentence = (v, quiet) => { cutListen(); return track(sentenceSeconds(v), sayPart(v, "sentence"))
    .catch((e) => { if (!quiet) toast(e.message, { error: true }); }); };
  /** Play the word, then the sentence, as the card turns (bothOn): started in the tap itself, so Safari on an iPhone
   * lets it play. The time bar and the card's clock hold until the last one ends (holdFacts listening). */
  function listenBoth(v) {
    const parts = [];
    if (hasWordAudio(v)) parts.push({ part: "word", seconds: wordSeconds(v) });
    if (hasSentenceAudio(v)) parts.push({ part: "sentence", seconds: sentenceSeconds(v) });
    if (!parts.length) return false;  // nothing to hear: the time bar runs at once
    const run = flipAudioSequence({
      parts,
      say: (part) => track(part === "word" ? wordSeconds(v) : sentenceSeconds(v), sayPart(v, part)),
      stop: () => { try { stopAudio(); } catch { /* the page's player is gone */ } },
      onDone: () => { if (listen === run) { listen = null; if (!closed) watchSide(); } },
    });
    listen = run;
    return true;
  }
  let grammar = null;  // the card's grammar facts
  // ----- the microphone in the notes boxes (components/notesmic.js, prototype notes_mic) -----
  // Its words are the card's it was tapped on: what comes after that card was answered (the last word of a sentence,
  // or a recording still being written down) is added to that card's notes, not to the next one's.
  let mics = [];  // those of the card on the table
  function notesMicOf(v, field, box) {
    return notesMic(box, {
      study: () => studyOf(v),
      variety: () => cardDialect(v),
      stopAudio: () => {
        if (editing) closeEditor(true);
        cutListen(true);
        try { stopAudio(); } catch { /* the page's player is gone */ }
        audioOverAt = 0;
      },
      changed: () => { if (!closed && face.contains(box)) { more(); watchSide(); } },
      late: (put) => {
        if (v.deleted) return;
        const had = field === "notes" ? ownNotes(v) : String(v[field] || "");
        const value = put(had);
        if (value === had) return;
        edit(v, field, value);
        flushEdits();
        const now = !closed && flipped && todo[0] === v ? face.querySelector(`.rv-details .${field}`) : null;  // (it is back: Undo)
        if (now) { now.value = value; fit(now); more(); }
      },
    });
  }

  /** Stop waiting for the word and sentence (`stop`: and silence them: the card answered, gone or closed). */
  function cutListen(stop = false) {
    if (!listen) return;
    const run = listen;
    listen = null;
    run.cancel(stop);
    if (!closed) watchSide();
  }

  // A notes box is as tall as what is written in it (up to a limit), so nothing hides in a
  // two-line window. (A hidden window measures nothing: the box then keeps its plain height.)
  function fit(box) {
    if (box.tagName !== "TEXTAREA" || !box.scrollHeight) return;
    box.style.height = "auto";
    box.style.height = `${box.scrollHeight + box.offsetHeight - box.clientHeight}px`; // (and its edges: one too short scrolls a pixel or two itself, and takes the card's own scrolling)
  }
  /** Is there more of the back below the card's edge? (The card then fades out at the bottom.) */
  const more = () => {
    face.classList.toggle("more", face.scrollHeight - face.clientHeight - face.scrollTop > 6);
    // (docked beside a game, the card is short: its fade never starts above the meaning's last line, so the word and the
    // meaning always show clearly and only what follows fades; the owner, 2026-11-28. Only the docked rule reads it.)
    if (!dock) return;
    const m = face.querySelector(".rv-back .rv-ans-meaning:not([hidden]), .rc-meaning");
    face.style.setProperty("--clear-to", m ? `${Math.max(0, Math.round(m.getBoundingClientRect().bottom - face.getBoundingClientRect().top + 6))}px` : "0px");
  };
  // A window resized, or a phone turned: the boxes wrap their text differently.
  /** The card's big texts (the back's word, the front's meaning) fitted to the card's width again. */
  const fitBig = () => { fitCheck(face); for (const big of face.querySelectorAll(".rv-back .rv-word, .rv-front .rv-meaning")) fitWidth(big); };
  const onResize = () => { fitBig(); if (!flipped || check) return; for (const box of face.querySelectorAll("textarea")) fit(box); more(); };
  window.addEventListener("resize", onResize);
  // (a reading check is fitted to the card once the card has its size: it is laid before its sheet and its buttons are)
  const checkRoom = new ResizeObserver(() => { if (check) { fitCheck(face); more(); } });
  checkRoom.observe(face);
  // (measured in the card's own font: one that arrives after the card was drawn makes the words wider)
  const onFonts = () => { if (!closed) fitBig(); };
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", onFonts);

  // ----- Memorization notes: Paste, and the Mnemonic maker -----
  /** Put what is on the clipboard into Memorization notes (after what is there already), saved like typing. */
  async function pasteInto(box, v) {
    const notes = await pastedInto(box.value);  // (review/cardtools.js: the Vocab list's Paste does the same)
    if (notes === null) return;
    box.value = notes;
    fit(box);
    more();
    edit(v, "memo", box.value);
    box.focus({ preventScroll: true });
  }

  // ----- the answer: the word and its meaning, the sentence and its translation -----
  // The owner: "include the English translation of the word and the sentence but smaller on the back
  // of the card as well". The meaning sits small under the word and the translation under the
  // sentence, in the learner's own language. A long sentence (or translation) shows the part round
  // its lit word, as everywhere (cardtext.js); where that part starts and ends is kept while the card
  // is on the table, so lighting up a word never makes the line jump.
  const ownLanguage = () => uiLanguage();
  // (Its direction is taken from the text itself: a meaning saved while the app spoke another
  // language reads the right way round too.)
  const ownDir = () => "auto";
  const studyOf = (v) => detectLanguage(stripMarks(v.sentence) || v.text);
  const cuts = new Map();  // "sentence" / "translation" -> {plain, lo, hi, before, after}
  let vowelled = "";       // the sentence on the table with vowel marks, once they came (Arabic, "Show vowels")

  function drawWord(v) {
    const word = face.querySelector(".rv-word");
    if (!word || (editing && editing.field === "text")) return;
    word.textContent = v.text;
    word.classList.toggle("long", v.text.length > 14);
    addReadings(word, studyOf(v));  // Japanese and Chinese: furigana / pinyin over it (when switched on)
    fitWidth(word);  // (made smaller until it fits on one line: never "desped / ir", review/fitword.js)
  }
  function drawMeaning(v) {
    const line = face.querySelector(".rv-ans-meaning");
    if (!line || (editing && editing.field === "meaning")) return;
    // (the one place the back shows the meaning; with none yet, a faint "What it means" to tap and type one)
    const shown = meaningLine(v, t("What it means"));
    line.textContent = shown.text;
    line.classList.toggle("empty", shown.empty);
    line.hidden = false;
  }
  /** The sentence or its translation, drawn by the Vocab list's renderer (cardtext.js litTextHtml),
   * lit where its ⟦ ⟧ marks say (else the sentence's word where it is found), with each word in a box
   * of its own (`.rv-tok`, saying where it is in the text) so it can be held. */
  function drawLit(v, field) {
    const sentence = field === "sentence";
    const line = face.querySelector(editable(field).selector);
    if (!line || (editing && editing.field === field)) return;
    // (prototype show_translation: the translation waits for its button, "Show translation" under the sentence)
    if (!sentence && transAsk && transAsk.place() === "ask") { line.hidden = true; line.innerHTML = ""; return; }
    const lang = sentence ? studyOf(v) : ownLanguage();
    drawLitLine(line, v, field, { cuts, lang, vowelled: sentence ? vowelled : "" });
    if (sentence && !line.hidden) addReadings(line, lang);
  }
  /** Everything in the answer drawn again from the card (after it was put right). */
  function drawAnswer(v) {
    drawWord(v);
    drawMeaning(v);
    drawLit(v, "sentence");
    drawLit(v, "translation");
    if (transAsk) transAsk.paint();
    // Arabic with "Show vowels" on: the word and its sentence vowelled, once the vowels are known.
    vowelCard(face, v, (shown) => { if (todo[0] !== v) return; vowelled = shown; drawLit(v, "sentence"); fitBig(); });
    more();
  }

  /** Save a change to the card the way the note boxes do: at once, and so it syncs. */
  function saveCard(v, change) {
    for (const [field, value] of Object.entries(change)) edit(v, field, value);
    flushEdits();
  }

  // ----- tap a text on the back: it turns into its own text box -----
  // Enter or a tap elsewhere saves it, Esc puts it back as it was. While it is open the card's keys
  // and swipes are typing and nothing else; a tap beside the box only closes it. The owner's earlier
  // "tap a word … to copy it": a Copy button under the open box now (one tap more).
  let editing = null;  // the open text box: {v, field, line, box}

  function tapEdit(target) {
    const v = todo[0];
    const line = target instanceof Element ? target.closest(EDITABLE_SELECTOR) : null;
    if (!v || !line || !face.contains(line)) return;
    const field = fieldOf((selector) => line.matches(selector));
    if (field) openEditor(v, field, line);
  }

  function openEditor(v, field, line) {
    const rules = editable(field);
    if (!rules || line.hidden || editing || busy || !flipped || todo[0] !== v) return;
    const me = { v, field, line };
    me.ed = textBox(line, {
      value: editValue(v, field),
      label: t(EDIT_LABELS[field]),
      ...(rules.study ? { study: studyOf(v) } : { lang: ownLanguage(), dir: ownDir() }),  // the word and its sentence: the language being learned
      onInput: more,
      onClose: (save, value, next) => {
        if (editing !== me) return;
        editing = null;
        const change = save ? editPayload(v, field, value) : null;
        if (change) saveCard(v, change);
        if (todo[0] === v && face.contains(line)) drawAnswer(v);
        // Keys go back to the card, unless another box (Grammar notes, say) was tapped.
        if (!(next instanceof Element && next.closest("input, textarea, select, button, a"))) el.focus({ preventScroll: true });
      },
    });
    me.box = me.ed.box;
    editing = me;
    more();
  }

  /** Put the open text box away: saved (`save`), or as it was. `next` = where the focus is going. */
  function closeEditor(save, next = null) {
    if (editing) editing.ed.close(save, next);
  }

  // ----- hold a word of the sentence: it lights up as part of the word being learned, or goes out -----
  function holdWord(v, tok) {
    const line = tok.closest(".rv-ans-sentence, .rv-ans-trans");
    if (!line || editing || todo[0] !== v || !flipped) return;
    const field = line.classList.contains("rv-ans-sentence") ? "sentence" : "translation";
    const range = [Number(tok.dataset.a), Number(tok.dataset.b)];
    const change = holdPayload(v, field, range);
    buzz("tick");
    if (change) saveCard(v, change);
    drawLit(v, field);
    const again = line.querySelector(`.rv-tok[data-a="${range[0]}"]`);
    if (again) again.classList.add("rv-held");  // a short ring round the word that changed
  }

  // ----- the Mnemonic maker (review/cardtools.js mnemonicMaker): keywords that sound like the word ("MUR-DER") -----
  // Use puts one at the end of Memorization notes, a blank line under what the learner wrote, saved like typing.
  function useMnemonic(v, text) {
    const memo = face.querySelector(".memo");
    if (!memo || memo.value.includes(text)) return;
    memo.value = addToNotes(memo.value, text);
    fit(memo);
    more();
    edit(v, "memo", memo.value);
    if (memoAt.word === v) memoAt.text = memo.value;  // (its keyword is the maker's: Use has learned from it)
  }

  // ----- the learner's own mnemonics: words in CAPITALS teach the Mnemonic maker (review/ownmnemonic.js) -----
  // What the notes said when last learned from: only capitals new since then count, once the learner leaves
  // the box (or the card), so a word half typed is never learned.
  const memoAt = { word: null, text: "" };
  function memoDone(v) {
    if (memoAt.word !== v) return;
    const before = memoAt.text, now = String(v.memo || "");
    if (before === now) return;
    memoAt.text = now;
    const box = face.querySelector(".memo");
    learnFromNote(v, before, now, { lang: studyOf(v), at: box && box.isConnected ? box : null,
      shown: (face.querySelector(".rv-word") || {}).textContent || "" });
  }

  // ----- "Show translation" under the sentence (review/showtranslation.js, prototype show_translation) -----
  // The owner, 2026-12-23: "underneath the sentences in the back of the cards, there should be a show translation
  // button, a blue one, above add picture". The translation then shows where it always has (drawLit), in the
  // learner's own language; a card with none gets one from the learner's AI, kept on the word.
  let transAsk = null;  // the button of the card on the table (null with the switch off: the back is as it was)
  function translationAsk(v) {
    const host = face.querySelector(".rv-trans-ask");
    if (!host) return null;
    return translationButton(host, v, {
      t, esc, icon,
      ask: askAi,
      study: (langInfo(studyOf(v)) || {}).name || "the language being learned",
      speaks: definerConfig().language || "English",
      online: () => typeof navigator === "undefined" || navigator.onLine !== false,
      save: (change) => saveCard(v, change),
      alive: () => !closed && todo[0] === v && flipped && face.contains(host),
      go: leaveFor,
      onChange: () => { drawLit(v, "translation"); more(); watchSide(); },
    });
  }

  // ----- the back's tools (components/wordtools.js), put away when the card turns or goes -----
  let tools = null;
  // The back is put together in turns, a piece a frame, while the card turns: its word, meaning and buttons first, then what
  // lies further down it (all of it in one frame stood a slow phone still for a quarter of a second at every card).
  let rest = [], restAt = 0;
  const nextRest = () => { restAt = rest.length ? requestAnimationFrame(() => { const job = rest.shift(); if (job) job(); nextRest(); }) : 0; };
  /** All that is still to come, now: before anything on the back is pressed. */
  const finishBack = () => { cancelAnimationFrame(restAt); const jobs = rest; rest = []; for (const job of jobs) job(); };
  el.addEventListener("pointerdown", finishBack, true);
  function putToolsAway() {
    cancelAnimationFrame(restAt); rest = [];
    if (tools) tools.close();
    tools = null;
  }

  /** Word, Sentence and Say it under the answer (drawn again when a new sentence or recording comes). */
  function paintListen(v) {
    const row = face.querySelector(".rv-listen");
    if (!row) return;
    const word = hasWordAudio(v), sentence = hasSentenceAudio(v);
    // With an Azure key, "Say it" also scores the attempt against what the native recording says (pronresult.js).
    const scoring = cardScoring(v, sentence ? "sentence" : "word", row);
    row.innerHTML = `${word ? `<button type="button" class="play-word">${ICON.sound} Word</button>` : ""}`
      + `${sentence ? `<button type="button" class="play-sent">${ICON.sound} Sentence</button>` : ""}${word || sentence ? practiseButton({ scored: !!scoring.score }) : ""}`;
    const pw = row.querySelector(".play-word"), ps = row.querySelector(".play-sent");
    if (pw) pw.onclick = () => sayWord(v);
    if (ps) ps.onclick = () => saySentence(v);
    const say = row.querySelector(".say-it");  // listens to the learner, then plays the sentence and the attempt
    if (say) {
      // The native model is the whole sentence (the owner's choice); the word's own audio only when
      // the card has no sentence audio.
      practise(say, {
        sayModel: () => (sentence ? saySentence(v, true) : sayWord(v, true)),
        modelSeconds: sentence ? sentenceSeconds(v) : wordSeconds(v),
        audioBusy: () => audioOverAt - Date.now(),
        onError: (m) => toast(m, { error: true }),
        ...scoring,
      });
    }
  }

  /** A reading check on the card, its front or (`turned`) its back: the same card and buttons, in copper. */
  function drawCheck(turned) {
    if (editing) closeEditor(true);
    putToolsAway();
    transAsk = null;
    face.onscroll = more; // (what is still left over at the smallest size scrolls, and fades to say so)
    face.innerHTML = checkFace(check, turned);
    face.scrollTop = 0;
    const key = (n) => `<small><kbd>${n}</kbd></small>`;
    actions.innerHTML = turned
      ? `<button type="button" class="rv-no"><span>${ICON.no} ${esc(t("Missed it"))}</span>${key(1)}</button><button type="button" class="rv-yes"><span>${ICON.yes} ${esc(t("Knew it"))}</span>${key(2)}</button>`
      : `<button type="button" class="rv-show"><span>${esc(t("Show the meaning"))} <kbd>Space</kbd></span></button>`;
    if (turned) {
      actions.querySelector(".rv-no").onclick = () => grade(AGAIN);
      actions.querySelector(".rv-yes").onclick = () => grade(GOOD);
    } else actions.querySelector(".rv-show").onclick = flip;
    fitCheck(face);
    more();
  }

  function back(v) {
    const whole = flipped; // (put back by Undo: all at once; turned over: in turns)
    if (editing) closeEditor(true);
    putToolsAway();
    const lang = langAttrs(studyOf(v));
    face.innerHTML = `<div class="rv-back">
      <div class="rv-answer">
        <div class="rv-word" ${lang}></div>
        <div class="rv-ans-meaning" translate="no" hidden></div>
        <div class="rv-ans-sentence" ${lang} hidden></div>
        <div class="rv-ans-trans" translate="no" hidden></div>${showTranslationOn() ? `
        <div class="rv-trans-ask" hidden></div>` : ""}
        <div class="rv-pic" hidden></div>
        <div class="rv-pic-tip" role="note" hidden></div>
        <div class="rv-listen"></div>
      </div>
      <div class="rv-details">
        <div class="rv-grammar" hidden></div>
        <label class="rv-field"><span>${feature("grammar_notes") ? "Your grammar notes" : "Grammar notes"}</span><textarea class="notes" rows="1" placeholder="Root, grammar, usage…"></textarea></label>
        <div class="rv-field">
          <div class="rv-field-head"><span>Memorization notes</span><button type="button" class="rv-paste" title="Paste what you copied into Memorization notes">${ICON.paste} Paste</button></div>
          <textarea class="memo" rows="1" aria-label="Memorization notes"></textarea>
        </div>
        <div class="vi-tools rv-tools" role="toolbar" aria-label="Tools for this word"></div>
        <div class="vi-panel rv-tool-panel" hidden></div>
        <div class="rv-source">
          <span>${v.episode_id ? `<a href="#/episode/${v.episode_id}?t=${v.start ?? 0}">${esc(v.episode_title || "Episode")}</a>` : esc(v.episode_title || "Added manually")}${v.episode_id && v.start != null ? ` · ${formatTime(v.start)}` : ""} · added ${fmtDate(v.created_at)}</span>
          <span class="saved" hidden>Saved</span>
          <button type="button" class="rv-trash" title="Delete this word (Del)" aria-label="Delete this word">${ICON.trash}</button>
        </div>
      </div>
    </div>`;
    face.querySelector(".rv-trash").onclick = () => askDelete(v);
    const memo = face.querySelector(".memo");
    memo.placeholder = memoPlaceholder();  // (with "Learn from my own mnemonics" on: the sound-alike in CAPITALS)
    memoAt.word = v;
    memoAt.text = String(v.memo || "");
    memo.addEventListener("blur", () => memoDone(v));
    face.querySelector(".rv-paste").onclick = () => pasteInto(memo, v);
    // The meaning and the translation are in the learner's own language (and never run through the
    // app's own translations: translate="no").
    for (const line of face.querySelectorAll(".rv-ans-meaning, .rv-ans-trans")) { line.lang = ownLanguage(); line.dir = ownDir(); }
    face.scrollTop = 0;
    face.onscroll = more;
    cuts.clear();
    vowelled = "";
    // (the meaning is the line under the word, tapped to type over: the owner, 2026-11-27, dropped the repeated
    // Meaning box here; the card's meaning itself is untouched)
    transAsk = translationAsk(v);
    drawAnswer(v);
    paintListen(v);
    const wait = nextWait(cards.get(uidOf(v)) || null, dayNumber());
    // ("see it in 2 days" is put in already translated, as one sentence: review/seeit.js says why)
    actions.innerHTML = `
      <button type="button" class="rv-no"><span>${ICON.no} Not remembered</span><small>comes back in a moment <kbd>1</kbd></small></button>
      <button type="button" class="rv-yes"><span>${ICON.yes} Remembered</span><small translate="no">${esc(seeIt(wait))} <kbd>2</kbd></small></button>`;
    if (practising && practising.going) for (const el of actions.querySelectorAll("small")) el.firstChild.data = `${t("practice")} `; // (its due date stays as it was)
    actions.querySelector(".rv-no").onclick = () => grade(AGAIN);
    actions.querySelector(".rv-yes").onclick = () => grade(GOOD);
    rest = [() => {
      // The picture on the back (components/cardpic.js, prototype card_pictures): a tap changes it.
      cardPicture(face.querySelector(".rv-pic"), v, { onChange: () => more() });
      // ... and the first time on this device, a tip on how to add pictures (cardpic.js pictureTip, prototype card_pictures_auto)
      pictureTip(face.querySelector(".rv-pic-tip")).then(more, () => {});
    }, () => {
      // Its grammar facts (components/grammarnotes.js, prototype grammar_notes)
      if (grammar) grammar.close();
      grammar = grammarNotes(face.querySelector(".rv-grammar"), v, { lang: () => v.language || studyOf(v), onChange: () => more() });
    }, () => {
      // (their microphones first: a box is measured with its text clear of them)
      mics = ["notes", "memo"].map((field) => notesMicOf(v, field, face.querySelector(`.rv-details .${field}`))).filter(Boolean);
      for (const field of ["notes", "memo"]) {
        const box = face.querySelector(`.rv-details .${field}`);
        box.value = field === "notes" ? ownNotes(v) : v[field] || "";
        box.oninput = () => { fit(box); edit(v, field, box.value); more(); };
        fit(box);
      }
    }, () => {
      // The Vocab list's tools (components/wordtools.js): the Mnemonic maker, a new example sentence, the word's
      // own recording, its folders; each opens under the row, so a sentence or mnemonics can be made while reviewing.
      tools = wordTools(face.querySelector(".rv-tools"), face.querySelector(".rv-tool-panel"), v, {
        studyLang: () => studyOf(v),
        save: (change) => saveCard(v, change),
        useMnemonic: (text) => useMnemonic(v, text),
        shownWord: () => (face.querySelector(".rv-word") || {}).textContent || "",  // (with its vowels, when shown)
        onLayout: more,
        sentenceUsed: () => { if (todo[0] !== v) return; cuts.clear(); vowelled = ""; drawAnswer(v); paintListen(v); },
        typeSentence: () => {
          const line = face.querySelector(".rv-ans-sentence");
          if (!line || todo[0] !== v) return;
          line.hidden = false;  // (a card with no sentence yet: its line is shown for the box)
          openEditor(v, "sentence", line);
        },
        recorded: () => { if (todo[0] === v && flipped) paintListen(v); },
        folders, setFolder, newFolder,
        reveal: (p) => p.scrollIntoView({ block: "nearest", behavior: "smooth" }),  // (the card scrolls, not the page)
      });
    }, more];
    if (whole) finishBack(); else nextRest();
  }

  /** Once on this device, on a back: a word on what can be done with it (the app's page guides, components/tour.js:
   * "Show the guides again" in Settings). Only while a back is there, and not among the first cards (review/edittip.js). */
  function editHint() {
    firstVisitTour("review", el, [{ target: ".rv-answer", title: "Edit a card",
      text: "Tap any text to change it. Hold a word in the sentence to highlight it." }],
      { when: () => !closed && tipNow({ flipped, busy, log }) });
  }

  /** Put todo[0] on the table (its back, when an answer has just been taken back). */
  function show(showBack = false) {
    cutListen(true);  // (the next card never plays over the last one's sentence)
    otherSound();     // (nor is it listened over: voice typing stops with its card)
    mics = [];
    panel.hidden = true;
    if (inGame) {  // (the end screen goes for good, before the card is measured: left in the page, it kept the top row away and the card's paper over the answers: Chris, 2026-12-29)
      const end = panel.querySelector(":scope > .rv-finish");
      if (end) end.remove();
      tellDone();
    }
    $(".rv-wrap").hidden = false;
    actions.hidden = false;
    seeToButtons();
    lean(0);
    flipped = showBack;
    if (showBack) clearChips();
    if (!showBack) carryMs = 0;
    plainLook();
    plainLook = () => {};
    check = inGame && reading && !showBack ? reading.lay() : null;
    if (check) plainLook = wearReverse(card, true);
    card.classList.toggle("rv-checking", !!check);
    card.classList.toggle("rv-bossed", !check && bossWord(todo[0]));
    if (check) drawCheck(false); else (showBack ? back : front)(todo[0]);
    onTable = check ? "" : uidOf(todo[0]);
    const state = cards.get(uidOf(todo[0]));
    cardKind = !state ? "new" : state.learning && state.day === dayNumber() ? "again" : "review";
    cardWatch.start();
    tableWatch.start();
    laidAt = performance.now();
    turnedAt = showBack ? -1e9 : Infinity;
    actions.classList.remove("rv-soon");
    flippedAt = showBack ? Date.now() : 0;
    cardOut = false;
    startSide();
    header();
    if (cardMoves && cardMoves.in(card)) return;
    play(card, [{ transform: "translateY(20px) scale(.93)", opacity: 0 }, { transform: "none", opacity: 1 }],
         { duration: 280, easing: "cubic-bezier(.2, 1.35, .4, 1)" });
  }

  /**
   * A card in a game never stays without its buttons or its top row (Chris, 2026-12-29: new words came with neither, and
   * the fight couldn't go on). Looked at half a second after a card is laid or turned, once nothing moves; whatever hid them is
   * taken off, and buttons that aren't there are built anew. If that isn't enough, `rv-plain` shows them whatever else says.
   */
  /**
   * In a game no answer that can be given is ever thrown away (Chris, 2026-12-29: quick answers didn't count, unsaid, and
   * one move asked card after card). So the answers aren't live before they count: a moment after the card has turned, and
   * once its question has been up long enough for the games' own rule (review/cardbuttons.js). They fill as they come live.
   */
  let turnedAt = Infinity, laidAt = 0, warming = 0;
  const openFor = () => performance.now() - laidAt + carryMs; // (by the wall: a phone that wrongly says it is hidden stops the other clocks)
  const early = () => (inGame ? waitLeft({ open: openFor(), turned: performance.now() - turnedAt }) : 0);
  function warm() {
    clearTimeout(warming);
    const left = early();
    actions.classList.toggle("rv-soon", left > 0);
    if (!left) return;
    actions.style.setProperty("--soon", `${Math.ceil(left)}ms`);
    warming = setTimeout(() => { if (!closed) warm(); }, left);
  }
  let seeing = 0;
  function seeToButtons() {
    if (!inGame) return;
    clearTimeout(seeing);
    seeing = setTimeout(() => {
      if (closed || !panel.hidden || !todo.length) return;
      if (busy || hold()) { seeToButtons(); return; }
      if (cardButtonsShown(el)) return;
      console.warn("Cards: the buttons weren't there and were put back:", el.className, "/", dock.className);
      el.classList.remove("rv-done");
      dock.classList.remove("rp-prep", "pc-wait", "pc-away", "pc-gone");
      actions.hidden = false;
      actions.style.opacity = "";
      if (!actions.querySelector("button")) { if (check) drawCheck(flipped); else (flipped ? back : front)(todo[0]); }
      el.classList.toggle("rv-plain", !cardButtonsShown(el));
    }, 500);
  }

  async function flip() {
    if (flipped || busy || !todo.length || $(".rv-wrap").hidden || hold()) return;
    here();
    busy = true;
    clearChips();  // (whatever the last answer earned leaves the corner: the back has no empty one)
    // (try/finally: whatever goes wrong while the card turns, the answer buttons are never left dead)
    try {
      const v = check ? check.word : todo[0];
      SOUND.flip();
      const listening = !check && bothOn() && listenBoth(v);  // (first, inside the tap: an iPhone plays only what a tap starts)
      if (onTurn) { try { onTurn(v); } catch { /* the game beside the cards must never stop them */ } }
      tilt(0, 0);
      // (on the papyrus card the buttons lie on its paper: out of sight before it turns, back as it lies flat again)
      const onPaper = !!card.querySelector(".pc-paper");
      if (onPaper) { await play(actions, [{ opacity: 1 }, { opacity: 0 }], { duration: 60 }); actions.style.opacity = "0"; }
      await play(card, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(90deg)" }], { duration: 140, easing: "ease-in" });
      if (check) drawCheck(true); else back(v);
      if (inGame) { turnedAt = performance.now(); warm(); }
      flipped = true;
      flippedAt = Date.now();
      if (listening) watchSide();  // (held before the back's countdown starts: it waits for the word and sentence)
      startSide();  // (the back has its own time)
      // With a game controller, the highlight starts on the main answer, as on Xbox: A answers Remembered.
      if (padInUse()) highlightOn(actions.querySelector(".rv-yes"));
      if (!check && !listening && autoplay && hasWordAudio(v)) sayWord(v, true);
      const flat = play(card, [{ transform: "rotateY(-90deg)" }, { transform: "rotateY(0deg)" }], { duration: 260, easing: "cubic-bezier(.2, 1.4, .4, 1)" });
      if (onPaper) await play(actions, [{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { duration: 260 });
      actions.style.opacity = "";
      await flat;
    } finally {
      busy = false;
      actions.style.opacity = "";
    }
    seeToButtons();
    if (!check) editHint();
  }

  // ----- typing on the back: saved a moment after the last keystroke, and before the card leaves -----
  let pending = null;
  function edit(word, field, value) {
    if (pending && (pending.word !== word || pending.field !== field)) flushEdits();
    if (pending) clearTimeout(pending.timer);
    word[field] = value;
    pending = { word, field, value, timer: setTimeout(flushEdits, 500) };
  }
  function flushEdits() {
    if (!pending) return;
    const { word, field, value, timer } = pending;
    clearTimeout(timer);
    pending = null;
    api(`/vocab/${word.id}`, { method: "PATCH", body: { [field]: value } }).then(() => {
      word.updated_at = Date.now() / 1000;
      const mark = todo[0] === word && face.querySelector(".saved");
      if (mark) { mark.hidden = false; setTimeout(() => (mark.hidden = true), 1200); }
    }).catch((e) => toast(e.message, { error: true }));
  }

  // ----- answering -----
  const send = (uid, [t, rating, day, ms]) => api("/reviews", { method: "POST", body: { uid, t, rating, day, ms } })
    .then(() => window.dispatchEvent(new Event("tamkeen:reviewed")))  // the number on the app's icon
    .catch((e) => toast(`That answer wasn't saved: ${e.message}`, { error: true }));

  async function grade(rating, from = "") {
    if (!flipped || busy || !todo.length || hold() || early() > 0) return;
    cutListen(true);  // (answered: the sentence still to come is not played)
    otherSound();     // (and voice typing stops, its words kept: notesMicOf)
    if (check) return gradeCheck(rating, from);
    if (practising) return practiseAnswer(rating, from);
    here();
    if (editing) closeEditor(true);  // (an answer button pressed while a text box was open: the text is kept first)
    busy = true;
    flushEdits();
    memoDone(todo[0]);  // (notes typed and answered without leaving the box: their capitals still count)
    const word = todo[0], uid = uidOf(word);
    onTable = "";
    cardWatch.stop();  // the time the card was looked at, without any time the app was hidden
    tableWatch.stop();
    // The card is answered: its countdown stops here, where it is. It used to run on while the card flew off and
    // while a big find played in its place (several seconds), and could run out then: "Time's up: the streak
    // starts again" for a card answered in time.
    sideWatch.stop();
    bar.firstElementChild.style.animationPlayState = "paused";
    // (the answer's entry and the word's new memory state: review/answerstep.js. A card answered docked beside a game
    // comes through this same grade, so it changes exactly as it does here.)
    const { before, entry } = recordAnswer({ cards, log, uid, rating, ms: cardWatch.ms(), now: Date.now(), today: dayNumber() });
    const day = entry[2];
    const step = { word, entry, before, todo: [...todo], session: { ...session }, firstTime: !tried.has(uid), lucky: null, speed: record };
    undo.push(step);
    send(uid, entry);
    noteAnswer(log[uid], day);  // the time this word took today, for the estimate under the banner

    const remembered = rating === GOOD;
    // The speed streak: either answer counts, so long as the bar hadn't run out (review/speedstreak.js).
    if (counting()) {
      const sp = speedAnswered(record, !cardOut, day);
      record = sp.rec;
      saveRecord(record);
      paintSpeed();  // (the streak's new number at once, not when the next card comes: a big find can play before it)
      const which = sp.best ? ".rv-speed" : ".rv-boost";
      if (sp.best && record.streak >= 5) speedSay(`New best speed streak: ${record.streak}`, which);
      else if (sp.boost) speedSay(`+${BOOST.seconds} s boost earned`, which);
      else if (sp.best) { const b = $(which); b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); }
    }
    session.answered++;
    if (!tried.has(uid)) {
      tried.add(uid);
      if (remembered) session.firstTry++;
      if (!before) session.started++;
    }
    if (remembered) {
      session.finished++;
      session.streak++;
      session.best = Math.max(session.best, session.streak);
      todo = todo.slice(1);
    } else {
      session.streak = 0;
      todo = requeue(todo.slice(1), word);
    }
    const cleared = remembered && !plan(allWords, cards, dayNumber(), 0).due.length;  // nothing left due anywhere
    const earned = reward({ type: "review", quiet: true, cleared, fresh: !before }); // (fresh: a new word's first answer)
    if (earned) session.xp += earned.xp;
    // A remembered card rolls for a reward; a missed one ends the run of right answers (game/loot.js).
    // ("Too fast" goes by the time the card was on the table, not by the card's own clock: tableWatch.)
    if (reading) reading.answered();  // (each normal card earns its part of a reading check)
    const lucky = rollCard({ correct: remembered, ms: Math.max(entry[3] + carryMs, openFor()), uid, due: !extras.has(uid), extra: extras.has(uid), even: evenLuck });
    step.lucky = lucky;
    if (cardMoves) buzz("tick"); else cheer(remembered, earned, lucky);
    if (lucky && lucky.rolled) finds[lucky.tier]++;
    const told = chipsFor(remembered, earned, lucky);
    clearChips();  // (the last card's, if it was answered this quickly)
    header();
    // Docked beside a game: the game plays its moment for this answer, everything above done as always.
    const redo = retaken.delete(uid);
    // (`last`: no card is left after this one, so a game finishes what it has under way: the pond lands its fish)
    if (onAnswer) { try { onAnswer({ word, uid, rating, remembered, entry, lucky, earned, redo, last: !todo.length, ms: openFor() }); } catch { /* the game must never stop the cards */ } }
    if (remembered && !cardMoves) { const bar = $(".rv-progress"); bar.classList.remove("bump"); void bar.offsetWidth; bar.classList.add("bump"); }
    await leaves({ remembered, from, told, lucky });
  }

  /** A reading check answered in a game: to the game a card like any other, and it pays as one, the same whichever answer
   * (`even`). The card's schedule never hears of it: only its reading record does (review/readcheckview.js `keep`), so
   * there is no entry to send, no speed streak and nothing for Undo. Its roll goes by a name of its own, so the word's
   * normal card still rolls in full that day. In a practice round it earns nothing, as every card there. */
  async function gradeCheck(rating, from = "") {
    here();
    busy = true;
    const { word } = check, uid = uidOf(word), remembered = rating === GOOD;
    cardWatch.stop();
    tableWatch.stop();
    sideWatch.stop();
    reading.keep(check, remembered);
    const earned = practising ? null : reward({ type: "review", quiet: true });
    if (earned) session.xp += earned.xp;
    const lucky = practising ? null : rollCard({ correct: remembered, ms: openFor(), uid: `reading:${uid}`, due: true, extra: false, even: true });
    if (cardMoves) buzz("tick"); else cheer(remembered, earned, lucky, false);
    if (lucky && lucky.rolled) finds[lucky.tier]++;
    const told = chipsFor(false, earned, lucky);  // (what it paid; never a run of right answers)
    clearChips();
    header();
    if (onAnswer) { try { onAnswer({ word, uid, rating, remembered, entry: null, lucky, earned, redo: false, last: false, check: true, ms: openFor(), ...(practising ? { again: true } : {}) }); } catch { /* the game must never stop the cards */ } }
    await leaves({ remembered, from, told, lucky });
  }

  /** An answered card goes, what it earned is seen, and the next one is laid (or the summary). */
  async function leaves({ remembered, from, told, lucky }) {
    if (cardMoves) await gameTakes(from);
    else {
      const dir = remembered ? 1 : -1;
      const stamp = $(`.rv-stamp.${remembered ? "yes" : "no"}`);
      stamp.style.opacity = "1";
      lean(dir);
      await play(card, [{ transform: from || "none", opacity: 1 }, { transform: `translateX(${dir * 115}vw) rotate(${dir * 22}deg)`, opacity: 0.3 }],
                 { duration: 300, easing: "cubic-bezier(.5, 0, .9, .5)" });
      card.style.transform = "";
      card.classList.remove("dragging");
      stamp.style.opacity = "";
    }
    // The answered card has gone. Until the next one is drawn, the table is empty (the card's box stays, unseen).
    card.style.visibility = "hidden";
    if (told.big && !closed) {  // a big find plays in the card's place, where it covers nothing, and the next card waits for it
      showing = reveal(lootHost, lucky, { ...(bigSlot() || {}) });
      await showing;
      showing = null;
    }
    if (told.quietly) told.quietly();
    if (lucky && lucky.golden && !closed) goldenHour();
    if (!todo.length && told.main && !closed) {
      // The session's last card: what it earned shows where the card was for a moment, then the summary.
      const last = told.main(slot() || {});
      await Promise.race([last, (last.landed || Promise.resolve()).then(() => pause(900))]);
      clearChips();
    }
    // A reading check now and then, in the card's place before the next one (prototype reading_checks). Its answer
    // changes only the word's reading score (review/readcheck.js); the cards wait for it (busy).
    // (in a game it is laid on the card itself: show)
    if (reading && !inGame && todo.length && !closed && reading.due()) await reading.turn({ wrap: $(".rv-wrap"), card, actions });
    card.style.visibility = "";
    busy = false;
    if (closed) return;
    if (todo.length) {
      show();
      sayChips([...(told.main ? [told.main] : []), ...told.more.map((m) => m.chip)]);
    } else {
      finish();
      // (over the summary, as before; with what the speed streak's line was saying when its card went)
      const lines = [...(Date.now() - speedSaid.at < 2200 ? [speedSaid.text] : []), ...told.more.map((m) => m.shout)];
      lines.forEach((text, i) => setTimeout(() => { if (!closed) shout(text); }, i * 1400));
    }
  }

  /** The game takes the marked card off the table (`cardMoves`): a card dragged there goes from where it was let go. */
  async function gameTakes(from) {
    lean(0);
    for (const s of el.querySelectorAll(".rv-stamp")) s.style.opacity = "";
    await cardMoves.out(card, from || "none");
    card.style.transform = "";
    card.classList.remove("dragging");
  }

  /** A practice answer's card flies off the table as grade's does, right for "Remembered", left for "Not remembered".
   * Until the next one is drawn the table is empty (the card's box stays, unseen: `visibility` is put back after). */
  async function flyOff(remembered, from = "") {
    if (cardMoves) { await gameTakes(from); card.style.visibility = "hidden"; return; }
    const dir = remembered ? 1 : -1;
    const stamp = $(`.rv-stamp.${remembered ? "yes" : "no"}`);
    stamp.style.opacity = "1";
    lean(dir);
    await play(card, [{ transform: from || "none", opacity: 1 }, { transform: `translateX(${dir * 115}vw) rotate(${dir * 22}deg)`, opacity: 0.3 }],
               { duration: 300, easing: "cubic-bezier(.5, 0, .9, .5)" });
    card.style.transform = "";
    card.classList.remove("dragging");
    stamp.style.opacity = "";
    card.style.visibility = "hidden";
  }

  /** An answer in a practice round (prototype "practice_again", review/practice.js): nothing is sent or recorded (no
   * review log entry, no memory state, no time for the day's estimate, no speed streak), nothing rolls or pays (no XP,
   * glow, luck, day's goal or streak). "Not remembered" brings the card back a few cards later in this round; that is
   * all. Under a game the answer is still told (`again: true`), and the game plays a moment that gives nothing. */
  async function practiseAnswer(rating, from = "") {
    here();
    if (editing) closeEditor(true);
    busy = true;
    flushEdits();
    memoDone(todo[0]);
    const word = todo[0], uid = uidOf(word);
    onTable = "";
    cardWatch.stop();
    tableWatch.stop();
    sideWatch.stop();
    bar.firstElementChild.style.animationPlayState = "paused";
    const remembered = rating === GOOD;
    undo.push({ word, practice: true, todo: [...todo], session: { ...session }, firstTime: !tried.has(uid) });
    session.answered++;
    if (!tried.has(uid)) {
      tried.add(uid);
      if (remembered) session.firstTry++;
    }
    if (remembered) {
      session.finished++;
      session.streak++;
      session.best = Math.max(session.best, session.streak);
      todo = todo.slice(1);
    } else {
      session.streak = 0;
      todo = practiceAgain(todo.slice(1), word);
    }
    if (reading && inGame) reading.answered();  // (in the games practice cards earn their checks too)
    if (cardMoves) buzz("tick"); else cheer(remembered, null, null);
    clearChips();
    header();
    const redo = retaken.delete(uid);
    if (practising.going) { todo = []; keepGoing.practised(uid); } // (what comes next is worked out afresh: goOn)
    if (onAnswer) { try { onAnswer({ word, uid, rating, remembered, entry: null, lucky: null, earned: null, redo, again: true, ms: openFor() }); } catch { /* the game must never stop the cards */ } }
    if (remembered && !cardMoves) { const line = $(".rv-progress"); line.classList.remove("bump"); void line.offsetWidth; line.classList.add("bump"); }
    try {
      await flyOff(remembered, from);
    } finally {
      card.style.visibility = "";
      busy = false;
    }
    if (closed) return;
    if (todo.length) show(); else finish();
  }

  /** Start a practice round over `choice` ({title, words}) in this same reviewer, over the whole screen or docked: the
   * session's numbers start again, and Undo starts empty (an answer of the day's cards can't be taken back from in it). */
  function startPractice(choice) {
    if (closed || busy || !choice || !feature("practice_again")) return;
    practising = { title: String(choice.title || ""), words: choice.words || [] };
    Object.assign(session, { answered: 0, firstTry: 0, started: 0, finished: 0, streak: 0, best: 0, xp: 0 });
    tried.clear();
    undo.length = 0;
    retaken.clear();
    finds.fill(0);
    sessionWatch.start();
    begin();
  }
  /** "Practise again" on the summary: the sets to choose from (review/practice.js practiceChoices). */
  function practiceSets() {
    let first = null;
    try { first = practiceFirst ? practiceFirst() : null; } catch { first = null; }
    return practiceChoices({ words: allWords, log, folders: folders(), day: dayNumber(), first,
      noneName: t("Not in a folder"), todayName: t("All of today's cards") });
  }

  /** A roll has started a Golden hour: the table turns gold and the top bar's chip counts it down (what says
   * so in words is one of chipsFor's). */
  function goldenHour() {
    if (CALM) { paintLuck(); return; }
    const r = el.getBoundingClientRect();
    burst(r.width / 2, r.height * 0.3, 60, ["#ffb11f", "#ffe9a8", "#ffd54a", "#ffffff"], 320);
    SOUND.cheer();
    paintLuck();
  }

  /**
   * What an answer earned and what there is to say about it, as chips for the card's corner:
   *   big   the roll found an Epic or better (reveal.js shows that on the empty table instead)
   *   main  (place) => the chip: the roll's find with the XP after it; or why nothing rolled; or the XP alone
   *   more  what follows, each {chip: (place) => ..., shout: the same in a line, for when no card is left to
   *         show it on}: a run of right answers, a Golden hour begun, the day's cards cleared
   */
  function chipsFor(remembered, earned, lucky) {
    if (CALM) { const teller = calmFinds(el), notes = notesFor(remembered, earned, lucky); return { big: false, main: null, more: [], quietly: () => teller.find(lucky, earned && earned.xp, notes) }; }
    const xp = earned && earned.xp ? t("+{0} XP", earned.xp) : "";
    const note = (art, name, text, colour, more = {}) => (place) => notice(lootHost, { art, name, text, colour, ...more, ...place });
    const out = { big: !!(lucky && lucky.rolled && lucky.tier >= EPIC), main: null, more: [] };
    if (lucky && lucky.rolled) {
      if (!out.big) out.main = (place) => reveal(lootHost, lucky, { ...place, also: xp });
    } else if (lucky && lucky.shielded) out.main = note("icon/streak_shield", t("Streak shield used"), t("{0} in a row kept", lucky.streak), "#4fd17a");
    else if (lucky && lucky.why === "wrong" && lucky.lost >= STREAK_STEPS[0][0]) out.main = note("icon/combo", t("Run ended"), t("{0} in a row", lucky.lost), "#aab4c3");
    // (said on the next card, so it names the card it is about: the owner's pick, "Review 2B")
    else if (lucky && lucky.why === "fast") out.main = note("icon/clock", t("Last card"), t("Too fast: no roll"), "#aab4c3");
    else if (lucky && lucky.why === "spent") out.main = note("icon/clock", t("Extra rolls used up"), t("More tomorrow"), "#aab4c3");
    else if (xp) out.main = (place) => notice(lootHost, { art: "icon/xp", text: xp, colour: "#aab4c3", hold: 1200, ...place, small: true });
    if (remembered) {
      // The run of right answers: the game's own count when it is on (it raises the luck at 10, 25 and 50).
      const run = lucky ? lucky.streak : session.streak;
      const step = lucky && lucky.rolled ? STREAK_STEPS.find(([n]) => n === run) : null;
      if (step) out.more.push({ chip: note("icon/combo", t("{0} in a row!", run), `${t("Luck")} ×${step[1]}`, "#ff8a3d"), shout: `${run} in a row! Luck ×${step[1]}` });
      else if (run >= 5 && run % 5 === 0 && (!lucky || lucky.rolled)) out.more.push({ chip: note("icon/combo", t("{0} in a row!", run), "", "#ff8a3d"), shout: `${run} in a row!` });
    }
    if (lucky && lucky.golden) {
      const minutes = Math.round(GOLDEN_MS / 60000);
      out.more.push({ chip: note("icon/luck", t("Luck charm"), `${t("Luck")} ×${GOLDEN_LUCK} · ${luckClock(GOLDEN_MS)}`, "#ffb11f", { hold: 2600 }),
        shout: `Luck charm! Luck ×${GOLDEN_LUCK} for ${minutes} minutes` });
    }
    if (earned && earned.cleared) {
      const got = [earned.glow ? t("+{0} glow", earned.glow.toLocaleString()) : "", earned.both ? t("+{0} XP", earned.both.xp) : "",
        earned.both ? t("+{0} coins", earned.both.coins) : ""].filter(Boolean).join(" · ");
      out.more.push({ chip: note("icon/glow", t("Today's cards cleared!"), got, "#f1cf7b", { hold: 2600 }),
        shout: earned.glow ? `Today's cards cleared! +${earned.glow.toLocaleString()} glow` : "Today's cards cleared!" });
      if (earned.both) out.more.push({ chip: null, shout: `Battle and cards both done today: +${earned.both.xp} XP, +${earned.both.coins} coins` });
    }
    out.more = out.more.filter((m) => m.chip || !todo.length);  // (the both-done line is said by the cleared chip on a card)
    return out;
  }

  /** (prototype calm_finds) What there is to say about an answer besides its find, as calmfinds.js shows it: the same
   * things chipsFor says. `plate`: said on a plate; `list`: said again in the list at the end. */
  function notesFor(remembered, earned, lucky) {
    const out = [], say = (art, text, sub = "", more = {}) => out.push({ art: `icon/${art}`, text, sub, ...more });
    if (lucky && lucky.shielded) say("streak_shield", t("Streak shield used"), t("{0} in a row kept", lucky.streak), { list: true });
    else if (lucky && lucky.why === "wrong" && lucky.lost >= STREAK_STEPS[0][0]) say("combo", t("Run ended"), t("{0} in a row", lucky.lost));
    else if (lucky && lucky.why === "fast") say("clock", t("Too fast: no roll"));
    else if (lucky && lucky.why === "spent") say("clock", t("Extra rolls used up"), t("More tomorrow"));
    if (remembered) {
      const run = lucky ? lucky.streak : session.streak, step = lucky && lucky.rolled ? STREAK_STEPS.find(([n]) => n === run) : null;
      if (step || (run >= 5 && run % 5 === 0 && (!lucky || lucky.rolled))) say("combo", t("{0} in a row!", run), step ? `${t("Luck")} ×${step[1]}` : "");
    }
    if (lucky && lucky.golden) say("luck", t("Luck charm"), `${t("Luck")} ×${GOLDEN_LUCK} · ${luckClock(GOLDEN_MS)}`, { plate: true, list: true });
    if (earned && earned.cleared) {
      const both = earned.both, glow = earned.glow || 0;
      say("glow", t("Today's cards cleared!"), [glow ? t("+{0} glow", glow.toLocaleString()) : "", both ? t("+{0} XP", both.xp) : "", both ? t("+{0} coins", both.coins) : ""].filter(Boolean).join(" · "), { plate: true, list: true });
    }
    return out;
  }

  function takeBack() {
    if (busy || !undo.length || hold()) return;
    here();
    flushEdits();
    if (todo.length) memoDone(todo[0]);
    const last = undo.pop(), uid = uidOf(last.word);
    retaken.add(uid);
    if (last.practice) {  // (a practice answer: nothing was sent or rolled, so nothing to take back but the round's place)
      todo = last.todo.filter((x) => !x.deleted);
      Object.assign(session, last.session);
      if (last.firstTime) tried.delete(uid);
      clearChips();
      SOUND.undo();
      show(true);
      return;
    }
    if (practising) { practising = null; el.classList.remove("rv-again"); } // (the last due card's answer, taken back from the practice after it)
    last.entry[1] = 0;                       // the log holds this same list: 0 means "taken back"
    send(uid, last.entry);
    forgetAnswer(last.entry[0]);
    if (last.before) cards.set(uid, last.before); else cards.delete(uid);
    todo = last.todo.filter((x) => !x.deleted);
    Object.assign(session, last.session);
    if (last.speed) { record = last.speed; saveRecord(record); }  // (the speed streak as it was before that answer)
    if (last.firstTime) tried.delete(uid);
    if (last.lucky) last.lucky.undo();  // (the run of right answers and its shield; what a roll paid stays paid)
    clearChips();
    SOUND.undo();
    show(true);
    carryMs = last.entry[3];            // the card has been looked at already: answering it again isn't "too fast"
  }

  /** A spot check in the game beside a docked reviewer (game/reviewplay.js) found that a card answered "Remembered"
   * wasn't: it becomes "Not remembered" as if that had been pressed (review/answerstep.js regradeAnswer, in a way
   * every device's sync keeps), and comes back a few cards on, or next when the session had ended. Nothing else
   * changes (the owner: "with no other penalty"): what its roll paid and its XP stay. Returns whether it changed. */
  function regrade(word) {
    if (closed || (practising && !practising.going)) return false;  // (a practice round changes nothing, so a spot check has nothing to change)
    const i = undo.map((s) => s.word).lastIndexOf(word);
    const step = undo[i];
    const uid = uidOf(word);
    const entry = step && step.entry[1] === GOOD ? regradeAnswer({ cards, log, uid, step, now: Date.now() }) : null;
    if (!entry) return false;
    send(uid, step.entry);  // the "Remembered", taken back...
    send(uid, entry);       // ...and "Not remembered" in its place
    // (an answer a check has changed has no Undo; Undo of a later answer keeps the word in what is left to do)
    undo.splice(i, 1);
    for (const s of undo.slice(i)) if (!s.todo.includes(word)) s.todo.splice(Math.min(1, s.todo.length), 0, word);
    session.finished = Math.max(0, session.finished - 1);
    if (step.firstTime) session.firstTry = Math.max(0, session.firstTry - 1);
    if (!word.deleted) {
      if (practising) { /* (it is due again: goOn lays it after the card on the table) */ }
      else if (todo.length) todo = [todo[0], ...requeue(todo.slice(1), word)];
      else {
        todo = [word];
        if (!busy) { sessionWatch.go(); show(); }  // (the summary was showing: one more card)
      }
    }
    header();
    return true;
  }

  // ----- deleting the word on the table -----
  // The same deletion as the Vocab page's Delete button: the word goes from the vocab on every
  // device. Asked first in a box of the reviewer's own, which says so, and says it plainly when
  // the word's card in the synced Anki deck would go too (see components/ankisync.js).
  let asking = null;  // closes the "delete this word?" box, while it is open

  /** The Anki sync's settings when this word has a card in the synced deck; else null. */
  async function ankiCardOf(v) {
    try {
      const st = await api("/anki/sync/status");
      return st.enabled && (await api(`/anki/linked/${v.uid || v.id}`)).linked ? st : null;
    } catch { return null; }  // no Anki sync on this device
  }

  async function askDelete(v) {
    if (asking || busy || !flipped || todo[0] !== v) return;
    otherSound();
    flushEdits();
    // The box comes up whole (the owner, 2026-12-01: "Fix all issues like this where things shift when selecting a
    // response"): whether Anki loses a card too is looked up first. Its warning used to arrive a moment after the
    // box, which sits in the middle of the card, and pushed Keep it and Delete down under the finger. The look-up is
    // on this device and quick; a slow one is waited for 600 ms at most, and its warning then comes as it did.
    const looking = ankiCardOf(v);
    const waiting = () => { asking = null; };
    asking = waiting; // (a second tap while it is looked up opens nothing more; Escape gives it up)
    const soon = await Promise.race([looking, new Promise((done) => setTimeout(() => done(undefined), 600))]);
    if (asking !== waiting) return;
    asking = null;
    if (busy || !flipped || todo[0] !== v) return;
    const box = h(`<div class="rv-ask" role="alertdialog" aria-modal="true" aria-labelledby="rv-ask-title">
      <div class="rv-ask-box">
        <div class="rv-ask-icon">${ICON.trash}</div>
        <h3 id="rv-ask-title">Delete this word?</h3>
        <div class="rv-ask-word" ${langAttrs(detectLanguage(v.sentence || v.text))}></div>
        <p>It will be removed from your vocab on all your devices, along with its review progress.</p>
        <p class="rv-ask-anki" hidden></p>
        <div class="rv-ask-actions">
          <button type="button" class="rv-keep">Keep it</button>
          <button type="button" class="rv-delete" disabled>Delete</button>
        </div>
      </div>
    </div>`);
    box.querySelector(".rv-ask-word").textContent = v.text;
    const keep = box.querySelector(".rv-keep"), del = box.querySelector(".rv-delete");
    let anki = soon || null;
    const warn = () => {
      if (!anki) return;
      const name = platform === "desktop" ? "Anki" : "AnkiDroid";
      const note = box.querySelector(".rv-ask-anki");
      note.hidden = false;
      note.innerHTML = `Its card in your ${esc(anki.deck || "synced")} deck in ${name} is removed at the next sync too, <strong>with that card's review history in ${name}. That cannot be undone.</strong>`
        + (anki.delete_ok ? "" : " From now on, deleting a word removes its card without asking about this again.");
    };
    if (soon !== undefined) { warn(); del.disabled = false; } // (known already: the box is complete before it shows)
    asking = () => { asking = null; box.remove(); el.focus({ preventScroll: true }); };
    keep.onclick = () => asking && asking();
    box.addEventListener("pointerdown", (e) => { if (e.target === box && asking) asking(); });  // a tap outside the box keeps the word
    el.append(box);
    keep.focus({ preventScroll: true });

    del.onclick = async () => {
      del.disabled = keep.disabled = true;
      try {
        if (anki && !anki.delete_ok) await api("/anki/sync/options", { method: "POST", body: { delete_ok: true } });
        await api(`/vocab/${v.id}`, { method: "DELETE" });
      } catch (e) {
        toast(`The word wasn't deleted: ${e.message}`, { error: true });
        if (asking) asking();
        return;
      }
      if (asking) asking();
      removeWord(v);
    };
    if (soon === undefined) { // (the slow look-up: "Delete" waits for it, so the box never undersells what goes)
      anki = await looking;
      if (!asking) return;
      warn();
      del.disabled = false;
    }
  }

  /** The word is gone: take its card off the table and out of what is left of the session. */
  async function removeWord(v) {
    busy = true;
    v.deleted = 1;  // `reviewable` leaves deleted words out of every count from here on
    cards.delete(uidOf(v));
    onDelete(v);
    for (let i = undo.length - 1; i >= 0; i--) if (undo[i].word === v) undo.splice(i, 1);
    todo = todo.filter((x) => x !== v);
    SOUND.no();
    await play(card, [{ transform: "none", opacity: 1 }, { transform: "translateY(36px) scale(.8)", opacity: 0 }], { duration: 260, easing: "ease-in" });
    busy = false;
    if (todo.length) show(); else finish();
  }

  // ----- the fun: colour, sparks, sounds -----
  function lean(amount) {  // -1 (not remembered) .. 1 (remembered): how far the card is being pushed
    el.style.setProperty("--tilt", String(Math.max(-1, Math.min(1, amount))));
    if (Math.abs(amount) > 0.05) el.dataset.lean = amount > 0 ? "yes" : "no"; else delete el.dataset.lean;
  }
  function burst(x, y, count, colours, reach = 120) {
    if (calm()) return;
    for (let i = 0; i < count; i++) {
      const dot = document.createElement("span");
      const angle = Math.random() * Math.PI * 2, dist = reach * (0.35 + Math.random() * 0.65);
      dot.className = `rv-dot${i % 3 === 0 ? " sq" : ""}`;
      dot.style.cssText = `left:${x}px;top:${y}px;background:${colours[i % colours.length]};--dx:${Math.cos(angle) * dist}px;--dy:${Math.sin(angle) * dist - 30}px;--spin:${Math.round(Math.random() * 540 - 270)}deg;animation-delay:${Math.round(Math.random() * 70)}ms`;
      fx.append(dot);
      setTimeout(() => dot.remove(), 950);
    }
  }
  function shout(text) {
    const s = document.createElement("div");
    s.className = "rv-shout";
    s.textContent = text;
    fx.append(s);
    setTimeout(() => s.remove(), 1300);
  }
  function cheer(remembered, earned, lucky = null, runs = true) {
    const r = card.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (!remembered) {
      SOUND.no();
      buzz("tick");
      el.classList.remove("miss"); void el.offsetWidth; el.classList.add("miss");
      setTimeout(() => el.classList.remove("miss"), 350);
    } else {
      SOUND.yes(session.streak - 1);
      buzz("tick");
      if (!CALM) burst(x, y, 14 + Math.min(session.streak, 10) * 2, ["#f1cf7b", "#2ed597", "#7fe0ea", "#ffffff"]);
      const streak = $(".rv-streak");
      streak.classList.remove("pop"); void streak.offsetWidth; streak.classList.add("pop");
      // The run of right answers: the game's own count when it is on (it raises the luck at 10, 25 and 50).
      const run = lucky ? lucky.streak : session.streak;
      const step = lucky && lucky.rolled ? STREAK_STEPS.find(([n]) => n === run) : null;
      if (!runs) { /* (a reading check: no run of right answers) */ } else if (step) {
        if (!CALM) burst(x, y, 60, ["#f1cf7b", "#ffe9a8", "#ff8a3d", "#2ed597", "#d59bff"], 260); // (calm_finds: nothing flies over the card)
        SOUND.cheer();
      } else if (run >= 5 && run % 5 === 0 && (!lucky || lucky.rolled)) {
        if (!CALM) burst(x, y, 44, ["#f1cf7b", "#ffe9a8", "#ff8a3d", "#2ed597", "#d59bff"], 230);
        SOUND.cheer();
      }
    }
    // (What was earned and what there is to say about it is written in the card's corner: chipsFor.)
  }

  // ----- the end of a session -----
  function finish() {
    if (goOn()) return;
    if (practising && !practising.going) { finishPractice(); return; }
    if (keepGoing) { finishInGame(); return; }
    if (!allWords.length && !session.answered) { finishEmpty(); return; }
    const today = dayNumber();
    const p = plan(words, cards, today, perDay + bonus);
    const ahead = forecast(words, cards, today, 7);
    const top = Math.max(1, ...ahead);
    const mem = strength(words, cards, today);
    const studied = session.answered > 0;
    const share = studied ? session.firstTry / Math.max(1, tried.size) : mem.memory;
    sessionWatch.stop();
    cardWatch.stop();
    tick();
    const minutes = Math.max(1, Math.round(sessionWatch.ms() / 60000));
    const dayName = (n) => (n === 1 ? "Tmrw" : new Date(Date.now() + n * 86400000).toLocaleDateString(uiLanguage() || undefined, { weekday: "short" })); // (in the app's language, not the browser's);
    const more = Math.min(MORE_NEW, p.waiting);
    // "Get more words" (prototype "more_words"): over the whole screen under the line it answers; docked beside a game,
    // with the buttons, which stay in view while the rest of the summary scrolls
    const getMoreShown = moreWordsShown(feature("more_words"), studied);
    const againSets = feature("practice_again") ? practiceSets() : [];
    $(".rv-wrap").hidden = true;
    actions.hidden = true;
    lean(0);
    header();
    panel.hidden = false;
    panel.classList.toggle("rv-cta", getMoreShown); // (Get more words is the button to press: the others go quiet)
    // (what is only read is in a body of its own: docked beside a game it scrolls, and the buttons under it stay in view)
    panel.innerHTML = `<div class="rv-panel-body">
      <div class="rv-ring" style="--p:0"><div><b>${share == null ? "✓" : "0%"}</b><span>${studied ? t("remembered first time") : share == null ? t("nothing waiting") : t("chance of recalling a learned word")}</span></div></div>
      <h2>${studied ? "Session complete" : "All caught up"}</h2>
      <p>${studied
        ? `${session.answered} card${session.answered === 1 ? "" : "s"} in about ${minutes} minute${minutes === 1 ? "" : "s"}${scope ? ` · ${esc(scope)}` : ""}.`
        : p.waiting ? "Nothing is due, and today's new words are done." : mem.learned ? "Nothing is due right now. Your words are resting." : "Save some words with a meaning and they will turn up here."}</p>
      ${getMoreShown && !dock ? `<button type="button" class="rv-get">Get more words</button>` : ""}
      <div class="rv-stats">
        <div><b>${studied ? tried.size : mem.learned}</b><span>${studied ? t("words reviewed") : t("words learned")}</span></div>
        <div><b>${studied ? session.started : mem.strong}</b><span>${studied ? t("new words started") : t("known for 3 weeks +")}</span></div>
        <div><b>${studied ? session.best : p.waiting}</b><span>${studied ? t("best run") : t("new words waiting")}</span></div>
        <div><b>${studied ? `+${session.xp}` : (cards.size)}</b><span>${studied ? t("XP") : t("words in review")}</span></div>
      </div>
      ${CALM ? `<div class="rv-found"></div>` : studied && finds.some(Boolean) ? `<div class="rv-coming">Found this session</div><div class="rv-finds" translate="no"></div>` : ""}
      <div class="rv-coming">Coming back to you</div>
      <div class="rv-forecast">${ahead.map((n, i) => `<div class="${n ? "" : "none"}"><b>${n || ""}</b><i style="height:${Math.round((n / top) * 100)}%;animation-delay:${i * 60}ms"></i><span>${dayName(i + 1)}</span></div>`).join("")}</div>
      </div>
      <div class="rv-panel-actions">
        ${getMoreShown && dock ? `<button type="button" class="rv-get">Get more words</button><span class="rv-break"></span>` : ""}
        ${more ? `<button type="button" class="rv-more">Learn ${more} more new word${more === 1 ? "" : "s"}</button>` : ""}
        ${dock && onPractice ? `<button type="button" class="rv-practice">Review</button>` : ""}
        ${againSets.length ? `<button type="button" class="rv-again-go">Practise again</button>` : ""}
        <button type="button" class="rv-done">Done</button>
      </div>`;
    panel.querySelector(".rv-done").onclick = () => close();
    // "Practise again" (prototype "practice_again"): the folders reviewed today, or all of today's cards, once more
    const againGo = panel.querySelector(".rv-again-go");
    if (againGo) againGo.onclick = () => openPracticePicker(practiceSets(), startPractice);
    // (docked beside a game, prototype "practice_round": practice on words already learned, game/reviewplay.js)
    const keepPlaying = panel.querySelector(".rv-practice");
    if (keepPlaying) keepPlaying.onclick = () => onPractice();
    // "Get more words" (prototype "more_words"): only a box of two ways; it never adds a word itself
    const getMore = panel.querySelector(".rv-get");
    if (getMore) getMore.onclick = () => openMoreWords({
      chooseFolder: chooseFolder ? () => chooseFolder({ close: () => close() }) : null,
      inGame: Boolean(dock),
      findWords: () => leaveFor(CONTENT_WORDS),
    });
    const quietly = panel.querySelector(".rv-found"); // (in a battle the end card has the list: game/livebattle-ui.js)
    if (quietly && placeKey(el) !== "battle") listed = foundList(placeKey(el), quietly, { keepIt: true }) || listed;
    const found = panel.querySelector(".rv-finds");
    if (found) {
      for (let i = TIERS.length - 1; i >= 0; i--) {
        if (!finds[i]) continue;
        const item = h(`<span class="rv-find"><span></span></span>`);
        item.prepend(tierBadge(i, finds[i]));
        item.lastElementChild.textContent = t(TIERS[i].name);
        found.append(item);
      }
    }
    const moreBtn = panel.querySelector(".rv-more");
    if (moreBtn) moreBtn.onclick = () => { bonus += more; begin(); };
    if (share != null) {  // the ring fills and its number counts up
      const ring = panel.querySelector(".rv-ring"), number = ring.querySelector("b"), target = Math.round(share * 100);
      const steps = calm() ? 1 : 28;
      let i = 0;
      const timer = setInterval(() => {
        i++;
        const eased = 1 - (1 - i / steps) ** 3;
        ring.style.setProperty("--p", String(share * eased));
        number.textContent = `${Math.round(target * eased)}%`;
        if (i >= steps) clearInterval(timer);
      }, 26);
    }
    if (studied) {
      SOUND.cheer();
      buzz("tick");
      const r = el.getBoundingClientRect();
      burst(r.width / 2, r.height * 0.3, 60, ["#f1cf7b", "#ffe9a8", "#2ed597", "#7fe0ea", "#d59bff", "#ffffff"], 300);
    }
  }

  /** (a goal set from the end screen: it comes back with it) */
  const goalSet = () => { if (!closed && !panel.hidden && panel.querySelector(".rv-finish")) finishInGame(); };
  /** (practice_cards) The end screen under a game (review/finishcard.js): the first time a day the cards run out, by "Other
   *  cards" while practising, and whenever there is nothing to practise. */
  function finishInGame() {
    const today = dayNumber(), canPlay = Boolean(keepGoing.next(cards, log)), empty = !allWords.length;
    const aim = goalToday(allWords, log), all = [...new Set([...words, ...allWords])], started = plan([], cards, today, perDay).startedToday;
    const mine = aim && aim.active && aim.kind === "learned" ? aim : null; // (it says today's number; else the new words a day do)
    const advice = recommendNext({ perDay, started, canPlay, goal: mine, goalOther: Boolean(aim && aim.active && !mine && aim.left > 0), tomorrow: forecast(all, cards, today, 1)[0], ...habits(looks(log), today) });
    const part = mine || (perDay > 0 ? { kind: "learned", done: started, target: perDay } : aim && aim.active ? aim : null);
    sessionWatch.stop();
    cardWatch.stop();
    tick();
    $(".rv-wrap").hidden = true;
    actions.hidden = true;
    lean(0);
    panel.hidden = false;
    panel.classList.remove("rv-cta");
    header();
    const deal = (list) => { keepGoing.pick(list.map(uidOf)); begin(); };
    // the folders with words of this language, and what is due and new in each; "" is every word
    const lang = studyLanguage(), uids = (list) => new Set(list.map(uidOf)), whole = plan(all, cards, today, 1e9), due = uids(whole.due), fresh = uids(whole.fresh), now = pickFolder ? pickFolder.now() : [];
    const by = new Map();
    const tally = (id, v) => { const f = by.get(id) || { due: 0, fresh: 0, count: 0 }, u = uidOf(v); f.count++; if (due.has(u)) f.due++; if (fresh.has(u)) f.fresh++; by.set(id, f); };
    for (const v of all) if (reviewable(v)) { tally("", v); for (const id of (v.folders || []).length ? v.folders : [NONE]) tally(id, v); }
    const entry = (id, name, own = false) => ({ id, name, own, ...by.get(id), on: id ? now.includes(id) : !now.length });
    const list = pickFolder ? [entry("", t("All words")), ...folders().filter((f) => by.has(f.uid) && folderShows(f, lang)).map((f) => entry(f.uid, f.name, true)), ...(by.has(NONE) ? [entry(NONE, t("Not in a folder"))] : [])] : [];
    const waiting = plan(words, cards, today, 1e9).fresh, [one, two] = forecast(all, cards, today, 2);
    el.classList.add("rv-done"); // (before it is laid out)
    finishCard(panel, {
      canPlay, advice, empty, lang, folders: list, icon: keepGoing.icon,
      goal: part && { key: `${lang}/${today}/${part.kind}/${part.target}`, kind: part.kind, done: part.done, target: part.target },
      long: aim && { text: aim.text, state: aim.state },
      setGoal: () => {
        window.removeEventListener("tamkeen:goal", goalSet);
        window.addEventListener("tamkeen:goal", goalSet, { once: true });
        openGoalEditor(null, langLog(log, allWords));
      },
      saved: waiting.length,
      learn: () => deal(waiting.slice(0, Math.max(1, advice.count))),
      folder: (id) => { if (pickFolder.set(id)) begin(); else deal(plan(words, cards, today, 1e9).fresh.slice(0, Math.max(1, advice.count))); }, // (nothing there but words never asked: the first of them)
      load: (n) => (one + two + n > advice.limit * 2 ? Math.round((one + two + n) / 10) * 10 : 0), // (a new word is asked again within two days)
      lists: () => wordLists(lang),
      open: (l, onPart) => openList(l, lang, onPart),
      add: async (from, section, chosen) => {
        const made = await addTicked(from, section.unit, chosen, lang);
        if (made.length && !closed) {
          allWords.push(...made);
          if (pickFolder) pickFolder.added(made);
          if (!words.includes(made[0])) words.push(...made);
          deal(made);
        }
        return made.length;
      },
      play: () => begin(),
      finds: (into) => { const shown = CALM && placeKey(el) !== "battle" ? foundList(placeKey(el), into, { keepIt: true }) : null; listed = shown || listed; return Boolean(shown); }, // (a battle's end card has the list)
      content: () => leaveFor(CONTENT_WORDS),
      leave: () => close(),
    });
  }

  /** The end of a practice round: how it went, and nothing about rewards or the schedule but that they didn't change.
   * "Go again" shuffles the same cards for another round; "Other cards" opens the choice of sets. */
  /** No words at all yet (a new learner): one thing to do, the first 50 words of the language's list, and then straight
   * on with their cards (review/startwords.js). Docked beside a game the button stays in view with Done. */
  function finishEmpty() {
    sessionWatch.stop();
    cardWatch.stop();
    tick();
    $(".rv-wrap").hidden = true;
    actions.hidden = true;
    lean(0);
    header();
    panel.hidden = false;
    panel.classList.add("rv-cta"); // (the start button is the one to press: Done goes quiet)
    panel.innerHTML = `<div class="rv-panel-body">
      <h2>${esc(t("No words yet"))}</h2>
      <p>${esc(t("Start with a ready-made list, and add your own as you go."))}</p>
      </div>
      <div class="rv-panel-actions">
        <span class="rv-break"></span>
        <button type="button" class="rv-done">Done</button>
      </div>`;
    const start = startWords({
      cls: "rv-get",
      leave: leaveFor,
      onStart: (cards) => {
        if (closed) return;
        words.push(...cards);
        if (allWords !== words) allWords.push(...cards);
        begin();
      },
    });
    if (dock) panel.querySelector(".rv-panel-actions").prepend(start);
    else panel.querySelector(".rv-panel-body").append(start);
    panel.querySelector(".rv-done").onclick = () => close();
  }

  function finishPractice() {
    sessionWatch.stop();
    cardWatch.stop();
    tick();
    const studied = session.answered > 0;
    const share = studied ? session.firstTry / Math.max(1, tried.size) : null;
    const minutes = Math.max(1, Math.round(sessionWatch.ms() / 60000));
    $(".rv-wrap").hidden = true;
    actions.hidden = true;
    lean(0);
    header();
    panel.hidden = false;
    panel.classList.remove("rv-cta");
    const sets = practiceSets();
    panel.innerHTML = `<div class="rv-panel-body">
      <div class="rv-ring" style="--p:0"><div><b>${share == null ? "✓" : "0%"}</b><span>${studied ? t("remembered first time") : t("nothing to practise")}</span></div></div>
      <h2>${studied ? t("Practice round done") : t("No cards to practise")}</h2>
      <p class="rv-again-what"></p>
      <p class="rv-again-note"></p>
      ${studied ? `<div class="rv-stats">
        <div><b>${tried.size}</b><span>${t("cards practised")}</span></div>
        <div><b>${session.best}</b><span>${t("best run")}</span></div>
      </div>` : ""}
      </div>
      <div class="rv-panel-actions">
        ${practiceDeck(practising.words).length ? `<button type="button" class="rv-again-go">${t("Go again")}</button>` : ""}
        ${sets.length ? `<button type="button" class="rv-again-other">${t("Other cards")}</button>` : ""}
        <button type="button" class="rv-done">Done</button>
      </div>`;
    // (the set's name is the learner's own folder name: written in as text, not translated)
    const what = panel.querySelector(".rv-again-what");
    what.textContent = studied ? `${session.answered} ${session.answered === 1 ? t("answer") : t("answers")} · ${minutes} min${practising.title ? ` · ${practising.title}` : ""}` : practising.title;
    what.setAttribute("translate", "no");
    panel.querySelector(".rv-again-note").textContent = t(PRACTICE_NOTE);
    panel.querySelector(".rv-done").onclick = () => close();
    const again = panel.querySelector(".rv-again-go");
    if (again) again.onclick = () => startPractice(practising);
    const other = panel.querySelector(".rv-again-other");
    if (other) other.onclick = () => openPracticePicker(sets, startPractice);
    if (share != null) {
      const ring = panel.querySelector(".rv-ring"), number = ring.querySelector("b");
      ring.style.setProperty("--p", String(share));  // (no count-up, no burst and no cheer: practice is calm)
      number.textContent = `${Math.round(share * 100)}%`;
    }
  }

  // ----- dragging the card: right = remembered, left = not remembered -----
  let drag = null;
  const tilt = (rx, ry) => { card.style.setProperty("--rx", `${rx}deg`); card.style.setProperty("--ry", `${ry}deg`); };
  const interactive = (target) => target.closest("input, textarea, button, a, select");
  // A press on a word of the back's sentence (or translation) that stays put for HOLD_MS holds it.
  const unhold = (d) => {
    clearTimeout(d.hold);
    if (d.tok) d.tok.classList.remove("pressing");
  };
  card.addEventListener("pointerdown", (e) => {
    if (busy || hold() || e.button > 0 || interactive(e.target)) return;
    if (editing) return;  // a text box is open: a tap beside it only puts it away (it saves as it loses the focus)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, moved: false, at: performance.now(), target: e.target };
    const tok = flipped && e.target.closest ? e.target.closest(".rv-ans-sentence .rv-tok, .rv-ans-trans .rv-tok") : null;
    if (tok) {
      const d = drag;
      d.tok = tok;
      tok.classList.add("pressing");
      d.hold = setTimeout(() => {
        if (drag !== d || d.moved) return;
        d.held = d.moved = d.dead = true;  // the rest of this press neither edits nor swipes
        tok.classList.remove("pressing");
        holdWord(todo[0], tok);
      }, HOLD_MS);
    }
  });
  // A long press would open the phone's own menu (or a computer's right-click menu) over the sentence.
  card.addEventListener("contextmenu", (e) => {
    if (flipped && e.target.closest && e.target.closest(".rv-ans-sentence, .rv-ans-trans")) e.preventDefault();
  });
  card.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) {
      // A mouse resting on the front tips the card a little towards it.
      if (!drag && !flipped && !busy && e.pointerType === "mouse" && !calm()) {
        const r = card.getBoundingClientRect();
        tilt(((e.clientY - r.top) / r.height - 0.5) * -6, ((e.clientX - r.left) / r.width - 0.5) * 8);
      }
      return;
    }
    if (drag.held) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      unhold(drag);  // moved: not a hold
      if (!flipped || Math.abs(dy) > Math.abs(dx)) { drag.moved = true; drag.dead = true; return; }  // not a sideways push
      drag.moved = true;
      card.classList.add("dragging");
      try { card.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    }
    if (drag.dead) return;
    drag.dx = dx;
    card.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`;
    const pull = dx / Math.min(130, card.offsetWidth * 0.28);
    lean(pull);
    $(".rv-stamp.yes").style.opacity = String(Math.max(0, Math.min(1, pull)));
    $(".rv-stamp.no").style.opacity = String(Math.max(0, Math.min(1, -pull)));
  });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    unhold(d);
    if (d.held) return;
    if (!d.moved) {
      if (e.type !== "pointerup") return;
      if (!flipped) flip();
      else tapped = { target: d.target, at: performance.now() };  // the answer side: its click opens the text for typing
      return;
    }
    if (d.dead) return;
    const limit = Math.min(130, card.offsetWidth * 0.28);
    const speed = Math.abs(d.dx) / Math.max(1, performance.now() - d.at);
    const decided = e.type === "pointerup" && (Math.abs(d.dx) >= limit || (Math.abs(d.dx) > 45 && speed > 0.7));
    $(".rv-stamp.yes").style.opacity = "";
    $(".rv-stamp.no").style.opacity = "";
    if (decided && !early()) { grade(d.dx > 0 ? GOOD : AGAIN, card.style.transform); return; }
    card.classList.remove("dragging");
    card.classList.add("settle");
    card.style.transform = "";
    lean(0);
    setTimeout(() => card.classList.remove("settle"), 340);
  };
  card.addEventListener("pointerup", drop);
  card.addEventListener("pointercancel", drop);
  // A tap on the back opens its text on the click that follows it, not on the finger's lifting: a
  // phone moves the focus only then, and would take it straight back from a box opened before.
  let tapped = null;
  card.addEventListener("click", () => {
    const tap = tapped;
    tapped = null;
    if (tap && flipped && !editing && performance.now() - tap.at < 1000) tapEdit(tap.target);
  });
  card.addEventListener("pointerleave", () => { if (!drag) tilt(0, 0); });

  // ----- settings -----
  const settings = $(".rv-settings");
  // (prototype reading_share: a slider for how many reading checks, in place of Off / A few / More often)
  if (reading && readingShareOn()) $(".rv-reading").replaceChildren($(".rv-reading h3"), readingShareControl());
  const drawSettings = () => {
    for (const b of settings.querySelectorAll("[data-n]")) b.classList.toggle("on", Number(b.dataset.n) === perDay);
    $(".rv-auto").checked = autoplay;
    $(".rv-auto-both").hidden = !feature("flip_audio_sequence") || !autoplay;
    $(".rv-auto-both input").checked = autoplayBoth;
    $(".rv-reading").hidden = !reading;
    for (const b of settings.querySelectorAll("[data-reading]")) b.classList.toggle("on", b.dataset.reading === readingLevel());
    $(".rv-bar-on").checked = timers.bar;
    $(".rv-clock-on").checked = timers.clock;
    $(".rv-goal").hidden = !timers.bar;
    $(".rv-speedset").hidden = !timers.bar;
    for (const b of settings.querySelectorAll("[data-mode]")) b.classList.toggle("on", b.dataset.mode === speed.mode);
    for (const b of settings.querySelectorAll("[data-back]")) b.classList.toggle("on", Number(b.dataset.back) === speed.back);
    const fast = speed.mode === "speed";
    $(".rv-mode-note").textContent = fast
      ? "The bar counts down. Answer before it runs out, whichever answer, to build your streak. If it runs out, only the streak starts again."
      : "The bar fills toward the card's time goal and never hurries.";
    for (const s of [".rv-back-h", ".rv-backs", ".rv-boosts-row", ".rv-boosts-note"]) $(s).hidden = !fast;
    $(".rv-boosts-on").checked = speed.boosts;
    $(".rv-boosts-note").hidden = !fast || !speed.boosts;
    $(".rv-calm-note").hidden = fast;
    $(".rv-goal h3").textContent = fast ? "Time on the front" : "Time goal for each card";
    for (const b of settings.querySelectorAll("[data-goal]")) b.classList.toggle("on", b.dataset.goal === String(timers.goal));
    $(".rv-goal-auto").textContent = `Auto follows your own pace: about ${cardGoal(pace, "review")} s for a review, ${cardGoal(pace, "new")} s for a new word.`;
    for (const c of customs) c.paint();
  };
  $(".rv-gear").onclick = () => { settings.hidden = !settings.hidden; drawSettings(); };
  const pickPerDay = (n) => { perDay = n; setNewPerDay(perDay); bonus = goalExtra; drawSettings(); replan(); };
  for (const b of settings.querySelectorAll("[data-n]")) b.onclick = () => pickPerDay(Number(b.dataset.n));
  $(".rv-auto").onchange = (e) => { autoplay = e.target.checked; setPref("reviewAutoplay", autoplay); drawSettings(); };
  $(".rv-auto-both input").onchange = (e) => { autoplayBoth = e.target.checked; setPref("reviewAutoplayBoth", autoplayBoth); };
  for (const b of settings.querySelectorAll("[data-reading]")) b.onclick = () => { setReadingLevel(b.dataset.reading); drawSettings(); };
  // The timers' settings take effect on the card on the table at once.
  const changeTimer = (name, value) => { setTimer(name, value); timers = timerSettings(); drawSettings(); startBar(); tick(); };
  $(".rv-bar-on").onchange = (e) => changeTimer("bar", e.target.checked);
  const changeSpeed = (name, value) => { setSpeed(name, value); speed = speedSettings(); drawSettings(); startBar(); };
  for (const b of settings.querySelectorAll("[data-mode]")) b.onclick = () => changeSpeed("mode", b.dataset.mode);
  for (const b of settings.querySelectorAll("[data-back]")) b.onclick = () => changeSpeed("back", Number(b.dataset.back));
  $(".rv-boosts-on").onchange = (e) => changeSpeed("boosts", e.target.checked);
  $(".rv-clock-on").onchange = (e) => changeTimer("clock", e.target.checked);
  for (const b of settings.querySelectorAll("[data-goal]")) {
    b.onclick = () => changeTimer("goal", b.dataset.goal === "auto" ? "auto" : Number(b.dataset.goal));
  }
  // A number of one's own after each row of chips (review/customchip.js): new words a day, the front's time, the back's.
  const rowOf = (sel) => settings.querySelector(sel).parentElement;
  const customs = [
    customChip(rowOf("[data-n]"), { choices: NEW_CHOICES, min: 0, max: NEW_MAX, get: () => perDay, set: pickPerDay }),
    customChip(rowOf("[data-goal]"), { choices: GOAL_CHOICES, min: GOAL_MIN, max: GOAL_MAX, unit: "s", get: () => timers.goal, set: (n) => changeTimer("goal", n) }),
    customChip(rowOf("[data-back]"), { choices: BACK_CHOICES, min: BACK_MIN, max: BACK_MAX, unit: "s", get: () => speed.back, set: (n) => changeSpeed("back", n) }),
  ];
  el.addEventListener("pointerdown", (e) => { if (!settings.hidden && !e.target.closest(".rv-settings, .rv-gear")) settings.hidden = true; });

  // ----- keys -----
  const onKey = (e) => {
    if (document.querySelector(".tour")) return;  // the first-time hint is showing: its buttons take the keys
    if (document.querySelector(".game-sheet-wrap")) return;  // the Luck sheet is open over the cards: Esc is its own
    if (document.querySelector(".modal-back")) return;  // a box over the card (the picture picker): its keys are its own
    if (asking) {  // the "delete this word?" box is open: Esc keeps the word; its buttons take every other key
      if (e.key === "Escape") { e.preventDefault(); asking(); }
      return;
    }
    if (hold()) return;  // (docked: a spot check in the game has the keys)
    if (e.key === "Escape" && voiceTyping()) { e.preventDefault(); if (dock) e.stopPropagation(); otherSound(); return; }  // (Esc stops the listening first)
    if ((e.key === " " || e.key === "Enter") && e.target.closest && e.target.closest(".nm-mic, .nm-lang")) return;  // (they press that button)
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest && e.target.closest("input, textarea, select")) {  // typing: only Esc means anything, and it leaves the box
      if (e.key === "Escape") { e.preventDefault(); if (dock) e.stopPropagation(); e.target.blur(); }
      return;
    }
    const key = (e.key || "").length === 1 ? e.key.toLowerCase() : e.key;
    finishBack();
    if (key === "Escape") {
      // (docked, Esc closes the settings when they are open; else it is the game page's own, which closes the page)
      if (dock) { if (!settings.hidden) { e.preventDefault(); e.stopPropagation(); settings.hidden = true; } return; }
      e.preventDefault(); if (!settings.hidden) settings.hidden = true; else close(); return;
    }
    if (!panel.hidden) { if (key === "Enter") { e.preventDefault(); close(); } return; }
    const v = todo[0];
    if (!v) return;
    const settled = flipped && Date.now() - flippedAt > KEY_GUARD_MS;
    if (key === " " || key === "Enter") {
      if (e.target.closest && e.target.closest("button, a") && key === "Enter") return;  // Enter on a focused button presses that button
      e.preventDefault();
      if (!flipped) flip(); else if (settled && !e.repeat) grade(GOOD);
    } else if (key === "1" || key === "ArrowLeft") { e.preventDefault(); if (settled) grade(AGAIN); }
    else if (key === "2" || key === "ArrowRight") { e.preventDefault(); if (settled) grade(GOOD); else if (!flipped) flip(); }
    else if (key === "z") takeBack();
    else if (key === "b") boost();
    else if (check) return;  // (the rest are the normal card's own tools)
    else if (flipped && key === "w" && hasWordAudio(v)) sayWord(v);
    else if (flipped && key === "s" && hasSentenceAudio(v)) saySentence(v);
    else if (flipped && key === "p") { const say = face.querySelector(".say-it"); if (say) say.click(); }
    else if (flipped && key === TRANSLATION_KEY && transAsk) transAsk.press();
    else if (settled && key === "Delete") { e.preventDefault(); askDelete(v); }
    else if (flipped && key === "n") { e.preventDefault(); const memo = face.querySelector(".memo"); if (memo) memo.focus(); }
  };
  // (docked, before the game page's own keys: an Esc that closes the settings must not also close the page)
  document.addEventListener("keydown", onKey, !!dock);

  // ----- game controller (gamepad.js; Settings → Controller): the same as the keys above -----
  // (docked, while a spot check covers the cards they wait: A presses the check's highlighted answer, gamepad.js select)
  const padReady = () => !document.querySelector(".tour") && !asking && !editing && !document.querySelector(".game-sheet-wrap") && !hold();
  const padCard = () => (padReady() && panel.hidden && !check ? todo[0] || null : null);
  const padAnswers = () => padReady() && panel.hidden && !!todo[0] && flipped;  // (a reading check too)
  const padSettled = () => flipped && Date.now() - flippedAt > KEY_GUARD_MS;
  // On the back, the D-pad's up and down walk through its boxes in order: the word, its meaning, the
  // sentence and its translation (each opens its text box, as a tap does), then every button and box
  // under them (the Mnemonic maker's keywords with their Use and thumbs-down buttons too).
  const BACK_TEXTS = ".rv-back .rv-word, .rv-back .rv-ans-meaning, .rv-back .rv-ans-sentence, .rv-back .rv-ans-trans";
  // (and the answer buttons under the card, last: "Not remembered", "Remembered")
  const onBack = () => { const el = highlightedEl(); return el && (face.contains(el) || actions.contains(el)) ? el : null; };
  const padWalk = (dir) => ({
    can: padAnswers,
    run: () => highlightMove(dir, { root: [face, actions], linear: true, include: BACK_TEXTS }),
  });
  const offPad = controllerArea("review", {
    turn: {
      can: () => !!showing || !hold(),
      run: () => {
        if (showing) { showing.skip(); return; }  // a big find on screen: the button puts it away
        if (!padReady()) return;
        if (!panel.hidden) { close(); return; }
        if (!todo[0]) return;
        if (!flipped) { flip(); return; }
        const box = onBack();
        if (box && actions.contains(box)) { if (padSettled()) pressHighlighted(); return; }  // an answer: not straight after turning
        if (box) { if (box.matches(EDITABLE_SELECTOR)) tapEdit(box); else pressHighlighted(); return; }
        if (padSettled()) grade(GOOD);
      },
      hint: () => {
        if (!panel.hidden) return "Close";
        if (!todo[0]) return null;
        if (!flipped) return "Turn";
        const box = onBack();
        return !box || box.matches(".rv-yes") ? (check ? "Knew it" : "Remembered") : box.matches(".rv-no") ? (check ? "Missed it" : "Not remembered") : "Select";
      },
    },
    // View: the reviewer's settings; Menu: more for this card
    options: () => { const gear = $(".rv-gear"); if (gear) gear.click(); },
    cardMenu: {
      can: () => padReady() && panel.hidden && !!todo[0],
      run: () => {
        const v = todo[0];
        const say = flipped && face.querySelector(".say-it"), own = flipped && !check;
        padMenu([
          undo.length ? { label: "Undo the last answer", run: takeBack } : null,
          say ? { label: "Say it", run: () => say.click() } : null,
          flipped && transAsk && transAsk.place() === "ask" ? { label: "Show translation", run: () => transAsk.press() } : null,
          own ? { label: "Delete this word", run: () => askDelete(v) } : null,
          { label: "Finish the session", run: () => close() },
        ], $(".rv-card"));
      },
    },
    up: padWalk("up"),
    down: padWalk("down"),
    // (on the back: the front has nothing to answer yet, so LB / RB aren't offered there)
    again: { can: padAnswers, run: () => { if (padSettled()) grade(AGAIN); } },
    good: { can: padAnswers, run: () => { if (padSettled()) grade(GOOD); } },
    // (on the back only, as the keys: the button guide on screen leaves them out on the front)
    playWord: { can: () => { const v = padCard(); return !!v && flipped && hasWordAudio(v); }, run: () => sayWord(padCard()) },
    playSentence: { can: () => { const v = padCard(); return !!v && flipped && hasSentenceAudio(v); }, run: () => saySentence(padCard()) },
    sayIt: { can: () => !!padCard() && flipped && !!face.querySelector(".say-it"), run: () => face.querySelector(".say-it").click() },
    // the left stick pressed: the Mnemonic maker (the owner: "the press in left stick button to generate mnemonics")
    // (its tile first, when the Mnemonic maker isn't open yet: that only opens it, so the part can be picked;
    // the next press is the maker's own button, which makes them, then "Make 5 more")
    mnemonic: {
      can: () => {
        finishBack();
        if (!padCard() || !flipped || !tools) return false;
        const b = face.querySelector(".rv-mnemo-go");
        return !b || !b.disabled;
      },
      run: () => {
        const b = face.querySelector(".rv-mnemo-go");
        if (!b) { tools.open("mnemonic"); return; }
        b.scrollIntoView({ block: "nearest" });
        b.click();
      },
    },
    undo: () => { if (padReady()) takeBack(); },
    finish: () => close(),
    back: () => {
      if (asking) { asking(); return true; }
      if (!settings.hidden) settings.hidden = true; else close();
      return true;
    },
  });

  // ----- opening and closing -----
  // The phone's back button (and the browser's) closes the reviewer instead of leaving the page.
  let inHistory = false;
  // (docked, the game's page is what the back button closes)
  if (!dock) try { history.pushState({ tamkeenReview: true }, ""); inHistory = true; } catch { /* no history here */ }
  const onPop = () => close(true);
  window.addEventListener("popstate", onPop);
  window.addEventListener("hashchange", onPop);
  const stopStudy = trackStudy("read", () => panel.hidden && !practising, null, null);  // time spent on cards counts as study time (not a practice round's: it earns nothing)

  const stopVoices = voicesInto(words);  // (words added a moment ago: their audio may still be coming in)
  let closed = false;
  function close(byHistory = false) {
    if (closed) return;
    cutListen(true);
    otherSound();  // (voice typing stops; its last words still reach their card: notesMicOf)
    if (reading) reading.cancel();  // (a reading check on the table goes with it)
    if (editing) closeEditor(true);  // (the phone's back button with a text box open: what was typed is kept)
    closed = true;
    clearTimeout(seeing);
    clearTimeout(warming);
    if (listed) clearFinds(placeKey(el), listed);
    if (grammar) grammar.close();
    clearChips();
    for (const r of lootHost.querySelectorAll(".loot")) if (r.lootEnd) r.lootEnd();  // (a big reveal still playing goes with it)
    putToolsAway();
    flushEdits();
    if (todo.length) memoDone(todo[0]);  // (closed with the notes still being typed: their capitals still count)
    stopStudy();
    stopVoices();
    clearInterval(ticker);
    clearInterval(sideTicker);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("pageshow", onVisible);
    window.removeEventListener("focus", onVisible);
    document.removeEventListener("keydown", onKey, !!dock);
    offPad();
    window.removeEventListener("popstate", onPop);
    window.removeEventListener("hashchange", onPop);
    window.removeEventListener("resize", onResize);
    checkRoom.disconnect();
    if (document.fonts && document.fonts.removeEventListener) document.fonts.removeEventListener("loadingdone", onFonts);
    document.body.classList.remove("rv-open");
    el.remove();
    if (inHistory && !byHistory) history.back();
    onClose();
    window.dispatchEvent(new Event("tamkeen:review-closed")); // the session's answers go to the other devices now (app.js)
  }
  /** Put the reviewer away (docked: the game page under it closes with it) and open another page. Over the whole
   * screen its own history step becomes that page, so Back from there comes back to the page under the reviewer. */
  function leaveFor(hash) {
    if (leaveTo) { leaveTo(hash); return; }
    const replace = inHistory;
    inHistory = false;  // (no history.back() as it closes: the step is replaced instead)
    close();
    if (replace) location.replace(hash); else location.hash = hash;
  }
  $(".rv-x").onclick = () => close();
  $(".rv-undo").onclick = takeBack;
  if (keepGoing) $(".rv-newwords").onclick = () => { if (!busy && !hold()) { otherSound(); cutListen(true); finishInGame(); } };
  $(".rv-streak").onclick = () => { if (gameOn() && !busy) openLuck(getGame()); };
  // The reviewer covers the top bar, so it has its own "?" (components/tour.js).
  pageGuide("review", el, [
    { target: ".rv-card", title: "A card", text: "The word you're learning. Try to remember what it means, then turn the card." },
    { target: ".rv-show", title: "Turn the card", text: "Show the meaning and the sentence. The space bar does it too." },
    { target: ".rv-listen", title: "Listen", text: "Hear the word, or its whole sentence." },
    { target: ".rv-answer", title: "Edit a card", text: "Tap any text on the back to change it. Hold a word in the sentence to highlight it." },
    { target: ".rv-no", title: "Not remembered", text: "It comes back in a few cards. Swiping the card left does the same." },
    { target: ".rv-yes", title: "Remembered", text: "It comes back later, a little later each time you remember it. Swiping the card right does the same." },
    { target: ".rv-tools", title: "Memory hooks and sentences", text: "Make a sound-alike to help the word stick, get a new example sentence, or put the word in a folder." },
    { target: ".rv-undo", title: "Undo", text: "Take back your last answer." },
    { target: ".rv-gear", title: "Reviewer settings", text: "New words a day, saying the word when the card turns, and the timers." },
    { target: ".rv-x", title: "Close", text: "Stop for now. Your answers so far are kept." },
  ]);
  // (prototype show_translation: its key joins the list of keys; a piece of its own, so the list's words stay as translated)
  if (showTranslationOn()) {
    const key = document.createElement("span");
    key.setAttribute("translate", "no");
    key.append(" · ", Object.assign(document.createElement("kbd"), { textContent: TRANSLATION_KEY.toUpperCase() }), ` ${t("show the translation")}`);
    $(".rv-keys").append(key);
  }
  $(".rv-help").onclick = () => showGuide();
  // (the owner, 2026-11-27: a calmer top bar; the tour sits at the top of the settings now, which close for it)
  $(".rv-help").addEventListener("click", () => { settings.hidden = true; });

  (dock || document.body).append(el);
  if (!dock) document.body.classList.add("rv-open");
  el.tabIndex = -1;
  el.focus({ preventScroll: true });  // so keys go to the reviewer, not to the button that opened it
  begin();
  return { close: () => close(), regrade, current: () => onTable, el,
    /** (practice_cards) Work out the cards again: another choice of words was made over the game. */
    again: () => { if (keepGoing && !closed && !busy) { flushEdits(); begin(); } } };
}
