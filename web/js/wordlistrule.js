// Which word lists Content's "Words" and the games' "Find new cards" show, and in what order their sections come: the rules
// alone, without the page (wordlists.js fetches; tests/js/wordlists.test.mjs).

import { basicsId, dialectsOnly, unitsOf, varietiesOffered, varietyChoice } from "./coursedata.js";
import { feature } from "./prototype.js";

/** The kinds of Arabic whose lists show ([]: there is no choice): a DLI student without the decks keeps only the dialects. */
export function varietiesShown(lang, courses, grammar, student) {
  const all = varietiesOffered(lang, courses, grammar);
  return student && !feature("dli_words") ? dialectsOnly(all) : all;
}

/** The lists for `lang`: wordlists.js wordLists. `found`: dliwords.js dliWordsFor; `variety`: the kind of Arabic chosen in Content. */
export function listsOf(lang, courses, found, student, variety = "") {
  const all = (courses && courses.courses) || {}, offered = varietiesShown(lang, courses, null, student);
  const decks = ((found && found.decks) || []).map((d) => ({ id: `dli:${d.id}`, name: d.title, deck: d, key: found.key }));
  const kinds = offered.length ? offered : student && !decks.length ? [] : [{ id: "", name: "" }];
  const freq = kinds.filter((v) => all[basicsId(lang, v.id)]).map((v) => {
    const course = basicsId(lang, v.id);
    return { id: `freq:${v.id}`, course, name: v.name, bytes: Number(all[course].bytes) || 0 };
  });
  const mine = `freq:${varietyChoice(offered, variety)}`;
  return { decks, freq, first: decks.length ? decks[0].id : freq.some((l) => l.id === mine) ? mine : freq.length ? freq[0].id : "" };
}

/** A course's sections: [{n, unit, title (a deck's chapter), from, to, count, done, next, words}], the next one to learn first,
 *  then the others not finished, then the finished; `words`: [{w, state: "added" | "known" | ""}]. Sections still being made
 *  are left out. */
export function sectionsOf(course, have, known = new Set()) {
  const all = unitsOf(course).filter((u) => u.ready !== false && u.words.length).map((u) => {
    const words = u.words.map((w) => ({ w, state: have.has(w.n) ? "added" : known.has(w.n) ? "known" : "" }));
    return { n: u.n, unit: u, title: u.title || "", from: u.from, to: u.to, count: words.length, done: words.filter((x) => x.state).length, next: false, words };
  });
  const open = all.filter((s) => s.done < s.count);
  if (open.length) open[0].next = true;
  return [...open, ...all.filter((s) => s.done >= s.count)];
}
