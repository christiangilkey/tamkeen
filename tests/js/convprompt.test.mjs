// Content → Conversation as a prompt builder (prototype "converse_prompts"; web/js/convprompt.js, the page in
// web/js/components/convpromptpanel.js). Every choice the page offers must make a whole prompt that stands on its own:
// the language and dialect, the level, the chosen words or the OPI's structure, kind corrections, and feedback in the
// learner's language at the end; and "Open in" must only open each provider's own chat page.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { LEVELS, SCENARIOS, scenario, scenariosOf } from "../../web/js/conversedata.js";
import { languageName } from "../../web/js/converse.js";
import { AI_SITES, ARABIC_VARIETIES, INTERVIEW, MAX_WORDS, SPANISH_VARIETIES, TOPICS, buildPrompt, opiForm, opiItems, pickWords, settle, summaryOf } from "../../web/js/convprompt.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
/** A repeatable stand-in for chance. */
function dice(seed = 7) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const WORDS = [{ text: "el billete", meaning: "ticket" }, { text: "la maleta", meaning: "suitcase; bag" }, "reservar"];

test("free conversation: the topic, the folder's words with their meanings, the level, the variety, feedback in my language", () => {
  const p = buildPrompt({ mode: "free", topic: "Travel plans", level: "1", variety: "es-ES" }, { lang: "es", explain: "German", words: WORDS, rand: dice() });
  assert.ok(p.includes(languageName("es", "es-ES")), "Spain's Spanish, by name");
  assert.match(p, /THE TOPIC: Travel plans\./);
  assert.match(p, /el billete \(ticket\)/);
  assert.match(p, /la maleta \(suitcase\)/, "a meaning's first sense only");
  assert.match(p, /reservar/);
  assert.match(p, /my level: Level 1, A2 · ILR 1/);
  assert.match(p, /HOW TO CORRECT ME/, "kind corrections after each message");
  assert.match(p, /written in German, kindly and briefly/);
  assert.match(p, /starting with any of my words I got wrong or never managed to use/);
  assert.ok(!/^ME: |paste it into my learning app/m.test(p), "no paste-back block: the feedback is read");
  assert.match(p, /Begin now: greet me and open the topic/);
});

test("free conversation with no topic and no words is just a chat about anything", () => {
  const p = buildPrompt({ mode: "free", topic: "Just chat" }, { lang: "fr" });
  assert.match(p, /THE TOPIC: anything at all/);
  assert.ok(!/MY WORDS/.test(p));
  assert.match(p, /written in English/, "English when the learner's language is not given");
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
    assert.match(p, /give me my result, written in Korean/);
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
      assert.match(p, /written in Japanese, kindly and briefly/, `${id}: feedback`);
      assert.match(p, /Say which of my goals I reached/, `${id}: the goals in the feedback`);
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
  assert.deepEqual(settle({}, "es"), { mode: "free", level: "2", variety: "es-419", topic: "", item: INTERVIEW });
  assert.deepEqual(settle({ mode: "x", level: "9", variety: "zz", item: "nope", topic: 3 }, "ar"), { mode: "free", level: "2", variety: "", topic: "", item: INTERVIEW });
  assert.equal(settle({ level: "3", item: "flight" }).item, INTERVIEW, "a task from another level is not kept");
  assert.equal(settle({ level: "2", item: "flight" }).item, "flight");
  assert.equal(settle({ variety: "lev" }, "fr").variety, "", "a dialect only for its language");
  assert.equal(settle({ topic: "x".repeat(300) }).topic.length, 120);
  assert.deepEqual(summaryOf({ mode: "opi", level: "2", item: "flight" }), ["OPI practice", "Missed flight", "Level 2"]);
  assert.deepEqual(summaryOf({}), ["Free conversation", "Just chat", "Level 2"]);
  assert.ok(TOPICS.includes("Just chat"));
});

test("a folder's words: each once, at most fifteen, in a random order", () => {
  const many = Array.from({ length: 40 }, (_, i) => ({ text: `w${i}`, meaning: `m${i}` }));
  const a = pickWords([...many, ...many], dice(1));
  assert.equal(a.length, MAX_WORDS);
  assert.equal(new Set(a.map((w) => w.text)).size, MAX_WORDS);
  assert.notDeepEqual(a.map((w) => w.text), pickWords(many, dice(2)).map((w) => w.text));
  assert.deepEqual(pickWords(["  ", "⟦hola⟧", "hola"]), [{ text: "hola", meaning: "" }]);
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
  assert.equal(PROTOTYPES.converse_prompts && PROTOTYPES.converse_prompts.released, false);
  assert.match(read("web/js/components/conversepanel.js"), /if \(feature\("converse_prompts"\)\) return convPromptPanel\(box, lang\);/);
  const build = read("mobile/scripts/build-www.mjs");
  for (const f of ["js/convprompt.js", "js/components/convpromptpanel.js", "css/convprompt.css"]) assert.ok(build.includes(`"${f}"`), `the phones get ${f}`);
  assert.match(read("web/index.html"), /href="\/css\/convprompt\.css"/);
  assert.match(read("mobile/src/index.html"), /href="css\/convprompt\.css"/);
});
