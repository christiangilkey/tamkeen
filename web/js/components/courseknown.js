// "Known" on a Basics course's words (prototype "course_known"). The owner, 2026-11-28: "There should be a
// check-as-known button on the frequency lists as well, and that should reflect in the progress bar on the section.
// Also maybe put a check-mark box at the top right of each one, which the user can select to complete all of them at
// the same time. But to actually get that, there should be a check on learning: it gives you a pop-up, like a spot
// check, that quizzes the user on the words in it. If not all the words, maybe a random 20 of them, and the user should
// get at least 80% correct to be able to mark all of them as known."
//
// A word marked known goes in the reader's list of words already met (lexicon/seen.js: drawn white, not purple, in
// every text; it travels with the library to the other devices), every word of it for a phrase ("la tienda"). Known
// words count in a unit's progress as words in the cards do. Nothing pays for it: no coins, XP or game reward (the
// owner's rules: rewards come from studying, never from fast taps).

import { h } from "../app.js";
import { t } from "../i18n.js";
import { langAttrs, wordRanges } from "../languages.js";
import { dictionaries, forgetLexemes, markLexemes, offerDictionaries, seenOf } from "../lexicon/seen.js";
import { lexemesFor, needsDictionaries } from "../lexicon/words.js";
import { openModal } from "./modal.js";
import { reviewAutoplay } from "../pages/review.js";
import { QUIZ_SECONDS, needed, passed, quizFor } from "../courseknowndata.js";

export { PASS_SHARE, QUIZ_SECONDS, QUIZ_SIZE, needed, passed, quizFor } from "../courseknowndata.js";

const tokensOf = (text, lang) => {
  const s = String(text ?? "");
  return wordRanges(s, lang).map(([a, b]) => s.slice(a, b));
};

/** Which of `words` (a course's: {n, word}) are known, every word of each in the seen list: a Set of their numbers. */
export async function knownOf(words, lang) {
  const flat = [], owner = [];
  for (const w of words || []) for (const tk of tokensOf(w.word, lang)) { flat.push(tk); owner.push(w.n); }
  if (!flat.length) return new Set();
  const seen = await seenOf(flat, lang);
  const all = new Set(owner), missing = new Set();
  owner.forEach((n, i) => { if (!seen.has(i)) missing.add(n); });
  return new Set([...all].filter((n) => !missing.has(n)));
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
export async function setKnown(words, lang, on = true) {
  const dicts = await dictionaries(lang);
  const lex = lexemesFor(words.flatMap((w) => tokensOf(w.word, lang)), lang, dicts);
  if (!lex) { offerDictionaries(lang, true); return false; }
  const items = lex.filter((l) => l && l.key);
  if (!items.length) return false;
  if (on) await markLexemes(items); else await forgetLexemes(items);
  return true;
}

/**
 * The check before a whole unit is marked known, in a box over the page: the word, four meanings, a time bar; at the
 * end the score. Passed (PASS_SHARE): `onPass()` marks the unit; not: the score and "Try again" (another set of its
 * words), and nothing is marked. `unit` {n, words}, `known` a Set of word numbers, `pool` the course's words.
 * `say(w)` says a word as its Word button does (null: the course has no audio): once a question is answered, never
 * while its time runs, and only when the reviewer plays audio by itself (the owner, 2026-11-28, as in the spot check).
 */
export function openUnitCheck({ unit, known, pool, lang, onPass, say = null }) {
  let timer = 0;
  const stop = () => { clearInterval(timer); timer = 0; };
  const onKey = (e) => {
    const b = /^[1-4]$/.test(e.key) ? m.body.querySelectorAll(".ck-opt:not(:disabled)")[Number(e.key) - 1] : null;
    if (b) { e.preventDefault(); b.click(); }
  };
  const m = openModal({ title: t("Check Frequency {0}", unit.n), cls: "ck-back",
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
