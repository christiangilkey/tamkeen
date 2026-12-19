// "Start with the 50 most common words" (web/js/review/startwords.js): the one button for a learner with no words at
// all, on Games, Battle, the farm, the pond and Vocab. Added by the tap only, never by itself.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dliStart, firstWords, startCourseId, startNote } from "../../web/js/review/startlist.js";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const start = read("web/js/review/startwords.js");
const home = read("web/js/pages/home.js");
const vocab = read("web/js/pages/vocab.js");
const review = read("web/js/pages/review.js");
const battle = read("web/js/game/battle-ui.js");
const pond = read("web/js/game/fishing-ui.js");
const courses = JSON.parse(read("docs/course/index.json")).courses;
const DLI = { dli_student: "on", dli_language: "es", dli_key: "A".repeat(43) + "=" };

test("the list is the study language's own, an Arabic dialect's when that was chosen, or none (Latin)", () => {
  for (const lang of ["es", "ja", "ar"]) assert.equal(startCourseId(lang, courses), lang);
  assert.equal(startCourseId("ar", courses, "lev"), "ar-lev");
  assert.equal(startCourseId("ar", courses, "no-such"), "ar");
  assert.equal(startCourseId("la", courses), "");
  assert.equal(startCourseId("es", null), "");
});

test("every list there is starts with 50 words, as the button says", () => {
  for (const id of Object.keys(courses)) {
    assert.equal(firstWords(JSON.parse(read(`docs/course/${id}/course.json`))).length, 50, id);
  }
});

test("offline, a list that fails and no list each say what to do next", () => {
  assert.match(startNote("offline", "es"), /offline.*try again/i);
  assert.match(startNote("failed", "es"), /try again/i);
  assert.match(startNote("none", "la"), /Latin.*Add words/);
  assert.equal(startNote("", "es"), "");
});

test("words are added by the tap and by nothing else, and never to somebody who has some", () => {
  assert.equal((start.match(/addFirstWords\(\)/g) || []).length, 2, "its definition, and the button's onclick");
  assert.match(start, /go\.onclick = async \(\) => \{[\s\S]*?await addFirstWords\(\)/);
  assert.match(start, /if \(have\.length\) return \{ state: "have"/);
  for (const s of [home, vocab, review, battle, pond]) assert.doesNotMatch(s, /addFirstWords/);
});

test("every screen offers it only when there are no words at all", () => {
  assert.match(home, /if \(words\.length \|\| !box\.isConnected\) return;/);
  assert.match(vocab, /if \(!all\.length && !st\.q\)[^\n]*startButton\(\)/);
  assert.match(review, /if \(!allWords\.length && !session\.answered\) \{ finishEmpty\(\); return; \}/);
  assert.match(battle, /if \(gate\.id === "words" && !gate\.have\)/);
  assert.match(pond, /if \(!saved\) \{/);
  assert.match(review, /All caught up/, "words, but none left now: as before");
});

test("Games: one line and one button, gone once there are words; not the old block of things to start with", () => {
  const block = home.slice(home.indexOf("async function startBlock"), home.indexOf("export async function render"));
  assert.equal((block.match(/<p>/g) || []).length, 1);
  assert.equal((block.match(/startWords\(/g) || []).length, 1);
  assert.doesNotMatch(block, /<a |<button|href|library|podcast|video/i);
  assert.match(block, /addEventListener\(ADDED_EVENT, \(\) => \{ box\.hidden = true; \}/);
  assert.match(start, /dispatchEvent\(new CustomEvent\(ADDED_EVENT\)\)/);
  assert.match(home, /<div id="first-words" class="first-words" hidden><\/div>/, "hidden until it is known there are none");
});

test("a DLI student in their DLI language is sent to their course, not to our list", () => {
  assert.equal(dliStart("es", DLI), true);
  assert.equal(dliStart("ja", DLI), false, "another language: the usual list");
  assert.equal(dliStart("es", { ...DLI, dli_student: "" }), false);
  assert.equal(dliStart("es", {}), false);
  const branch = start.slice(start.indexOf("if (dliHere())"), start.indexOf('const label = t("Start with'));
  assert.match(branch, /Open your DLI course/);
  assert.match(branch, /return el;/);
  assert.doesNotMatch(branch, /addFirstWords/);
});
