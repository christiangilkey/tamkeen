// The live conversation helper's ideas with no AI at all (prototype "live_helper", the owner, 2026-12-16: "a version
// that uses an AI key and another one that doesn't"). Most students set up nothing, so the helper builds its ideas
// from what Tamkeen already holds, on the device, free and instantly:
//   - Spanish, Standard Arabic and Levantine: the ready-written topic chats of Conversations v2 ("rails",
//     rails/<lang>.js topics). The AI's last line is matched to the questions in those scripts (the same folding as
//     rails.js: no accents, no vowel marks); a match brings that question's written answers. A topic tapped with
//     nothing heard yet brings the topic's own questions, for the learner to ask.
//   - Every language: a small set of conversation moves (FRAMES): react, ask back, ask what a word means, ask to
//     slow down, and sentence starters ("I think that…") when the AI asked something. The word asked about is the
//     longest one in the AI's last line.
//   - The points the learner ticked to focus on (grammar ladder): shown as a reminder ("Try to use…"), since the
//     ladder has no example sentences of its own to offer.
// With the learner's AI (livehelp.js helpPrompt) the ideas are written fresh each time instead; when that request
// fails, these are shown. Pure: no screen code (components/livehelper.js). The meanings are English for now.

import { fold, railsFor } from "./rails.js";
import { SUGGESTIONS } from "./livehelp.js";

/** The topic chips (conversedata.js CHAT_TOPICS) and their scripts' ids in rails/<lang>.js `topics`. */
export const TOPIC_IDS = { "Just chat": "chat", "My week": "week", "Films and series": "films", Work: "work", "Travel plans": "travel", Food: "food", Hobbies: "hobbies", Family: "family" };

// [text, meaning]. `word`: asks what {w} means (left out where words aren't spaced: Chinese, Japanese).
// "start" lines end in … : a beginning the learner finishes themselves.
const F = (react, why, more, think, andYou, start1, start2, word, repeat, slow) => ({ react, why, more, think, andYou, start: [start1, start2], word, repeat, slow });
export const FRAMES = {
  es: F(["¡Qué interesante!", "How interesting!"], ["¿Por qué?", "Why?"], ["¿Me cuentas más?", "Can you tell me more?"], ["¿Y tú qué opinas?", "And what do you think?"], ["¿Y tú?", "And you?"],
    ["Creo que…", "I think that…"], ["Para mí, …", "For me, …"], ["¿Qué significa «{w}»?", "What does \"{w}\" mean?"], ["¿Puedes repetir, por favor?", "Can you repeat, please?"], ["Más despacio, por favor.", "More slowly, please."]),
  ar: F(["هَذَا مُثِيرٌ لِلِاهْتِمَامِ!", "That's interesting!"], ["لِمَاذَا؟", "Why?"], ["هَلْ يُمْكِنُكَ أَنْ تُخْبِرَنِي أَكْثَرَ؟", "Can you tell me more?"], ["وَمَا رَأْيُكَ أَنْتَ؟", "And what do you think?"], ["وَأَنْتَ؟", "And you?"],
    ["أَظُنُّ أَنَّ…", "I think that…"], ["بِالنِّسْبَةِ لِي، …", "For me, …"], ["مَا مَعْنَى «{w}»؟", "What does \"{w}\" mean?"], ["هَلْ يُمْكِنُكَ أَنْ تُعِيدَ، مِنْ فَضْلِكَ؟", "Can you repeat, please?"], ["بِبُطْءٍ، مِنْ فَضْلِكَ.", "Slowly, please."]),
  "ar-lev": F(["والله؟ حلو كتير!", "Really? That's great!"], ["ليش؟", "Why?"], ["احكيلي أكتر.", "Tell me more."], ["وإنت شو رأيك؟", "And what do you think?"], ["وإنت؟", "And you?"],
    ["بفكّر إنو…", "I think that…"], ["بالنسبة إلي، …", "For me, …"], ["شو يعني «{w}»؟", "What does \"{w}\" mean?"], ["فيك تعيد، لو سمحت؟", "Can you repeat, please?"], ["شوي شوي، لو سمحت.", "Slowly, please."]),
  fr: F(["C'est intéressant !", "That's interesting!"], ["Pourquoi ?", "Why?"], ["Tu peux m'en dire plus ?", "Can you tell me more?"], ["Et toi, qu'est-ce que tu en penses ?", "And what do you think?"], ["Et toi ?", "And you?"],
    ["Je pense que…", "I think that…"], ["Pour moi, …", "For me, …"], ["Que veut dire « {w} » ?", "What does \"{w}\" mean?"], ["Tu peux répéter, s'il te plaît ?", "Can you repeat, please?"], ["Plus lentement, s'il te plaît.", "More slowly, please."]),
  de: F(["Das ist interessant!", "That's interesting!"], ["Warum?", "Why?"], ["Kannst du mir mehr erzählen?", "Can you tell me more?"], ["Und was meinst du?", "And what do you think?"], ["Und du?", "And you?"],
    ["Ich glaube, dass …", "I think that…"], ["Für mich …", "For me, …"], ["Was bedeutet „{w}“?", "What does \"{w}\" mean?"], ["Kannst du das bitte wiederholen?", "Can you repeat that, please?"], ["Langsamer, bitte.", "More slowly, please."]),
  it: F(["Che interessante!", "How interesting!"], ["Perché?", "Why?"], ["Mi racconti di più?", "Can you tell me more?"], ["E tu che ne pensi?", "And what do you think?"], ["E tu?", "And you?"],
    ["Penso che…", "I think that…"], ["Per me, …", "For me, …"], ["Che cosa vuol dire «{w}»?", "What does \"{w}\" mean?"], ["Puoi ripetere, per favore?", "Can you repeat, please?"], ["Più piano, per favore.", "More slowly, please."]),
  pt: F(["Que interessante!", "How interesting!"], ["Por quê?", "Why?"], ["Pode me contar mais?", "Can you tell me more?"], ["E você, o que acha?", "And what do you think?"], ["E você?", "And you?"],
    ["Eu acho que…", "I think that…"], ["Para mim, …", "For me, …"], ["O que significa “{w}”?", "What does \"{w}\" mean?"], ["Pode repetir, por favor?", "Can you repeat, please?"], ["Mais devagar, por favor.", "More slowly, please."]),
  ru: F(["Как интересно!", "How interesting!"], ["Почему?", "Why?"], ["Расскажи подробнее!", "Tell me more!"], ["А ты что думаешь?", "And what do you think?"], ["А ты?", "And you?"],
    ["Я думаю, что…", "I think that…"], ["Для меня…", "For me, …"], ["Что значит «{w}»?", "What does \"{w}\" mean?"], ["Повтори, пожалуйста.", "Say it again, please."], ["Помедленнее, пожалуйста.", "More slowly, please."]),
  zh: F(["真有意思！", "How interesting!"], ["为什么？", "Why?"], ["能多说一点吗？", "Can you tell me more?"], ["你怎么看？", "What do you think?"], ["你呢？", "And you?"],
    ["我觉得……", "I think…"], ["对我来说，……", "For me, …"], null, ["请再说一遍。", "Please say it again."], ["请说慢一点。", "Please speak a bit more slowly."]),
  ja: F(["面白いですね！", "That's interesting!"], ["どうしてですか？", "Why?"], ["もっと教えてください。", "Please tell me more."], ["どう思いますか？", "What do you think?"], ["あなたは？", "And you?"],
    ["私は…と思います。", "I think that…"], ["私にとっては、…", "For me, …"], null, ["もう一度言ってください。", "Please say it again."], ["もう少しゆっくり話してください。", "Please speak a little more slowly."]),
  ko: F(["정말 재미있네요!", "That's really interesting!"], ["왜요?", "Why?"], ["더 이야기해 주세요.", "Please tell me more."], ["어떻게 생각하세요?", "What do you think?"], ["그쪽은요?", "And you?"],
    ["제 생각에는…", "I think…"], ["저한테는…", "For me, …"], ["'{w}'가 무슨 뜻이에요?", "What does \"{w}\" mean?"], ["다시 한 번 말해 주세요.", "Please say it once more."], ["조금 천천히 말해 주세요.", "Please speak a bit more slowly."]),
};

/** The frames for `lang` (and its kind: Levantine has its own), or null for a language with none. */
export function framesOf(lang, variety = "") {
  if (lang === "ar" && variety === "lev") return FRAMES["ar-lev"];
  return FRAMES[lang] || null;
}

const clean = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
const QUESTION = /[?؟？]\s*["'”’»)]*\s*$/u;
/** Did the AI's line end with a question? */
export const isQuestion = (line) => QUESTION.test(clean(line));

/** The word of `line` a learner is most likely to want explained: its longest (4 letters or more), or "". */
export function hardWord(line) {
  const ws = (clean(line).match(/[\p{L}\p{M}]+/gu) || []).filter((w) => [...w].length >= 4);
  return ws.reduce((best, w) => ([...w].length > [...best].length ? w : best), "");
}

const bag = (s) => new Set(fold(s).split(" ").filter((w) => [...w].length >= 3));
/** How well `line` matches a script's question: words shared (of 3 letters or more) over the question's own. One
 * shared word counts only when it is long (5 letters or more), so "qué" alone doesn't match every question. */
function overlap(lineBag, ask) {
  const q = bag(ask);
  if (!q.size) return 0;
  const shared = [...q].filter((w) => lineBag.has(w));
  if (!shared.length || (shared.length === 1 && [...shared[0]].length < 5)) return 0;
  return shared.length / q.size;
}
const MATCH = 0.34;

/** The scripts' steps for this language, the chosen topic's first: [{ask, own, model, topic}]. */
function stepsOf(lang, variety, topicId) {
  const ids = Object.values(TOPIC_IDS);
  const order = topicId ? [topicId, ...ids.filter((i) => i !== topicId)] : ids;
  const out = [];
  for (const id of order) {
    const script = railsFor(`topic:${id}`, lang, variety);
    for (const s of (script && script.steps) || []) out.push({ ...s, topic: id });
  }
  return out;
}

/** The scripts' question best matching the AI's `line` (and its answers), or null. */
export function matchStep(line, { lang, variety = "", topic = "" } = {}) {
  const lineBag = bag(line);
  if (!lineBag.size) return null;
  const topicId = TOPIC_IDS[topic] || "";
  let best = null, bestScore = MATCH;
  for (const s of stepsOf(lang, variety, topicId)) {
    for (const [ask] of s.ask || []) {
      const sc = overlap(lineBag, ask) + (s.topic === topicId ? 0.05 : 0);
      if (sc > bestScore) { best = s; bestScore = sc; }
    }
  }
  return best;
}

// Topic words: a word's first 4 letters (so "viajado" and "viaje" meet); in Arabic, after "و" / "ال" and without
// its long ا, the first 3 (so "سافرت" and "السفر" meet).
const ARABIC = /[\u0600-\u06FF]/u;
const stem = (w) => (ARABIC.test(w)
  ? [...w.replace(/^(?:وال|ال|و)(?=\S{3})/u, "").replace(/(?!^)ا/gu, "")].slice(0, 3).join("")
  : [...w].slice(0, 4).join(""));
const stems = (s) => new Set([...bag(s)].filter((w) => [...w].length >= 4).map(stem));
const vocabs = new Map();
function vocabOf(lang, variety) {
  const key = `${lang}/${variety}`;
  if (!vocabs.has(key)) {
    const out = {};
    for (const id of Object.values(TOPIC_IDS)) {
      if (id === "chat") continue; // ("Just chat" is about anything)
      const steps = (railsFor(`topic:${id}`, lang, variety) || {}).steps || [];
      out[id] = stems(steps.flatMap((x) => [...(x.ask || []), ...(x.model || []), ...(x.own || [])].map((pair) => pair[0])).join(" "));
    }
    vocabs.set(key, out);
  }
  return vocabs.get(key);
}

/** Which topic `line` is about, judged by the words the topic scripts use (a word many topics use counts for
 *  less): its id ("travel"), or "" when no topic stands out. `prefer`: the topic picked, which wins a tie. */
export function topicOf(line, { lang, variety = "", prefer = "" } = {}) {
  const vocab = vocabOf(lang, variety);
  const ids = Object.keys(vocab);
  const score = Object.fromEntries(ids.map((id) => [id, 0]));
  for (const st of stems(line)) {
    const has = ids.filter((id) => vocab[id].has(st));
    for (const id of has) score[id] += 1 / has.length;
  }
  const best = Math.max(0, ...Object.values(score));
  if (best < 1) return "";
  const top = ids.filter((id) => score[id] === best);
  return top.length === 1 ? top[0] : top.includes(prefer) ? prefer : "";
}

/** A question from topic `id`'s script to keep the talk going (not the one just heard), or null. */
function topicAsk(id, lang, variety, turn, heardLine) {
  const steps = ((id && railsFor(`topic:${id}`, lang, variety)) || {}).steps || [];
  const asks = steps.flatMap((x) => x.ask || []).filter((pair) => fold(pair[0]) !== fold(heardLine));
  return asks.length ? asks[turn % asks.length] : null;
}

const idea = (pair, kind, w = "") => (pair ? { text: pair[0].replace("{w}", w), meaning: pair[1].replace("{w}", w), kind } : null);

/**
 * Up to three things to say next, with no AI: {ideas: [{text, meaning, kind}], tip, from}. `heard`: the AI's lines
 * so far (newest last); `topic`: the chip tapped or words typed; `focus`: ladder points [{title}]; `turn`: a count
 * that changes each time, so asking again brings other lines. `from`: "script" (a written answer matched), "topic"
 * (the topic's own questions, or a move and a question from the topic the line is about), "frames" (conversation moves) or "" (nothing to offer yet).
 */
export function offlineIdeas({ lang, variety = "", topic = "", heard = [], focus = [], turn = 0 } = {}) {
  const fr = framesOf(lang, variety);
  const last = clean(heard[heard.length - 1]);
  const points = (focus || []).filter((p) => p && p.title);
  const tip = points.length ? points[turn % points.length].title : "";
  const pick = (list) => (list && list.length ? list[turn % list.length] : null);
  const out = [];
  let from = "";
  if (last) {
    const step = matchStep(last, { lang, variety, topic });
    if (step) {
      from = "script";
      out.push(idea(pick(turn % 2 ? step.own : step.model) || pick(step.model), "answer"));
      if (fr) out.push(idea(fr.andYou, "question"));
    }
    if (fr && !step) {
      // (no written answer for this line: a conversation move, then a question from the topic the line is
      // about, else the topic picked, so the talk stays on it)
      const picked = TOPIC_IDS[topic] || "";
      const ask = topicAsk(topicOf(last, { lang, variety, prefer: picked }) || picked, lang, variety, turn, last);
      from = ask ? "topic" : "frames";
      if (isQuestion(last)) out.push(idea(fr.start[turn % 2], "answer"), idea(ask || fr.andYou, "question"));
      else out.push(idea(fr.react, "answer"), idea(ask || [fr.more, fr.why, fr.think][turn % 3], "question"));
    }
    if (fr) {
      const w = fr.word ? hardWord(last) : "";
      out.push(w ? idea(fr.word, "help", w) : idea(turn % 2 ? fr.slow : fr.repeat, "help"));
    }
  } else if (topic) {
    // (nothing heard yet: the topic's own questions, for the learner to start with, and an answer to the first)
    const id = TOPIC_IDS[topic] || "";
    const script = id ? railsFor(`topic:${id}`, lang, variety) : null;
    const steps = (script && script.steps) || [];
    if (steps.length) {
      from = "topic";
      const a = steps[turn % steps.length], b = steps[(turn + 1) % steps.length];
      out.push(idea(pick(a.ask), "question"), idea(pick(a.model), "answer"), idea(pick(b.ask), "question"));
    } else if (fr) {
      from = "frames";
      out.push(idea(fr.think, "question"), idea(fr.start[turn % 2], "answer"));
    }
  }
  const seen = new Set();
  const ideas = out.filter((i) => i && i.text && !seen.has(i.text) && seen.add(i.text)).slice(0, SUGGESTIONS);
  return { ideas, tip, from: ideas.length ? from : "" };
}
