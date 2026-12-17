// The live helper's ideas with no AI (web/js/liveideas.js): the written topic chats matched to what the AI said,
// conversation moves for every language, the focus point as a reminder.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FRAMES, TOPIC_IDS, framesOf, hardWord, isQuestion, matchStep, offlineIdeas } from "../../web/js/liveideas.js";
import { CHAT_TOPICS } from "../../web/js/conversedata.js";
import { SUGGESTIONS } from "../../web/js/livehelp.js";

const LANGS = ["es", "ar", "fr", "de", "it", "pt", "ru", "zh", "ja", "ko"];

test("every topic chip has its script id", () => {
  for (const name of CHAT_TOPICS) assert.ok(TOPIC_IDS[name], name);
});

test("every language the helper offers has its conversation moves, complete", () => {
  for (const key of [...LANGS, "ar-lev"]) {
    const f = FRAMES[key];
    assert.ok(f, key);
    for (const k of ["react", "why", "more", "think", "andYou", "repeat", "slow"]) {
      assert.ok(Array.isArray(f[k]) && f[k][0] && f[k][1], `${key} ${k}`);
    }
    assert.equal(f.start.length, 2);
    if (f.word) assert.ok(f.word[0].includes("{w}") && f.word[1].includes("{w}"), key);
  }
  assert.equal(framesOf("ar", "lev"), FRAMES["ar-lev"]);
  assert.equal(framesOf("ar", ""), FRAMES.ar);
  assert.equal(framesOf("xx"), null);
});

test("questions are told apart in every script", () => {
  assert.ok(isQuestion("¿Qué tal tu semana?"));
  assert.ok(isQuestion("شو أكلتك المفضلة؟"));
  assert.ok(isQuestion("你呢？"));
  assert.ok(!isQuestion("Me encanta el cine."));
});

test("the word to ask about is the longest real word", () => {
  assert.equal(hardWord("Qu'est-ce que tu as fait ce week-end ?"), "fait");
  assert.equal(hardWord("Me gusta el cine coreano"), "coreano");
  assert.equal(hardWord("هل تحب الطبخ؟"), "الطبخ");
  assert.equal(hardWord("ok, sí"), "");
});

test("what the AI asked finds the written question, and its answer", () => {
  const step = matchStep("Hola. ¿Sabes cocinar? ¿Qué te sale bien?", { lang: "es" });
  assert.ok(step);
  assert.equal(step.topic, "food");
  const got = offlineIdeas({ lang: "es", heard: ["Hola. ¿Sabes cocinar? ¿Qué te sale bien?"] });
  assert.equal(got.from, "script");
  assert.equal(got.ideas[0].kind, "answer");
  assert.match(got.ideas[0].text, /cocinar/);
  const lev = offlineIdeas({ lang: "ar", variety: "lev", heard: ["شو أكلتك المفضلة؟"] });
  assert.equal(lev.from, "script");
  assert.match(lev.ideas[0].text, /أكلتي/);
});

test("one short shared word is not a match", () => {
  assert.equal(matchStep("¿De qué va?", { lang: "es" }), null);
  assert.equal(offlineIdeas({ lang: "es", heard: ["¿De qué va la película?"] }).from, "frames");
});

test("a topic with nothing heard yet gives that topic's questions", () => {
  const got = offlineIdeas({ lang: "es", topic: "Food" });
  assert.equal(got.from, "topic");
  assert.equal(got.ideas[0].kind, "question");
  assert.equal(got.ideas.length, SUGGESTIONS);
});

test("languages without written chats still get three moves, on what was said", () => {
  for (const lang of LANGS) {
    const q = offlineIdeas({ lang, heard: ["Something you said?"] });
    assert.equal(q.ideas.length, SUGGESTIONS, lang);
    assert.ok(q.ideas.every((i) => i.text && i.meaning && ["answer", "question", "help"].includes(i.kind)), lang);
  }
  const fr = offlineIdeas({ lang: "fr", heard: ["J'adore le cinéma coréen."] });
  assert.equal(fr.ideas[0].text, FRAMES.fr.react[0]);
  assert.ok(fr.ideas.some((i) => i.text.includes("cinéma")));
});

test("asking again brings other lines; the focus point comes as a tip", () => {
  const a = offlineIdeas({ lang: "es", heard: ["Me encanta el cine coreano."], turn: 0 });
  const b = offlineIdeas({ lang: "es", heard: ["Me encanta el cine coreano."], turn: 1 });
  assert.notDeepEqual(a.ideas, b.ideas);
  const focus = [{ title: "Past tense" }, { title: "Comparisons" }];
  assert.equal(offlineIdeas({ lang: "es", heard: ["Hola"], focus, turn: 1 }).tip, "Comparisons");
});

test("nothing heard and no topic: nothing to offer yet; an unknown language: nothing", () => {
  assert.deepEqual(offlineIdeas({ lang: "es" }), { ideas: [], tip: "", from: "" });
  assert.equal(offlineIdeas({ lang: "xx", heard: ["hi?"] }).ideas.length, 0);
});
