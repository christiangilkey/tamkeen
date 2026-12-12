// Finding the questions in a lesson's document (lesson bundles: components/lessonpanel.js). No screen code, no
// network: the same rules on the computer, the phones and the web app.
//
// In: the document's lines in reading order, as lessonfiles.js reads them out of a PDF, a Word file, plain text or
// a scanned page: [{text, para?, list?: {level, label}, box?: "empty"|"checked", heading?: 1-3}] (`para`: a new
// paragraph starts here; `list`: Word's own numbering, which isn't in the text; `box`: a tick box in front).
// Out: { items, key } where items, in the document's order, are passage blocks {type: "block", kind, text} and
// questions {type: "q", q: {id, kind, prompt, options: [{id, label, text}], lines, number}}, and key is the answer
// key found in the document itself ({question id: option id | [option ids] | text}): an "Answer: b" line, a ticked
// box, or an "Answer key" section at the end ("1. b  2. c").
// kind: "choice" (one answer), "multi" (tick every right one), "tf" (true or false), "text" (written answer; `lines`
// says how much room: 1 = a short answer, 3 or more = a paragraph).

import COMMON_EN from "./wordlists/en.js";

// ---------- reading the marks at the start of a line ----------
const DIGITS = { "٠": 0, "١": 1, "٢": 2, "٣": 3, "٤": 4, "٥": 5, "٦": 6, "٧": 7, "٨": 8, "٩": 9,
  "۰": 0, "۱": 1, "۲": 2, "۳": 3, "۴": 4, "۵": 5, "۶": 6, "۷": 7, "۸": 8, "۹": 9 };
export const westernDigits = (s) => String(s || "").replace(/[٠-٩۰-۹]/g, (d) => String(DIGITS[d]));

// The letters options are labelled with: Latin a–h, Arabic أ ب ج د ه و ز ح (and ا for أ), Persian ب پ…,
// Cyrillic а б в г д е, Greek-free. Option labels are compared by these keys.
const ARABIC_LABELS = ["أ", "ب", "ج", "د", "ه", "و", "ز", "ح"];
const CYRILLIC_LABELS = ["а", "б", "в", "г", "д", "е", "ж", "з"];
export function labelKey(label) {
  let s = westernDigits(String(label || "").trim().toLowerCase()).replace(/[()[\].:)\-–]/g, "");
  if (s === "ا" || s === "آ" || s === "إ") s = "أ";
  if (s === "هـ") s = "ه";
  let i = ARABIC_LABELS.indexOf(s);
  if (i >= 0) return String.fromCharCode(97 + i);
  i = CYRILLIC_LABELS.indexOf(s);
  if (i >= 0) return String.fromCharCode(97 + i);
  if (/^[a-h]$/.test(s)) return s;
  if (/^[1-8]$/.test(s)) return String.fromCharCode(96 + Number(s));
  return s;
}

const NUM = String.raw`(?:\d{1,3}|[٠-٩]{1,3}|[۰-۹]{1,3})`;
// "1.", "1)", "(1)", "1-", "Q1.", "Question 1:", "Q 1", "١.", "س١:", "السؤال ١:", "Вопрос 1.", "问题1", "第1题"
const QUESTION_STRICT = new RegExp(String.raw`^(?:(?:q(?:uestion)?|pregunta|frage|domanda|questão|вопрос|задание|السؤال|سؤال|س|سوال|پرسش|问题|問題|문제)\s*[.:#]?\s*(${NUM})[.:)\-–،]?|[(\[](${NUM})[)\]]|(${NUM})\s*[.)\-–:،])\s*(.+)$`, "iu");
const CJK_QUESTION = new RegExp(String.raw`^第\s*(${NUM})\s*[题題]\s*[:：.]?\s*(.+)$`, "u");
// "a)", "a.", "(a)", "A)", "[a]", "أ)", "أ-", "(ب)", "а)"; a capital letter needs ")" or "." AND a following capital-
// free or any text (titles like "A. Reading" are only taken as options right after a question).
const OPTION_RE = /^[(\[]?([a-hA-H]|[أاإآبجدهوزح]|هـ|[а-зА-З])\s*[)\].:\-–]\s*(.+)$/u;
// Tick boxes and the like drawn in front of an option.
const BOX_EMPTY = /^(?:[☐□○◯⬜❍◻▢⚪◦]|\[\s?\]|\(\s?\))\s*(.+)$/u;
const BOX_TICKED = /^(?:[☒☑✓✔✅●◉■▣⬛]|\[[xX✓✔]\]|\([xX✓✔]\))\s*(.+)$/u;
// ---------- a scanned page (prototype better_scans: lessonfiles.js marks its lines `scan`) ----------
// Tesseract misreads the letters in front of the options of a smudged test: "(B)" comes out "iB)", "8." or "®)", "(C)"
// "©" or "0", "(D)" "(0D)", "(DP)", "00)" or "»)", "(A)" "(4)", and a label at the end of an English line in a right-to-
// left run turns round (")4("). On a scanned line one of these is taken as an option, but only as the letter due next
// under a question (a lone "A" or "a" is a word, never a label).
const LOOKALIKE = {
  a: ["a", "4", "á", "à", "ta", "al", "λ", "@"],
  b: ["b", "8", "3", "ib", "lb", "13", "6", "by", "®", "é", "r"],
  c: ["c", "©", "0", "o", "g", "e", "€", "¢", "cc", "oc", "(c"],
  d: ["d", "0d", "od", "®", "00", "0", "o", "dp", "p", "8", "q", "dd", "ob", "»", ">", "©", "@", "d»"],
};
const LABEL_JUNK = /[()[\]{}.,:;|\-–_'"‘’“”`!*]/gu;
const scanCore = (token) => token.replace(LABEL_JUNK, "").toLowerCase();
// A line that is only a question's number ("7.", "No. 38:", "16 :"), with at most a speck beside it ("33. ١"): a scan
// puts the number of a question set at the side on a line of its own.
const LONE_NUMBER = new RegExp(String.raw`^(?:\S\s+)?(?:no\.?\s*)?[(\[]?(${NUM})\s*[.):]?[)\]]?\s*[:\-–]?(?:\s+\S)?$`, "iu");
const RTL_TEXT = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
// A speck or stroke at the start or end of a scanned option ("(D) © Continue…", "…sanctions. -", "…a check. |").
const EDGE_SPECK = /^(?:[^\p{L}\p{N}(\[]{1,2}\s+)+|(?:\s+[^\p{L}\p{N})\].!?]{1,2})+$/gu;

// "Answer: b", "Ans. b", "Key: b", "الجواب: ب", "الإجابة: ب", "پاسخ: ب", "Réponse : b", "Respuesta: b", "Ответ: б", "答案：B"
const ANSWER_RE = /^(?:answer|ans|key|correct answer|الجواب|الإجابة|الاجابة|الإجابة الصحيحة|جواب|پاسخ|réponse|respuesta|resposta|antwort|risposta|ответ|答案|정답|答え)\s*[.:：\-–]\s*(.*)$/iu;
// An "Answer key" heading: what follows it is the key, not the lesson.
const KEY_HEAD = /^(?:answer key|answers|key|answer sheet|الإجابات|مفتاح الإجابة|مفتاح الإجابات|الأجوبة|کلید پاسخ|پاسخ‌ها|corrigé|réponses|respuestas|clave de respuestas|soluciones|lösungen|soluzioni|respostas|gabarito|ответы|ключ|答案|정답|解答)\s*[:：]?$/iu;
// Room left for writing: a line of underscores or dots, or "Answer: ______".
const BLANK_LINE = /^[\s_.…\-–—]{6,}$/u;
const HAS_BLANK = /_{3,}|\.{5,}|…{2,}/u;
// True or false, in the languages Tamkeen teaches (the words used become the two choices).
const TF_WORDS = [
  [/\b(?:true\s*(?:or|\/)\s*false|t\s*\/\s*f)\b/i, "True", "False"],
  [/صح\s*(?:أو|ام|أم|\/)\s*خطأ|صواب\s*(?:أو|أم|\/)\s*خطأ/u, "صح", "خطأ"],
  [/درست\s*(?:یا|\/)\s*نادرست/u, "درست", "نادرست"],
  [/\bvrai\s*(?:ou|\/)\s*faux\b/i, "Vrai", "Faux"],
  [/\bverdadero\s*(?:o|\/)\s*falso\b/i, "Verdadero", "Falso"],
  [/\bverdadeiro\s*(?:ou|\/)\s*falso\b/i, "Verdadeiro", "Falso"],
  [/\bvero\s*(?:o|\/)\s*falso\b/i, "Vero", "Falso"],
  [/\brichtig\s*(?:oder|\/)\s*falsch\b/i, "Richtig", "Falsch"],
  [/правда\s*(?:или|\/)\s*ложь|верно\s*(?:или|\/)\s*неверно/iu, "Верно", "Неверно"],
  [/对\s*(?:还是|或|\/)\s*错|正确\s*(?:还是|或|\/)\s*错误/u, "对", "错"],
  [/맞음\s*(?:\/|또는)\s*틀림|참\s*(?:\/|또는)\s*거짓/u, "맞음", "틀림"],
];
// "Choose all that apply", "tick two", "اختر كل", "Отметьте все": more than one answer.
const MULTI_RE = /\b(?:all that apply|select all|choose all|tick all|check all|choose two|choose three|select two|select three|more than one)\b|اختر كل|اختر جميع|اختر إجابتين|همه موارد|toutes les réponses|todas las que|все верные|отметьте все|多选|복수/iu;
// A section's instructions ("Part 2", "Section B", "Questions 1–5", "Listen to track 3…") stay passage text.
const ENDS_SENTENCE = /[.!?؟。！？:：;؛]$/u;
const ENDS_QUESTION = /[?؟？]$/u;

export const MAX_QUESTIONS = 200;
export const MAX_ITEMS = 6000; // passage paragraphs, headings, questions and sound links, all together
export const MAX_OPTIONS = 12;
export const MAX_PROMPT = 2000;
export const MAX_OPTION = 500;

const tidy = (s) => String(s || "").replace(/\s+/g, " ").trim();

function tfOf(text) {
  for (const [re, yes, no] of TF_WORDS) if (re.test(text)) return [yes, no];
  return null;
}

/** "a) Cairo b) Rabat c) Baghdad" on one line: the options in it (two or more), or null. */
export function inlineOptions(text) {
  const s = ` ${text}`;
  const re = /\s[(\[]?([a-hA-H]|[أاإبجدهوزح]|[а-з])\s*[)\]]\s*/gu;
  const marks = [];
  let m;
  while ((m = re.exec(s))) marks.push({ at: m.index, end: m.index + m[0].length, label: m[1] });
  // labels must run a, b, c… from the first mark on
  const run = [];
  for (const mk of marks) {
    const want = String.fromCharCode(97 + run.length);
    if (labelKey(mk.label) === want) run.push(mk);
  }
  if (run.length < 2) return null;
  const head = s.slice(0, run[0].at).trim();
  const options = run.map((mk, k) => ({ label: mk.label, text: s.slice(mk.end, k + 1 < run.length ? run[k + 1].at : s.length).trim() }));
  if (options.some((o) => !o.text)) return null;
  return { head, options };
}

function questionStart(line) {
  const text = line.text;
  if (line.list && line.list.level === 0 && /\d/.test(westernDigits(line.list.label))) {
    return { number: Number(westernDigits(line.list.label).replace(/\D/g, "")) || 0, prompt: text };
  }
  let m = CJK_QUESTION.exec(text);
  if (m) return { number: Number(westernDigits(m[1])), prompt: m[2] };
  m = QUESTION_STRICT.exec(text);
  if (m) {
    const n = m[1] || m[2] || m[3];
    if (Number(westernDigits(n)) > 500) return null; // a year or a page number, not a question
    return { number: Number(westernDigits(n)), prompt: m[4] };
  }
  return null;
}

function optionStart(line, expectOptions) {
  if (line.list && line.list.level > 0) return { label: line.list.label || "", text: line.text, ticked: line.box === "checked" };
  if (line.list && /^[a-h]$/i.test(labelKey(line.list.label)) && !/^\d/.test(line.list.label)) {
    return { label: line.list.label, text: line.text, ticked: line.box === "checked" };
  }
  if (line.box) return { label: "", text: line.text, ticked: line.box === "checked" };
  let m = BOX_TICKED.exec(line.text);
  if (m) return { label: "", text: m[1], ticked: true };
  m = BOX_EMPTY.exec(line.text);
  if (m) return { label: "", text: m[1], ticked: false };
  m = OPTION_RE.exec(line.text);
  if (m) {
    const capital = /^[A-H]$/.test(m[1]);
    if (capital && !expectOptions) return null; // "A. Reading": a section, unless options are due
    let text = m[2];
    let ticked = false;
    // "b) Rabat ✓" or "c) Baghdad (correct)" or "*d) …": the teacher's key in the file
    if (/\s*(?:[✓✔✅]|\(correct\)|\*)\s*$/iu.test(text)) { ticked = true; text = text.replace(/\s*(?:[✓✔✅]|\(correct\)|\*)\s*$/iu, ""); }
    return { label: m[1], text, ticked };
  }
  return null;
}

/** The answer an "Answer: …" line, a key entry or a ticked box gives, as option ids or text. */
export function answerFor(q, raw) {
  const text = tidy(raw).replace(/[.。]$/u, "");
  if (!text || BLANK_LINE.test(text) || /^_+$/.test(text)) return null;
  if (q.kind === "text") return text;
  // "b", "B)", "(b)", "b and d", "b, d", "أ و ج"
  const parts = text.split(/\s*(?:,|،|;|\/|\band\b|\bet\b|\by\b|\bи\b| و |&|\+)\s*|\s+/u).filter(Boolean);
  const ids = [];
  for (const p of parts) {
    const key = labelKey(p);
    const byLabel = q.options.find((o) => labelKey(o.label) === key && key.length === 1);
    const byText = q.options.find((o) => tidy(o.text).toLowerCase() === p.toLowerCase());
    const hit = byLabel || byText;
    if (hit && !ids.includes(hit.id)) ids.push(hit.id);
  }
  if (!ids.length) {
    const whole = q.options.find((o) => tidy(o.text).toLowerCase() === text.toLowerCase());
    if (whole) ids.push(whole.id);
  }
  if (!ids.length) return null;
  return q.kind === "multi" ? ids : ids[0];
}

function newQuestion(number, prompt) {
  return { id: "", kind: "text", prompt: tidy(prompt), options: [], lines: 1, number, tf: null, _keyRaw: null, _ticked: [] };
}

function finishQuestion(q) {
  // "Where is Cairo? a) Egypt b) Morocco": the options were on the question's own line
  if (!q.options.length) {
    const inl = inlineOptions(q.prompt);
    if (inl && inl.head) { q.prompt = inl.head; q.options = inl.options.map((o) => ({ ...o, ticked: false })); }
  }
  q.tf = tfOf(q.prompt);
  if (q.options.length >= 2) q.kind = MULTI_RE.test(q.prompt) || q._ticked.length > 1 ? "multi" : "choice";
  else if (q.tf) {
    q.kind = "tf";
    q.options = [{ label: "", text: q.tf[0] }, { label: "", text: q.tf[1] }];
  } else {
    q.kind = "text";
    // (one option alone, the others' letters misread on a scan ("iB) A tree", "(0D)"): its words stay with the question
    // rather than being lost)
    if (q.options.length === 1) q.prompt = tidy(`${q.prompt} ${q.options[0].label.replace(/^[(\[]+|[)\].:\-–]+$/gu, "")}) ${q.options[0].text}`);
    q.options = [];
  }
  // a short answer line ("The capital is ____.") or room for a paragraph
  if (q.kind === "text") q.lines = Math.max(1, Math.min(12, q.lines));
  // (a label is kept as the letter alone: Word's "a)" and "(b)" become "a" and "b"; the screen adds its own bracket)
  const bare = (l) => tidy(l).replace(/^[(\[]+|[)\].:\-–]+$/gu, "");
  q.options = q.options.slice(0, MAX_OPTIONS).map((o, k) => ({ id: String.fromCharCode(97 + k), label: bare(o.label), text: tidy(o.text).slice(0, MAX_OPTION), ticked: !!o.ticked }));
  q.prompt = q.prompt.slice(0, MAX_PROMPT);
  return q;
}

/** The key section's entries: "1. b  2. c", "1-b, 2-a", "1) True", "١- ب". */
export function keyEntries(text) {
  const out = [];
  const re = new RegExp(String.raw`(${NUM})\s*[.)\-–:،=]\s*([^\s,;،]+(?:\s*(?:,|و|and)\s*[a-hأبجده](?=[\s,;،]|$))*)`, "gu");
  let m;
  while ((m = re.exec(text))) out.push({ number: Number(westernDigits(m[1])), answer: m[2] });
  return out;
}

/** The lesson's passage and questions from the document's lines (see the top of the file). */
// A scanned line that could be a choice whose letter was lost: a short phrase or sentence of English.
const choicePhrase = (l) => !!l && l.scan && !l.audioLink && !l.heading && l.text.length <= 90 && /^[\p{Lu}\p{N}"“‘']/u.test(l.text)
  && !RTL_TEXT.test(l.text) && !/[?:：]$/u.test(l.text) && !questionStart(l) && !optionStart(l, true) && !LONE_NUMBER.test(l.text);
// A scanned line of a mark or two and no word ("00)", "~", "|"): a speck or a ring round a letter, read as text.
const SCAN_JUNK = /^[^\p{L}]{1,4}$/u;

// A scanned English word with a digit or a mark inside it ("Sund2¥s"): the letters those are often misread for.
const INNER_MARK = { 2: "az", 4: "a", 5: "s", 0: "o", 1: "li", 8: "b", 3: "e", 6: "bg", 9: "g", "¥": "y", $: "s", "€": "e", "©": "c", "@": "a", "|": "li", "£": "e" };
const MARKED_WORD = /[A-Za-z][A-Za-z0-9¥$€©@|£]*[A-Za-z]/g;
const COMMON_EN_SET = new Set(COMMON_EN);
/** `text` with each such word put right when exactly one way of reading its marks as letters is a known word
 *  (`known`: words read cleanly elsewhere in the same scan, and English's 1000 commonest). */
function fixMarkedWords(text, known) {
  return text.replace(MARKED_WORD, (word) => {
    const odd = [...word].filter((c) => !/[A-Za-z]/.test(c));
    if (!odd.length || odd.length > 2 || word.length - odd.length < 3 || odd.some((c) => !INNER_MARK[c])) return word;
    let ways = [""];
    for (const c of word) ways = ways.flatMap((w) => (/[A-Za-z]/.test(c) ? [w + c] : [...INNER_MARK[c]].map((l) => w + l)));
    const isKnown = (w) => known.has(w.toLowerCase()) || COMMON_EN_SET.has(w.toLowerCase());
    const hits = [...new Set(ways.filter(isKnown))];
    return hits.length === 1 ? hits[0] : word;
  });
}

export function findQuestions(lines) {
  const items = [];
  const key = {};
  let q = null;
  let inKey = false;
  const keyLines = [];
  let para = null; // the passage paragraph being put together {kind, text}
  let qCount = 0;
  let lastNumber = 0; // the last question's number, for a scanned one that lost its own
  // links to sound files (lessonfiles.js audioLink lines, prototype lesson_links): waiting to see what follows them
  let pending = [];
  let carry = [];
  const audioItem = (a, qid = "") => ({ type: "audio", name: a.name, path: a.path || "", ...(qid ? { qid } : {}) });

  const flushPara = () => {
    if (para && para.text.trim()) items.push({ type: "block", kind: para.kind, text: tidy(para.text) });
    para = null;
  };
  const closeQuestion = () => {
    if (!q) return;
    finishQuestion(q);
    q.id = `q${++qCount}`;
    // (a scanned question whose number the scan lost is the one after the question before it, when that had one)
    if (q._scan && !q.number && lastNumber) q.number = lastNumber + 1;
    lastNumber = q.number || 0;
    if (q._keyRaw != null) {
      const a = answerFor(q, q._keyRaw);
      if (a != null) key[q.id] = a;
    }
    const ticked = q.options.filter((o) => o.ticked).map((o) => o.id);
    if (ticked.length && key[q.id] == null) key[q.id] = q.kind === "multi" ? ticked : ticked[0];
    for (const o of q.options) delete o.ticked;
    if (q._scan) {
      q.prompt = fixMarkedWords(q.prompt, knownWords);
      for (const o of q.options) o.text = fixMarkedWords(o.text, knownWords);
    }
    const { tf, _keyRaw, _ticked, _room, _audio, _scan, ...clean } = q;
    items.push({ type: "q", q: clean });
    for (const a of _audio || []) items.push(audioItem(a, clean.id));
    q = null;
  };

  const list = (lines || []).map((l) => ({ ...l, text: tidy(l.text) })).filter((l) => l.text || l.box || l.audioLink);
  // the English words a scan read cleanly (all letters), to put right the ones it read with a digit or mark inside
  const knownWords = new Set(list.filter((l) => l.scan).flatMap((l) => l.text.match(/\b[A-Za-z]{3,}\b/g) || []).map((w) => w.toLowerCase()));
  // a scanned page that gives the choices before their question ("Shortage of housing." … "What happened in Lebanon?"
  // "00)" "27.", his ICPT test's question 27): the question with its number is put first, its choices after it
  for (let i = 3; i < list.length; i++) {
    const line = list[i];
    if (!line.scan || !ENDS_QUESTION.test(line.text) || questionStart(line) || RTL_TEXT.test(line.text)) continue;
    let j = i + 1;
    if (list[j] && list[j].scan && SCAN_JUNK.test(list[j].text)) j++;
    const m = list[j] && list[j].scan && LONE_NUMBER.exec(list[j].text);
    if (!m || (list[j + 1] && optionStart(list[j + 1], true))) continue;
    let k = 0;
    while (k < 6 && i - k - 1 >= 0 && choicePhrase(list[i - k - 1])) k++;
    if (k < 3 || (i - k - 1 >= 0 && choicePhrase(list[i - k - 1]))) continue;
    const choices = list.slice(i - k, i);
    list.splice(i - k, j - (i - k) + 1, { ...line, text: `${westernDigits(m[1])}. ${line.text.replace(/^[‘'"“*]+\s*/u, "")}` }, ...choices);
    i = i - k + choices.length;
  }
  // a scanned page: a question's number on a line of its own goes with the question after it ("7." / "What did…?")
  for (let i = 0; i + 1 < list.length; i++) {
    const m = list[i].scan && LONE_NUMBER.exec(list[i].text);
    if (!m || list[i + 1].audioLink || questionStart(list[i + 1]) || optionStart(list[i + 1], true)) continue;
    const next = list[i + 1];
    if (!ENDS_QUESTION.test(next.text) && !(list[i + 2] && optionStart(list[i + 2], true))) continue;
    list.splice(i, 2, { ...next, text: `${westernDigits(m[1])}. ${next.text.replace(/^[‘'"“*]+\s*/u, "")}`, para: list[i].para || next.para });
  }
  // A question without a number: it ends with "?" and options come straight after it; or it ends with ":" ("Two men were
  // executed for:", the owner's "100 Passages" file from its 33rd text on) and at least two options follow, starting at a
  // or أ (a list in the passage that runs a, b, c after a colon is taken as a question too: in a lesson it nearly always is)
  const unnumberedAt = (i) => {
    const line = list[i], next = list[i + 1], after = list[i + 2];
    if (!line || !next || line.audioLink || questionStart(line) || questionStart(next)) return false;
    const opt = optionStart(next, true);
    if (!opt) return false;
    if (ENDS_QUESTION.test(line.text)) return true;
    if (!/[:：]$/u.test(line.text) || !after || questionStart(after) || !optionStart(after, true)) return false;
    const first = labelKey(next.list ? next.list.label : opt.label);
    return first === "a" || (!opt.label && !next.list); // (tick boxes have no letters)
  };
  // Options a, b… with no question line before them (the question's wording left out of the file: "100 Passages", text
  // 50): a question with no wording, for the teacher to fill in with Edit questions.
  const optionKey = (l, o) => labelKey(l.list ? l.list.label : o.label);
  const orphanAt = (i) => {
    const line = list[i], next = list[i + 1];
    if (!line || !next || line.heading || line.audioLink || questionStart(line) || questionStart(next)) return false;
    const a = optionStart(line, true), b = optionStart(next, true);
    return !!(a && b && a.label !== undefined && optionKey(line, a) === "a" && optionKey(next, b) === "b");
  };
  // A scanned line as the option due next under `q`, its letter misread (LOOKALIKE): {label, text}, or null. A line
  // after which a fresh run of options starts is the next question, whatever its number looks like ("8. Airfare…"
  // after a, b and c is option d; "8. Complete the sentence:" before a, b, c is question 8).
  const dueLetter = (q) => (q ? String.fromCharCode(97 + q.options.length) : "");
  const looksLike = (token, letter) => !!LOOKALIKE[letter] && LOOKALIKE[letter].includes(scanCore(token));
  const scanOption = (i, q) => {
    const line = list[i];
    const due = dueLetter(q);
    if (!line || !line.scan || !LOOKALIKE[due] || ENDS_QUESTION.test(line.text) || RTL_TEXT.test(line.text.slice(0, 3))) return null;
    let label = "", text = "";
    const m = /^(\S{1,5})\s+(.+)$/u.exec(line.text);
    // (a label is a mark or a digit, or a letter with a bracket or dot by it: "(B)", "iB)", "0", "©"; never "A" alone)
    if (m && looksLike(m[1], due) && (/[^\p{L}]/u.test(m[1]) || scanCore(m[1]).length > 1) && /^[\p{L}\p{N}"“‘'$£€]/u.test(m[2].replace(EDGE_SPECK, ""))) {
      label = due; text = m[2];
    } else {
      // turned round at the end of the line: "Military cooperation between the two countries. )4("
      const r = /^(.+?)\s+\)(\S{1,2})\($/u.exec(line.text);
      if (r && looksLike(r[2], due)) { label = due; text = r[1]; }
    }
    if (!label) return null;
    const after = list[i + 1] && (optionStart(list[i + 1], true) || null);
    if (/\d/.test(line.text.split(/\s/)[0]) && after && labelKey(after.label) === "a") return null;
    return { label: label.toUpperCase(), text: text.replace(EDGE_SPECK, "").trim(), ticked: false };
  };
  // Options a scan lost the letters of: three to six short lines of English after a question ending "?", each a
  // phrase or a sentence, up to a line that isn't one (a passage, the next question, "Passage No. 24:"). How many.
  const unlabelledRun = (i, q) => {
    if (!q || q.options.length || !ENDS_QUESTION.test(q.prompt)) return 0;
    let k = 0;
    for (; i + k < list.length && k <= 6; k++) if (!choicePhrase(list[i + k])) break;
    return k >= 3 && k <= 6 ? k : 0;
  };
  for (let i = 0; i < list.length; i++) {
    const line = list[i];
    const next = list[i + 1];
    const text = line.text;
    if (line.audioLink) { if (!inKey) pending.push(line.audioLink); continue; }
    // (a line like "Answers" part-way through is only the key if no question with its options comes after it: a long file
    // of passages can have one after a passage, and the questions go on)
    if (inKey && !line.list && questionStart(line) && next && !questionStart(next) && optionStart(next, true)) inKey = false;
    if (inKey) { keyLines.push(text); continue; }
    // (a question in slightly bigger print than the rest of its page is still a question, not a heading)
    if (line.heading && questionStart(line) && (ENDS_QUESTION.test(text) || HAS_BLANK.test(text) || (next && !questionStart(next) && optionStart(next, true)))) {
      line.heading = 0;
    }
    if (pending.length) {
      // a link just before a question is that question's; one among a question's lines is that question's; any other is a
      // sound of its own in the passage, where it is
      const nextQ = questionStart(line) || unnumberedAt(i) || ((!q || q.options.length) && orphanAt(i));
      if (nextQ && !line.heading) carry = pending;
      else if (q && (optionStart(line, true) || (!q.options.length && !ENDS_SENTENCE.test(q.prompt) && !line.para))) (q._audio = q._audio || []).push(...pending);
      else { flushPara(); closeQuestion(); for (const a of pending) items.push(audioItem(a)); }
      pending = [];
    }
    if (KEY_HEAD.test(text) && !line.list) { flushPara(); closeQuestion(); inKey = true; continue; }
    if (line.heading) { flushPara(); closeQuestion(); items.push({ type: "block", kind: `h${Math.min(3, line.heading)}`, text }); continue; }

    // (a second run of options starting at a again, after a question's own: the next question, its wording left out)
    if ((!q || (q.options.length && q.options.some((o) => labelKey(o.label) === "a"))) && orphanAt(i)) {
      flushPara();
      closeQuestion();
      q = newQuestion(0, "");
      if (carry.length) { q._audio = carry; carry = []; }
    }
    const expect = !!q && q.options.length > 0 || (!!q && !q.tf && !HAS_BLANK.test(q.prompt));
    // an answer line for the question just read
    const ans = q ? ANSWER_RE.exec(text) : null;
    if (ans) {
      if (BLANK_LINE.test(ans[1]) || !ans[1].trim() || HAS_BLANK.test(ans[1])) q.lines = Math.max(q.lines, 1);
      else q._keyRaw = ans[1];
      continue;
    }
    if (q && BLANK_LINE.test(text)) { q._room = (q._room || 0) + 1; q.lines = Math.max(1, q._room); continue; }
    let opt = q ? optionStart(line, expect) : null;
    if (q && line.scan && (!opt || (q.options.length && labelKey(opt.label) !== dueLetter(q)))) {
      const run = !opt && unlabelledRun(i, q);
      if (run) {
        for (let k = 0; k < run; k++) q.options.push({ label: String.fromCharCode(65 + k), text: list[i + k].text.replace(EDGE_SPECK, ""), ticked: false });
        i += run - 1;
        continue;
      }
      opt = scanOption(i, q) || opt;
    }
    if (q && opt && opt.text && line.scan) opt.text = opt.text.replace(EDGE_SPECK, "").trim() || opt.text;
    if (q && opt && opt.text) {
      // "a) …  b) …" several on one line
      const inl = inlineOptions(`${opt.label ? `${opt.label}) ` : ""}${opt.text}`);
      if (inl && !inl.head && opt.label) for (const o of inl.options) q.options.push({ ...o, ticked: false });
      else { q.options.push(opt); if (opt.ticked) q._ticked.push(opt); }
      continue;
    }
    const start = questionStart(line);
    // a question either has a number, or ends with "?" and options come straight after it
    const unnumbered = !start && unnumberedAt(i);
    if (start || unnumbered) {
      flushPara();
      closeQuestion();
      q = newQuestion(start ? start.number : 0, start ? start.prompt : text);
      if (line.scan) { q._scan = true; q.prompt = q.prompt.replace(/^[‘'"“”*•·]+\s*/u, ""); } // (a speck before a scanned question)
      if (carry.length) { q._audio = carry; carry = []; }
      if (HAS_BLANK.test(q.prompt)) q.lines = 1;
      continue;
    }
    if (q) {
      // the question goes on over another line, until its options start or a sentence ends
      if (!q.options.length && !ENDS_SENTENCE.test(q.prompt) && !line.para && text.length < 300) { q.prompt = `${q.prompt} ${text}`; continue; }
      // an option's last words that Word put in a paragraph of their own ("…to friends and family" / "members.")
      const last = q.options[q.options.length - 1];
      if (last && !line.list && /^\p{Ll}/u.test(text) && !ENDS_SENTENCE.test(last.text) && text.length < 200) { last.text = `${last.text} ${text}`; continue; }
      closeQuestion();
    }
    // passage text: lines join into paragraphs
    const kind = line.quote ? "q" : line.list ? "li" : "p";
    if (!para || line.para || line.list || kind !== para.kind || para.kind === "li") { flushPara(); para = { kind, text }; }
    else para.text = /-$/.test(para.text) ? para.text.slice(0, -1) + text : /[぀-鿿]$/.test(para.text) ? para.text + text : `${para.text} ${text}`;
  }
  flushPara();
  closeQuestion();
  for (const a of [...carry, ...pending]) items.push(audioItem(a)); // (links after the last line)

  // the key section at the end: "1. b 2. c …", matched to the questions by their numbers (else their order)
  if (keyLines.length) {
    const entries = keyEntries(keyLines.join("  "));
    const qs = items.filter((it) => it.type === "q").map((it) => it.q);
    const numbered = qs.some((x) => x.number);
    for (const e of entries) {
      const target = numbered ? qs.find((x) => x.number === e.number) : qs[e.number - 1];
      if (!target || key[target.id] != null) continue;
      const a = answerFor(target, e.answer);
      if (a != null) key[target.id] = a;
    }
  }
  // (a document with nothing but questions in it still makes a lesson; one with neither is empty)
  // (questions past MAX_QUESTIONS are left out, and `cut` says how many, for the screen to tell)
  let seen = 0;
  const kept = items.slice(0, MAX_ITEMS).filter((it) => it.type !== "q" || ++seen <= MAX_QUESTIONS);
  const all = items.filter((it) => it.type === "q").length;
  return { items: kept, key, cut: Math.max(0, all - kept.filter((it) => it.type === "q").length) };
}

/** Lines out of plain text (a .txt file, a scanned page's text, the text box): a blank line starts a paragraph. */
export function linesOfText(text) {
  const out = [];
  let gap = true;
  for (const raw of String(text || "").replace(/\r\n?/g, "\n").split("\n")) {
    const t = raw.trim();
    if (!t) { gap = true; continue; }
    out.push({ text: t, para: gap });
    gap = false;
  }
  return out;
}
