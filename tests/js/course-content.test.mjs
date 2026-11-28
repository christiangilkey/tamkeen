// Every basics course other than Arabic (which has its own, stricter checks in course.test.mjs):
// tools/course/<lang>/words.json numbered in order with no word twice, each sentence short, ending like a
// sentence and using its word, each translation marking the word's part once. A language can add its own
// checks in tests/js/course-<lang>.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";

const DIR = new URL("../../tools/course/", import.meta.url);
const langs = readdirSync(DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== "ar" && existsSync(new URL(`${d.name}/words.json`, DIR)))
  .map((d) => d.name);

// Written without spaces between words: their length is counted in characters instead.
const UNSPACED = new Set(["zh", "ja", "th"]);
// Thai writes no full stop at the end of a sentence.
const NO_STOP = new Set(["th"]);
const fold = (s) => String(s).normalize("NFC").toLocaleLowerCase();

for (const lang of langs) {
  const course = JSON.parse(readFileSync(new URL(`${lang}/words.json`, DIR), "utf8"));

  test(`${lang}: numbered in order, with no word twice and nothing missing`, () => {
    assert.equal(course.lang, lang);
    assert.ok(String(course.title || "").trim(), "the course has a title");
    const seen = new Map();
    course.words.forEach((w, i) => {
      assert.equal(w.n, i + 1, `word ${i + 1} is numbered ${w.n}`);
      for (const k of ["word", "meaning", "sentence", "translation", "pos"]) assert.ok(String(w[k] || "").trim(), `${w.n} has no ${k}`);
      const key = `${fold(w.word)}|${w.pos}`;
      assert.ok(!seen.has(key), `${w.word} (${w.pos}) is both word ${seen.get(key)} and word ${w.n}`);
      seen.set(key, w.n);
      assert.ok(w.rank >= w.n, `${w.n}: its frequency rank (${w.rank}) can't be before its place in the course`);
    });
    // Ranks rise within 1-1000 (the old list) and within 1001-3000 (candidates.json, FREQUENCY-3000.md), which
    // starts its own count at 1001: so the check starts again at word 1001.
    // A word that took the place of one the owner took out after the frequency check (2026-11-27) keeps that place
    // and its rank among the candidates: `replaces` names the word it replaced, and the others still rise.
    const ranked = course.words.filter((w) => !w.replaces);
    for (let i = 1; i < ranked.length; i++) {
      if (ranked[i].n === 1001) continue;
      assert.ok(ranked[i].rank > ranked[i - 1].rank, `ranks rise at word ${ranked[i].n}`);
    }
    for (const w of course.words.filter((x) => x.replaces)) {
      assert.ok(w.rank > 1000 && !course.words.some((x) => fold(x.word) === fold(w.replaces)), `${w.n} replaces ${w.replaces}`);
    }
  });

  test(`${lang}: each translation marks the word's part exactly once`, () => {
    for (const w of course.words) assert.match(w.translation, /^[^⟦⟧]*⟦[^⟦⟧]+⟧[^⟦⟧]*$/, `${w.n}: ${w.translation}`);
  });

  test(`${lang}: each sentence is short and ends like a sentence`, () => {
    for (const w of course.words) {
      const s = w.sentence.replace(/[⟦⟧]/gu, "").trim();
      assert.equal(s, w.sentence.replace(/[⟦⟧]/gu, ""), `${w.n}: no spaces round the sentence`);
      if (UNSPACED.has(lang)) {
        const chars = [...s.replace(/[\s\p{P}]/gu, "")].length;
        assert.ok(chars >= 2 && chars <= 30, `${w.n}: ${chars} characters`);
      } else {
        const tokens = s.split(/\s+/);
        assert.ok(tokens.length >= 2 && tokens.length <= 12, `${w.n}: ${tokens.length} words`);
      }
      if (!NO_STOP.has(lang)) assert.match(s, /[.!?。！？।؟…]["”»」』)]?$/u, `${w.n} ends like a sentence`);
    }
  });

  // Where the word is: ⟦ ⟧ round each part that carries its meaning there, so the app lights up that
  // place (not the same letters inside another word: the owner's report after v0.37.0).
  test(`${lang}: each sentence marks its word with ⟦ ⟧`, () => {
    for (const w of course.words) assert.match(w.sentence, /^[^⟦⟧]*(?:⟦[^⟦⟧]+⟧[^⟦⟧]*)+$/u, `${w.n} ${w.word}: ${w.sentence}`);
  });

  // The word as the sentence has it ("went" for "go", "fue" for "ir"): `form`, when it isn't written the same.
  test(`${lang}: each sentence uses its word`, () => {
    for (const w of course.words) {
      const forms = [w.word, ...[].concat(w.form || [])].map(fold);
      const sentence = fold(w.sentence.replace(/[⟦⟧]/gu, ""));
      assert.ok(forms.some((f) => sentence.includes(f)), `${w.n}: “${w.sentence}” doesn't contain ${forms.join(" / ")} (add its form)`);
    }
  });
}

// How the word said alone is voiced, when the voice would read it wrong (build_course.py): text, or an exact
// sound in one of Azure's sound alphabets.
test("each `say` is text or an exact sound the voice understands", () => {
  for (const lang of langs) {
    const course = JSON.parse(readFileSync(new URL(`${lang}/words.json`, DIR), "utf8"));
    for (const w of course.words) {
      if (!("say" in w)) continue;
      const ok = (typeof w.say === "string" && w.say.trim() !== "")
        || (w.say && typeof w.say === "object" && ["ipa", "sapi", "ups", "x-sampa"].includes(w.say.alphabet)
          && typeof w.say.ph === "string" && w.say.ph.trim() !== "");
      assert.ok(ok, `${lang} ${w.n}: say must be text or {alphabet: ipa|sapi|ups|x-sampa, ph}: ${JSON.stringify(w.say)}`);
    }
  }
});

// (An Arabic dialect course, tools/course/ar-<d>, names its own Azure voice in its words.json; a course no voice
// says well enough is built without audio and says "audio": false.)
test("the course languages are ones the build knows a voice for", () => {
  const build = readFileSync(new URL("build_course.py", DIR), "utf8");
  for (const lang of langs) {
    const words = JSON.parse(readFileSync(new URL(`${lang}/words.json`, DIR), "utf8"));
    const own = words.voice;
    if (words.audio === false) assert.ok(!own, `${lang}: a course without audio names no voice`);
    else if (own) assert.ok(["voice", "locale", "name"].every((k) => String(own[k] || "").trim()), `${lang}: its words.json voice needs voice, locale and name`);
    else assert.ok(new RegExp(`"${lang}": \\{"voice"|"${lang}": "`).test(build), `${lang} has no voice in build_course.py`);
  }
});
