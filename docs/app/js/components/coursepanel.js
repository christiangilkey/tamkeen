// Content's "Words" (pages/library.js; it was the Frequency words tab of Basics until 2026-11-28): the basics course of the language being learned (coursedata.js says
// what a course is). Every version has it.
//
//   - The course: how many of its 1000 words are in the learner's cards (a bar), "Continue" to the
//     first unit not finished, and the 20 units as tiles (50 words each; units still being made say so).
//   - A unit: its 50 words, each with its meaning, its everyday sentence and translation, Word and
//     Sentence to hear them, and "Add" to put it in the learner's cards; "Add all" for the unit.
//     "Type what you hear" (components/dictation.js) plays the unit's words or sentences one at a time, unseen, to be typed.
// An added word is an ordinary card (POST /vocab/batch, in a folder named after the course, e.g.
// "Arabic basics") with the course's audio kept as its voice (saveVoice, the road a card voice takes),
// so it is reviewed, synced, played and put in an Anki export like any other card. The audio comes one pack per
// unit (coursepacks.js: fetched once when the unit opens, kept on the phones and the web app). Each word added earns
// a little XP in the creature game ("basics" in game/rules.js: the same for "Add all" as one by one, up
// to a daily cap).

import { api, esc, h, platform, saveVoice, toast } from "../app.js";
import { icon } from "../icons.js";
import { langAttrs, langInfo, studyLanguage } from "../languages.js";
import { knowSome } from "./knowsome.js";
import { markedSentenceHtml } from "../cardtext.js";
import { cardOf, courseIdOf, courseTitles, courseUrl, markUpdates, markedHtml, progress, unitsOf } from "../coursedata.js";
import { courseTitle, courseVariety } from "../coursenames.js";
import { courseWords, tappable } from "./coursewords.js";
import { clipOf, packStore } from "../coursepacks.js";
import { dictationOn, dictationPanel } from "./dictation.js";
import { appSound } from "../appvolume.js";
import { sayText } from "../saytext.js";
import { feature } from "../prototype.js";
import { t } from "../i18n.js";
import { canMark, knownOf, openUnitCheck, setKnown } from "./courseknown.js";

const url = (name) => courseUrl(name, { platform, host: typeof location !== "undefined" ? location.hostname : "" });
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage off */ } };
// A word with its own audio (every word, except in a course built without any: build_course.py --voice none):
// its clip in the unit's pack, or its own file in a course from before the packs (coursepacks.js clipOf).
const hasAudio = (w) => !!clipOf(w);
/** What a word's Add button says, as markup: "Add", "Adding…" and "In my cards" all lie in it, one of them seen
 * (app.css .cw-add), so the button is one width whatever it says and its row of buttons never wraps differently after
 * a tap (the owner, 2026-12-01: "Fix all issues like this where things shift when selecting a response"). */
const addWords = (state) => [["add", `${icon("plus", 15)} ${esc(t("Add"))}`], ["adding", esc(t("Adding…"))], ["done", `${icon("check", 15)} ${esc(t("In my cards"))}`]]
  .map(([id, html]) => (id === state ? `<span>${html}</span>` : `<span class="cw-add-room" aria-hidden="true">${html}</span>`)).join("");
// A word written before its audio is made (Frequency words 1001-3000, built with build_course.py --no-new-audio) in a
// course that has a voice: the app's own voice says it meanwhile (saytext.js sayText). A course with no voice at all
// (Moroccan) has no buttons.
const sayable = (w, course) => hasAudio(w) || !!(course && course.voice);
// The units' audio packs, downloaded once (the computer's server keeps them itself: app/course.py). Made on
// first use: this file is loaded while app.js (and its `platform`) is still loading.
let store = null;
const packs = () => (store ||= packStore({ keep: platform !== "desktop" }));

/** The courses there are ({courses: {"ar": {...}, "ar-lev": {...}}}), or null when they can't be reached. */
export async function courseIndex() {
  try {
    const r = await fetch(url("index.json"), { cache: "no-cache" });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

/** Is there a basics course for `lang`? */
export async function hasCourse(lang) {
  const index = await courseIndex();
  return !!(index && index.courses && index.courses[lang]);
}

/**
 * Draw the basics course of `lang` into `box`: the language's own, or the one named by `course` (an Arabic
 * dialect's, "ar-lev"). `onCards` runs after words were added (the page reloads its list and the Review
 * counts). `openNext`: open on the next unit to learn (the Review banner's "Find words": #/library?show=courses&unit=next).
 * Returns a function that tidies up (stops the audio).
 */
export function coursePanel(box, lang, { onCards = () => {}, course: courseId = "", openNext = false, source = null } = {}) {
  const id = courseId || lang; // the course's folder ("ar", "ar-lev"), or a DLI deck's id ("dli_ar_icpt")
  // `source`: a list that isn't a Frequency course, drawn the same way (prototype "dli_words": a DLI deck, dliwords.js
  // deckSource): its words, their audio, the cards they become and the folder each goes in come from it.
  const dli = !!source;
  const player = appSound(new Audio());
  let stopAt = Infinity;
  player.addEventListener("timeupdate", () => { if (player.currentTime >= stopAt) player.pause(); });
  let closeDict = null; // "Type what you hear", while it is open in a unit
  let course = null, cards = [], prog = null;
  // "Known" (prototype "course_known": courseknown.js): the course's words marked known, by number; they count in a
  // unit's progress as words in the cards do.
  let known = new Set();
  const knownOn = () => feature("course_known");
  /** A unit's words done: in the cards, or (with "Known") marked known. */
  const doneIn = (u) => u.words.filter((w) => prog.have.has(w.n) || known.has(w.n)).length;
  async function refreshKnown() {
    if (!course) return;
    if (knownOn()) {
      try { known = await knownOf(course.words || [], lang, course, courseIdOf(course)); } catch { /* as it was */ }
      // (a DLI deck's word is known too when the same Frequency word is: dliwords.js)
      if (dli) { try { for (const n of await source.knownAlso(course)) known.add(n); } catch { /* as it was */ } }
      if (repaint) repaint();
    }
    countWords();
  }
  /** The course's words in the cards and ticked Known, counted toward the creature's Glyph colouring, each once (the
   * owner, 2026-12-01: Known words count; game.js countCourseWords). Nothing when the game is off. */
  async function countWords() {
    if (!course || dli) return; // (a DLI deck's words count through the Frequency words they share: dliwords.js onKnown)
    try {
      const { countCourseWords } = await import("../game/game.js");
      countCourseWords(cards, knownOn() ? { [course.title]: [...known] } : {});
    } catch { /* no game here */ }
  }
  let unitsAt = null; // where the list of units was scrolled to when a unit opened: back comes to the same place
  const scroller = () => box.closest("#view");
  let underBar = null; // keeps a unit's bar just under the library's own sticky bar, whose height changes with the screen
  function stickUnder() {
    const lb = (box.closest(".library") || document).querySelector(".lib-bar");
    const set = () => {
      const on = lb && lb.offsetParent !== null;
      box.style.setProperty("--cu-top", on ? `${Math.max(0, lb.offsetHeight + (parseFloat(getComputedStyle(lb).top) || 0))}px` : "0px");
    };
    set();
    if (lb && !underBar && typeof ResizeObserver !== "undefined") { underBar = new ResizeObserver(set); underBar.observe(lb); }
  }
  const attrs = langAttrs(lang);
  const name = (langInfo(lang) || {}).name || lang;
  // Every word of a sentence can be tapped: it is said, its meaning shows, and it can be saved as a card
  // (coursewords.js). A saved word that is one of the course's shows as in the cards at once.
  let repaint = null;
  const stopWords = courseWords(box, { dialect: id.includes("-") ? id.split("-")[1] : "",
    onSaved: () => { refreshCards().then(() => { if (repaint) repaint(); onCards(); }); } });

  async function load() {
    box.innerHTML = `<div class="course-note muted">Loading…</div>`;
    try {
      if (dli) course = await source.load();
      else {
        const r = await fetch(url(`${id}/course.json`), { cache: "no-cache" });
        if (!r.ok) throw new Error(r.status === 404 ? "none" : "unreachable");
        course = await r.json();
        packs().tidy(course, audioUrl).catch(() => {}); // (packs kept from before the course was rebuilt)
      }
    } catch (e) {
      box.innerHTML = `<div class="course-note"></div>`;
      box.firstChild.textContent = dli ? t("The DLI decks couldn't be opened. Check your connection and try again.") : e.message === "none"
        ? `A word list for ${name} is on its way. Until then, add words with “Add words” on the Vocab page.`
        : "This couldn't be loaded. Check your connection and try again.";
      return;
    }
    await refreshCards();
    upgradeCards(); // (in the background: nothing on screen depends on it)
    const knownReady = refreshKnown(); // (in the background too: the screen is painted again once the known words are counted)
    if (openNext) { // the next unit to learn, as "Continue" picks it
      if (knownOn()) await knownReady;
      const units = unitsOf(course);
      const next = knownOn() ? prog.units.find((u) => u.ready && doneIn(units.find((x) => x.n === u.n) || { words: [] }) < u.count) : prog.next;
      if (next) { drawUnit(next.n); return; }
    }
    const open = Number(lsGet(`course:${id}:unit`)) || 0;
    if (open && unitsOf(course).some((u) => u.n === open && u.ready)) drawUnit(open);
    else drawCourse();
  }

  /** Cards added from the course before its sentences were marked get the marks, so they light up the
   * right place too (coursedata.js markUpdates: never a sentence the learner changed). */
  async function upgradeCards() {
    for (const u of markUpdates(course, cards)) {
      try { await api(`/vocab/${u.id}`, { method: "PATCH", body: { sentence: u.sentence, sentence_if: u.sentence_if } }); } catch { /* next time */ }
    }
  }

  /** The address of a file of this course ("audio/u01-….pack"). */
  function audioUrl(file) { return url(`${courseIdOf(course)}/${file}`); }

  async function refreshCards() {
    try { cards = await api("/vocab"); } catch { cards = []; }
    prog = progress(course, cards);
  }

  // ----- the course -----
  /** The list of units; `from`: the unit just left, whose place in the list comes back (where it was scrolled to, or
   * its tile in the middle when the unit was the first thing shown). */
  function drawCourse(from = 0) {
    lsSet(`course:${id}:unit`, "");
    const inCards = prog.have.size;
    const pct = Math.round((inCards / prog.planned) * 100);
    const allUnits = unitsOf(course);
    const counted = (u) => (knownOn() ? doneIn(allUnits.find((x) => x.n === u.n) || { words: [] }) : u.have);
    const next = knownOn() ? prog.units.find((u) => u.ready && counted(u) < u.count) || null : prog.next;
    box.innerHTML = "";
    const head = h(`<section class="course-head">
      <div class="ch-title"><h2 translate="no"></h2><span class="ch-sub"><span class="ch-variety" translate="no"></span><span>${dli
        ? esc(t("{0} words in {1} chapters", prog.planned.toLocaleString(), prog.units.length))
        : course.dialect
        ? `The ${prog.planned} most common words that aren't Standard Arabic, 50 at a time`
        : `The ${prog.planned} most common words, 50 at a time`}</span></span></div>
      <div class="ch-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${prog.planned}" aria-valuenow="${inCards}"><span style="width:${Math.max(pct, inCards ? 1 : 0)}%"></span></div>
      <div class="ch-stats">${inCards} of ${prog.planned} words in your cards</div>
      ${next ? `<button type="button" class="primary ch-go">${icon("play", 16)} <span>${esc(dli ? t("Continue: {0}", unitName(next)) : t("Continue: Frequency {0}", next.n))}</span></button>` : ""}
    </section>`);
    head.querySelector("h2").textContent = courseTitle(course.title); // (in the app's language: coursenames.js)
    if (dli) head.querySelector("h2").textContent = course.title; // (a DLI deck's own name, as DLI calls it)
    head.querySelector(".ch-variety").textContent = course.variety ? `${courseVariety(course.variety)} · ` : "";
    if (next) head.querySelector(".ch-go").onclick = () => drawUnit(next.n);
    // (the quick first run: "Already know some?" lives here instead of in the first run: knowsome.js)
    const some = inCards < 50 ? knowSome(studyLanguage()) : null;
    if (some && !dli) head.append(some);
    // (prototype "dli_cleanup": where a deck's words go, now that the old whole-deck folders are gone: dlicleanup.js)
    if (dli && feature("dli_cleanup")) {
      const note = h(`<p class="small muted ch-note"></p>`);
      note.textContent = t("Words you add go into a folder made for their chapter, named after it.");
      head.append(note);
      import("../dlicleanup.js").then(({ canUndo, undo }) => {
        if (!canUndo() || !note.isConnected) return;
        const back = h(`<button type="button" class="link ch-undo"></button>`);
        back.textContent = t("Bring back the old DLI folders");
        back.onclick = async () => { back.disabled = true; if (await undo()) back.remove(); else back.disabled = false; };
        note.after(back);
      }).catch(() => {});
    }
    box.append(head);
    const grid = h(`<div class="course-units"></div>`);
    for (const u of prog.units) {
      const have = counted(u);
      const done = u.ready && have === u.count;
      const allCards = u.have === u.count;
      const tile = h(`<button type="button" class="cu-tile${u.ready ? "" : " soon"}${done ? " done" : have ? " started" : ""}" ${u.ready ? "" : "disabled"}>
        <span class="cu-kind">${esc(t("Frequency"))}</span>
        <span class="cu-n">${u.n}</span>
        <span class="cu-range">Words ${u.from}–${u.to}</span>
        <span class="cu-state">${!u.ready ? "Coming soon" : done ? (allCards ? `${icon("check", 14)} ${esc(t("All in your cards"))}` : `${icon("check", 14)} ${t("Done")}`) : `${have} of ${u.count}`}</span>
        <span class="cu-meter"><span style="width:${u.count ? Math.round((have / u.count) * 100) : 0}%"></span></span>
      </button>`);
      if (dli) { // (a DLI chapter: "Chapter 3 · Unit 3", by the name DLI gives it; the Frequency line above stays as it is, for the translations)
        tile.querySelector(".cu-kind").textContent = t("Chapter");
        // ("Military & security · Level 1–1+": the topic, then the level on a line of its own)
        const [topic, ...rest] = unitName(u).split(" · ");
        const range = tile.querySelector(".cu-range");
        range.textContent = topic;
        range.setAttribute("translate", "no");
        if (rest.length) range.after(Object.assign(h(`<span class="cu-level" translate="no"></span>`), { textContent: rest.join(" · ") }));
      }
      if (u.ready) tile.onclick = () => drawUnit(u.n);
      if (!knownOn() || !u.ready) { grid.append(tile); continue; }
      // The whole unit known at once, after a check on its words (courseknown.js openUnitCheck): the box in its corner.
      const unit = allUnits.find((x) => x.n === u.n);
      const all = unit.words.every((w) => known.has(w.n));
      const cell = h(`<div class="cu-cell"></div>`);
      const box2 = h(`<button type="button" class="cu-check${all ? " on" : ""}" role="checkbox" aria-checked="${all}">${icon("check", 16)}</button>`);
      box2.title = all ? t("Every word of Frequency {0} is known", u.n) : t("Mark every word of Frequency {0} as known", u.n);
      if (dli) box2.title = all ? t("Every word of {0} is known", unitName(u)) : t("Mark every word of {0} as known", unitName(u));
      box2.setAttribute("aria-label", box2.title);
      box2.onclick = async () => {
        if (all || !(await canMark(lang))) return;
        openUnitCheck({ unit, known, pool: course.words || [], lang, say: (w) => (sayable(w, course) ? play(w, "word") : null), onPass: async () => {
          await setKnown(unit.words.filter((w) => !known.has(w.n)), lang, true, course, courseIdOf(course));
          if (dli) await source.onKnown(unit.words, true).catch(() => {}); // (the same Frequency words too: dliwords.js)
          await refreshKnown();
          if (box.querySelector(".course-units")) drawCourse();
        }, title: dli ? t("Check {0}", unitName(u)) : "" });
      };
      cell.append(tile, box2);
      grid.append(cell);
    }
    repaint = () => { if (grid.isConnected) drawCourse(); };
    box.append(grid);
    const s = scroller();
    if (from && s) {
      if (unitsAt !== null) s.scrollTop = unitsAt;
      else grid.children[from - 1]?.scrollIntoView({ block: "center" });
    }
    unitsAt = null;
    box.append(h(dli
      ? `<p class="small muted course-credit">The audio is a computer voice. Words of a chapter not voiced yet are read by this device's voice.</p>`
      : course.voice
      ? `<p class="small muted course-credit">The audio is a computer voice (${esc(course.voice.name || "text to speech")}).
      Meanings and translations are in English for now.</p>`
      // (a course without audio: no voice said it well enough, as for Moroccan)
      : `<p class="small muted course-credit">These words have no audio: no computer voice says them well enough yet.
      Meanings and translations are in English for now.</p>`));
  }

  // ----- a unit -----
  function drawUnit(n) {
    const unit = unitsOf(course).find((u) => u.n === n);
    if (!unit) return drawCourse();
    lsSet(`course:${id}:unit`, String(n));
    const missing = () => unit.words.filter((w) => !prog.have.has(w.n));
    const s = scroller();
    if (s && box.querySelector(".course-units")) unitsAt = s.scrollTop;
    box.innerHTML = "";
    // The way back to the units stays at the top of the screen however far down the unit is scrolled (the owner,
    // 2026-11-28: "there should be an easy back button at all times, which will bring you back to the frequency lists").
    const bar = h(`<div class="cu-bar">
      <button type="button" class="ghost cu-back">${icon("chevronLeft", 18)} <span>All Frequencies</span></button>
      <h2>Frequency ${n}</h2>
    </div>`);
    const head = h(`<div class="cu-head">
      <span class="muted cu-count"></span>
      <button type="button" class="ghost cu-dict-btn" aria-pressed="false" title="Type what you hear: these words or their sentences, one at a time">${icon("keyboard", 16)} Type what you hear</button>
      <button type="button" class="primary cu-addall"></button>
    </div>`);
    if (dli) { // (a DLI deck: its chapters, by the names DLI gives them)
      bar.querySelector(".cu-back span").textContent = t("All chapters");
      bar.querySelector("h2").textContent = unitName(unit);
      bar.querySelector("h2").setAttribute("translate", "no");
    }
    bar.querySelector(".cu-back").onclick = () => { if (closeDict) closeDict(); player.pause(); drawCourse(n); };
    const addAll = head.querySelector(".cu-addall");
    const paintHead = () => {
      const left = missing().length;
      // In the app's language, through t(): a line mixing English with an already translated piece ("· 3 known") can't
      // be matched as a whole by the page's translator, so it stayed English in Arabic (the owner's screenshot, 2026-11-30).
      head.querySelector(".cu-count").textContent = t("Words {0}–{1} · {2} of {3} in your cards", unit.from, unit.to,
        unit.words.length - left, unit.words.length)
        + (knownOn() ? ` · ${t("{0} known", unit.words.filter((w) => known.has(w.n)).length)}` : "");
      if (dli) { // (a DLI chapter's words aren't numbered in a run)
        head.querySelector(".cu-count").textContent = t("{0} of {1} in your cards", unit.words.length - left, unit.words.length)
          + (knownOn() ? ` · ${t("{0} known", unit.words.filter((w) => known.has(w.n)).length)}` : "");
      }
      addAll.hidden = !left;
      addAll.textContent = left === unit.words.length ? `Add all ${left} to my cards` : `Add the other ${left}`;
    };
    paintHead();
    box.append(bar, head);
    stickUnder();
    if (s && box.getBoundingClientRect().top < s.getBoundingClientRect().top) box.scrollIntoView({ block: "start" }); // (the unit from its start)
    const list = h(`<ol class="cu-words"></ol>`);
    const rows = new Map();
    for (const w of unit.words) {
      const sentence = markedSentenceHtml(w.sentence, w.word, esc); // the word where the sentence's ⟦ ⟧ marks say
      const row = h(`<li class="cw">
        <div class="cw-top"><span class="cw-n">${w.n}</span><span class="cw-word ar" ${attrs} translate="no"></span><span class="cw-meaning" translate="no"></span></div>
        ${w.note ? `<div class="cw-note small muted" translate="no"></div>` : ""}
        <div class="cw-sent ar" ${attrs} translate="no">${sentence}</div>
        <div class="cw-trans" translate="no">${markedHtml(w.translation, esc)}</div>
        <div class="cw-actions">
          ${sayable(w, course) ? `<button type="button" class="ghost cw-play" data-part="word">${icon("sound", 15)} Word</button>
          <button type="button" class="ghost cw-play" data-part="sentence">${icon("sound", 15)} Sentence</button>` : ""}
          ${knownOn() ? `<button type="button" class="cw-known"><span class="cw-known-yes">${icon("check", 15)} <span>Known</span></span><span class="cw-known-no">${icon("ring", 15)} <span>Not known</span></span></button>` : ""}
          <span class="spacer"></span>
          <button type="button" class="cw-add"></button>
        </div>
      </li>`);
      row.querySelector(".cw-word").textContent = w.word;
      row.querySelector(".cw-meaning").textContent = w.meaning;
      if (w.note) row.querySelector(".cw-note").textContent = w.note; // (a dialect word that looks like a Standard one)
      tappable(row.querySelector(".cw-sent"), lang, { tr: String(w.translation || "").replace(/[⟦⟧]/g, ""), source: course.title,
        folder: dli ? source.folderName(unit) : "" }); // (a word saved from a DLI deck's sentence goes in the chapter's folder too)
      for (const b of row.querySelectorAll(".cw-play")) b.onclick = () => play(w, b.dataset.part);
      row.querySelector(".cw-add").onclick = (e) => add([w], e.currentTarget);
      const kb = row.querySelector(".cw-known");
      if (kb) kb.onclick = async () => { // (marked again: no longer known)
        if (kb.disabled || !(await canMark(lang))) return;
        kb.disabled = true;
        try {
          await setKnown([w], lang, !known.has(w.n), course, courseIdOf(course));
          if (dli) await source.onKnown([w], !known.has(w.n)).catch(() => {}); // (the same Frequency word too: dliwords.js)
          await refreshKnown();
        } finally { kb.disabled = false; }
      };
      rows.set(w.n, row);
      list.append(row);
    }
    const paintRows = () => {
      for (const [num, row] of rows) {
        const inCards = prog.have.has(num);
        row.classList.toggle("in", inCards);
        const b = row.querySelector(".cw-add");
        b.disabled = inCards;
        b.className = inCards ? "cw-add done" : "cw-add";
        b.innerHTML = addWords(inCards ? "done" : "add"); // (t(): the words on their own, beside the icon)
        const kb = row.querySelector(".cw-known");
        // (the owner, 2026-11-29: "have it say known. And the one that's not known, have it actually say not known"; the
        // label says the state and what a tap does, so it carries no aria-pressed as well)
        if (kb) {
          const on = known.has(num);
          kb.classList.toggle("on", on);
          kb.setAttribute("aria-label", on ? t("Known, tap to mark as not known") : t("Not known, tap to mark as known"));
        }
      }
    };
    paintRows();
    repaint = () => { if (list.isConnected) { paintRows(); paintHead(); } };
    box.append(list);
    if (dli) source.warm(unit.words); // (the unit's audio, so Word and Sentence play at once)
    else packs().warm(unit.words, audioUrl);

    // "Type what you hear": the unit's sentences in place of its list, each played unseen, typed, then shown.
    // It goes on from the sentence last played in this unit.
    // One word at a time: the unit's words themselves.
    const saySentences = unit.words.filter((w) => hasAudio(w) && String(w.sentence || "").trim() && Number.isFinite((w.times || {}).sent_start));
    const sayWords = unit.words.filter((w) => hasAudio(w) && String(w.word || "").trim() && Number.isFinite((w.times || {}).start));
    const dictBtn = head.querySelector(".cu-dict-btn");
    dictBtn.hidden = !dictationOn() || (!saySentences.length && !sayWords.length); // (not released yet: dictation.js)
    const atKey = (mode) => `course:${id}:dict:${n}${mode === "word" ? ":word" : ""}`;
    dictBtn.onclick = async () => {
      if (closeDict) { closeDict(); return; }
      const sentences = saySentences.map((w) => ({ text: String(w.sentence).replace(/[⟦⟧]/g, ""), w, part: "sentence" }));
      const words = sayWords.map((w) => ({ text: String(w.word).trim(), w, part: "word" }));
      const wrap = h(`<div class="cu-dict"></div>`);
      let stopStudy = null;
      const dict = dictationPanel({
        words, sentences, lang, startIndex: { word: Number(lsGet(atKey("word"))) || 0, sentence: Number(lsGet(atKey("sentence"))) || 0 },
        play: (u) => play(u.w, u.part),
        onMove: (mode, k) => lsSet(atKey(mode), String(k)),
        // What was said, once checked: its words open the word popup when tapped, as the unit's sentences do (the
        // owner, 2026-11-20). The same box is filled again for each piece, so it is made tappable afresh.
        onReal: (realEl, u) => {
          realEl.classList.remove("tw-root");
          tappable(realEl, lang, { tr: String(u.w.translation || "").replace(/[⟦⟧]/g, ""), source: course.title });
        },
        stop: () => player.pause(),
        slow: (on) => { player.defaultPlaybackRate = player.playbackRate = on ? 0.75 : 1; },
        onClose: () => {
          closeDict = null;
          if (stopStudy) stopStudy();
          wrap.remove();
          list.hidden = false;
          dictBtn.classList.remove("on");
          dictBtn.setAttribute("aria-pressed", "false");
        },
      });
      closeDict = dict.close;
      wrap.append(dict.el);
      head.after(wrap);
      list.hidden = true;
      dictBtn.classList.add("on");
      dictBtn.setAttribute("aria-pressed", "true");
      // Typing what was heard is listening: the minutes count, as in the players (game/game.js trackStudy).
      try {
        const { trackStudy } = await import("../game/game.js");
        if (closeDict === dict.close) stopStudy = trackStudy("listen", () => dict.active());
      } catch { /* no game here */ }
    };
    addAll.onclick = () => add(missing(), addAll);
    box.scrollIntoView({ block: "start" });

    let adding = false;
    async function add(words, anchor) {
      if (adding || !words.length) return;
      // Only words not in the cards yet are added, and only they earn XP.
      words = words.filter((w) => !prog.have.has(w.n));
      if (!words.length) return;
      adding = true;
      addAll.disabled = true;
      for (const w of words) { const b = rows.get(w.n).querySelector(".cw-add"); b.disabled = true; b.innerHTML = addWords("adding"); }
      try {
        const n = await addToCards(words, unit);
        if (n) earnXp({ type: "basics", keys: words.slice(0, n).map((w) => `${courseIdOf(course)}:${w.n}`) }, anchor);
        await refreshCards();
        if (n) countWords();
        const voiced = words.some(hasAudio);
        // (a DLI deck's: the folder they went in, named after the chapter, so the student knows where to find them)
        if (dli) toast(n === 1 ? t("Added to your cards, in {0}.", source.folderName(unit)) : t("{0} words added to your cards, in {1}.", n, source.folderName(unit)));
        else toast(n === 1 ? (voiced ? "Added to your cards, with its audio." : "Added to your cards.")
          : voiced ? `${n} words added to your cards, with their audio.` : `${n} words added to your cards.`);
        onCards();
      } catch (e) {
        toast(e.message || String(e), { error: true });
        await refreshCards();
      } finally {
        adding = false;
        addAll.disabled = false;
        paintRows();
        paintHead();
      }
    }
  }

  /** XP in the creature game (game/game.js reward: nothing when the game is switched off). */
  async function earnXp(event, anchor) {
    try {
      const { reward } = await import("../game/game.js");
      reward(event, anchor);
    } catch { /* no game here */ }
  }

  /** Put `words` in the learner's cards, in the course's folder (a DLI deck's: the folder of the chapter `unit` they were
   *  added from), each with its audio. Resolves to how many. */
  async function addToCards(words, unit) {
    const folder = dli ? await namedFolder(source.folderName(unit)) : await courseFolder();
    const made = [];
    for (let i = 0; i < words.length; i += 100) {
      const part = words.slice(i, i + 100);
      const answer = await api("/vocab/batch", { method: "POST", body: { cards: part.map((w) => (dli ? source.cardOf(w, folder) : cardOf(w, course, folder))) } });
      (answer.cards || []).forEach((c, k) => made.push([c, part[k]]));
    }
    // Their audio, a few at a time. A word whose audio couldn't be kept is still a card (its voice
    // then comes from Settings → Card voices, as for any card without one), as is a word of a course
    // that has no audio.
    let failed = 0;
    // (a DLI deck's words: their chapters' recordings opened first, which tells which of them have audio: dliwords.js)
    if (dli) await Promise.all(made.map(([, w]) => (w.voiced && !w.times ? source.clip(w).catch(() => null) : null)));
    const voiced = made.filter(([, w]) => hasAudio(w));
    for (let i = 0; i < voiced.length; i += 4) {
      await Promise.all(voiced.slice(i, i + 4).map(async ([card, w]) => {
        try {
          if (dli) { const clip = await source.clip(w); if (clip) await saveVoice(card.id, clip, w.times); }
          else await saveVoice(card.id, await packs().clip(w, audioUrl), w.times);
        } catch { failed++; }
      }));
    }
    if (failed) toast(`${failed} of the new cards couldn't get their audio now; the card voice reads them.`);
    return made.length;
  }

  /** The folder named `name` among the language's folders (made the first time, in the language: dlicontent.js addDeck).
   *  When it can't be had, the error goes to `add`, which says so and adds nothing: never words with no folder. */
  async function namedFolder(name) {
    const folders = await api(`/vocab/folders?language=${encodeURIComponent(lang)}`);
    const have = folders.find((f) => f.name === name);
    return have ? have.uid : (await api("/vocab/folders", { method: "POST", body: { name, language: lang } })).uid;
  }

  /** A DLI chapter's name, as the deck calls it ("Unit 1", "Military & security · Level 1–1+"). */
  function unitName(u) { return (u && (u.title || ((course && course.units) || []).find((x) => x.n === u.n)?.title)) || String((u && u.n) || ""); }

  /** The folder the course's words go in (made the first time; one made under the course's old title is still it). */
  async function courseFolder() {
    try {
      const folders = await api("/vocab/folders");
      const have = courseTitles(course).map((name) => folders.find((f) => f.name === name)).find(Boolean);
      if (have) return have.uid;
      return (await api("/vocab/folders", { method: "POST", body: { name: course.title } })).uid;
    } catch { return ""; }
  }

  async function play(w, part) {
    // (a DLI deck's word: its chapter's recordings are opened first and bring its audio; one not in them yet is said by the
    // app's own voice, below)
    if (dli && w.voiced && !w.times) {
      try { await source.clip(w); } catch { toast("This word's audio couldn't be loaded. Check your connection.", { error: true }); return; }
    }
    if (!hasAudio(w)) { // (no audio made yet: the app's own voice)
      const text = part === "word" ? (typeof w.say === "string" && w.say ? w.say : w.word) : w.sentence;
      const id = courseIdOf(course), dialect = id.includes("-") ? id.split("-")[1] : "";
      await sayText(text, lang, { dialect });
      return;
    }
    const t = w.times || {};
    const [from, to] = part === "word" ? [t.start, t.end] : [t.sent_start, t.sent_end];
    if (!Number.isFinite(from)) return;
    const key = `${courseIdOf(course)}:${w.n}`;
    try {
      if (player.dataset.word !== key) {
        const clip = await (dli ? source.clip(w) : packs().clip(w, audioUrl)).catch(() => { throw new Error("This word's audio couldn't be loaded. Check your connection."); });
        if (player.dataset.blob) URL.revokeObjectURL(player.dataset.blob);
        const src = URL.createObjectURL(clip);
        player.dataset.word = "";
        player.src = src;
        player.dataset.blob = src;
        await new Promise((ok, bad) => {
          player.addEventListener("loadedmetadata", ok, { once: true });
          player.addEventListener("error", () => bad(new Error("This word's audio couldn't be loaded.")), { once: true });
        });
        player.dataset.word = key; // (loaded: the next Word / Sentence of this word plays it straight away)
      }
      player.currentTime = Math.max(0, from - 0.05);
      stopAt = (Number.isFinite(to) ? to : from + 3) + 0.15;
      await player.play();
    } catch (e) {
      if (e && e.name === "AbortError") return;
      toast(e && e.message ? e.message : "This word's audio couldn't be played.", { error: true });
    }
  }

  load();
  return () => {
    if (underBar) underBar.disconnect();
    if (closeDict) closeDict();
    player.pause();
    player.removeAttribute("src");
    if (player.dataset.blob) URL.revokeObjectURL(player.dataset.blob);
    stopWords();
  };
}
