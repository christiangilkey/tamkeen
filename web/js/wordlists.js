// The word lists of Content's "Words" for a language: who sees which, and a list opened as its sections with how far the
// learner has got. One rule and one source: Content (pages/library.js) and the games' "Find new cards"
// (review/finishcard.js; the owner, 2026-12-29: "pick from the sections in the frequency words, or from any of the word
// lists that are in the content section") both ask here, so a list can't be in one and not in the other.

import { api, state } from "./app.js";
import { VARIETY_KEY, courseIdOf, progress } from "./coursedata.js";
import { courseTitle } from "./coursenames.js";
import { courseFileUrl, courseIndex } from "./coursecards.js";
import { dliState } from "./dli.js";
import { deckSource, dliWordsFor } from "./dliwords.js";
import { feature } from "./prototype.js";
import { listsOf, sectionsOf } from "./wordlistrule.js";

/** Is this a DLI student learning their DLI language? */
export function dliStudentOf(lang, s = (state.status && state.status.settings) || {}) {
  const st = dliState(s);
  return feature("dli_basics") && st.ready && st.language === lang;
}

const kept = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
/**
 * The lists, grouped as in Content: {decks: [{id, name, deck, key}], freq: [{id, course, name, bytes}], first: the id Content
 * opens on}; null when they can't be reached. A `name` of "": the language's one Frequency list.
 */
export async function wordLists(lang) {
  const [courses, found] = await Promise.all([courseIndex(), dliWordsFor(lang)]);
  if (!courses && !found) return null;
  return listsOf(lang, courses, found, dliStudentOf(lang), kept(VARIETY_KEY));
}
/** A file read to its end, telling `onPart(share 0..1)` as it comes in. `size`: its bytes unpacked. */
async function readJson(res, size, onPart) {
  if (!res.body || !size) return res.json();
  const reader = res.body.getReader(), text = new TextDecoder();
  let out = "", got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    got += value.length;
    out += text.decode(value, { stream: true });
    onPart(Math.min(1, got / size));
  }
  return JSON.parse(out + text.decode());
}

/**
 * Open one list: {course, source (a deck's), sections, known()}. `onPart(share)` hears the download. Throws when it can't be
 * read. `known()` resolves to the sections again with the words ticked Known counted, as Content counts them (null: none).
 */
export async function openList(list, lang, onPart = () => {}) {
  const source = list.deck ? deckSource(list.deck, lang, list.key) : null;
  let course;
  if (source) course = await source.load(onPart);
  else {
    const res = await fetch(courseFileUrl(`${list.course}/course.json`), { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    course = await readJson(res, list.bytes, onPart);
  }
  const have = progress(course, await api("/vocab")).have;
  return { course, source, title: source ? course.title : courseTitle(course.title), sections: sectionsOf(course, have), known: async () => {
    if (!feature("course_known")) return null;
    const { knownOf } = await import("./components/courseknown.js");
    const known = new Set(await knownOf(course.words || [], lang, course, courseIdOf(course)));
    if (source) for (const n of await source.knownAlso(course)) known.add(n);
    return known.size ? sectionsOf(course, have, known) : null;
  } };
}
