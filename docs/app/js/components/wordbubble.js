// Definition bubble shown when a word is clicked/tapped. Platform-independent: the caller
// supplies the definition fetcher and the audio/vocab actions.

import { NO_MEANINGS, downloadMeanings, meaningsStatus } from "../meanings.js";
import { FALLBACK, offerDictionary, sourceChoices, switchSource, tagLabel } from "../defsource.js";
import { api, esc, buzz, toast, saveSettings, state } from "../app.js";
import { langAttrs, langInfo, vocabFromDefinition } from "../languages.js";
import { icon } from "../icons.js";
import { t } from "../i18n.js";
import { LOOKUP_EVENT, lookupMode } from "./lookupmode.js";
import { showTroubleshoot } from "./troubleshoot.js";
import { kindOf } from "../trouble.js";
import { cardsChanged, pronounceWord } from "../lexicon/seen.js";
import { meaningSenses, withSense } from "./dictpick.js";
import { showPos } from "../senses.js";
import { folderState, hasFolders, lastFolder, pickFolder } from "./savefolder.js";
import { feature } from "../prototype.js";
import { tipShown, wordTip } from "./firsttips.js";
import { teacherNote } from "../classnotes.js";
import { placePopup, popupRoom, tallest } from "../popupplace.js";
import { answerWord, askLine } from "./popupask.js";
import { withNote } from "../popupask.js";

// ----- what happens after a tapped word has played: pause there, or keep playing -----
// One choice for the whole app, remembered on this device. Pausing is how it has always worked.
const PAUSE_KEY = "wordPause";
// A word lookup that hasn't answered by then is given up on, with Try again (load).
export const LOOKUP_SECONDS = 45;
const LOOKUP_LATE = `No meaning came back within ${LOOKUP_SECONDS} seconds. Check your connection and tap Try again.`;
// Wiktionary's short names for parts of speech, in full on the popup's chips (adj: adjective).
const POS_NAMES = { adj: "adjective", adv: "adverb", name: "proper noun", pron: "pronoun", prep: "preposition", postp: "postposition",
  conj: "conjunction", intj: "interjection", num: "number", det: "determiner", abbrev: "abbreviation", prep_phrase: "prepositional phrase",
  article: "article", particle: "particle", contraction: "contraction", phrase: "phrase", prefix: "prefix", suffix: "suffix" };
export function pauseAfterWord() {
  try { return localStorage.getItem(PAUSE_KEY) !== "0"; } catch { return true; }
}
function setPauseAfterWord(pause) {
  try { localStorage.setItem(PAUSE_KEY, pause ? "1" : "0"); } catch { /* storage unavailable */ }
}
const PAUSE_ICON = `<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="1.5" width="3" height="9" rx="1"/><rect x="7" y="1.5" width="3" height="9" rx="1"/></svg>`;
const PLAY_ICON = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.6v8.8a.6.6 0 0 0 .9.5l7-4.4a.6.6 0 0 0 0-1l-7-4.4a.6.6 0 0 0-.9.5z"/></svg>`;
/** The little switch at the popup's top left: no words, a pause sign or a play sign on its knob. */
function modeSwitch() {
  return `<button type="button" class="wb-mode" data-act="mode" role="switch" aria-label="Keep playing after a tapped word"><span class="wb-knob"></span></button>`;
}
/** Make a switch show the current choice. */
function paintSwitch(b) {
  if (!b) return;
  const pause = pauseAfterWord();
  b.classList.toggle("on", !pause);
  b.setAttribute("aria-checked", String(!pause));
  b.title = pause ? "After a tapped word plays, it pauses. Switch to keep playing." : "After a tapped word plays, it keeps playing. Switch to pause.";
  b.firstElementChild.innerHTML = pause ? PAUSE_ICON : PLAY_ICON;
}

/** The same switch for a player that keeps it among its own controls instead of in the popup
 *  (the reel player). `onChange(pause)` runs when it is flipped. */
export function pauseSwitch(onChange) {
  const box = document.createElement("div");
  box.innerHTML = modeSwitch();
  const b = box.firstElementChild;
  paintSwitch(b);
  b.addEventListener("click", () => {
    const pause = !pauseAfterWord();
    setPauseAfterWord(pause);
    paintSwitch(b);
    onChange(pause);
  });
  return b;
}

/** What is seen of the window: less of it with a phone's keyboard up. */
function seenWindow() {
  const v = window.visualViewport;
  const all = { left: 0, top: 0, right: document.documentElement.clientWidth || window.innerWidth, bottom: window.innerHeight };
  return v && v.scale <= 1.01 ? { ...all, top: v.offsetTop, bottom: Math.min(all.bottom, v.offsetTop + v.height) } : all;
}
/** The boxes round `host` (and itself) that cut off or scroll what goes past them. */
function clipsRound(host) {
  const out = [];
  for (let p = host; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (s.overflowX !== "visible" || s.overflowY !== "visible") out.push(p.getBoundingClientRect());
  }
  return out;
}
/** Scrolling over the popup scrolls the popup's part under it and nothing else: at that part's end, or on a part with
 *  nothing to scroll, the page behind stays where it is. And Page Down, Page Up or a space on one of its buttons isn't the page's. */
function keepScroll(el) {
  const stays = (target, by) => {
    for (let p = target; p && p !== el.parentNode; p = p.parentElement) {
      if (p.scrollHeight <= p.clientHeight + 1 || !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) continue;
      if (by < 0 ? p.scrollTop > 0 : p.scrollTop + p.clientHeight < p.scrollHeight - 1) return false;
    }
    return true;
  };
  el.addEventListener("wheel", (e) => { if (!e.ctrlKey && e.deltaY && stays(e.target, e.deltaY)) e.preventDefault(); }, { passive: false });
  let x = 0, y = 0;
  el.addEventListener("touchstart", (e) => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  el.addEventListener("touchmove", (e) => {
    if (e.touches.length !== 1 || !e.cancelable) return;
    const by = y - e.touches[0].clientY;
    if (Math.abs(by) > Math.abs(x - e.touches[0].clientX) && stays(e.target, by)) e.preventDefault(); // (a swipe along a row is that row's)
  }, { passive: false });
  el.addEventListener("keydown", (e) => { if (["PageUp", "PageDown", " "].includes(e.key)) e.stopPropagation(); });
}

/**
 * @param {HTMLElement} host positioned (relative) container the bubble lives in
 * @param {{
 *   fetch: (ctx: object, refresh?: boolean, opts?: {quick?: boolean}) => Promise<object>,
 *   onPlayWord: () => void, onPlaySentence: () => void, onPlayFrom: () => void,
 *   onSave: (def: object|null) => Promise<void>, onSettings: () => void,
 *   noAudio?: boolean,   // true for imported web pages: hides the play buttons
 *   noFrom?: boolean,    // no "Continue" button (there is nothing to go on playing: a course sentence)
 *   voiceless?: boolean, // a saved word gets no sound from here (YouTube, Netflix, a reel, a page, a book). It showed
 *                        // "Add audio" (a microphone) next to Save; the folder button took its place (the owner,
 *                        // 2026-11-21: "that doesnt need to exist"), so nothing reads it now. Card voices are in Settings.
 *   onCorrect?: (def: object) => Promise<{word: string, ctx: object}|null>,  // the lookup found the
 *                        // word misheard (def.correction): change the transcript; null if it can't
 *   onUndoCorrect?: (fix: {from: string, to: string}) => Promise<{word: string, ctx: object}>,
 *   onPauseMode?: (pause: boolean) => void,  // given: the popup shows the pause / keep-playing
 *                        // switch and calls this when it is flipped (see pauseAfterWord)
 * }} actions
 */
export function createWordBubble(host, actions) {
  const el = document.createElement("div");
  el.className = "word-bubble";
  el.hidden = true;
  el.setAttribute("role", "dialog");
  host.append(el);
  // Two parts, each scrolling by itself (the owner, 2026-12-28: "they should scroll separately ... I should still be able to
  // scroll the bottom part"): what the popup says, under its heading, and its buttons. The buttons show whole wherever
  // there is room (media.css), so Save is always in reach however long the answer is.
  const main = document.createElement("div");
  main.className = "wb-main";
  const acts = document.createElement("div");
  acts.className = "wb-actions";
  el.append(main, acts);

  let anchor = null;
  let ctx = null;
  let def = null;
  let ipa = ""; // English: US pronunciation from the downloaded word table (lexicon/seen.js); Thai: how it is said
  let token = 0;
  let saved = false;
  let tip = null; // a one-line tip under the meaning, shown once on this device (firsttips.js, prototype "first_lines")
  // Quick lookup (see lookupmode.js): this popup shows only the meaning, with "More" to open
  // the full explanation for this one word. The Word and Sentence play buttons stay (the owner
  // wanted them in quick mode too); Continue and Ask again are left to the full view.
  let quick = false;
  // A misheard word put right (see fixword.js): {from: what the transcript said, to: the word
  // said, applied: the transcript was changed (so Undo is offered)}.
  let fix = null;
  // A long selection's heading is cut to two lines (app.css); a tap on it shows it all, until the next word.
  let phraseOpen = false;
  // Docked (see show): part of its container's layout, below what is already in it, not floating.
  let docked = false;
  // The creature game's line about what this lookup earned, just above the buttons (game/xpbadge.js fills it;
  // none without the game). Kept when the popup is drawn again, emptied for each new word.
  const xpSlot = document.createElement("div");
  xpSlot.className = "wb-xp";
  xpSlot.hidden = true;
  // The line at the bottom to ask the AI more about the word (popupask.js, prototype "popup_ask").
  const ask = askLine(el, main, { note: addNote, lookUp: lookUpAnswered });
  const under = []; // words an answer's tapped word was opened over: Back shows them again

  // The folder button (components/savefolder.js): `target` the folder the next card goes in (remembered per language),
  // `folders` this language's folders, `card` the card they have already for this word (one card per word), `second`
  // when they chose to make a second card anyway. `asked` counts the lookups, so a late answer for another word is left.
  const shelf = { target: { uid: "", name: "" }, folders: [], card: null, second: false, asked: 0 };
  const haveCard = () => !!shelf.card && !shelf.second;

  // The meaning bubbles beside the definition (the owner, 2026-11-21: "clickable bubbles showing other potential
  // translations ... it should save the definition that is currently selected"): the word's meanings that really
  // differ (components/dictpick.js meaningSenses, as Add words lists them), the first (the AI's for this sentence, or
  // the dictionary's first) chosen to start with. `of` is the answer they belong to; none for one meaning.
  const senses = { of: null, list: [], at: 0 };
  const sensesNow = () => (senses.of === def && senses.list.length > 1 ? senses.list : null);

  /** Find the word's meanings for the bubbles, then draw the popup again. */
  function fillSenses() {
    const forDef = def, forCtx = ctx;
    if (!forDef || !forCtx || forCtx.phrase) return;
    meaningSenses(forDef, forCtx).then((list) => {
      if (def !== forDef || el.hidden) return;
      Object.assign(senses, { of: forDef, list: list || [], at: 0 });
      if (sensesNow()) render(current.state, current.message);
    }).catch(() => {});
  }

  /** The definition, and the bubbles beside it (to its right, to its left in a right-to-left language, under it on a
   * phone): a tap shows that meaning and makes it the one Save keeps. */
  function meaningRow(meaning) {
    const list = sensesNow();
    if (!list) return `<div class="wb-meaning">${esc(meaning)}</div>`;
    const pos = showPos(list);
    const shown = list[senses.at] || list[0];
    return `<div class="wb-meaning-row">
      <div class="wb-meaning">${esc(shown.full || shown.text)}</div>
      <div class="wb-senses" role="radiogroup" aria-label="${esc(t("Meanings"))}" translate="no">
        ${list.map((s, i) => `<button type="button" class="wb-sense${i === senses.at ? " on" : ""}" role="radio" aria-checked="${i === senses.at}" data-act="sense" data-i="${i}"
          title="${esc(s.full || s.text)}">${esc(s.text)}${pos && s.pos ? ` <span class="wb-sense-pos">${esc(s.pos)}</span>` : ""}</button>`).join("")}
      </div>
    </div>`;
  }

  /** Find this word's folders and card, then draw the buttons again. */
  function fillShelf() {
    if (!hasFolders() || !ctx || !ctx.word) return;
    const n = ++shelf.asked, word = ctx.word, lang = ctx.lang || "ar";
    const text = def ? vocabFromDefinition(def, word, lang).text : word;
    folderState(word, text, lang).then(({ folders, card }) => {
      if (n !== shelf.asked || el.hidden) return;
      shelf.folders = folders;
      shelf.card = card;
      // (a folder deleted since: "Not in a folder"; renamed: its name now)
      const f = folders.find((x) => x.uid === shelf.target.uid);
      shelf.target = f ? { uid: f.uid, name: f.name } : { uid: "", name: "" };
      render(current.state, current.message);
    }).catch(() => {});
  }

  /** The folder button: the folder the card goes in (or is in), its name cut short on a phone. */
  function folderButton() {
    if (!hasFolders()) return "";
    const names = haveCard() ? shelf.folders.filter((f) => (shelf.card.folders || []).includes(f.uid)).map((f) => f.name)
      : shelf.target.uid ? [shelf.target.name] : [];
    const label = names.length ? `${names[0]}${names.length > 1 ? ` +${names.length - 1}` : ""}` : "";
    const where = names.length ? names.join(", ") : t("Not in a folder");
    return `<button type="button" class="wb-folder${names.length ? " set" : ""}" data-act="folder" title="${esc(haveCard() ? t("In: {0}. Tap to change.", where) : t("Saves into: {0}. Tap to change.", where))}"
      aria-label="${esc(t("Folder: {0}", where))}">${icon("folder", 15)}${label ? `<span class="wb-fname" translate="no">${esc(label)}</span>` : `<span class="wb-fname wb-fnone">No folder</span>`}</button>`;
  }

  const FEW_LINES = 124; // the heading and about three lines of the answer: never less, where the answer has them
  /** Where the page itself sets the popup's height (a phone's sheet between a video and its controls): fewer lines rather
   *  than buttons cut off at its foot. */
  function fewerLines() {
    const s = getComputedStyle(el), a = getComputedStyle(acts);
    const left = el.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - acts.scrollHeight - parseFloat(a.marginTop) - parseFloat(a.marginBottom);
    el.classList.toggle("wb-low", left < FEW_LINES && main.scrollHeight > left); // (the heading scrolls away then, for a line more)
    if (left < Math.min(FEW_LINES, main.scrollHeight)) el.style.setProperty("--wb-lines", `${Math.max(48, Math.floor(left))}px`);
  }
  let side = "";         // the side of the word the popup stands on
  let brought = "";      // the state it was last brought into sight in (docked)
  let outside = false, boxed = ""; // whether the word was out of its box already when that box was last this size
  function position() {
    if (el.hidden || !anchor) return;
    el.classList.remove("wb-low");
    el.style.setProperty("--wb-lines", "0px");
    el.style.setProperty("--wb-lines", `${Math.min(FEW_LINES, main.scrollHeight)}px`);
    const phone = window.matchMedia("(max-width: 640px)").matches;
    el.classList.toggle("docked", docked && !phone);
    if (phone) {
      el.classList.add("sheet");
      el.classList.remove("wb-over");
      el.style.left = el.style.top = el.style.maxHeight = el.style.maxWidth = el.style.visibility = "";
      // Typing with the keyboard over the page (iPhone, and the web app on Android): the popup stands on the keyboard.
      const seen = seenWindow(), keys = ask.typing && window.innerHeight - (seen.bottom - seen.top) >= 120; // (less is the browser's own bar)
      el.classList.toggle("wb-keys", keys);
      if (keys) {
        el.style.setProperty("--keys-bottom", `${Math.max(0, Math.round(window.innerHeight - seen.bottom))}px`);
        el.style.setProperty("--keys-room", `${Math.round(seen.bottom - seen.top) - 8}px`);
      }
      fewerLines();
      return;
    }
    el.classList.remove("sheet", "wb-keys");
    if (docked) {
      el.classList.remove("wb-over");
      el.style.left = el.style.top = el.style.maxHeight = el.style.maxWidth = el.style.visibility = "";
      fewerLines();
      // (Under a video in a very low window it starts below what is seen: brought into sight as it opens, and with its answer.)
      if (brought !== current.state && el.getBoundingClientRect().bottom > window.innerHeight + 1) el.scrollIntoView({ block: "end" });
      brought = current.state;
      return;
    }
    const hr = host.getBoundingClientRect();
    const ar = anchor.getBoundingClientRect();
    // (popupplace.js: always inside the window. `natural` is its height with nothing scrolled away.)
    const natural = el.offsetHeight + main.scrollHeight - main.clientHeight + acts.scrollHeight - acts.clientHeight;
    const screen = seenWindow(), cap = tallest(screen.bottom - screen.top);
    const { room, over } = popupRoom({ screen, host: hr, clips: clipsRound(host), want: Math.min(natural, cap) });
    el.classList.toggle("wb-over", over);
    el.style.maxWidth = over ? `${room.right - room.left - 16}px` : "";
    const at = placePopup({ word: ar, room, width: el.offsetWidth, natural, cap, side });
    side = at.side === "over" ? "" : at.side;
    el.style.maxHeight = `${Math.floor(at.height)}px`;
    el.style.left = `${at.left - (over ? 0 : hr.left + host.clientLeft - host.scrollLeft)}px`;
    el.style.top = `${at.top - (over ? 0 : hr.top + host.clientTop - host.scrollTop)}px`;
    // Hide while the anchor word is scrolled out of view (not when its box is so low that it is outside without that: a
    // window made smaller, a small one at a large zoom).
    const out = ar.bottom < hr.top || ar.top > hr.bottom, size = `${Math.round(hr.width)} ${Math.round(hr.height)}`;
    if (boxed !== size || !out) outside = out;
    boxed = size;
    el.style.visibility = out && !outside ? "hidden" : "";
  }

  // The popup grew (its answer came, "Sentence translation" was opened, the line of points appeared) or the window
  // changed: it is placed again.
  let placing = 0;
  const again = () => { cancelAnimationFrame(placing); placing = requestAnimationFrame(() => { position(); ask.place(); }); };
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(again).observe(el);
  el.addEventListener("toggle", again, true);
  const onWindow = () => {
    if (el.isConnected) again();
    else for (const w of [window, window.visualViewport]) if (w) w.removeEventListener("resize", onWindow); // its screen was left
  };
  for (const w of [window, window.visualViewport]) if (w) w.addEventListener("resize", onWindow);
  keepScroll(el);

  function chips(d) {
    const items = [];
    if (d.pos) items.push(esc(POS_NAMES[d.pos] || d.pos));
    for (const g of d.grammar || []) items.push(esc(g)); // masculine, form I, imperfective, first conjugation …
    if (d.root && L().root === "Root") items.push(`root <span class="ar" ${attrs()}>${esc(d.root)}</span>`);
    if (d.dialect) items.push(esc(d.dialect));
    return items.map((c) => `<span class="wb-chip">${c}</span>`).join("");
  }

  /** The word's principal forms from Wiktionary's headword line: "Plural  كُتُب kutub", "Non-past  يَكْتُبُ yaktubu". */
  function formRows(d) {
    const byLabel = new Map(); // two plurals (بُيُوت, بُيُوتَات) share one row
    for (const f of d.forms || []) byLabel.set(f.label, [...(byLabel.get(f.label) || []), f]);
    const one = (f) => `<span class="ar" ${attrs()}>${esc(f.form)}</span>${f.said ? ` <span class="wb-said" translate="no">${esc(f.said)}</span>` : ""}`;
    return [...byLabel].map(([label, list]) => `<div class="wb-row wb-form"><span class="wb-label">${esc(label.charAt(0).toUpperCase() + label.slice(1))}</span>
        <span class="wb-val">${list.map(one).join(`<span class="wb-said"> · </span>`)}</span></div>`).join("");
  }

  let current = { state: "loading", message: "" };
  let lastError = null; // what the failed lookup threw (the Troubleshoot box reads it)
  // The language of the word being shown (from the lookup; Arabic for older callers).
  const L = () => langInfo((ctx && ctx.lang) || "ar");
  const attrs = () => langAttrs((ctx && ctx.lang) || "ar");
  // Several words looked up together (dragged across: phrasepick.js). A phrase is never "corrected"
  // (that is for one misheard word) and has no pronunciation of its own here.
  const phrase = () => !!(ctx && ctx.phrase);

  // A misheard word put right: one small purple pill, "what the transcript said → the word", with
  // an ✕ on its right that puts the transcript back. Tapping the pill says what happened.
  let fixInfo = false;
  function fixPill() {
    const undo = fix.applied && actions.onUndoCorrect;
    const why = fix.applied
      ? "The transcription most likely misheard this word, so the AI put the word that was said in its place in the transcript."
      : "The transcription most likely misheard this word. The AI shows the word that was said, but the transcript here can't be changed.";
    return `<div class="wb-fix">
        <span class="wb-pill">
          <button type="button" class="wb-pill-text" data-act="fixinfo" title="Why is this word different?" aria-expanded="${fixInfo}">
            <s class="ar" ${attrs()}>${esc(fix.from)}</s><span aria-hidden="true">→</span><span class="ar" ${attrs()}>${esc(fix.to)}</span></button>
          ${undo ? `<button type="button" class="wb-pill-x" data-act="undo" title="Undo: put back what the transcript said" aria-label="Undo the correction">${icon("close", 13)}</button>` : ""}
        </span>
      </div>
      ${fixInfo ? `<p class="wb-fix-why">${why}</p>` : ""}`;
  }

  // Where the meaning came from (Wiktionary, Wolff's dictionary, AI · the model): a small tag at the
  // end, always there (before an answer, and after an error, it names the source the setting uses).
  // Tapping it opens a short menu of the other sources (../defsource.js); a choice is saved as the
  // Word definitions setting at once and the word is looked up again with it.
  let menuOpen = false;
  let savedUntil = 0; // "✓ Saved" shows beside the tag until then
  let dict = null;    // {lang, st}: this word's language's dictionary here (meaningsStatus), once asked
  const settings = () => (state.status && state.status.settings) || {};
  const lang = () => (ctx && ctx.lang) || "ar";
  const dictHere = () => (dict && dict.lang === lang() ? dict.st : null);
  function askDict() {
    const l = lang();
    if (dict && dict.lang === l) return;
    dict = { lang: l, st: null };
    meaningsStatus(l).then((st) => {
      if (!dict || dict.lang !== l) return;
      dict.st = st;
      if (!el.hidden && (menuOpen || current.state === "error" || current.state === "nokey")) render(current.state, current.message);
    }).catch(() => {});
  }
  const mb = (bytes) => `${Math.max(1, Math.round((bytes || 0) / 1e6))} MB`;
  // (The owner: "The source selector should be up and to the right": the chip sits in the top row,
  // between the word and the close button, and its menu opens just under that row.)
  function sourceTag(d) {
    const saved = Date.now() < savedUntil;
    return `<div class="wb-source">
        <button type="button" class="wb-src" data-act="source" aria-haspopup="menu" aria-expanded="${menuOpen}"
          title="Where this meaning comes from. Tap to use another source">${esc(tagLabel(settings(), d))}${icon("chevron", 11)}</button>
        ${saved ? `<span class="wb-saved" role="status">${icon("check", 12)} Saved</span>` : ""}
      </div>`;
  }
  function sourceMenu() {
    if (!menuOpen) return "";
    const choices = sourceChoices(settings(), dictHere());
    return `${menuOpen ? `<div class="wb-srcmenu" role="menu" aria-label="Explain words with">
        <div class="wb-srcmenu-title">Explain words with</div>
        ${choices.map((c) => `<button type="button" role="menuitemradio" aria-checked="${c.on}" class="wb-srcopt${c.on ? " on" : ""}"
            data-act="pick" data-id="${c.id}" ${c.unavailable ? "disabled" : ""}>
            <span class="wb-srcopt-mark">${c.on ? icon("check", 15) : ""}</span>
            <span class="wb-srcopt-text"><span class="wb-srcopt-name">${esc(c.label)}${c.recommended ? ` <span class="badge">Recommended</span>` : ""}</span><span class="wb-srcopt-detail">${esc(c.detail)}</span></span>
            ${c.download != null ? `<span class="wb-srcopt-dl">${c.download ? `Download, ${mb(c.download)}` : "Download"}</span>` : ""}
          </button>`).join("")}
        <div class="wb-srcmenu-foot">For every language you study. Also in Settings → Word definitions.</div>
      </div>` : ""}`;
  }
  // Dictionary first, while this language's dictionary is still downloading: the AI answered this one.
  function downloadingNote() {
    if (!def || !def.dictionary_downloading) return "";
    return `<p class="wb-muted wb-dlnote">The ${esc(L().name || "")} dictionary is downloading. Until it's on this device, the AI answers.</p>`;
  }
  // "Use the dictionary instead", beside Try again when the AI failed (and when there is no key).
  function fallbackButton() {
    if (!offerDictionary(settings(), dictHere())) return "";
    const st = dictHere();
    const label = st && !st.installed && st.bytes ? `Use the dictionary instead (${mb(st.bytes)} download)` : "Use the dictionary instead";
    return `<button type="button" data-act="usedict" title="The built-in dictionary explains the words it has; the AI only the rest">${label}</button>`;
  }
  /** Switch to a source (a choice from sourceChoices, or FALLBACK): its dictionary downloaded first
   * when it isn't here, the setting saved, the word looked up again. */
  async function choose(choice, b) {
    if (!choice) return;
    if (choice.kind === "setup") { actions.onSettings(); return; }
    if (choice.on) { // already the source: close the menu (and after a failure, try it again)
      menuOpen = false;
      if (current.state === "error") load(); else render(current.state, current.message);
      return;
    }
    const l = lang();
    if (b) b.disabled = true;
    let again = false;
    try {
      ({ again } = await switchSource(choice, {
        settings: settings(), shown: def,
        status: async () => dictHere() || meaningsStatus(l).catch(() => null),
        download: async () => { await downloadMeanings(l); dict = null; },
        downloading: () => {
          if (!b) return;
          if (b.dataset.act === "usedict") b.textContent = "Downloading the dictionary…";
          else b.querySelector(".wb-srcopt-dl")?.replaceChildren("Downloading…");
        },
        save: saveSettings,
      }));
    } catch (err) {
      if (b) b.disabled = false;
      toast(err && err.message ? err.message : String(err), { error: true });
      return;
    }
    menuOpen = false;
    savedUntil = Date.now() + 2200;
    setTimeout(() => el.querySelector(".wb-saved")?.remove(), 2300);
    def = null;
    load(again);
  }

  /** The teacher's own meaning and note for this word, when the item on screen came from the Classroom
   * (classnotes.js: kept on this device when it was opened there). Above the dictionary's answer, in every state. */
  function teacherRows() {
    if (!feature("classroom")) return "";
    const n = teacherNote(fix ? fix.to : ctx.word);
    if (!n) return "";
    return `<div class="wb-teacher">${n.important ? `<span class="wb-teacher-imp">Important</span>` : ""}
      ${n.meaning ? `<div class="wb-row"><span class="wb-label">Teacher</span> <span class="wb-val wb-teacher-meaning">${esc(n.meaning)}</span></div>` : ""}
      ${n.note ? `<div class="wb-row"><span class="wb-label">Teacher's note</span> <span class="wb-val wb-teacher-note">${esc(n.note)}</span></div>` : ""}</div>`;
  }

  function render(state, message = "") {
    current = { state, message };
    const typing = ask.typing;
    const word = fix ? fix.to : ctx.word;
    let body = "";
    if (state === "loading") {
      // (Only the AI reads the sentence: the dictionary modes just say "Looking up".)
      const aiOnly = (settings().definer_mode || "dictionary_first") === "ai";
      body = `<div class="wb-loading"><span class="spinner"></span> ${quick || !aiOnly ? "Looking up…" : "Looking up in context…"}</div>`;
    } else if (state === "nokey") {
      body = `<p class="wb-muted">See what this word means in this sentence: add an AI provider key in Settings.</p>
              <div class="row"><button type="button" class="primary" data-act="settings">Set up definitions</button>
              ${fallbackButton()}</div>`;
    } else if (state === "nomeanings") {
      body = `<p class="wb-muted">AI is off, so words are explained by the built-in ${esc(L().name || "")} dictionary. It isn't on this device yet: download it once and it works offline.</p>
              <div class="row"><button type="button" class="primary" data-act="getmeanings">Download the dictionary</button>
              <button type="button" class="ghost" data-act="settings">Settings</button></div>`;
    } else if (state === "error") {
      body = `<p class="wb-error">${esc(message)}</p>
              <div class="row"><button type="button" data-act="retry">Try again</button>
              ${fallbackButton()}
              ${kindOf(lastError) ? `<button type="button" data-act="trouble">Troubleshoot</button>` : ""}
              <button type="button" class="ghost" data-act="settings">Settings</button></div>`;
    } else if (quick) {
      // The dictionary's grammar comes along even here: it is already on the device, and short.
      const extras = (def.grammar && def.grammar.length) || (def.forms && def.forms.length) || (def.root && L().root === "Root");
      body = `${meaningRow(def.meaning)}
        ${extras ? `<div class="wb-chips">${chips(def)}</div>${formRows(def)}` : ""}${downloadingNote()}`;
    } else {
      const d = def;
      // How the word is read (kana, pinyin, IPA) goes under the meaning; where the reading is the
      // word itself with its marks (Arabic vowels, Russian stress) it replaces the headword instead.
      const reading = L().reading === "below" ? d.vocalized : "";
      body = `
        ${meaningRow(d.meaning)}
        ${d.explanation ? `<p class="wb-expl">${esc(d.explanation)}</p>` : ""}
        <div class="wb-chips">${chips(d)}</div>
        ${reading ? `<div class="wb-reading" ${attrs()}>${esc(reading)}</div>` : ""}
        ${d.lemma && d.lemma !== d.vocalized && d.lemma !== word ? `<div class="wb-row"><span class="wb-label">Dictionary form</span> <span class="wb-val ar" ${attrs()}>${esc(d.lemma)}</span></div>` : ""}
        ${d.root && L().root !== "Root" ? `<div class="wb-row"><span class="wb-label">${esc(L().root || "Root")}</span> <span class="wb-val ar" ${attrs()}>${esc(d.root)}</span></div>` : ""}
        ${formRows(d)}
        ${d.morphology ?`<div class="wb-row"><span class="wb-label">Form</span> <span class="wb-val">${esc(d.morphology)}</span></div>` : ""}
        ${d.other_meanings.length ? `<div class="wb-row"><span class="wb-label">Also</span> <span class="wb-val">${d.other_meanings.map(esc).join("; ")}</span></div>` : ""}
        ${d.msa_equivalent ? `<div class="wb-row"><span class="wb-label">${esc(L().standard)}</span> <span class="wb-val ar" ${attrs()}>${esc(d.msa_equivalent)}</span></div>` : ""}
        ${d.dialect_note ? `<div class="wb-row"><span class="wb-label">${esc(L().note)}</span> <span class="wb-val">${esc(d.dialect_note)}</span></div>` : ""}
        ${d.sentence_translation ? `<details class="wb-trans"><summary>Sentence translation</summary>${esc(d.sentence_translation)}</details>` : ""}
        ${downloadingNote()}`;
    }
    if (tip && state === "ready") { body += `<p class="wb-muted wb-tip">${esc(t(tip.text))}</p>`; tipShown(tip); }
    const shown = def && state === "ready" && def.vocalized && L().reading === "replace" ? def.vocalized : word;
    el.classList.toggle("quick", quick);
    main.innerHTML = `
      <div class="wb-head">
        ${under.length ? `<button type="button" class="ghost icon wb-back" data-act="back" title="Back" aria-label="Back">${icon("chevron", 18)}</button>` : ""}
        ${actions.onPauseMode && !actions.noAudio ? modeSwitch() : ""}
        <div class="wb-word ar${phrase() ? ` wb-phrase${phraseOpen ? " open" : ""}` : ""}" ${attrs()}>${esc(shown)}</div>
        ${ipa ? `<span class="wb-ipa" translate="no" title="${ctx.lang === "th" ? "How it is said (Paiboon romanization, from Wiktionary)" : ctx.lang === "ko" ? "How it is said (Revised Romanization of Korean)" : "US pronunciation (CMU Pronouncing Dictionary)"}">${esc(ipa)}</span>` : ""}
        ${sourceTag(state === "ready" ? def : null)}
        <button type="button" class="ghost icon wb-close" data-act="close" title="Close (Esc)" aria-label="Close">${icon("close", 18)}</button>
      </div>
      ${sourceMenu()}
      ${fix ? fixPill() : ""}
      <div class="wb-body">${teacherRows()}${body}</div>`;
    acts.innerHTML = `
        ${quick ? `<button type="button" data-act="more" title="${phrase() ? "Show the full explanation of this phrase" : "Show the full explanation of this word"}">${icon("target", 15)} <span class="wb-label">More</span></button>` : ""}
        ${actions.noAudio ? "" : `${phrase() ? `<button type="button" data-act="word" title="Play this phrase again" aria-label="Phrase">${icon("sound", 15)} <span class="wb-label">Phrase</span></button>` : `<button type="button" data-act="word" title="Play this word again" aria-label="Word">${icon("sound", 15)} <span class="wb-label">Word</span></button>`}
        <button type="button" data-act="sentence" title="Play the whole sentence" aria-label="Sentence">${icon("sentence", 15)} <span class="wb-label">Sentence</span></button>`}
        ${actions.noAudio || actions.noFrom || quick ? "" : `<button type="button" data-act="from" title="Continue playing from here" aria-label="Continue">${icon("play", 15)} <span class="wb-label">Continue</span></button>`}
        <button type="button" class="${saved || haveCard() ? "" : "primary"}" data-act="save" ${saved || haveCard() ? "disabled" : ""}>${icon(saved || haveCard() ? "check" : "star", 15)} ${saved || haveCard() ? "Saved" : "Save"}</button>
        ${folderButton()}
        ${importantButton()}
        ${state === "ready" && !quick ? `<button type="button" class="ghost icon" data-act="refresh" title="Ask again" aria-label="Ask again">${icon("refresh", 15)}</button>` : ""}
        <button type="button" class="ghost icon wb-close wb-close-end" data-act="close" title="Close (Esc)" aria-label="Close">${icon("close", 18)}</button>`;
    paintSwitch(el.querySelector(".wb-mode"));
    main.append(xpSlot);
    if (state === "ready") ask.show(ctx, def); else ask.hide();
    if (typing) ask.focus();
    requestAnimationFrame(position);
  }

  async function load(refresh = false) {
    const my = ++token;
    render("loading");
    let limit = 0;
    try {
      // Never "Looking up…" for ever (the owner, 2026-12-04, in the web app's reel player): a lookup that hasn't answered
      // within LOOKUP_SECONDS says so, with Try again.
      const late = new Promise((_, no) => { limit = setTimeout(() => no(new Error(LOOKUP_LATE)), LOOKUP_SECONDS * 1000); });
      const d = await Promise.race([actions.fetch(ctx, refresh, { quick }), late]);
      if (my !== token) return;
      def = d;
      if (d && d.correction && !ctx.noCorrect && !ctx.phrase) {
        // Misheard: show the word that was said, and change the transcript to it.
        fix = { from: ctx.word, to: d.correction, applied: false };
        if (actions.onCorrect) {
          try {
            const done = await actions.onCorrect(d);
            if (my !== token) return;
            if (done) { fix = { from: fix.from, to: done.word, applied: true }; ctx = { ...done.ctx }; }
          } catch { /* the transcript stays as it was; the popup still shows the word that was said */ }
        }
      } else if (d && d.corrected_from && !fix && !ctx.phrase) {
        fix = { from: d.corrected_from, to: ctx.word, applied: true }; // corrected earlier
      }
      render("ready");
      fillShelf();  // (with the answer: an Arabic card's text has its vowel marks)
      fillSenses();  // (its meanings, for the bubbles beside the definition)
    } catch (e) {
      if (my !== token) return;
      if (e && e.message === "NO_KEY") { askDict(); render("nokey"); }
      else if (e && e.message === NO_MEANINGS) render("nomeanings"); // No AI, and this language's dictionary isn't here
      else { lastError = e; askDict(); render("error", e && e.message ? e.message : String(e)); }
    } finally {
      clearTimeout(limit);
    }
  }

  el.addEventListener("click", async (e) => {
    const whole = e.target.closest(".wb-phrase");
    if (whole) { phraseOpen = !phraseOpen; whole.classList.toggle("open", phraseOpen); return; }
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    switch (b.dataset.act) {
      case "close": hide(); break;
      case "back": goBack(); break;
      case "sense": {
        // A meaning bubble: that meaning is shown, and it is the one Save keeps.
        const i = Number(b.dataset.i);
        if (Number.isInteger(i) && sensesNow() && i !== senses.at) { senses.at = i; buzz("tick"); render(current.state, current.message); }
        break;
      }
      case "mode": {
        const pause = !pauseAfterWord();
        setPauseAfterWord(pause);
        paintSwitch(b); // just the switch: the rest of the popup stays where it is scrolled
        actions.onPauseMode(pause);
        break;
      }
      case "word": actions.onPlayWord(); break;
      case "sentence": actions.onPlaySentence(); break;
      case "from": actions.onPlayFrom(); hide(); break;
      case "settings": actions.onSettings(); break;
      case "retry": load(); break;
      case "getmeanings":
        b.disabled = true;
        b.textContent = "Downloading…";
        try { await downloadMeanings((ctx && ctx.lang) || "ar"); load(); }
        catch (err) { b.disabled = false; b.textContent = "Try again"; toast(err && err.message ? err.message : String(err), { error: true }); }
        break;
      case "trouble": showTroubleshoot(lastError); break;
      case "source":
        menuOpen = !menuOpen;
        if (menuOpen) askDict();
        render(current.state, current.message);
        if (menuOpen) requestAnimationFrame(() => { // the menu in view, scrolling only the popup's own text
          const m = el.querySelector(".wb-srcmenu");
          const box = m && main.scrollHeight > main.clientHeight ? main : null;
          if (box) box.scrollTop += Math.max(0, m.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 4);
        });
        break;
      case "pick": await choose(sourceChoices(settings(), dictHere()).find((c) => c.id === b.dataset.id), b); break;
      case "usedict": await choose(FALLBACK, b); break;
      case "more": quick = false; def = null; load(); break;
      case "refresh": def = null; load(true); break;
      case "fixinfo": fixInfo = !fixInfo; render(current.state, current.message); break;
      case "undo": {
        // Put the transcript back as it was, and look the word up again as written.
        b.disabled = true;
        try {
          const back = await actions.onUndoCorrect(fix);
          ctx = { ...back.ctx, noCorrect: true };
          fix = null;
          def = null;
          load(true);
        } catch (err) {
          b.disabled = false;
          toast(err && err.message ? err.message : "Couldn't undo that.", { error: true });
        }
        break;
      }
      case "folder": {
        // Where the next card goes, or (a word they have) which folders its card is in (components/savefolder.js).
        b.disabled = true;
        const lang = ctx.lang || "ar";
        const got = await pickFolder({ word: ctx.word, text: def ? vocabFromDefinition(def, ctx.word, lang).text : ctx.word, lang,
          current: shelf.target, card: haveCard() ? shelf.card : null, folders: shelf.folders });
        if (got && got.folder) shelf.target = got.folder;
        else if (got && got.card) shelf.card = got.card;
        else if (got && got.second) shelf.second = true;
        render(current.state, current.message);
        break;
      }
      case "important": {
        // A word they have: the mark on or off. One not saved yet: saved, marked important (the chosen bubble and the
        // folder button's folder as Save does). (The owner, 2026-11-21: it replaced "Not known yet".)
        b.disabled = true;
        if (haveCard()) {
          const on = !shelf.card.important;
          try {
            await api(`/vocab/${shelf.card.id}`, { method: "PATCH", body: { important: on } });
            shelf.card = { ...shelf.card, important: on ? 1 : 0 };
            buzz("tick");
            toast(on ? t("Marked important: it comes first in reviews and new words") : t("No longer marked important"));
          } catch (err) { toast(err && err.message ? err.message : String(err), { error: true }); }
          render(current.state, current.message);
        } else if (await saveCard({ important: true })) {
          toast(t("Saved and marked important: it comes first in reviews and new words"));
        } else b.disabled = false;
        break;
      }
      case "save":
        // Works with or without a definition (no key, or the lookup failed).
        b.disabled = true;
        if (!(await saveCard())) b.disabled = false;
        break;
    }
  });
  // Don't let clicks inside the bubble reach the transcript (which would seek).
  el.addEventListener("pointerdown", (e) => e.stopPropagation());

  /**
   * Save the card: the meaning chosen among the bubbles (short: its fuller wording goes in the card's notes,
   * components/dictpick.js withSense), into the folder the folder button shows (components/savefolder.js), with no
   * question (the owner, 2026-11-21: no "Which meaning?" on Save from here). `important`: marked important too (the !
   * button on a word not saved yet). True once saved; false when saving failed.
   */
  async function saveCard({ important = false } = {}) {
    try {
      const list = sensesNow();
      const picked = withSense(def, list ? list[senses.at] || list[0] : null);
      const into = shelf.target.uid;
      const extra = { ...(into ? { save_folders: [into] } : {}), ...(important ? { save_important: true } : {}) };
      await actions.onSave(Object.keys(extra).length ? { ...(picked || {}), ...extra } : picked);
      saved = true;
      cardsChanged();  // (the words on screen take the new card's shade: prototype card_shade)
      shelf.second = false;
      if (important && shelf.card) shelf.card = null;  // (a second card: the one just made is the one marked)
      fillShelf();  // (its card now: the folder button shows where it is, the ! whether it is important)
      render(current.state, current.message);
      buzz("success");
      el.classList.add("just-saved");
      setTimeout(() => el.classList.remove("just-saved"), 900);
      return true;
    } catch {
      return false;
    }
  }

  /** "Add to notes" on an answer: after what the card's own notes say already, never over it. A word with no card yet is
   *  saved first, as the ! button does. True once it is there. */
  async function addNote(text) {
    const forCtx = ctx;
    try {
      if (!haveCard() && !(await saveCard())) return false;
      const lang = forCtx.lang || "ar";
      const { card } = await folderState(forCtx.word, def ? vocabFromDefinition(def, forCtx.word, lang).text : forCtx.word, lang); // (as it is now)
      if (!card) return false;
      const notes = withNote(card.notes, text);
      if (notes !== card.notes) await api(`/vocab/${card.id}`, { method: "PATCH", body: { notes } });
      if (ctx === forCtx) shelf.card = { ...card, notes };
      buzz("success");
      return true;
    } catch (err) { toast(err && err.message ? err.message : String(err), { error: true }); return false; }
  }

  /** A word of an answer was tapped: looked up in this same popup, with Back to where it was. */
  function lookUpAnswered(word) {
    under.push({ actions, ctx, def, ipa, fix, saved, quick, shelf: { ...shelf }, senses: { ...senses }, at: main.scrollTop });
    actions = answerWord(word, actions);
    open({ word: word.word, marked: word.marked, before: "", after: "", podcast: "", episode: "", lang: word.lang, noCorrect: true }, {});
  }
  function goBack() {
    const was = under.pop();
    if (!was) return;
    token++;
    ask.hide(true);
    ({ actions, ctx, def, ipa, fix, saved, quick } = was);
    Object.assign(shelf, was.shelf, { asked: shelf.asked + 1 });
    Object.assign(senses, was.senses);
    menuOpen = false;
    render("ready");
    main.scrollTop = was.at;
  }

  /** The ! button: Important, yellow and pressed when the word's card is marked important (pages/vocab.js shows it
   * yellow; review/deck.js puts it first). Not in the extension, which has no cards of its own. */
  function importantButton() {
    if (!hasFolders()) return "";
    const on = haveCard() && !!shelf.card.important;
    return `<button type="button" class="ghost icon wb-important${on ? " on" : ""}" data-act="important" aria-pressed="${on}" aria-label="Important"
      title="${esc(on ? t("Marked important. Tap to take the mark off.") : t("Important: it comes first in reviews and new words (saves the word if it isn't saved yet)"))}">${icon("important", 15)}</button>`;
  }

  /** `opts.saved`: this word is already in the vocab list, so the Save button says so.
   *  `opts.host`: show it in this container from now on, instead of the one it was made in (a
   *  player with two transcripts shows it in the one the word was tapped in).
   *  `opts.docked`: it takes its place at the end of that container instead of floating by the
   *  word (on a computer; a phone always shows it as a sheet).
   *  `opts.quick`: true or false shows it short or full whatever the lookup switch says (a course word:
   *  short, components/coursewords.js). */
  function show(anchorEl, context, opts = {}) {
    if (opts.host) host = opts.host;
    if (el.parentNode !== host) host.append(el);
    docked = !!opts.docked;
    anchor = anchorEl;
    if (under.length) { actions = under[0].actions; under.length = 0; }
    xpSlot.wbAnchor = anchorEl; // (which word's reward goes in it)
    open(context, opts);
  }

  /** Show this word: the popup starts afresh. */
  function open(context, opts) {
    ask.hide(true);
    ctx = context;
    def = null;
    fix = null;
    fixInfo = false;
    menuOpen = false;
    phraseOpen = false;
    side = brought = "";
    boxed = "";
    main.scrollTop = acts.scrollTop = 0;
    saved = !!opts.saved;
    tip = wordTip({ saved });
    Object.assign(shelf, { target: lastFolder(context.lang || "ar"), folders: [], card: null, second: false });
    quick = typeof opts.quick === "boolean" ? opts.quick : lookupMode() === "quick";
    xpSlot.hidden = true;
    xpSlot.replaceChildren();
    el.hidden = false;
    ipa = "";
    const shownFor = context;
    if (!context.phrase) pronounceWord(context.word, context.lang).then((p) => {
      if (p && ctx === shownFor && !el.hidden) { ipa = p; render(current.state, current.message); }
    }).catch(() => {});
    fillShelf();
    load();
  }

  // The quick / detailed switch was flipped while this popup is open: show the same word the new way.
  const onLookupMode = () => {
    if (!el.isConnected) { window.removeEventListener(LOOKUP_EVENT, onLookupMode); return; } // its screen was left
    if (el.hidden || !ctx) return;
    quick = lookupMode() === "quick";
    def = null;
    load();
  };
  window.addEventListener(LOOKUP_EVENT, onLookupMode);

  function hide() {
    token++;
    ask.hide(true);
    el.hidden = true;
    anchor = null;
  }

  return { show, hide, position, get open() { return !el.hidden; }, el };
}

// The teacher's line (prototype "classroom"): plain, above the dictionary's answer.
if (typeof document !== "undefined" && !document.getElementById("wb-teacher-css")) {
  const style = document.createElement("style");
  style.id = "wb-teacher-css";
  style.textContent = `
    .wb-teacher { border: 1px solid var(--line); border-radius: var(--r-s); padding: var(--s-8) var(--s-12); margin-bottom: var(--s-8); background: var(--surface-2); }
    .wb-teacher-imp { display: inline-block; font-size: var(--fs-12); font-weight: 700; color: var(--teal-ink); background: var(--teal); border-radius: var(--r-pill); corner-shape: round; padding: 1px var(--s-12); margin-bottom: var(--s-4); }
    .wb-teacher-meaning { font-weight: 600; font-size: 1.05em; }
    .wb-teacher-note { white-space: pre-wrap; }
    .w.tw-important { border-bottom: 2px solid var(--teal); }
  `;
  document.head.append(style);
}
