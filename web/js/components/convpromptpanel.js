// Content → Conversation as a prompt builder (prototype "converse_prompts"): one page, the live prompt at the top with
// Copy prompt and "Open in" ChatGPT, Claude or Gemini, and below it the few choices that rewrite it. The owner,
// 2026-12-01: "each decision the student makes changes a prompt, which the student can then copy from the top and then
// paste into their AI of choice ... a one-click button, which will open up their AI provider ... explain it in a very
// brief, unobtrusive, easy to understand, succinct kind of way ... the user should be able to see it and instantly know
// what to do." What the prompts say is in convprompt.js (pure, tested). Shared by the desktop app, the phones and the
// web app; "Open in" is an ordinary link to the provider's own chat page (a new tab, the system browser on the desktop
// app, the browser or the provider's app on a phone), after the prompt is copied.

import { api, buzz, h, readClipboard, state, toast } from "../app.js";
import { icon } from "../icons.js";
import { UI_LANGUAGES, t, uiLanguage } from "../i18n.js";
import { langInfo } from "../languages.js";
import { copyText } from "../review/cardtools.js";
import { sortFolders } from "../review/vocabedit.js";
import { openModal } from "./modal.js";
import { openWordBuilder } from "./wordbuilder.js";
import { chatClipboard } from "../chatwords.js";
import { LEVELS, TASKS, levelInfo, scenario } from "../conversedata.js";
import { VARIETY_KEY } from "../coursedata.js";
import { AI_SITES, ARABIC_VARIETIES, INTERVIEW, MAX_WORDS, OPINIONS, SPANISH_VARIETIES, TOPICS, buildPrompt, drillPoint, opiForm, opiItems, sceneOf, settle, summaryOf } from "../convprompt.js";
import { dliState } from "../dli.js";
import { MAX_FOCUS, ladderOf, pointOf } from "../grammarladder.js";
import { feature } from "../prototype.js";
import { openLiveHelper } from "./livehelper.js";
import { callStatus } from "../callage.js";
import { openVoiceCall } from "./voicecall.js";

const KEY = "convPrompt"; // {mode, level, variety, topic, item, folder, picked}: the choices, kept on this device
const SHOWN = 60;         // a folder's words shown as chips before "Show all"
const WAY_KEY = "convWay"; // "call" or "own": how the learner talks (prototype voice_call)
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };
const keep = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage off */ } };
const firstArabic = () => { try { return localStorage.getItem(VARIETY_KEY) || ""; } catch { return ""; } };
// The grammar ladder's points ticked off (prototype grammar_ladder): {point id: the day, "2026-12-16"}, on this device.
const DONE_KEY = "grammarDone";
const readDone = () => { try { const v = JSON.parse(localStorage.getItem(DONE_KEY) || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; } };
const keepDone = (v) => { try { localStorage.setItem(DONE_KEY, JSON.stringify(v)); } catch { /* storage off */ } };
const today = () => new Date().toISOString().slice(0, 10);

/** Fill `box` with the prompt builder for the language being learned. Returns a function that tidies up. */
export function convPromptPanel(box, lang) {
  // Prototypes (the owner, 2026-12-16): "grammar_ladder" adds a third choice, a drill of one grammar point, and the
  // points to focus on in any conversation; "live_helper" adds the helper that listens to the AI and suggests replies.
  // Without them the page is as before (a saved drill or focus is left out).
  const ladderOn = feature("grammar_ladder"), helperOn = feature("live_helper"), callOn = feature("voice_call");
  // "OPI" is the DLI's test: without Settings' tick "I'm a DLI student" that choice is called "Scenario based" (the
  // owner, 2026-12-18). The same practice either way.
  const dli = dliState((state.status && state.status.settings) || {}).student;
  const settled = (c) => {
    const s = settle(c, lang);
    return ladderOn ? s : { ...s, mode: s.mode === "grammar" ? "free" : s.mode, point: "", focus: [] };
  };
  const saved = read();
  let choice = settled({ variety: lang === "ar" ? firstArabic() : "", ...saved });
  let done = readDone();
  let folder = typeof saved.folder === "string" ? saved.folder : ""; // a Vocab folder's uid, "" = none
  let picked = Array.isArray(saved.picked) ? saved.picked.filter((x) => typeof x === "string") : null; // ticked words' texts; null = all
  let allShown = false;
  let folders = null;  // [{uid, name}] once fetched
  let words = [];      // the chosen folder's words
  let text = "";       // the prompt for the choices now: exactly what is copied
  let closed = false;
  let timer = 0;
  const explain = () => (UI_LANGUAGES[uiLanguage()] || UI_LANGUAGES.en).name;
  const save = () => keep({ ...choice, folder, picked });

  box.classList.add("cv", "cp");
  box.innerHTML = "";
  // The prompt itself: the choices as chips (tap one to change it), Copy prompt, and Copy and open.
  const promptPart = `<section class="cp-prompt" aria-label="Your prompt">
      <div class="cp-kicker" role="group" aria-label="Your choices" aria-live="polite"></div>
      <button type="button" class="primary cp-copy"><span class="cp-copy-ico" aria-hidden="true">${icon("copy", 20)}</span><span class="cp-copy-label">Copy prompt</span></button>
      <div class="cp-open"><span class="cp-open-label">Copy and open</span><div class="cp-sites"></div></div>
    </section>`;
  const backPart = `<section class="cp-back" aria-label="Words from your chat">
      <button type="button" class="cp-paste">${icon("import", 20)}<span>Paste words from your chat</span></button>
      <p class="cp-note">Say “save” and a word to keep it, and “finish” when you're done. Then type “export” in the chat, copy the list, and tap here.</p>
    </section>`;
  // With the live helper (prototype live_helper; the owner, 2026-12-17): a small picture of the set-up (the AI talking on
  // one device, Tamkeen listening on a phone or in a window beside it), then four numbered steps, the helper as a card.
  const SETUP = `<figure class="cp-setup" aria-hidden="true">
      <svg viewBox="0 0 320 132" focusable="false">
        <rect class="cp-sv" x="18" y="18" width="124" height="80" rx="9"/>
        <path class="cp-sv" d="M6 110h148M18 98 6 110M142 98l12 12"/>
        <circle class="cp-sv" cx="80" cy="58" r="15"/>
        <path class="cp-sv" d="M44 52v12M52 46v24M108 46v24M116 52v12"/>
        <path class="cp-sv cp-sv-wave" d="M162 48q7 10 0 20M174 40q12 18 0 36M186 32q17 26 0 52"/>
        <rect class="cp-sv" x="206" y="6" width="80" height="120" rx="13"/>
        <rect class="cp-sv" x="216" y="24" width="46" height="14" rx="7"/>
        <rect class="cp-sv" x="216" y="44" width="34" height="14" rx="7"/>
        <rect class="cp-sv cp-sv-teal" x="226" y="70" width="50" height="40" rx="9"/>
        <path class="cp-sv cp-sv-tealline" d="M234 83h34M234 96h22"/>
      </svg>
      <figcaption><span>Your AI talks, in voice mode</span><span>Tamkeen listens and suggests replies, on another device, or in a window beside it on a computer</span></figcaption>
    </figure>`;
  const page = h(`<div class="cp-page${helperOn ? " cp-guided" : ""}">${helperOn ? `
    <header class="cp-head">
      <h2 class="cp-title">Conversation</h2>
      <p class="cp-lead"><span>Talk with your AI in voice mode, with Tamkeen helping live.</span> <button type="button" class="linkish cp-how">How it works</button></p>
    </header>
    ${SETUP}
    <ol class="cp-flow">
      <li class="cp-step"><span class="cp-num" aria-hidden="true">1</span><div class="cp-stepbody"><h3>Pick your settings</h3><p class="cp-note">Tap one to change it.</p><div class="cp-step1"></div></div></li>
      <li class="cp-step"><span class="cp-num" aria-hidden="true">2</span><div class="cp-stepbody"><h3>Copy the prompt into your AI</h3><p class="cp-note">Paste it into a new chat and send it.</p>${promptPart}</div></li>
      <li class="cp-step"><span class="cp-num" aria-hidden="true">3</span><div class="cp-stepbody"><h3>Open the live helper and start listening</h3>
        <section class="cp-live cp-helpcard" aria-label="Live helper">
          <span class="cp-helpcard-ico" aria-hidden="true">${icon("sparkle", 24)}</span>
          <div class="cp-helpcard-text"><strong>Live helper</strong><p>It writes down what your AI says and suggests what to say next. Your AI must be on another device, or in a window beside it on a computer.</p></div>
          <button type="button" class="cp-helper">${icon("mic", 20)}<span>Open live helper</span></button>
        </section></div></li>
      <li class="cp-step"><span class="cp-num" aria-hidden="true">4</span><div class="cp-stepbody"><h3>Talk</h3><p class="cp-note">Switch on your AI's voice mode and talk. Say “help” when you're stuck.</p></div></li>
    </ol>
    ${backPart}` : `
    <header class="cp-head">
      <h2 class="cp-title">Conversation</h2>
      <p class="cp-lead"><span>Copy this, paste it into your AI, then talk to it in voice mode.</span> <button type="button" class="linkish cp-how">How it works</button></p>
    </header>
    ${promptPart}
    ${backPart}`}
    <section class="cp-choices">
      <div class="cp-field">
        <h3>What to practise</h3>
        <div class="cp-modes${ladderOn ? " cp-modes-3" : ""}" role="radiogroup" aria-label="What to practise">
          <button type="button" class="cp-mode" role="radio" data-mode="free"><strong>Free conversation</strong><span>Talk about anything, using words from one of your folders.</span></button>
          <button type="button" class="cp-mode" role="radio" data-mode="opi">${dli ? `<strong>OPI practice</strong><span>Interview questions and tasks, like the real test.</span>` : `<strong>Scenario based</strong><span>Role-play situations and interview questions.</span>`}</button>
          ${ladderOn ? `<button type="button" class="cp-mode" role="radio" data-mode="grammar"><strong>Practise a grammar point</strong><span>A short drill of one point, 5 to 10 minutes.</span></button>` : ""}
        </div>
      </div>
      <div class="cp-field">
        <h3>Level</h3>
        <div class="cp-chips cp-levels" role="radiogroup" aria-label="Level"></div>
        <p class="cp-note cp-level-about"></p>
      </div>
      <div class="cp-field cp-grammar" hidden>
        <h3>Grammar point</h3>
        <button type="button" class="cp-row cp-point">${icon("grammar", 20)}<span class="cp-row-text"><span class="cp-point-name"></span><small class="cp-point-level"></small></span><span class="cp-change">Change</span></button>
        <div class="cp-donebar"><p class="cp-note cp-done-note" aria-live="polite"></p><button type="button" class="linkish cp-done"></button></div>
      </div>
      <div class="cp-field cp-free">
        <h3>Words from</h3>
        <button type="button" class="cp-row cp-folder">${icon("folder", 20)}<span class="cp-row-text"><span class="cp-folder-name"></span><small class="cp-folder-count"></small></span><span class="cp-change">Change</span></button>
        <div class="cp-words" hidden>
          <div class="cp-wordbar"><p class="cp-note cp-words-note" aria-live="polite"></p><button type="button" class="linkish cp-all">Select all</button><button type="button" class="linkish cp-none">Clear</button></div>
          <div class="cp-chips cp-wordchips" role="group" aria-label="Words to use"></div>
          <button type="button" class="linkish cp-morewords" hidden></button>
        </div>
      </div>
      <div class="cp-field cp-free">
        <h3>Topic</h3>
        <div class="cp-chips cp-topics" role="radiogroup" aria-label="Topic"></div>
        <p class="cp-sub">Or a question to debate</p>
        <div class="cp-chips cp-opinions" role="radiogroup" aria-label="Or a question to debate"></div>
        <label class="cp-sub" for="cp-own">Your own topic or question</label>
        <input type="text" id="cp-own" class="cp-own" maxlength="120">
      </div>
      <div class="cp-field cp-opi">
        <h3>Interview or task</h3>
        <ul class="cp-items" role="radiogroup" aria-label="Interview or task"></ul>
      </div>
      <div class="cp-field cp-focus" hidden>
        <h3>Focus on this time</h3>
        <button type="button" class="cp-row cp-focusrow">${icon("target", 20)}<span class="cp-row-text"><span class="cp-focus-name"></span><small>Up to ${MAX_FOCUS} grammar points or speaking skills. The AI steers the talk so you need them.</small></span><span class="cp-change">Change</span></button>
      </div>
      <div class="cp-field cp-variety" hidden>
        <h3></h3>
        <div class="cp-chips cp-varieties" role="radiogroup"></div>
      </div>
    </section>
  </div>`);
  const $ = (s) => page.querySelector(s);
  box.append(page);
  if (helperOn) $(".cp-step1").append($(".cp-kicker")); // (step 1 shows the choices; step 2 copies them)
  if (callOn) twoWays();

  /** Two ways to talk (prototype voice_call): a call in Tamkeen, or the learner's own AI app, as before. */
  function twoWays() {
    const kicker = $(".cp-kicker"), home = kicker.parentNode, after = kicker.nextSibling;
    const ways = h(`<div class="segmented cp-way" role="radiogroup" aria-label="How to talk">
      <button type="button" class="seg-btn" role="radio" data-way="call">Talk in Tamkeen</button>
      <button type="button" class="seg-btn" role="radio" data-way="own">Use my own AI app</button></div>`);
    const part = h(`<section class="cp-call" aria-label="Talk in Tamkeen">
      <p class="cp-note">Talk out loud with an AI. Its words appear as it speaks.</p>
      <button type="button" class="primary cp-callgo">${icon("phone", 20)}<span>Start a call</span></button></section>`);
    const pick = (way, remember = true) => {
      page.dataset.way = way;
      for (const b of ways.children) { const on = b.dataset.way === way; b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on)); b.tabIndex = on ? 0 : -1; }
      if (way === "call") part.firstChild.nextSibling.after(kicker); else home.insertBefore(kicker, after);
      if (remember) try { localStorage.setItem(WAY_KEY, way); } catch { /* storage off */ }
    };
    for (const b of ways.children) b.onclick = () => pick(b.dataset.way);
    ways.onkeydown = (e) => {
      if (!e.key.startsWith("Arrow")) return;
      e.preventDefault();
      const other = [...ways.children].find((b) => !b.classList.contains("on"));
      pick(other.dataset.way);
      other.focus();
    };
    callStatus(); // (looked up now, so a tap can start the sound at once)
    part.querySelector(".cp-callgo").onclick = () => openVoiceCall({ ...helperFor(), useOwn: () => pick("own"), scene: sceneOf(choice, { lang, words: words.length, done }),
      words: choice.mode === "free" && folder ? { folder, picked } : null,
      prompt: buildPrompt({ ...choice, picked }, { lang, explain: explain(), words: choice.mode === "free" ? words : [], done, call: true, quiet: feature("call_script") }) });
    $(".cp-head").after(ways, $(".cp-lead"), part);   // the switch stays put when it is tapped
    let way = "call";
    try { way = localStorage.getItem(WAY_KEY) === "own" ? "own" : "call"; } catch { /* storage off */ }
    pick(way, false);
  }

  // ----- the prompt: what it is for, Copy, Open in (no text shown: the owner's decision 3, C) -----
  const copyBtn = $(".cp-copy"), copyIco = $(".cp-copy-ico"), copyLabel = $(".cp-copy-label");
  async function copy({ quiet = false } = {}) {
    if (!text) return false;
    if (!(await copyText(text))) { toast(t("That couldn't be copied here."), { error: true }); return false; }
    buzz("tick");
    copyIco.innerHTML = icon("check", 20);
    copyLabel.textContent = t("Copied");
    clearTimeout(timer);
    timer = setTimeout(() => { copyIco.innerHTML = icon("copy", 20); copyLabel.textContent = t("Copy prompt"); }, 2000);
    if (!quiet) toast(t("Prompt copied. Paste it into any AI chat."), { timeout: 2500 });
    return true;
  }
  copyBtn.onclick = () => copy();
  for (const site of AI_SITES) {
    const a = h(`<a class="btn cp-site" target="_blank" rel="noopener noreferrer"><span></span>${icon("link", 16)}</a>`);
    a.href = site.url;
    a.querySelector("span").textContent = site.name;
    a.title = t("Copy the prompt and open {0}", site.name);
    // (the link opens the provider's chat page as any link does; the prompt is copied on the same tap, to paste there)
    a.onclick = () => { copy({ quiet: true }).then((ok) => { if (ok) toast(t("Prompt copied. Paste it into {0} and talk.", site.name), { timeout: 4000 }); }); };
    $(".cp-sites").append(a);
  }
  $(".cp-how").onclick = howItWorks;
  $(".cp-back .cp-paste").onclick = pasteWords;
  /** What the live helper and a call need to know of the choices. */
  function helperFor() {
    return { lang, variety: choice.variety, level: choice.level, explain: explain(),
      topic: choice.mode === "free" ? choice.topic : "", focus: focusPoints().concat(choice.mode === "grammar" ? [drillPoint(choice, lang, done)] : []).filter(Boolean) };
  }
  if (helperOn) $(".cp-helper").onclick = () => openLiveHelper(helperFor());

  // ----- the choices -----
  for (const b of page.querySelectorAll(".cp-mode")) b.onclick = () => { choice = settled({ ...choice, mode: b.dataset.mode }); changed(); };
  for (const l of LEVELS) {
    const b = h(`<button type="button" class="cp-chip" role="radio"></button>`);
    b.dataset.level = l.id;
    b.textContent = t(l.name);
    b.onclick = () => { choice = settled({ ...choice, level: l.id }); changed(); };
    $(".cp-levels").append(b);
  }
  const own = $(".cp-own");
  own.placeholder = t("A topic, or a question such as “Should…?”");
  for (const [names, where] of [[TOPICS, ".cp-topics"], [OPINIONS, ".cp-opinions"]]) {
    for (const name of names) {
      const b = h(`<button type="button" class="cp-chip" role="radio"></button>`);
      b.dataset.topic = name;
      b.textContent = t(name);
      b.onclick = () => { own.value = ""; choice = settled({ ...choice, topic: name === "Just chat" ? "" : name }); changed(); };
      $(where).append(b);
    }
  }
  if (choice.topic && !TOPICS.includes(choice.topic) && !OPINIONS.includes(choice.topic)) own.value = choice.topic;
  let typing = 0;
  own.oninput = () => {
    clearTimeout(typing);
    typing = setTimeout(() => { choice = settled({ ...choice, topic: own.value }); changed(); }, 350);
  };
  $(".cp-folder").onclick = folderSheet;
  if (ladderOn) {
    $(".cp-point").onclick = pointSheet;
    $(".cp-focusrow").onclick = focusSheet;
    $(".cp-done").onclick = tickOff;
  }
  $(".cp-all").onclick = () => { picked = null; changed(); };
  $(".cp-none").onclick = () => { picked = []; changed(); };
  $(".cp-morewords").onclick = () => { allShown = true; paintWords(); };
  const varieties = lang === "ar" ? ARABIC_VARIETIES : lang === "es" ? SPANISH_VARIETIES : [];
  if (varieties.length) {
    const field = $(".cp-variety");
    field.hidden = false;
    field.querySelector("h3").textContent = lang === "ar" ? t("Dialect") : t("Variety");
    field.querySelector(".cp-varieties").setAttribute("aria-label", lang === "ar" ? t("Dialect") : t("Variety"));
    for (const v of varieties) {
      const b = h(`<button type="button" class="cp-chip" role="radio"></button>`);
      b.dataset.variety = v.id;
      b.textContent = t(v.name);
      b.onclick = () => { choice = settled({ ...choice, variety: v.id }); changed(); };
      field.querySelector(".cp-varieties").append(b);
    }
  }

  /** Every choice shows what is picked; the prompt is written again. */
  function paint() {
    const on = (b, yes) => { b.classList.toggle("on", yes); b.setAttribute("aria-checked", String(yes)); };
    for (const b of page.querySelectorAll(".cp-mode")) on(b, b.dataset.mode === choice.mode);
    for (const b of page.querySelectorAll(".cp-levels .cp-chip")) on(b, b.dataset.level === choice.level);
    for (const b of page.querySelectorAll(".cp-topics .cp-chip, .cp-opinions .cp-chip")) on(b, !own.value.trim() && (b.dataset.topic === (choice.topic || "Just chat")));
    for (const b of page.querySelectorAll(".cp-varieties .cp-chip")) on(b, b.dataset.variety === choice.variety);
    const info = levelInfo(choice.level);
    $(".cp-level-about").textContent = `${info.scale}: ${t(info.about)}`;
    for (const el of page.querySelectorAll(".cp-free")) el.hidden = choice.mode !== "free";
    for (const el of page.querySelectorAll(".cp-opi")) el.hidden = choice.mode !== "opi";
    $(".cp-grammar").hidden = choice.mode !== "grammar";
    $(".cp-focus").hidden = !ladderOn || choice.mode === "grammar";
    if (ladderOn) paintLadder();
    const f = folders && folders.find((x) => x.uid === folder);
    $(".cp-folder-name").textContent = f ? f.name : t("No folder: everyday words");
    $(".cp-folder-count").textContent = f ? t("{0} words", words.length) : "";
    paintWords();
    if (choice.mode === "opi") paintItems();
  }
  /** The chosen folder's words as chips: all of them in use (the AI picks up to MAX_WORDS at random), or the ticked ones. */
  function paintWords() {
    const box = $(".cp-words");
    box.hidden = !folder || !words.length;
    if (box.hidden) return;
    const texts = [...new Set(words.map((w) => w.text))];
    const all = picked === null, count = all ? texts.length : texts.filter((x) => picked.includes(x)).length;
    const note = all ? t("All {0} words.", texts.length) : t("{0} of {1} words chosen.", count, texts.length);
    $(".cp-words-note").textContent = count > MAX_WORDS ? `${note} ${t("The AI uses {0} of them at random.", MAX_WORDS)}` : note;
    $(".cp-all").hidden = all;
    $(".cp-none").hidden = count === 0;
    const chips = $(".cp-wordchips");
    chips.innerHTML = "";
    const shown = allShown ? texts : texts.slice(0, SHOWN);
    for (const w of shown) {
      const b = h(`<button type="button" class="cp-chip cp-word" translate="no"></button>`);
      b.textContent = w;
      b.lang = lang;
      const yes = all || picked.includes(w);
      b.classList.toggle("on", yes);
      b.setAttribute("aria-pressed", String(yes));
      b.onclick = () => {
        const now = picked === null ? texts.slice() : picked.slice();
        picked = now.includes(w) ? now.filter((x) => x !== w) : [...now, w];
        if (picked.length === texts.length) picked = null; // (every one ticked: the whole folder again)
        changed();
      };
      chips.append(b);
    }
    const more = $(".cp-morewords");
    more.hidden = allShown || texts.length <= SHOWN;
    more.textContent = t("Show all {0}", texts.length);
  }
  function paintItems() {
    const list = $(".cp-items");
    list.innerHTML = "";
    for (const id of opiItems(choice.level)) {
      const whole = id === INTERVIEW;
      const s = whole ? null : scenario(id);
      const li = h(`<li><button type="button" class="cp-row cp-item" role="radio"><span class="cp-row-text"><span></span><small></small></span><span class="cp-tick" aria-hidden="true"></span></button></li>`);
      li.querySelector(".cp-row-text span").textContent = whole ? t("The whole interview") : t(s.title);
      li.querySelector("small").textContent = whole
        ? t(opiForm(choice.level) === "2" ? "Every part in order, up to Level 2, with an estimated level at the end" : "Every part in order, up to Level 3, with an estimated level at the end")
        : s.title === TASKS[s.task].name ? "" : t(TASKS[s.task].name); // (no "An idea" under "An idea")
      const btn = li.querySelector("button"), yes = choice.item === id;
      btn.classList.toggle("on", yes);
      btn.setAttribute("aria-checked", String(yes));
      li.querySelector(".cp-tick").innerHTML = yes ? icon("check", 20) : "";
      btn.onclick = () => { choice = settled({ ...choice, item: id }); changed(); };
      list.append(li);
    }
  }
  /** The prompt for the choices now, on screen; Copy copies exactly this. */
  function write() {
    text = buildPrompt({ ...choice, picked }, { lang, explain: explain(), words: choice.mode === "free" ? words : [], done });
    const [mode, what, level] = summaryOf(choice, lang, done, dli);
    const typed = choice.mode === "free" && choice.topic && !TOPICS.includes(choice.topic) && !OPINIONS.includes(choice.topic);
    const topicShown = typed ? choice.topic : t(what);
    // (the language, or which kind of it where there is a choice: "Levantine", "Spain")
    const kind = varieties.find((v) => v.id === choice.variety);
    // (each choice a chip that takes you to where it is changed; the language itself is changed elsewhere, so it is plain)
    const goes = choice.mode === "opi" ? ".cp-opi" : choice.mode === "grammar" ? ".cp-grammar" : ".cp-topics";
    const bits = [[t(mode), ".cp-modes"], [topicShown, goes], [t(level), ".cp-levels"], kind ? [t(kind.name), ".cp-varieties"] : [t(langInfo(lang).name), ""]];
    const kicker = $(".cp-kicker");
    kicker.innerHTML = "";
    for (const [label, where] of bits) {
      if (!label) continue;
      const chip = where ? h(`<button type="button" class="cp-kick"><span></span>${icon("edit", 16)}</button>`) : h(`<span class="cp-kick cp-kick-fixed"><span></span></span>`);
      chip.firstChild.textContent = label;
      if (where) { chip.setAttribute("aria-label", t("Change: {0}", label)); chip.onclick = () => goTo(where); }
      kicker.append(chip);
    }
    copyBtn.disabled = !text;
  }
  function changed() { save(); paint(); write(); }
  /** A kicker chip's tap: to the choice it names, its picked button focused. */
  function goTo(sel) {
    const field = $(sel) && $(sel).closest(".cp-field");
    if (!field) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    field.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    const target = field.querySelector(".on, button, input");
    if (target) target.focus({ preventScroll: true });
  }

  // ----- the folder -----
  async function loadFolders() {
    if (folders) return folders;
    try { folders = sortFolders(await api(`/vocab/folders?language=${encodeURIComponent(lang)}`)) || []; } catch { folders = []; }
    return folders;
  }
  async function loadWords() {
    if (!folder) { words = []; return; }
    try {
      const list = await api(`/vocab?folder=${encodeURIComponent(folder)}`);
      words = (Array.isArray(list) ? list : []).filter((v) => !v.language || v.language === lang).map((v) => ({ text: v.text, meaning: v.meaning }));
    } catch { words = []; }
  }
  async function folderSheet() {
    const list = await loadFolders();
    if (closed) return;
    const m = openModal({ title: t("Words from") });
    const body = h(`<div class="cp-sheet"><p class="cp-note">Then pick the words to use, or keep them all: the AI works up to 20 of them into the conversation.</p><ul class="cp-items"></ul></div>`);
    const rows = [{ uid: "", name: t("No folder: everyday words") }, ...list];
    for (const f of rows) {
      const li = h(`<li><button type="button" class="cp-row cp-item"><span class="cp-row-text"><span></span></span><span class="cp-tick" aria-hidden="true"></span></button></li>`);
      li.querySelector(".cp-row-text span").textContent = f.name;
      if (f.uid === folder) { li.querySelector("button").classList.add("on"); li.querySelector(".cp-tick").innerHTML = icon("check", 20); }
      li.querySelector("button").onclick = async () => {
        m.close();
        if (f.uid !== folder) { picked = null; allShown = false; }
        folder = f.uid;
        await loadWords();
        if (!closed) changed();
      };
      body.querySelector("ul").append(li);
    }
    if (!list.length) body.querySelector(".cp-note").textContent = t("You have no folders yet. Make one on the Vocab page, or talk with everyday words.");
    m.body.append(body);
  }

  // ----- the grammar ladder (prototype grammar_ladder): the point to drill, ticking it off, the points to focus on -----
  const focusPoints = () => choice.focus.map((id) => pointOf(lang, choice.variety, id)).filter(Boolean);
  const groupName = (id) => (id === "skills" ? t("Fluent speaking") : t(levelInfo(id).name));
  function paintLadder() {
    const p = drillPoint(choice, lang, done);
    $(".cp-point-name").textContent = p ? p.title : t("No grammar points for this language yet");
    $(".cp-point-level").textContent = p ? groupName(p.level) : "";
    const isDone = !!(p && done[p.id]);
    $(".cp-done-note").textContent = isDone ? t("You ticked this off.") : t("Practised it? Tick it off and the next one comes up.");
    $(".cp-done").textContent = isDone ? t("Untick") : t("Tick it off");
    $(".cp-done").hidden = !p;
    const f = focusPoints();
    $(".cp-focus-name").textContent = f.length ? f.map((x) => x.title).join(" · ") : t("Nothing in particular");
  }
  function tickOff() {
    const p = drillPoint(choice, lang, done);
    if (!p) return;
    done = { ...done };
    if (done[p.id]) delete done[p.id];
    else {
      done[p.id] = today();
      buzz("tick");
      // (the next point comes up: the first not ticked off at this level, unless they picked one by hand)
      choice = settled({ ...choice, point: "" });
      const next = drillPoint(choice, lang, done);
      if (next && next.id !== p.id) toast(t("Ticked off. Next: {0}", next.title), { timeout: 3500 });
    }
    keepDone(done);
    changed();
  }
  /** The ladder in a sheet, grouped by level: `pick(point)` for one, or ticks for several (`many`). */
  function ladderSheet({ title, note, isOn, pick, many = false }) {
    const m = openModal({ title });
    const body = h(`<div class="cp-sheet"><p class="cp-note"></p></div>`);
    body.querySelector(".cp-note").textContent = note;
    const rows = [];
    for (const group of ladderOf(lang, choice.variety)) {
      const head = h(`<p class="cp-sub"></p>`);
      head.textContent = groupName(group.id);
      const ul = h(`<ul class="cp-items"></ul>`);
      for (const p of group.points) {
        const li = h(`<li><button type="button" class="cp-row cp-item"><span class="cp-row-text"><span></span><small></small></span><span class="cp-tick" aria-hidden="true"></span></button></li>`);
        const btn = li.querySelector("button");
        btn.setAttribute("role", many ? "checkbox" : "radio");
        li.querySelector(".cp-row-text span").textContent = p.title;
        li.querySelector("small").textContent = done[p.id] ? t("Ticked off") : "";
        const show = () => {
          const yes = isOn(p);
          btn.classList.toggle("on", yes);
          btn.setAttribute("aria-checked", String(yes));
          li.querySelector(".cp-tick").innerHTML = yes ? icon("check", 20) : "";
        };
        btn.onclick = () => { if (pick(p, m) !== false) for (const r of rows) r(); };
        rows.push(show);
        show();
        ul.append(li);
      }
      body.append(head, ul);
    }
    m.body.append(body);
    return m;
  }
  function pointSheet() {
    const now = drillPoint(choice, lang, done);
    ladderSheet({
      title: t("Grammar point"),
      note: t("The AI explains the point in a sentence, then asks you questions that need it."),
      isOn: (p) => !!now && p.id === now.id,
      pick: (p, m) => { m.close(); choice = settled({ ...choice, point: p.id }); changed(); return false; },
    });
  }
  function focusSheet() {
    const m = ladderSheet({
      title: t("Focus on this time"),
      note: t("Tick up to {0}. The AI steers the talk so that you need them, and corrects them first.", MAX_FOCUS),
      many: true,
      isOn: (p) => choice.focus.includes(p.id),
      pick: (p) => {
        const had = choice.focus.includes(p.id);
        if (!had && choice.focus.length >= MAX_FOCUS) { toast(t("Up to {0}. Untick one first.", MAX_FOCUS)); return false; }
        choice = settled({ ...choice, focus: had ? choice.focus.filter((x) => x !== p.id) : [...choice.focus, p.id] });
        changed();
        return true;
      },
    });
    const bar = h(`<div class="cp-sheetbar"><button type="button" class="linkish cp-clear">Clear</button><button type="button" class="primary cp-ok">Done</button></div>`);
    bar.querySelector(".cp-ok").onclick = () => m.close();
    bar.querySelector(".cp-clear").onclick = () => { choice = settled({ ...choice, focus: [] }); changed(); m.close(); };
    m.body.append(bar);
  }

  // ----- the words saved in the chat, back into Tamkeen: Add words' "Paste a list", looked over there -----
  /** The folder they go in: the one chosen for Free conversation, else "Conversation" (made the first time). */
  async function wordsFolder() {
    const list = await loadFolders();
    if (choice.mode === "free" && folder && list.some((f) => f.uid === folder)) return folder;
    const name = t("Conversation");
    const had = list.find((f) => f.name === name || f.name === "Conversation");
    if (had) return had.uid;
    try {
      const made = await api("/vocab/folders", { method: "POST", body: { name, language: lang } });
      folders = sortFolders([...list, made]);
      return made.uid;
    } catch { return ""; }
  }
  async function pasteWords() {
    const btn = $(".cp-back .cp-paste");
    if (btn.disabled) return;
    btn.disabled = true;
    try {
      const [paste, where, saved] = await Promise.all([chatClipboard(readClipboard), wordsFolder(), api("/vocab").catch(() => [])]);
      if (closed) return;
      openWordBuilder({
        mode: "paste", paste, folder: where, folders: folders || [],
        existing: () => (Array.isArray(saved) ? saved : []),
        onFolder: (f) => { if (folders && !folders.some((x) => x.uid === f.uid)) folders = sortFolders([...folders, f]); },
      });
      if (!paste) toast(t("Paste the AI's list into the box: it starts with TAMKEEN WORDS."), { timeout: 5000 });
    } finally { btn.disabled = false; }
  }

  function howItWorks() {
    const m = openModal({ title: t("How it works") });
    const body = h(`<div class="cp-sheet"><ol class="cp-steps">
      <li>Choose what to practise. The prompt changes with every choice.</li>
      <li>Tap Copy prompt, or open your AI straight away: the prompt is copied on the same tap.</li>
      <li>Paste it into a new chat and send it. Then switch on the AI's voice mode and talk.</li>
      <li>Say “help” when you're stuck, and “save” and a word to keep it.</li>
      <li>Say “finish” for a short spoken summary. Then type “export” in the chat, copy the word list, and tap Paste words from your chat.</li>
    </ol><p class="cp-note">Your words go only to the AI you choose, under its own terms. Tamkeen sends nothing.</p></div>`);
    m.body.append(body);
  }

  changed();
  (async () => {
    await loadFolders();
    if (folder && !folders.some((f) => f.uid === folder)) folder = "";
    await loadWords();
    if (!closed) changed();
  })();
  return () => { closed = true; clearTimeout(timer); clearTimeout(typing); box.classList.remove("cv", "cp"); };
}

