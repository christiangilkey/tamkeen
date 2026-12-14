// Prototype context_trim switched on (prototype mode on this "device"): words saved now keep the short part, and
// words saved before are shown cut the same way on their cards, their saved sentence unchanged.
import test from "node:test";
import assert from "node:assert/strict";

globalThis.localStorage = { getItem: (k) => (k === "tamkeenPrototype" ? "1" : null), setItem() {}, removeItem() {} };
const { savedContext, savedSentence } = await import("../../web/js/contexttrim.js");
const { cardSentence } = await import("../../web/js/cardtext.js");

test("saving: the clause, and the clip's word range with it", () => {
  const words = "I went to the market and bought bread, but I forgot the milk, so I went back in the heavy rain later that evening with my old umbrella and boots on.".split(" ");
  const k = words.indexOf("forgot");
  const r = savedContext(words, 0, words.length - 1, k, k, "en");
  assert.equal(r.text, "I went to the market and bought bread, but I forgot the milk");
  assert.ok(r.sj < words.length - 1);
});
test("saving from a conversation line: one sentence", () => {
  assert.equal(savedSentence("The meeting ran late. Afterwards we went to the bakery.", "bakery"), "Afterwards we went to the bakery.");
  assert.equal(savedSentence("Hello there.", "missing"), "Hello there.");
});
test("cards of words saved before: one sentence, no ellipsis needed", () => {
  const saved = "The meeting ran late. Afterwards we went to the bakery.";
  assert.equal(cardSentence(saved, "bakery"), "Afterwards we went to the bakery.");
  assert.equal(cardSentence("She smiled at me.", "smiled"), "She smiled at me.");
});
test("cards: lit marks stay lit inside the part kept", () => {
  assert.equal(cardSentence("The meeting ran late. Afterwards we went to the ⟦bakery⟧.", "bakery"), "Afterwards we went to the ⟦bakery⟧.");
});
