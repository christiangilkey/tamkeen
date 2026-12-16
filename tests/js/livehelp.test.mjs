// The live conversation helper (prototype "live_helper", the owner, 2026-12-16; web/js/livehelp.js, the screen in
// web/js/components/livehelper.js): what the suggestion request says, how answers are tidied, what counts as noise,
// and that it only ever hears the AI out loud (never the learner's AI account).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { GROQ_TURBO, KEEP_LINES, SUGGESTIONS, cleanHelp, helpLevel, helpPrompt, isNoise, sentencesOf } from "../../web/js/livehelp.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("it is a prototype until the owner releases it, and the page checks it", () => {
  assert.equal(PROTOTYPES.live_helper.released, false);
  assert.ok(read("web/js/components/convpromptpanel.js").includes('feature("live_helper")'));
});

test("the request: the language, the level, the topic, the focus points, the partner's last lines only", () => {
  const heard = Array.from({ length: 30 }, (_, i) => `línea ${i}`);
  const r = helpPrompt({ lang: "es", variety: "es-419", explain: "French", level: "1", topic: "Food", heard, fresh: "¿Qué comiste ayer?", focus: [{ title: "Past tense" }] });
  assert.ok(r.system.includes("Spanish"));
  assert.ok(r.system.includes("What they are talking about: Food."));
  assert.ok(r.system.includes("Past tense"));
  assert.ok(r.system.includes('"meaning" in French'));
  assert.ok(r.user.includes("¿Qué comiste ayer?"));
  assert.ok(!r.user.includes("línea 17"), "older lines are left out");
  assert.ok(r.user.includes(`línea ${30 - 1}`));
  assert.equal(r.user.split("\n").filter((l) => l.startsWith("línea")).length, KEEP_LINES);
  assert.ok(r.schema && r.maxTokens);
  assert.ok(helpPrompt({ lang: "ar", level: "0" }).system.includes("full vowel marks"), "beginners in Arabic get vowels");
  assert.ok(!helpPrompt({ lang: "ar", level: "3" }).system.includes("full vowel marks"));
});

test("heard through the microphone, the request sorts the partner's words from the learner's", () => {
  assert.ok(helpPrompt({ lang: "es", mixed: true }).system.includes("may hold the learner's own voice"));
  assert.ok(!helpPrompt({ lang: "es", mixed: false }).system.includes("may hold the learner's own voice"));
});

test("answers are tidied: three ideas at most, known kinds only, nothing empty", () => {
  const a = cleanHelp({ partner: "  Hola,   ¿qué tal? ", ideas: [
    { text: "Bien, ¿y tú?", meaning: "Fine, and you?", kind: "question" },
    { text: "", meaning: "x", kind: "answer" },
    { text: "Ayer comí paella.", meaning: "I ate paella yesterday.", kind: "weird" },
    { text: "a", meaning: "", kind: "focus" },
    { text: "b", meaning: "", kind: "answer" },
  ] });
  assert.equal(a.partner, "Hola, ¿qué tal?");
  assert.equal(a.ideas.length, SUGGESTIONS);
  assert.equal(a.ideas[1].kind, "answer");
  assert.deepEqual(cleanHelp(null), { partner: "", ideas: [] });
});

test("silence and a recogniser's made-up lines are dropped; real speech is kept", () => {
  for (const n of ["", ".", "Thank you for watching!", "[Music]", "شكرا للمشاهدة", "Gracias.", "you", "Subtitles by the Amara.org community"]) assert.ok(isNoise(n), n);
  for (const s of ["¿Qué hiciste el fin de semana?", "كيف حالك اليوم؟", "Gracias por venir, ¿cómo estás?"]) assert.ok(!isNoise(s), s);
});

test("a long line splits into sentences for the transcript", () => {
  assert.deepEqual(sentencesOf("Hola. ¿Cómo estás? Muy bien"), ["Hola.", "¿Cómo estás?", "Muy bien"]);
  assert.deepEqual(sentencesOf("مرحبا! كيف حالك؟"), ["مرحبا!", "كيف حالك؟"]);
  assert.deepEqual(sentencesOf("  "), []);
  assert.equal(helpLevel("9"), "2");
  assert.equal(helpLevel("0"), "0");
});

test("the cost note is right: Groq turbo, $0.04 an hour", () => {
  assert.equal(GROQ_TURBO.perHour, 0.04);
  assert.ok(Math.abs(GROQ_TURBO.perMinute * 60 - 0.04) < 1e-9);
});

test("the screen hears only out loud: a shared tab or the microphone; it never opens or reads an AI site", () => {
  const src = read("web/js/components/livehelper.js");
  assert.ok(src.includes("getDisplayMedia"));
  assert.ok(src.includes("getUserMedia"));
  assert.ok(!/chatgpt\.com|openai\.com|fetch\(/.test(src), "no requests of its own: hearing and asking go through Tamkeen's services");
  assert.ok(src.includes("getTracks().forEach((tr) => tr.stop())"), "stops the capture when closed");
});
