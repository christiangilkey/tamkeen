// "Start with the 50 most common words": the one button a learner with no words at all gets, the same on Games, Battle,
// the farm, the pond (and every other game with the docked cards) and Vocab. It puts the first 50 of the study
// language's Frequency words in their cards, and the screen it is on then goes on with them.
//
// Only for someone with NO words in this language: anybody who has words and is done for now keeps "All caught up" and
// "Get more words" (morewords.js). Words are added by the tap and never by themselves (the owner said no to that).
//
// A DLI student learning their DLI language starts with their course instead: there the button opens it, and adds nothing.
//
// What can be in the way, each with a plain line under the button and something to do next: no list for this language
// (Latin: add your own on Vocab), no internet, and a list that doesn't load (Try again).

import { api, h, state as app, toast } from "../app.js";
import { VARIETY_KEY, cardOf, courseIdOf, progress, unitsOf } from "../coursedata.js";
import { courseFileUrl, courseFolder, courseIndex, keepCourseVoice, keepVoices, makeCards } from "../coursecards.js";
import { clipOf } from "../coursepacks.js";
import { t } from "../i18n.js";
import { studyLanguage } from "../languages.js";
import { dliStart, firstWords, startCourseId, startNote } from "./startlist.js";

/** How long the tap waits for the words' audio before the cards open; the rest comes in while they are learned. */
export const VOICE_WAIT = 6000;

const dliHere = () => dliStart(studyLanguage(), (app.status && app.status.settings) || {});

/** Where a DLI student's button goes: the Basic Course in Words, unit by unit, or the DLI tab when it isn't there. */
async function dliCourseHash(lang) {
  try {
    const [{ dliWordsFor }, { basicCourseHref, basicDeckId }] = await Promise.all([import("../dliwords.js"), import("../components/dlitips.js")]);
    const found = await dliWordsFor(lang);
    if (found && found.decks.some((d) => d.id === basicDeckId(lang))) return basicCourseHref(lang);
  } catch { /* not known: the DLI tab says what is wrong */ }
  return "#/library?show=dli";
}

function dialectHere(lang) {
  if (lang !== "ar") return "";
  try { return localStorage.getItem(VARIETY_KEY) || ""; } catch { return ""; }
}

const offline = () => typeof navigator !== "undefined" && navigator.onLine === false;

let index = null; // (the courses there are, kept once they have been read)
async function lists() {
  index = index || await courseIndex();
  return index;
}

// ----- the audio of words just added, for a screen that already shows them -----
const voiced = new Map();      // card id -> the card with its voice
const showing = new Set();     // the lists of cards on screen now

/** Keep `cards` (the reviewer's) up to date with the audio still being saved for words just added. Returns a stop. */
export function voicesInto(cards) {
  if (voiced.size) for (const c of cards) if (voiced.has(c.id)) Object.assign(c, voiced.get(c.id));
  showing.add(cards);
  return () => showing.delete(cards);
}

function voiceSaved(card) {
  voiced.set(card.id, card);
  for (const cards of showing) { const c = cards.find((x) => x.id === card.id); if (c) Object.assign(c, card); }
}

// ----- adding them -----
/** The learner's list for `lang`: {state: "ok", course}, or why there is none ("offline", "failed", "none"). */
async function courseHere(lang) {
  const all = await lists();
  if (!all) return { state: offline() ? "offline" : "failed" };
  const id = startCourseId(lang, all.courses, dialectHere(lang));
  if (!id) return { state: "none" };
  const res = await fetch(courseFileUrl(`${id}/course.json`), { cache: "no-cache" });
  return res.ok ? { state: "ok", course: await res.json() } : { state: "failed" };
}

/** Put `words` of `course` in the cards, their audio after them (waited for `wait` ms at most). */
async function addWords(course, words, wait = VOICE_WAIT) {
  const folder = await courseFolder(course);
  const made = await makeCards(words, (w) => cardOf(w, course, folder));
  const withAudio = made.filter(([, w]) => clipOf(w));
  const saving = keepVoices(withAudio, async (card, w) => {
    const now = await keepCourseVoice(card, w, course);
    if (now) { Object.assign(card, now); voiceSaved(card); }
  });
  await Promise.race([saving, new Promise((r) => setTimeout(r, wait))]);
  return { cards: made.map(([c]) => c), audio: withAudio.length > 0 };
}

/** The next `n` words of the learner's list that aren't among their cards, for a game's "learn new words" when none are
 *  waiting (finishcard.js): {state, course, words}. Nothing is added by asking. A DLI student's list is their course: "none". */
export async function suggestWords(n) {
  try {
    const course = dliHere(); // (their course is the list, opened from Content)
    if (course) return { state: "none", words: [] };
    const r = await courseHere(studyLanguage());
    if (r.state !== "ok") return { ...r, words: [] };
    const { have } = progress(r.course, await api("/vocab"));
    const words = unitsOf(r.course).filter((u) => u.ready !== false).flatMap((u) => u.words).filter((w) => !have.has(w.n)).slice(0, n);
    return { state: words.length ? "ok" : "none", course: r.course, words };
  } catch { return { state: offline() ? "offline" : "failed", words: [] }; }
}
/** Add the suggested words the player left ticked. Resolves to the cards ([] when it failed). The same thanks as in Content. */
export async function addSuggested(course, words) {
  try {
    const { cards } = await addWords(course, words, 1500);
    if (cards.length) await credit({ course, words, cards }, null);
    return cards;
  } catch { return []; }
}

async function add() {
  const have = await api("/vocab");
  if (have.length) return { state: "have", cards: have };
  const found = await courseHere(studyLanguage());
  if (found.state !== "ok") return found;
  const { course } = found, words = firstWords(course);
  if (!words.length) return { state: "none" };
  const { cards, audio } = await addWords(course, words);
  if (!cards.length) return { state: "failed" };
  return { state: "added", cards, course, words, audio };
}

/** Told to the window once the words are in: the same offer on the page underneath (Games, under Battle) goes away. */
export const ADDED_EVENT = "tamkeen-first-words";

let going = null; // (one at a time: a second tap, or the same button on another screen, waits for the first)

/** Add them. Resolves to {state, cards}: "added"; "have" (there were words after all: nothing is added); "none" (no
 * list for this language); "offline"; "failed". Never throws. */
export function addFirstWords() {
  going = going || add().catch(() => ({ state: offline() ? "offline" : "failed" })).finally(() => { going = null; });
  return going;
}

/** The same thanks as for adding them in Content: the Basics XP, and their place in the Glyph colouring. */
async function thanks({ course, words, cards, audio }, anchor) {
  const n = cards.length;
  toast(audio ? `${n} words added to your cards, with their audio.` : `${n} words added to your cards.`);
  await credit({ course, words, cards }, anchor);
}
async function credit({ course, words, cards }, anchor) {
  const n = cards.length;
  try {
    const game = await import("../game/game.js");
    game.reward({ type: "basics", keys: words.slice(0, n).map((w) => `${courseIdOf(course)}:${w.n}`) }, anchor);
    game.countCourseWords(cards);
  } catch { /* the game is off */ }
}

/**
 * The button, with room under it for the line that says why nothing was added.
 *   cls        the button's own look on this screen ("primary", "rv-get", "game-cta")
 *   onStart    (cards) => …: there are words now; the screen goes on with them
 *   leave      (hash) => …: go to another page (Vocab when there is no list, a DLI student's course), closing this screen
 *   onVocab    this is the Vocab page already: no "Open Vocab" button
 *   onNone     there is no list for this language (the Vocab page gives "Add words" its colour back)
 */
export function startWords({ cls = "primary", onStart, leave = (hash) => { location.hash = hash; }, onVocab = false, onNone = () => {} }) {
  const el = h(`<div class="start-words">
    <button type="button" class="${cls} start-words-go"></button>
    <p class="start-words-note" role="status" hidden></p>
  </div>`);
  const go = el.querySelector("button");
  const note = el.querySelector("p");
  if (dliHere()) {
    go.textContent = t("Open your DLI course");
    go.onclick = async () => { go.disabled = true; const hash = await dliCourseHash(studyLanguage()); go.disabled = false; leave(hash); };
    return el;
  }
  const label = t("Start with the 50 most common words");
  go.textContent = label;

  const say = (state) => {
    note.textContent = startNote(state, studyLanguage());
    note.hidden = !note.textContent;
    if (state !== "none") { go.textContent = state ? t("Try again") : label; return; }
    onNone();
    if (!onVocab) { go.textContent = t("Open Vocab"); go.onclick = () => leave("#/vocab"); } else go.hidden = true;
  };

  go.onclick = async () => {
    go.disabled = true;
    go.setAttribute("aria-busy", "true");
    go.textContent = t("Adding the words…");
    note.hidden = true;
    const r = await addFirstWords();
    go.disabled = false;
    go.removeAttribute("aria-busy");
    if (r.state !== "added" && r.state !== "have") { say(r.state); return; }
    go.textContent = label;
    if (r.state === "added") await thanks(r, go.isConnected ? go : null); // (its XP first: it can hatch the egg a battle needs)
    window.dispatchEvent(new CustomEvent(ADDED_EVENT));
    onStart(r.cards);
  };

  // A language with no list says so at once, so nobody presses a button that can't work.
  lists().then((all) => {
    const lang = studyLanguage();
    if (all && !startCourseId(lang, all.courses, dialectHere(lang)) && !go.disabled) say("none");
  });
  return el;
}
