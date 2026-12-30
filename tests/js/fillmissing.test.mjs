// "Fill in what's missing" for the cards ticked on the Vocab page (prototype vocab_fill_missing; the owner, 2026-12-23:
// "there should be a button in vocab to generate all the missing elements of selected cards that are missing things"):
// what a card lacks, the plan the sheet shows, the run (web/js/review/fillmissing.js), and how it is wired in.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { DefinerError } from "../../web/js/definer.js";
import { AI_CHUNK } from "../../web/js/addwords.js";
import { translationProblem } from "../../web/js/review/showtranslation.js";
import { FILL_PARTS, OFFLINE_LINE, PART_NAMES, RATE_WAITS, SERVER_WAIT, START_TICKED, VOICE_KEY_LINE, WHY, fillMissingOn, missingOf, planFill,
  roughCents, startFill, waysToFill } from "../../web/js/review/fillmissing.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

let nextId = 1;
const card = (text, more = {}) => ({ id: nextId++, uid: `u${nextId}`, text, meaning: "", sentence: "", translation: "", notes: "", memo: "", ...more });
const VOICED = JSON.stringify({ start: 0, end: 1, sent_start: 1, sent_end: 2 });
const PICTURE = JSON.stringify({ v: "abcdef12", src: "own" });
const ALL = { meaning: true, sentence: true, translation: true, audio: true, picture: true };
const WITH_AI = { mode: "dictionary_first", aiReady: true, aiSentences: true, online: true, voice: "device", pictures: true };
const NO_KEY = { mode: "dictionary_first", aiReady: false, aiProblem: "NO_KEY", aiSentences: false, online: true, voice: "device", pictures: true };
const rate = () => Object.assign(new DefinerError("Claude (Anthropic) rate limit or quota reached. Try again shortly, or check your billing."), { kind: "rate", status: 429 });

/** An AI stood in for: answers Add words' question for every word asked about, with whatever was asked for. */
function madeUpAi(log = [], { skip = [] } = {}) {
  return async (prompt) => {
    log.push(prompt.user);
    const cards = [];
    for (const line of prompt.user.split("\n")) {
      const m = /^\d+\. (?:word|phrase): (.*?) \| fill in: ([^|]*)/.exec(line);
      if (!m || skip.includes(m[1])) continue;
      cards.push({ word: m[1], meaning: m[2].includes("meaning") ? `ai meaning of ${m[1]}` : "", sentence: m[2].includes("sentence") ? `Una frase con ${m[1]}.` : "",
        translation: m[2].includes("translation") ? `A line with ⟦${m[1]}⟧.` : "" });
    }
    return { cards };
  };
}

/** A run with stand-ins for everything outside the file. Returns what was saved, asked and waited for, and the report. */
async function fill(cards, { ticks = START_TICKED, env = WITH_AI, during = null, ...more } = {}) {
  const saved = [], asked = [], waited = [], voiced = [], seen = [], pictured = [];
  let breaths = 0;
  const deps = {
    langOf: () => "es", study: () => "Spanish", speaks: "English",
    dictionary: async () => { throw new Error("not in it"); },
    ask: madeUpAi(asked),
    freeSentence: async () => null,
    librarySentence: async () => null,
    voice: async (v) => { voiced.push(v.text); v.voice = VOICED; return true; },
    pictures: (list) => { pictured.push(...list.map((v) => v.text)); return list.length; },
    save: async (v, change) => { saved.push([v.text, { ...change }]); Object.assign(v, change); },
    wait: async (ms) => { waited.push(ms); },
    breathe: async () => { breaths += 1; },
    onProgress: (s) => seen.push({ ...s }),
    ...more,
  };
  if (more.askWith) deps.ask = more.askWith(asked);
  const run = startFill(cards, ticks, env, deps);
  if (during) during(run);
  const report = await run.finished;
  return { report, saved, asked, waited, voiced, seen, pictured, breaths: () => breaths, run };
}

test("a hidden prototype, with the owner's words and the day", () => {
  const row = PROTOTYPES.vocab_fill_missing;
  assert.equal(ON.vocab_fill_missing, true);
  assert.equal(row.since, "2026-12-23");
  assert.match(row.name, /there should be a button in vocab to generate all the missing elements of selected cards that are missing things/);
  assert.equal(fillMissingOn(), false, "off for everyone but the owner's devices");
});

test("switched off, the Vocab page's selection bar is exactly as it was", () => {
  const vocab = read("web/js/pages/vocab.js");
  // The five buttons of before, in their order, untouched; the new one only with the switch, after them, on its own line.
  const bar = vocab.slice(vocab.indexOf('<div class="vsb-acts">'), vocab.indexOf('<div class="vocab-list" id="list">'));
  assert.deepEqual([...bar.matchAll(/id="(bulk-[a-z]+)"/g)].map((m) => m[1]), ["bulk-add", "bulk-remove", "bulk-important", "bulk-send", "bulk-delete", "bulk-fill"]);
  assert.match(bar, /<\/div>\n\s+\$\{feature\("vocab_fill_missing"\) \? `<button type="button" class="vsb-fill" id="bulk-fill"[^`]*<\/button>` : ""\}\n/);
  assert.equal(vocab.match(/bulk-fill/g).length, 5, "the button, its enabling and its tap: each only when the button is there");
  assert.match(vocab, /if \(\$\("#bulk-fill"\)\) \$\("#bulk-fill"\)\.disabled = !picked\.length;/);
  assert.match(vocab, /if \(\$\("#bulk-fill"\)\) \$\("#bulk-fill"\)\.onclick = async \(\) => \{/);
  // Nothing of it is loaded until the button is tapped.
  assert.doesNotMatch(vocab, /^import .*fillmissing/m);
  assert.match(vocab, /const \{ openFillMissing \} = await import\("\.\.\/review\/fillmissingview\.js"\);/);
  assert.match(vocab, /for \(const id of \["#bulk-add", "#bulk-send", "#bulk-delete", "#bulk-important"\]\) \$\(id\)\.disabled = !picked\.length;/, "as before");
});

test("what a card lacks", () => {
  assert.deepEqual(missingOf(card("casa"), "es"), { meaning: true, sentence: true, translation: false, audio: true, picture: true });
  assert.deepEqual(missingOf(card("casa", { meaning: "house", sentence: "mi ⟦casa⟧ es azul", voice: VOICED, picture: PICTURE }), "es"),
    { meaning: false, sentence: false, translation: true, audio: false, picture: false }, "a translation is missing only beside a sentence");
  assert.equal(missingOf(card("casa", { sentence: "⟦ ⟧" }), "es").sentence, true, "marks alone are no sentence");
  assert.equal(missingOf(card("casa", { meaning: "  " }), "es").meaning, true);
  // A card that is a sentence already is its own example.
  assert.equal(missingOf(card("¿Cómo estás hoy?"), "es").sentence, false);
  assert.equal(missingOf(card("por favor"), "es").sentence, true, "a short phrase still gets one");
  // No word, or a deleted card: nothing to do.
  assert.ok(FILL_PARTS.every((part) => !missingOf(card(""), "es")[part]));
  assert.ok(FILL_PARTS.every((part) => !missingOf(card("casa", { deleted: 1 }), "es")[part]));
  assert.deepEqual(Object.keys(PART_NAMES), FILL_PARTS);
});

test("what is ticked when the sheet opens: the three parts in words; audio and pictures wait for the learner's tick", () => {
  assert.deepEqual(START_TICKED, { meaning: true, sentence: true, translation: true, audio: false, picture: false });
  const view = read("web/js/review/fillmissingview.js");
  assert.match(view, /const ticks = \{ \.\.\.START_TICKED \};/);
  // A part that can't be done now, or that no card lacks, is unticked and can't be ticked.
  assert.match(view, /const can = way\.can && !none;\n\s+if \(!can\) ticks\[part\] = false;/);
});

test("where each part would come from, with these settings", () => {
  const how = (env) => Object.fromEntries(Object.entries(waysToFill(env)).map(([k, w]) => [k, w.how]));
  assert.deepEqual(how(WITH_AI), { meaning: "dictionary+ai", sentence: "ai", translation: "ai", audio: "device", picture: "sites" });
  assert.deepEqual(how({ ...WITH_AI, mode: "ai" }), { meaning: "ai", sentence: "ai", translation: "ai", audio: "device", picture: "sites" });
  // Free sentences chosen in Settings although the AI could write them: real sentences, the AI still translates.
  assert.equal(how({ ...WITH_AI, aiSentences: false }).sentence, "free");
  // No key, or AI switched off ("No AI"): the dictionary and real sentences, which need no key.
  assert.deepEqual(how(NO_KEY), { meaning: "dictionary", sentence: "free", translation: "", audio: "device", picture: "sites" });
  assert.equal(how({ ...WITH_AI, mode: "dictionary", aiReady: false }).meaning, "dictionary");
  // Voices: only a kept voice is "made". A device's own voice says cards live: nothing to make, and no problem either.
  assert.deepEqual(waysToFill({ ...WITH_AI, voice: "azure" }).audio, { how: "azure", can: true, problem: null });
  assert.deepEqual(waysToFill({ ...WITH_AI, voice: "computer" }).audio, { how: "computer", can: true, problem: null });
  assert.deepEqual(waysToFill(WITH_AI).audio, { how: "device", can: false, problem: null });
  assert.deepEqual(waysToFill({ ...WITH_AI, voice: "elsewhere" }).audio, { how: "elsewhere", can: false, problem: null });
  assert.equal(waysToFill({ ...WITH_AI, voice: "azure-setup" }).audio.problem.text, VOICE_KEY_LINE);
  assert.equal(waysToFill({ ...WITH_AI, pictures: false }).picture.can, false, "the picture finder's own switch");
});

test("no key, AI switched off, no internet: the same short lines as the Show translation button, and the rest still can", () => {
  const noKey = waysToFill(NO_KEY);
  assert.deepEqual(noKey.translation.problem, translationProblem(new Error("NO_KEY")));
  assert.equal(noKey.translation.problem.text, "This needs your own AI key: add one in Settings → Word definitions.");
  assert.equal(noKey.translation.problem.button, "Add a key");
  assert.equal(noKey.translation.problem.href, "#/settings?s=words&show=key");
  assert.equal(noKey.translation.can, false);
  assert.ok(noKey.meaning.can && noKey.sentence.can, "the parts that need no key");
  const off = waysToFill({ ...NO_KEY, aiProblem: "AI is turned off (Settings → Word definitions → No AI), so this isn't available." });
  assert.equal(off.translation.problem.kind, "aioff");
  assert.equal(off.translation.problem.button, "Turn on AI");
  const offline = waysToFill({ ...WITH_AI, voice: "azure", online: false });
  assert.equal(offline.translation.problem.text, OFFLINE_LINE);
  assert.equal(offline.audio.problem.text, OFFLINE_LINE);
  assert.equal(offline.picture.problem.text, OFFLINE_LINE);
  assert.deepEqual([offline.meaning.how, offline.sentence.how], ["dictionary", "free"], "what is on the device still works");
});

test("the plan: how many cards lack each part, and how many AI requests at most", () => {
  const cards = [
    ...Array.from({ length: 30 }, (_, i) => card(`uno${i}`, { meaning: "one" })),                                   // no sentence
    ...Array.from({ length: 15 }, (_, i) => card(`dos${i}`, { meaning: "two", sentence: `el ⟦dos${i}⟧` })),          // no translation
    ...Array.from({ length: 5 }, (_, i) => card(`tres${i}`)),                                                       // nothing at all
    card("lleno", { meaning: "full", sentence: "está ⟦lleno⟧", translation: "it is ⟦full⟧", voice: VOICED, picture: PICTURE }),
  ];
  const plan = planFill(cards, START_TICKED, WITH_AI, { langOf: () => "es" });
  assert.deepEqual(plan.counts, { meaning: 5, sentence: 35, translation: 15, audio: 50, picture: 50 });
  assert.equal(plan.total, 51);
  assert.equal(plan.todo.length, 50, "the full card isn't touched");
  assert.equal(plan.aiCards, 50);
  assert.equal(plan.requests, Math.ceil(50 / AI_CHUNK));
  assert.equal(plan.requests, 3);
  assert.equal(plan.exact, true);
  // Only meanings ticked, dictionary first: the dictionary may have them all, so "at most".
  const meanings = planFill(cards, { meaning: true }, WITH_AI, { langOf: () => "es" });
  assert.deepEqual([meanings.todo.length, meanings.requests, meanings.exact], [5, 1, false]);
  // With no key nothing is asked of an AI, and the cards whose only gap is a translation get nothing done.
  const none = planFill(cards, START_TICKED, NO_KEY, { langOf: () => "es" });
  assert.deepEqual([none.todo.length, none.requests, none.aiCards], [35, 0, 0]);
  // Two languages: each has its own requests (the question names the language).
  const two = planFill(cards, START_TICKED, WITH_AI, { langOf: (v) => (v.text.startsWith("uno") ? "es" : "it") });
  assert.equal(two.requests, 2 + 1);
  // Azure voices: the characters that would be sent (what Azure counts).
  const azure = planFill([card("casa", { meaning: "house", sentence: "mi ⟦casa⟧", translation: "my house" })], ALL, { ...WITH_AI, voice: "azure" }, { langOf: () => "es" });
  assert.equal(azure.chars, "casa".length + "mi casa".length);
  assert.equal(planFill([card("casa", { meaning: "house" })], START_TICKED, { ...WITH_AI, voice: "azure" }, { langOf: () => "es" }).chars, 4, "said before the tick, too");
  // Nothing missing at all.
  const full = planFill([cards[50]], ALL, WITH_AI, { langOf: () => "es" });
  assert.deepEqual([full.todo.length, full.requests, ...Object.values(full.counts)], [0, 0, 0, 0, 0, 0, 0]);
});

test("a rough cost, on the high side, only when the model's price is known", () => {
  const cards = Array.from({ length: 40 }, (_, i) => card(`palabra${i}`));
  const opts = { langOf: () => "es", study: () => "Spanish", speaks: "English", provider: "claude", model: "claude-haiku-5-5" };
  const cents = roughCents(cards, START_TICKED, WITH_AI, opts);
  assert.ok(cents > 0.05 && cents < 2, `40 cards on the cheapest model: ${cents}`);
  assert.ok(roughCents(cards.slice(0, 10), START_TICKED, WITH_AI, opts) < cents, "fewer cards cost less");
  assert.ok(roughCents(cards, START_TICKED, WITH_AI, { ...opts, model: "claude-opus-5-5" }) > cents * 10);
  assert.equal(roughCents(cards, START_TICKED, WITH_AI, { ...opts, model: "a-model-typed-by-hand" }), null);
  assert.equal(roughCents(cards, START_TICKED, NO_KEY, opts), 0, "nothing is asked of an AI");
});

test("it fills only empty parts: the dictionary first, then one AI request for many cards", async () => {
  const casa = card("casa"), perro = card("perro", { meaning: "dog" }), sol = card("sol", { meaning: "sun", sentence: "sale el ⟦sol⟧" });
  const lleno = card("lleno", { meaning: "full", sentence: "está ⟦lleno⟧", translation: "it is ⟦full⟧", memo: "mine", notes: "also mine" });
  const before = JSON.stringify(lleno);
  const r = await fill([casa, perro, sol, lleno], { dictionary: async (ctx) => (ctx.word === "casa" ? { meaning: "house" } : null) });
  assert.equal(casa.meaning, "house", "the dictionary's");
  assert.equal(casa.sentence, "Una frase con casa.");
  assert.equal(casa.translation, "A line with ⟦casa⟧.");
  assert.equal(perro.meaning, "dog", "kept");
  assert.equal(perro.sentence, "Una frase con perro.");
  assert.equal(sol.sentence, "sale el ⟦sol⟧", "kept");
  assert.equal(sol.translation, "A line with ⟦sol⟧.");
  assert.equal(JSON.stringify(lleno), before, "a card with nothing missing is never touched");
  assert.equal(r.asked.length, 1, "one request for the three cards");
  assert.match(r.asked[0], /word: casa \| fill in: sentence, translation \| meaning: house/, "the dictionary's meaning goes with it, so the sentence is of that sense");
  assert.match(r.asked[0], /word: perro \| fill in: sentence, translation \| meaning: dog/);
  assert.match(r.asked[0], /word: sol \| fill in: translation \| meaning: sun \| sentence: sale el sol/);
  assert.doesNotMatch(r.asked[0], /lleno/);
  assert.deepEqual(r.report, { total: 3, done: 3, filled: { meaning: 1, sentence: 2, translation: 1, audio: 0 }, pictures: 0, requests: 1, failed: [], stopped: "", left: 0 });
  // Only these three parts are ever saved by it: never the learner's notes.
  for (const [, change] of r.saved) assert.ok(Object.keys(change).every((k) => ["meaning", "sentence", "translation"].includes(k)), JSON.stringify(change));
});

test("typing always wins: what reached the card while the AI wrote is kept, and nothing is saved over it", async () => {
  const casa = card("casa"), perro = card("perro", { meaning: "dog" });
  const r = await fill([casa, perro], {
    askWith: (asked) => async (prompt) => {
      // (the learner, or another device by sync, fills these in while the AI is writing)
      casa.meaning = "home (mine)";
      perro.sentence = "mi ⟦perro⟧ duerme";
      perro.translation = "";
      return madeUpAi(asked)(prompt);
    },
  });
  assert.equal(casa.meaning, "home (mine)");
  assert.equal(casa.sentence, "Una frase con casa.", "what was still empty is filled");
  assert.equal(perro.sentence, "mi ⟦perro⟧ duerme");
  assert.equal(perro.translation, "", "the AI's translation was of its own sentence, not of this one: dropped");
  assert.deepEqual(r.saved, [["casa", { sentence: "Una frase con casa.", translation: "A line with ⟦casa⟧." }]]);
});

test("no key: meanings from the dictionary, real sentences, and nothing is asked of an AI", async () => {
  const casa = card("casa"), perro = card("perro", { meaning: "dog" }), raro = card("zxqv"), sol = card("sol", { meaning: "sun", sentence: "sale el ⟦sol⟧" });
  const r = await fill([casa, perro, raro, sol], {
    env: NO_KEY,
    dictionary: async (ctx) => (ctx.word === "casa" ? { meaning: "house" } : null),
    freeSentence: async (word, lang, { meaning }) => (word === "casa" ? { sentence: "La casa es grande.", translation: `The ⟦${meaning}⟧ is big.` } : null),
    librarySentence: async (v) => (v.text === "perro" ? { sentence: "El perro ladra.", title: "A book" } : null),
  });
  assert.equal(r.asked.length, 0);
  assert.deepEqual([casa.meaning, casa.sentence, casa.translation], ["house", "La casa es grande.", "The ⟦house⟧ is big."]);
  assert.deepEqual([perro.sentence, perro.translation], ["El perro ladra.", ""], "from the learner's own library: it has no translation");
  assert.equal(sol.translation, "", "a translation needs the AI: the sheet said so before Start, and the card isn't counted");
  assert.equal(r.report.total, 3);
  assert.deepEqual(r.report.filled, { meaning: 1, sentence: 2, translation: 0, audio: 0 });
  assert.deepEqual(r.report.failed, [
    { part: "meaning", why: WHY.notInDictionary, problem: null, words: ["zxqv"] },
    { part: "sentence", why: WHY.noSentence, problem: null, words: ["zxqv"] },
  ]);
});

test("the dictionary isn't on this device: said once as the reason, or the AI is asked instead", async () => {
  const missing = async () => { throw Object.assign(new Error("NO_MEANINGS"), { noDictionary: true }); };
  let looks = 0;
  const without = await fill([card("casa", { sentence: "x", translation: "y" }), card("perro", { sentence: "x", translation: "y" })],
    { env: NO_KEY, dictionary: async (ctx) => { looks += 1; return missing(ctx); } });
  assert.equal(looks, 1, "not asked again for every card");
  assert.deepEqual(without.report.failed, [{ part: "meaning", why: WHY.noDictionary, problem: null, words: ["casa", "perro"] }]);
  const withAi = await fill([card("casa", { sentence: "x", translation: "y" })], { dictionary: missing });
  assert.equal(withAi.report.filled.meaning, 1);
  assert.match(withAi.asked[0], /word: casa \| fill in: meaning/);
});

test("Free sentences chosen, with an AI: a real sentence first, then the AI translates the one that came without", async () => {
  const perro = card("perro", { meaning: "dog" });
  const r = await fill([perro], { env: { ...WITH_AI, aiSentences: false }, librarySentence: async () => ({ sentence: "El perro ladra." }) });
  assert.equal(perro.sentence, "El perro ladra.");
  assert.equal(perro.translation, "A line with ⟦perro⟧.");
  assert.match(r.asked[0], /word: perro \| fill in: translation \| meaning: dog \| sentence: El perro ladra\./);
  assert.deepEqual(r.report.filled, { meaning: 0, sentence: 1, translation: 1, audio: 0 });
});

test("many cards: AI_CHUNK in a request, one request at a time, and the screen gets to draw in between", async () => {
  const cards = Array.from({ length: 250 }, (_, i) => card(`palabra${i}`, { meaning: `word ${i}` }));
  let now = 0, most = 0;
  const r = await fill(cards, {
    askWith: (asked) => async (prompt) => {
      now += 1; most = Math.max(most, now);
      await new Promise((done) => setImmediate(done));
      now -= 1;
      return madeUpAi(asked)(prompt);
    },
  });
  assert.equal(r.asked.length, Math.ceil(250 / AI_CHUNK));
  assert.equal(most, 1, "never two requests at once");
  for (const q of r.asked) assert.ok(q.split("\n").length <= AI_CHUNK);
  assert.ok(r.breaths() >= r.asked.length, "a pause for the screen after every request");
  assert.equal(r.report.done, 250);
  assert.equal(r.saved.length, 250, "each card saved once, as it is filled");
  // The count goes up as the requests come back, never down.
  const counts = r.seen.map((s) => s.done);
  assert.deepEqual(counts, [...counts].sort((a, b) => a - b));
  assert.ok(new Set(counts).size >= r.asked.length, "it moves with every request");
  assert.equal(r.seen[r.seen.length - 1].total, 250);
});

test("a slow-down from the AI: it waits and tries again, gently, and says so", async () => {
  const cards = [card("casa", { meaning: "house" })];
  let n = 0;
  const r = await fill(cards, { askWith: (asked) => async (prompt) => { n += 1; if (n <= 2) throw rate(); return madeUpAi(asked)(prompt); } });
  assert.deepEqual(r.waited, RATE_WAITS.slice(0, 2));
  assert.ok(RATE_WAITS.every((ms, i) => ms >= 5000 && (i === 0 || ms > RATE_WAITS[i - 1])), "longer each time");
  assert.equal(r.report.requests, 3);
  assert.equal(r.report.filled.sentence, 1);
  assert.ok(r.seen.some((s) => /slow down: waiting a little, then trying again/.test(s.note)));
  assert.equal(r.seen[r.seen.length - 1].note, "", "the note goes once it worked");
});

test("still slowed down after the waits: the AI is left alone, the reason is given, and what was done is kept", async () => {
  const cards = Array.from({ length: 45 }, (_, i) => card(`palabra${i}`, { meaning: `word ${i}` }));
  let n = 0;
  const r = await fill(cards, { askWith: (asked) => async (prompt) => { n += 1; if (n > 1) throw rate(); return madeUpAi(asked)(prompt); } });
  assert.equal(n, 1 + 1 + RATE_WAITS.length, "the second group: asked, then once after each wait, then no more");
  assert.equal(r.report.filled.sentence, 20, "the first group's cards are kept");
  assert.equal(r.report.done, 45, "every card was tried");
  assert.equal(r.report.failed.length, 1);
  assert.equal(r.report.failed[0].words.length, 25);
  assert.match(r.report.failed[0].why, /rate limit or quota reached/);
});

test("the key refused part way: the short line with the way to Settings, and what needs no key still runs", async () => {
  const cards = [...Array.from({ length: 25 }, (_, i) => card(`palabra${i}`, { meaning: `word ${i}` })), card("sol", { meaning: "sun", sentence: "sale el ⟦sol⟧" })];
  let n = 0;
  const r = await fill(cards, {
    askWith: (asked) => async (prompt) => {
      n += 1;
      if (n > 1) throw Object.assign(new DefinerError("Claude (Anthropic) rejected the API key. It has most likely expired, so you probably need a new one."), { kind: "key", status: 401 });
      return madeUpAi(asked)(prompt);
    },
    freeSentence: async (word) => ({ sentence: `Frase real con ${word}.`, translation: "A real one." }),
  });
  assert.equal(n, 2, "not asked again");
  assert.deepEqual(r.waited, []);
  assert.equal(r.report.filled.sentence, 25, "20 from the AI, then 5 real sentences without it");
  assert.equal(cards[24].sentence, "Frase real con palabra24.");
  const [f] = r.report.failed;
  assert.equal(r.report.failed.length, 1);
  assert.deepEqual([f.part, f.words], ["translation", ["sol"]]);
  assert.deepEqual(f.problem, translationProblem(new Error("Claude (Anthropic) rejected the API key.")));
  assert.match(f.problem.href, /#\/settings\?s=words/);
});

test("the provider has a problem of its own: one more try, then that group is given up on and the next is asked", async () => {
  const cards = Array.from({ length: 45 }, (_, i) => card(`palabra${i}`, { meaning: `word ${i}` }));
  let n = 0;
  const r = await fill(cards, {
    askWith: (asked) => async (prompt) => {
      n += 1;
      if (n <= 2) throw Object.assign(new DefinerError("Claude (Anthropic) is having problems right now (HTTP 529). Try again."), { kind: "server", status: 529 });
      return madeUpAi(asked)(prompt);
    },
  });
  assert.deepEqual(r.waited, [SERVER_WAIT]);
  assert.equal(r.report.filled.sentence, 25);
  assert.equal(r.report.failed[0].words.length, 20);
  assert.match(r.report.failed[0].why, /having problems right now/);
});

test("the connection lost part way: it stops asking, says so, and keeps what was done", async () => {
  const cards = Array.from({ length: 45 }, (_, i) => card(`palabra${i}`, { meaning: `word ${i}` }));
  let n = 0, online = true;
  const r = await fill(cards, {
    online: () => online,
    askWith: (asked) => async (prompt) => {
      n += 1;
      if (n > 1) { online = false; throw Object.assign(new DefinerError("Couldn't reach Claude (Anthropic). Check your internet connection."), { kind: "network", status: 0 }); }
      return madeUpAi(asked)(prompt);
    },
  });
  assert.equal(n, 2);
  assert.equal(r.report.filled.sentence, 20);
  assert.equal(r.report.failed[0].why, OFFLINE_LINE);
  assert.equal(r.report.failed[0].words.length, 25);
});

test("the AI leaves a card out, or part of it: said for that card, the others are filled", async () => {
  const casa = card("casa"), raro = card("zxqv");
  const r = await fill([casa, raro], { askWith: (asked) => madeUpAi(asked, { skip: ["zxqv"] }) });
  assert.equal(casa.sentence, "Una frase con casa.");
  assert.deepEqual(r.report.failed, [
    { part: "meaning", why: WHY.nothingBack, problem: null, words: ["zxqv"] },
    { part: "sentence", why: WHY.nothingBack, problem: null, words: ["zxqv"] },
  ]);
  assert.equal(r.report.done, 2);
});

test("Stop: the request under way is still saved (it was paid for), nothing more is asked, the rest is as it was", async () => {
  const cards = Array.from({ length: 70 }, (_, i) => card(`palabra${i}`, { meaning: `word ${i}` }));
  let run = null;
  const r = await fill(cards, {
    during: (x) => { run = x; },
    askWith: (asked) => async (prompt) => { if (asked.length === 1) run.stop(); return madeUpAi(asked)(prompt); },
  });
  assert.equal(r.asked.length, 2, "the first, and the one Stop came during");
  assert.equal(r.saved.length, 40);
  assert.deepEqual(r.report, { total: 70, done: 40, filled: { meaning: 0, sentence: 40, translation: 0, audio: 0 }, pictures: 0, requests: 2, failed: [], stopped: "stopped", left: 30 });
  assert.ok(cards.slice(40).every((v) => !v.sentence), "untouched");
  assert.deepEqual(r.pictured, [], "and no pictures are looked for after Stop");
});

test("Stop during a wait ends the wait at once", async () => {
  let run = null, release = null;
  const r = await fill([card("casa", { meaning: "house" })], {
    during: (x) => { run = x; },
    askWith: () => async () => { throw rate(); },
    wait: () => { setImmediate(() => run.stop()); return new Promise((done) => { release = done; }); },  // (a wait that never ends by itself)
  });
  assert.equal(r.report.stopped, "stopped");
  assert.equal(r.report.left, 1);
  assert.equal(typeof release, "function");
});

test("voices: made after the words, one at a time, by the card voice the learner chose", async () => {
  const casa = card("casa", { meaning: "house" }), sol = card("sol", { meaning: "sun", sentence: "sale el ⟦sol⟧", translation: "the sun comes up", voice: VOICED });
  const sayable = [];
  const r = await fill([casa, sol], { ticks: ALL, env: { ...WITH_AI, voice: "azure" }, voice: async (v) => { sayable.push(v.sentence); v.voice = VOICED; return true; } });
  assert.deepEqual(sayable, ["Una frase con casa."], "the card with a voice already is left alone, and the new sentence is in the new voice");
  assert.equal(r.report.filled.audio, 1);
  // Unticked (as the sheet starts): no voice is made.
  assert.deepEqual((await fill([card("mesa", { meaning: "table" })], { env: { ...WITH_AI, voice: "azure" } })).voiced, []);
  // A device's own voice: nothing to make, even when ticked.
  assert.deepEqual((await fill([card("mesa", { meaning: "table" })], { ticks: ALL })).voiced, []);
});

test("voices that can't be made: no voice for the language, a slow-down, a refused key", async () => {
  const cards = () => [card("uno", { meaning: "1", sentence: "x", translation: "y" }), card("dos", { meaning: "2", sentence: "x", translation: "y" }), card("tres", { meaning: "3", sentence: "x", translation: "y" })];
  const env = { ...WITH_AI, voice: "azure" };
  const none = await fill(cards(), { ticks: ALL, env, voice: async () => false });
  assert.deepEqual(none.report.failed, [{ part: "audio", why: WHY.noVoice, problem: null, words: ["uno", "dos", "tres"] }]);
  let n = 0;
  const slow = await fill(cards(), { ticks: ALL, env, voice: async (v) => { n += 1; if (n === 1) throw Object.assign(new Error("Azure says too many requests."), { status: 429 }); v.voice = VOICED; return true; } });
  assert.deepEqual(slow.waited, [RATE_WAITS[0]]);
  assert.equal(slow.report.filled.audio, 3);
  let asked = 0;
  const refused = await fill(cards(), { ticks: ALL, env, voice: async () => { asked += 1; throw Object.assign(new Error("Azure didn't accept this key."), { keyRejected: true, status: 401 }); } });
  assert.equal(asked, 1, "not tried again for every card");
  assert.deepEqual(refused.report.failed, [{ part: "audio", why: "Azure didn't accept this key.", problem: null, words: ["uno", "dos", "tres"] }]);
});

test("pictures: only when ticked, handed to the picture finder last, and only the cards without one", async () => {
  const casa = card("casa", { meaning: "house" }), sol = card("sol", { meaning: "sun", sentence: "x", translation: "y", picture: PICTURE }), mar = card("mar", { meaning: "sea", sentence: "x", translation: "y" });
  assert.deepEqual((await fill([casa, sol, mar])).pictured, [], "unticked, as the sheet starts");
  const order = [];
  const r = await fill([card("casa", { meaning: "house" }), sol, mar], {
    ticks: { ...START_TICKED, picture: true },
    save: async (v, change) => { order.push("saved"); Object.assign(v, change); },
    pictures: (list) => { order.push(`pictures: ${list.map((v) => v.text).join(" ")}`); return list.length; },
  });
  assert.deepEqual(order, ["saved", "pictures: casa mar"]);
  assert.equal(r.report.pictures, 2);
  assert.equal(r.report.total, 1, "the count is of the cards with words or a voice to fill: pictures go at their own pace");
});

test("a selection with nothing missing: nothing is asked, saved or looked for", async () => {
  const full = card("lleno", { meaning: "full", sentence: "está ⟦lleno⟧", translation: "it is ⟦full⟧", voice: VOICED, picture: PICTURE });
  const r = await fill([full], { ticks: ALL, env: { ...WITH_AI, voice: "azure" } });
  assert.deepEqual([r.asked.length, r.saved.length, r.voiced.length, r.pictured.length], [0, 0, 0, 0]);
  assert.deepEqual(r.report, { total: 0, done: 0, filled: { meaning: 0, sentence: 0, translation: 0, audio: 0 }, pictures: 0, requests: 0, failed: [], stopped: "", left: 0 });
  assert.match(read("web/js/review/fillmissingview.js"), /t\("Nothing is missing on these \{0\} cards\.", cards\.length\)/);
});

test("the save: the normal word save, a sentence only where there is still none, and no schedule or review record", async () => {
  const { saveParts } = await importView();
  const sent = [];
  const v = { id: 12, sentence: "", translation: "", meaning: "" };
  const kept = await saveParts(v, { meaning: "house", sentence: "mi casa", translation: "my ⟦house⟧" }, 99, async (path, opts) => { sent.push([path, opts.method, opts.body]); return { ...opts.body }; });
  assert.deepEqual(sent, [["/vocab/12", "PATCH", { sentence: "mi casa", sentence_if: "" }], ["/vocab/12", "PATCH", { meaning: "house", translation: "my ⟦house⟧" }]]);
  assert.deepEqual(kept, { sentence: "mi casa", meaning: "house", translation: "my ⟦house⟧" });
  assert.deepEqual(v, { id: 12, sentence: "mi casa", translation: "my ⟦house⟧", meaning: "house", updated_at: 99 });
  // A sentence reached the card meanwhile (another device, by sync): it stays, and the translation written for ours isn't kept.
  const w = { id: 13, sentence: "", translation: "", meaning: "" };
  const kept2 = await saveParts(w, { sentence: "mi casa", translation: "my ⟦house⟧" }, 99, async () => ({ sentence: "la casa de ella", translation: "" }));
  assert.deepEqual(kept2, {});
  assert.deepEqual(w, { id: 13, sentence: "la casa de ella", translation: "", meaning: "" });
  // Both files: the only things sent anywhere are word saves; nothing of the reviewer's record or schedule is near.
  const view = read("web/js/review/fillmissingview.js"), engine = read("web/js/review/fillmissing.js");
  assert.deepEqual([...view.matchAll(/(?:api|send)\(([^,)]+)/g)].map((m) => m[1]), ["`/vocab/${v.id}`", "`/vocab/${v.id}`", '"/vocab"']);
  for (const code of [view, engine]) assert.doesNotMatch(code.split("\n").filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).join("\n"), /fsrs|\/reviews|loadLog|deck\.js|schedule|memo\b/);
  assert.doesNotMatch(engine, /^import .*(app\.js|i18n\.js|define-service)/m, "the part without a screen stays without one");
});

/** The sheet's file needs the app around it: its save alone is taken out of it, as written, to be run here. */
async function importView() {
  const src = read("web/js/review/fillmissingview.js");
  const fn = src.slice(src.indexOf("export async function saveParts"), src.indexOf("/** The parts of a card this looks at"));
  assert.ok(fn.startsWith("export async function saveParts"));
  return import(`data:text/javascript,${encodeURIComponent(fn.replace("send = api", "send"))}`);
}

test("it reuses the app's own generators, and writes none", () => {
  const view = read("web/js/review/fillmissingview.js"), engine = read("web/js/review/fillmissing.js");
  // Meaning, sentence, translation: the dictionary, Add words' question and its reading, real sentences, the library.
  assert.match(engine, /import \{ AI_CHUNK, bareText, batchPrompt, chunks, coreText, entryKind, readBatch \} from "\.\.\/addwords\.js";/);
  assert.match(view, /import \{ NO_MEANINGS, dictionaryDefine \} from "\.\.\/meanings\.js";/);
  assert.match(view, /import \{ freeExample \} from "\.\.\/examples\.js";/);
  assert.match(view, /import \{ librarySentence \} from "\.\/sentencefind\.js";/);
  assert.match(view, /ask: askAi,\n\s+freeSentence: freeExample,\n\s+librarySentence,\n\s+voice: voiceMaker\(settings\(\)\),/);
  // Audio and pictures: the card voice of Settings, and the picture finder of "Add pictures".
  assert.match(view, /import \{ cardLanguage, voiceMaker \} from "\.\.\/voiceplay\.js";/);
  assert.match(view, /import \{ addPictures, onProgress as onPictures, stopPictures \} from "\.\.\/picturebatch\.js";/);
  assert.match(view, /return addPictures\(list\);/);
  // No prompt of its own: nothing here talks to a model in its own words.
  for (const code of [view, engine]) assert.doesNotMatch(code, /You (are|help|translate)|system: `|schema: \{/);
  // Never Memorization notes (the owner, 2026-11-30), nor Grammar notes.
  assert.deepEqual(FILL_PARTS, ["meaning", "sentence", "translation", "audio", "picture"]);
  // The same limits as every AI feature: it asks through askAi (the learner's own key, AI not switched off), and pictures
  // through the picture finder (its content filter, its pace, its cap for a day).
  assert.match(view, /import \{ askAi, definerConfig, noAi \} from "\.\.\/define-service\.js";/);
});

test("what the sheet says before Start: the requests, whose key, about what it costs, and what needs no key", () => {
  const view = read("web/js/review/fillmissingview.js");
  assert.match(view, /t\("This sends about \{0\} requests to \{1\} with your own key, one at a time \(\{2\} cards in each\)\.", ai, name, 20\)/);
  assert.equal(AI_CHUNK, 20);
  assert.match(view, /t\("This sends at most \{0\} requests to \{1\} with your own key, one at a time \(fewer if the dictionary has the words\)\.", ai, name\)/);
  assert.match(view, /cents < 0\.05 \? t\("That costs less than 0\.1¢\."\) : t\("That costs roughly \{0\}\.", formatCents\(cents\)\)/);
  assert.match(view, /t\("Nothing ticked uses an AI key\."\)/);
  assert.match(view, /dictionary: "From the built-in dictionary\. No key needed\.",/);
  assert.match(view, /device: "This device's own voice says your cards as you play them, so there is nothing to make\.",/);
  // While it runs: the count and Stop; at the end, what the AI was really asked, and what couldn't be filled in and why.
  assert.match(view, /box\.querySelector\("\.fm-big"\)\.textContent = t\("\{0\} of \{1\}", s\.done, s\.total\);/);
  assert.match(view, /<button type="button" class="fm-stop">\$\{esc\(t\("Stop"\)\)\}<\/button>/);
  assert.match(view, /t\("Couldn't be filled in"\)/);
  assert.match(view, /onUsage\(\(use\) => \{ const c = costCents\(use\);/, "the real cost, from what each request used");
  // Closing the sheet or leaving the page stops it after the step under way, and says what was kept.
  assert.match(view, /window\.addEventListener\("hashchange", onHash\);/);
  assert.match(view, /run\.stop\(\);\n\s+run\.finished\.then\(\(r\) => \{\n\s+toast\(t\("Stopped: \{0\} of \{1\} cards were done\. What was filled in is kept\.", r\.done, r\.total\)\);/);
});

test("no wording tells anyone to use a free key", () => {
  const texts = [];
  for (const file of ["web/js/review/fillmissingview.js", "web/js/review/fillmissing.js"]) {
    const code = read(file).split("\n").filter((l) => !/^\s*(\/\/|\/?\*)/.test(l) && !/^import /.test(l)).join("\n");
    texts.push(...[...code.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)].map((m) => m[1]), ...[...code.matchAll(/`((?:[^`\\]|\\.)*)`/g)].map((m) => m[1]));
  }
  assert.ok(texts.length > 80, "the sheet's words were found");
  // ("free" alone is the name, inside the code, of the way with no AI: never shown)
  for (const text of texts.filter((x) => x !== "free")) assert.doesNotMatch(text, /\bfree\b/i, text);
  for (const line of [...Object.values(WHY), OFFLINE_LINE, VOICE_KEY_LINE, PROTOTYPES.vocab_fill_missing.name]) assert.doesNotMatch(line, /\bfree\b/i, line);
});

test("its look: the app's own tokens, rows divided by lines, one main button, a thumb-sized target", () => {
  const css = read("web/css/app.css");
  const rules = css.match(/\.(?:fm|vsb-fill)[a-z-]*[^{]*\{[^}]*\}/g);
  assert.ok(rules.length >= 25);
  for (const r of rules) assert.doesNotMatch(r, /#[0-9a-f]{3,8}\b|rgba?\(|box-shadow/i, r);
  assert.match(css, /\.fm-row \{[^}]*min-height: 44px;[^}]*border-top: 1px solid var\(--line\);/);
  assert.match(css, /\.fm-foot button \{[^}]*min-height: 44px; border-radius: var\(--r-s\);/);
  assert.match(css, /\.vsb-fill \{[^}]*min-height: 44px;/);
  const view = read("web/js/review/fillmissingview.js");
  assert.equal(view.match(/class="primary /g).length, 3, "one main button on each face of the sheet: Start, Done, Done");
  assert.match(view, /<div class="progress fm-bar" aria-hidden="true"><i><\/i><\/div>/, "the app's own thin bar");
  // Every version: the phone and the web app take the whole review folder, and the stylesheet.
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/review",/);
});
