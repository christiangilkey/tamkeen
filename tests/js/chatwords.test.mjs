// Words saved in an AI chat, read back into Add words (prototype "converse_prompts"; web/js/chatwords.js). The answers
// below are written the ways ChatGPT, Claude and Gemini really answer "export": fenced, bold, as tables, numbered, with
// dashes, fields missing, chatter around the block, the block twice. Each must give exactly the saved words.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { WORDS_END, WORDS_HEAD, chatClipboard, chatList, exportRules, hasChatWords, readChatWords } from "../../web/js/chatwords.js";
import { parseList } from "../../web/js/addwords.js";
import { buildPrompt } from "../../web/js/convprompt.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const words = (text) => readChatWords(text).map((w) => w.text);

test("the block as asked for: four columns, in order", () => {
  const got = readChatWords([
    "TAMKEEN WORDS",
    "el andén | platform | Te espero en el andén. | I'll wait for you on the platform.",
    "reservar | to book | Quiero reservar una mesa. | I want to book a table.",
    "END WORDS",
  ].join("\n"));
  assert.deepEqual(got, [
    { text: "el andén", meaning: "platform", sentence: "Te espero en el andén.", translation: "I'll wait for you on the platform." },
    { text: "reservar", meaning: "to book", sentence: "Quiero reservar una mesa.", translation: "I want to book a table." },
  ]);
});

test("ChatGPT style: chatter, a fenced block with a language tag, more chatter", () => {
  const answer = `Sure! Here are the words you saved:

\`\`\`text
TAMKEEN WORDS
la maleta | suitcase | Mi maleta no llegó. | My suitcase didn't arrive.
el vuelo | flight | Perdí el vuelo. | I missed the flight.
END WORDS
\`\`\`

Keep it up! 🎉 Want to keep practising?`;
  assert.deepEqual(words(answer), ["la maleta", "el vuelo"]);
});

test("Claude style: a bold heading and a markdown table with a header row and leading bars", () => {
  const answer = `**TAMKEEN WORDS**

| Word | Meaning | Sentence | Sentence meaning |
|------|---------|----------|------------------|
| **la aduana** | customs | Pasamos por la aduana. | We went through customs. |
| el pasaporte | passport | ¿Tienes el pasaporte? | Do you have your passport? |

**END WORDS**`;
  const got = readChatWords(answer);
  assert.deepEqual(got.map((w) => w.text), ["la aduana", "el pasaporte"]);
  assert.equal(got[0].meaning, "customs");
  assert.equal(got[1].translation, "Do you have your passport?");
});

test("Gemini style: a heading with a colon, numbered and bulleted lines, dashes instead of bars, no END line", () => {
  const answer = `### Tamkeen Words:
1. **reservar** – to book
2. el retraso – delay
- la vuelta | return trip | Compré ida y vuelta.

I hope this helps with your studies!`;
  const got = readChatWords(answer);
  assert.deepEqual(got.map((w) => w.text), ["reservar", "el retraso", "la vuelta"]);
  assert.equal(got[0].meaning, "to book");
  assert.equal(got[2].sentence, "Compré ida y vuelta.");
});

test("missing fields, labels, quotes and stray spacing are tidied; chatter and 'none' lines are not words", () => {
  const answer = `TAMKEEN WORDS
Here are the words you asked me to keep.
Word: el billete | Meaning: ticket | Sentence: “Necesito un billete.” |
  la tarjeta   |   card
hola
(none)
END WORDS`;
  const got = readChatWords(answer);
  assert.deepEqual(got.map((w) => w.text), ["el billete", "la tarjeta", "hola"]);
  assert.equal(got[0].meaning, "ticket");
  assert.equal(got[0].sentence, "Necesito un billete.");
  assert.equal(got[1].sentence, "");
  assert.equal(got[2].meaning, "");
});

test("the block twice (export, then the end of the feedback): each word once, the fuller entry kept, first order", () => {
  const answer = `TAMKEEN WORDS
el andén | platform
END WORDS
...later, the feedback...
2. Fixes: "yo tener" | "yo tengo"
TAMKEEN WORDS
el andén | platform | Te espero en el andén. | I'll wait on the platform.
la maleta | suitcase
END WORDS`;
  const got = readChatWords(answer);
  assert.deepEqual(got.map((w) => w.text), ["el andén", "la maleta"]);
  assert.equal(got[0].sentence, "Te espero en el andén.");
  assert.ok(!got.some((w) => /yo tener/.test(w.text)), "bars outside the block are not words");
});

test("Arabic and Chinese entries, Windows line ends and non-breaking spaces", () => {
  const answer = "TAMKEEN WORDS\r\nشنطة | suitcase | وين الشنطة؟ | Where's the suitcase?\r\n火车站 | train station\r\nEND WORDS\r\n";
  const got = readChatWords(answer);
  assert.deepEqual(got.map((w) => w.text), ["شنطة", "火车站"]);
  assert.equal(got[0].sentence, "وين الشنطة؟");
  assert.equal(got[1].meaning, "train station");
});

test("no block, no words: an ordinary pasted list is left to Paste a list as before", () => {
  assert.deepEqual(readChatWords("el gato – cat\nel perro – dog"), []);
  assert.equal(chatList("el gato – cat"), "");
  assert.equal(hasChatWords("hello"), false);
  assert.equal(hasChatWords("ok\n**TAMKEEN WORDS**\nx | y"), true);
  assert.deepEqual(readChatWords(""), []);
  assert.deepEqual(readChatWords(null), []);
});

test("chatList gives Add words' own pasted-list columns: word, meaning, sentence, translation", () => {
  const list = chatList("TAMKEEN WORDS\nla maleta | suitcase | Mi maleta no llegó. | My suitcase didn't arrive.\nel vuelo | flight\nEND WORDS");
  const { cards } = parseList(list, { lang: "es" });
  assert.deepEqual(cards, [
    { text: "la maleta", meaning: "suitcase", sentence: "Mi maleta no llegó.", translation: "My suitcase didn't arrive." },
    { text: "el vuelo", meaning: "flight", sentence: "", translation: "" },
  ]);
});

test("the clipboard is used only when it holds saved words", async () => {
  assert.equal(await chatClipboard(async () => "TAMKEEN WORDS\na | b"), "TAMKEEN WORDS\na | b");
  assert.equal(await chatClipboard(async () => "Let's have a relaxed conversation…"), "", "the prompt just copied is not words");
  assert.equal(await chatClipboard(async () => { throw new Error("denied"); }), "");
});

test("every prompt tells the AI how to write the word list when the student types export, briefly, before it begins", () => {
  const rules = exportRules("Spanish", "German").join("\n");
  assert.ok(rules.length < 400, "short, so the conversation keeps the room");
  assert.match(rules, /When I type "export" \(in writing, after we talk\)/);
  assert.match(rules, /its meaning in German/);
  for (const c of [{ mode: "free" }, { mode: "opi", item: "interview", level: "3" }, { mode: "opi", item: "flight", level: "2" }]) {
    const p = buildPrompt(c, { lang: "es", explain: "German" });
    const at = p.indexOf(WORDS_HEAD);
    assert.ok(at > 0 && p.indexOf(WORDS_END) > at, `${c.mode} ${c.item || ""}: the block's shape`);
    assert.ok(p.lastIndexOf("Begin now") > p.indexOf(WORDS_END), "before Begin now");
    assert.deepEqual(readChatWords(p), [], "the prompt's own example line is not mistaken for a word");
  }
});

test("Add words reads it (in prototype mode), the prompt builder and the Vocab menu offer it", () => {
  const wb = read("web/js/components/wordbuilder.js");
  assert.match(wb, /parseList\(\(chatOn && chatList\(text\)\) \|\| text,/, "Paste a list reads the block: its own preview, repeats and folder");
  assert.match(wb, /const chatOn = feature\("converse_prompts"\);/);
  assert.match(wb, /if \(paste\) \{ pasteBox\.value = /);
  const panel = read("web/js/components/convpromptpanel.js");
  assert.match(panel, /<button type="button" class="cp-paste">/);
  assert.match(panel, /openWordBuilder\(\{\s*mode: "paste", paste, folder: where/);
  assert.match(read("web/js/pages/vocab.js"), /feature\("converse_prompts"\) \? \[\{ label: "Paste words from your chat"/);
  assert.ok(read("mobile/scripts/build-www.mjs").includes(`"js/chatwords.js"`), "the phones get it");
});
