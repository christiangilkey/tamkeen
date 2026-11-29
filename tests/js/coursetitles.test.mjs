// The frequency-word courses are "<Language> words" (the owner, 2026-11-29: "Spanish basics" becomes "Spanish words", and
// every language to match). Cards and folders made under the old "<Language> basics" title still count as the course's.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { courseTitles, markUpdates } from "../../web/js/coursedata.js";
import { dialectOfCard } from "../../web/js/dialectvoice.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url));
const index = JSON.parse(read("docs/course/index.json"));

test("every course is called \"<Language> words\", the same in the index, the course file and its word list", () => {
  for (const [id, row] of Object.entries(index.courses)) {
    assert.match(row.title, / words$/, id);
    const body = read(`docs/course/${row.file}`);
    assert.equal(JSON.parse(body).title, row.title, `${id}: course.json`);
    assert.equal(body.length, row.bytes, `${id}: bytes`);
    assert.equal(createHash("sha256").update(body).digest("hex"), row.sha256, `${id}: sha256`);
    assert.equal(JSON.parse(read(`tools/course/${id}/words.json`)).title, row.title, `${id}: words.json`);
  }
  assert.equal(index.courses.es.title, "Spanish words");
});

test("the old title still counts: its folder and its cards", () => {
  assert.deepEqual(courseTitles({ title: "Spanish words" }), ["Spanish words", "Spanish basics"]);
  const course = { title: "Arabic words", words: [{ n: 13, sentence: "هٰذِهِ ⟦الْهَدِيَّةُ⟧ لَكَ." }] };
  const cards = [{ id: 1, episode_title: "Arabic basics · word 13", sentence: "هٰذِهِ الْهَدِيَّةُ لَكَ." },
    { id: 2, episode_title: "Arabic words · word 13", sentence: "هٰذِهِ الْهَدِيَّةُ لَكَ." },
    { id: 3, episode_title: "Spanish basics · word 13", sentence: "hola" }];
  assert.deepEqual(markUpdates(course, cards).map((u) => u.id), [1, 2]);
  assert.equal(dialectOfCard({ language: "ar", source: "Iraqi basics · word 3" }), "irq");
  assert.equal(dialectOfCard({ language: "ar", source: "Iraqi words · word 3" }), "irq");
  const panel = read("web/js/components/coursepanel.js").toString();
  assert.match(panel, /courseTitles\(course\)\.map\(\(name\) => folders\.find\(\(f\) => f\.name === name\)\)\.find\(Boolean\)/);
});
