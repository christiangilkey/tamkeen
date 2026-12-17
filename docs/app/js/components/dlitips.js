// Tips for DLI students on getting their words from the units (prototype "dli_vocab_tip"; the owner, 2026-12-16: "If a
// student is checked as a DLI student I want a small box collapsible to show above the reviewer on Vocab (with an x to
// get rid of it. On how to get vocab from units) it will have a clickable link that brings you to the words tab with
// the dli basic course selected and it will also have another small box with an x explaining very briefly that you
// select the unit you want to go to, click unknown to change to known and track the word across tamkeen as already
// known or click add on the word to add that word specifically to a folder named after that unit which is selectable in
// Vocab. Put in parentheses that this is done to avoid students focusing time on words they already know and to avoid
// duplicating words from other lists").
//
// Two boxes:
// - vocabTip: on Vocab, above the reviewer. It folds to its title and back (a tap on the title), and its × puts it away
//   for good. Its link opens Content → Words on the DLI Basic Course of the language being learned
//   (#/library?show=courses&list=dli:<lang>-basic: pages/library.js picks that list).
// - wordsTip: on Words while the DLI Basic Course is the list shown, how a unit's words are taken. Its × puts it away.
// Both are for those Words shows the DLI decks to (dliwords.js dliWordsFor: a DLI student with the content unlocked, for
// their DLI language, or the admin looking as one), and only while the Basic Course is among them. "Put away" and
// "folded" are kept on this device. Shared by the computer, the phones and the web app.

import { esc, h } from "../app.js";
import { t } from "../i18n.js";
import { icon } from "../icons.js";
import { feature } from "../prototype.js";
import { studyLanguage } from "../languages.js";
import { dliWordsFor } from "../dliwords.js";

const VOCAB_KEY = "tamkeenDliTipVocab"; // "closed": put away for good; "folded": showing its title only
const WORDS_KEY = "tamkeenDliTipWords"; // "closed": put away for good
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage off */ } };

/** The DLI Basic Course's id for `lang` ("ar-basic": tools/dli/anki_decks.py). */
export const basicDeckId = (lang) => `${lang}-basic`;
/** Is `deck` a DLI Basic Course (its chapters are the course's units)? */
export const isBasicDeck = (deck) => !!deck && /^[a-z]{2,3}-basic$/.test(String(deck.id || ""));
/** Where Vocab's link goes: Words, with the Basic Course chosen. */
export const basicCourseHref = (lang) => `#/library?show=courses&list=${encodeURIComponent(`dli:${basicDeckId(lang)}`)}`;

/** The × that puts a tip away. */
const closeButton = () => `<button type="button" class="icon ghost dt-x" title="${esc(t("Don't show this again"))}" aria-label="${esc(t("Don't show this again"))}">${icon("close", 16)}</button>`;

/**
 * Vocab's tip, put first in `el` when it applies (it is filled in once the DLI decks are known, so the page doesn't
 * wait). Returns a cleanup function.
 */
export function vocabTip(el) {
  let alive = true;
  if (!feature("dli_vocab_tip") || read(VOCAB_KEY) === "closed") return () => {};
  const lang = studyLanguage();
  dliWordsFor(lang).then((found) => {
    if (!alive || !el.isConnected || !found || !found.decks.some((d) => d.id === basicDeckId(lang))) return;
    const folded = read(VOCAB_KEY) === "folded";
    const box = h(`<section class="dli-tip dli-tip-vocab${folded ? " folded" : ""}" aria-labelledby="dt-vocab-title">
      <div class="dt-head">
        <button type="button" class="dt-toggle" aria-expanded="${folded ? "false" : "true"}" aria-controls="dt-vocab-body">
          <span class="dt-title" id="dt-vocab-title">${esc(t("Get DLI Units Vocab"))}</span>
          <span class="dt-caret" aria-hidden="true">${icon("chevron", 16)}</span>
        </button>
        ${closeButton()}
      </div>
      <div class="dt-body" id="dt-vocab-body"${folded ? " hidden" : ""}>
        <p>${esc(t("Your DLI Basic Course is in Words, unit by unit. Open the unit you're on and take its words from there."))}</p>
        <a class="dt-link" href="${basicCourseHref(lang)}">${esc(t("Open the DLI Basic Course in Words"))}${icon("chevron", 16)}</a>
      </div>
    </section>`);
    const toggle = box.querySelector(".dt-toggle");
    toggle.onclick = () => {
      const fold = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!fold));
      box.classList.toggle("folded", fold);
      box.querySelector(".dt-body").hidden = fold;
      write(VOCAB_KEY, fold ? "folded" : "open");
    };
    box.querySelector(".dt-x").onclick = () => { write(VOCAB_KEY, "closed"); box.remove(); };
    el.prepend(box);
  });
  return () => { alive = false; };
}

/** Words' tip, for the DLI Basic Course (`deck`), put first in `el`; nothing for another list or once put away. */
export function wordsTip(el, deck) {
  for (const old of el.querySelectorAll(".dli-tip-words")) old.remove();
  if (!feature("dli_vocab_tip") || !isBasicDeck(deck) || read(WORDS_KEY) === "closed") return;
  const box = h(`<section class="dli-tip dli-tip-words" aria-labelledby="dt-words-title">
    <div class="dt-head">
      <h3 class="dt-title" id="dt-words-title">${esc(t("Taking words from a unit"))}</h3>
      ${closeButton()}
    </div>
    <ul class="dt-steps">
      <li>${esc(t("Pick the unit you're on."))}</li>
      <li>${esc(t("Already know a word? Tap Not known to switch it to Known. Tamkeen then treats it as known everywhere."))}</li>
      <li>${esc(t("Or tap Add to put just that word in a folder named after the unit. You can pick that folder in Vocab."))}</li>
    </ul>
    <p class="dt-why">${esc(t("(This keeps you from spending time on words you already know, and from getting the same word twice from other lists.)"))}</p>
  </section>`);
  box.querySelector(".dt-x").onclick = () => { write(WORDS_KEY, "closed"); box.remove(); };
  el.prepend(box);
}
