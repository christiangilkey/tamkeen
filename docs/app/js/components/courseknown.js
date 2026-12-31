// "Known" on a Basics course's words (prototype "course_known"). The owner, 2026-11-28: "There should be a
// check-as-known button on the frequency lists as well, and that should reflect in the progress bar on the section.
// Also maybe put a check-mark box at the top right of each one, which the user can select to complete all of them at
// the same time. But to actually get that, there should be a check on learning: it gives you a pop-up, like a spot
// check, that quizzes the user on the words in it. If not all the words, maybe a random 20 of them, and the user should
// get at least 80% correct to be able to mark all of them as known."
//
// A word marked known goes in the reader's list of words already met (lexicon/seen.js: drawn white, not purple, in
// every text; it travels with the library to the other devices), every word of it for a phrase ("la tienda"). Known
// words count in a unit's progress as words in the cards do. Nothing pays for it: no coins or XP (the owner's rules:
// rewards come from studying, never from fast taps). It is a word known all the same (the owner, 2026-12-01, his pick
// "A"): it counts as known on the Wellspring Glyph (glyph-ui.js) and toward the Glyph colouring (game.js
// countCourseWords), once, as a card of it would.

import { h } from "../app.js";
import { t } from "../i18n.js";
import { langAttrs } from "../languages.js";
import { dictionaries, forgetLexemes, markLexemes, offerDictionaries, removedKeys, seenBeforeKeys, seenKeys } from "../lexicon/seen.js";
import { needsDictionaries } from "../lexicon/words.js";
import { openModal } from "./modal.js";
import { fitQuestion, steady } from "./steady.js";
import { reviewAutoplay } from "../pages/review.js";
import { QUIZ_SECONDS, courseLexemes, doneKey, forgetKeys, knownIn, knownRows, markItems, inTurns, needed, passed, quizFor, readingSteps, toConvert,
  rowKey } from "../courseknowndata.js";

export { PASS_SHARE, QUIZ_SECONDS, QUIZ_SIZE, needed, passed, quizFor } from "../courseknowndata.js";

// A course's words read as dictionary words (courseLexemes, and what earlier versions marked: pastReadings), kept:
// they don't change, and the list is counted again after every tap. By the words' list, the dictionaries, the dialect.
const read = new WeakMap(), NONE = [];
/** Where they are kept: [the Map, the key in it]. */
function placeOf(words, lang, dicts, dialect, size) {
  if (!dicts || !dicts.length) dicts = NONE; // (a language with nothing to download: a new [] each time)
  let byDicts = read.get(words);
  if (!byDicts) read.set(words, (byDicts = new WeakMap()));
  const at = `${lang}|${dialect || ""}|${size}`;
  let mine = byDicts.get(dicts);
  if (!mine) byDicts.set(dicts, (mine = new Map()));
  return [mine, at];
}
/** Without a long stop: the page goes on in between. Asked for twice at a time, they are read once. */
const coming = new WeakMap();
async function readingsOf(words, lang, dicts, dialect, size) {
  const [mine, at] = placeOf(words, lang, dicts, dialect, size);
  if (mine.has(at)) return mine.get(at);
  let now = coming.get(mine); if (!now) coming.set(mine, (now = new Map()));
  if (!now.has(at)) now.set(at, inTurns(readingSteps(words, lang, dicts || NONE, dialect, size)).then((r) => { mine.set(at, r); return r; }).finally(() => now.delete(at)));
  return now.get(at);
}

/** Which of `words` (all of course `id`'s, "ar", "ar-lev": {n, word}) are known, each by its own row mark
 * (courseknowndata.js rowKey): a Set of their numbers. The first time, what earlier versions marked becomes row marks
 * (migrate). `course`: its course.json (dialect, unit size). */
export async function knownOf(words, lang, course = null, id = lang) {
  if (!(words || []).length) return new Set();
  const rowKeys = words.map((w) => rowKey(id, w.n));
  const seen = await seenKeys([...rowKeys, doneKey(id)]);
  const rows = knownRows(words, seen, id);
  const old = await migrate(words, lang, course, id, rows, await removedKeys(rowKeys));
  return old ? new Set([...rows, ...old]) : rows;
}

/** Earlier versions marked a course word known by its dictionary words only: those still showing as known get their
 * row's mark. Every time, not once: the synced "done" (doneKey) was written by copies that ran this before the old
 * marks had reached them (a new address, a sync not finished) and converted nothing, and every other device then
 * skipped it: the owner's ticks were gone (2026-11-30). A row whose mark was taken off since (`removed`: its tombstone)
 * is never ticked again. Null when that can't be told yet (Arabic's dictionaries not downloaded: it waits for them). */
async function migrate(words, lang, course, id, rows, removed) {
  const { lex, past } = await readingsOf(words, lang, (await dictionaries(lang)) || [], course && course.dialect, (course && course.unit) || 50);
  if (!lex) return null;
  const keys = [...lex.flat().map((l) => l.key), ...[...past.values()].flat(2)];
  // (only marks made before the first conversion: since then a word seen in a text is not a Known tick)
  const old = toConvert(knownIn(words, lex, await seenBeforeKeys(keys), past), rows, removed, id);
  if (!old.size) return old;
  const items = [...old].map((n) => ({ key: rowKey(id, n), lemma: String(n), pos: "course", root: "" }));
  await markLexemes([...items, { key: doneKey(id), lemma: "known by row", pos: "course", root: "" }]);
  return old;
}

/** Can words of `lang` be marked known here? Arabic needs its word lists (downloaded once): offered when missing. (Other
 * languages' word-form tables only join a word's forms together: without one each spelling counts on its own.) */
export async function canMark(lang) {
  if (!needsDictionaries(lang) || (await dictionaries(lang)) !== null) return true;
  offerDictionaries(lang, true);
  return false;
}

/** Mark `words` known (`on`) or not known any more. Resolves to false when it couldn't be done (Arabic's word lists
 * not downloaded yet: they are offered). */
export async function setKnown(words, lang, on = true, course = null, id = lang) {
  if (!(words || []).length) return false;
  const dicts = await dictionaries(lang);
  // Each word read on its own (never the unit's words as one text), for the texts; the list reads the rows' marks.
  const lex = courseLexemes(words, lang, dicts, course && course.dialect);
  if (!lex) { offerDictionaries(lang, true); return false; }
  if (on) { await markLexemes(markItems(words, lex, id)); return true; }
  // Not known any more: the row's mark, and its dictionary words unless a row still known has them.
  const all = (course && course.words) || words;
  const { lex: lexAll, past } = await readingsOf(all, lang, dicts || [], course && course.dialect, (course && course.unit) || 50);
  const seen = await seenKeys(all.map((w) => rowKey(id, w.n)));
  await forgetLexemes(forgetKeys(words, all, lexAll, past, seen, id));
  return true;
}

/**
 * The check before a whole unit is marked known, in a box over the page: the word, four meanings, a time bar; at the
 * end the score. Passed (PASS_SHARE): `onPass()` marks the unit; not: the score and "Try again" (another set of its
 * words), and nothing is marked. `unit` {n, words}, `known` a Set of word numbers, `pool` the course's words.
 * `say(w)` says a word as its Word button does (null: the course has no audio): once a question is answered, never
 * while its time runs, and only when the reviewer plays audio by itself (the owner, 2026-11-28, as in the spot check).
 * `title`: the box's title when the unit isn't a Frequency one (a DLI deck's chapter: "Check Unit 1").
 */
export function openUnitCheck({ unit, known, pool, lang, onPass, say = null, title = "" }) {
  let timer = 0;
  const stop = () => { clearInterval(timer); timer = 0; };
  const onKey = (e) => {
    const b = /^[1-4]$/.test(e.key) ? m.body.querySelectorAll(".ck-opt:not(:disabled)")[Number(e.key) - 1] : null;
    if (b) { e.preventDefault(); b.click(); }
  };
  const m = openModal({ title: title || t("Check Frequency {0}", unit.n), cls: "ck-back",
    onClose: () => { stop(); document.removeEventListener("keydown", onKey, true); } });
  document.addEventListener("keydown", onKey, true);
  const attrs = langAttrs(lang);

  function round() {
    const qs = quizFor(unit.words, known, pool);
    if (!qs.length) { m.close(); return; }
    let i = 0, right = 0;
    const ask = () => {
      stop();
      const q = qs[i];
      m.body.replaceChildren(h(`<div class="ck">
        <div class="ck-head"><span class="ck-count" translate="no"></span><span class="ck-left" translate="no"></span></div>
        <div class="ck-bar"><i></i></div>
        <div class="ck-word ar" ${attrs} translate="no"></div>
        <p class="ck-ask">Which meaning is it?</p>
        <div class="ck-options"></div>
        <p class="ck-verdict" role="status" hidden></p>
      </div>`));
      const $ = (s) => m.body.querySelector(s);
      // (the verdict's place is kept from the start: the popup doesn't grow, and its answers don't move, when it shows)
      steady($(".ck-verdict"), [["ok", t("Right!")], ["no", t("Not quite")]]);
      $(".ck-count").textContent = `${i + 1} / ${qs.length}`;
      $(".ck-word").textContent = q.w.word;
      $(".ck-word").classList.toggle("long", [...q.w.word].length > 13); // (smaller, so "desafortunadamente" fits a phone whole)
      const buttons = q.options.map((text, k) => {
        const b = h(`<button type="button" class="ck-opt"><span class="ck-key" translate="no">${k + 1}</span><span class="ck-opt-text" dir="auto" translate="no"></span></button>`);
        b.lastElementChild.textContent = text;
        b.onclick = () => choose(k);
        $(".ck-options").append(b);
        return b;
      });
      // (one layout for every question: the word's place and each meaning's row are one height, and long text steps
      // down a size, so the next question's answers are where this one's were)
      fitQuestion($(".ck-word"), buttons.map((b) => b.lastElementChild));
      const shownAt = performance.now();
      let done = false;
      function choose(k) {
        if (done) return;
        done = true;
        stop();
        const ok = k === q.answer;
        if (ok) right++;
        for (const b of buttons) b.disabled = true;
        buttons[q.answer].classList.add("right");
        if (k !== null && !ok) buttons[k].classList.add("wrong");
        const v = $(".ck-verdict");
        v.hidden = false;
        v.className = `ck-verdict ${ok ? "ok" : "no"}`;
        v.textContent = ok ? t("Right!") : t("Not quite");
        const heard = !!say && reviewAutoplay();
        if (heard) Promise.resolve().then(() => say(q.w)).catch(() => { /* a word that can't be said never stops the check */ });
        setTimeout(() => { if (!m.el.isConnected) return; i++; if (i < qs.length) ask(); else end(); }, heard ? 1500 : ok ? 650 : 1400); // (time to hear it)
      }
      timer = setInterval(() => {
        if (!m.el.isConnected) { stop(); return; }
        const left = QUIZ_SECONDS - (performance.now() - shownAt) / 1000;
        $(".ck-bar i").style.width = `${Math.max(0, left / QUIZ_SECONDS) * 100}%`;
        $(".ck-left").textContent = `${Math.max(0, Math.ceil(left))} s`;
        if (left <= 0) choose(null);
      }, 100);
    };
    const end = () => {
      stop();
      const ok = passed(right, qs.length);
      m.body.replaceChildren(h(`<div class="ck ck-end">
        <p class="ck-score" translate="no"></p>
        <p class="ck-says"></p>
        <div class="confirm-buttons"></div>
      </div>`));
      m.body.querySelector(".ck-score").textContent = t("{0} of {1} right", right, qs.length);
      m.body.querySelector(".ck-says").textContent = ok ? t("Every word in Frequency {0} is now marked as known.", unit.n)
        : t("You need {0} of {1} right to mark this whole Frequency as known. Try again with another set of its words.", needed(qs.length), qs.length);
      const row = m.body.querySelector(".confirm-buttons");
      if (ok) {
        const done = h(`<button type="button" class="primary">Done</button>`);
        done.onclick = () => m.close();
        row.append(done);
        Promise.resolve(onPass && onPass()).catch(() => {});
      } else {
        const close = h(`<button type="button">Close</button>`);
        close.onclick = () => m.close();
        const again = h(`<button type="button" class="primary">Try again</button>`);
        again.onclick = () => round();
        row.append(close, again);
      }
    };
    ask();
  }
  round();
  return m;
}
