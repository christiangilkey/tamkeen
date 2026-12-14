// Run with: node --test tests/js/
// "Hear answers in a sentence" (prototype answer_sentence; the owner, 2026-12-12): web/js/game/answersay.js picks the
// word or its sentence once a game's question is answered, and every game asks it. Synced: tests/fixtures/game_merge.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
const proto = await import("../../web/js/prototype.js");
const { answerPart, hasSentence, sentencesOn, setSentences } = await import("../../web/js/game/answersay.js");
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

// (cards as the Vocab list gives them)
const episodeCard = { id: 1, text: "casa", sentence: "Mi ⟦casa⟧ es grande.", episode_id: 5, audio_type: "podcast", start: 3, end: 3.6, sent_start: 2.5, sent_end: 5 };
const episodeNoPlace = { ...episodeCard, id: 2, sent_start: null, sent_end: null };
const courseCard = { id: 3, text: "el", sentence: "⟦El⟧ café está muy caliente.", voice: { start: 0.06, end: 0.4, sent_start: 1.3, sent_end: 3.2 } };
const voiceNoSentence = { id: 4, text: "sol", sentence: "", voice: { start: 0.05, end: 0.5 } };
const textOnly = { id: 5, text: "perro", sentence: "El ⟦perro⟧ come." };
const bare = { id: 6, text: "gato", sentence: "" };

test("which cards have a sentence to say, without making anything new", () => {
  assert.equal(hasSentence(episodeCard), true, "its own recording, with the sentence's place in it");
  assert.equal(hasSentence(episodeNoPlace), false, "a recording of its own without the sentence's place: its word (a new voice would cost)");
  assert.equal(hasSentence(courseCard), true, "a course word's clip (word, pause, sentence)");
  assert.equal(hasSentence(voiceNoSentence), false);
  assert.equal(hasSentence(textOnly), true, "no audio yet: its voice is made with the sentence, or the device reads it");
  assert.equal(hasSentence(bare), false);
  assert.equal(hasSentence(null), false);
});

test("the word, unless the prototype and the switch are both on; then the sentence where there is one", () => {
  const game = {};
  proto.setPrototype(false);
  setSentences(game, true, 5);
  assert.deepEqual(game.say, { part: "sentence", at: 5 });
  assert.equal(sentencesOn(game), false, "the prototype off: as before");
  assert.equal(answerPart(courseCard, game), "word");
  proto.setPrototype(true);
  assert.equal(sentencesOn(game), true);
  assert.equal(answerPart(courseCard, game), "sentence");
  assert.equal(answerPart(episodeCard, game), "sentence");
  assert.equal(answerPart(bare, game), "word", "nothing to say in a sentence: the word alone");
  assert.equal(answerPart(episodeNoPlace, game), "word");
  setSentences(game, false, 6);
  assert.equal(answerPart(courseCard, game), "word");
  assert.equal(answerPart(courseCard, {}), "word", "never switched: off");
  assert.equal(answerPart(courseCard, { say: { part: "loud" } }), "word", "a strange value: off");
  assert.equal(answerPart(courseCard, null), "word");
  proto.setPrototype(false);
});

test("every game says its answer through answerPart; the switch is in the Game words box", () => {
  for (const f of ["web/js/game/fishing-ui.js", "web/js/game/farm-ui.js", "web/js/game/reviewplay.js"]) {
    const src = read(f);
    assert.match(src, /import \{ answerPart \} from "\.\/answersay\.js";/, f);
    assert.doesNotMatch(src, /\((v|c\.word|p\.v), "word"\)/, `${f}: no answer said as a bare word any more`);
    assert.match(src, /answerPart\(v, getGame\(\)\)/, f);
  }
  // (the practice round waits for a sentence less than for a word, and never longer than a word could hold it)
  const rp = read("web/js/game/reviewplay.js");
  const wait = (name) => Number(rp.match(new RegExp(`const ${name} = (\\d+);`))[1]);
  assert.ok(wait("SENTENCE_WAIT_MS") <= wait("AUDIO_WAIT_MS"));
});

test("the switch is synced like the aim switch: the one chosen later", () => {
  assert.match(read("web/js/game/merge.js"), /if \(sayB && \(!sayA \|\| num\(sayB\.at\) > num\(sayA\.at\)\)\) out\.say = sayB;/);
  assert.match(read("app/sync/gamemerge.py"), /out\["say"\] = say_b/);
  assert.equal(proto.PROTOTYPES.answer_sentence.released, false);
});

test("what the voice is given: the sentence's place in a recording or a course clip, or the sentence's text", async () => {
  const { sayCard } = await import("../../web/js/cardvoice.js");
  const calls = [];
  const deps = {
    playSnippet: async (v, a, b, o) => { calls.push(["clip", a, b, o.voice]); return { ended: Promise.resolve() }; },
    makeVoice: null,
    speakDevice: async (text) => { calls.push(["device", text]); return { ended: Promise.resolve() }; },
    lang: "es",
  };
  const game = { say: { part: "sentence", at: 1 } };
  proto.setPrototype(true);
  for (const v of [episodeCard, courseCard, textOnly, bare]) await sayCard(v, answerPart(v, game), deps);
  proto.setPrototype(false);
  assert.deepEqual(calls, [
    ["clip", 2.5, 5, false],                // the episode's own recording, at the sentence
    ["clip", 1.3, 3.2, true],               // the course word's clip, at its sentence
    ["device", "El perro come."],           // no audio: the device reads the sentence
    ["device", "gato"],                     // no sentence: the word alone
  ]);
});

test("the switch is in the Game words box, in both of its layouts", () => {
  const src = read("web/js/game/battle-ui.js");
  assert.equal((src.match(/m\.body\.append\(answerSwitch\(game, saveGame\)\)/g) || []).length, 2);
});

test("the switch is the app's own (the word popup's pill with its sliding knob), not the browser's checkbox; the whole row is its label", () => {
  const src = read("web/js/game/answersay.js");
  assert.match(src, /<label class="ans-say-row">/);
  assert.match(src, /<input type="checkbox" role="switch" class="ans-say-on"><span class="ans-say-track" aria-hidden="true"><\/span><\/label>/);
  const css = read("web/css/app.css");
  assert.match(css, /\.ans-say-on \{ position: absolute; width: 1px; height: 1px; margin: 0; opacity: 0;/, "the checkbox itself unseen");
  assert.match(css, /\.ans-say-track \{[^}]*border-radius: var\(--r-pill\);[^}]*background: var\(--ink-2\);/, "grey pill when off");
  assert.match(css, /\.ans-say-on:checked \+ \.ans-say-track \{ background: var\(--teal\); \}/, "teal when on");
  assert.match(css, /\.ans-say-on:checked \+ \.ans-say-track::after \{ inset-inline-start: 22px; \}/, "the knob slides across (the other way right to left)");
  assert.match(css, /\.ans-say-on:focus-visible \+ \.ans-say-track \{ outline:/, "a controller or keyboard sees where it is");
});

// "The right word in its sentence after a wrong answer" (prototype miss_sentence; the owner, 2026-12-13, from an
// Adventure battle): a wrong pick says the right word's sentence, a right one the word alone.
test("miss_sentence: a wrong pick says the sentence, a right one the word; nothing new without the prototype", () => {
  const game = {}; // (the switch never touched)
  proto.setPrototype(false);
  assert.equal(answerPart(courseCard, game, { wrong: true }), "word", "the prototype off: as before");
  proto.setPrototype(true);
  assert.equal(answerPart(courseCard, game, { wrong: true }), "sentence");
  assert.equal(answerPart(episodeCard, game, { wrong: true }), "sentence");
  assert.equal(answerPart(textOnly, game, { wrong: true }), "sentence", "no audio yet: the sentence is read");
  assert.equal(answerPart(courseCard, game, { wrong: false }), "word", "right: the word alone");
  assert.equal(answerPart(courseCard, game), "word", "no verdict given (the pond, the farm): the word");
  assert.equal(answerPart(bare, game, { wrong: true }), "word", "no sentence: the word alone");
  assert.equal(answerPart(episodeNoPlace, game, { wrong: true }), "word", "a recording without the sentence's place: the word");
  assert.equal(answerPart(courseCard, null, { wrong: true }), "sentence");
  assert.equal(answerPart(courseCard, { say: { part: "sentence" } }, { wrong: false }), "sentence", "the Game words switch still says every answer in a sentence");
  proto.setPrototype(false);
  assert.equal(proto.PROTOTYPES.miss_sentence.released, false);
});

test("miss_sentence: every battle (livebattle-ui.js) says a wrong pick's answer with { wrong }, without waiting", () => {
  const src = read("web/js/game/livebattle-ui.js");
  assert.match(src, /sayCard\(v, answerPart\(v, game, \{ wrong \}\)\)\.catch\(\(\) => \{\}\)/, "fire and forget, as the word");
  assert.match(src, /if \(choice !== null \|\| rival\) sayAnswer\(q, choice !== null && !correct\);/);
  assert.match(src, /s\.game_sound === false\) return;/, "game sound off: nothing said");
});
