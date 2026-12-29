// Content's word lists, as Content and the games' "Find new cards" both show them (web/js/wordlists.js, wordlistrule.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { listsOf, sectionsOf } from "../../web/js/wordlistrule.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const courses = JSON.parse(read("docs/course/index.json"));
const found = { key: "k", decks: [{ id: "ar-basic", title: "DLI Arabic Basic Course" }, { id: "ar-icpt", title: "DLI Arabic ICPT" }] };

test("a language with one list: the Frequency words; none: none", () => {
  const es = listsOf("es", courses, null, false);
  assert.deepEqual([es.decks.length, es.freq.map((l) => l.id), es.first], [0, ["freq:"], "freq:"]);
  assert.ok(es.freq[0].bytes > 1000, "its size is known before it is loaded");
  assert.equal(listsOf("la", courses, null, false).first, "");
});
test("Arabic: the kind chosen in Content opens first", () => {
  const ar = listsOf("ar", courses, null, false, "lev");
  assert.ok(ar.freq.length > 3 && ar.freq[0].id === "freq:");
  assert.equal(ar.first, "freq:lev");
  assert.equal(listsOf("ar", courses, null, false, "").first, "freq:");
});
test("a DLI student: the decks first, the Frequency words under them; nobody else sees a deck", () => {
  const l = listsOf("ar", courses, found, true);
  assert.deepEqual(l.decks.map((d) => d.id), ["dli:ar-basic", "dli:ar-icpt"]);
  assert.equal(l.first, "dli:ar-basic");
  assert.ok(l.freq.length);
  assert.match(read("web/js/wordlists.js"), /dliWordsFor\(lang\)/, "who sees the decks is dliwords.js's rule, as in Content");
  assert.match(read("web/js/pages/library.js"), /varietiesShown\(/);
});
test("the next section to learn stands on top, the finished ones last; what is in the cards or known is counted", () => {
  const course = { words: Array.from({ length: 6 }, (_, i) => ({ n: i + 1, word: `w${i + 1}` })), units: [1, 2, 3].map((n) => ({ n, from: n * 2 - 1, to: n * 2, ready: true })) };
  const s = sectionsOf(course, new Set([1, 2, 3]), new Set([6]));
  assert.deepEqual(s.map((x) => [x.n, x.done, x.count, x.next]), [[2, 1, 2, true], [3, 1, 2, false], [1, 2, 2, false]]);
  assert.deepEqual(s[0].words.map((w) => w.state), ["added", ""]);
  assert.equal(s[1].words[1].state, "known");
  assert.deepEqual(sectionsOf({ ...course, units: [{ n: 1, from: 1, to: 2, ready: false }] }, new Set()), [], "sections still being made are left out");
});
