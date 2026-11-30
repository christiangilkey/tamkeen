// Conversations v2 (prototype conversations_v2; web/js/converse2.js): the changed words worked out by the app, the
// folder words spotted in a free chat, the better version after every reply, the warm-up, Copy prompt v2 and the
// block pasted back, and the little XP for a finished conversation (game/rules.js "conversation").
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { newTalk } from "../../web/js/converse.js";
import { TURN2_SCHEMA, WARMUP_SCHEMA, applyOpening2, applyTurn2, chatHintPrompt, chatPastePrompt, cleanSummary, cleanTurn2, cleanWarmup, newChat,
  openingPrompt2, parsePasted, pastePrompt2, replies, spotWords, summaryPrompt, turnPrompt2, warmupPrompt, wordDiff, wordsSummary } from "../../web/js/converse2.js";
import { earn, newState } from "../../web/js/game/rules.js";

const dice = (seed = 7) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const answer = (more = {}) => ({ reply: "¿A qué hora llamó?", reply_meaning: "What time did you call?", better: "", better_meaning: "", why: [], natural: true,
  done: [], effort: "ok", off: false, end: false, ...more });
const changed = (parts, key) => parts.filter((p) => p[key]).map((p) => p.t);

test("the changed words are the app's own count: only real words, in place, the sentence kept exactly", () => {
  const mine = "Sí, yo hice la reserva ayer por teléfono, por dos personas.";
  const better = "Sí, hice la reserva ayer por teléfono, para dos personas.";
  const d = wordDiff(mine, better, "es");
  assert.equal(d.mine.map((p) => p.t).join(""), mine, "the pieces give the sentence back");
  assert.equal(d.better.map((p) => p.t).join(""), better);
  assert.deepEqual(changed(d.mine, "del"), ["yo", "por"]);
  assert.deepEqual(changed(d.better, "ins"), ["para"]);
  // the first "por" (por teléfono) is kept; the second one is the change
  const pors = d.mine.filter((p) => p.t === "por");
  assert.deepEqual(pors.map((p) => p.del), [false, true]);
  // capitals, punctuation and Arabic vowel marks are not changes
  assert.deepEqual(changed(wordDiff("hola, ¿Qué tal", "Hola. ¿qué tal?", "es").better, "ins"), []);
  assert.deepEqual(changed(wordDiff("كَتَبَ الولدُ", "كتب الولد", "ar").mine, "del"), []);
  // Arabic: one word swapped
  assert.deepEqual(changed(wordDiff("أريد أعمل شوربة", "بدي أعمل شوربة", "ar").mine, "del"), ["أريد"]);
  // languages written without spaces: by character
  assert.deepEqual(changed(wordDiff("我想要一个咖啡", "我想要一杯咖啡", "zh").better, "ins"), ["杯"]);
  assert.deepEqual(changed(wordDiff("コーヒーを飲む", "コーヒーが飲みたい", "ja").better, "ins"), ["が", "み", "た", "い"]);
});

test("folder words: found whole, in their forms nearby, never by a loose match", () => {
  const words = ["la reserva", "el camarero", "mientras tanto", "pedir"];
  assert.deepEqual(spotWords("No veo ninguna reserva.", words, "es"), [0], "the article left out");
  assert.deepEqual(spotWords("Tenemos dos reservas.", words, "es"), [0], "a plural");
  assert.deepEqual(spotWords("Yo reservé ayer.", words, "es"), [], "another word of the family is not counted");
  assert.deepEqual(spotWords("Y mientras tanto, ¿qué hacemos?", words, "es"), [2], "a phrase whole");
  assert.deepEqual(spotWords("tanto mientras", words, "es"), [], "a phrase in the wrong order is not");
  assert.deepEqual(spotWords("Voy a pedir la cuenta", words, "es"), [3]);
  // Arabic: "the" and the little words written on in front are left out
  assert.deepEqual(spotWords("لأنه الجو بارد وبالعدس", ["جو", "عدس", "طبخ"], "ar"), [0, 1]);
  // Chinese: inside the line
  assert.deepEqual(spotWords("我们去火车站吧", ["火车站", "飞机"], "zh"), [0]);
});

test("a free chat: the topic and the words are in what the AI is told; which words came up is counted per side", () => {
  const talk = newChat({ lang: "es", explain: "English", topic: "Mi semana", words: ["la reserva", "el camarero", "aprovechar", "la reserva", " "], level: "2" });
  assert.deepEqual(talk.words, ["la reserva", "el camarero", "aprovechar"], "words once each, blanks dropped");
  const open = openingPrompt2(talk);
  assert.equal(open.schema, TURN2_SCHEMA);
  assert.match(open.system, /THE TOPIC: Mi semana/);
  assert.match(open.system, /WORDS TO WORK IN.*la reserva, el camarero, aprovechar/);
  assert.match(open.system, /Never force one in/);
  assert.match(open.system, /There are no goals here/);
  assert.match(open.system, /"better".*"natural" to true/s);
  applyOpening2(talk, answer({ reply: "Hola, ¿qué tal tu semana? ¿Hiciste alguna reserva?" }));
  const p = turnPrompt2(talk, "Muy bien, ayer fui con mi amigo.");
  assert.match(p.user, /not used yet.*el camarero, aprovechar/, "only the words not yet met are reminded");
  assert.doesNotMatch(p.user, /Goals ticked/);
  applyTurn2(talk, "Muy bien. Quiero aprovechar el fin de semana.", answer({ reply: "¡Qué bien! El camarero de mi café también." }));
  const sum = wordsSummary(talk);
  assert.deepEqual(sum, { used: ["aprovechar"], heard: ["la reserva", "el camarero"], missed: [] });
  // an empty topic is "anything"
  assert.match(openingPrompt2(newChat({ lang: "fr" })).system, /THE TOPIC: anything at all/);
});

test("a better version after every reply: a fix with its reasons, or another way when it was already natural", () => {
  const talk = newTalk("booking", { lang: "es", explain: "English", rand: dice() });
  const open = openingPrompt2(talk);
  assert.match(open.system, /WHO YOU ARE: the night receptionist/, "a scenario keeps its role and facts (converse.js)");
  assert.match(open.system, /In "better", give the learner's last message/);
  assert.doesNotMatch(open.system, /In "correction"/, "the first version's correction rule is replaced");
  applyOpening2(talk, answer({ reply: "Buenas noches. No veo ninguna reserva." }));
  const fix = applyTurn2(talk, "Sí, yo hice la reserva ayer por dos personas.", answer({ better: "Sí, hice la reserva ayer para dos personas.", natural: false,
    why: ["para: a table for two", "leave out yo", "a third reason is too many"], better_meaning: "Yes, I booked yesterday for two.", done: ["g1", "nope"] }));
  assert.equal(fix.natural, false);
  assert.deepEqual(fix.why, ["para: a table for two", "leave out yo"], "two reasons at most");
  const mine = talk.turns[talk.turns.length - 2];
  assert.equal(mine.better, "Sí, hice la reserva ayer para dos personas.");
  assert.equal(mine.fix, mine.better, "the first version's debrief still sees the fix");
  assert.deepEqual(talk.done, ["g1"], "goals as before: unknown ids dropped");
  // already natural, with another way to say it
  const nat = applyTurn2(talk, "Aquí tiene la confirmación.", answer({ better: "Mire, aquí está la confirmación.", natural: true, why: ["ignored"] }));
  assert.equal(nat.natural, true);
  assert.equal(nat.better, "Mire, aquí está la confirmación.");
  assert.deepEqual(nat.why, [], "no reasons when it was natural");
  // the learner's own words again is no suggestion at all
  const same = cleanTurn2(answer({ better: "aquí tiene la confirmación", natural: false, why: ["x"] }), talk, "Aquí tiene la confirmación.");
  assert.equal(same.better, "");
  assert.equal(same.natural, true);
  assert.throws(() => cleanTurn2({}, talk, "hola"), /no reply/);
  // the feedback page's list: a rejected suggestion counts as fine
  talk.turns.find((x) => x.who === "you" && !x.natural).rejected = true;
  assert.deepEqual(replies(talk).map((r) => [r.natural, r.rejected]), [[false, true], [true, false]]);
  // the complication still comes when the app says so
  assert.match(turnPrompt2(talk, "¿Y ahora?", { twist: true }).user, /bring this in with your reply/);
});

test("the warm-up: one point, two examples, three things to say; tidied", () => {
  const talk = newTalk("booking", { lang: "ar", variety: "lev", explain: "English", rand: dice() });
  const p = warmupPrompt(talk);
  assert.equal(p.schema, WARMUP_SCHEMA);
  assert.match(p.system, /Levantine|Damascus/);
  assert.match(p.system, /ONE phrase or grammar point/);
  assert.equal(cleanWarmup({ point: "", examples: [{ text: "x", meaning: "y" }] }), null);
  const w = cleanWarmup({ point: " acabar de + infinitive ", point_meaning: "Just did it.",
    examples: [{ text: "Acabo de llegar.", meaning: "I've just arrived." }, { text: "", meaning: "dropped" }, { text: "Acabamos de pedir.", meaning: "We've just ordered." }, { text: "third", meaning: "" }],
    practice: [{ prompt: "I've just arrived.", answer: "Acabo de llegar.", answer_meaning: "I've just arrived." }, { prompt: "no answer", answer: "" }] });
  assert.equal(w.point, "acabar de + infinitive");
  assert.deepEqual(w.examples.map((e) => e.text), ["Acabo de llegar.", "Acabamos de pedir."]);
  assert.equal(w.practice.length, 1);
});

test("the end: a summary and phrases; the hint in a free chat", () => {
  const talk = newChat({ lang: "es", explain: "English", topic: "comida" });
  applyOpening2(talk, answer());
  applyTurn2(talk, "Me gusta la paella.", answer());
  const p = summaryPrompt(talk);
  assert.match(p.system, /a free conversation about: comida/);
  assert.match(p.user, /LEARNER: Me gusta la paella\./);
  assert.match(p.user, /OTHER:/);
  const s = cleanSummary({ summary: " Good. ", phrases: [{ text: "¡Qué rico!", meaning: "Yummy!" }, { text: "" }, { text: "a" }, { text: "b" }, { text: "c" }] });
  assert.equal(s.summary, "Good.");
  assert.equal(s.phrases.length, 3);
  const h = chatHintPrompt(talk);
  assert.match(h.system, /keeps the chat going/);
  assert.deepEqual(h.schema.required, ["clue", "starter", "full", "full_meaning"]);
});

test("Copy prompt v2: a better version after every message and the TAMKEEN block; pasting it back is read leniently", () => {
  const opts = { lang: "es", explain: "English", rand: dice() };
  const p = pastePrompt2("booking", opts);
  assert.match(p, /BETTER VERSIONS\. After your reply, on a new line starting with "✎"/);
  assert.doesNotMatch(p, /^CORRECTIONS\./m, "the first version's corrections line is replaced");
  assert.match(p, /\nTAMKEEN\nME: /);
  assert.ok(p.indexOf("TAMKEEN") < p.indexOf("Begin now:"), "the block comes before the start");
  assert.equal(pastePrompt2("nope", opts), "");
  const c = chatPastePrompt({ lang: "fr", explain: "English", topic: "le cinéma", words: ["la séance"] });
  assert.match(c, /THE TOPIC: le cinéma/);
  assert.match(c, /I am learning these words: la séance/);
  assert.match(c, /\nTAMKEEN\n/);

  const pasted = [
    "Great conversation! Here is your summary.",
    "```", "**TAMKEEN**",
    "1. ME: Sí, yo hice la reserva ayer",
    "BETTER: Sí, hice la reserva ayer",
    "WHY: Spanish leaves out yo.",
    "- ME: \"Gracias\"", "BETTER: Gracias", "WHY: natural",
    "ME: Hasta luego", "BETTER: Nos vemos", "WHY: natural",
    "PHRASE: ¿Me trae la cuenta? = Could I have the bill?",
    "GOALS: 3/4", "END", "```",
  ].join("\n");
  const r = parsePasted(pasted);
  assert.equal(r.replies.length, 3);
  assert.deepEqual(r.replies[0], { said: "Sí, yo hice la reserva ayer", better: "Sí, hice la reserva ayer", why: ["Spanish leaves out yo."], natural: false });
  assert.deepEqual(r.replies[1], { said: "Gracias", better: "", why: [], natural: true }, "the same words: nothing to show");
  assert.deepEqual(r.replies[2], { said: "Hasta luego", better: "Nos vemos", why: [], natural: true }, "natural, with another way");
  assert.deepEqual(r.phrases, [{ text: "¿Me trae la cuenta?", meaning: "Could I have the bill?" }]);
  assert.deepEqual(r.goals, { done: 3, total: 4 });
  assert.equal(parsePasted("no block here"), null);
  // the last block wins (the AI may repeat it)
  assert.equal(parsePasted("TAMKEEN\nME: a\nEND\nTAMKEEN\nME: b\nBETTER: c\nWHY: d\nEND").replies[0].said, "b");
});

test("a little XP for a finished conversation: three replies or more, once each, fading through the day", () => {
  const s = newState(5);
  const now = new Date("2026-11-29T10:00:00");
  assert.equal(earn(s, { type: "conversation", key: "booking:1", replies: 2 }, { now }), null, "two replies: not yet a conversation");
  const r = earn(s, { type: "conversation", key: "booking:1", replies: 6 }, { now });
  assert.ok(r && r.xp >= 20 && r.xp <= 80, `a little XP (${r && r.xp})`);
  assert.equal(earn(s, { type: "conversation", key: "booking:1", replies: 9 }, { now }), null, "the same conversation pays once");
  const more = earn(s, { type: "conversation", key: "free:2", replies: 40 }, { now });
  assert.ok(more.xp <= r.xp + 2 * 14 + 5, "replies past twenty don't add more");
  assert.equal(s.stats.talks, 2);
  for (let i = 0; i < 20; i++) earn(s, { type: "conversation", key: `x:${i}`, replies: 5 }, { now });
  assert.equal(earn(s, { type: "conversation", key: "late", replies: 5 }, { now }), null, "many in a day stop paying");
});

test("Conversations v2 is a prototype, and its screens stay on the study side", () => {
  const proto = readFileSync(new URL("../../web/js/prototype.js", import.meta.url), "utf8");
  assert.match(proto, /conversations_v2: \{[^\n]*released: (false|true)/);
  const panel = readFileSync(new URL("../../web/js/components/conversepanel.js", import.meta.url), "utf8");
  assert.match(panel, /feature\("conversations_v2"\)/, "the first version hands over only when the prototype is on");
  const ui = readFileSync(new URL("../../web/js/components/conversepanel2.js", import.meta.url), "utf8");
  assert.doesNotMatch(ui, /game-art|fun-font|muffle/i, "no game art, pixel font or Muffles (the owner, 2026-11-29)");
  const css = readFileSync(new URL("../../web/css/converse2.css", import.meta.url), "utf8");
  assert.match(css, /del\.cv2-old \{ color: var\(--plum-600\); text-decoration: line-through/, "the learner's words: purple, struck through");
  assert.match(css, /ins\.cv2-new \{ color: var\(--teal\); text-decoration: underline/, "the better words: blue, underlined");
  for (const f of ["web/index.html", "mobile/src/index.html"]) {
    assert.match(readFileSync(new URL(`../../${f}`, import.meta.url), "utf8"), /converse2\.css/, `${f} loads the stylesheet`);
  }
  const build = readFileSync(new URL("../../mobile/scripts/build-www.mjs", import.meta.url), "utf8");
  for (const f of ["js/converse2.js", "js/components/conversepanel2.js", "css/converse2.css"]) assert.ok(build.includes(`"${f}"`), `the phones get ${f}`);
});

test("Copy prompt v3: no scenario's secret is in its prompt, in any of the 38", async () => {
  const { promptV3 } = await import("../../web/js/converse2.js");
  const { playOf } = await import("../../web/js/converse.js");
  const { SCENARIOS } = await import("../../web/js/conversedata.js");
  for (const s of SCENARIOS) {
    const p = promptV3({ id: s.id, lang: "es", explain: "English" });
    assert.ok(p, `${s.id} has a prompt`);
    const play = playOf(s.id);
    // (where the facts are written: from who the AI is to the goals; the general instructions are the same everywhere)
    const facts = p.slice(p.indexOf("WHO YOU ARE"), p.indexOf("MY GOALS"));
    for (const f of [play.who, ...(play.facts || [])]) {
      for (const [, list] of String(f).matchAll(/\{([^{}]*\|[^{}]*)\}/g)) {
        for (const option of list.split("|")) {
          const escaped = option.replace(/[.*+?^${}()|[\]\\]/g, (c) => `\\${c}`);
          const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, "u");
          assert.ok(!re.test(facts), `${s.id}: the secret "${option}" isn't in the prompt`);
        }
      }
    }
    if (play.twist && s.twist) {
      assert.ok(!p.includes(play.twist), `${s.id}: the complication isn't written out`);
      assert.match(p, /THE COMPLICATION\..*Invent it yourself/s);
      assert.match(p, /^SECRET: /m);
    }
    if (play.yield) assert.ok(!p.includes(play.yield), `${s.id}: what the person may agree to isn't written out`);
    assert.match(p, /HOW TO CORRECT ME/);
    assert.match(p, /^DIFFICULT: /m);
  }
});

test("Copy prompt v3: words from folders, correction rules, the language's background, the after-action block", async () => {
  const { promptV3, parseNotes, backgroundNote } = await import("../../web/js/converse2.js");
  const words = [{ text: "la maleta", meaning: "suitcase" }, { text: "el retraso", meaning: "delay" }, "reclamar"];
  const es = promptV3({ id: "flight", lang: "es", explain: "English", words });
  assert.match(es, /MY WORDS\. I am learning these words: la maleta \(suitcase\), el retraso \(delay\), reclamar\./);
  assert.match(es, /Never list them, point them out or explain them/);
  assert.match(es, /\[your secret choice, realistic for a missed flight\]/, "a vague secret gets its kind written by hand");
  assert.match(es, /✎ ✓/);
  assert.match(es, /Why: " with one short reason in English \(15 words at most\)/);
  assert.match(es, /ABOUT THE LANGUAGE: .*vosotros.*voseo/s);
  assert.match(es, /^GOALS: /m);
  const lev = promptV3({ lang: "ar", variety: "lev", explain: "English", words: [{ text: "مبارح", meaning: "yesterday" }] });
  assert.match(lev, /in Levantine Arabic/);
  assert.match(lev, /THE SITUATION: invent an everyday situation where the words below come up/);
  assert.match(lev, /بدي not أريد/);
  assert.match(lev, /never "correct" the normal forms of Levantine Arabic into Standard Arabic/);
  assert.doesNotMatch(lev, /^GOALS: |^SECRET: /m, "a chat has no goals and no secret");
  const plain = promptV3({ lang: "fr", explain: "Spanish", topic: "le cinéma" });
  assert.match(plain, /THE TOPIC: le cinéma\./);
  assert.match(plain, /in Spanish \(15 words at most\)/, "explanations in the learner's own language");
  assert.doesNotMatch(plain, /MY WORDS/);
  for (const [lang, v] of [["ar", "egy"], ["ar", "glf"], ["ar", "mor"], ["ar", "irq"], ["ar", ""], ["tl", ""], ["ceb", ""], ["ja", ""]]) assert.ok(backgroundNote(lang, v).length > 40, `${lang} ${v} has a background`);
  assert.equal(promptV3({ id: "nope", lang: "es" }), "");

  const notes = parseNotes(["How it went…", "**TAMKEEN**", "ME: Perdí mi vuelo", "BETTER: Perdí el vuelo", "WHY: el, not mi",
    "DIFFICULT: la lista de espera = waiting list", "- DIFFICULT: reclamar = to claim", "MISTAKE: possessive instead of the article | Perdí mi vuelo | Perdí el vuelo",
    "FOCUS: Use the article with things everyone has", "SECRET: The next flight left at 23:15; the complication was that it filled up.", "END"].join("\n"));
  assert.deepEqual(notes.difficult, [{ text: "la lista de espera", meaning: "waiting list" }, { text: "reclamar", meaning: "to claim" }]);
  assert.deepEqual(notes.mistakes, [{ kind: "possessive instead of the article", said: "Perdí mi vuelo", right: "Perdí el vuelo" }]);
  assert.deepEqual(notes.focus, ["Use the article with things everyone has"]);
  assert.match(notes.secret, /23:15/);
  assert.deepEqual(parseNotes("nothing"), { difficult: [], mistakes: [], focus: [], secret: "" });
});

test("Copy prompt v3 and the in-app AI speak the Spanish picked, and accept the other", async () => {
  const { promptV3 } = await import("../../web/js/converse2.js");
  const { languageName } = await import("../../web/js/converse.js");
  assert.equal(languageName("es", "es-ES"), "Spanish as spoken in Spain");
  assert.equal(languageName("es", "es-419"), "Latin American Spanish");
  assert.equal(languageName("es"), "Spanish", "no variety: as before");
  const spain = promptV3({ id: "cafe", lang: "es", variety: "es-ES", explain: "English" });
  assert.match(spain, /role-play in Spanish as spoken in Spain/);
  assert.match(spain, /ABOUT THE LANGUAGE: Speak the Spanish of Spain.*vosotros.*Accept Latin American Spanish without correcting it/s);
  const lat = promptV3({ lang: "es", variety: "es-419", explain: "English", topic: "fútbol" });
  assert.match(lat, /ABOUT THE LANGUAGE: Speak Latin American Spanish.*Accept the Spanish of Spain/s);
  const talk = newChat({ lang: "es", variety: "es-ES" });
  assert.match(openingPrompt2(talk).system, /ABOUT THE LANGUAGE: Speak the Spanish of Spain/);
  const sc = newTalk("hotel", { lang: "es", variety: "es-419", explain: "English" });
  assert.match(openingPrompt2(sc).system, /practising Latin American Spanish/);
  assert.match(openingPrompt2(sc).system, /ABOUT THE LANGUAGE: Speak Latin American Spanish/);
});
