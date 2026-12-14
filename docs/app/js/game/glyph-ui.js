// The Wellspring Glyph on screen (prototype "glyph_cave"; glyph.js is the counting, glyphcave.js the trail and cave,
// glyphcave-ui.js their drawing): loading the counts, and the three cards it opens.
//   - The glyph's card (tap the stone): the known words out of 3,000, a bar, how much of everyday speech they cover,
//     how words count, and the six chapters (reached, the next with how many to go, later). "Word wall" opens the wall.
//   - The word wall (tap a tablet, or "Word wall"): one tablet at a time (250 words), every word a mark: the ones you
//     know written out, the rest in the Muffles' forgotten script (as their speech shows them). Tap a mark to see the
//     word, its meaning and whether you know it.
//   - A dialect's mini glyph (tap one of the small stones round the dais): its known words out of its total.

import { api, h, platform, toast } from "../app.js";
import { t } from "../i18n.js";
import { langInfo, setLang, studyLanguage } from "../languages.js";
import { courseIdOf, courseUrl } from "../coursedata.js";
import { states as reviewStates } from "../review/deck.js";
import { countCourseWords, getGame, saveGame, sfx } from "./game.js";
import { feature } from "../prototype.js";
import { details } from "./screenparts.js";
import { glyphsFor } from "./muffles.js";
import { CHAPTERS, GOAL, TABLET, TABLETS, chapterList, chaptersReached, coverage, coveragePercent, glyphCount, keptChapters, knownRule,
  markSeen, miniGlyphs, tabletShares, takeChapters, waystonesLit } from "./glyph.js";

const url = (name) => courseUrl(name, { platform, host: typeof location !== "undefined" ? location.hostname : "" });
const fmt = (n) => Number(n || 0).toLocaleString();
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage off */ } };

// ---------- the counts ----------
const courses = new Map(); // course id -> the course (fetched once a visit)
async function fetchJson(name) {
  const r = await fetch(url(name));
  if (!r.ok) throw new Error(r.status === 404 ? "none" : "unreachable");
  return r.json();
}
async function courseOf(id) {
  if (!courses.has(id)) courses.set(id, fetchJson(`${id}/course.json`).catch((e) => { courses.delete(id); throw e; }));
  return courses.get(id);
}
let now = null;       // the last counts: {lang, state: "ready" | "none" | "away", course, total, known, …}
let loading = null;
let onChange = () => {};
/** The counts as last made (null before the first): habitat.js draws the notches, waystones and tablets from it. */
export const glyphNow = () => now;
/** Count again (on going up the trail, into the cave, or after a card closes); `changed` runs when they are in. */
export function refreshGlyph(changed) {
  if (changed) onChange = changed;
  if (loading) return loading;
  loading = count().then((v) => { now = v; onChange(v); return v; }).catch(() => now).finally(() => { loading = null; });
  return loading;
}
/** A course's words ticked Known in Content → Words (courseknown.js knownOf): a Set of their numbers (empty when they
 * can't be read). They count as known on the glyph (the owner, 2026-12-01, his pick "A"). */
async function tickedIn(course, lang) {
  try {
    const { knownOf } = await import("../components/courseknown.js");
    return await knownOf((course && course.words) || [], (course && course.lang) || lang, course, courseIdOf(course));
  } catch { return new Set(); }
}
async function count() {
  const lang = studyLanguage();
  const game = getGame();
  const [vocab, reviews, index] = await Promise.all([
    api("/vocab").catch(() => []),
    api("/reviews").then((r) => (r && r.reviews) || {}).catch(() => ({})),
    fetchJson("index.json").catch(() => null),
  ]);
  const learned = new Set([...reviewStates(reviews)].filter(([, c]) => c && c.known).map(([uid]) => uid));
  const isKnown = knownRule(learned, game.review);
  if (!index) return { lang, state: "away" };
  const minis = {};
  const ticks = {}; // (every course's Known ticks, by title: they count toward the Glyph colouring too, once)
  if (lang === "ar") { // (the dialects' mini glyphs: only an Arabic learner's cards hold their words)
    for (const id of Object.keys(index.courses || {}).filter((k) => k.startsWith("ar-"))) {
      try {
        const dc = await courseOf(id);
        const ticked = await tickedIn(dc, lang);
        if (ticked.size) ticks[dc.title] = [...ticked];
        const c = glyphCount(dc, vocab, isKnown, ticked);
        minis[id] = { total: c.total, known: c.known, inCards: c.inCards };
      } catch { /* that one stays dark */ }
    }
  }
  const mini = miniGlyphs(index, minis);
  if (!index.courses || !index.courses[lang]) { countCourseWords(vocab, ticks); return { lang, state: "none", mini }; }
  let course;
  try { course = await courseOf(lang); } catch { return { lang, state: "away", mini }; }
  const ticked = await tickedIn(course, lang);
  if (ticked.size) ticks[course.title] = [...ticked];
  countCourseWords(vocab, ticks);
  const c = glyphCount(course, vocab, isKnown, ticked);
  let freq = null;
  try { freq = (await import("./glyphfreq.js")).FREQ[lang] || null; } catch { /* no coverage line */ }
  const words = course.words || [];
  return {
    lang, state: "ready", course, words, total: c.total, known: c.known, inCards: c.inCards, marks: c.marks.known,
    learned: c.learned, marked: c.marked, waiting: c.waiting,
    tablets: tabletShares(c.marks.known), notches: chaptersReached(c.known), waystones: waystonesLit(c.known),
    cover: coveragePercent(coverage(c.marks.known, freq)), mini,
  };
}

/** A mini glyph newly complete on this device: its celebration is due (once each). */
export function newlyDone(v) {
  const out = [];
  for (const m of (v && v.mini) || []) {
    if (!m.done || lsGet(`glyphMiniDone:${m.id}`)) continue;
    lsSet(`glyphMiniDone:${m.id}`, "1");
    out.push(m);
  }
  return out;
}
/** Say a mini glyph has lit. */
export function celebrate(m) {
  sfx("jackpot");
  toast(t("The {0} stone is lit: you know every word of it.", t(m.name)));
}

/** The chapters newly reached with this count (kept in the game) whose celebration is due; null when none or the
 * count isn't in. Saves the game when a chapter is newly kept. */
export function chaptersDue(v) {
  if (!v || v.state !== "ready") return null;
  const game = getGame();
  const was = keptChapters(game);
  const due = takeChapters(game, v.known);
  if (keptChapters(game) !== was) saveGame();
  return due.length ? due : null;
}
/** A chapter's celebration (once per game: `markSeen`, saved): its name, what it brings, and "Go and see" (`go(id)`,
 * the place its reward is). With several at once (a learner who knew many words before the glyph): one card for all. */
export function celebrateChapters(due, go) {
  const game = getGame();
  for (const c of due) markSeen(game, c.id);
  saveGame();
  sfx("jackpot");
  const last = due[due.length - 1];
  details((d) => {
    const more = h(`<div class="glyph-card glyph-reached"></div>`);
    for (const c of due) {
      const p = h(`<p class="glyph-reached-row"><b></b><span></span></p>`);
      p.firstChild.textContent = `${fmt(c.at)} · ${t(c.name)}`;
      p.lastChild.textContent = t(c.reward);
      more.append(p);
    }
    const buttons = [{ word: t("Go and see"), primary: true, run: () => { d.close(); go(last.id); } }, { word: "Close", run: () => d.close() }];
    return { title: due.length > 1 ? t("New chapters of the glyph") : t("A new chapter of the glyph"), more, buttons };
  });
}

/** A waystone on the trail tapped: which chapter lights it (`k`: 0-3, the path's order). */
export function waystoneNote(k) {
  sfx("tick");
  const c = CHAPTERS[k];
  const lit = now && now.state === "ready" && now.known >= c.at;
  toast(lit ? t("This stone lit when you knew {0} of the 3,000 words: {1}.", fmt(c.at), t(c.name))
    : t("This stone lights when you know {0} of the 3,000 words.", fmt(c.at)));
}

// ---------- the glyph's card ----------
const langName = (code) => t((langInfo(code) || {}).name || code);
/** The glyph's card. */
export function openGlyph() {
  sfx("tick");
  details((d) => {
    const v = now;
    const close = { word: "Close", primary: true, run: () => d.close() };
    const more = h(`<div class="glyph-card"></div>`);
    const line = (text, cls = "glyph-note") => { const p = h(`<p class="${cls}"></p>`); p.textContent = text; more.append(p); return p; };
    if (!v) { line(t("Counting your words…")); refreshGlyph(() => d.redraw()); return { title: "The Wellspring Glyph", more, buttons: [close] }; }
    if (v.state === "none") { line(t("There's no Frequency word list for {0} yet, so the glyph can't count it.", langName(v.lang))); return { title: "The Wellspring Glyph", more, buttons: [close] }; }
    if (v.state === "away") { line(t("The word list couldn't be loaded. Check your connection and try again.")); return { title: "The Wellspring Glyph", more, buttons: [close] }; }
    const count = h(`<p class="glyph-count"><b translate="no"></b><span translate="no"></span></p>`);
    count.querySelector("b").textContent = fmt(v.known);
    count.querySelector("span").textContent = `/ ${fmt(GOAL)}`;
    more.append(count);
    more.append(h(`<span class="cr-bar glyph-bar"><i style="width:${Math.round(Math.min(1, v.known / GOAL) * 100)}%"></i></span>`));
    if (v.known > 0 && v.cover !== null) line(t("You know the words in about {0}% of everyday {1}.", v.cover, langName(v.lang)), "glyph-cover");
    else line(t("Learn a word from Basics' Frequency words and a mark on the glyph lights up."), "glyph-cover");
    // Where the number comes from, so it never seems to disagree with the Words page's "Done" (the owner, 2026-12-01)
    if (v.known > 0) line(t("{0} known: {1} marked Known in Words, {2} learned in flashcards or battles.", fmt(v.known), fmt(v.marked), fmt(v.learned)));
    if (v.waiting > 0) line(t("{0} more are in your cards and light up once you remember them.", fmt(v.waiting)));
    line(t("Only the 3,000 most common words count: the ones that carry a conversation. A word counts once you've marked it Known in Words, remembered it in your flashcards, or know it well from battles. Tap a tablet on the wall to see its words."));
    if (v.total < GOAL) line(t("Basics has {0} of them for {1} so far.", fmt(v.total), langName(v.lang)));
    const list = h(`<ol class="glyph-chapters"></ol>`);
    for (const c of chapterList(v.known, keptChapters(getGame()), getGame())) {
      // each chapter's reward under its name: unlocked once reached, "coming soon" while it is still being built
      const row = h(`<li class="${c.reached ? "reached" : c.next ? "next" : "later"}"><span class="glyph-ch-name"></span><span class="glyph-ch-state"></span><span class="glyph-ch-reward"></span></li>`);
      const [name, state, reward] = row.children;
      name.textContent = `${fmt(c.at)} · ${t(c.name)}`;
      const rewards = feature("glyph_rewards"); // (prototype "glyph_rewards": without it, as before: reached, or how many to go)
      state.textContent = !rewards ? (c.reached ? t("Reached") : c.next ? t("{0} to go", fmt(c.toGo)) : "")
        : c.soon ? t("Coming soon") : c.reached ? t("Unlocked") : c.next ? t("{0} to go", fmt(c.toGo)) : "";
      reward.textContent = !rewards ? "" : c.soon ? (c.reached ? t("Reached: its reward is coming soon") : t("Its reward is coming soon")) : t(c.reward);
      reward.hidden = !reward.textContent;
      list.append(row);
    }
    more.append(list);
    const first = Math.max(0, v.tablets.findIndex((s) => s !== null && s < 1));
    return { title: "The Wellspring Glyph", more, buttons: [{ word: t("Word wall"), run: () => { d.close(); openWall(first); } }, close] };
  });
}

// ---------- the word wall ----------
/** The word wall at tablet `k` (0-11). */
export function openWall(k = 0) {
  sfx("tick");
  let at = Math.max(0, Math.min(TABLETS - 1, k));
  let picked = -1;
  details((d) => {
    const v = now;
    const close = { word: "Close", primary: true, run: () => d.close() };
    if (!v || v.state !== "ready") { if (!v) refreshGlyph(() => d.redraw()); return { title: "The word wall", text: t(v ? "The word list couldn't be loaded. Check your connection and try again." : "Counting your words…"), buttons: [close] }; }
    const from = at * TABLET, words = v.words.slice(from, from + TABLET);
    const more = h(`<div class="glyph-wall">
      <div class="glyph-wall-head"><button type="button" class="ghost glyph-prev"></button><p></p><button type="button" class="ghost glyph-next"></button></div>
      <p class="glyph-pick"></p>
      <div class="glyph-marks"></div>
    </div>`);
    const head = more.querySelector(".glyph-wall-head p");
    const knownHere = v.marks.slice(from, from + words.length).filter(Boolean).length;
    head.textContent = words.length
      ? t("Tablet {0} of {1} · words {2}–{3} · {4} known", at + 1, TABLETS, fmt(from + 1), fmt(from + words.length), fmt(knownHere))
      : t("Tablet {0} of {1} · its words aren't written yet", at + 1, TABLETS);
    const prev = more.querySelector(".glyph-prev"), next = more.querySelector(".glyph-next");
    prev.textContent = "‹"; next.textContent = "›";
    prev.setAttribute("aria-label", t("Previous tablet")); next.setAttribute("aria-label", t("Next tablet"));
    prev.disabled = at === 0; next.disabled = at === TABLETS - 1;
    prev.onclick = () => { at--; picked = -1; d.redraw(); };
    next.onclick = () => { at++; picked = -1; d.redraw(); };
    const pick = more.querySelector(".glyph-pick");
    const box = more.querySelector(".glyph-marks");
    setLang(box, v.lang);
    words.forEach((w, i) => {
      const known = !!v.marks[from + i];
      const b = h(`<button type="button" class="glyph-mark${known ? " known" : ""}${picked === i ? " picked" : ""}"></button>`);
      if (known) b.textContent = w.word;
      else {
        b.setAttribute("aria-label", t("A word not learned yet"));
        for (const g of glyphsFor(w.word)) b.append(h(`<i class="mg" style="--g:${g}"></i>`));
      }
      b.onclick = () => { picked = i; d.redraw(); };
      box.append(b);
    });
    if (picked >= 0 && words[picked]) {
      const w = words[picked];
      const word = h(`<b></b>`);
      word.textContent = w.word;
      setLang(word, v.lang);
      pick.append(word, ` · ${w.meaning || ""} · ${v.marks[from + picked] ? t("you know it") : t("not learned yet")}`);
    } else pick.textContent = t("Tap a mark to see its word.");
    return { title: "The word wall", more, buttons: [close] };
  });
}

// ---------- a dialect's mini glyph ----------
/** A mini glyph's card. */
export function openMini(m) {
  sfx("tick");
  details((d) => {
    const more = h(`<div class="glyph-card"></div>`);
    const count = h(`<p class="glyph-count"><b translate="no"></b><span translate="no"></span></p>`);
    count.querySelector("b").textContent = fmt(m.known);
    count.querySelector("span").textContent = `/ ${fmt(m.total)}`;
    more.append(count, h(`<span class="cr-bar glyph-bar"><i style="width:${Math.round(Math.min(1, m.total ? m.known / m.total : 0) * 100)}%"></i></span>`));
    const p = h(`<p class="glyph-note"></p>`);
    p.textContent = m.done ? t("You know every word of {0} Basics: its stone is lit.", t(m.name))
      : t("The {0} words you know, out of its Basics. Each dialect has its own stone; its words don't count toward the 3,000.", t(m.name));
    more.append(p);
    return { title: t(m.name), more, buttons: [{ word: "Close", primary: true, run: () => d.close() }] };
  });
}

// (the chapters' names, for the language files: glyph.js holds them)
void [t("Songs Return"), t("The Lantern Tower"), t("The Story Circle"), t("The North Road"), t("The Elders' Words"), t("The Glyph Awakens"),
  t("Songbirds come back to the village, and the Muffles' musician and dancers return to the square"),
  t("The lighthouse in the Muffles' village is lit"), t("A campfire by your cottage, where the village elder tells stories"),
  t("Old steps behind the trail's ruins lead up to the Overlook, a new place above the sea"),
  t("The glyph's ring rises from the stone and the whole cave shines")];
