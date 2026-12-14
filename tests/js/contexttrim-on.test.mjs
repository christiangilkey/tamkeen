// Prototype context_trim switched on (prototype mode on this "device"): a word is saved with its whole sentence, as
// before, and its card shows one sentence, cut to the word's clause when long; its own recording plays that part.
import test from "node:test";
import assert from "node:assert/strict";

globalThis.localStorage = { getItem: (k) => (k === "tamkeenPrototype" ? "1" : null), setItem() {}, removeItem() {} };
const { cardSentence, cardSentencePart } = await import("../../web/js/cardtext.js");
const { shownSentenceTimes } = await import("../../web/js/cardvoice.js");

const RUN_ON = "I went to the market and bought bread, but I forgot the milk, so I went back in the heavy rain later that evening with my old umbrella and boots on.";

test("cards: one sentence, no ellipsis needed", () => {
  const saved = "The meeting ran late. Afterwards we went to the bakery.";
  assert.equal(cardSentence(saved, "bakery"), "Afterwards we went to the bakery.");
  assert.equal(cardSentence("She smiled at me.", "smiled"), "She smiled at me.");
});
test("cards: a run-on sentence shows the word's clause", () => {
  assert.equal(cardSentence(RUN_ON, "forgot"), "I went to the market and bought bread, but I forgot the milk");
  assert.equal(cardSentence(RUN_ON, "umbrella"), "so I went back in the heavy rain later that evening with my old umbrella and boots on.");
});
test("cards: lit marks stay lit inside the part kept", () => {
  assert.equal(cardSentence("The meeting ran late. Afterwards we went to the ⟦bakery⟧.", "bakery"), "Afterwards we went to the ⟦bakery⟧.");
});
test("where the part shown lies in the whole sentence", () => {
  const { text, lo, hi } = cardSentencePart(RUN_ON, "forgot");
  assert.equal(text, RUN_ON);
  assert.equal(text.slice(lo, hi), "I went to the market and bought bread, but I forgot the milk");
});
test("its own recording plays about the part shown", () => {
  // The whole sentence is 10 s long in the recording.
  const [a1, b1] = shownSentenceTimes({ text: "forgot", sentence: RUN_ON }, 20, 30);
  assert.equal(a1, 20);                     // the start of the sentence...
  assert.ok(b1 > 23 && b1 < 25.5, b1);       // ...to a bit after "milk" (about 40% in)
  const [a2, b2] = shownSentenceTimes({ text: "umbrella", sentence: RUN_ON }, 20, 30);
  assert.ok(a2 > 23 && a2 < 25.5, a2);
  assert.equal(b2, 30);
  // A short sentence plays whole; so does a card with no sentence times.
  assert.deepEqual(shownSentenceTimes({ text: "smiled", sentence: "She smiled at me." }, 4, 6), [4, 6]);
  assert.deepEqual(shownSentenceTimes({ text: "x", sentence: RUN_ON }, null, null), [null, null]);
});
