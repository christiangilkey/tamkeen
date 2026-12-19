// Run with: node --test tests/js/
// Content → Words in the app's language (the main chat, 2026-11-30): the course's title and variety at the top, the
// unit's header line ("Words 151–200 · 0 of 50 in your cards · 3 known", which stayed English in Arabic) and "In my
// cards" beside its icon (translated word by word: "باللغة my بطاقة").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { COURSE_TITLE_KEYS, COURSE_VARIETIES, GRAMMAR_TITLE_KEYS, GRAMMAR_VARIETIES } from "../../web/js/coursenames.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const CODES = ["ar", "ca", "ceb", "de", "es", "fa", "fr", "hi", "it", "ja", "ko", "pt", "ru", "th", "tl", "zh"];
const dicts = Object.fromEntries(CODES.map((c) => [c, JSON.parse(read(`web/i18n/${c}.json`))]));

test("every Basics word course's title and variety is listed, and translated in every language", () => {
  const ids = readdirSync(new URL("../../docs/course/", import.meta.url))
    .filter((id) => existsSync(new URL(`../../docs/course/${id}/course.json`, import.meta.url)));
  let n = 0;
  for (const id of ids) {
    const c = JSON.parse(read(`docs/course/${id}/course.json`));
    if (!Array.isArray(c.words)) continue; // (a grammar course: its own screen)
    n++;
    assert.ok(COURSE_TITLE_KEYS.includes(`Basics course title: ${c.title}`), `${id}: "${c.title}" in coursenames.js`);
    if (c.variety) assert.ok(COURSE_VARIETIES.includes(c.variety), `${id}: "${c.variety}" in coursenames.js`);
    for (const code of CODES) {
      assert.ok(dicts[code][`Basics course title: ${c.title}`], `${id} title in ${code}`);
      if (c.variety) assert.ok(dicts[code][c.variety], `${id} variety in ${code}`);
    }
  }
  assert.ok(n >= 22, "all the word courses");
});

test("a title is never a key of its own, so a Vocab folder of that name is never shown translated", () => {
  for (const key of COURSE_TITLE_KEYS) {
    const title = key.replace("Basics course title: ", "");
    for (const code of CODES) assert.equal(dicts[code][title], undefined, `"${title}" (a folder's name) in ${code}`);
  }
  const panel = read("web/js/components/coursepanel.js");
  assert.match(panel, /head\.querySelector\("h2"\)\.textContent = courseTitle\(course\.title\);/);
  assert.match(panel, /\$\{courseVariety\(course\.variety\)\} · /);
  assert.match(read("web/js/coursecards.js"), /body: \{ name: course\.title \}/, "the folder itself keeps the English title");
});

test("the unit's header line and the card buttons are asked for in the app's language", () => {
  const panel = read("web/js/components/coursepanel.js");
  assert.match(panel, /textContent = t\("Words \{0\}–\{1\} · \{2\} of \{3\} in your cards", unit\.from, unit\.to,/);
  assert.match(panel, /\$\{icon\("check", 15\)\} \$\{esc\(t\("In my cards"\)\)\}/);
  assert.match(panel, /\$\{icon\("check", 14\)\} \$\{esc\(t\("All in your cards"\)\)\}/);
  for (const code of CODES) {
    for (const k of ["Words {0}–{1} · {2} of {3} in your cards", "{0} known", "In my cards", "All in your cards", "Add"]) {
      assert.ok(dicts[code][k], `"${k}" in ${code}`);
    }
  }
  assert.equal(dicts.ar["In my cards"], "في بطاقاتي");
});

// The main chat, 2026-11-30: Content → Grammar's course titles and varieties the same way, by keys of their own.
test("every grammar course explained in English has its title and variety listed and translated; the others are left as written", () => {
  const index = JSON.parse(read("docs/grammar/index.json")).courses;
  let n = 0;
  for (const [id, c] of Object.entries(index)) {
    const course = JSON.parse(read(`docs/grammar/${c.file}`));
    if (course.from !== "en") {
      assert.ok(!GRAMMAR_TITLE_KEYS.includes(`Grammar course title: ${course.title}`), `${id}: written in ${course.from} already`);
      continue;
    }
    n++;
    const key = `Grammar course title: ${course.title}`;
    assert.ok(GRAMMAR_TITLE_KEYS.includes(key), `${id}: "${course.title}" in coursenames.js`);
    assert.ok([...COURSE_VARIETIES, ...GRAMMAR_VARIETIES].includes(course.variety), `${id}: "${course.variety}" in coursenames.js`);
    for (const code of CODES) {
      assert.ok(dicts[code][key], `${id} title in ${code}`);
      assert.ok(dicts[code][course.variety], `${id} variety in ${code}`);
      assert.equal(dicts[code][course.title], undefined, `"${course.title}" is never a key of its own (${code})`);
    }
  }
  assert.equal(n, GRAMMAR_TITLE_KEYS.length, "no title listed that no course has");
  const panel = read("web/js/components/grammarpanel.js");
  assert.match(panel, /const title = mode\(\) === "on" && list \? list\.title : grammarTitle\(course\.title\);/);
  assert.match(panel, /\$\{courseVariety\(course\.variety\)\} · /);
  assert.match(panel, /const source = plainText\(`\$\{course\.title\} · /, "a card's source keeps the course's own title");
});
