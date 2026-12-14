// The Wellspring Glyph (prototype "glyph_cave"; the owner, 2026-11-27): a carved glyph in a cave north of the village
// whose ring relights as the player learns the 3,000 most common words of the language being learned ("that way it
// counts towards the user actually becoming conversationally fluent"). Pure: no screen code (glyph-ui.js shows it,
// glyphcave.js is the trail and the cave).
//
// The list is the language's Basics course, the Frequency words (docs/course/<lang>/course.json): one list, so adding a
// Frequency word in Basics moves the Glyph. A word counts once it is KNOWN: remembered at least once in the flashcards
// or well known from battles (the review box at rules.js MATURE_BOX), the same rule as the Muffles' words and the
// battles' "known" (the owner, 2026-11-28: a word wakes "only by the user actually learning the word"), or ticked Known
// in Content → Words (courseknown.js; the owner, 2026-12-01, his pick "A": "they should count as known"), as the Words
// page counts it done. Words only looked up or added don't count. A word is matched as Basics matches it
// (coursedata.js courseCount): its dictionary form, an Arabic card written with vowels compared with them.
//
// What it changes is only what it shows: the glyph's six chapter notches light as chapters are reached, the trail's four
// waystones light at the first four, and the wall's twelve tablets (250 words each) light as their words are known.
// Nothing that exists is ever locked behind it (the owner: "I want the user to be able to actually use everything"). Each
// chapter brings something new to see (CHAPTERS `reward`, glyphrewards.js), kept once reached (`takeChapters`).
// The Arabic dialect courses never count toward the 3,000 (the owner, 2026-11-27); each has its own MINI GLYPH in a
// stone circle round the Wellspring's dais, shown once the learner has its words in their cards, lit when every word
// of it is known.

import { ARABIC_VARIETIES, vowelledKey, wordKey } from "../coursedata.js";
import { MATURE_BOX } from "./rules.js";
import { feature } from "../prototype.js";

/** The goal: the 3,000 most common words. */
export const GOAL = 3000;
/** The chapters, his choice (2026-11-27), each a number of known words, and what each brings (the owner, 2026-11-28:
 * "The Glyph Cave's chapter rewards, get those built"; his picks from the plan in the Main Chat). Each reward is
 * something to see in the village or the game, never coins or battle strength, and comes only from known words.
 * `reward`: what the card says it brings; `soon`: not built yet (the card says "coming soon"): the Elders' Words (being
 * redesigned with him); the lighthouse in Lantern Cove only where the cove is on (prototype "lantern_cove"). */
export const CHAPTERS = [
  { at: 500, id: "songs", name: "Songs Return", reward: "Songbirds come back to the village, and the Muffles' musician and dancers return to the square" },
  // (the North Road and the Lantern Tower swapped places, the owner, 2026-12-13: Adventure's Lost Steps, past the
  // Overlook, open at 1,000 words, so the village's own North Road steps come first and the story reads in order)
  { at: 1000, id: "north", name: "The North Road", reward: "Old steps behind the trail's ruins lead up to the Overlook, a new place above the sea" },
  { at: 1500, id: "stories", name: "The Story Circle", reward: "A campfire by your cottage, where the village elder tells stories" },
  { at: 2000, id: "lighthouse", name: "The Lantern Tower", reward: "The lighthouse in the Muffles' village is lit", get soon() { return !feature("lantern_cove"); } },
  { at: 2500, id: "elders", name: "The Elders' Words", reward: "", soon: true },
  { at: 3000, id: "awaken", name: "The Glyph Awakens", reward: "The glyph's ring rises from the stone and the whole cave shines" },
];
/** A chapter by its id. */
export const chapterById = (id) => CHAPTERS.find((c) => c.id === id) || null;
/** How many chapters are kept as reached in the game save (`game.glyphReached`, 0-6): a chapter once reached stays
 * reached, even if a word is later forgotten (its reward never goes away). */
export const keptChapters = (game) => Math.max(0, Math.min(CHAPTERS.length, Math.floor(Number(game && game.glyphReached) || 0)));
/** Whether the game has chapter `id`'s reward (kept as reached; a reward still being built is never "had"). Also had:
 * a chapter whose celebration has played (`glyphSeen`). When the North Road and the Lantern Tower swapped places
 * (2026-12-13), a save that had passed 1,000 kept its count, which now means the North Road; one that had seen the
 * lighthouse lit keeps it (the owner: nothing is taken away). */
export function hasChapter(game, id) {
  const k = CHAPTERS.findIndex((c) => c.id === id);
  return k >= 0 && !CHAPTERS[k].soon && (keptChapters(game) > k || seenOf(game).includes(id));
}
/** The chapters whose celebration has played (`game.glyphSeen`: their ids, kept in the save, so each plays once
 * whichever device sees it first; a reward built later still gets its own). */
const seenOf = (game) => (Array.isArray(game && game.glyphSeen) ? game.glyphSeen : []);
/** With a fresh count of known words: keep any newly reached chapters in the game (`game.glyphReached`), and return
 * the chapters whose celebration is due (reached, built, not yet seen). The caller shows them and calls `markSeen`. */
export function takeChapters(game, known) {
  const reached = Math.max(keptChapters(game), chaptersReached(known));
  if (reached !== keptChapters(game)) game.glyphReached = reached;
  const seen = seenOf(game);
  return CHAPTERS.slice(0, reached).filter((c) => !c.soon && !seen.includes(c.id));
}
/** Mark chapter `id`'s celebration as played. */
export function markSeen(game, id) {
  if (!chapterById(id) || seenOf(game).includes(id)) return;
  game.glyphSeen = [...seenOf(game), id];
}
/** The trail's waystones (glyphcave.js TRAIL_WAYSTONES): the k-th lights with the k-th chapter. */
export const WAYSTONES = 4;
/** How many words each tablet on the cave's wall stands for (12 tablets: the 3,000). */
export const TABLET = 250;
export const TABLETS = GOAL / TABLET;

const hasMarks = (text) => /[ً-ْ]/.test(String(text ?? ""));
const uidOf = (v) => String((v && (v.uid || v.id)) || "");

/** The known rule as a card test: remembered in the flashcards (`learned`, a Set of uids, as the Review page counts
 * them) or well known from battles (`review`: game.review, box at least MATURE_BOX). */
export const knownRule = (learned, review) => (card) => {
  const uid = uidOf(card);
  const r = review && review[uid];
  return !!((learned && learned.has(uid)) || (Array.isArray(r) && r[0] >= MATURE_BOX));
};

/** For each of a course's words (in its order), whether it is in the cards and whether it is known: its card known
 * (`isKnown(card)`) or the word ticked Known (`ticked`: a Set of word numbers, courseknown.js knownOf). The same
 * matching as coursedata.js courseCount, word by word. {inCards: [bool], known: [bool], byCard: [bool]} (byCard: known
 * by its card, whether ticked or not). */
export function courseMarks(course, cards, isKnown = () => false, ticked = null) {
  const lang = (course && course.lang) || "";
  const plain = new Map(), vowelled = new Map();
  const put = (map, key, v) => { const was = map.get(key); map.set(key, !!(was || isKnown(v))); };
  for (const v of cards || []) {
    if (!v || v.deleted) continue;
    if (lang === "ar" && hasMarks(v.text)) put(vowelled, vowelledKey(v.text), v);
    else put(plain, wordKey(v.text, lang), v);
  }
  const inCards = [], known = [], byCard = [];
  for (const w of (course && course.words) || []) {
    const vk = vowelledKey(w.word), pk = wordKey(w.word, lang);
    const has = vowelled.has(vk) || plain.has(pk);
    const card = has && !!(vowelled.get(vk) || plain.get(pk));
    inCards.push(has);
    byCard.push(card);
    known.push(card || !!(ticked && ticked.has(w.n)));
  }
  return { inCards, known, byCard };
}

/** The glyph's numbers for a course: {total (its words written so far), known, inCards, marks}, and where `known` comes
 * from: `learned` (known by its card: remembered in the flashcards, or from battles), `marked` (the rest: ticked Known),
 * `waiting` (in the cards, not known yet). */
export function glyphCount(course, cards, isKnown, ticked = null) {
  const marks = courseMarks(course, cards, isKnown, ticked);
  const n = (list) => list.reduce((s, b) => s + (b ? 1 : 0), 0);
  const known = n(marks.known), learned = n(marks.byCard);
  const waiting = marks.inCards.filter((has, i) => has && !marks.known[i]).length;
  return { total: marks.known.length, known, inCards: n(marks.inCards), learned, marked: known - learned, waiting, marks };
}

/** The chapters with where the learner is: [{at, name, reached, next, toGo}] (`next` on the first not reached; `kept`:
 * how many the game keeps as reached, which count as reached whatever the count now; `game`: a chapter it has
 * otherwise, hasChapter, counts too). */
export function chapterList(known, kept = 0, game = null) {
  let nextSet = false;
  return CHAPTERS.map((c, k) => {
    const reached = known >= c.at || k < kept || (!!game && hasChapter(game, c.id));
    const next = !reached && !nextSet;
    if (next) nextSet = true;
    return { ...c, reached, next, toGo: reached ? 0 : c.at - known };
  });
}
/** How many chapters are reached (the glyph's lit notches). */
export const chaptersReached = (known) => CHAPTERS.filter((c) => known >= c.at).length;
/** How many of the trail's waystones are lit. */
export const waystonesLit = (known) => Math.min(WAYSTONES, chaptersReached(known));

/** The wall's twelve tablets, each the share of its 250 words that are known (null for a tablet whose words aren't
 * written yet: Basics grows as they are). */
export function tabletShares(known) {
  const out = [];
  for (let k = 0; k < TABLETS; k++) {
    const part = known.slice(k * TABLET, (k + 1) * TABLET);
    out.push(part.length ? part.filter(Boolean).length / part.length : null);
  }
  return out;
}
/** How a tablet looks for its share: "none" (not written yet: dark), "dark" (none known), "part", or "lit" (every
 * word of it known). */
export const tabletLook = (share) => (share === null ? "none" : share >= 1 ? "lit" : share > 0 ? "part" : "dark");

/** One word's share of everyday text, from its character in glyphfreq.js (a Zipf value: code 48 + Zipf x 10). */
export const shareOf = (ch) => (ch ? 10 ** ((ch.charCodeAt(0) - 48) / 10) / 1e9 : 0);
/** How much of everyday text the known words make up (0..1), from the language's glyphfreq.js string (the course's
 * order); null when there is no string. Never more than all the course's words cover. */
export function coverage(known, freq) {
  if (!freq) return null;
  let s = 0;
  for (let i = 0; i < known.length && i < freq.length; i++) if (known[i]) s += shareOf(freq[i]);
  return Math.min(1, s);
}
/** The coverage as a whole percent for the card ("about 81%"): rounded down, so it never claims more. */
export const coveragePercent = (c) => (c === null || c === undefined ? null : Math.floor(c * 100));

/** The Arabic dialect courses, each with a mini glyph: "ar-lev" Levantine, "ar-egy" Egyptian… (coursedata.js). */
export const DIALECTS = ARABIC_VARIETIES.filter((v) => v.id).map((v) => ({ id: `ar-${v.id}`, name: v.name }));
/** The mini glyphs to show: each dialect whose course is published (`index`: docs/course/index.json) and whose words
 * the learner has started (`counts`: id -> {total, known, inCards}); `done` when every word is known. In the
 * circle's order (DIALECTS), each with its place in the circle (`slot`, 0-4). */
export function miniGlyphs(index, counts) {
  const courses = (index && index.courses) || {};
  return DIALECTS.map((d, slot) => ({ ...d, slot, ...(counts[d.id] || { total: 0, known: 0, inCards: 0 }) }))
    .filter((d) => courses[d.id] && d.inCards > 0)
    .map((d) => ({ ...d, done: d.total > 0 && d.known >= d.total }));
}
