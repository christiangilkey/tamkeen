// Words saved in an AI chat, brought back into Tamkeen (prototype "converse_prompts"; the owner, 2026-12-01: "a way for
// users to mark the words that they're hearing in the conversation ... and having a way within Tamkeen to easily paste
// whatever the AI gives them ... We already have an add as list function"). The prompt builder (convprompt.js) tells
// the AI: "save" and a word keeps it (said back by voice), "export" (typed after the call) writes them all in one block:
//
//   TAMKEEN WORDS
//   word | meaning | the sentence from the chat | that sentence's meaning
//   END WORDS
//
// Real models wrap it as they please: in a code fence, in bold, as a markdown table with a header row, numbered, with
// "–" in place of "|", with a field missing, with chatter before and after, several blocks over one chat. readChatWords
// keeps only the entries, and chatList turns them into the lines Add words' "Paste a list" already reads (tab columns:
// word, meaning, sentence, translation; addwords.js splitLine), so the preview, the repeats and the folder are its own.
// Pure: tests/js/chatwords.test.mjs feeds it messy answers.

import { splitLine } from "./addwords.js";

export const WORDS_HEAD = "TAMKEEN WORDS";
export const WORDS_END = "END WORDS";

/** A line without its markdown dressing: "**TAMKEEN WORDS:**" → "TAMKEEN WORDS". */
const bare = (line) => String(line || "").replace(/[*_`#>~]+/g, " ").replace(/\s+/g, " ").replace(/[:：]\s*$/, "").trim();
const isHead = (line) => /^tamkeen\s*words\b/i.test(bare(line));
const isEnd = (line) => /^end\s*(of\s*)?words\b/i.test(bare(line));
const isFence = (line) => /^\s*(```|~~~)/.test(line);
const isRule = (line) => /^[\s|:+-]*$/.test(line) && /-{2,}/.test(line); // a markdown table's |---|---| row
const LIST_MARK = /^\s*(?:[-*•·▪◦]|\d{1,3}[.)]|\(\d{1,3}\))\s+/u;
// (a header row the model added: "Word | Meaning | Example", in English; the learner's own words never look like this)
const LABELS = /^(?:words?|terms?|phrases?|word or phrase|word\/phrase|vocabulary|expression|meaning|meanings|translation|definition|english|sentence|example|example sentence|context|sentence meaning|sentence translation|translation of the sentence)$/i;

/** One cell, tidied: no bold, code marks, surrounding quotes or "Meaning:" labels. */
function cell(s) {
  return String(s || "")
    .replace(/\*\*|__|`/g, "")
    .replace(/^\s*(?:word|meaning|translation|sentence|example|context)\s*[:：]\s*/i, "")
    .trim()
    .replace(/^["“”«»„'‘’「『]+|["“”«»„'‘’」』]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** One line of the block as [word, meaning, sentence, translation], or null for a line that is not an entry. */
function entry(line) {
  let s = String(line || "").replace(LIST_MARK, "").trim();
  if (!s || isRule(s) || isFence(s)) return null;
  let parts;
  if (s.includes("|")) {
    s = s.replace(/^\|/, "").replace(/\|\s*$/, "");
    parts = s.split("|").map(cell);
  } else if (/\t/.test(s)) parts = s.split("\t").map(cell);
  else {
    // (no bars: "word – meaning", "word = meaning", "word; meaning; …" as a pasted list reads them)
    parts = splitLine(s).map(cell);
    // A line of chatter inside the block ("Here are your words.") is not a word.
    if (!parts[1] && /[.:!?。]$/.test(parts[0]) && parts[0].split(/\s+/).length > 3) return null;
  }
  while (parts.length < 4) parts.push("");
  const [word, meaning, sentence, translation] = parts;
  if (!word || /^\(?(?:none|nothing( saved)?( yet)?|no words?( saved)?( yet)?)\)?\.?$/i.test(word)) return null;
  // (a header row, or the prompt's own example line pasted along with the chat: "word | its meaning in English | …")
  if (LABELS.test(word) && (!meaning || LABELS.test(meaning) || /(?:meaning|translation|definition)/i.test(meaning))) return null;
  return [word, meaning, sentence, translation];
}

/**
 * The saved words in a pasted chat: [{text, meaning, sentence, translation}], each word once (a later block's entry
 * fills what an earlier one left out), in the order first saved. [] when there is no "TAMKEEN WORDS" block.
 */
export function readChatWords(text) {
  const lines = String(text ?? "").replace(/\r\n?/g, "\n").replace(/ /g, " ").split("\n");
  const found = new Map();
  let inBlock = false, got = 0;
  for (let j = 0; j < lines.length; j++) {
    const l = lines[j];
    if (isHead(l)) { inBlock = true; got = 0; continue; }
    if (!inBlock) continue;
    if (isEnd(l)) { inBlock = false; continue; }
    if (isFence(l)) { if (got) inBlock = false; continue; } // (the fence round the block ends it once it has entries)
    if (!l.trim()) {
      // A blank line after entries ends a block that has no END line, unless more entries follow it.
      const next = lines.slice(j + 1).find((x) => x.trim());
      if (got && (!next || isHead(next) || !next.includes("|"))) inBlock = false;
      continue;
    }
    const e = entry(l);
    if (!e) continue;
    got++;
    const key = e[0].normalize("NFC").toLocaleLowerCase();
    const had = found.get(key);
    found.set(key, had ? e.map((v, k) => v || had[k]) : e);
  }
  return [...found.values()].map(([word, meaning, sentence, translation]) => ({
    text: word.slice(0, 200), meaning: meaning.slice(0, 500), sentence: sentence.slice(0, 1000), translation: translation.slice(0, 1000),
  }));
}

/** Does pasted `text` hold a saved-words block? */
export const hasChatWords = (text) => String(text ?? "").split(/\r\n?|\n/).some(isHead);

/** The saved words as Add words' pasted-list lines (tab columns), or "" when `text` has no block. */
export function chatList(text) {
  const tidy = (s) => String(s || "").replace(/[\t\n]+/g, " ");
  return readChatWords(text).map((w) => [w.text, w.meaning, w.sentence, w.translation].map(tidy).join("\t").replace(/\t+$/, "")).join("\n");
}

/**
 * The clipboard's text when it holds saved words, else "" (a clipboard that can't be read, or holds something else,
 * gives an empty "Paste a list" to paste into by hand). `read`: the app's readClipboard (app.js, per version).
 */
export async function chatClipboard(read) {
  try {
    const text = await Promise.race([read(), new Promise((done) => setTimeout(() => done(""), 2000))]);
    return hasChatWords(text) ? String(text) : "";
  } catch { return ""; }
}

/**
 * The written word list, for after a spoken conversation (convprompt.js voiceRules): the student types "export" in the
 * same chat, where ChatGPT, Claude and Gemini keep the call's transcript, and copies the block it writes. In writing,
 * because a block read aloud is no use and a voice reply can't hold text that isn't spoken.
 */
export function exportRules(L, explain = "English") {
  return [
    `THE WORD LIST. When I type "export" (in writing, after we talk), reply in writing with every word I saved, in this block and nothing else, one per line, in ${L} as we used it:`,
    WORDS_HEAD,
    `word | its meaning in ${explain} | the sentence from our talk | that sentence in ${explain}`,
    WORDS_END,
  ];
}
