// "Test yourself" on anything in the Content tab (prototype content_test, the owner 2026-12-16): the learner's own AI
// key writes multiple choice questions about the part of a video, podcast, page or book they picked, at the ILR level
// they picked. What the AI is told is here (left out of the translations: tools/i18n/extract.mjs EXCLUDE); what comes
// back is checked, and each question keeps the number of the line its answer comes from, so the score screen can show
// that line (and its time, for audio and video). Only the picked lines go, never a file, a name or anything else.

/** ILR levels a test can be set at (DLPT-style reading and listening), with what each asks of the learner. */
export const ILR_LEVELS = [
  { id: "0+", task: "recognise single words, numbers, names and short memorised phrases. Ask which word, number, name, place or time was said; keep every question about one item stated plainly in a single short line." },
  { id: "1", task: "understand short, simple sentences about everyday, concrete things (times, places, prices, people, simple announcements). Ask about one fact stated plainly in one sentence." },
  { id: "1+", task: "follow the main idea and the plain facts of short connected text on familiar topics. Ask about facts stated across one or two sentences, who did what, and the order of simple events." },
  { id: "2", task: "understand the main ideas and most facts of factual, concrete material (news reports, descriptions, narration of events). Ask about the main idea, stated facts and details, the order of events, and stated reasons." },
  { id: "2+", task: "go beyond the facts: follow opinions, causes and some implied meaning. Ask about supporting details, the speaker's or writer's purpose, and simple inferences the text clearly supports." },
  { id: "3", task: "follow abstract argument, hypothesis, opinion and tone. Ask about inferences, implied meaning, attitude, how the argument is built, and the exact sense of a word or phrase in its context." },
  { id: "3+", task: "catch nuance: irony, understatement, cultural references and subtle shifts of tone. Ask questions whose options are close interpretations, only one of which the text truly supports." },
];
export const ILR_IDS = ILR_LEVELS.map((l) => l.id);
export const QUESTION_COUNTS = [5, 10, 15];
/** The most words of the content one test sends (about 40 000 characters, well inside every model's limit). */
export const MAX_WORDS = 6000;

export const QUIZ_SCHEMA = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          question: { type: "string", description: "The question." },
          options: { type: "array", items: { type: "string" }, description: "Exactly 4 answer options, without letters." },
          answer: { type: "integer", description: "Which option is right: 0, 1, 2 or 3." },
          line: { type: "integer", description: "The number of the line (in square brackets) the right answer comes from." },
          why: { type: "string", description: "One short sentence: why that option is right." },
        },
        required: ["question", "options", "answer", "line", "why"],
        additionalProperties: false,
      },
    },
  },
  required: ["questions"],
  additionalProperties: false,
};

const tidy = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

const wordCount = (s) => (String(s || "").match(/\S+/g) || []).length;

/**
 * A transcript ({segments: [{idx, start, end, text}]}) as numbered lines {n, seg, text, at, end}: for audio and
 * video `at`/`end` are seconds; for pages and books they are word positions (what the reader's ?t= takes).
 */
export function linesOf(data) {
  const out = [];
  for (const s of (data && data.segments) || []) {
    const text = tidy(s && s.text, 4000);
    if (!text) continue;
    const at = Math.max(0, Number(s.start) || 0);
    out.push({ n: out.length + 1, seg: s.idx, text, at, end: Math.max(at, Number(s.end) || at) });
  }
  return out;
}

/** How many words lines a..b (indexes, both kept) hold. */
export function partWords(lines, a, b) {
  let n = 0;
  for (let k = Math.max(0, a); k <= Math.min(lines.length - 1, b); k++) n += wordCount(lines[k].text);
  return n;
}

/**
 * The sections a long item is offered in, [{from, to (one past the last line), title}]: a book's chapters (`starts`:
 * the indexes of the lines that are chapter headings), else stretches of 5 minutes (audio, video) or 60 paragraphs
 * (text). A short item is one section.
 */
export function sectionsOf(lines, { starts = [], timed = true, minutes = 5, paragraphs = 60 } = {}) {
  const all = [{ from: 0, to: lines.length, title: "" }];
  if (!lines.length) return [];
  const heads = [...new Set(starts)].filter((k) => k > 0 && k < lines.length).sort((x, y) => x - y);
  if (starts.length >= 2 || (starts.length === 1 && heads.length)) {
    const cuts = [0, ...heads];
    const out = cuts.map((from, k) => ({ from, to: cuts[k + 1] ?? lines.length, title: "" }));
    for (const s of out) if (starts.includes(s.from)) s.title = tidy(lines[s.from].text, 60);
    if (out.length >= 2) return out;
  }
  if (timed) {
    const span = minutes * 60;
    if (lines[lines.length - 1].end <= span * 2) return all;
    const out = [];
    let from = 0;
    for (let k = 1; k <= lines.length; k++) {
      if (k === lines.length || lines[k].at - lines[from].at >= span) { out.push({ from, to: k, title: "" }); from = k; }
    }
    return out;
  }
  if (lines.length <= paragraphs * 1.5) return all;
  const out = [];
  for (let from = 0; from < lines.length; from += paragraphs) out.push({ from, to: Math.min(lines.length, from + paragraphs), title: "" });
  return out;
}

/** The picked lines as the AI sees them: "[n] text", one a line, cut at MAX_WORDS words. */
export function numberedText(lines, max = MAX_WORDS) {
  const out = [];
  let words = 0;
  for (const l of lines) {
    const text = tidy(l.text, 4000);
    if (!text) continue;
    const n = text.split(" ").length;
    if (words && words + n > max) break;
    out.push(`[${l.n}] ${text}`);
    words += n;
  }
  return out.join("\n");
}

/**
 * {system, user, schema, maxTokens} for askAi. `study`: the content's language, in English. `level`: an ILR id.
 * `count`: how many questions. `ask`: the language the questions and options are written in ("English", or the
 * content's own). `timed`: the lines are what is said in audio or video (else written text).
 */
export function quizPrompt(lines, { study = "Arabic", level = "2", count = 10, ask = "English", timed = false, title = "" } = {}) {
  const ilr = ILR_LEVELS.find((l) => l.id === level) || ILR_LEVELS[3];
  const n = Math.max(1, Math.min(20, Number(count) || 10));
  const what = timed ? `a ${study} recording (what is said, line by line, as transcribed)` : `a ${study} text (paragraph by paragraph)`;
  const system = `You write a multiple choice comprehension test, in the style of the Defense Language Proficiency Test (DLPT), for a learner of ${study}. You are given ${what}${title ? `, from "${tidy(title, 200)}"` : ""}. Each line starts with its number in square brackets.
Write ${n} questions at ILR level ${ilr.id}: a learner at that level can ${ilr.task}
Rules:
- Every question must be answerable from these lines alone; never from outside knowledge.
- Write the questions and all options in ${ask}.${ask === study ? "" : ` Quote ${study} words only when the question is about a word itself.`}
- Exactly 4 options each. One is clearly right; the other 3 are plausible to someone who misunderstood, of similar length, and clearly wrong to someone who understood.
- Spread the questions over the whole passage, in its order, and don't ask the same thing twice.
- "answer" is the index (0 to 3) of the right option; vary where the right option falls.
- "line" is the number of the line the right answer comes from.
- "why" is one short sentence in ${ask} saying why the answer is right.
- If the passage is too short for ${n} good questions, write fewer rather than padding.
Answer with JSON only.`;
  return { system, user: numberedText(lines), schema: QUIZ_SCHEMA, maxTokens: 8000 };
}

/**
 * What came back, as [{q, options[4], right, line, why}]: odd questions are dropped, options are shuffled (so the right
 * one isn't always first), and `line` is one of the line numbers that were sent (else null). `rand`: for the tests.
 */
export function readQuizAnswer(answer, lines, rand = Math.random) {
  const list = Array.isArray(answer && answer.questions) ? answer.questions.slice(0, 30) : [];
  const known = new Set(lines.map((l) => l.n));
  const out = [];
  const seen = new Set();
  for (const x of list) {
    if (!x || typeof x !== "object") continue;
    const q = tidy(x.question, 600);
    const opts = (Array.isArray(x.options) ? x.options : []).map((o) => tidy(o, 300));
    const right = Number(x.answer);
    if (!q || seen.has(q.toLowerCase()) || opts.length < 3 || opts.length > 5 || opts.some((o) => !o)) continue;
    if (new Set(opts.map((o) => o.toLowerCase())).size !== opts.length) continue;
    if (!Number.isInteger(right) || right < 0 || right >= opts.length) continue;
    seen.add(q.toLowerCase());
    const order = opts.map((_, k) => k);
    for (let k = order.length - 1; k > 0; k--) {
      const j = Math.floor(rand() * (k + 1));
      [order[k], order[j]] = [order[j], order[k]];
    }
    const line = Number(x.line);
    out.push({
      q,
      options: order.map((k) => opts[k]),
      right: order.indexOf(right),
      line: known.has(line) ? line : null,
      why: tidy(x.why, 400),
    });
  }
  return out;
}
