// The example sentence a saved word keeps (web/js/contexttrim.js, prototype context_trim): one sentence, and the
// clause around the word when that sentence is a long run-on one.
import test from "node:test";
import assert from "node:assert/strict";
import {
  CONTEXT_MAX_WORDS, contextSpan, sentenceSpans, trimContext,
} from "../../web/js/contexttrim.js";
import { cardSentence, trimSpan } from "../../web/js/cardtext.js";

const keep = (text, word) => { const at = text.indexOf(word); assert.ok(at >= 0, word); return trimContext(text, at, at + word.length); };

// ----- English -----
test("English: two sentences keep the word's one", () => {
  assert.equal(keep("The meeting ran late. Afterwards we went to the old bakery near the station for coffee.", "bakery"),
    "Afterwards we went to the old bakery near the station for coffee.");
});
test("English: a run-on sentence comes down to the word's clause", () => {
  const s = "I went to the market this morning and I bought apples, oranges and a big loaf of bread, but when I got home I realised I had forgotten the milk, so I had to go all the way back again in the rain.";
  assert.equal(keep(s, "forgotten"), "but when I got home I realised I had forgotten the milk");
});
test("English: a short sentence is untouched", () => {
  assert.equal(keep("She smiled at the old man.", "smiled"), "She smiled at the old man.");
  assert.deepEqual(contextSpan("She smiled.", 4, 10), { lo: 0, hi: 11, cut: false });
});
test("English: short forms and decimals end no sentence", () => {
  assert.equal(keep("Dr. Smith paid $3.50 for the tea. Then he left.", "tea"), "Dr. Smith paid $3.50 for the tea.");
  assert.equal(keep("We met Mr. J. K. Brown at 10.30 today. He was late.", "Brown"), "We met Mr. J. K. Brown at 10.30 today.");
  assert.equal(sentenceSpans("Apples, pears, etc. are fruit. Yes.").length, 2);
});
test("English: a thin clause takes in its neighbours", () => {
  const s = "After the long walk through the hills that afternoon, tired, we sat down by the river and ate the sandwiches we had packed that morning before leaving home.";
  const out = keep(s, "tired");
  assert.ok(out.includes("tired") && out.split(/\s+/).length >= 6, out);
});
test("English: a new line ends a sentence (subtitles, lists)", () => {
  assert.equal(keep("first line here\nthe word is here", "word"), "the word is here");
});

// ----- Spanish -----
test("Spanish: a run-on sentence comes down to the word's clause", () => {
  const s = "Fui al mercado esta mañana y compré manzanas, naranjas y una barra de pan grande, pero cuando llegué a casa me di cuenta de que había olvidado la leche, así que tuve que volver bajo la lluvia.";
  assert.equal(keep(s, "olvidado"), "pero cuando llegué a casa me di cuenta de que había olvidado la leche");
});
test("Spanish: two sentences, ¿ ? and Sra.", () => {
  assert.equal(keep("La Sra. García vive aquí. ¿Dónde está la estación de tren?", "estación"), "¿Dónde está la estación de tren?");
  assert.equal(keep("La Sra. García vive aquí. ¿Dónde está la estación de tren?", "García"), "La Sra. García vive aquí.");
});
test("Spanish: a short sentence is untouched", () => {
  assert.equal(keep("Me gusta mucho el café.", "café"), "Me gusta mucho el café.");
});

// ----- Arabic (right to left) -----
test("Arabic: a run-on news sentence comes down to the word's clause", () => {
  const s = "ذهبت إلى السوق صباح اليوم واشتريت التفاح والبرتقال وخبزاً كبيراً، لكن عندما وصلت إلى البيت أدركت أنني نسيت الحليب، فاضطررت إلى العودة مرة أخرى تحت المطر الشديد.";
  assert.equal(keep(s, "الحليب"), "لكن عندما وصلت إلى البيت أدركت أنني نسيت الحليب");
});
test("Arabic: two sentences, ؟ ends one", () => {
  assert.equal(keep("قال المدير إن الاجتماع سيبدأ غداً. هل أنت مستعد؟", "مستعد"), "هل أنت مستعد؟");
  assert.equal(keep("قال المدير إن الاجتماع سيبدأ غداً. هل أنت مستعد؟", "الاجتماع"), "قال المدير إن الاجتماع سيبدأ غداً.");
});
test("Arabic: a short sentence is untouched", () => {
  assert.equal(keep("أحب القهوة كثيراً.", "القهوة"), "أحب القهوة كثيراً.");
});

// ----- Chinese (no spaces) -----
test("Chinese: a run-on sentence comes down to the word's clause", () => {
  const s = "我今天早上去了市场，买了苹果、橘子和一个很大的面包，但是回到家的时候我发现我忘了买牛奶，所以我不得不冒着大雨再走回去一趟。";
  assert.equal(keep(s, "牛奶"), "但是回到家的时候我发现我忘了买牛奶");
});
test("Chinese: 。 ends a sentence with no space after it", () => {
  assert.equal(keep("我很累。你呢？我们回家吧。", "回家"), "我们回家吧。");
});
test("Chinese: a short sentence is untouched", () => {
  assert.equal(keep("我喜欢喝茶。", "茶"), "我喜欢喝茶。");
});

// ----- a transcript's words, joined as the player saves them -----
test("transcript words: Chinese, joined without spaces", () => {
  const text = "我今天早上去了市场，买了苹果和一个很大的面包，但是回到家的时候我发现我忘了买牛奶，所以我不得不冒着大雨再走回去一趟。";
  assert.equal(keep(text, "牛奶"), "但是回到家的时候我发现我忘了买牛奶");
});

// ----- with the prototype off (as here), saving and the cards are as before -----
test("prototype off: cards as before", () => {
  assert.equal(cardSentence("The meeting ran late. We left.", "left"), "The meeting ran late. We left.");
  assert.deepEqual(trimSpan("The meeting ran late. We left.", 25, 29), { lo: 0, hi: 30, before: false, after: false });
});
