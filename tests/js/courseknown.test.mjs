// Run with: node --test tests/js/
// "Known" in Basics (prototype "course_known", web/js/components/courseknown.js). The owner, 2026-11-28: "There should be
// a check-as-known button on the frequency lists as well, and that should reflect in the progress bar on the section.
// Also maybe put a check-mark box at the top right of each one ... there should be a check on learning ... a random 20
// of them, and the user should get at least 80% correct to be able to mark all of them as known."
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PASS_SHARE, QUIZ_SECONDS, QUIZ_SIZE, needed, passed, quizFor } from "../../web/js/courseknowndata.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { CHECK_SECONDS } from "../../web/js/game/spotcheck.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const rng = (seed = 1) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const words = Array.from({ length: 50 }, (_, i) => ({ n: i + 1, word: `w${i + 1}`, meaning: `meaning ${i + 1}` }));

test("a prototype: only the owner's devices see it until he releases it", () => {
  assert.equal(PROTOTYPES.course_known.released, true);
  const panel = read("web/js/components/coursepanel.js");
  assert.match(panel, /const knownOn = \(\) => feature\("course_known"\);/);
  assert.match(panel, /\$\{knownOn\(\) \? `<button type="button" class="cw-known"/, "the word's Known button");
  assert.match(panel, /if \(!knownOn\(\) \|\| !u\.ready\) \{ grid\.append\(tile\); continue; \}/, "the unit's box");
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/components\/courseknown\.js",/, "in the phones' and web app's build");
});

test("the check: up to 20 of the unit's words not known yet, each with its meaning and three others, all different", () => {
  assert.equal(QUIZ_SIZE, 20);
  assert.equal(PASS_SHARE, 0.8);
  assert.equal(QUIZ_SECONDS, CHECK_SECONDS, "a spot check's time");
  const known = new Set([1, 2, 3]);
  const qs = quizFor(words, known, words, rng(7));
  assert.equal(qs.length, 20);
  assert.ok(qs.every((q) => !known.has(q.w.n)), "never a word already known");
  assert.equal(new Set(qs.map((q) => q.w.n)).size, 20, "no word twice");
  for (const q of qs) {
    assert.equal(q.options.length, 4);
    assert.equal(q.options[q.answer], q.w.meaning);
    assert.equal(new Set(q.options).size, 4);
  }
  const few = quizFor(words.slice(0, 10), new Set([1, 2, 3, 4]), words, rng(3));
  assert.equal(few.length, 6, "fewer than 20 left: all of them");
  assert.equal(quizFor(words.slice(0, 5), new Set([1, 2, 3, 4, 5]), words).length, 0, "all known: no check");
});

test("80% right marks the whole unit; less marks nothing", () => {
  assert.equal(passed(16, 20), true);
  assert.equal(passed(15, 20), false);
  assert.equal(needed(20), 16);
  assert.equal(needed(6), 5);
  assert.equal(passed(5, 6), true);
  assert.equal(passed(0, 0), false);
  const ui = read("web/js/components/courseknown.js");
  assert.match(ui, /if \(ok\) \{[\s\S]*?Promise\.resolve\(onPass && onPass\(\)\)/, "only a pass marks it");
  assert.match(ui, /again\.onclick = \(\) => round\(\);/, "Try again: another set");
});

test("Known is the reader's mark (the words met), counts in a unit's progress and on the Glyph, and pays nothing", () => {
  const ui = read("web/js/components/courseknown.js");
  assert.match(ui, /if \(on\) \{ await markLexemes\(markItems\(words, lex, id\)\); return true; \}/);
  assert.match(ui, /await forgetLexemes\(forgetKeys\(words, all, lexAll, past, seen, id\)\);/);
  const code = ui.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, ""); // (its comments say what it never does)
  assert.doesNotMatch(code, /reward|earn|coins|\bxp\b|glow/i, "no reward of any kind");
  const panel = read("web/js/components/coursepanel.js");
  assert.match(panel, /const doneIn = \(u\) => u\.words\.filter\(\(w\) => prog\.have\.has\(w\.n\) \|\| known\.has\(w\.n\)\)\.length;/);
  assert.match(panel, /<span class="cu-meter"><span style="width:\$\{u\.count \? Math\.round\(\(have \/ u\.count\) \* 100\) : 0\}%"><\/span><\/span>/, "the bar counts it");
  // A word ticked Known is known on the Wellspring Glyph and toward the Glyph colouring (the owner, 2026-12-01, his pick
  // "A": "they should count as known"), read from the row marks, never written by the game
  const gui = read("web/js/game/glyph-ui.js");
  assert.match(gui, /await knownOf\(/, "the Glyph reads the ticks");
  assert.match(gui, /glyphCount\(course, vocab, isKnown, ticked\)/, "and counts them as known");
  assert.match(gui, /countCourseWords\(vocab, ticks\)/, "and toward the colouring");
  assert.doesNotMatch(gui + read("web/js/game/glyph.js"), /markLexemes|forgetLexemes|setKnown/, "the game never ticks or unticks a word");
});

test("a word's button says its state: \"Known\" with the tick, or \"Not known\" with an empty ring", () => {
  // (the owner, 2026-11-29: "the known and unknown is not very obvious… the check mark is good, but have it say known.
  // And the one that's not known, have it actually say not known… It shouldn't just be gray saying known.")
  const panel = read("web/js/components/coursepanel.js");
  assert.match(panel, /<span class="cw-known-yes">\$\{icon\("check", 15\)\} <span>Known<\/span><\/span><span class="cw-known-no">\$\{icon\("ring", 15\)\} <span>Not known<\/span><\/span>/);
  assert.match(panel, /kb\.setAttribute\("aria-label", on \? t\("Known, tap to mark as not known"\) : t\("Not known, tap to mark as known"\)\);/, "what a screen reader hears");
  assert.match(read("web/js/icons.js"), /\n  ring: `<circle /);
  const css = read("web/css/app.css");
  assert.match(css, /\.cw-actions \.cw-known \{[^}]*border: 1px solid var\(--line\);[^}]*color: var\(--ink\); \}/, "not known: outlined, in the text colour, not greyed out");
  assert.match(css, /\.cw-actions \.cw-known\.on \{ background: var\(--teal-tint\);[^}]*color: var\(--teal\); \}/, "known: teal");
  assert.match(css, /\.cw-actions \.cw-known\.on \.cw-known-no, \.cw-actions \.cw-known:not\(\.on\) \.cw-known-yes \{ display: none; \}/, "one label at a time");
  for (const code of ["ar", "ca", "ceb", "de", "es", "fa", "fr", "hi", "it", "ja", "ko", "pt", "ru", "th", "tl", "zh"]) {
    const dict = JSON.parse(read(`web/i18n/${code}.json`));
    for (const k of ["Known", "Not known", "Known, tap to mark as not known", "Not known, tap to mark as known"]) assert.ok(dict[k], `${code}: ${k}`);
  }
});

// The owner, 2026-11-30: "Clicking not known doesn't change it to known for me" (Arabic, word 172 حَدَثَ). A tap marked
// the word read on its own (the verb "to happen"), but the list read all 3,000 words as one text, where Arabic weighs a
// word by the one before it: beside 171 it was the noun "event", never marked, so the button never changed. 222 of the
// Standard words and a quarter of the dialects' did that.
test("a word reads the same alone, in its unit and in the whole list, so a tap always shows (both ways)", async () => {
  const { gunzipSync } = await import("node:zlib");
  const { Dictionary } = await import("../../web/js/lexicon/arabic.js");
  const { courseLexemes, knownIn } = await import("../../web/js/courseknowndata.js");
  const dicts = ["msa", "egy", "lev", "glf"].map((n) =>
    new Dictionary(JSON.parse(gunzipSync(readFileSync(new URL(`../../docs/lexicon/ar-${n}.json.gz`, import.meta.url))))));
  const keys = (ls) => ls.map((l) => l.key).join(" ");
  for (const id of ["ar", "ar-egy", "ar-lev", "ar-glf", "ar-irq", "ar-mor"]) {
    const course = JSON.parse(read(`docs/course/${id}/course.json`));
    const all = course.words;
    const whole = courseLexemes(all, "ar", dicts, course.dialect || null);
    assert.equal(whole.length, all.length);
    all.forEach((w, i) => {
      const alone = courseLexemes([w], "ar", dicts, course.dialect || null)[0];
      assert.ok(alone.length, `${id} ${w.n} ${w.word}: something to mark`);
      assert.equal(keys(whole[i]), keys(alone), `${id} ${w.n} ${w.word}: the same alone as in the list`);
    });
    // A unit's box marks exactly what the list then shows as known.
    const unit = all.filter((w) => w.n > 150 && w.n <= 200);
    if (!unit.length) continue;
    const seen = new Set(courseLexemes(unit, "ar", dicts, course.dialect || null).flat().map((l) => l.key));
    const shown = knownIn(all, whole, seen);
    for (const w of unit) assert.ok(shown.has(w.n), `${id} ${w.n}: marked with its unit, shown known`);
  }
  // The owner's word, both ways, as a tap does it (setKnown) and the list then counts it (knownOf).
  const ar = JSON.parse(read("docs/course/ar/course.json")).words;
  const whole = courseLexemes(ar, "ar", dicts);
  const w172 = ar.find((w) => w.n === 172);
  assert.equal(w172.word.normalize("NFC").replace(/[ً-ْ]/g, ""), "حدث");
  const seen = new Set();
  assert.equal(knownIn(ar, whole, seen).has(172), false, "not known to begin with");
  for (const l of courseLexemes([w172], "ar", dicts)[0]) seen.add(l.key);
  assert.equal(knownIn(ar, whole, seen).has(172), true, "Not known -> Known");
  for (const l of courseLexemes([w172], "ar", dicts)[0]) seen.delete(l.key);
  assert.equal(knownIn(ar, whole, seen).has(172), false, "Known -> Not known");
  // Egyptian مِين is "who" in the Egyptian list (its dialect), as an Egyptian text reads it, not ميناء "port".
  const egy = JSON.parse(read("docs/course/ar-egy/course.json"));
  const who = egy.words.find((w) => w.meaning === "who");
  assert.equal(keys(courseLexemes([who], "ar", dicts, egy.dialect)[0]), "ar|مين|fw");

  // The screens: the tap, the unit's box and the list all go through it, with the course (its id, dialect, unit size).
  const ui = read("web/js/components/courseknown.js");
  assert.match(ui, /const lex = courseLexemes\(words, lang, dicts, course && course\.dialect\);/, "setKnown");
  assert.match(ui, /const rows = knownRows\(words, seen, id\);/, "knownOf: the rows' own marks");
  assert.match(ui, /const old = toConvert\(knownIn\(words, lex, await seenBeforeKeys\(keys\), past\), rows, removed, id\);/,
    "earlier marks (made before the first conversion), every time, never a row taken off (migrate)");
  assert.doesNotMatch(ui, /if \(seen\.has\(doneKey\(id\)\)\) return rows;/, "a synced \"done\" no longer stops the conversion");
  assert.doesNotMatch(ui.replace(/\/\/.*$/gm, ""), /seenOf\(|lexemesFor\(/, "never the words as one text");
  const panel = read("web/js/components/coursepanel.js");
  assert.match(panel, /knownOf\(course\.words \|\| \[\], lang, course, courseIdOf\(course\)\)/);
  assert.match(panel, /setKnown\(\[w\], lang, !known\.has\(w\.n\), course, courseIdOf\(course\)\)/, "a word's button");
  assert.match(panel, /setKnown\(unit\.words\.filter\(\(w\) => !known\.has\(w\.n\)\), lang, true, course, courseIdOf\(course\)\)/, "a unit's box");
  assert.match(panel, /const all = unit\.words\.every\(\(w\) => known\.has\(w\.n\)\);/, "a unit's box is ticked from the same known words as its rows");
});

// The owner, 2026-11-30, the second report: "Even though all words in 1 are known it doesn't have the blue check box".
// Unit 1's box needs every word known, and 5 كَانَ, 14 مَعَ and 23 بَعْدَ, tapped Known one by one, were never found by the
// list (the same misreading as 172). Unit 2's box was ticked through its check, which read the unit as one text.
test("what earlier versions marked still counts once moved to the rows, so unit 1's box ticks and unit 2's stays", async () => {
  const { gunzipSync } = await import("node:zlib");
  const { Dictionary } = await import("../../web/js/lexicon/arabic.js");
  const { lexemesFor } = await import("../../web/js/lexicon/words.js");
  const { wordRanges } = await import("../../web/js/languages.js");
  const { courseLexemes, forgetKeys, knownIn, knownRows, inTurns, markItems, pastReadings, readingSteps, rowKey } = await import("../../web/js/courseknowndata.js");
  const dicts = ["msa", "egy", "lev", "glf"].map((n) =>
    new Dictionary(JSON.parse(gunzipSync(readFileSync(new URL(`../../docs/lexicon/ar-${n}.json.gz`, import.meta.url))))));
  const course = JSON.parse(read("docs/course/ar/course.json"));
  const all = course.words;
  const tokens = (w) => wordRanges(w.word, "ar").map(([a, b]) => w.word.slice(a, b));
  const keysOf = (ws) => (lexemesFor(ws.flatMap(tokens), "ar", dicts) || []).filter((l) => l && l.key).map((l) => l.key);
  const now = courseLexemes(all, "ar", dicts, null);
  const past = pastReadings(all, "ar", dicts, null, course.unit);
  const slow = await inTurns(readingSteps(all, "ar", dicts, null, course.unit), { rest: async () => {} }); assert.deepEqual(slow.lex, now); assert.deepEqual(slow.past, past);
  const unitOf = (n) => all.filter((w) => w.n > (n - 1) * 50 && w.n <= n * 50);
  const boxTicked = (n, seen) => { const k = knownIn(all, now, seen, past); return unitOf(n).every((w) => k.has(w.n)); };

  // Unit 1: every word tapped Known one by one, as v0.82.0 saved a tap (the word alone, no dialect).
  const seen = new Set(unitOf(1).flatMap((w) => keysOf([w])));
  assert.equal(boxTicked(1, seen), true, "unit 1's box ticks");
  // Unit 2: marked through its box, as v0.82.0 did it (the unit's words as one text).
  for (const k of keysOf(unitOf(2))) seen.add(k);
  assert.equal(boxTicked(2, seen), true, "unit 2's box stays ticked");
  for (const n of [56, 57, 89, 92]) assert.ok(past.has(n), `${n}: v0.82.0's box marked it as another word`);
  assert.equal(boxTicked(3, seen), false, "unit 3, never marked, stays unticked");
  // Once (migrate), each word that shows known gets its row's mark; from then on the list reads only those.
  for (const n of knownIn(all, now, seen, past)) seen.add(rowKey("ar", n));
  const rowsTicked = (n) => { const k = knownRows(all, seen, "ar"); return unitOf(n).every((w) => k.has(w.n)); };
  assert.equal(rowsTicked(1), true, "unit 1, by its rows");
  assert.equal(rowsTicked(2), true, "unit 2, by its rows");
  // Unmarking 56 (what setKnown forgets) unticks the box and leaves 57, the same dictionary word, known; marking it
  // again ticks it again.
  const w56 = all.find((w) => w.n === 56);
  const of57 = now[all.findIndex((w) => w.n === 57)].map((l) => l.key).filter((k) => seen.has(k));
  for (const k of forgetKeys([w56], all, now, past, seen, "ar")) seen.delete(k);
  assert.equal(knownRows(all, seen, "ar").has(56), false, "Known -> Not known");
  assert.equal(knownRows(all, seen, "ar").has(57), true, "57 stays known");
  assert.ok(of57.every((k) => seen.has(k)), "57's dictionary word stays met in texts");
  assert.equal(rowsTicked(2), false, "the box unticks");
  for (const it of markItems([w56], [now[all.indexOf(w56)]], "ar")) seen.add(it.key);
  assert.equal(rowsTicked(2), true, "Not known -> Known: the box ticks again");
});

// The owner, by the main chat, 2026-11-30: "Tapping one word must never flip another." The analyzer leaves out the
// vowels, so these pairs are one dictionary word to it though they are different words.
test("a tap changes only its own row: 5 كَانَ / 2207 تَكَوَّنَ and 4 عَلَى / 1848 فِعْلِيّ (and the same word, 56 / 57)", async () => {
  const { gunzipSync } = await import("node:zlib");
  const { Dictionary } = await import("../../web/js/lexicon/arabic.js");
  const { courseLexemes, forgetKeys, knownRows, markItems, rowKey } = await import("../../web/js/courseknowndata.js");
  const dicts = ["msa", "egy", "lev", "glf"].map((n) =>
    new Dictionary(JSON.parse(gunzipSync(readFileSync(new URL(`../../docs/lexicon/ar-${n}.json.gz`, import.meta.url))))));
  const all = JSON.parse(read("docs/course/ar/course.json")).words;
  const lex = courseLexemes(all, "ar", dicts);
  const keys = (n) => lex[all.findIndex((w) => w.n === n)].map((l) => l.key).join(" ");
  const tap = (seen, n) => {
    const w = all.find((x) => x.n === n);
    if (knownRows(all, seen, "ar").has(n)) for (const k of forgetKeys([w], all, lex, null, seen, "ar")) seen.delete(k);
    else for (const it of markItems([w], [lex[all.indexOf(w)]], "ar")) seen.add(it.key);
  };
  for (const [a, b] of [[5, 2207], [4, 1848], [56, 57]]) {
    assert.equal(keys(a), keys(b), `${a} and ${b} are one dictionary word to the analyzer`);
    const seen = new Set();
    tap(seen, a);
    assert.deepEqual([...knownRows(all, seen, "ar")], [a], `tapping ${a} marks ${a} only`);
    tap(seen, b);
    assert.deepEqual([...knownRows(all, seen, "ar")].sort((x, y) => x - y), [a, b].sort((x, y) => x - y));
    tap(seen, b);
    assert.deepEqual([...knownRows(all, seen, "ar")], [a], `unmarking ${b} leaves ${a}`);
    assert.ok(keys(a).split(" ").every((k) => seen.has(k)), `${a} is still drawn as met in texts`);
    tap(seen, a);
    assert.deepEqual([...knownRows(all, seen, "ar")], [], "both Not known again");
    assert.ok(!keys(a).split(" ").some((k) => seen.has(k)), "and no longer met in texts");
  }
  // Another course's rows are its own: the Egyptian list's 1 is not the Standard list's 1.
  assert.notEqual(rowKey("ar", 1), rowKey("ar-egy", 1));
  // Row marks go in the same synced list, which accepts them on both the computer and the phone.
  assert.ok(rowKey("ar", 172).split("|").length >= 3);
  assert.match(read("app/api/lexicon.py"), /if key\.count\("\|"\) < 2 or len\(key\) > 200:/);
  assert.match(read("mobile/src/js/backend.js"), /if \(key\.split\("\|"\)\.length < 3 \|\| key\.length > 200\) continue;/);
});

test("every other language reads the same alone and in the list too", async () => {
  const { courseLexemes } = await import("../../web/js/courseknowndata.js");
  for (const id of ["es", "en", "de", "fr", "ru", "zh", "ja", "ko", "th"]) {
    const course = JSON.parse(read(`docs/course/${id}/course.json`));
    const lang = course.lang || id;
    const all = course.words.slice(0, 400);
    const whole = courseLexemes(all, lang, []);
    all.forEach((w, i) => assert.deepEqual(whole[i], courseLexemes([w], lang, [])[0], `${id} ${w.n}`));
  }
});

test("the owner's lost ticks (2026-11-30): the conversion to row marks runs again, but never ticks a row taken off", async () => {
  const { rowKey, toConvert } = await import("../../web/js/courseknowndata.js");
  // A copy that had none of the old marks yet ran the conversion once and wrote the synced "done": nothing got a row
  // mark, and every device then skipped it. Now it runs every time on the marks made before the first conversion.
  const old = new Set([3, 7, 12, 40]);     // shown as known by earlier versions (knownIn of the old marks)
  const rows = new Set([7]);               // already has its row mark
  const removed = new Set([rowKey("ar", 12)]); // taken off since (its tombstone)
  assert.deepEqual([...toConvert(old, rows, removed, "ar")].sort((a, b) => a - b), [3, 40]);
  assert.deepEqual([...toConvert(old, rows, new Set([rowKey("ar-egy", 3)]), "ar")].sort((a, b) => a - b), [3, 12, 40], "another course's tombstone");
  assert.equal(toConvert(new Set(), rows, removed, "ar").size, 0);
  // Both sides say which course marks were taken off and which words were first seen after the first conversion
  // (those are never old ticks, so a word seen in a text today doesn't become Known).
  const py = read("app/api/lexicon.py");
  assert.match(py, /deleted = 1 AND key LIKE 'course\|%'/);
  assert.match(py, /MIN\(created_at\) FROM known_lexemes WHERE key LIKE 'course\|%\|known-v2'/);
  assert.match(py, /return \{"keys": keys, "gone": gone, "after": after\}/);
  const phone = read("mobile/src/js/backend.js");
  assert.match(phone, /gone: list\.filter\(\(x\) => x\.deleted && String\(x\.key\)\.startsWith\("course\|"\)\)/);
  assert.match(phone, /after: cut === null \? \[\] : list\.filter/);
  const seen = read("web/js/lexicon/seen.js");
  assert.match(seen, /export async function seenBeforeKeys\(keys\)[\s\S]*known\.has\(k\) && !later\.has\(k\)/);
  assert.match(seen, /export async function removedKeys\(keys\)[\s\S]*gone\.has\(k\) && !known\.has\(k\)/);
});

test("a whole course read a little at a time is read the same, and the page goes on in between", async () => {
  const { courseLexemes, inTurns, pastReadings, readingSteps } = await import("../../web/js/courseknowndata.js");
  const list = Array.from({ length: 120 }, (_, i) => ({ n: i + 1, word: ["la tienda", "correr", "casa", "bien"][i % 4] }));
  let t = 0, rests = 0; const got = await inTurns(readingSteps(list, "es", [], null, 50), { step: 8, clock: () => (t += 1), rest: async () => { rests++; } });
  assert.ok(rests >= 10, `${rests}`); const lex = courseLexemes(list, "es", []);
  assert.deepEqual(got.lex, lex); assert.deepEqual(got.past, pastReadings(list, "es", [], null, 50, lex));
  assert.deepEqual(await inTurns(readingSteps(list, "ar", [])), { lex: null, past: new Map() }, "Arabic without its dictionaries waits");
  const known = read("web/js/components/courseknown.js"); assert.equal((known.match(/courseLexemes\(/g) || []).length, 1, "only the tapped words at once");
});
