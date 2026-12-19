// Content → Conversation as a prompt builder (prototype "converse_prompts"; web/js/convprompt.js, the page in
// web/js/components/convpromptpanel.js). Every choice the page offers must make a whole prompt that stands on its own:
// the language and dialect, the level, the chosen words or the OPI's structure, kind corrections, and feedback in the
// learner's language at the end; and "Open in" must only open each provider's own chat page.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { LEVELS, SCENARIOS, scenario, scenariosOf } from "../../web/js/conversedata.js";
import { languageName } from "../../web/js/converse.js";
import { AI_SITES, ARABIC_VARIETIES, INTERVIEW, MAX_WORDS, OPINIONS, SPANISH_VARIETIES, TOPICS, buildPrompt, drillPoint, isOpinion, opiForm, opiItems, pickWords, settle, summaryOf } from "../../web/js/convprompt.js";
import { readChatWords } from "../../web/js/chatwords.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
/** A repeatable stand-in for chance. */
function dice(seed = 7) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const WORDS = [{ text: "el billete", meaning: "ticket" }, { text: "la maleta", meaning: "suitcase; bag" }, "reservar"];

test("free conversation: the topic, the folder's words with their meanings, the level, the variety, a spoken summary in my language", () => {
  const p = buildPrompt({ mode: "free", topic: "Travel plans", level: "1", variety: "es-ES" }, { lang: "es", explain: "German", words: WORDS, rand: dice() });
  assert.ok(p.includes(languageName("es", "es-ES")), "Spain's Spanish, by name");
  assert.match(p, /THE TOPIC: Travel plans\./);
  assert.match(p, /el billete \(ticket\)/);
  assert.match(p, /la maleta \(suitcase\)/, "a meaning's first sense only");
  assert.match(p, /reservar/);
  assert.match(p, /my level: Level 1, A2 · ILR 1/);
  assert.match(p, /CORRECTIONS, SPOKEN. When I make a real mistake/, "kind corrections, said in passing");
  assert.match(p, /a short spoken summary in German/);
  assert.ok(!/^ME: |paste it into my learning app/m.test(p), "no paste-back block");
  assert.match(p, /Begin now: greet me and open the topic/);
});

test("free conversation with no topic and no words is just a chat about anything", () => {
  const p = buildPrompt({ mode: "free", topic: "Just chat" }, { lang: "fr" });
  assert.match(p, /THE TOPIC: anything at all/);
  assert.ok(!/MY WORDS/.test(p));
  assert.match(p, /spoken summary in English/, "English when the learner's language is not given");
});

test("OPI practice, the whole interview: the mock OPI's structure, the right form for the level", () => {
  assert.equal(opiForm("0"), "2");
  assert.equal(opiForm("2"), "2");
  assert.equal(opiForm("3"), "3");
  assert.equal(opiForm("4"), "3");
  for (const level of ["1", "3"]) {
    const p = buildPrompt({ mode: "opi", item: INTERVIEW, level }, { lang: "es", explain: "Korean", rand: dice(3) });
    assert.match(p, /TEST CONDITIONS\. Until the interview is over: no corrections, no hints/);
    assert.match(p, /\n1\. Warm-up/);
    assert.match(p, /Role-play/);
    assert.match(p, /Wind-down/);
    assert.match(p, /give me my result, spoken in Korean/);
    assert.match(p, /Saved:.*\(this is allowed during the interview\)/, "saving words, even under test conditions");
    assert.ok(!/CORRECTIONS, SPOKEN|HELP\. If I say/.test(p), "nothing corrected or hinted before the end");
    assert.match(p, /not an official rating/);
    assert.ok(p.includes(level === "3" ? "Level checks held: 3 if the probes are held" : "Level checks held: 2 if the probes are held"), `level ${level}: its form's level rule`);
  }
});

test("OPI practice, one task: every task at every level is a whole prompt with its situation, goals and feedback", () => {
  for (const l of LEVELS) {
    const items = opiItems(l.id);
    assert.equal(items[0], INTERVIEW, "the whole interview first");
    assert.deepEqual(items.slice(1), scenariosOf(l.id).map((s) => s.id));
    for (const id of items.slice(1)) {
      const s = scenario(id);
      const p = buildPrompt({ mode: "opi", item: id, level: l.id }, { lang: "es", explain: "Japanese" });
      assert.ok(p.includes(s.you), `${id}: the situation`);
      for (const g of s.goals) assert.ok(p.includes(g), `${id}: goal "${g}"`);
      assert.match(p, /a short spoken summary in Japanese/, `${id}: the summary`);
      assert.match(p, /which of my goals I reached/, `${id}: the goals in the summary`);
      assert.ok(!/^ME: |paste it into my learning app/m.test(p), `${id}: no paste-back block`);
      assert.ok(!/\{[^{}]*\|[^{}]*\}/.test(p), `${id}: every {a|b} is decided`);
      if (s.twist) assert.match(p, /THE COMPLICATION/, `${id}: its complication`);
    }
  }
  assert.equal(SCENARIOS.length, LEVELS.reduce((n, l) => n + opiItems(l.id).length - 1, 0), "every task is offered at its level");
});

test("Arabic: the dialect is named; every Arabic and Spanish choice the page offers makes a prompt", () => {
  for (const v of ARABIC_VARIETIES) {
    const p = buildPrompt({ mode: "free", variety: v.id }, { lang: "ar" });
    assert.ok(p.includes(`in ${languageName("ar", v.id)}`), `ar ${v.id || "MSA"}`);
  }
  for (const v of SPANISH_VARIETIES) assert.ok(buildPrompt({ variety: v.id }, { lang: "es" }).includes(languageName("es", v.id)));
  assert.equal(buildPrompt({}, { lang: "" }), "", "no language, no prompt");
});

test("the choices fall back to defaults a student can copy straight away", () => {
  assert.deepEqual(settle({}, "es"), { mode: "free", level: "2", variety: "es-419", topic: "", item: INTERVIEW, point: "", focus: [] });
  assert.deepEqual(settle({ mode: "x", level: "9", variety: "zz", item: "nope", topic: 3 }, "ar"), { mode: "free", level: "2", variety: "", topic: "", item: INTERVIEW, point: "", focus: [] });
  assert.equal(settle({ level: "3", item: "flight" }).item, INTERVIEW, "a task from another level is not kept");
  assert.equal(settle({ level: "2", item: "flight" }).item, "flight");
  assert.equal(settle({ variety: "lev" }, "fr").variety, "", "a dialect only for its language");
  assert.equal(settle({ topic: "x".repeat(300) }).topic.length, 120);
  assert.deepEqual(summaryOf({ mode: "opi", level: "2", item: "flight" }), ["Scenario based", "Missed flight", "Level 2"]);
  assert.deepEqual(summaryOf({ mode: "opi", level: "2", item: "flight" }, "", {}, true), ["OPI practice", "Missed flight", "Level 2"], "a DLI student sees the test's name");
  assert.deepEqual(summaryOf({}), ["Free conversation", "Just chat", "Level 2"]);
  assert.ok(TOPICS.includes("Just chat"));
});

test("a folder's words: each once, at most twenty, at random when there are more; or only the ticked ones", () => {
  const many = Array.from({ length: 40 }, (_, i) => ({ text: `w${i}`, meaning: `m${i}` }));
  const a = pickWords([...many, ...many], dice(1));
  assert.equal(a.length, MAX_WORDS);
  assert.equal(new Set(a.map((w) => w.text)).size, MAX_WORDS);
  assert.notDeepEqual(a.map((w) => w.text), pickWords(many, dice(2)).map((w) => w.text));
  assert.deepEqual(pickWords(["  ", "⟦hola⟧", "hola"]), [{ text: "hola", meaning: "" }]);
  assert.deepEqual(pickWords(many, dice(1), ["w3", "w1", "nope"]).map((w) => w.text), ["w1", "w3"], "ticked: those, in the folder's order");
  assert.deepEqual(pickWords(many, dice(1), []), [], "none ticked: no words");
  assert.equal(pickWords(many, dice(1), many.slice(0, 30).map((w) => w.text)).length, MAX_WORDS, "many ticked: twenty of them");
  const p = buildPrompt({ mode: "free", picked: ["la maleta"] }, { lang: "es", words: WORDS });
  assert.match(p, /MY WORDS\. I am learning these words: la maleta \(suitcase\)\./, "the prompt has only the ticked word");
});

test("voice mode: spoken sentences, no symbols or ✎ lines, save by voice, a spoken summary, the word list typed after", () => {
  const prompts = [
    buildPrompt({ mode: "free", topic: "Travel plans" }, { lang: "es", explain: "German", words: WORDS }),
    buildPrompt({ mode: "opi", item: "flight", level: "2", variety: "lev" }, { lang: "ar", explain: "German" }),
    buildPrompt({ mode: "opi", item: INTERVIEW, level: "2" }, { lang: "es", explain: "German", rand: dice(4) }),
  ];
  for (const p of prompts) {
    assert.match(p, /WE ARE TALKING, NOT TYPING\. I use your voice mode, so everything you say is read aloud/);
    assert.match(p, /no lists, numbering, headings, symbols, emoji or formatting/);
    assert.ok(!p.includes("✎"), "no written correction lines");
    assert.ok(!/If I send only "\?"/.test(p), "no typed \"?\" hints");
    assert.ok(!/full vowel marks/.test(p), "vowel marks are for writing");
    assert.match(p, /If I say "save" and a word or phrase, say only "Saved:" and the word/);
    assert.match(p, /"stop", "finish" or "done"/);
    assert.match(p, /Finish with: "Type export in this chat to get your word list\."/);
    assert.match(p, /When I type "export" \(in writing, after we talk\), reply in writing/);
    assert.deepEqual(readChatWords(p), [], "the prompt's example line is never read as a word");
    assert.ok(p.lastIndexOf("Begin now") > p.indexOf("END WORDS"), "Begin now comes last");
  }
});

test("a question to debate: the AI asks my view, argues the other side and asks me to defend it", () => {
  assert.ok(OPINIONS.every(isOpinion));
  assert.ok(isOpinion("¿Deberían prohibirse los coches en el centro?"), "a question typed by the student");
  assert.ok(!isOpinion("Travel plans"));
  for (const topic of [OPINIONS[0], "Should we all work four days a week?"]) {
    const p = buildPrompt({ mode: "free", topic }, { lang: "es" });
    assert.ok(p.includes(`THE TOPIC: ${topic}\n`), "the question, with no extra full stop");
    assert.match(p, /THIS TOPIC IS A QUESTION TO DEBATE\. Ask for my opinion first\. Then disagree politely/);
    assert.match(p, /two or three times, each time from a new angle/);
  }
  assert.ok(!/QUESTION TO DEBATE/.test(buildPrompt({ mode: "free", topic: "Travel plans" }, { lang: "es" })));
});

test("Open in: only each provider's own chat page, over https, with nothing in the address", () => {
  assert.deepEqual(AI_SITES.map((s) => s.name), ["ChatGPT", "Claude", "Gemini"]);
  for (const s of AI_SITES) {
    const u = new URL(s.url);
    assert.equal(u.protocol, "https:");
    assert.equal(u.search, "", `${s.name}: no prompt in the address (none of them documents one for the web)`);
    assert.ok(["chatgpt.com", "claude.ai", "gemini.google.com"].includes(u.hostname), s.name);
  }
  const panel = read("web/js/components/convpromptpanel.js");
  assert.match(panel, /<a class="btn cp-site" target="_blank" rel="noopener noreferrer">/, "an ordinary link, opened by the system");
  assert.match(panel, /a\.onclick = \(\) => \{ copy\(\{ quiet: true \}\)/, "the prompt is copied on the same tap");
  assert.ok(!/fetch\(|XMLHttpRequest|api\(\s*["`]\/ai/.test(panel), "the page never calls an AI itself");
});

test("it waits in prototype mode, and every version gets it", () => {
  assert.equal(PROTOTYPES.converse_prompts && PROTOTYPES.converse_prompts.released, true);
  assert.match(read("web/js/components/conversepanel.js"), /if \(feature\("converse_prompts"\)\) return convPromptPanel\(box, lang\);/);
  const build = read("mobile/scripts/build-www.mjs");
  for (const f of ["js/convprompt.js", "js/components/convpromptpanel.js", "css/convprompt.css"]) assert.ok(build.includes(`"${f}"`), `the phones get ${f}`);
  assert.match(read("web/index.html"), /href="\/css\/convprompt\.css"/);
  assert.match(read("mobile/src/index.html"), /href="css\/convprompt\.css"/);
});

// ----- the grammar ladder in the prompts (prototype grammar_ladder, the owner, 2026-12-16) -----
test("a grammar drill: the picked point, else the next one at the level not ticked off; a whole prompt on its own", () => {
  const p = buildPrompt({ mode: "grammar", level: "2", point: "es.ser-estar" }, { lang: "es" });
  assert.ok(p.includes("SHORT SPEAKING DRILL"), "a drill");
  assert.ok(/ser.*estar|estar.*ser/i.test(p), "on the picked point");
  assert.ok(p.includes("Spanish"), "names the language");
  assert.deepEqual(summaryOf({ mode: "grammar", level: "2", point: "es.ser-estar" }, "es").slice(0, 1), ["Grammar practice"]);
  const ch = settle({ mode: "grammar", level: "2" }, "es");
  assert.equal(ch.point, "", "nothing picked is kept as nothing");
  const first = drillPoint(ch, "es");
  assert.equal(first.level, "2", "the first offered is at the learner's level");
  assert.equal(summaryOf(ch, "es")[1], first.title);
  const next = drillPoint(ch, "es", { [first.id]: "2026-12-16" });
  assert.notEqual(next.id, first.id, "a point ticked off is not offered again");
  assert.ok(buildPrompt(ch, { lang: "es", done: { [first.id]: "2026-12-16" } }).includes(next.title), "the prompt drills the next one");
});

test("points ticked to focus on go into free chat, OPI tasks and the interview; unknown ones are dropped; three at most", () => {
  const focus = ["es.ser-estar", "es.skill.story", "nope.x", "es.skill.opinion", "es.skill.register"];
  assert.deepEqual(settle({ focus }, "es").focus, ["es.ser-estar", "es.skill.story", "es.skill.opinion"]);
  const free = buildPrompt({ mode: "free", focus }, { lang: "es" });
  assert.ok(free.includes("MY FOCUS THIS TIME"));
  assert.ok(free.includes("Tell a story"));
  const opi = buildPrompt({ mode: "opi", level: "2", item: INTERVIEW, focus }, { lang: "es" });
  assert.ok(opi.includes("MY FOCUS THIS TIME, quietly"));
  assert.ok(opi.indexOf("MY FOCUS THIS TIME") < opi.lastIndexOf("Begin"), "before the interview starts");
  assert.ok(!buildPrompt({ mode: "free" }, { lang: "es" }).includes("MY FOCUS"), "none ticked, none asked for");
  assert.deepEqual(settle({ focus: ["es.ser-estar"] }, "fr").focus, [], "another language's points are dropped");
});
