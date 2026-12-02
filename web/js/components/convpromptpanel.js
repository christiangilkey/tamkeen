// Content → Conversation as a prompt builder (prototype "converse_prompts"): one page, the live prompt at the top with
// Copy prompt and "Open in" ChatGPT, Claude or Gemini, and below it the few choices that rewrite it. The owner,
// 2026-12-01: "each decision the student makes changes a prompt, which the student can then copy from the top and then
// paste into their AI of choice ... a one-click button, which will open up their AI provider ... explain it in a very
// brief, unobtrusive, easy to understand, succinct kind of way ... the user should be able to see it and instantly know
// what to do." What the prompts say is in convprompt.js (pure, tested). Shared by the desktop app, the phones and the
// web app; "Open in" is an ordinary link to the provider's own chat page (a new tab, the system browser on the desktop
// app, the browser or the provider's app on a phone), after the prompt is copied.

import { api, buzz, h, readClipboard, toast } from "../app.js";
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
import { AI_SITES, ARABIC_VARIETIES, INTERVIEW, SPANISH_VARIETIES, TOPICS, buildPrompt, opiForm, opiItems, settle, summaryOf } from "../convprompt.js";

const KEY = "convPrompt"; // {mode, level, variety, topic, item, folder}: the choices, kept on this device
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };
const keep = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage off */ } };
const firstArabic = () => { try { return localStorage.getItem(VARIETY_KEY) || ""; } catch { return ""; } };

/** Fill `box` with the prompt builder for the language being learned. Returns a function that tidies up. */
export function convPromptPanel(box, lang) {
  const saved = read();
  let choice = settle({ variety: lang === "ar" ? firstArabic() : "", ...saved }, lang);
  let folder = typeof saved.folder === "string" ? saved.folder : ""; // a Vocab folder's uid, "" = none
  let folders = null;  // [{uid, name}] once fetched
  let words = [];      // the chosen folder's words
  let text = "";       // the prompt on screen: exactly what is copied
  let closed = false;
  let timer = 0;
  const explain = () => (UI_LANGUAGES[uiLanguage()] || UI_LANGUAGES.en).name;
  const save = () => keep({ ...choice, folder });

  box.classList.add("cv", "cp");
  box.innerHTML = "";
  const page = h(`<div class="cp-page">
    <header class="cp-head">
      <h2 class="cp-title">Conversation</h2>
      <p class="cp-lead"><span>Copy this, paste it into your AI, and talk.</span> <button type="button" class="linkish cp-how">How it works</button></p>
    </header>
    <section class="cp-prompt" aria-label="Your prompt">
      <p class="cp-kicker" aria-live="polite"></p>
      <div class="cp-text" translate="no" dir="ltr" lang="en" tabindex="0" aria-label="The prompt"></div>
      <button type="button" class="linkish cp-more" aria-expanded="false">Show the whole prompt</button>
      <button type="button" class="primary cp-copy"><span class="cp-copy-ico" aria-hidden="true">${icon("copy", 20)}</span><span class="cp-copy-label">Copy prompt</span></button>
      <div class="cp-open"><span class="cp-open-label">Copy and open</span><div class="cp-sites"></div></div>
    </section>
    <section class="cp-back" aria-label="Words from your chat">
      <button type="button" class="cp-paste">${icon("import", 20)}<span>Paste words from your chat</span></button>
      <p class="cp-note">In the chat, send “save” and a word to keep it, then “export”. Copy the AI's list and tap here.</p>
    </section>
    <section class="cp-choices">
      <div class="cp-field">
        <h3>What to practise</h3>
        <div class="cp-modes" role="radiogroup" aria-label="What to practise">
          <button type="button" class="cp-mode" role="radio" data-mode="free"><strong>Free conversation</strong><span>Talk about anything, using words from one of your folders.</span></button>
          <button type="button" class="cp-mode" role="radio" data-mode="opi"><strong>OPI practice</strong><span>Interview questions and tasks, like the real test.</span></button>
        </div>
      </div>
      <div class="cp-field">
        <h3>Level</h3>
        <div class="cp-chips cp-levels" role="radiogroup" aria-label="Level"></div>
        <p class="cp-note cp-level-about"></p>
      </div>
      <div class="cp-field cp-free">
        <h3>Words from</h3>
        <button type="button" class="cp-row cp-folder">${icon("folder", 20)}<span class="cp-row-text"><span class="cp-folder-name"></span><small class="cp-folder-count"></small></span><span class="cp-change">Change</span></button>
      </div>
      <div class="cp-field cp-free">
        <h3>Topic</h3>
        <div class="cp-chips cp-topics" role="radiogroup" aria-label="Topic"></div>
        <input type="text" class="cp-own" maxlength="120" aria-label="Your own topic">
      </div>
      <div class="cp-field cp-opi">
        <h3>Interview or task</h3>
        <ul class="cp-items" role="radiogroup" aria-label="Interview or task"></ul>
      </div>
      <div class="cp-field cp-variety" hidden>
        <h3></h3>
        <div class="cp-chips cp-varieties" role="radiogroup"></div>
      </div>
    </section>
  </div>`);
  const $ = (s) => page.querySelector(s);
  box.append(page);

  // ----- the prompt: kicker, text, Copy, Open in -----
  const more = $(".cp-more"), textEl = $(".cp-text");
  more.onclick = () => {
    const open = !textEl.classList.contains("open");
    textEl.classList.toggle("open", open);
    more.setAttribute("aria-expanded", String(open));
    more.textContent = open ? t("Show less") : t("Show the whole prompt");
  };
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
  $(".cp-paste").onclick = pasteWords;

  // ----- the choices -----
  for (const b of page.querySelectorAll(".cp-mode")) b.onclick = () => { choice = settle({ ...choice, mode: b.dataset.mode }, lang); changed(); };
  for (const l of LEVELS) {
    const b = h(`<button type="button" class="cp-chip" role="radio"></button>`);
    b.dataset.level = l.id;
    b.textContent = t(l.name);
    b.onclick = () => { choice = settle({ ...choice, level: l.id }, lang); changed(); };
    $(".cp-levels").append(b);
  }
  const own = $(".cp-own");
  own.placeholder = t("Or type your own topic…");
  for (const name of TOPICS) {
    const b = h(`<button type="button" class="cp-chip" role="radio"></button>`);
    b.dataset.topic = name;
    b.textContent = t(name);
    b.onclick = () => { own.value = ""; choice = settle({ ...choice, topic: name === "Just chat" ? "" : name }, lang); changed(); };
    $(".cp-topics").append(b);
  }
  if (choice.topic && !TOPICS.includes(choice.topic)) own.value = choice.topic;
  let typing = 0;
  own.oninput = () => {
    clearTimeout(typing);
    typing = setTimeout(() => { choice = settle({ ...choice, topic: own.value }, lang); changed(); }, 350);
  };
  $(".cp-folder").onclick = folderSheet;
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
      b.onclick = () => { choice = settle({ ...choice, variety: v.id }, lang); changed(); };
      field.querySelector(".cp-varieties").append(b);
    }
  }

  /** Every choice shows what is picked; the prompt is written again. */
  function paint() {
    const on = (b, yes) => { b.classList.toggle("on", yes); b.setAttribute("aria-checked", String(yes)); };
    for (const b of page.querySelectorAll(".cp-mode")) on(b, b.dataset.mode === choice.mode);
    for (const b of page.querySelectorAll(".cp-levels .cp-chip")) on(b, b.dataset.level === choice.level);
    for (const b of page.querySelectorAll(".cp-topics .cp-chip")) on(b, !own.value.trim() && (b.dataset.topic === (choice.topic || "Just chat")));
    for (const b of page.querySelectorAll(".cp-varieties .cp-chip")) on(b, b.dataset.variety === choice.variety);
    const info = levelInfo(choice.level);
    $(".cp-level-about").textContent = `${info.scale}: ${t(info.about)}`;
    for (const el of page.querySelectorAll(".cp-free")) el.hidden = choice.mode !== "free";
    for (const el of page.querySelectorAll(".cp-opi")) el.hidden = choice.mode !== "opi";
    const f = folders && folders.find((x) => x.uid === folder);
    $(".cp-folder-name").textContent = f ? f.name : t("No folder: everyday words");
    $(".cp-folder-count").textContent = f ? t("{0} words, up to 15 in each prompt", words.length) : "";
    if (choice.mode === "opi") paintItems();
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
      btn.onclick = () => { choice = settle({ ...choice, item: id }, lang); changed(); };
      list.append(li);
    }
  }
  /** The prompt for the choices now, on screen; Copy copies exactly this. */
  function write() {
    text = buildPrompt(choice, { lang, explain: explain(), words: choice.mode === "free" ? words : [] });
    textEl.textContent = text;
    const [mode, what, level] = summaryOf(choice, lang);
    const topicShown = choice.mode === "free" && choice.topic && !TOPICS.includes(choice.topic) ? choice.topic : t(what);
    // (the language, or which kind of it where there is a choice: "Levantine", "Spain")
    const kind = varieties.find((v) => v.id === choice.variety);
    $(".cp-kicker").textContent = [t(mode), topicShown, t(level), kind ? t(kind.name) : t(langInfo(lang).name)].join(" · ");
    copyBtn.disabled = !text;
  }
  function changed() { save(); paint(); write(); }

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
    const body = h(`<div class="cp-sheet"><p class="cp-note">The AI works up to 15 of the folder's words into the conversation.</p><ul class="cp-items"></ul></div>`);
    const rows = [{ uid: "", name: t("No folder: everyday words") }, ...list];
    for (const f of rows) {
      const li = h(`<li><button type="button" class="cp-row cp-item"><span class="cp-row-text"><span></span></span><span class="cp-tick" aria-hidden="true"></span></button></li>`);
      li.querySelector(".cp-row-text span").textContent = f.name;
      if (f.uid === folder) { li.querySelector("button").classList.add("on"); li.querySelector(".cp-tick").innerHTML = icon("check", 20); }
      li.querySelector("button").onclick = async () => {
        m.close();
        folder = f.uid;
        await loadWords();
        if (!closed) changed();
      };
      body.querySelector("ul").append(li);
    }
    if (!list.length) body.querySelector(".cp-note").textContent = t("You have no folders yet. Make one on the Vocab page, or talk with everyday words.");
    m.body.append(body);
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
    const btn = $(".cp-paste");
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
      <li>Paste it into the AI's chat and send it. Then talk, by typing or speaking.</li>
      <li>Stuck? Send “?” for a hint. Send “end” for your feedback.</li>
      <li>To keep a word, send “save” and the word. Send “export” for the list, copy it, and tap Paste words from your chat.</li>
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

