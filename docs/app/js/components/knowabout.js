// "You know about 85% of this" (prototype "know_about"; the owner, 2026-12-22, on showing it on every item: "Yeah, I
// think that's a good idea"): so a learner can choose something at their level before opening it.
//
//   watchList(listEl)       a line under each item's title in the Library's lists
//   headLine(meta, ep, …)   the same under the title of the opened item; tapped, it opens the sheet: how it is worked
//                           out, and the useful new words in it, each to add or to mark as known by the learner's own tap
//
// How it is counted: lexicon/coverage.js. A number is shown only when it can be worked out: the text is on this device,
// it is in the language being learned, and that language's word list is here (without it "tuvieron" and "tener" are two
// words, and the number comes out 15 to 40 points too low). Otherwise there is no line. It is always "about", to the
// nearest 5; it locks, hides and sorts nothing, and nobody else sees it.
//
// A learner with almost no words yet gets no numbers: one line above the list asks whether they already know some, and
// an opened item offers its useful words instead.
//
// Only what is on screen is counted, one item at a time, in the pauses between other work, and each count is kept
// (lexicon/countstore.js). When the learner's words change, only the adding up is done again.

import { api, h, saveSettings, state, toast } from "../app.js";
import { icon } from "../icons.js";
import { t } from "../i18n.js";
import { LANGUAGES, detectLanguage, episodeLanguage, joinWords, setLang, studyLanguage, vocabFromDefinition } from "../languages.js";
import { cardsChanged, dictionaries, forgetLexemes, knownWords, markLexemes, offerDictionaries, onSeenChange } from "../lexicon/seen.js";
import { COUNT_VERSION, cardKeys, cardsSay, commonMap, countText, knownCount, knownTest, saying, share, usefulWords } from "../lexicon/coverage.js";
import { keepCount, readCount } from "../lexicon/countstore.js";
import { usesDictionaries } from "../lexicon/words.js";
import { readingsReady } from "../lexicon/readings.js";
import { sentenceBounds, spokenSentence } from "../wordlookup.js";
import { markWord } from "../definer.js";
import { COMMON_WORDS, addCommonWords, commonWords } from "../commonwords.js";
import { states, uidOf } from "../review/deck.js";
import { knownRule } from "../game/glyph.js";
import { NO_AUDIO_KINDS } from "../cardvoice.js";
import { isNetflix } from "../netflix.js";

/** With fewer known words than this, no numbers are shown. */
const FEW = 50;
/** How many useful words the sheet offers. */
const USEFUL = 8;

const nameOf = (lang) => t((LANGUAGES[lang] || {}).name || "");
const isText = (ep) => ["text/html", "text/book"].includes(ep.audio_type || "");

// ---------- what the learner knows ----------
let facts = null; // {lang, at, load}: `load` resolves to {lang, needs, few, says, known, looked, isKnown, dicts, common}
let cardsMoved = false; // a card was saved or answered since `facts` was made
const listeners = new Set();
onSeenChange((cards) => { if (cards) cardsMoved = true; soon(); });
window.addEventListener("tamkeen:dictionaries", () => { facts = null; soon(); });

let timer = 0;
/** Something changed: say it once to every line on screen, when it has settled. */
function soon() {
  clearTimeout(timer);
  timer = setTimeout(() => { for (const fn of [...listeners]) fn(); }, 700);
}
function listen(el, fn) { // (until its page has gone)
  const run = () => { if (el.isConnected) fn(); else listeners.delete(run); };
  listeners.add(run);
}

/** A pause until the page has nothing better to do. */
const idle = () => new Promise((r) => {
  if (typeof requestIdleCallback === "function") requestIdleCallback(() => r(), { timeout: 400 });
  else setTimeout(r, 30);
});

function factsFor(lang) {
  if (facts && facts.lang === lang && !cardsMoved && Date.now() - facts.at < 300000) return facts.load;
  cardsMoved = false;
  const load = makeFacts(lang).catch((e) => { console.warn("Known words unavailable", e); if (facts && facts.load === load) facts = null; return null; });
  facts = { lang, at: Date.now(), load };
  return load;
}

const cardKeysOf = new Map(); // language → {dicts, map: a card's text → its keys}: a card is looked up in the lists once
async function makeFacts(lang) {
  const dicts = await dictionaries(lang);
  if (dicts === null && usesDictionaries(lang)) return { lang, needs: true };
  const [seen, rows, r, words] = await Promise.all([knownWords(), api("/vocab"), api("/reviews"), commonWords(lang).catch(() => [])]);
  const log = states((r && r.reviews) || {});
  const learned = new Set([...log].filter(([, c]) => c && c.known).map(([uid]) => uid));
  const game = ((state.status && state.status.settings) || {}).game_state;
  let had = cardKeysOf.get(lang);
  if (!had || had.dicts !== dicts) cardKeysOf.set(lang, had = { dicts, map: new Map() });
  const says = await cardsSay(Array.isArray(rows) ? rows : [], {
    lang,
    keysOf: (text) => {
      if (!had.map.has(text)) had.map.set(text, cardKeys(text, lang, dicts));
      return had.map.get(text);
    },
    langOf: (c) => c.language || detectLanguage(c.text, lang),
    isKnown: knownRule(learned, game && game.review),
    answered: (c) => log.has(uidOf(c)),
    rest: idle,
  });
  const f = { lang, dicts, says, known: seen.known, looked: seen.looked, common: commonMap(words, lang) };
  f.isKnown = knownTest(f); // (`known` and `looked` are the lists themselves: a word marked counts at once)
  Object.defineProperty(f, "few", { get: () => knownCount(f, lang, FEW) < FEW });
  return f;
}

// ---------- counting ----------
const memory = new Map(); // text id → {sig, count}
const MEMORY = 120;
const idOf = (ep) => String(ep.uid || ep.id);
const sigOf = (ep, f) => [COUNT_VERSION, f.lang, ep.transcript_rev || ep.transcribed_at || "", f.dicts ? f.dicts.length : 0].join("|");
function remember(id, sig, count) {
  memory.delete(id);
  memory.set(id, { sig, count });
  if (memory.size > MEMORY) memory.delete(memory.keys().next().value);
}

/** The count of an item's text, from memory, from this device's store, or worked out now. `data`: its transcript, when
 * the page has it. `alive()`: false gives up. Null when there is no text here or it can't be counted. */
async function countOf(ep, f, { data = null, alive = () => true } = {}) {
  const id = idOf(ep), sig = sigOf(ep, f);
  const had = memory.get(id);
  if (had && had.sig === sig) return had.count;
  const kept = await readCount(id, sig);
  if (kept) { remember(id, sig, kept); return kept; }
  if (!alive()) return null;
  const from = data || await api(`/episodes/${ep.id}/transcript?quiet=1`);
  if (!alive() || !from.words || !from.words.text.length) return null; // (not on this device yet: asked again next time)
  const count = await countWords(from, ep, f, { alive });
  if (!alive()) return null;
  remember(id, sig, count);
  if (count) keepCount(id, sig, count);
  return count;
}

async function countWords(data, ep, f, { alive = () => true, words = false } = {}) {
  if (!data || !data.words || !data.words.text || !data.words.text.length) return null;
  await readingsReady(f.lang); // (Japanese and Chinese: words are split with the word list)
  const lines = new Map((data.segments || []).map((s) => [s.idx, s.text]));
  return countText({ W: data.words, lang: f.lang, across: !isText(ep), segText: (seg) => lines.get(seg), dicts: f.dicts, common: f.common,
    words, rest: async () => { await idle(); return alive(); } });
}

/** What is said about a share (0 to 1). */
function phrase(value) {
  const s = saying(value);
  if (s.kind === "most") return t("You know almost all of this");
  return s.kind === "new" ? t("Mostly new words") : t("You know about {0}% of this", s.percent);
}

/** Whether an item of a list could have a number: its text is ready, and it is in the language being learned. */
const countable = (ep, lang) => !!ep && ep.status === "done" && !isNetflix(ep) && episodeLanguage(ep) === lang;

// ---------- in the lists ----------
/** What `el` scrolls in, or null for the page itself. */
function scroller(el) {
  for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) if (/auto|scroll/.test(getComputedStyle(n).overflowY)) return n;
  return null;
}
/** Show the line under the title of every item in `listEl`, now and as the list changes, until the page is left. */
export async function watchList(listEl) {
  for (let i = 0; i < 100 && !listEl.isConnected; i++) await new Promise((r) => setTimeout(r, 100)); // (drawn before it is put on the page)
  if (!listEl.isConnected) return;
  const watched = new WeakSet();
  const near = new Set(); // rows on screen, or nearly
  const waiting = [];     // rows to count, the first first
  let busy = false;
  let scanning = 0;

  const eyes = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { near.add(e.target); ask(e.target); } else near.delete(e.target);
    }
  }, { root: scroller(listEl), rootMargin: "500px 0px" }); // (counted a little before it is scrolled to)
  const changes = new MutationObserver(() => { clearTimeout(scanning); scanning = setTimeout(scan, 60); });
  changes.observe(listEl, { childList: true, subtree: true });
  listen(listEl, () => { note(); for (const row of near) ask(row); });

  function scan() {
    if (!listEl.isConnected) { eyes.disconnect(); changes.disconnect(); return; }
    for (const row of listEl.querySelectorAll(".ep")) if (!watched.has(row)) { watched.add(row); eyes.observe(row); }
    for (const row of near) if (!row.isConnected) near.delete(row); else if (row._knowFor !== mark(row)) ask(row);
    note();
  }
  const mark = (row) => `${row._ep && row._ep.status}|${row._ep && (row._ep.transcript_rev || row._ep.transcribed_at || "")}`;
  function ask(row) {
    row._knowFor = mark(row);
    if (!waiting.includes(row)) waiting.push(row);
    pump();
  }
  async function pump() {
    if (busy) return;
    busy = true;
    try {
      while (waiting.length && listEl.isConnected) {
        const row = waiting.shift();
        if (!row.isConnected || !near.has(row)) { row._knowFor = ""; continue; }
        try { await line(row); } catch { /* no line on this one */ }
      }
    } finally { busy = false; }
  }
  async function line(row) {
    const ep = row._ep;
    const lang = studyLanguage();
    if (!countable(ep, lang)) { put(row, ""); return; }
    const f = await factsFor(lang);
    if (!f || f.needs || f.few) { put(row, ""); return; }
    const count = await countOf(ep, f, { alive: () => row.isConnected && near.has(row) });
    if (!near.has(row)) { row._knowFor = ""; return; } // (scrolled past: asked again if it comes back)
    const got = share(count, lang, f.isKnown);
    put(row, got ? phrase(got.share) : "");
  }
  function put(row, text) {
    let el = row.querySelector(".know-line");
    if (!text) { if (el) el.remove(); return; }
    if (!el) {
      el = h(`<div class="know-line"></div>`);
      const sub = row.querySelector(".info .sub");
      if (sub) sub.after(el); else return;
    }
    if (el.textContent !== text) el.textContent = text;
  }

  // One line above the list at most: the word list is missing, or the learner has hardly any words yet.
  let noted = "";
  async function note() {
    const lang = studyLanguage();
    const some = [...listEl.querySelectorAll(".ep")].some((row) => countable(row._ep, lang));
    const f = some ? await factsFor(lang) : null;
    const want = !f ? "" : f.needs ? "needs" : f.few ? "few" : "";
    const kind = want && !putAway(want, lang) ? `${want}|${lang}` : "";
    if (kind === noted && (!kind || (listEl.previousElementSibling && listEl.previousElementSibling.matches(".know-note")))) return;
    noted = kind;
    const old = listEl.parentElement && listEl.parentElement.querySelector(":scope > .know-note");
    if (old) old.remove();
    if (!kind || !listEl.isConnected) return;
    listEl.before(want === "needs" ? needsNote(lang) : fewNote(lang));
  }
  scan();
}

const awayKey = (which, lang) => `tamkeenKnowAway:${which}:${lang}`;
function putAway(which, lang) { try { return localStorage.getItem(awayKey(which, lang)) === "1"; } catch { return false; } }

/** A quiet line with a thing to do and a "Not now" (drawn as the Words page's "Already know some?"). */
function noteLine(which, lang, text, yes, run) {
  const el = h(`<p class="know-some know-note"><span></span> <button type="button" class="link" data-act="yes"></button>
    <button type="button" class="link quiet" data-act="no"></button></p>`);
  el.querySelector("span").textContent = text;
  el.querySelector("[data-act=yes]").textContent = yes;
  el.querySelector("[data-act=no]").textContent = t("Not now");
  el.querySelector("[data-act=no]").onclick = () => {
    try { localStorage.setItem(awayKey(which, lang), "1"); } catch { /* it comes back next time */ }
    el.remove();
  };
  el.querySelector("[data-act=yes]").onclick = (e) => run(e.target, el);
  return el;
}
const needsNote = (lang) => noteLine("needs", lang, t("With the {0} word list, each item here shows about how much of it you know.", nameOf(lang)),
  t("Get the word list"), () => offerDictionaries(lang, true));
const fewNote = (lang) => noteLine("few", lang,
  t("Already know some {0}? Count the {1} most common words as ones you know, and each item here shows about how much of it you know.",
    nameOf(lang), COMMON_WORDS.toLocaleString()),
  t("Count them"), async (button, el) => {
    button.disabled = true;
    const r = await addCommonWords(lang, await dictionaries(lang).catch(() => null));
    if (r.failed) { button.disabled = false; return; }
    await saveSettings({ study_level: "started" }).catch(() => {});
    el.querySelector("span").textContent = t("Done: the most common words count as ones you know.");
    for (const b of el.querySelectorAll("button")) b.remove();
  });

// ---------- on the opened item ----------
const headOf = new WeakMap(); // the place → the item its line is about (the reels player goes from one to the next)
/**
 * The line under an opened item's title. `meta`: the element it goes at the end of; `data`: the item's transcript, when
 * the page has it. Drawn when it is known; nothing for an item that can't have a number.
 */
export async function headLine(meta, ep, data = null) {
  if (!meta) return;
  for (const old of (meta.parentElement || meta).querySelectorAll(".know-head")) old.remove(); // (the reel before)
  const me = {};
  headOf.set(meta, me);
  const alive = () => meta.isConnected && headOf.get(meta) === me;
  const lang = episodeLanguage(ep);
  if (isNetflix(ep)) return;
  if (!data) data = await api(`/episodes/${ep.id}/transcript?quiet=1`).catch(() => null);
  if (!data || !data.words || !data.words.text.length) return;
  await idle();
  let el = null;
  const draw = async () => {
    const f = await factsFor(lang);
    if (!f || !alive()) return;
    let text = "", run = null;
    if (f.needs) {
      text = t("Get the {0} word list to see how much of this you know", nameOf(lang));
      run = () => offerDictionaries(lang, true);
    } else {
      const count = await countOf(ep, f, { data, alive });
      const got = share(count, lang, f.isKnown);
      if (!alive()) return;
      if (got) text = f.few ? t("Useful words in this") : phrase(got.share);
      run = () => openSheet(ep, data);
    }
    if (!text) { if (el) el.remove(); el = null; return; }
    if (!el) {
      el = h(`<button type="button" class="know-head"><span></span>${icon("chevron", 16)}</button>`);
      // (a YouTube video on a phone, and a reel, have their title and buttons in one row, with no room there: a row of
      // its own under them)
      const head = meta.parentElement;
      const narrow = head && head.matches(".player-head, .reel-top") && meta.clientWidth < 210;
      if (narrow) head.classList.add("has-know");
      (narrow ? head : meta).append(el);
    }
    el.querySelector("span").textContent = text;
    el.onclick = run;
  };
  await draw().catch(() => {});
  listen(meta, () => { if (alive()) draw().catch(() => {}); });
}

/** The sheet: the number, what it counts, and the useful new words. */
async function openSheet(ep, data) {
  const { openModal } = await import("./modal.js");
  const lang = episodeLanguage(ep);
  const f = await factsFor(lang);
  if (!f || f.needs) return;
  const m = openModal({ title: f.few ? t("Useful words in this") : "" });
  const body = h(`<div class="know-sheet"><p class="know-how" hidden></p><h3 hidden></h3><div class="know-words" role="list"></div>
    <p class="know-wait"></p><p class="know-note-end" hidden></p></div>`);
  m.body.append(body);
  const wait = body.querySelector(".know-wait");
  wait.textContent = t("Looking through the words…");
  const alive = () => body.isConnected;
  const count = await countWords(data, ep, f, { alive, words: true });
  if (!alive()) return;
  if (!count) { wait.textContent = t("There aren't enough words here to say."); return; }
  const retitle = () => { if (!f.few) { const got = share(count, lang, f.isKnown); if (got) m.setTitle(phrase(got.share)); } };
  retitle();
  const how = body.querySelector(".know-how");
  how.hidden = false;
  how.textContent = f.few ? t("The words that come up most here. Add the ones you want as cards, or say you know them already.")
    : t("This counts the words you've marked as known and the cards you've remembered, in all their forms. Names and numbers are left out.");
  const useful = usefulWords(count.words, lang, { isKnown: f.isKnown, skip: (key) => f.says.has(key), common: f.common, max: USEFUL });
  wait.hidden = useful.length > 0;
  wait.textContent = t("Every word here is one you know or have as a card.");
  if (!useful.length) return;
  if (!f.few) { const head = body.querySelector("h3"); head.hidden = false; head.textContent = t("Useful new words"); }
  const list = body.querySelector(".know-words");
  const rows = useful.map((w) => wordRow(w, { ep, lang, read: count.read, f, retitle }));
  list.append(...rows.map((r) => r.el));
  if (!f.few) {
    const end = body.querySelector(".know-note-end");
    end.hidden = false;
    end.textContent = t("There's no pass mark. In studies, learners followed short talks and videos most easily when they knew about 95 words in 100, and could still follow a video at about 80.");
  }
  // Their meanings, from the dictionary on this device if it is here (never the learner's AI: that waits for Add).
  for (const r of rows) { if (!alive() || await r.mean() === false) break; }
}

/** One useful word: the word, its meaning, the line it is in, and the learner's two choices. */
function wordRow(w, { ep, lang, read, f, retitle }) {
  const el = h(`<div class="know-word" role="listitem"><div class="know-w"><strong></strong><span class="know-n"></span></div>
    <p class="know-mean" hidden></p><p class="know-sent"></p>
    <div class="know-acts"><button type="button" class="link" data-act="add"></button><button type="button" class="link quiet" data-act="known"></button></div></div>`);
  // The word in its dictionary form, as it stands for all of them; as written here in Chinese (whose lists are in
  // simplified characters) and German (whose lists have no capitals).
  const shown = lang === "zh" || lang === "de" ? w.form : w.lemma || w.form;
  const strong = el.querySelector("strong");
  strong.textContent = shown;
  setLang(strong, lang);
  el.querySelector(".know-n").textContent = w.n === 1 ? t("Once here") : t("{0} times here", w.n);
  const c = context(w, { ep, lang, read });
  const sent = el.querySelector(".know-sent");
  setLang(sent, lang);
  const [before, word, after] = c.marked.split(/⟦|⟧/);
  sent.append(before, Object.assign(document.createElement("b"), { textContent: word }), after);
  const add = el.querySelector("[data-act=add]"), known = el.querySelector("[data-act=known]");
  add.textContent = t("Add card");
  known.textContent = t("I know this");
  const acts = el.querySelector(".know-acts");
  const done = (text) => { acts.replaceChildren(Object.assign(document.createElement("span"), { className: "know-done", textContent: text })); };
  const meaning = (text) => { const p = el.querySelector(".know-mean"); if (text && p.hidden) { p.hidden = false; p.textContent = text; p.dir = "auto"; } };

  add.onclick = async () => {
    add.disabled = known.disabled = true;
    add.textContent = t("Adding…");
    try {
      const { getDefinition } = await import("../define-service.js");
      const def = await getDefinition(c.ctx, false, { quick: true });
      const row = await api("/vocab", { method: "POST", body: { ...vocabFromDefinition(def, c.ctx.word, lang), sentence: c.sentence, episode_id: ep.id, ...c.times } });
      if (NO_AUDIO_KINDS.includes(ep.audio_type || "")) import("../voiceplay.js").then((v) => v.voiceNewCard(row, ep.audio_type)).catch(() => {});
      import("../game/game.js").then((g) => g.reward({ type: "save" }, el)).catch(() => {});
      f.says.set(w.key, false);
      markLexemes([w], { lookup: true }); // (as saving it from the text does: no longer purple, not yet known)
      cardsChanged();
      meaning(def && def.meaning);
      done(t("Added to your cards"));
    } catch (e) {
      add.disabled = known.disabled = false;
      add.textContent = t("Add card");
      toast(e.message, { error: true });
    }
  };
  known.onclick = async () => {
    markLexemes([w]);
    retitle();
    const back = [...acts.childNodes];
    done(t("Marked as known"));
    toast(t("“{0}” marked as known", shown), { timeout: 3500, action: { label: t("Undo"), run: () => { forgetLexemes([w]); acts.replaceChildren(...back); retitle(); } } });
  };
  return {
    el,
    async mean() {
      try {
        const { dictionaryDefine, installedMeanings } = await import("../meanings.js");
        if (!(await installedMeanings(lang))) return false;
        const def = await dictionaryDefine(c.ctx, { quick: true });
        if (def) meaning(def.meaning);
      } catch { /* not in the dictionary */ }
      return true;
    },
  };
}

/** The sentence word `w` first comes in, what is asked about it, and the times a card's sound is cut at. */
function context(w, { ep, lang, read }) {
  const { text, seg, start, end } = read;
  const i = w.at;
  const audio = !isText(ep);
  const [si, sj] = audio ? spokenSentence(text, seg, i, i, { starts: start, ends: end }) : sentenceBounds(text, seg, i, i);
  const words = text.slice(si, sj + 1);
  const marked = markWord(words, i - si, i - si, lang);
  return {
    marked, sentence: joinWords(words, lang),
    ctx: { word: w.form, lang, marked, before: "", after: "", podcast: ep.feed_title || "", episode: ep.title || "", phrase: false },
    times: audio ? { start: start[i], end: end[i], sent_start: start[si], sent_end: end[sj] } : {},
  };
}
