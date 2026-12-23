// Content → Conversation, version 2 (prototype "conversations_v2"): for learners at an intermediate level and above.
// Shared by the desktop app, the phone and the web app. The owner's design and choices (2026-11-29):
//   - the study side's calm look, no game art: the setting is a line with a small line icon (decision 1, B);
//   - a scenario goes warm-up → practice → conversation → feedback (7, A: Skip is always there);
//   - after EVERY reply, a better version of it (6, B): the words that changed worked out by the app (converse2.js
//     wordDiff), the learner's in purple struck through, the new ones in blue underlined (3); the reasons come from
//     the AI and say so; Play, Meaning, Say it (the pronunciation score), Save as a card, Not right;
//   - Free chat: a topic or "just chat", and words from folders the learner picks, only here (8, C); which of them
//     came up and which the learner used is counted, never as flashcard reviews (2);
//   - a little XP for finishing a conversation (5, B; game/rules.js "conversation");
//   - with no key: Copy prompt, and Paste the conversation back for the same feedback page (4, B).
// What the AI is told, and the rules, are in converse2.js (on top of converse.js). DLI students' Mock OPI opens the
// first version's screens (`classic`), unchanged.

import { api, buzz, esc, h, platform, state, toast } from "../app.js";
import { icon } from "../icons.js";
import { UI_LANGUAGES, t, uiLanguage } from "../i18n.js";
import { langAttrs, langInfo, setLang, vocabFromDefinition, wordRanges } from "../languages.js";
import { feature } from "../prototype.js";
import { copyText } from "../review/cardtools.js";
import { wordHtml } from "../wordface.js";
import { DefinerError, markWord } from "../definer.js";
import { askAi, definerConfig, getDefinition, noAi } from "../define-service.js";
import { createWordBubble } from "./wordbubble.js";
import { confirmBox, openModal } from "./modal.js";
import { sayText, stopSaying } from "../saytext.js";
import { chosenDialect, voiceNewCard } from "../voiceplay.js";
import { ARABIC_VARIETIES } from "../coursedata.js";
import { dliState } from "../dli.js";
import { reward } from "../game/game.js";
import { hear, hearCheck, hearInfo } from "../hear-service.js";
import { hearFailed, keyProblem, passed, remember } from "../hearcheck.js";
import { canRecord, listen } from "../hearmic.js";
import { liveCan, liveExists, liveIsOff, liveListen, liveMissing, liveOff, liveTag, liveTold, liveWhere } from "../livehear.js";
import { decodeToMono, RATE as MIC_RATE, trimToSpeech } from "../cardaudio.js";
import { scorer, scoreView } from "./pronresult.js";
import { sortFolders } from "../review/vocabedit.js";
import { NONE, pickKey, pickList } from "../review/folderpicks.js";
import { LEVELS, TASKS, levelInfo, scenario, scenariosOf } from "../conversedata.js";
import { allDone, cleanHint, closeness, hintPrompt, newTalk, said, score, twistDue, withResult } from "../converse.js";
import { RAILS_FIT, examplesOf, intentsNow, matchIntent, newRails, railsFor, railsHint, railsLanguage, railsOpening, railsSummary, railsTurn } from "../rails.js";
import { MODEL_MB, loadModel, modelDownloaded, modelReady, prepare, similarity } from "../understand.js";
import { applyOpening2, applyTurn2, chatHintPrompt, parseNotes, promptV3, cleanSummary, cleanWarmup, newChat, openingPrompt2, parsePasted,
  replies, spotWords, summaryPrompt, turnPrompt2, warmupPrompt, wordDiff, wordsSummary } from "../converse2.js";

const DONE_KEY = "converseDone";        // {id: {best, total, times}}: shared with the first version
const LEVEL_KEY = "converseLevel";
const VARIETY_KEY = "converseVariety";
const SOUND_KEY = "converseSound";
const WORDS_KEY = "converse2Words";      // the folders picked for Free chat ("a,b,none": folderpicks.js)
const COUNT_KEY = "converse2Count";      // how many of their words one free chat brings in
const SPANISH_KEY = "converse2Spanish";  // which Spanish: "es-419" (Latin America) or "es-ES" (Spain)
const SPANISH_VARIETIES = [{ id: "es-419", name: "Latin America" }, { id: "es-ES", name: "Spain" }];
const MODE_KEY = "converse2Mode";        // "rails": Tamkeen's offline scripts where a scenario has one; "ai": your AI
const TYPE_KEY = "converse2Type";        // "1": "Can't speak right now?" was pressed: answers are typed
const CLOSE_ENOUGH = 0.85;               // said again: this much of the line heard counts as said
const PRACTICE_OK = 0.6;                 // practice: this much of one model answer counts as said
const TOPICS = ["Just chat", "My week", "Films and series", "Work", "Travel plans", "Food", "Hobbies", "Family"];
// (each topic's chat on rails, for a learner with no AI: rails/<lang>.js `topics`)
const TOPIC_IDS = { "Just chat": "chat", "My week": "week", "Films and series": "films", Work: "work", "Travel plans": "travel", Food: "food", Hobbies: "hobbies", Family: "family" };

const read = (key, fallback = "") => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* storage off */ } };
const results = () => { try { return JSON.parse(read(DONE_KEY, "{}")) || {}; } catch { return {}; } };
const aiReady = () => !noAi() && !!definerConfig().key;
// How long a screen waits for the learner's AI or transcription service before saying so (the owner, 2026-11-30: a
// warm-up stuck on "Getting your warm-up ready…" for good, because a request that never answered was awaited forever).
const AI_WAIT_MS = 15000;     // a warm-up, a hint, the summary
const TURN_WAIT_MS = 30000;   // the opening line and each reply (a longer prompt, and someone's answer is waiting)
const HEAR_WAIT_MS = 25000;   // writing down a spoken message
const LOCAL_WAIT_MS = 120000; // the same on this device (prototype local_stt): a slower phone, and the model to load first
const hearWait = (lang) => (hearInfo(lang).local ? LOCAL_WAIT_MS : HEAR_WAIT_MS);
/** `p`, or a "took too long" failure after `ms`. (The request itself may still finish; its answer is then ignored.) */
function timed(p, ms) {
  let timer;
  const slow = new Promise((_, no) => {
    timer = setTimeout(() => no(Object.assign(new Error(t("No answer after {0} seconds. Check your connection, then try again.", Math.round(ms / 1000))), { slow: true })), ms);
  });
  return Promise.race([p, slow]).finally(() => clearTimeout(timer));
}
function problem(e) {
  if (e instanceof DefinerError && e.message === "NO_KEY") return t("Add an AI key in Settings → Word definitions first.");
  return (e && e.message) || String(e);
}

/**
 * Fill `box` with Conversation v2 for the language being learned (`lang`). `classic()` puts the first version's
 * screens in its place (the Mock OPI lives there). Returns a function that tidies up when the Library is left.
 */
export function conversePanel2(box, lang, { classic } = {}) {
  let talk = null;
  let busy = false;
  let mic = null;
  let closed = false;
  // Which Arabic (as in Courses), or which Spanish (the owner, 2026-11-29: the learner picks, Latin America first; the
  // AI and the offline scripts speak it, and never correct the other one's forms).
  let variety = lang === "ar" ? (ARABIC_VARIETIES.some((v) => v.id === read(VARIETY_KEY, "?")) ? read(VARIETY_KEY) : chosenDialect())
    : lang === "es" ? (SPANISH_VARIETIES.some((v) => v.id === read(SPANISH_KEY)) ? read(SPANISH_KEY) : SPANISH_VARIETIES[0].id) : "";
  let level = LEVELS.some((l) => l.id === read(LEVEL_KEY)) ? read(LEVEL_KEY) : "2";
  let sound = read(SOUND_KEY, "1") !== "0";
  let typing = read(TYPE_KEY) === "1";
  // On rails (Tier 0, rails.js): a scenario with a script in this language runs offline, with no AI, unless the learner
  // picked "Your AI" (the owner, 2026-11-30: scripts by default wherever the language has them), and always when there
  // is no AI key. In a language without scripts, the AI when there is a key.
  const mode = () => (read(MODE_KEY) || (railsLanguage(lang, variety) || !aiReady() ? "rails" : "ai"));
  const useRails = (id) => !!railsFor(id, lang, variety) && (mode() === "rails" || !aiReady());
  const launch = (id) => (useRails(id) ? startRails(id) : !aiReady() ? copySheet("talk", id) : startScenario(id));
  let folders = null; // the Vocab page's folders ({uid, name}), fetched when Free chat's words are chosen
  const lines = new WeakMap();
  const explain = () => definerConfig().language || "English";
  const isDli = () => { const st = dliState((state.status && state.status.settings) || {}); return st.ready && st.language === lang; };

  box.classList.add("cv", "cv2");
  box.innerHTML = "";

  // ----- one word popup for the whole panel (as everywhere in Tamkeen) -----
  let target = null;
  const saved = new Set();
  const bubble = createWordBubble(box, {
    noAudio: true, voiceless: true,
    fetch: (ctx, refresh, opts) => getDefinition(ctx, refresh, opts),
    onPlayWord: () => {}, onPlaySentence: () => {}, onPlayFrom: () => {},
    onSettings: () => { location.hash = "#/settings?s=words"; },
    onSave: async (def) => {
      const w = target;
      if (!w || saved.has(`${w.word}\u0000${w.sentence}`)) return;
      try {
        const row = await api("/vocab", { method: "POST", body: { ...vocabFromDefinition(def, w.word, lang), sentence: w.sentence, source: "Conversation", language: lang } });
        voiceNewCard(row, "missing");
        saved.add(`${w.word}\u0000${w.sentence}`);
        reward({ type: "save" }, w.el);
      } catch (e) { toast(e.message, { error: true }); throw e; }
    },
  });

  /** English (or the learner's language) with words of a right-to-left language in it, such as a rule's explanation:
   * each Arabic or Hebrew run set apart (Unicode's first-strong isolate), so its punctuation stays on the right side
   * ("starts with أ: أنا أريد", not "starts with :أ"). */
  const bidi = (text) => String(text || "").replace(/[\u0590-\u08FF][\u0590-\u08FF\s،؛.]*[\u0590-\u08FF]|[\u0590-\u08FF]/g, (m) => `\u2068${m}\u2069`);
  /** A line in the language being learned, every word tappable. `marks`: wordDiff pieces to draw instead. */
  function lineEl(text, { before = "", tag = "span", cls = "", marks = null, mark = "" } = {}) {
    const el = document.createElement(tag);
    el.classList.add("cv-line");
    if (cls) el.classList.add(cls);
    setLang(el, lang);
    if (marks) {
      // (a marked line: the changed words in their own colour; still tappable, word by word)
      const words = [];
      el.innerHTML = marks.map((p) => {
        const on = mark === "del" ? p.del : p.ins;
        if (!bareWord(p.t)) return esc(p.t);
        words.push(p.t);
        const inner = `<span class="w" data-i="${words.length - 1}">${wordHtml(p.t, lang)}</span>`;
        return on ? (mark === "del" ? `<del class="cv2-old">${inner}</del>` : `<ins class="cv2-new">${inner}</ins>`) : inner;
      }).join("");
      lines.set(el, { text, words, before });
      return el;
    }
    const ranges = wordRanges(text, lang);
    let html = "", at = 0;
    ranges.forEach(([a, b], i) => {
      html += `${esc(text.slice(at, a))}<span class="w" data-i="${i}">${wordHtml(text.slice(a, b), lang)}</span>`;
      at = b;
    });
    el.innerHTML = html + esc(text.slice(at));
    lines.set(el, { text, words: ranges.map(([a, b]) => text.slice(a, b)), before });
    return el;
  }
  const bareWord = (s) => /[\p{L}\p{N}]/u.test(s);
  const onWord = (e) => {
    const w = e.target.closest && e.target.closest(".cv-line .w");
    if (!w || !box.contains(w)) { if (bubble.open && !e.target.closest(".word-bubble")) bubble.hide(); return; }
    const line = lines.get(w.closest(".cv-line"));
    if (!line) return;
    const i = Number(w.dataset.i);
    const word = line.words[i];
    target = { el: w, word, sentence: line.text };
    buzz("tick");
    bubble.show(w, { word, lang, marked: markWord(line.words, i, i, lang), before: line.before, after: "",
      podcast: "Conversation", episode: talk && !talk.free ? scenario(talk.id).title : "", phrase: false },
    { saved: saved.has(`${word}\u0000${line.text}`) });
    reward({ type: "word", key: `${lang}:${word.toLowerCase()}` }, w);
  };
  box.addEventListener("click", onWord);

  const say = (text) => sayText(text, lang, { dialect: lang === "ar" ? variety : "" });
  function tool(iconName, label, onclick, cls = "") {
    const b = h(`<button type="button" class="ghost cv2-tool ${cls}">${icon(iconName, 16)} <span></span></button>`);
    b.lastElementChild.textContent = t(label);
    b.onclick = onclick;
    return b;
  }
  /** Save a line as a card (a phrase card: the line, its meaning, "Conversation" as where it came from). */
  function saveTool(text, meaning) {
    const b = tool("add", "Save as a card", async () => {
      b.disabled = true;
      try {
        const row = await api("/vocab", { method: "POST", body: { text, meaning: meaning || "", notes: "", sentence: text, source: "Conversation", language: lang } });
        voiceNewCard(row, "missing");
        reward({ type: "save" }, b);
        b.lastElementChild.textContent = t("Saved");
        buzz("success");
      } catch (e) { b.disabled = false; toast(e.message, { error: true }); }
    });
    return b;
  }
  /** "Say it": the learner says `line`; a pronunciation score with an Azure key, else how close it was. */
  function sayItTool(line, out, live) {
    const score = scorer({ text: line, lang, dialect: lang === "ar" ? variety : "" });
    if (!canRecord() || (!score && !hearInfo(lang).can)) return null;
    const b = tool("mic", "Say it", null, "cv2-say");
    b.dataset.state = "idle";
    b.onclick = async () => {
      if (mic) { mic.stop(); return; }
      stopSaying();
      const tellOut = (msg, o) => { out.hidden = false; heardLine(out, msg, o); };
      // (the key is tried before the first recording, not after it: hearcheck.js)
      if (!score && !passed(hearCheck(lang).id)) {
        b.disabled = true;
        tellOut(t("Checking your key"), { busy: true });
        const bad = await keyProblem(hearInfo(lang), hearCheck(lang));
        b.disabled = false;
        if (!live()) return;
        tellOut(bad ? bad.text : "", { settings: !!bad && bad.settings });
        if (bad || mic) return; // (mic: the other microphone was pressed meanwhile)
      }
      let me;
      try { me = mic = await listen({ onLevel: () => {} }); } catch (e) { toast(t(e.message), { error: true }); return; }
      b.dataset.state = "rec";
      const blob = await me.done;
      if (mic === me) mic = null;
      b.dataset.state = "idle";
      if (!live() || !blob) return;
      b.disabled = true;
      try {
        out.hidden = false;
        out.innerHTML = "";
        if (score) {
          const sound = await decodeToMono(blob).catch(() => null); // (a recording this browser can't read: nothing heard)
          const speech = sound && trimToSpeech(sound, MIC_RATE);
          const result = speech ? await timed(score(speech.samples, MIC_RATE), HEAR_WAIT_MS) : { heard: false, words: [] };
          if (live()) out.append(scoreView(result, { lang, dialect: lang === "ar" ? variety : "" }));
          if (result.overall != null && result.overall >= 80) buzz("success");
          return;
        }
        out.append(h(`<span class="cv2-verdict"><span class="spinner" aria-hidden="true"></span> <span>Writing down what you said…</span></span>`));
        const text = await writtenDown(blob);
        if (!live()) return;
        out.innerHTML = "";
        const c = closeness(text, line, lang);
        const verdict = h(`<span class="cv2-verdict${c.score >= CLOSE_ENOUGH ? " ok" : ""}"></span>`);
        verdict.textContent = c.score >= CLOSE_ENOUGH ? t("That's it.") : t("Not quite yet. Listen once more, then say it again.");
        out.append(verdict);
        if (c.score >= CLOSE_ENOUGH) buzz("success");
      } catch (e) {
        // (a score's errors are Azure's, already in plain words: pronscore.js)
        const bad = score ? { text: t(e.message) } : hearFailed(e, hearInfo(lang));
        if (live()) tellOut(bad.text, { settings: bad.settings });
      } finally { b.disabled = false; }
    };
    return b;
  }

  /** What was said in `blob`. (It worked, so the key needs no check for a while.) */
  async function writtenDown(blob) {
    const { text } = await timed(hear(blob, lang), hearWait(lang));
    remember(hearCheck(lang).id);
    return text;
  }

  function stopAll() {
    stopSaying();
    if (mic) { mic.cancel(); mic = null; }
    bubble.hide();
  }
  const fresh = () => { box.innerHTML = ""; box.append(bubble.el); };

  // ================================================================================== the hub
  function showHub() {
    stopAll();
    talk = null;
    busy = false;
    fresh();
    const keyless = !aiReady();
    const page = h(`<div class="cv2-hub">
      <div class="cv2-hub-head"><h2 class="cv2-title">Conversation</h2></div>
      <p class="cv2-sub"></p>
      <aside class="key-note cv-need" role="note" hidden>
        <span class="kn-ico" aria-hidden="true">${icon("copy", 18)}</span>
        <span class="kn-text"><strong>Practise with the AI you already use</strong>
          <span>Copy a conversation's prompt into ChatGPT, Claude, Gemini or any AI chat, then paste the conversation back here for your feedback. To talk right here instead, add your own AI key.</span></span>
        <a class="kn-go" href="#/settings?s=words&amp;show=key">Add an AI key</a>
      </aside>
      <label class="course-variety" hidden><span>Dialect</span><select aria-label="Which Arabic to speak"></select></label>
      <label class="cv2-live-row" hidden><input type="checkbox"> <span>Show my words as I speak</span> <small class="cv2-muted"></small></label>
      <div class="cv2-hub-grid">
        <div class="cv2-hub-main"></div>
        <div class="cv2-hub-side">
          <section class="cv2-free">
            <h3>Free chat</h3>
            <p class="cv2-muted">No script. Pick a topic, or just talk.</p>
            <form class="cv2-topic"><input type="text" maxlength="120" aria-label="A topic"><button type="submit">Start</button></form>
            <div class="cv2-chips cv2-topics"></div>
            <button type="button" class="cv2-words-row">
              ${icon("folder", 20)}
              <span class="cv2-words-text"><small>Words to bring in</small><span class="cv2-words-name"></span></span>
              <span class="cv2-link">Change</span>
            </button>
          </section>
          <section class="cv2-scenarios">
            <h3>Scenarios</h3>
            <div class="cv2-mode" role="group" hidden></div>
            <div class="cv2-model" hidden></div>
            <div class="cv2-chips cv2-levels" role="tablist"></div>
            <ul class="cv2-rows"></ul>
          </section>
        </div>
      </div>
    </div>`);
    const $ = (s) => page.querySelector(s);
    $(".cv2-hub-head").append(copyTop()); // (here: Free chat as set below, with its topic, words and level)
    $(".cv2-sub").textContent = t("Speak {0} with an AI partner: a short warm-up, the conversation, and a better version of every reply.", t(langInfo(lang).name));
    $(".cv-need").hidden = !keyless;
    // Live words (livehear.js): on unless switched off here; the note says where the voice goes.
    if (liveExists()) {
      const row = $(".cv2-live-row"), box2 = row.querySelector("input");
      row.hidden = false;
      box2.checked = !liveIsOff();
      row.querySelector("small").textContent = t("Your voice goes to {0} to be written down.", liveWhere());
      box2.onchange = () => { liveOff(!box2.checked); if (box2.checked) liveTold(true); };
    }
    if (lang === "ar") {
      const label = $(".course-variety"), pick = label.querySelector("select");
      label.hidden = false;
      pick.innerHTML = ARABIC_VARIETIES.map((v) => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join("");
      pick.value = variety;
      // (the kind of Arabic decides which offline scripts there are: the hub is drawn again)
      pick.onchange = () => { variety = pick.value; write(VARIETY_KEY, variety); showHub(); };
    } else if (lang === "es") {
      const label = $(".course-variety"), pick = label.querySelector("select");
      label.hidden = false;
      label.querySelector("span").textContent = t("Variety");
      pick.setAttribute("aria-label", t("Which Spanish to speak"));
      pick.innerHTML = SPANISH_VARIETIES.map((v) => `<option value="${esc(v.id)}">${esc(t(v.name))}</option>`).join("");
      pick.value = variety;
      pick.onchange = () => { variety = pick.value; write(SPANISH_KEY, variety); };
    }
    // ----- Free chat: a topic, and words from folders -----
    // (offline, the chips are chats on rails; a typed topic still needs an AI or Copy prompt)
    if (railsLanguage(lang, variety) && (mode() === "rails" || keyless)) $(".cv2-free .cv2-muted").textContent = t("Pick a topic for an offline chat, or type your own for an AI.");
    const input = $(".cv2-topic input");
    input.placeholder = t("Type a topic…");
    let topic = "", chosen = "Just chat";
    const chips = $(".cv2-topics");
    for (const name of TOPICS) {
      const c = h(`<button type="button" class="cv2-chip"></button>`);
      c.textContent = t(name);
      c.onclick = () => {
        chosen = name;
        topic = name === "Just chat" ? "" : t(name);
        input.value = topic;
        for (const x of chips.children) x.classList.toggle("on", x === c);
      };
      if (name === "Just chat") c.classList.add("on");
      chips.append(c);
    }
    input.oninput = () => { chosen = ""; for (const x of chips.children) x.classList.remove("on"); };
    $(".cv2-topic").onsubmit = (e) => {
      e.preventDefault();
      // (a chip's topic with a chat on rails, when the learner talks offline or has no AI; a typed topic needs an AI)
      const id = chosen && TOPIC_IDS[chosen] ? `topic:${TOPIC_IDS[chosen]}` : "";
      if (id && useRails(id)) startRailsTopic(id, chosen === "Just chat" ? "" : t(chosen));
      else startChat(input.value.trim());
    };
    paintWordsRow($(".cv2-words-name"));
    $(".cv2-words-row").onclick = () => wordsSheet(() => paintWordsRow($(".cv2-words-name")));
    // ----- the suggested scenario, and the list -----
    const done = results();
    const main = $(".cv2-hub-main"), rows = $(".cv2-rows"), tabs = $(".cv2-levels");
    const paint = () => {
      paintRails($(".cv2-mode"), $(".cv2-model"), paint);
      for (const b of tabs.children) { const on = b.dataset.level === level; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); }
      const list = scenariosOf(level);
      const open = (x) => !(done[x.id] && done[x.id].best >= done[x.id].total);
      // (with offline scripts on, suggest one that has a script)
      const next = (railsLanguage(lang, variety) && (mode() === "rails" || keyless) && (list.find((x) => open(x) && railsFor(x.id, lang, variety)) || list.find((x) => railsFor(x.id, lang, variety))))
        || list.find(open) || list[0];
      main.innerHTML = "";
      if (next) main.append(featured(next, keyless));
      if (isDli() && classic) {
        const row = h(`<button type="button" class="cv2-dli"><span><strong>Mock OPI</strong><small>Defense Language Institute: a whole practice interview with an estimated level</small></span>${icon("chevron", 18)}</button>`);
        row.onclick = () => { stopAll(); closed = true; box.removeEventListener("click", onWord); box.classList.remove("cv2"); classic(); };
        main.append(row);
      }
      rows.innerHTML = "";
      for (const s of list) {
        const r = done[s.id];
        const whole = r && r.best >= r.total;
        const li = h(`<li><button type="button" class="cv2-row"><span class="cv2-row-text"><span></span><small></small></span><span class="cv2-mark"></span>${icon("chevron", 18)}</button></li>`);
        li.querySelector(".cv2-row-text span").textContent = t(s.title);
        li.querySelector("small").textContent = t(TASKS[s.task].name);
        const mark = li.querySelector(".cv2-mark");
        if (whole) { mark.innerHTML = icon("check", 18); mark.classList.add("done"); } else if (r) mark.textContent = `${r.best}/${r.total}`;
        if (railsFor(s.id, lang, variety)) li.querySelector(".cv2-row-text small").after(h(`<small class="cv2-offline">${icon("check", 12)} <span>Offline script</span></small>`));
        li.querySelector("button").onclick = () => launch(s.id);
        rows.append(li);
      }
    };
    for (const l of LEVELS) {
      const b = h(`<button type="button" role="tab" class="cv2-chip" data-level="${l.id}"></button>`);
      b.textContent = t(l.name);
      b.title = l.scale;
      b.onclick = () => { level = l.id; write(LEVEL_KEY, level); paint(); };
      tabs.append(b);
    }
    paint();
    box.append(page);
  }

  /** The suggested scenario: one object to act on, with its setting line and Start. */
  function featured(s, keyless) {
    const el = h(`<div class="cv2-feature">
      <p class="cv2-kicker"></p>
      <h3></h3>
      <p class="cv2-setting-inline">${icon(s.icon, 18)} <span></span></p>
      <div class="cv2-actions"><button type="button" class="primary cv2-big">Start</button></div>
    </div>`);
    el.querySelector(".cv2-kicker").textContent = `${t("Suggested for you")} · ${t(levelInfo(s.level).name)} · ${t(TASKS[s.task].name)}`;
    el.querySelector("h3").textContent = t(s.title);
    el.querySelector(".cv2-setting-inline span").textContent = t(s.you);
    const go = el.querySelector(".cv2-big");
    if (keyless && !useRails(s.id)) go.innerHTML = `${icon("copy", 18)} <span>Copy prompt</span>`;
    go.onclick = () => launch(s.id);
    return el;
  }

  /** The hub's rails parts (only where this language has scripts): Your AI | Offline scripts, and the understanding
   * model's row (keywords only until its 120 MB are downloaded; the download is the learner's choice). */
  function paintRails(modeEl, modelEl, repaint) {
    if (!railsLanguage(lang, variety)) return;
    const rails = mode() === "rails" || !aiReady();
    modeEl.hidden = !aiReady(); // (with no key, scripts are the only way to talk here)
    modeEl.innerHTML = "";
    for (const [id, label] of [["ai", "Your AI"], ["rails", "Offline scripts"]]) {
      const b = h(`<button type="button" class="cv2-chip"></button>`);
      b.textContent = t(label);
      const on = (id === "rails") === rails;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
      b.onclick = () => { write(MODE_KEY, id); repaint(); };
      modeEl.append(b);
    }
    modelEl.hidden = !rails;
    modelEl.innerHTML = "";
    if (!rails) return;
    if (modelReady() || modelDownloaded()) {
      modelEl.append(h(`<p class="cv2-model-ok">${icon("check", 16)} <span>Understanding model ready: you are understood however you say it</span></p>`));
      if (!modelReady()) loadModel().catch(() => {});
      return;
    }
    const row = h(`<div class="cv2-model-row"><p><span></span></p><button type="button" class="cv2-link">${icon("import", 16)} <span>Download</span></button></div>`);
    row.querySelector("p span").textContent = t("Offline scripts understand you by keywords. Download the understanding model ({0} MB, once) to be understood however you say it.", MODEL_MB);
    const btn = row.querySelector("button");
    btn.onclick = async () => {
      btn.disabled = true;
      const label = btn.querySelector("span");
      try {
        await loadModel((p) => { label.textContent = t("Downloading… {0}%", Math.round(p * 100)); });
        if (!closed) repaint();
      } catch {
        btn.disabled = false;
        label.textContent = t("Download");
        toast(t("The understanding model couldn't be downloaded. Check the connection and try again."), { error: true });
      }
    };
    modelEl.append(row);
  }

  // ----- Free chat's words: folders picked (one or several, as in the games and the Vocab page) -----
  const picks = () => pickList(read(WORDS_KEY));
  const count = () => Math.max(4, Math.min(16, Number(read(COUNT_KEY, "8")) || 8));
  async function loadFolders() {
    if (folders) return folders;
    try { folders = sortFolders(await api("/vocab/folders")); } catch { folders = []; }
    return folders;
  }
  async function paintWordsRow(el) {
    const list = picks();
    if (!list.length) { el.textContent = t("None: the AI talks freely"); return; }
    const all = await loadFolders();
    const names = list.map((p) => (p === NONE ? t("Not in a folder") : (all.find((f) => f.uid === p) || {}).name)).filter(Boolean);
    el.textContent = names.length ? `${names.join(", ")} · ${t("{0} each time", count())}` : t("None: the AI talks freely");
  }
  async function wordsSheet(after) {
    const m = openModal({ title: t("Words to bring in") });
    const body = h(`<div class="cv2-sheet">
      <p class="cv2-muted">The AI tries to work these words into the chat naturally. At the end you see which came up, and which you used yourself.</p>
      <ul class="cv2-picks"></ul>
      <p class="cv2-opt">How many in one chat</p>
      <div class="cv2-stepper"><button type="button" data-d="-1" aria-label="Fewer">−</button><b></b><button type="button" data-d="1" aria-label="More">+</button></div>
      <button type="button" class="primary cv2-big cv2-done">Done</button>
    </div>`);
    m.body.append(body);
    let chosen = picks();
    let n = count();
    const list = body.querySelector(".cv2-picks");
    const all = await loadFolders();
    const options = [...all.map((f) => ({ id: f.uid, name: f.name })), { id: NONE, name: t("Not in a folder") }];
    const paint = () => {
      list.innerHTML = "";
      for (const o of options) {
        const on = chosen.includes(o.id);
        const li = h(`<li><button type="button" class="cv2-pick${on ? " on" : ""}" role="checkbox" aria-checked="${on}"><span class="cv2-box">${on ? icon("check", 16) : ""}</span><span></span></button></li>`);
        li.querySelector("span:last-child").textContent = o.name;
        li.firstElementChild.onclick = () => { chosen = on ? chosen.filter((x) => x !== o.id) : [...chosen, o.id]; paint(); };
        list.append(li);
      }
      body.querySelector(".cv2-stepper b").textContent = String(n);
    };
    body.querySelector(".cv2-stepper").onclick = (e) => {
      const b = e.target.closest("[data-d]");
      if (b) { n = Math.max(4, Math.min(16, n + Number(b.dataset.d))); paint(); }
    };
    body.querySelector(".cv2-done").onclick = () => { write(WORDS_KEY, pickKey(chosen)); write(COUNT_KEY, String(n)); m.close(); after(); };
    paint();
  }
  /** Up to `count()` words from the picked folders, chosen at random (an empty list with no folders picked). */
  async function chatWords() {
    const key = pickKey(picks());
    if (!key) return [];
    try {
      const list = await api(`/vocab?folder=${encodeURIComponent(key)}`);
      const seen = new Set(), words = [];
      for (const v of Array.isArray(list) ? list : []) {
        const w = String(v.text || "").replace(/[⟦⟧]/g, "").trim();
        if (w && !seen.has(w)) { seen.add(w); words.push({ text: w, meaning: String(v.meaning || "").split(/[;\n]/)[0].trim().slice(0, 60) }); }
      }
      for (let i = words.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [words[i], words[j]] = [words[j], words[i]]; }
      return words.slice(0, count());
    } catch { return []; }
  }

  // ================================================================================== starting
  function ready() {
    if (aiReady()) return true;
    toast(noAi() ? t("AI is turned off (Settings → Word definitions → No AI), so this isn't available.")
      : t("Add an AI key in Settings → Word definitions first."), { error: true });
    return false;
  }
  function startScenario(id) {
    if (!ready()) return;
    talk = newTalk(id, { lang, variety, explain: explain() });
    if (!talk) return;
    talk.started = Date.now();
    showWarmup();
  }
  function startRails(id) {
    talk = newRails(id, { lang, variety });
    if (!talk) return;
    talk.started = Date.now();
    talk.explain = explain();
    showWarmup();
  }
  /** The AI conversation `was` couldn't get its warm-up (`why`): the same scenario on rails instead, saying so. */
  function offline(was, why) {
    const r = newRails(was.id, { lang, variety });
    if (!r) { showHub(); return; }
    r.started = was.started;
    r.explain = was.explain;
    r.fellBack = why;
    talk = r;
    showWarmup();
  }
  /** A topic chat on rails (rails.js: a friend's questions, any real answer moves on). */
  function startRailsTopic(id, name) {
    talk = newRails(id, { lang, variety });
    if (!talk) return;
    talk.topic = name;
    talk.started = Date.now();
    talk.explain = explain();
    showTalk();
  }
  async function startChat(topic) {
    if (!aiReady()) { copySheet("chat", topic); return; }
    const words = (await chatWords()).map((w) => w.text);
    talk = newChat({ lang, variety, explain: explain(), topic, words, level });
    talk.started = Date.now();
    showTalk();
  }

  // ================================================================================== the steps' frame
  const STEPS = ["Warm-up", "Practice", "Conversation", "Feedback"];
  /** The top of a step: close, the title, and the progress bar (scenarios only). */
  function stepFrame(page, at, { title, onClose, extra = null }) {
    const top = h(`<div class="cv2-top"><button type="button" class="ghost icon" data-act="close" title="Back to Conversation" aria-label="Back to Conversation">${icon("close", 20)}</button><span class="cv2-top-title"></span></div>`);
    top.querySelector(".cv2-top-title").textContent = title;
    if (extra) top.append(...extra);
    top.append(copyTop()); // (the same Copy prompt, top right, on every step)
    top.querySelector('[data-act="close"]').onclick = onClose;
    page.prepend(top);
    if (at < 0) return top;
    const bar = h(`<div class="cv2-bar" aria-hidden="true"></div>`);
    const names = h(`<div class="cv2-bar-names"></div>`);
    STEPS.forEach((name, i) => {
      bar.append(h(`<span class="${i <= at ? "on" : ""}"></span>`));
      const n = h(`<span class="${i === at ? "on" : ""}"></span>`);
      n.textContent = t(name);
      names.append(n);
    });
    top.after(bar, names);
    return top;
  }
  const leave = async () => {
    if (talk && said(talk) && !(await confirmBox(t("Leave this conversation?"), t("It isn't kept: next time it starts again from the beginning."), { ok: t("Leave") }))) return;
    if (!closed) showHub();
  };

  // ================================================================================== warm-up
  function showWarmup() {
    stopAll();
    fresh();
    const mine = talk;
    const s = scenario(talk.id);
    const page = h(`<div class="cv2-step"><div class="cv2-body"></div>
      <div class="cv2-foot"><button type="button" class="cv2-link cv2-big" data-act="skip">Skip to the conversation</button><button type="button" class="primary cv2-big" data-act="go" disabled>Practise it</button></div></div>`);
    stepFrame(page, 0, { title: t(s.title), onClose: () => showHub() });
    const body = page.querySelector(".cv2-body");
    const live = () => !closed && talk === mine && page.isConnected;
    page.querySelector('[data-act="skip"]').onclick = () => showTalk();
    box.append(page);
    const waiting = () => {
      body.innerHTML = "";
      body.append(h(`<p class="cv2-wait" role="status"><span class="spinner" aria-hidden="true"></span> <span>Getting your warm-up ready…</span></p>`));
    };
    (async function load() {
      let w;
      if (!mine.rails) waiting();
      try { w = mine.rails ? mine.warmup : cleanWarmup(await timed(askAi(warmupPrompt(mine)), AI_WAIT_MS)); } catch (e) {
        if (!live()) return;
        // The AI didn't answer (or failed): Tamkeen's own script for this scenario takes over where there is one.
        if (railsFor(mine.id, lang, variety)) { offline(mine, e.slow ? "" : problem(e)); return; }
        body.innerHTML = "";
        const row = h(`<div class="cv-error"><span translate="no"></span> <button type="button" data-act="again">Try again</button> <button type="button" data-act="skip">Skip</button></div>`);
        row.firstElementChild.textContent = problem(e);
        row.querySelector('[data-act="again"]').onclick = load;
        row.querySelector('[data-act="skip"]').onclick = () => showTalk();
        body.append(row);
        return;
      }
      if (!live()) return;
      if (!w) { showTalk(); return; }
      mine.warmup = w;
      body.innerHTML = "";
      if (mine.fellBack != null) {
        const note = h(`<p class="cv2-muted cv2-fallback" role="status"><span translate="no"></span></p>`);
        note.firstElementChild.textContent = mine.fellBack ? t("Your AI didn't answer ({0}), so this conversation uses Tamkeen's offline script.", mine.fellBack)
          : t("Your AI didn't answer in time, so this conversation uses Tamkeen's offline script.");
        body.append(note);
      }
      const head = h(`<div><p class="cv2-kicker">One thing to use in this conversation</p><p class="cv2-hero"></p><p class="cv2-hero-m" translate="no"></p></div>`);
      head.querySelector(".cv2-hero").append(lineEl(w.point));
      head.querySelector(".cv2-hero-m").textContent = bidi(w.meaning);
      body.append(head);
      for (const ex of w.examples) {
        const el = h(`<div class="cv2-example"><div class="cv2-studied"></div><p class="cv2-meaning" translate="no"></p><div class="cv2-tools"></div></div>`);
        el.querySelector(".cv2-studied").append(lineEl(ex.text));
        el.querySelector(".cv2-meaning").textContent = ex.meaning;
        el.querySelector(".cv2-tools").append(tool("play", "Play", () => say(ex.text)), saveTool(ex.text, ex.meaning));
        body.append(el);
      }
      const go = page.querySelector('[data-act="go"]');
      go.disabled = !w.practice.length;
      go.onclick = () => showPractice(0);
    })();
  }

  // ================================================================================== practice
  function showPractice(i) {
    stopAll();
    fresh();
    const mine = talk;
    const w = talk.warmup;
    const p = w.practice[i];
    if (!p) { showTalk(); return; }
    const s = scenario(talk.id);
    const page = h(`<div class="cv2-step"><div class="cv2-body">
        <p class="cv2-kicker"></p>
        <p class="cv2-prompt" translate="no"></p>
        <p class="cv2-muted cv2-use"></p>
        <button type="button" class="cv2-link" data-act="show">${icon("question", 18)} <span>Show me how</span></button>
        <p class="cv2-heard" aria-live="polite"></p>
        <p class="cv2-result" aria-live="polite" hidden></p>
        <div class="cv2-answer" hidden></div>
      </div>
      <div class="cv2-dock">
        <form class="cv2-type" hidden><textarea rows="1" ${langAttrs(lang)}></textarea><button type="submit" class="primary">Check</button></form>
        <div class="cv2-dock-row">
          <button type="button" class="ghost cv2-round" data-act="keys" title="Type instead" aria-label="Type instead">${icon("keyboard", 22)}</button>
          <button type="button" class="primary cv2-mic" data-act="mic" data-state="idle" aria-label="Say it">${icon("mic", 30)}</button>
          <button type="button" class="ghost cv2-round" data-act="next" title="Next" aria-label="Next">${icon("chevron", 22)}</button>
        </div>
        <p class="cv2-dock-label"><span class="cv2-dock-say">Tap and speak</span> · <button type="button" class="cv2-link" data-act="cant">Can't speak right now?</button></p>
      </div></div>`);
    stepFrame(page, 1, { title: t(s.title), onClose: () => showHub() });
    const $ = (sel) => page.querySelector(sel);
    const live = () => !closed && talk === mine && page.isConnected;
    $(".cv2-kicker").textContent = t("Say it in {0} · {1} of {2}", t(langInfo(lang).name), i + 1, w.practice.length);
    $(".cv2-prompt").textContent = p.prompt;
    $(".cv2-use").textContent = bidi(t("Use {0}.", w.point));
    const answer = $(".cv2-answer"), result = $(".cv2-result"), form = $(".cv2-type"), input = form.querySelector("textarea");
    input.placeholder = t("Type it here");
    const showAnswer = () => {
      answer.hidden = false;
      answer.innerHTML = "";
      const line = h(`<div class="cv2-example"><div class="cv2-studied"></div><p class="cv2-meaning" translate="no"></p><div class="cv2-tools"></div></div>`);
      line.querySelector(".cv2-studied").append(lineEl(p.answer));
      line.querySelector(".cv2-meaning").textContent = p.meaning;
      line.querySelector(".cv2-tools").append(tool("play", "Play", () => say(p.answer)));
      answer.append(line);
      say(p.answer);
    };
    const check = (heard) => {
      const c = closeness(heard, p.answer, lang);
      result.hidden = false;
      result.className = `cv2-result${c.score >= PRACTICE_OK ? " ok" : ""}`;
      result.textContent = c.score >= PRACTICE_OK ? t("That's it.") : t("Close. Here is one way to say it:");
      if (c.score >= PRACTICE_OK) buzz("success");
      showAnswer();
      $('[data-act="next"]').classList.add("primary");
    };
    const paintMode = () => {
      form.hidden = !typing;
      $(".cv2-dock-say").textContent = typing ? t("Type your answer") : t("Tap and speak");
    };
    paintMode();
    form.onsubmit = (e) => { e.preventDefault(); if (input.value.trim()) check(input.value); };
    page.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      const act = b.dataset.act;
      if (act === "show") showAnswer();
      else if (act === "next") showPractice(i + 1);
      else if (act === "keys") { typing = !typing; paintMode(); if (typing) input.focus(); }
      else if (act === "cant") { typing = true; write(TYPE_KEY, "1"); paintMode(); input.focus(); }
      else if (act === "mic") {
        const heard = $(".cv2-heard");
        const typeIt = () => { typing = true; write(TYPE_KEY, "1"); paintMode(); input.focus(); };
        const text = await record(b, live, (msg, o = {}) => heardLine(heard, msg, { ...o, onType: typeIt }));
        // (what was heard is shown, then checked: it used to go into the hidden typing box only)
        if (text && live()) { input.value = text; heardLine(heard, t("You said: {0}", text)); check(text); }
      }
    });
    box.append(page);
  }

  /** Record one spoken answer on `btn` and write it down. Returns the text ("" when nothing was heard). */
  // `tell(message, {busy, fix, settings})` shows each stage on the screen: listening, writing it down (with a spinner),
  // and what went wrong with a way on (the owner, 2026-11-30: after speaking, nothing appeared at all).
  // Words as they are said, where the device can (livehear.js; the owner, 2026-11-30): the device's own recogniser,
  // told once where the voice goes; else the recording, written down after (hear-service.js).
  async function record(btn, live, tell = () => {}) {
    if (mic) { mic.stop(); return ""; }
    if (!canRecord()) { tell(t("This device can't record sound here."), { fix: true }); return ""; }
    const tag = liveTag(lang, variety);
    if (liveCan(tag) && !liveTold()) {
      liveTold(true);
      const yes = await confirmBox(t("Words as you speak"),
        t("As you speak, your words appear on the screen. To write them down, your voice goes to {0}, as with your keyboard's microphone. You can switch this off on the Conversation page: then Tamkeen records your answer and writes it down after you stop.", liveWhere()),
        { ok: t("Show my words") });
      if (!yes) liveOff(true);
    }
    if (liveCan(tag)) {
      const said = await recordLive(btn, live, tell, tag);
      if (said !== null) return said;
    }
    if (!hearInfo(lang).can) { noHearing(); return ""; }
    stopSaying();
    // (the key is tried before the first recording, so nobody speaks for nothing: hearcheck.js)
    if (!passed(hearCheck(lang).id)) {
      btn.dataset.state = "wait";
      btn.disabled = true;
      tell(t("Checking your key"), { busy: true });
      const bad = await keyProblem(hearInfo(lang), hearCheck(lang));
      btn.dataset.state = "idle";
      btn.disabled = false;
      if (!live()) return "";
      if (bad) { tell(bad.text, { fix: true, settings: bad.settings }); return ""; }
      tell("");
      if (mic) return ""; // (the other microphone was pressed meanwhile)
    }
    let me;
    try { me = mic = await listen({ onLevel: (v) => btn.style.setProperty("--level", String(v)) }); } catch (e) { tell(t(e.message), { fix: true }); return ""; }
    btn.dataset.state = "rec";
    tell(t("Listening… press the microphone again when you have finished."));
    const blob = await me.done;
    if (mic === me) mic = null;
    btn.dataset.state = "idle";
    btn.style.removeProperty("--level");
    if (!live()) return "";
    if (!blob) { tell(t("I couldn't hear you. Try again, a little closer to the microphone."), { fix: true }); return ""; }
    btn.dataset.state = "wait";
    btn.disabled = true;
    tell(t("Writing down what you said…"), { busy: true });
    try {
      const text = await writtenDown(blob);
      if (!live()) return "";
      if (!text) { tell(t("I couldn't hear you. Try again, a little closer to the microphone."), { fix: true }); return ""; }
      tell("");
      return text;
    } catch (e) {
      const bad = hearFailed(e, hearInfo(lang));
      if (live()) tell(bad.text, { fix: true, settings: bad.settings });
      return "";
    } finally { btn.dataset.state = "idle"; btn.disabled = false; }
  }
  /** One answer heard live in language `tag`, its words shown with `tell` as they come. Its text ("" when nothing came
   * of it, said with `tell`), or null when this device can't hear live after all (then it is recorded instead). */
  async function recordLive(btn, live, tell, tag) {
    stopSaying();
    let me;
    try { me = mic = await liveListen(tag, (words) => { if (live() && words) tell(words); }); } catch { liveMissing(tag); return null; }
    btn.dataset.state = "rec";
    tell(t("Listening… press the microphone again when you have finished."));
    const { text, problem } = await me.done;
    if (mic === me) mic = null;
    btn.dataset.state = "idle";
    if (!live()) return "";
    if (problem === "mic") { tell(t("Tamkeen needs permission to use the microphone to hear you."), { fix: true }); return ""; }
    if (problem === "network") { tell(t("No connection: words as you speak need the internet. Type it instead, or try again."), { fix: true }); return ""; }
    if (problem) {
      // (this language can't be heard live here: from now on it is recorded and written down, or typed)
      liveMissing(tag);
      tell(hearInfo(lang).can ? t("This device can't show this language as you speak. Press the microphone again to record your answer instead.")
        : t("This device can't write down this language as you speak."), { fix: true });
      return "";
    }
    if (!text) { tell(t("I couldn't hear you. Try again, a little closer to the microphone."), { fix: true }); return ""; }
    tell("");
    return text;
  }
  /** Fill `el` with a spoken answer's progress or problem (see record): a spinner while `busy`; "Type it instead"
   * (`onType`) and a way to Settings → Listening & transcripts when it went wrong. Empty `msg` clears it. */
  function heardLine(el, msg, { busy = false, fix = false, settings = false, onType = null } = {}) {
    el.innerHTML = "";
    if (!msg) return;
    if (busy) el.append(h(`<span class="spinner" aria-hidden="true"></span>`), " ");
    const s = h(`<span translate="no"></span>`);
    s.textContent = bidi(msg);
    el.append(s);
    if (fix && onType) {
      const b = h(`<button type="button" class="cv2-link">Type it instead</button>`);
      b.onclick = onType;
      el.append(" ", b);
    }
    if (settings) el.append(" ", h(`<a class="cv2-link" href="#/settings?s=listening">Settings</a>`));
  }
  function noHearing() {
    const m = openModal({ title: t("Answering by voice") });
    m.body.append(h(`<div class="stack">
      <p>Your keyboard has a microphone of its own: tap the reply box, then the microphone on the keyboard, and speak.</p>
      <p>Tamkeen can also write down what you say with an online service and your own key
        (<strong>Settings → Listening &amp; transcripts</strong>). On a computer, the desktop app does it by itself, and your voice never leaves it.</p>
      <p class="cv2-local-offer" hidden>Or download Tamkeen's own listening model in the same place: it writes down what you say on this device, with no key, and your voice never leaves it.</p>
      <div class="row"><a class="btn" href="#/settings?s=listening">Open Settings</a><button type="button" class="primary">OK</button></div></div>`));
    m.body.querySelector(".cv2-local-offer").hidden = !(feature("local_stt") && platform !== "desktop");
    m.body.querySelector("button").onclick = m.close;
    m.body.querySelector("a").onclick = () => m.close();
  }

  // ================================================================================== the conversation
  function showTalk() {
    stopAll();
    fresh();
    const mine = talk;
    const free = !!talk.free;
    const s = free ? null : scenario(talk.id);
    let hint = null, hintStep = 0;
    const page = h(`<div class="cv2-step cv2-talk">
      <div class="cv2-setting"></div>
      <button type="button" class="cv2-goals-row" aria-expanded="false"></button>
      <div class="cv2-talk-wrap">
        <div class="cv2-body"><div class="cv2-chat" aria-live="polite"></div></div>
        <aside class="cv2-side"></aside>
      </div>
      <div class="cv2-dock">
        <div class="cv-hint" hidden></div>
        <div class="cv2-allset" hidden><span>Every goal is done. Say goodbye, or see how it went.</span> <button type="button" class="primary" data-act="finish">See how it went</button></div>
        <button type="button" class="cv2-drawer" aria-expanded="false" hidden></button>
        <div class="cv2-drawer-list" hidden></div>
        <form class="cv2-type" hidden><textarea rows="1" ${langAttrs(lang)}></textarea><button type="submit" class="primary" title="Send" aria-label="Send">${icon("send", 18)}</button></form>
        <div class="cv2-dock-row">
          <button type="button" class="ghost cv2-round" data-act="keys" title="Type instead" aria-label="Type instead">${icon("keyboard", 22)}</button>
          <button type="button" class="primary cv2-mic" data-act="mic" data-state="idle" aria-label="Reply">${icon("mic", 30)}</button>
          <button type="button" class="ghost cv2-round" data-act="hint" title="Stuck? Get a hint on what to say" aria-label="Hint">${icon("question", 22)}</button>
        </div>
        <p class="cv2-dock-label cv2-status" aria-live="polite"></p>
      </div></div>`);
    const soundBtn = h(`<button type="button" class="ghost icon cv-sound" data-act="sound" aria-label="Read the other person's lines out">${icon("sound", 19)}</button>`);
    const endBtn = h(`<button type="button" class="cv2-link" data-act="finish">End</button>`);
    stepFrame(page, free ? -1 : 2, { title: free ? t("Free chat") : t(s.title), onClose: leave, extra: [soundBtn, endBtn] });
    const $ = (sel) => page.querySelector(sel);
    const live = () => !closed && talk === mine && page.isConnected;
    const chat = $(".cv2-chat"), status = $(".cv2-status"), micBtn = $(".cv2-mic"), form = $(".cv2-type"), input = form.querySelector("textarea");
    input.placeholder = t("Type or say your reply");
    input.setAttribute("aria-label", t("Your reply"));
    const hintBox = $(".cv-hint");

    // ----- the setting line (decision 1, B): a line icon and where you are -----
    const setting = $(".cv2-setting");
    setting.innerHTML = `${icon(free ? "message" : s.icon, 18)} <span></span>`;
    setting.querySelector("span").textContent = free ? (talk.topic || t("Just chat")) : t(s.you);

    const paintSound = () => {
      soundBtn.title = sound ? t("The other person's lines are read out. Press to switch that off.") : t("The other person's lines are not read out. Press to switch that on.");
      soundBtn.setAttribute("aria-pressed", String(sound));
    };
    paintSound();
    const paintMode = () => { form.hidden = !typing; $(".cv2-dock-row").classList.toggle("typing", typing); };
    paintMode();

    // ----- goals (scenarios) and the folder words (Free chat): a row and a drawer on the phone, a side panel on the computer -----
    const goalsRow = $(".cv2-goals-row"), side = $(".cv2-side"), drawer = $(".cv2-drawer"), drawerList = $(".cv2-drawer-list");
    function goalList() {
      const ul = h(`<ul class="cv2-goal-list"></ul>`);
      for (const g of talk.goals) {
        const on = talk.done.includes(g.id);
        const li = h(`<li class="${on ? "on" : ""}"><span class="cv2-tick">${on ? icon("check", 13) : ""}</span><span></span></li>`);
        li.lastElementChild.textContent = t(g.text);
        ul.append(li);
      }
      return ul;
    }
    function wordList() {
      const sum = wordsSummary(talk);
      const ul = h(`<ul class="cv2-word-list"></ul>`);
      for (const w of talk.words) {
        const li = h(`<li><span class="cv2-w"></span><span class="cv2-w-state"></span></li>`);
        li.firstElementChild.textContent = w;
        setLang(li.firstElementChild, lang);
        const st = li.lastElementChild;
        if (sum.used.includes(w)) { st.innerHTML = `${icon("check", 12)} <span>you used it</span>`; st.classList.add("used"); }
        else if (sum.heard.includes(w)) st.innerHTML = `${icon("sound", 12)} <span>came up</span>`;
        ul.append(li);
      }
      return ul;
    }
    function paintGoals() {
      side.innerHTML = "";
      if (!free) {
        const { done, total } = score(talk);
        const next = talk.goals.find((g) => !talk.done.includes(g.id));
        goalsRow.innerHTML = `<span class="cv2-goals-k">Goals</span> <span class="cv2-goals-next"></span> <b>${done}/${total}</b> ${icon("chevron", 16)}`;
        goalsRow.querySelector(".cv2-goals-next").textContent = next ? t("Next: {0}", t(next.text)) : t("Every goal is done");
        const h3 = h(`<h4></h4>`);
        h3.textContent = t("Goals · {0} of {1}", done, total);
        side.append(h3, goalList());
        const shown = goalsRow.nextElementSibling;
        if (shown && shown.classList.contains("cv2-goal-list")) shown.remove();
        if (goalsRow.getAttribute("aria-expanded") === "true") goalsRow.after(goalList());
        $(".cv2-allset").hidden = !allDone(talk);
      } else {
        goalsRow.hidden = true;
        // (a topic chat on rails comes to an end: the way to the feedback)
        const end = $(".cv2-allset");
        end.hidden = !(talk.rails && talk.ended);
        if (talk.rails) end.querySelector("span").textContent = t("That's the end of this chat.");
        const topic = h(`<h4>Topic</h4>`);
        const tp = h(`<p class="cv2-side-topic"></p>`);
        tp.textContent = talk.topic || t("Just chat");
        side.append(topic, tp);
      }
      if (free && talk.words.length) {
        const sum = wordsSummary(talk);
        const h3 = h(`<h4></h4>`);
        h3.textContent = t("Your words · {0} of {1} used", sum.used.length, talk.words.length);
        side.append(h3, wordList(), h(`<p class="cv2-side-note">Underlined in their lines when they use one. Use one yourself and it is ticked.</p>`));
        drawer.hidden = false;
        drawer.innerHTML = `<span class="cv2-drawer-k">Your words</span> <span class="cv2-drawer-words"></span> ${icon("chevron", 16)}`;
        drawer.querySelector(".cv2-drawer-words").textContent = [sum.used.length ? t("{0} used", sum.used.length) : "", ...talk.words.filter((w) => !sum.used.includes(w))].filter(Boolean).join(" · ");
        drawerList.innerHTML = "";
        drawerList.append(wordList());
      }
    }
    goalsRow.onclick = () => {
      const open = goalsRow.getAttribute("aria-expanded") !== "true";
      goalsRow.setAttribute("aria-expanded", String(open));
      const list = goalsRow.nextElementSibling;
      if (list && list.classList.contains("cv2-goal-list")) list.remove();
      if (open) goalsRow.after(goalList());
    };
    drawer.onclick = () => { const open = drawerList.hidden; drawerList.hidden = !open; drawer.setAttribute("aria-expanded", String(open)); };

    function setBusy(on, note = "") {
      busy = on;
      page.classList.toggle("busy", on);
      status.textContent = note;
      form.querySelector("button").disabled = on;
      micBtn.disabled = on;
    }
    const toEnd = () => page.scrollIntoView({ block: "end" });

    /** The other person's line: large, every word tappable, folder words underlined, Play and Meaning under it. */
    function partnerLine(turn, before) {
      const el = h(`<div class="cv2-them"><div class="cv2-who"></div><div class="cv2-studied"></div><div class="cv2-tools"></div><p class="cv2-meaning" translate="no" hidden></p></div>`);
      el.querySelector(".cv2-who").textContent = free ? t("Your partner") : t("They say");
      const line = lineEl(turn.text, { before });
      if (free && talk.words.length) {
        const hits = new Set(spotWords(turn.text, talk.words, lang).map((i) => talk.words[i]));
        if (hits.size) for (const w of line.querySelectorAll(".w")) if (spotWords(w.textContent, [...hits], lang).length) w.classList.add("cv2-target");
      }
      el.querySelector(".cv2-studied").append(line);
      const meaning = el.querySelector(".cv2-meaning");
      meaning.textContent = turn.meaning;
      const tools = el.querySelector(".cv2-tools");
      tools.append(tool("play", "Play", () => say(turn.text)));
      if (turn.meaning) tools.append(tool("subtitles", "Meaning", () => { meaning.hidden = !meaning.hidden; }));
      chat.append(el);
    }
    /** The learner's own line (its changed words struck through once the answer is in), and the better version under it. */
    function myLine(text) {
      const el = h(`<div class="cv2-me"><div class="cv2-studied"></div></div>`);
      el.querySelector(".cv2-studied").append(lineEl(text));
      chat.append(el);
      return el;
    }
    function markMine(el, turn) {
      const slot = el.querySelector(".cv2-studied");
      const card = h(`<div class="cv2-better"></div>`);
      if (turn.checks && turn.checks.length) el.append(checksEl(turn.checks));
      if (turn.effort === "low") el.append(h(`<p class="cv2-note">${icon("question", 14)} <span>Say a little more</span></p>`));
      else if (turn.off) el.append(h(`<p class="cv2-note">${icon("target", 14)} <span>Back to the subject</span></p>`));
      if (turn.natural) {
        // (on rails, a reply the script didn't understand gets no verdict: the other person's "sorry?" says it)
        if (!turn.better) { if (!(talk.rails && !turn.intent)) el.append(h(`<p class="cv2-ok">${icon("check", 16)} <span>Already natural</span></p>`)); return; }
        card.append(h(`<p class="cv2-better-h">${icon("check", 14)} <span>Already natural. Another way to say it</span></p>`));
        card.append(betterLine(turn.better));
      } else {
        const d = wordDiff(turn.text, turn.better, lang);
        slot.innerHTML = "";
        slot.append(lineEl(turn.text, { marks: d.mine, mark: "del" }));
        card.append(h(`<p class="cv2-better-h">${icon("edit", 14)} <span>A more natural way to say it</span></p>`));
        card.append(betterLine(turn.better, d.better));
        if (turn.why.length) {
          const ul = h(`<ul class="cv2-why" translate="no"></ul>`);
          for (const w of turn.why) { const li = document.createElement("li"); li.textContent = bidi(w); ul.append(li); }
          card.append(ul, talk.rails ? h(`<p class="cv2-why-note">${icon("check", 12)} <span>Explained by Tamkeen's own grammar rules.</span></p>`)
            : h(`<p class="cv2-why-note">${icon("sparkle", 12)} <span>The reasons are written by the AI and can be wrong. The changed words are worked out by Tamkeen.</span></p>`));
        }
      }
      const meaning = h(`<p class="cv2-meaning" translate="no" hidden></p>`);
      meaning.textContent = turn.betterMeaning;
      const out = h(`<div class="cv2-said" hidden></div>`);
      const tools = h(`<div class="cv2-tools cv2-better-tools"></div>`);
      tools.append(tool("play", "Play", () => say(turn.better)));
      if (turn.betterMeaning) tools.append(tool("subtitles", "Meaning", () => { meaning.hidden = !meaning.hidden; }));
      const sayIt = sayItTool(turn.better, out, live);
      if (sayIt) tools.append(sayIt);
      tools.append(saveTool(turn.better, turn.betterMeaning));
      if (!turn.natural) {
        const reject = tool("close", "Not right", () => {
          turn.rejected = true;
          card.replaceWith(h(`<p class="cv2-ok cv2-dismissed"><span>Suggestion dismissed</span></p>`));
          slot.innerHTML = "";
          slot.append(lineEl(turn.text));
        }, "cv2-reject");
        tools.append(reject);
      }
      card.append(meaning, tools, out);
      el.append(card);
    }
    /** A guided task's checks (rails.js guidedChecks): done ones ticked, the rest as a thing to try. In English for now,
     * like the grammar rules' explanations. */
    function checksEl(checks) {
      const ul = h(`<ul class="cv2-checks" translate="no"></ul>`);
      for (const c of checks) {
        const li = h(`<li class="${c.ok ? "ok" : "try"}">${icon(c.ok ? "check" : "target", 14)} <span></span></li>`);
        li.querySelector("span").textContent = bidi(c.text);
        ul.append(li);
      }
      return ul;
    }
    function betterLine(text, marks = null) {
      const div = h(`<div class="cv2-studied"></div>`);
      div.append(lineEl(text, marks ? { marks, mark: "ins" } : {}));
      return div;
    }

    async function speak(turn) {
      if (!sound) return;
      const spoken = await sayText(turn.text, lang, { dialect: lang === "ar" ? variety : "", quiet: true });
      if (spoken.failed && live() && sound) {
        sound = false;
        paintSound();
        status.textContent = t("These lines aren't read out: this device has no voice for this language yet. Press a speaker button to see how to add one.");
      }
    }
    function retryRow(message, again) {
      const row = h(`<div class="cv-error"><span translate="no"></span> <button type="button">Try again</button></div>`);
      row.firstElementChild.textContent = message;
      row.querySelector("button").onclick = () => { row.remove(); again(); };
      return row;
    }
    async function open() {
      setBusy(true, t("Setting the scene…"));
      try {
        if (talk.rails) {
          // (on rails: the script's line; the understanding model, if downloaded, prepares the examples meanwhile)
          railsOpening(talk);
          if (modelDownloaded()) loadModel().then(() => prepare(examplesOf(talk).map((x) => x.text))).catch(() => {});
        } else applyOpening2(talk, await timed(askAi(openingPrompt2(talk)), TURN_WAIT_MS));
        if (!live()) return;
        const turn = talk.turns[talk.turns.length - 1];
        partnerLine(turn, "");
        paintGoals();
        speak(turn);
        setBusy(false, typing ? "" : t("Tap to reply"));
      } catch (e) {
        if (!live()) return;
        setBusy(false);
        chat.append(retryRow(problem(e), open));
      }
    }
    async function send(textNow) {
      const text = String(textNow || "").replace(/\s+/g, " ").trim();
      if (!text || busy || !talk.turns.length || talk.ended) return;
      stopSaying();
      hintBox.hidden = true;
      hint = null; hintStep = 0;
      input.value = "";
      const twist = !free && twistDue(talk);
      const waiting = myLine(text);
      toEnd();
      setBusy(true, t("Listening to you…"));
      try {
        let a;
        if (talk.rails) {
          const m = await matchIntent(text, intentsNow(talk), similarity(), talk.pack);
          if (!live()) return;
          a = railsTurn(talk, text, m);
        } else {
          const answer = await timed(askAi(turnPrompt2(talk, text, { twist })), TURN_WAIT_MS);
          if (!live()) return;
          a = applyTurn2(talk, text, answer, { twist });
        }
        const [mineTurn, theirs] = talk.turns.slice(-2);
        markMine(waiting, mineTurn);
        partnerLine(theirs, text);
        paintGoals();
        if (a.ticked.length) buzz("success");
        speak(theirs);
        setBusy(false, typing ? "" : t("Tap to reply"));
        if (talk.rails && talk.misses >= 2) showHint(); // (not understood twice: a gentle hint)
        toEnd();
      } catch (e) {
        if (!live()) return;
        waiting.remove();
        input.value = text;
        if (!typing) { typing = true; paintMode(); }
        setBusy(false);
        toast(problem(e), { error: true });
      }
    }
    // ----- a hint, a step at a time (converse.js hintPrompt; Free chat: a sentence to say) -----
    async function showHint() {
      if (busy || !talk.turns.length) return;
      if (!hint) {
        hintBox.hidden = false;
        hintBox.textContent = t("Thinking of a hint…");
        try {
          hint = talk.rails ? railsHint(talk) : cleanHint(await timed(askAi(free ? chatHintPrompt(talk) : hintPrompt(talk)), AI_WAIT_MS));
        } catch (e) {
          if (live()) { hintBox.hidden = true; toast(problem(e), { error: true }); }
          return;
        }
        if (!live()) return;
        if (!hint) { hintBox.hidden = true; return; }
        hintStep = 0;
        talk.hinted = true;
      }
      hintStep = Math.min(3, hintStep + 1);
      hintBox.hidden = false;
      hintBox.innerHTML = "";
      if (hint.clue) { const clue = h(`<p class="cv-clue" translate="no"></p>`); clue.textContent = hint.goal ? t("Next: {0}", t(hint.clue)) : hint.clue; hintBox.append(clue); }
      if ((hintStep >= 2 || !hint.clue) && hintStep < 3) {
        const row = h(`<p class="cv-starter"><span>Start with:</span> </p>`);
        row.append(lineEl(`${hint.starter}…`));
        hintBox.append(row);
      }
      if (hintStep >= 3) {
        const row = h(`<div class="cv-full"><div class="cv2-studied"></div><p class="cv2-meaning" translate="no"></p></div>`);
        row.querySelector(".cv2-studied").append(lineEl(hint.full));
        row.querySelector(".cv2-meaning").textContent = hint.meaning;
        row.append(tool("play", "Play", () => say(hint.full)));
        hintBox.append(row);
      } else {
        const more = h(`<button type="button" class="linkish">More help</button>`);
        more.onclick = showHint;
        hintBox.append(more);
      }
      const close = h(`<button type="button" class="ghost icon cv-hint-close" title="Close" aria-label="Close">${icon("close", 16)}</button>`);
      close.onclick = () => { hintBox.hidden = true; };
      hintBox.append(close);
    }
    form.onsubmit = (e) => { e.preventDefault(); send(input.value); };
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); } });
    page.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      const act = b.dataset.act;
      if (act === "hint") showHint();
      else if (act === "keys") { typing = !typing; paintMode(); if (typing) input.focus(); }
      else if (act === "sound") { sound = !sound; write(SOUND_KEY, sound ? "1" : "0"); if (!sound) stopSaying(); paintSound(); }
      else if (act === "finish") finish();
      else if (act === "mic") {
        if (busy || talk.ended) return;
        const typeIt = () => { typing = true; paintMode(); input.focus(); };
        const text = await record(micBtn, live, (msg, o = {}) => heardLine(status, msg, { ...o, onType: typeIt }));
        if (!live() || !text) return; // (record left its message on the status line)
        // (what was heard goes in the box to check and put right before it is sent)
        input.value = `${input.value ? `${input.value.trim()} ` : ""}${text}`;
        typing = true;
        paintMode();
        input.focus({ preventScroll: true });
        status.textContent = t("Check what was heard, put it right if you need to, then send it.");
      }
    });
    async function finish() {
      if (busy) return;
      if (!said(talk)) { showHub(); return; }
      showFeedback({ talk: mine });
    }
    paintGoals();
    box.append(page);
    open();
  }

  // ================================================================================== feedback
  /** The end: from a conversation here (`talk`), or from one pasted back from an AI chat (`pasted`, `title`). */
  function showFeedback({ talk: done = null, pasted = null, title = "" }) {
    stopAll();
    fresh();
    const free = done ? !!done.free : false;
    const s = done && !free ? scenario(done.id) : null;
    const list = done ? replies(done) : pasted.replies;
    const goals = done && !free ? score(done) : pasted && pasted.goals ? pasted.goals : null;
    if (done && !free) write(DONE_KEY, JSON.stringify(withResult(results(), done)));
    const page = h(`<div class="cv2-step"><div class="cv2-body cv2-feedback">
        <p class="cv2-kicker">How it went</p>
        <div class="cv2-score"></div>
        <p class="cv2-muted cv2-summary" translate="no"></p>
        <section class="cv2-sec"><h3>Your replies</h3><ul class="cv2-replies"></ul></section>
      </div>
      <div class="cv2-foot"><button type="button" class="cv2-link cv2-big" data-act="again">Talk again</button><button type="button" class="primary cv2-big" data-act="done">Done</button></div></div>`);
    stepFrame(page, done && !free ? 3 : -1, { title: s ? t(s.title) : title || t("Free chat"), onClose: () => showHub() });
    const $ = (sel) => page.querySelector(sel);
    const live = () => !closed && page.isConnected;
    const scoreEl = $(".cv2-score");
    if (goals) scoreEl.innerHTML = `<b>${goals.done}</b> <span></span>`;
    else scoreEl.innerHTML = `<b>${list.length}</b> <span></span>`;
    scoreEl.querySelector("span").textContent = goals ? t("of {0} goals", goals.total) : t("replies");
    const ul = $(".cv2-replies");
    for (const r of list) {
      const ok = r.natural || r.rejected;
      const li = h(`<li><span class="cv2-mk ${ok ? "ok" : "no"}">${icon(ok ? "check" : "close", 18)}</span><div class="cv2-r"></div></li>`);
      const box2 = li.querySelector(".cv2-r");
      if (ok) {
        const d1 = h(`<div class="cv2-studied"></div>`);
        d1.append(lineEl(r.said));
        box2.append(d1);
      } else {
        const d = wordDiff(r.said, r.better, lang);
        const d1 = h(`<div class="cv2-studied"></div>`), d2 = h(`<div class="cv2-studied cv2-fix"></div>`);
        d1.append(lineEl(r.said, { marks: d.mine, mark: "del" }));
        d2.append(lineEl(r.better, { marks: d.better, mark: "ins" }));
        box2.append(d1, d2);
        if (r.why && r.why.length) { const p = h(`<p class="cv2-meaning" translate="no"></p>`); p.textContent = r.why.join(" "); box2.append(p); }
      }
      li.append(tool("play", "Play", () => say(ok ? r.said : r.better), "cv2-play"));
      ul.append(li);
    }
    // ----- Free chat: which of the folder words came up (never counted as flashcard reviews) -----
    if (done && free && done.words.length) {
      const sum = wordsSummary(done);
      const sec = h(`<section class="cv2-sec"><h3>Words from your folders</h3><div class="cv2-wordsum"></div></section>`);
      const grid = sec.querySelector(".cv2-wordsum");
      for (const [key, label, iconName] of [["used", "You used them ({0})", "check"], ["heard", "You heard them ({0})", "sound"], ["missed", "Didn't come up ({0})", ""]]) {
        const col = h(`<div class="cv2-ws ${key}"><h4>${iconName ? icon(iconName, 16) : ""} <span></span></h4><p></p></div>`);
        col.querySelector("span").textContent = t(label, sum[key].length);
        const p = col.querySelector("p");
        p.textContent = sum[key].join(" · ") || "–";
        setLang(p, lang);
        grid.append(col);
      }
      $(".cv2-feedback").append(sec);
    }
    // ----- a pasted conversation's after-action notes (Copy prompt v3) -----
    if (pasted && pasted.notes) paintNotes($(".cv2-feedback"), pasted.notes);
    // ----- phrases worth keeping, and the summary (one request; pasted: from the block) -----
    const keep = h(`<section class="cv2-sec" hidden><h3>Phrases worth keeping</h3><ul class="cv2-keep"></ul></section>`);
    $(".cv2-feedback").append(keep);
    const paintPhrases = (phrases) => {
      if (!phrases.length) return;
      keep.hidden = false;
      const kl = keep.querySelector("ul");
      for (const p of phrases) {
        const li = h(`<li><div class="cv2-k"><div class="cv2-studied"></div><p class="cv2-meaning" translate="no"></p></div></li>`);
        li.querySelector(".cv2-studied").append(lineEl(p.text));
        li.querySelector(".cv2-meaning").textContent = p.meaning;
        li.append(tool("play", "Play", () => say(p.text), "cv2-play"), saveTool(p.text, p.meaning));
        kl.append(li);
      }
    };
    if (pasted) paintPhrases(pasted.phrases);
    else {
      $(".cv2-summary").textContent = t("Looking back over what you said…");
      (done.rails ? Promise.resolve({ summary: "", phrases: railsSummary(done).phrases.map((p) => ({ text: p.text, meaning: p.meaning })) }) : timed(askAi(summaryPrompt(done)), AI_WAIT_MS)).then((a) => {
        if (!live()) return;
        const sm = cleanSummary(a);
        $(".cv2-summary").textContent = sm.summary;
        paintPhrases(sm.phrases);
      }).catch(() => { if (live()) $(".cv2-summary").textContent = ""; });
      // A little XP for a conversation really had (decision 5, B): three replies or more, once per conversation.
      reward({ type: "conversation", key: `${done.id}:${done.started || 0}`, replies: said(done) }, scoreEl);
    }
    page.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      if (b.dataset.act === "done") showHub();
      else if (b.dataset.act === "again") {
        if (done && done.rails && done.free) startRailsTopic(done.id, done.topic);
        else if (done && done.rails) startRails(done.id);
        else if (done && !free) startScenario(done.id);
        else if (done) { talk = newChat({ lang, variety, explain: explain(), topic: done.topic, words: done.words, level: done.level }); talk.started = Date.now(); showTalk(); }
        else showHub();
      }
    });
    box.append(page);
  }

  /** After-action notes: the words that were hard (each to save, or all at once into a folder), the mistakes that
   * came back, what to focus on next, and what the AI had kept secret. */
  function paintNotes(where, notes) {
    if (notes.difficult.length) {
      const sec = h(`<section class="cv2-sec"><h3>Words to work on</h3><ul class="cv2-keep"></ul>
        <div class="cv2-saveall"><label class="cv2-into"><span>Into</span> <select aria-label="Folder"></select></label><button type="button" class="primary">Save all as cards</button></div></section>`);
      const ul = sec.querySelector("ul");
      for (const w of notes.difficult) {
        const li = h(`<li><div class="cv2-k"><div class="cv2-studied"></div><p class="cv2-meaning" translate="no"></p></div></li>`);
        li.querySelector(".cv2-studied").append(lineEl(w.text));
        li.querySelector(".cv2-meaning").textContent = w.meaning;
        li.append(tool("play", "Play", () => say(w.text), "cv2-play"), saveTool(w.text, w.meaning));
        ul.append(li);
      }
      const pick = sec.querySelector("select");
      pick.innerHTML = `<option value="">${esc(t("Not in a folder"))}</option>`;
      loadFolders().then((all) => { for (const f of all) { const o = document.createElement("option"); o.value = f.uid; o.textContent = f.name; pick.append(o); } });
      const all = sec.querySelector(".cv2-saveall button");
      all.onclick = async () => {
        all.disabled = true;
        let n = 0;
        for (const w of notes.difficult) {
          try {
            const row = await api("/vocab", { method: "POST", body: { text: w.text, meaning: w.meaning, notes: "", sentence: w.text, source: "Conversation", language: lang, folders: pick.value ? [pick.value] : [] } });
            voiceNewCard(row, "missing");
            n++;
          } catch { /* (one that fails doesn't stop the rest) */ }
        }
        if (n) { reward({ type: "save" }, all); buzz("success"); }
        all.textContent = t("Saved {0} cards", n);
      };
      where.append(sec);
    }
    if (notes.mistakes.length || notes.focus.length) {
      const sec = h(`<section class="cv2-sec"><h3>What to work on</h3><ul class="cv2-replies cv2-mistakes"></ul><ul class="cv2-focus" translate="no"></ul></section>`);
      for (const m of notes.mistakes) {
        const li = h(`<li><span class="cv2-mk no">${icon("edit", 18)}</span><div class="cv2-r"><p class="cv2-kind" translate="no"></p></div></li>`);
        li.querySelector(".cv2-kind").textContent = m.kind;
        const box2 = li.querySelector(".cv2-r");
        if (m.said && m.right) {
          const d = wordDiff(m.said, m.right, lang);
          const a = h(`<div class="cv2-studied"></div>`), b = h(`<div class="cv2-studied cv2-fix"></div>`);
          a.append(lineEl(m.said, { marks: d.mine, mark: "del" }));
          b.append(lineEl(m.right, { marks: d.better, mark: "ins" }));
          box2.append(a, b);
        }
        sec.querySelector(".cv2-mistakes").append(li);
      }
      for (const f of notes.focus) { const li = document.createElement("li"); li.textContent = f; sec.querySelector(".cv2-focus").append(li); }
      where.append(sec);
    }
    if (notes.secret) {
      const sec = h(`<section class="cv2-sec"><h3>What the AI kept secret</h3><p class="cv2-muted" translate="no"></p></section>`);
      sec.querySelector("p").textContent = notes.secret;
      where.append(sec);
    }
  }

  // ================================================================================== Copy prompt, top right
  // One button in the same place on every screen (the owner, 2026-11-30: "one copy prompt button at the top right, no
  // matter what options I select ... it will give me a custom prompt tailored towards what I have selected to paste
  // into another AI"). It copies a prompt for what is on screen: on the hub, Free chat as set there (the topic box,
  // the folders' words, the level tab, the dialect); inside a scenario at any step, that scenario; inside a free chat,
  // its topic and its words. One tap copies; the toast offers the paste back (which stays as it was).
  let pastedFrom = null; // what the last copied prompt was for: the feedback page of a pasted conversation copies it again
  /** What is selected now: {id} for a scenario or {topic}, with the words, the level and a title for the toast. */
  async function selection() {
    const hub = box.querySelector(".cv2-hub");
    const now = hub ? null : talk || pastedFrom;
    const s = now && now.id ? scenario(now.id) : null;
    if (s) return { id: s.id, title: t(s.title), words: await chatWords(), level };
    // (a free chat, a chat on rails about a topic, or the hub: the topic as typed or picked there)
    const topic = now ? now.topic || "" : ((hub && hub.querySelector(".cv2-topic input")) || { value: "" }).value.trim();
    const words = now && now.words && now.words.length ? now.words : await chatWords();
    return { id: "", topic, words, level: (now && now.level) || level, title: topic ? `${t("Free chat")} · ${topic}` : t("Free chat") };
  }
  /** Puts the prompt for `sel` on the clipboard. True when it was copied. */
  async function copyPrompt(sel, { offerPaste = false } = {}) {
    const explainIn = (UI_LANGUAGES[uiLanguage()] || UI_LANGUAGES.en).name;
    const text = promptV3({ id: sel.id || "", lang, variety, explain: explainIn, topic: sel.topic || "", words: sel.words || [], level: sel.level || level });
    if (!text) return false;
    if (!(await copyText(text))) { toast(t("That couldn't be copied here."), { error: true }); return false; }
    pastedFrom = sel;
    buzz("tick");
    if (offerPaste) toast(t("Prompt copied: {0}. Paste it into any AI chat.", sel.title), { timeout: 6000, action: { label: t("Paste back"), run: () => pasteSheet(sel.title) } });
    else toast(t("Prompt copied. Paste it into any AI chat."), { timeout: 2500 });
    return true;
  }
  /** The button itself: the copy icon and "Copy prompt" (the words hide in a step's narrow top bar on a phone). */
  function copyTop() {
    const b = h(`<button type="button" class="cv2-link cv2-copytop" title="Copy a prompt for what's on screen, to paste into any AI chat" aria-label="Copy a prompt for what's on screen, to paste into any AI chat"><span class="cv2-copytop-ico" aria-hidden="true">${icon("copy", 20)}</span><span class="cv2-copytop-label">Copy prompt</span></button>`);
    const ico = b.querySelector(".cv2-copytop-ico"), label = b.querySelector(".cv2-copytop-label");
    let timer = 0;
    b.onclick = async () => {
      if (b.dataset.busy) return;
      b.dataset.busy = "1";
      try {
        if (!(await copyPrompt(await selection(), { offerPaste: true }))) return;
        ico.innerHTML = icon("check", 20);
        label.textContent = t("Copied");
        b.classList.add("copied");
        clearTimeout(timer);
        timer = setTimeout(() => { ico.innerHTML = icon("copy", 20); label.textContent = t("Copy prompt"); b.classList.remove("copied"); }, 2000);
      } finally { delete b.dataset.busy; }
    };
    return b;
  }

  // ================================================================================== no key: Copy prompt + paste back
  async function copySheet(kind, id) {
    const s = kind === "talk" ? scenario(id) : null;
    const m = openModal({ title: s ? t(s.title) : t("Free chat") });
    const body = h(`<div class="cv2-sheet">
      <p class="cv2-muted cv2-copy-you"></p>
      <ol class="cv2-steps">
        <li><span>Copy the prompt and paste it into any AI chat (ChatGPT, Claude, Gemini…).</span></li>
        <li><span>Talk there. It suggests a better version of every reply.</span></li>
        <li><span>Type “end”, then copy the whole chat and paste it back here.</span></li>
      </ol>
      <button type="button" class="cv2-words-row">
        ${icon("folder", 20)}
        <span class="cv2-words-text"><small>Words to bring in</small><span class="cv2-words-name"></span></span>
        <span class="cv2-link">Change</span>
      </button>
      <button type="button" class="primary cv2-big cv2-copy-main">${icon("copy", 18)} <span class="cv2-copy-label">Copy prompt</span></button>
      <button type="button" class="cv2-big cv2-paste">${icon("import", 18)} <span>Paste the conversation back</span></button>
      <p class="cv2-muted">You get the same feedback page: every reply with its fix, and phrases to save.</p>
      <a class="linkish" href="#/settings?s=words&amp;show=key">Or add an AI key and talk here</a>
    </div>`);
    body.querySelector(".cv2-copy-you").textContent = s ? t(s.you) : (id || t("Just chat"));
    // (the learner's own words: the AI works them in, and lists the ones that were hard at the end)
    const wordsName = body.querySelector(".cv2-words-name");
    paintWordsRow(wordsName);
    body.querySelector(".cv2-words-row").onclick = () => wordsSheet(() => paintWordsRow(wordsName));
    const main = body.querySelector(".cv2-copy-main");
    main.onclick = async () => {
      const sel = { id: s ? id : "", topic: s ? "" : id || "", words: await chatWords(), level, title: s ? t(s.title) : t("Free chat") };
      if (await copyPrompt(sel)) main.querySelector(".cv2-copy-label").textContent = t("Copied");
    };
    body.querySelector(".cv2-paste").onclick = () => { m.close(); pasteSheet(s ? t(s.title) : t("Free chat")); };
    body.querySelector("a").onclick = () => m.close();
    m.body.append(body);
  }
  function pasteSheet(title) {
    const m = openModal({ title: t("Paste the conversation back") });
    const body = h(`<div class="cv2-sheet">
      <p class="cv2-muted">Paste the whole chat, or just the AI's last message: Tamkeen reads the block that starts with TAMKEEN.</p>
      <textarea class="cv2-paste-box" rows="8" aria-label="The conversation"></textarea>
      <p class="cv2-paste-err" role="alert" hidden>No feedback block was found. Type “end” in the AI chat first, then copy its last message.</p>
      <button type="button" class="primary cv2-big">See how it went</button>
    </div>`);
    body.querySelector("button").onclick = () => {
      const parsed = parsePasted(body.querySelector("textarea").value);
      if (!parsed) { body.querySelector(".cv2-paste-err").hidden = false; return; }
      m.close();
      showFeedback({ pasted: { ...parsed, notes: parseNotes(body.querySelector("textarea").value) }, title });
    };
    m.body.append(body);
    body.querySelector("textarea").focus();
  }

  showHub();
  return () => {
    closed = true;
    box.removeEventListener("click", onWord);
    box.classList.remove("cv2");
    stopAll();
  };
}

/** Is Conversation v2 switched on (prototype mode on the owner's devices)? */
export const conversationsV2 = () => feature("conversations_v2");
