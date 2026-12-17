// Test yourself on any content (prototype content_test): what the AI is asked, how its answer is checked, and how a
// long item is split into parts to pick from (web/js/quizai.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ILR_IDS, MAX_WORDS, QUIZ_SCHEMA, linesOf, numberedText, partWords, quizPrompt, readQuizAnswer, sectionsOf } from "../../web/js/quizai.js";

const lines = [
  { n: 1, seg: 0, text: "ذهب أحمد إلى السوق صباحًا.", at: 0, end: 4 },
  { n: 2, seg: 1, text: "اشترى خبزًا وحليبًا.", at: 4, end: 7 },
  { n: 3, seg: 2, text: "ثم عاد إلى البيت.", at: 7, end: 10 },
];

test("the ILR levels run from 0+ to 3+", () => {
  assert.deepEqual(ILR_IDS, ["0+", "1", "1+", "2", "2+", "3", "3+"]);
});

test("the prompt numbers the lines and names the level, the language and the count", () => {
  const p = quizPrompt(lines, { study: "Arabic", level: "2+", count: 5, ask: "English", timed: true });
  assert.match(p.user, /^\[1\] ذهب/);
  assert.match(p.user, /\n\[3\] ثم/);
  assert.match(p.system, /ILR level 2\+/);
  assert.match(p.system, /Write 5 questions/);
  assert.match(p.system, /in English/);
  assert.match(p.system, /recording/);
  assert.equal(p.schema, QUIZ_SCHEMA);
  const q = quizPrompt(lines, { study: "Arabic", level: "nonsense", ask: "Arabic", timed: false });
  assert.match(q.system, /ILR level 2:/); // (an unknown level falls back to 2)
  assert.match(q.system, /text \(paragraph by paragraph\)/);
  assert.doesNotMatch(q.system, /Quote Arabic words only/);
});

test("only the first MAX_WORDS words are sent", () => {
  const many = Array.from({ length: 50 }, (_, k) => ({ n: k + 1, text: Array(200).fill("كلمة").join(" ") }));
  const sent = numberedText(many);
  assert.ok(sent.split(/\s+/).length <= MAX_WORDS + 50);
  assert.match(sent, /^\[1\] /);
  assert.doesNotMatch(sent, /\[31\]/);
});

test("the AI's answer is checked, and the right option is moved with the shuffle", () => {
  const answer = {
    questions: [
      { question: "Where did Ahmed go?", options: ["To the market", "To school", "To work", "Home"], answer: 0, line: 1, why: "Line 1." },
      { question: "where did ahmed go?", options: ["a", "b", "c", "d"], answer: 1, line: 1, why: "" }, // (the same question again)
      { question: "Bad index", options: ["a", "b", "c", "d"], answer: 4, line: 2, why: "" },
      { question: "Too few options", options: ["a", "b"], answer: 0, line: 2, why: "" },
      { question: "Repeated options", options: ["a", "a", "c", "d"], answer: 0, line: 2, why: "" },
      { question: "An empty option", options: ["a", "", "c", "d"], answer: 0, line: 2, why: "" },
      { question: "What did he buy?", options: ["Meat", "Bread and milk", "Fruit", "Rice"], answer: 1, line: 99, why: "" },
      null,
    ],
  };
  let r = 0.99;
  const out = readQuizAnswer(answer, lines, () => (r = (r * 7.3) % 1));
  assert.equal(out.length, 2);
  assert.equal(out[0].options[out[0].right], "To the market");
  assert.equal(out[0].line, 1);
  assert.equal(out[1].options[out[1].right], "Bread and milk");
  assert.equal(out[1].line, null); // (a line that wasn't sent)
  assert.deepEqual([...out[1].options].sort(), ["Bread and milk", "Fruit", "Meat", "Rice"]);
  assert.deepEqual(readQuizAnswer(null, lines), []);
  assert.deepEqual(readQuizAnswer({ questions: "x" }, lines), []);
});

test("the shuffle doesn't always leave the right answer first", () => {
  const answer = { questions: [{ question: "Q", options: ["right", "w1", "w2", "w3"], answer: 0, line: 1, why: "" }] };
  const places = new Set();
  for (let k = 0; k < 40; k++) places.add(readQuizAnswer(answer, lines)[0].right);
  assert.ok(places.size > 1);
});

test("a transcript becomes numbered lines, without empty ones", () => {
  const got = linesOf({ segments: [{ idx: 5, start: 1.5, end: 3, text: " مرحبا  بك " }, { idx: 6, start: 3, end: 4, text: "  " }, { idx: 7, start: 4, end: 6, text: "شكرا" }] });
  assert.deepEqual(got, [
    { n: 1, seg: 5, text: "مرحبا بك", at: 1.5, end: 3 },
    { n: 2, seg: 7, text: "شكرا", at: 4, end: 6 },
  ]);
  assert.deepEqual(linesOf(null), []);
  assert.equal(partWords(lines, 0, 1), 8);
  assert.equal(partWords(lines, 2, 2), 4);
});

test("long items come in parts: chapters, 5-minute stretches or 60 paragraphs", () => {
  assert.deepEqual(sectionsOf([]), []);
  assert.equal(sectionsOf(lines, { timed: true }).length, 1);
  const talk = Array.from({ length: 200 }, (_, k) => ({ n: k + 1, text: "x", at: k * 10, end: k * 10 + 10 })); // (33 minutes)
  const parts = sectionsOf(talk, { timed: true });
  assert.equal(parts.length, 7);
  assert.deepEqual(parts[0], { from: 0, to: 30, title: "" });
  assert.equal(parts.at(-1).to, 200);
  const text = Array.from({ length: 130 }, (_, k) => ({ n: k + 1, text: `p${k}`, at: k, end: k + 1 }));
  assert.deepEqual(sectionsOf(text, { timed: false }).map((s) => [s.from, s.to]), [[0, 60], [60, 120], [120, 130]]);
  const book = sectionsOf(text, { timed: false, starts: [3, 50, 100] });
  assert.deepEqual(book.map((s) => [s.from, s.to, s.title]), [[0, 3, ""], [3, 50, "p3"], [50, 100, "p50"], [100, 130, "p100"]]);
});

test("the Test button only shows in prototype mode, and its files go to every version", () => {
  const lib = readFileSync(new URL("../../web/js/pages/library.js", import.meta.url), "utf8");
  assert.match(lib, /if \(feature\("content_test"\)\) line\.append\(testButton/);
  const proto = readFileSync(new URL("../../web/js/prototype.js", import.meta.url), "utf8");
  assert.match(proto, /content_test: \{[^\n]*released: false/);
  const www = readFileSync(new URL("../../mobile/scripts/build-www.mjs", import.meta.url), "utf8");
  assert.match(www, /"js\/quizai\.js"/);
  assert.match(www, /"js\/components\/contenttest\.js"/);
});
