// Reading checks on screen (prototype reading_checks; the rules: review/readcheck.js).
//
// - readingCard: one check. A card in the reviewer's colours swapped (the page's ink as its fill, the card's white as its
//   text: the reverse in dark mode), so it reads as a different kind of card. On it a sentence with the word underlined,
//   as it stands in running text (no vowel marks in Arabic, Persian and Urdu); the learner says what it means and
//   turns it: the word's meaning, its card's spelling, and the sentence's translation when there is one. "Missed it" or
//   "Got it" changes only the reading score.
// - wearReverse: the reverse look (prototype reverse_look): while a check is up the whole table changes, not only the
//   card, so nobody takes it for a normal card. New colours rise over the moving background and sink away again.
// - readingChecks: what the reviewer asks between cards. Never in a practice round, never docked under a game.
// - openReadingPractice: "Reading practice" on Vocab: a round of the words that need it, about two minutes.
//
// Shared by the desktop app, the phone and the web app.

import { esc, h, toast } from "../app.js";
import { t } from "../i18n.js";
import { detectLanguage, langAttrs } from "../languages.js";
import { feature } from "../prototype.js";
import { icon } from "../icons.js";
import { litTextHtml, stripMarks } from "../cardtext.js";
import { uidOf } from "./deck.js";
import { aiWrites, findSentence } from "./sentencefind.js";
import { PRACTICE_MS, bare, candidates, loadStore, noteAiSentence, noteAnswer, pickCheck, practiceWords,
  readingLevel, saveStore, sentenceFor } from "./readcheck.js";
import { loadPace, noteReading, readingDay, readingPlan, runAfter, savePace, slotNow } from "./readsched.js";

const KEY_GUARD_MS = 250;  // (as the reviewer's: a key held while the card turns must not answer it too)
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// The reverse look's own layer, over the table's moving background and under everything else: a tide of new colour (i)
// and the background's two moving lights again, in the new colours. The table's own background is never touched.
const WASH = '<div class="rv-wash" aria-hidden="true"><i></i><div class="rv-bg"></div></div>';
const WASH_MS = 800;  // (a little longer than it takes to sink away: review.css .rv-wash)

/**
 * Puts the reverse look on the reviewer round `host` and returns what takes it off again. The layer is there only while
 * it is needed, so a normal card's table is exactly what it always was. Nothing at all while the prototype is off, or in
 * a round that wears the look from start to end (Reading practice).
 */
function wearReverse(host) {
  const room = host.closest(".rv");
  if (!feature("reverse_look") || !room || room.classList.contains("rv-reverse")) return () => {};
  let wash = room.querySelector(".rv-wash");
  if (!wash) {
    wash = h(WASH);
    room.querySelector(".rv-bg").after(wash);
    wash.getBoundingClientRect();  // (drawn once out of sight, so it rises instead of just being there)
  }
  room.classList.add("rv-reverse");
  return () => {
    room.classList.remove("rv-reverse");
    setTimeout(() => { if (!room.classList.contains("rv-reverse")) wash.remove(); }, WASH_MS);
  };
}

/** The reading record's say in which word is checked (prototype reading_schedule); null while it is off. */
const planNow = () => (feature("reading_schedule") ? readingPlan(readingDay()) : null);
/** A check answered: the word's reading score, and its reading record (prototype reading_schedule). Never its card's. */
function keepAnswer(store, uid, right) {
  noteAnswer(store, uid, right);
  if (feature("reading_schedule")) noteReading(store, uid, right);
  saveStore(store);
}

/** The language a card's text is in. */
const langOf = (v) => v.language || detectLanguage(v.sentence || v.text);

/**
 * One reading check of card `word`, drawn into `host` (the reviewer's card place) with its buttons in `actions`.
 * Returns {done, cancel}: `done` resolves to true (got it), false (missed it) or null (cancelled: the reviewer closed).
 * The keys while it is up: Space or Enter turns it, then 1 / ← missed and 2 / → got it (as the reviewer's).
 */
export function readingCard({ host, actions, word, check }) {
  const lang = langOf(word);
  const attrs = langAttrs(lang);
  const shown = (a, b) => bare(check.text.slice(a, b), lang);
  const sentence = litTextHtml(check.text, check.marks, esc, { shown });
  const reverse = feature("reverse_look");
  const el = h(`<div class="rc-card" role="group" aria-label="${esc(t("Reading check"))}">
    <div class="rc-face">
      <span class="rc-kind">${reverse ? icon("swap", 16) : ""}${esc(t("Reading check"))}</span>
      <p class="rc-sentence" ${attrs}>${sentence}</p>
      <p class="rc-ask">${esc(t("What does the underlined word mean?"))}</p>
      <div class="rc-back" hidden>
        <div class="rc-meaning" dir="auto"></div>
        <div class="rc-word" ${attrs}></div>
        <p class="rc-tr" dir="auto" hidden></p>
      </div>
    </div>
  </div>`);
  el.querySelector(".rc-meaning").textContent = stripMarks(word.meaning || "").trim();
  el.querySelector(".rc-word").textContent = String(word.text || "");
  const tr = el.querySelector(".rc-tr");
  tr.textContent = stripMarks(check.translation || "").trim();
  tr.hidden = !tr.textContent;
  const takeOff = wearReverse(host);
  host.append(el);
  // (the reverse look comes in turning over, as a card's other side does)
  const from = reverse ? "perspective(1200px) rotateY(-70deg)" : "translateY(12px)";
  el.animate && !calm() && el.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: "none" }], { duration: reverse ? 280 : 200, easing: "ease-out" });

  let flipped = false, flippedAt = 0, over = false;
  let finish;
  const done = new Promise((resolve) => { finish = resolve; });
  const end = (result) => {
    if (over) return;
    over = true;
    document.removeEventListener("keydown", onKey, true);
    el.remove();
    takeOff();
    actions.innerHTML = "";
    finish(result);
  };
  const front = () => {
    actions.innerHTML = `<button type="button" class="rv-show"><span>${esc(t("Show the meaning"))} <kbd>Space</kbd></span></button>`;
    actions.querySelector(".rv-show").onclick = flip;
  };
  function flip() {
    if (flipped || over) return;
    flipped = true;
    flippedAt = Date.now();
    el.querySelector(".rc-ask").hidden = true;
    el.querySelector(".rc-back").hidden = false;
    el.classList.add("rc-flipped");
    if (el.animate && !calm()) el.animate([{ transform: "rotateY(-8deg)", opacity: 0.6 }, { transform: "none", opacity: 1 }], { duration: 180, easing: "ease-out" });
    actions.innerHTML = `
      <button type="button" class="rv-no"><span>${esc(t("Missed it"))}</span><small><kbd>1</kbd></small></button>
      <button type="button" class="rv-yes"><span>${esc(t("Knew it"))}</span><small><kbd>2</kbd></small></button>`;
    actions.querySelector(".rv-no").onclick = () => end(false);
    actions.querySelector(".rv-yes").onclick = () => end(true);
  }
  el.addEventListener("click", () => { if (!flipped) flip(); });
  function onKey(e) {
    if (over || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape" || e.key === "Tab") return;  // (Esc: the reviewer's own, which closes it and this with it)
    if (e.target && e.target.closest && e.target.closest("input, textarea, select")) return;
    const key = (e.key || "").length === 1 ? e.key.toLowerCase() : e.key;
    const settled = flipped && Date.now() - flippedAt > KEY_GUARD_MS;
    if (key === " " || key === "Enter") {
      if (key === "Enter" && e.target.closest && e.target.closest("button, a")) return;
      if (!flipped) flip(); else if (settled && !e.repeat) end(true);
    } else if (key === "1" || key === "ArrowLeft") { if (settled) end(false); }
    else if (key === "2" || key === "ArrowRight") { if (settled) end(true); else if (!flipped) flip(); }
    e.preventDefault();
    e.stopPropagation();  // (the reviewer's keys wait: its card isn't on the table)
  }
  document.addEventListener("keydown", onKey, true);
  front();
  return { done, cancel: () => end(null) };
}

/**
 * What the reviewer asks between its cards: `answered()` after each real answer; `due(left)` when a check should come
 * now (the setting's number of cards since the last one, or readsched.js slotNow's say, and a word to check; `left`:
 * the cards still to come); `turn({wrap, card, actions})` plays one in the card's place and resolves when it is
 * answered; `cancel()` when the reviewer closes. `words`: every card of the language; `cards`: their memory states
 * (deck.js states), which a check never changes.
 */
export function readingChecks({ words, cards }) {
  const gaps = feature("reading_gap"), short = feature("reading_short");
  const pace = loadPace();
  let since = gaps ? pace.since : 0;  // (prototype reading_gap: counted across sessions)
  let answered = 0, shown = false, next = null, why = "", playing = null;
  const checked = new Set();  // (a word is checked once a session)
  const store = loadStore();
  const keepPace = () => { if (gaps || short) savePace(pace); };
  prefetch(words, cards, store);
  return {
    answered() {
      since++;
      answered++;
      if (gaps) { pace.since = since; keepPace(); }
    },
    due(left = 0) {
      if (!feature("reading_checks")) return false;
      why = slotNow({ raw: readingLevel(), since, answered, left, shown, pace, today: readingDay(), gaps, short });
      if (!why) return false;
      next = pickCheck({ words, cards, store, skip: checked, plan: planNow() });
      return Boolean(next);
    },
    async turn({ wrap, card, actions }) {
      const pick = next;
      next = null;
      if (!pick) return;
      const check = sentenceFor(pick.word, store.words[uidOf(pick.word)]);
      if (!check) return;
      since = 0;
      shown = true;
      if (gaps) pace.since = 0;
      if (why === "short") pace.short = readingDay();
      keepPace();
      checked.add(uidOf(pick.word));
      card.style.display = "none";
      try {
        playing = readingCard({ host: wrap, actions, word: pick.word, check });
        const right = await playing.done;
        if (right !== null) {
          keepAnswer(store, uidOf(pick.word), right);
          if (gaps) { pace.run = runAfter(pace.run, right); keepPace(); }
        }
      } finally {
        playing = null;
        card.style.display = "";
      }
    },
    cancel() { if (playing) playing.cancel(); },
  };
}

/** With the learner's AI writing sentences: one asked for now for the next two words that would be checked but have no
 * sentence yet, kept for next time (only when nothing better turns up: readcheck.js noteAiSentence). Quiet on failure. */
function prefetch(words, cards, store) {
  if (!feature("reading_checks") || !aiWrites()) return;
  const want = candidates({ words, cards, store, withoutSentence: true, plan: planNow() })
    .filter(({ word }) => !sentenceFor(word, store.words[uidOf(word)])).slice(0, 2);
  for (const { word } of want) {
    findSentence(word, langOf(word), { way: "ai" }).then((got) => {
      if (!got || !got.sentence) return;
      const now = loadStore();  // (the latest: a check may have been answered meanwhile)
      noteAiSentence(now, uidOf(word), got.sentence, got.translation || "");
      if (!sentenceFor(word, now.words[uidOf(word)])) return;  // (the AI changed the word's form: no use)
      saveStore(now);
      Object.assign(store.words, { [uidOf(word)]: now.words[uidOf(word)] });
    }).catch(() => { /* no sentence this time */ });
  }
}

/** How many of `words` need reading practice (with a sentence to practise in). */
export function practiceCount(words) {
  return feature("reading_checks") ? practiceWords(words, loadStore()).length : 0;
}

/**
 * "Reading practice" (Vocab): the words that need it, each in its sentence, over the whole screen in the reviewer's
 * look, until they are done or about two minutes have passed. A word missed comes back once at the end, time allowing.
 * Only the reading score changes. `onClose()` when it is put away.
 */
export function openReadingPractice({ words, onClose = () => {} }) {
  if (!feature("reading_checks") || document.querySelector(".rv")) return null;
  const store = loadStore();
  const list = practiceWords(words, store);
  if (!list.length) { toast(t("No words need reading practice")); return null; }
  const reverse = feature("reverse_look");  // (every card here goes the other way: the look stays on throughout)
  const el = h(`<div class="rv rc-practice${reverse ? " rv-reverse" : ""}" role="dialog" aria-modal="true" aria-label="${esc(t("Reading practice"))}">
    <div class="rv-bg"></div>${reverse ? WASH : ""}
    <header class="rv-top">
      <button type="button" class="rv-x" title="${esc(t("Close"))}" aria-label="${esc(t("Close"))}">${icon("close", 22)}</button>
      <div class="rv-progress" role="progressbar" aria-label="${esc(t("Reading practice"))}"><i></i></div>
      <span class="rv-left" translate="no"></span>
    </header>
    <main class="rv-stage"><div class="rv-wrap"></div><div class="rv-panel" hidden></div></main>
    <footer class="rv-actions"></footer>
  </div>`);
  const $ = (s) => el.querySelector(s);
  const wrap = $(".rv-wrap"), actions = $(".rv-actions"), panel = $(".rv-panel");
  const todo = [...list];
  const again = new Set();
  const started = Date.now();
  let right = 0, total = 0, card = null, closed = false;
  const bar = () => {
    $(".rv-progress i").style.width = `${(total / (total + todo.length || 1)) * 100}%`;
    $(".rv-left").textContent = todo.length ? t("{0} left", todo.length) : "";
  };
  async function run() {
    while (!closed && todo.length && (total === 0 || Date.now() - started < PRACTICE_MS)) {
      bar();
      const word = todo.shift();
      const check = sentenceFor(word, store.words[uidOf(word)]);
      if (!check) continue;
      card = readingCard({ host: wrap, actions, word, check });
      const got = await card.done;
      card = null;
      if (got === null || closed) return;
      total++;
      if (got) right++;
      keepAnswer(store, uidOf(word), got);
      if (!got && !again.has(uidOf(word))) { again.add(uidOf(word)); todo.push(word); }
    }
    if (closed) return;
    todo.length = 0;
    bar();
    wrap.hidden = true;
    panel.hidden = false;
    panel.innerHTML = `<div class="rc-done">
      <h2>${esc(t("Reading practice done"))}</h2>
      <p>${esc(t("{0} of {1} recognised", right, total))}</p>
      <p class="rc-done-note">${esc(t("None of this changes when your cards are due."))}</p>
    </div>`;
    actions.innerHTML = `<button type="button" class="rv-show"><span>${esc(t("Done"))}</span></button>`;
    actions.querySelector(".rv-show").onclick = () => close();
    actions.querySelector(".rv-show").focus();
  }
  let inHistory = false;
  function close(byHistory = false) {
    if (closed) return;
    closed = true;
    if (card) card.cancel();
    document.removeEventListener("keydown", onEsc);
    window.removeEventListener("popstate", onPop);
    document.body.classList.remove("rv-open");
    el.remove();
    if (inHistory && !byHistory) history.back();
    onClose();
  }
  const onPop = () => close(true);
  const onEsc = (e) => { if (e.key === "Escape") { e.preventDefault(); close(); } };
  try { history.pushState({ tamkeenReading: true }, ""); inHistory = true; } catch { /* no history here */ }
  window.addEventListener("popstate", onPop);
  document.addEventListener("keydown", onEsc);
  $(".rv-x").onclick = () => close();
  document.body.append(el);
  document.body.classList.add("rv-open");
  el.tabIndex = -1;
  el.focus({ preventScroll: true });
  run();
  return { close: () => close() };
}
