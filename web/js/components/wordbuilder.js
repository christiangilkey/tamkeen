// "Add words": the Vocab page's card builder (its "Add words" button and ⋯ menu). Every version has it.
//
// One card or many at once, typed one by one, pasted as a list, or scanned from a photo (components/wordscan.js:
// the photo's text in a box like the paste box, made into rows exactly as a pasted list), with as much or as little done for
// the learner as they like: for each part of the cards ("For these cards") the app fills it in, leaves
// it out, or the learner types it. Whatever the learner typed is never replaced (addwords.js).
//   - Meanings: the learner's lookup setting (Settings → Word definitions): the built-in dictionary,
//     the AI, or the dictionary first and the AI for the words it hasn't got.
//   - Example sentences and their translations: the learner's AI (one request for many words); with no AI,
//     or Free chosen in Settings → Word definitions (helpersource.js aiMakes), a real sentence from Tatoeba
//     or Wiktionary with its English translation (examples.js, downloaded once).
//   - Never a mnemonic: Memorization notes are only what the learner types (the owner, 2026-11-30: "it auto filled the
//     mnemonic, that should never happen"). A mnemonic is made later on the card, with its Mnemonic tile and Use.
//   - Audio: the card voice chosen in Settings → Card voices (made and kept now with Azure; the
//     computer makes it with "My computer"; the device's voice says it live), or the learner's own
//     recording or sound file for each card (cardaudio.js), kept with the card like a voice.
// A card can be a phrase ("por favor", "إن شاء الله", addwords.js entryKind): its meaning is the dictionary's entry
// for the whole phrase, else the AI's for it as one unit, else (no AI) word by word, marked so; a phrase that is
// a sentence already is its own example.
// "Fill in" does the automatic parts now, so they can be looked over (and changed) before adding;
// "Add N cards" does whatever is left, saves them all (POST /vocab/batch), keeps their audio and closes.
//
// Looks: plain solid surfaces, one centred column; on a phone a full-height sheet, on a computer a
// centred box (app.css "Add words").

import { api, esc, h, platform, savePicture, saveRecording, saveSettings, showMenu, state, toast } from "../app.js";
import { icon } from "../icons.js";
import { t } from "../i18n.js";
import { langAttrs, langInfo, studyLanguage } from "../languages.js";
import { askName, openModal } from "./modal.js";
import { confirmBox } from "./settingsui.js";
import { AI_CHUNK, MAX_ROWS, addable, bareText, batchPrompt, cardFor, cardOf, chunks, cleanChoices, coreText, duplicates, edited, entryKind,
         filled, fillIn, firstSense, folderNames, fromMeaning, hasValue, isList, needs, needsAny, parseList, pool, readBatch,
         readReverse, reversePrompt, typed, usableSense, wordByWord, wordKey, wordsIn, SCRIPTS, applyKinds, bareLine, lineLanguage,
         listKinds } from "../addwords.js";
import { toEnglish, translationsFor } from "../voiceask.js";
import { picturesOn, shrinkPicture } from "./cardpic.js";
import { cleanMeta, pictureMeta } from "../cardpicture.js";
import { commonWords } from "../commonwords.js";
import { askListLanguage, chooseWords } from "./wordchoice.js";
import { NO_EXAMPLES, examplesOf, freeExample } from "../examples.js";
import { librarySentence } from "../review/sentencefind.js";
import { varietyOf } from "../review/mnemonic.js";
import { learnsOwn } from "../review/ownmnemonic.js";
import { learnFromNote } from "../review/cardtools.js";
import { sortFolders } from "../review/vocabedit.js";
import { askAi, definerConfig, noAi } from "../define-service.js";
import { aiMakes, chosenSource } from "../helpersource.js";
import { pickedCountry } from "../youtube-home.js";
import { PROVIDERS, definerModeOf } from "../definer.js";
import { feature } from "../prototype.js";
import { chatList } from "../chatwords.js";
import { NO_MEANINGS, dictionaryDefine, downloadMeanings, installedMeanings, meaningsStatus } from "../meanings.js";
import { azureReady, voiceChars, voiceMode } from "../cardvoice.js";
import { chosenDialect, voiceMaker } from "../voiceplay.js";
import { MAX_SECONDS, canRecord, cardAudio, partFrom, previewBlob, seconds, startRecording } from "../cardaudio.js";
import { scanPanel } from "./wordscan.js";
import { offerFix } from "./fixit.js";
import { notesMic } from "./notesmic.js";
import { otherSound, settleVoiceTyping } from "../micturn.js";
import { stopSaying } from "../saytext.js";
import { appSound } from "../appvolume.js";
import { aiSenses, dictionarySenses, distinctSenses, plainMeaning } from "../senses.js";
import { chooseSenses } from "./sensechoice.js";

const CHOICES_KEY = "tk_addwords";  // this device's choices for "For these cards"
const settings = () => (state.status && state.status.settings) || {};
const lsGet = () => { try { return JSON.parse(localStorage.getItem(CHOICES_KEY) || "{}"); } catch { return {}; } };
const lsSet = (v) => { try { localStorage.setItem(CHOICES_KEY, JSON.stringify(v)); } catch { /* storage off */ } };

// A key the AI refused (prototype "key_fallback", the owner 2026-11-18: "If my key is rejected don't give me a warning
// just generate it without the key"). Until the learner changes the key, Add words fills cards in as with No AI,
// and says so once in a popup that can switch to No AI for good. Kept while the app is open, not saved.
let refusedKey = "";
let refusedTold = "";
const refusedHere = (key) => !!key && key === refusedKey && feature("key_fallback");

/** The popup: the key was refused, the cards were made without it; "Use without a key" turns AI off (No AI). */
function keyRefusedPopup(provider) {
  if (refusedTold === refusedKey) return;
  refusedTold = refusedKey;
  const name = (PROVIDERS[provider] && PROVIDERS[provider].label) || "The AI";
  const m = openModal({ title: t("Your AI key was refused") });
  const p = h(`<p class="muted confirm-text"></p>`);
  p.textContent = t("{0} refused your API key, so these cards were filled in without AI: meanings from the built-in dictionary, and real example sentences. The key has most likely expired. You can get a new one in Settings → Word definitions, or carry on without a key.", name);
  const row = h(`<div class="confirm-buttons"><button type="button" class="ghost"></button><button type="button" class="primary"></button></div>`);
  row.firstElementChild.textContent = t("Keep my key");
  row.lastElementChild.textContent = t("Use without a key");
  row.firstElementChild.onclick = () => m.close();
  row.lastElementChild.onclick = async () => {
    m.close();
    try {
      await saveSettings({ definer_mode: "dictionary" });
      toast(t("AI is off. Turn it back on in Settings → Word definitions."));
    } catch (e) { toast(e.message || String(e), { error: true }); }
  };
  m.body.append(p, row);
  row.lastElementChild.focus();
}

// The AI couldn't be used for a reason Add words can't get round by itself (prototype "no_ai_continue", the owner
// 2026-12-08: "there should be a button to ask me to continue with our other non ai source instead so I can continue
// making cards"): no connection to the provider (a network that blocks it), no credit, the provider down or busy. Each
// card it failed for says why and offers "Continue without AI": those cards are filled in from the built-in dictionary
// and real example sentences, and so is every card after them until Add words is closed. "Always do this" (kept on
// this device, since it is usually this device's connection) does it at once next time, with a short message.
// (A refused key already goes on without AI by itself: key_fallback above.)
const ALWAYS_FREE_KEY = "tk_ai_fallback";
const alwaysFree = () => { try { return localStorage.getItem(ALWAYS_FREE_KEY) === "1"; } catch { return false; } };
const setAlwaysFree = (on) => { try { if (on) localStorage.setItem(ALWAYS_FREE_KEY, "1"); else localStorage.removeItem(ALWAYS_FREE_KEY); } catch { /* storage off */ } };

const AI_SETTINGS = "#/settings?s=words&show=key";
const MODE_SETTINGS = "#/settings?s=words&show=mode";
// Who makes example sentences, Free or AI (Settings → Word definitions, components/freehelpers.js).
const SOURCE_SETTINGS = { sentence: "#/settings?s=words&show=sentencesource" };
const AZURE_SETTINGS = "#/settings?s=voices&show=azurekey";

/** The words for each choice (the segmented buttons). */
const OPTIONS = {
  meaning: { label: "Meaning", items: [["auto", "Fill in for me"], ["type", "I'll type it"]] },
  sentence: { label: "Example sentence", items: [["auto", "Write one for me"], ["none", "No sentence"], ["type", "I'll type it"]] },
  audio: { label: "Audio", items: [["auto", "Make it for me"], ["none", "No audio"], ["own", "I'll add my own"]] },
};

const clean = (s) => String(s ?? "").replace(/[⟦⟧]/g, "");

// (The small box asking for a new folder's name is modal.js askName, shared with the Vocab page.)

/**
 * Open the builder. `existing()` gives the saved words (to find repeats), `folders` the folders
 * ([{uid, name}]), `folder` the one open on the Vocab page (its cards go there unless another is
 * chosen). `onFolder(folder)` hears of a folder made here; `onAdded(cards)` gets the cards once added.
 * `mode` is the way in it opens on: "one" (one by one), "paste" or "scan" (the ⋯ menu's "Scan words").
 * `start` is cards to begin with ([{text, meaning, notes}]), and `addNow` adds them straight away, filling in the
 * rest as Add does (Vocab's "Ask by voice", components/voiceask.js): it closes by itself once they are in, and
 * stays open when one needs a look (a word already saved, a red note).
 * `paste` is text to start "Paste a list" with, looked over before anything is added (the words saved in an AI chat,
 * prototype converse_prompts: the prompt builder's and the ⋯ menu's "Paste words from your chat").
 */
export function openWordBuilder({ existing = () => [], folders = [], folder = "", onFolder = () => {}, onAdded = () => {}, mode: startMode = "one",
  start = null, addNow = false, paste = "" } = {}) {
  const lang = studyLanguage();
  const info = langInfo(lang);
  const choices = cleanChoices(lsGet());
  if (folder) choices.folder = folder;
  let folderList = [...folders];
  if (choices.folder && !folderList.some((f) => f.uid === choices.folder)) choices.folder = "";

  const rows = [];
  let nextKey = 1;
  let mode = "one";
  let busy = false;      // filling in or adding
  let warned = false;    // the first "Add" found cards that need a look
  let done = false;      // added: nothing left to lose
  let recording = null;  // {row, which, ctl} while the microphone is listening
  let dict = null;       // this language's built-in dictionary here (meaningsStatus), once known
  let player = null;     // the <audio> playing a part

  const sheet = openModal({ title: "Add words", wide: true, beforeClose, onClose: cleanUp });
  const box = sheet.el.querySelector(".modal-box");
  box.classList.add("cb-box");
  sheet.el.classList.add("cb-back");

  const body = h(`<div class="cb">
    <div class="segmented cb-modes" role="tablist" aria-label="How to enter the words">
      <button type="button" class="seg-btn on" role="tab" aria-selected="true" data-mode="one">${icon("edit", 16)} One by one</button>
      <button type="button" class="seg-btn" role="tab" aria-selected="false" data-mode="paste">${icon("list", 16)} Paste a list</button>
      <button type="button" class="seg-btn" role="tab" aria-selected="false" data-mode="scan">${icon("camera", 16)} Scan</button>
    </div>
    <div class="cb-scan-wrap" hidden></div>
    <div class="cb-one">
      <div class="cb-rows"></div>
      <button type="button" class="ghost cb-another">${icon("plus", 18)} Another word</button>
      <p class="small muted cb-limit" hidden>At most 100 cards can be added at a time.</p>
    </div>
    <div class="cb-paste" hidden>
      <textarea class="cb-paste-box" rows="7" dir="auto" spellcheck="false" aria-label="Your list, one card per line"></textarea>
      <p class="small muted cb-paste-help">One card per line: a word or a phrase. After it you can add its meaning with a dash, an equals sign or a semicolon (<span translate="no">word – meaning</span>), or paste columns from a spreadsheet: word, meaning, sentence, translation.</p>
      <div class="cb-preview" aria-live="polite"></div>
      <p class="small muted cb-mf-paste" hidden>A line with only a meaning (<span translate="no">= library</span>) makes a card whose word Tamkeen finds for you.</p>
      <p class="small muted cb-lk-paste" hidden></p>
      <p class="small muted cb-paste-wait">Nothing is added until you press the button: fix the list here first if you need to. The choices under "For these cards" are used for every card in it.</p>
      <div class="cb-paste-go"><button type="button" class="primary cb-use" disabled>Use these</button></div>
    </div>
    <section class="cb-for" aria-label="For these cards">
      <h3>For these cards</h3>
      <div class="cb-opts"></div>
    </section>
  </div>`);
  sheet.body.append(body);
  const foot = h(`<div class="cb-foot">
    <p class="cb-foot-note small" aria-live="polite" hidden></p>
    <div class="cb-foot-buttons">
      <button type="button" class="cb-fill" title="Fill in the meanings and sentences now, to look them over before adding">${icon("sparkle", 18)} Fill in</button>
      <button type="button" class="primary cb-add" disabled>Add cards</button>
    </div>
  </div>`);
  box.append(foot);
  const $ = (s) => box.querySelector(s);
  const rowsEl = $(".cb-rows");

  // ---------------------------------------------------------------- the choices

  let skipAi = false;  // "Continue without AI" was pressed (or done by itself): no AI until Add words closes
  const aiReady = () => !noAi() && !!definerConfig().key && !refusedHere(definerConfig().key) && !skipAi;
  // Example sentences: the AI's only when it can be used and the learner hasn't chosen Free
  // (helpersource.js aiMakes). The meaning lookup keeps to aiReady and the lookup setting.
  const makes = (kind) => aiMakes(settings(), kind, aiReady());
  /** Chose Free although the AI could make them: the note then has the way to that choice. */
  const freeChosen = (kind) => aiReady() && chosenSource(settings(), kind) === "free";
  const lookupMode = () => definerModeOf(settings());
  const usesDictionary = () => lookupMode() !== "ai" || !aiReady();

  function drawOptions() {
    const box = $(".cb-opts");
    box.innerHTML = "";
    for (const [key, opt] of Object.entries(OPTIONS)) {
      const row = h(`<div class="cb-opt" data-opt="${key}">
        <span class="cb-opt-name"></span>
        <div class="cb-seg" role="radiogroup"></div>
        <p class="cb-note small muted" hidden></p>
      </div>`);
      row.querySelector(".cb-opt-name").textContent = opt.label;
      row.querySelector(".cb-seg").setAttribute("aria-label", opt.label);
      for (const [value, label] of opt.items) {
        const b = h(`<button type="button" role="radio"></button>`);
        b.textContent = label;
        b.dataset.value = value;
        b.onclick = () => { if (!b.disabled) choose(key, value); };
        row.querySelector(".cb-seg").append(b);
      }
      box.append(row);
    }
    const f = h(`<div class="cb-opt" data-opt="folder">
      <label class="cb-opt-name" for="cb-folder">Folder</label>
      <select id="cb-folder" class="cb-folder"></select>
      <p class="cb-note small muted" hidden></p>
    </div>`);
    box.append(f);
    f.querySelector("select").onchange = async (e) => {
      if (e.target.value === "+new") {
        const name = await askName("New folder", "Name for the new folder");
        if (name) {
          try {
            const made = await api("/vocab/folders", { method: "POST", body: { name } });
            folderList = sortFolders([...folderList, made]);
            onFolder(made);
            choices.folder = made.uid;
          } catch (err) { toast(err.message, { error: true }); }
        }
        paintOptions();
        remember();
        return;
      }
      choices.folder = e.target.value;
      remember();
    };
    paintOptions();
  }

  function paintOptions() {
    for (const key of Object.keys(OPTIONS)) {
      const row = $(`.cb-opt[data-opt="${key}"]`);
      for (const b of row.querySelectorAll("button")) {
        const on = b.dataset.value === choices[key];
        b.classList.toggle("on", on);
        b.setAttribute("aria-checked", String(on));
      }
      note(row, key);
    }
    const select = $(".cb-folder");
    select.innerHTML = "";
    select.append(new Option(t("New folder…"), "+new"));  // (at the top, as in every folder list)
    select.append(new Option(t("No folder"), ""));
    for (const f of folderList) select.append(new Option(f.name, f.uid));
    select.value = choices.folder || "";
    for (const r of rows) paintRow(r);
    countUp();
  }

  /** The one line under a choice: where its parts come from, or what is missing and where to set it up. */
  function note(row, key) {
    const p = row.querySelector(".cb-note");
    let html = "";
    if (key === "meaning" && choices.meaning === "auto") {
      const missing = dict && dict.needed && !dict.installed && usesDictionary();
      if (missing) {
        const mb = Math.max(1, Math.round((dict.bytes || 0) / 1e6));
        html = `The built-in ${esc(info.name)} dictionary isn't on this device yet. <button type="button" class="link cb-getdict">${
          dict.bytes ? `Download it (${mb} MB)` : "Download it"}</button>`;
      } else if (skipAi) {
        html = `From the built-in dictionary for now: the AI couldn't be used. <button type="button" class="link cb-useai">Try the AI again</button>${
          alwaysFree() ? ` · <button type="button" class="link cb-askfirst">Ask me first next time</button>` : ""}`;
      } else if (!aiReady()) {
        html = noAi() ? "From the built-in dictionary (AI is off)."
          : `From the built-in dictionary. <a href="${AI_SETTINGS}" class="cb-go">Set up AI</a> for the words it doesn't have.`;
      } else if (lookupMode() === "dictionary_first") html = "From the built-in dictionary, and AI for the words it doesn't have.";
      else html = "Filled in by your AI.";
    } else if (key === "sentence") {
      // With no AI: real sentences people wrote (Tatoeba, Wiktionary), downloaded once.
      if (!makes("sentence") && choices.sentence === "auto") {
        // (chose Free in Settings: the way back to that choice; AI off: to AI's mode; no key: to setting one up)
        html = skipAi ? "A real sentence that uses the word, from Tatoeba or Wiktionary, with its English translation (no AI for now)."
          : freeChosen("sentence") ? `A real sentence that uses the word, from Tatoeba or Wiktionary, with its English translation. <a href="${SOURCE_SETTINGS.sentence}" class="cb-go">AI can write them instead</a>`
          : noAi() ? `A real sentence that uses the word, from Tatoeba or Wiktionary, with its English translation. <a href="${MODE_SETTINGS}" class="cb-go">AI can write them instead</a>`
          : `A real sentence that uses the word, from Tatoeba or Wiktionary, with its English translation. <a href="${AI_SETTINGS}" class="cb-go">Set up AI</a> to have them written for you.`;
      } else if (choices.sentence === "auto") html = "A short sentence that uses the word the way a native speaker would, with its translation.";
    } else if (key === "audio") {
      const s = settings();
      if (choices.audio === "auto") {
        if (azureReady(s)) {
          // (A sentence still to be written counts as a usual one, about 60 characters.)
          const chars = rows.filter((r) => hasValue(typed(r.text)) && !r.audio.word)
            .reduce((n, r) => n + voiceChars({ text: r.text, sentence: choices.sentence === "none" ? "" : r.sentence.value })
              + (choices.sentence === "auto" && !hasValue(r.sentence) ? 60 : 0), 0);
          html = chars ? `Azure makes each card's voice when you add them: about ${chars} characters of your allowance.`
            : "Azure makes each card's voice when you add them.";
        } else if (voiceMode(s) === "computer") {
          html = platform === "desktop" ? "This computer makes each card's voice, with the voices downloaded in Settings."
            : "The Tamkeen desktop app on your computer makes each card's voice the next time it syncs. Until then this device's voice reads them.";
        } else {
          html = `This device's voice reads them. Azure gives the most natural voice: <a href="${AZURE_SETTINGS}" class="cb-go">set it up</a>.`;
        }
      } else if (choices.audio === "own") {
        html = canRecord() ? "Record each card, or choose a sound file, under Audio on the card." : "Choose a sound file for each card, under Audio on the card.";
      } else html = "Nothing is kept now. When you play a card, the voice in Settings → Card voices reads it.";
    }
    p.innerHTML = html;
    p.hidden = !html;
    const get = p.querySelector(".cb-getdict");
    if (get) {
      get.onclick = async () => {
        get.disabled = true;
        get.textContent = t("Downloading…");
        try {
          await downloadMeanings(lang);
          dict = await meaningsStatus(lang).catch(() => null);
          toast(t("The dictionary is on this device now."));
        } catch (err) { toast(err.message || String(err), { error: true }); }
        paintOptions();
      };
    }
    const useAi = p.querySelector(".cb-useai");
    if (useAi) useAi.onclick = () => { skipAi = false; paintOptions(); toast(t("The AI fills in the next cards again.")); };
    const askFirst = p.querySelector(".cb-askfirst");
    if (askFirst) askFirst.onclick = () => { setAlwaysFree(false); paintOptions(); toast(t("Next time Add words asks before going on without AI.")); };
    // Going to Settings closes the builder (asking first when something typed would be lost).
    for (const a of p.querySelectorAll("a.cb-go")) {
      a.onclick = async (e) => {
        e.preventDefault();
        if (!(await beforeClose())) return;
        done = true;
        sheet.close();
        location.hash = a.getAttribute("href");
      };
    }
  }

  function choose(key, value) {
    if (choices[key] === value) return;
    choices[key] = value;
    remember();
    paintOptions();
  }
  const remember = () => lsSet(choices);

  // ---------------------------------------------------------------- the cards

  function newRow(card = {}, open = false) {
    const row = {
      key: nextKey++,
      text: String(card.text || ""),
      meaning: typed(card.meaning || ""),
      sentence: typed(card.sentence || ""),
      translation: typed(card.translation || ""),
      notes: String(card.notes || ""),
      memo: typed(card.memo || ""),
      audio: { word: null, sentence: null },
      picture: null,     // the learner's own picture for the card ({blob, url}, made small), kept on it once added (prototype add_word_picture)
      open,
      anyway: false,
      status: null,  // {kind: "busy" | "error" | "ok", text}
      audioNote: null,
      fillNotes: {},     // {meaning, memo}: a line about what Fill in put there (a phrase's meaning word by word…)
      senses: null,      // the word's meanings that really differ (senses.js), when Fill in found several ("Which meaning?")
      senseChosen: false, // the learner has chosen among them
      kind: "word",      // "word", "phrase" or "sentence" (addwords.js entryKind), worked out when filling in
      meaningPos: "",    // the dictionary entry's part of speech ("intj"…), for which keywords fit the meaning
      meaningFrom: "",   // "entry" (the dictionary's for the whole card), "words" (word by word), "ai"
      el: null,
    };
    row.el = rowElement(row);
    return row;
  }

  function rowElement(row) {
    const study = langAttrs(lang);
    // Which is which, at a glance (the owner, 2026-11-29: "it's not obvious enough that the [target-language word] goes
    // on the top one and that the English [meaning] goes in the second one ... and I also want them to know that they
    // can enter in either one"; his pick, A): the language learned's name over the big word field, the learner's own
    // over the meaning field, which is always shown under it, and between them a two-way mark (either one first:
    // the word is found from its meaning, addwords.fromMeaning).
    const el = h(`<div class="cb-row">
      <div class="cb-tag cb-tag-word"><b></b><span></span></div>
      <div class="cb-head">
        <span class="cb-num" aria-hidden="true"></span>
        <textarea class="cb-word ar" rows="1" ${study} autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" maxlength="200"></textarea>
        <button type="button" class="ghost icon cb-open" aria-expanded="false">${icon("chevron", 18)}</button>
        <button type="button" class="ghost icon cb-del">${icon("trash", 18)}</button>
      </div>
      <div class="cb-pair">
        <div class="cb-join" aria-hidden="true">${icon("swap", 16)}<span></span></div>
        <label class="cb-field" data-f="meaning"><span class="cb-label cb-tag"></span>
          <span class="cb-in"><textarea class="cb-meaning" rows="1" dir="auto" autocomplete="off" maxlength="500"></textarea><i class="cb-auto" aria-hidden="true">auto</i></span></label>
      </div>
      <div class="cb-body">
        <label class="cb-field cb-sent" data-f="sentence"><span class="cb-label">Example sentence</span>
          <span class="cb-in"><textarea class="cb-sentence ar" rows="1" ${study} maxlength="1000"></textarea><i class="cb-auto" aria-hidden="true">auto</i></span></label>
        <label class="cb-field cb-sent" data-f="translation"><span class="cb-label">Sentence translation</span>
          <span class="cb-in"><textarea class="cb-translation" rows="1" dir="auto" maxlength="1000"></textarea><i class="cb-auto" aria-hidden="true">auto</i></span></label>
        <label class="cb-field" data-f="notes"><span class="cb-label">Notes</span>
          <span class="cb-in">${feature("notes_mic") // (a box that grows, so that what is spoken can be read)
      ? `<textarea class="cb-notes" rows="1" dir="auto" autocomplete="off" maxlength="2000" placeholder="Optional: grammar, usage, where you heard it"></textarea>`
      : `<input type="text" class="cb-notes" dir="auto" autocomplete="off" maxlength="2000" placeholder="Optional: grammar, usage, where you heard it">`}</span></label>
        <label class="cb-field" data-f="memo"><span class="cb-label">Memorization notes</span>
          <span class="cb-in"><textarea class="cb-memo" rows="1" dir="auto" maxlength="2000"></textarea><i class="cb-auto" aria-hidden="true">auto</i></span></label>
        <div class="cb-field cb-audio-field"><span class="cb-label">Audio</span><div class="cb-audio"></div></div>
        <div class="cb-field cb-pic-field" hidden><span class="cb-label">Picture</span><div class="cb-pic"></div></div>
      </div>
      <div class="cb-status" hidden></div>
    </div>`);
    const word = el.querySelector(".cb-word");
    word.placeholder = info.wordOrPhrase || info.word;  // (in the language being learned: "palabra o frase")
    word.setAttribute("aria-label", t("Word or phrase"));
    const own = t(definerConfig().language || "English");
    el.querySelector(".cb-tag-word b").textContent = t(info.name);
    el.querySelector(".cb-tag-word span").textContent = t("the word or phrase");
    el.querySelector(".cb-pair .cb-label").textContent = t("{0} · its meaning", own);
    const join = el.querySelector(".cb-join");
    if (meaningFirst) join.querySelector("span").textContent = t("Type either one: Tamkeen fills in the other");
    else join.hidden = true; // (without "from the meaning", only the word starts a card)
    word.value = row.text;
    el.querySelector(".cb-open").setAttribute("aria-label", t("Show the rest of this card"));
    el.querySelector(".cb-del").setAttribute("aria-label", t("Take this card out"));
    el.querySelector(".cb-del").title = t("Take this card out");
    const sentence = el.querySelector(".cb-sentence");
    sentence.setAttribute("aria-label", t("Example sentence"));
    for (const f of ["meaning", "sentence", "translation", "memo"]) {
      const input = el.querySelector(`.cb-${f}`);
      input.oninput = () => {
        row[f] = edited(input.value);  // from now on it is the learner's: never filled in over
        if (f === "meaning") { row.meaningPos = ""; row.meaningFrom = ""; row.senses = null; }  // (their own: nothing to ask)
        if (row.fillNotes[f]) { delete row.fillNotes[f]; paintStatus(row); }  // (a note about what was filled in)
        paintField(row, f);
        if (f === "meaning") meaningHint(row);
        if (input.tagName === "TEXTAREA") grow(input);
        if (row.status && row.status.kind === "error") setStatus(row, null);
        dirtied();
      };
    }
    el.querySelector(".cb-notes").value = row.notes;
    el.querySelector(".cb-notes").oninput = (e) => { row.notes = e.target.value; growNotes(row); dirtied(); };
    // The microphone at the right of both notes boxes (components/notesmic.js, prototype notes_mic).
    for (const f of ["notes", "memo"]) {
      notesMic(el.querySelector(`.cb-${f}`), {
        study: () => lang,
        variety: () => (lang === "ar" ? chosenDialect() : ""),
        stopAudio: () => { if (player) player.pause(); stopSaying(); },
      });
    }
    // (The word box and the meaning box wrap a long phrase onto more lines, but stay one line of text: Enter
    // moves on, and a line break pasted in becomes a space.)
    el.querySelector(".cb-meaning").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) e.preventDefault(); });
    el.querySelector(".cb-meaning").addEventListener("input", (e) => {  // (before oninput below, which keeps the value)
      if (/[\r\n]/.test(e.target.value)) e.target.value = e.target.value.replace(/\s*[\r\n]+\s*/g, " ");
    }, true);
    word.oninput = () => {
      if (/[\r\n]/.test(word.value)) word.value = word.value.replace(/\s*[\r\n]+\s*/g, " ");
      grow(word);
      row.text = word.value;
      if (row.status && row.status.kind === "error") setStatus(row, null);
      meaningHint(row);
      dirtied();
      checkRepeats();
    };
    word.onkeydown = (e) => {
      if (e.key !== "Enter" || e.isComposing) return;
      e.preventDefault();
      const at = rows.indexOf(row);
      if (at === rows.length - 1) { if (word.value.trim()) addRow(); }
      else rows[at + 1].el.querySelector(".cb-word").focus();
    };
    el.querySelector(".cb-open").onclick = () => { row.open = !row.open; paintRow(row); };
    el.querySelector(".cb-del").onclick = () => removeRow(row);
    el.addEventListener("change", (e) => {
      if (e.target.matches(".cb-anyway")) { row.anyway = e.target.checked; paintStatus(row); countUp(); }
    });
    return el;
  }

  const growNotes = (row) => { const box = row.el && row.el.querySelector(".cb-notes"); if (box && box.tagName === "TEXTAREA") grow(box); };
  const grow = (ta) => { ta.style.height = "auto"; ta.style.height = `${Math.min(220, ta.scrollHeight + 2)}px`; };

  // ----- from the meaning (prototype meaning_first, addwords.js fromMeaning) -----
  const meaningFirst = feature("meaning_first");
  /** The cards to add or fill in: those with a word, and (prototype) those started from their meaning. */
  const addableNow = () => addable(rows, repeats, { meaningFirst });
  /** A card with no word and a meaning typed: a line saying the word will be found; gone once a word is typed. */
  function meaningHint(row) {
    if (!meaningFirst) return;
    const hint = row.status && row.status.hint;
    if (fromMeaning(row)) { if (!row.status) setStatus(row, { kind: "note", hint: true, text: t("The word will be found for this meaning when you press Fill in or Add.") }); }
    else if (hint) setStatus(row, null);
  }
  $(".cb-mf-paste").hidden = !meaningFirst;
  if (feature("list_kinds") && meaningFirst) {
    const help = $(".cb-lk-paste");
    help.hidden = false;
    help.textContent = t("A list of words in one language works too: for words in {0}, their {1} words are found; for {1} words, their meanings are filled in, and you choose when a word has several.",
      t(definerConfig().language || "English"), t(info.name));
  }

  /** One field as it stands: the learner's own words, or the app's (lighter, marked "auto"). */
  function paintField(row, f) {
    const input = row.el.querySelector(`.cb-${f}`);
    const field = row[f];
    const shown = f === "translation" ? clean(field.value) : field.value;
    if (input.value !== shown) input.value = shown;
    const auto = field.auto && hasValue(field);
    input.closest(".cb-field").classList.toggle("is-auto", auto);
    const wants = f === "meaning" ? choices.meaning === "auto" : f === "memo" ? false : choices.sentence === "auto";
    const found = !makes("sentence");  // (with no AI, or Free chosen, the sentence is found, not written)
    const ph = {
      meaning: wants ? "Filled in for you" : "Its meaning",
      sentence: wants ? (found ? "Found for you" : "Written for you") : "A sentence that uses it",
      translation: wants ? (found ? "Found for you" : "Written for you") : "The sentence in your language",
      // (with "Learn from my own mnemonics" on, a mnemonic typed here teaches the maker: its sound-alike in CAPITALS)
      // (never filled in: only what the learner types)
      memo: learnsOwn(settings()) ? "A word it sounds like, in CAPITALS, and a picture that links them…" : "A word it sounds like, and a picture that links them…",
    }[f];
    // (A text box's placeholder isn't translated again by itself when it changes, and the sentence box is in
    // the language being learned: so those are translated here.)
    input.placeholder = input.tagName === "TEXTAREA" ? t(ph) : ph;
    if (input.tagName === "TEXTAREA") grow(input);
  }

  function paintRow(row) {
    const el = row.el;
    el.querySelector(".cb-num").textContent = String(rows.indexOf(row) + 1);
    el.classList.toggle("open", row.open);
    el.querySelector(".cb-body").hidden = !row.open;
    const toggle = el.querySelector(".cb-open");
    toggle.setAttribute("aria-expanded", String(row.open));
    for (const f of ["meaning", "sentence", "translation", "memo"]) paintField(row, f);
    growNotes(row);
    grow(el.querySelector(".cb-word"));  // (a phrase on more lines than one)
    for (const s of el.querySelectorAll(".cb-sent")) s.hidden = choices.sentence === "none";
    el.querySelector(".cb-audio-field").hidden = choices.audio === "none";
    paintAudio(row);
    paintPicture(row);
    paintStatus(row);
  }

  function addRow(card, { open = false, focus = true } = {}) {
    if (rows.length >= MAX_ROWS) { $(".cb-limit").hidden = false; return null; }
    const row = newRow(card, open || rows.length === 0);
    rows.push(row);
    rowsEl.append(row.el);
    paintRow(row);
    $(".cb-limit").hidden = rows.length < MAX_ROWS;
    $(".cb-another").disabled = rows.length >= MAX_ROWS;
    if (focus) row.el.querySelector(".cb-word").focus();
    checkRepeats();
    return row;
  }

  function removeRow(row) {
    if (recording && recording.row === row) recording.ctl.stop();
    otherSound();
    if (rows.length === 1) {  // the only card: emptied rather than taken away
      const fresh = newRow({}, true);
      rows.splice(0, 1, fresh);
      row.el.replaceWith(fresh.el);
      paintRow(fresh);
      fresh.el.querySelector(".cb-word").focus();
    } else {
      const at = rows.indexOf(row);
      rows.splice(at, 1);
      row.el.remove();
      for (const r of rows) r.el.querySelector(".cb-num").textContent = String(rows.indexOf(r) + 1);
      const next = rows[Math.min(at, rows.length - 1)];
      if (next) next.el.querySelector(".cb-word").focus();
    }
    $(".cb-limit").hidden = rows.length < MAX_ROWS;
    $(".cb-another").disabled = rows.length >= MAX_ROWS;
    checkRepeats();
  }

  // ----- repeats: already saved, or twice in this batch -----
  let repeats = [];
  /** The saved words in the language these cards are in (the Vocab page can hold several languages' words). */
  const mine = () => existing().filter((v) => v && (!v.language || v.language === lang));
  function checkRepeats() {
    repeats = duplicates(rows.map((r) => r.text), mine().map((v) => v.text));
    for (const r of rows) paintStatus(r);
    countUp();
  }

  function setStatus(row, status) {
    row.status = status;
    paintStatus(row);
  }

  /** "Download the dictionary" in a row's message: downloads it, then fills in every row still waiting for a meaning. */
  function dictButton() {
    const mb = dict && dict.bytes ? Math.max(1, Math.round(dict.bytes / 1e6)) : 0;
    const b = h(`<button type="button" class="primary cb-getdict-row">${icon("import", 16)}<span></span></button>`);
    b.querySelector("span").textContent = mb ? t("Download the dictionary ({0} MB)", mb) : t("Download the dictionary");
    b.onclick = async () => {
      for (const x of document.querySelectorAll(".cb-getdict-row")) { x.disabled = true; }
      b.querySelector("span").textContent = t("Downloading…");
      try {
        await downloadMeanings(lang);
        dict = await meaningsStatus(lang).catch(() => null);
        paintOptions();
        const waiting = rows.filter((r) => r.status && r.status.getDict);
        if (waiting.length) await fill(waiting);
      } catch (err) {
        toast(err.message || String(err), { error: true });
        for (const r of rows) if (r.status && r.status.getDict) paintStatus(r);
      }
    };
    return b;
  }

  /** "Continue without AI" under a card the AI failed for: fills in every such card without it (see no_ai_continue).
   * `first`: the first such card also has "Always do this". */
  function noAiButton(first) {
    const wrap = h(`<div class="cb-noai"><button type="button" class="cb-noai-go">${icon("book", 16)}<span></span></button></div>`);
    wrap.querySelector("span").textContent = t("Continue without AI");
    let always = null;
    if (first) {
      const label = h(`<label class="cb-noai-always"><input type="checkbox"> <span></span></label>`);
      label.querySelector("span").textContent = t("Always do this when the AI can't be used");
      always = label.querySelector("input");
      wrap.append(label);
    }
    wrap.querySelector("button").onclick = async () => {
      if (busy) return;
      if (always && always.checked) setAlwaysFree(true);
      skipAi = true;
      paintOptions();
      const waiting = rows.filter((r) => r.status && r.status.noAi);
      if (!waiting.length) return;
      busy = true;
      countUp();
      footNote(t("Filling in…"));
      try {
        await fill(waiting);
        const bad = rows.filter((r) => r.status && r.status.kind === "error").length;
        footNote(bad ? t("{0} of the cards need a look: see the red notes.", bad) : t("Filled in. Look them over, then add them."), bad ? "error" : "");
      } finally {
        busy = false;
        countUp();
      }
    };
    return wrap;
  }

  function paintStatus(row) {
    const box = row.el.querySelector(".cb-status");
    const i = rows.indexOf(row);
    const rep = repeats[i] || {};
    box.innerHTML = "";
    box.className = "cb-status";
    if (row.status) {
      box.classList.add(`is-${row.status.kind}`);
      const line = h(`<span class="cb-st">${row.status.kind === "busy" ? `<i class="cb-spin" aria-hidden="true"></i>` : row.status.kind === "ok" ? icon("check", 16) : ""}<span></span></span>`);
      line.querySelector("span:last-child").textContent = row.status.text;
      box.append(line);
      // No dictionary on this device yet: download it from here, then fill in the meanings (the owner: "a button should
      // just show up to allow them to download it right there, no sending users through navigations").
      if (row.status.getDict) box.append(dictButton());
      if (row.status.noAi) box.append(noAiButton(rows.find((r) => r.status && r.status.noAi) === row));
    }
    const have = rep.saved && feature("word_pool") ? cardFor(mine(), row.text, lang) : null;
    if (have) box.append(haveLine(row, have));
    if (rep.saved || rep.sameAs !== undefined) {
      const line = h(`<label class="cb-st cb-dup"><span></span> <span class="cb-anyway-box"><input type="checkbox" class="cb-anyway"> Add anyway</span></label>`);
      line.querySelector("span").textContent = rep.saved ? (have ? t("Or make a second card:") : t("Already in your words.")) : t("The same word as card {0}.", rep.sameAs + 1);
      line.querySelector(".cb-anyway").checked = row.anyway;
      box.append(line);
    }
    if (row.audioNote) {
      const line = h(`<span class="cb-st is-error-text"></span>`);
      line.textContent = row.audioNote;
      box.append(line);
    }
    for (const text of Object.values(row.fillNotes)) {
      const line = h(`<span class="cb-st cb-fill-note"></span>`);
      line.textContent = text;
      box.append(line);
    }
    box.hidden = !box.childNodes.length;
    row.el.classList.toggle("is-repeat", !!(rep.saved || rep.sameAs !== undefined) && !row.anyway);
  }

  /** A word they have already (prototype "word_pool"): a small button saying so and which folders it is in; it opens
   *  the choice of more folders to put that card in. Nothing new is made unless "Add anyway" is ticked. */
  function haveLine(row, card) {
    const names = folderNames(card, folderList);
    const b = h(`<button type="button" class="cb-have">${icon("folder", 15)}<span></span></button>`);
    b.querySelector("span").textContent = row.filed ? t("Now also in {0}", row.filed)
      : names.length ? t("You have it already: in {0}", names.join(", ")) : t("You have it already: not in a folder");
    b.title = t("Put it in another folder");
    b.onclick = () => fileIt(row, card);
    return b;
  }

  /** "Put it in another folder": this language's folders, ticked where it is already; a new one can be made here. */
  function fileIt(row, card) {
    const m = openModal({ title: t("You have this word already") });
    const names = folderNames(card, folderList);
    const where = h(`<p class="cb-have-where"></p>`);
    where.textContent = names.length ? t("“{0}” is in your words already, in {1}.", card.text, names.join(", "))
      : t("“{0}” is in your words already, in no folder.", card.text);
    const ask = h(`<p class="small muted"></p>`);
    ask.textContent = t("Put the same card in another folder too:");
    const list = h(`<div class="cb-have-list" role="group"></div>`);
    const paint = (tick = null) => {
      list.innerHTML = "";
      const here = folderList.filter((f) => !f.language || f.language === lang);
      for (const f of here) {
        const isIn = (card.folders || []).includes(f.uid);
        const l = h(`<label class="cb-have-folder"><input type="checkbox"> <span></span></label>`);
        const tickBox = l.querySelector("input");
        tickBox.value = f.uid;
        tickBox.checked = isIn || (tick ? tick.has(f.uid) : f.uid === choices.folder);
        tickBox.disabled = isIn;
        l.querySelector("span").textContent = f.name;
        list.append(l);
      }
      if (!here.length) list.append(Object.assign(document.createElement("p"), { className: "small muted", textContent: t("No folders yet.") }));
    };
    paint();
    const neu = h(`<button type="button" class="ghost cb-have-new">${icon("plus", 16)} <span></span></button>`);
    neu.querySelector("span").textContent = t("New folder");
    neu.onclick = async () => {
      const name = await askName("New folder", "Name for the new folder");
      if (!name) return;
      try {
        const made = await api("/vocab/folders", { method: "POST", body: { name, language: lang } });
        folderList = sortFolders([...folderList, made]);
        onFolder(made);
        const tick = new Set([...list.querySelectorAll("input:checked:not(:disabled)")].map((x) => x.value));
        tick.add(made.uid);
        paint(tick);
      } catch (err) { toast(err.message, { error: true }); }
    };
    const buttons = h(`<div class="confirm-buttons"><button type="button" class="ghost"></button><button type="button" class="primary"></button></div>`);
    const [cancel, go] = buttons.querySelectorAll("button");
    cancel.textContent = t("Cancel");
    go.textContent = t("Put it there");
    cancel.onclick = () => m.close();
    go.onclick = async () => {
      const add = [...list.querySelectorAll("input:checked:not(:disabled)")].map((x) => x.value);
      if (!add.length) { m.close(); return; }
      go.disabled = true;
      try {
        await api("/vocab/bulk-folders", { method: "POST", body: { ids: [card.id], add } });
        card.folders = [...new Set([...(card.folders || []), ...add])];
        const put = folderNames({ folders: add }, folderList).join(", ");
        row.filed = put;
        toast(t("“{0}” is in {1} now too.", card.text, put));
        onAdded([]);  // (the Vocab page shows the folders it is in now)
        m.close();
        paintStatus(row);
      } catch (err) { go.disabled = false; toast(err.message, { error: true }); }
    };
    m.body.append(where, ask, neu, list, buttons);  // (New folder above the folders, as in every folder list)
  }

  /** The cards that would be added now, and the button that adds them. */
  function countUp() {
    const n = addableNow().length;
    const add = $(".cb-add");
    add.textContent = n ? `Add ${n} card${n === 1 ? "" : "s"}` : "Add cards";
    add.disabled = busy || !n;
    $(".cb-fill").disabled = busy || !n || !addableNow().some((r) => needsAny(r, choices) || fromMeaning(r));
    const audioRow = $(`.cb-opt[data-opt="audio"]`);
    if (audioRow && choices.audio === "auto" && azureReady(settings())) note(audioRow, "audio");  // (the characters it will use)
  }

  let dirty = false;
  const dirtied = () => { dirty = true; warned = false; footNote(""); countUp(); };
  const hasInput = () => !done && (dirty || rows.some((r) => !r.filed && r.text.trim() || hasValue(r.meaning) || r.audio.word || r.picture)
    || pasteBox.value.trim() || (scan && scan.hasInput()));

  // ---------------------------------------------------------------- the card's own picture (prototype add_word_picture)
  // The owner, 2026-11-25: "Doesn't seem to have an option to add image in card creator." The picture the learner takes
  // or chooses is made small here (components/cardpic.js shrinkPicture, as the card's own picker does) and kept with the
  // row; once the card is added it goes on it (app.js savePicture), as one added from the card's own "Add picture".
  const pictureField = picturesOn() && feature("add_word_picture");
  const touch = (() => { try { return matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad/i.test(navigator.userAgent); } catch { return false; } })();

  function paintPicture(row) {
    const field = row.el.querySelector(".cb-pic-field");
    field.hidden = !pictureField;
    if (!pictureField) return;
    const box = row.el.querySelector(".cb-pic");
    box.innerHTML = `${row.picture ? `<img class="cb-pic-img" alt="">` : ""}
      <div class="cb-pic-buttons">
        ${touch ? `<button type="button" class="ghost cb-pic-camera">${icon("camera", 16)} <span>Take a photo</span></button>
                   <button type="button" class="ghost cb-pic-file">${icon("image", 16)} <span>Choose a photo</span></button>`
                : `<button type="button" class="ghost cb-pic-file">${icon("upload", 16)} <span>${row.picture ? "Another picture" : "Add a picture"}</span></button>`}
        ${row.picture ? `<button type="button" class="ghost cb-pic-remove">${icon("trash", 16)} <span>Remove</span></button>` : ""}
      </div>`;
    if (row.picture) box.querySelector(".cb-pic-img").src = row.picture.url;
    box.querySelector(".cb-pic-file").onclick = () => choosePicture(row, false);
    const camera = box.querySelector(".cb-pic-camera");
    if (camera) camera.onclick = () => choosePicture(row, true);
    const remove = box.querySelector(".cb-pic-remove");
    if (remove) remove.onclick = () => { dropPicture(row); paintPicture(row); dirtied(); };
  }
  function dropPicture(row) {
    if (row.picture) { try { URL.revokeObjectURL(row.picture.url); } catch { /* gone */ } }
    row.picture = null;
  }
  /** The camera (`camera`), or the photos / files, through the browser's own file box (still inside the tap, so a phone
   * lets it open). */
  function choosePicture(row, camera) {
    const input = h(`<input type="file" accept="image/*" hidden>`);
    if (camera) input.setAttribute("capture", "environment");
    input.onchange = async () => {
      const file = (input.files || [])[0];
      input.remove();
      if (!file) return;
      try {
        const blob = await shrinkPicture(file);
        dropPicture(row);
        row.picture = { blob, url: URL.createObjectURL(blob) };
        paintPicture(row);
        dirtied();
      } catch (err) { toast(t(err && err.message ? err.message : String(err)), { error: true }); }
    };
    document.body.append(input);
    input.click();
  }

  // ---------------------------------------------------------------- the card's own audio

  function paintAudio(row) {
    const box = row.el.querySelector(".cb-audio");
    box.innerHTML = "";
    const parts = [["word", "Word"], ["sentence", "Sentence"]];
    for (const [which, label] of parts) {
      if (recording && recording.row === row && recording.which === which) {
        const rec = h(`<span class="cb-rec" role="status"><i class="cb-rec-dot" aria-hidden="true"></i><span class="cb-rec-what"></span>
          <span class="cb-rec-time">0:00</span></span>`);
        rec.querySelector(".cb-rec-what").textContent = which === "word" ? t("Recording the word…") : t("Recording the sentence…");
        const stop = h(`<button type="button" class="cb-rec-stop">${icon("stop", 16)} Stop</button>`);
        stop.onclick = () => recording && recording.ctl.stop();
        box.append(rec, stop);
        recording.paint = (level, ms) => {
          rec.style.setProperty("--level", String(level));
          const s = Math.floor(ms / 1000);
          rec.querySelector(".cb-rec-time").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
        };
        continue;
      }
      if (row.audio[`${which}Busy`]) {
        box.append(h(`<span class="cb-rec muted"><i class="cb-spin" aria-hidden="true"></i> Getting it ready…</span>`));
        continue;
      }
      const part = row.audio[which];
      if (part) {
        const chip = h(`<span class="cb-chip"><button type="button" class="ghost cb-play">${icon("play", 15)} <span></span></button>
          <button type="button" class="ghost icon cb-rm">${icon("close", 15)}</button></span>`);
        chip.querySelector(".cb-play span").textContent = `${t(label)} · ${seconds(part).toFixed(1)} s`;
        chip.querySelector(".cb-play").onclick = () => play(part);
        chip.querySelector(".cb-rm").setAttribute("aria-label", which === "word" ? t("Remove the word's audio") : t("Remove the sentence's audio"));
        chip.querySelector(".cb-rm").title = t("Remove");
        chip.querySelector(".cb-rm").onclick = () => {
          row.audio[which] = null;
          if (which === "word") row.audio.sentence = null;  // (a sentence is kept only after its word)
          paintAudio(row);
          if (choices.audio === "auto") note($(`.cb-opt[data-opt="audio"]`), "audio");
        };
        box.append(chip);
        continue;
      }
      // Nothing yet: the word first; the sentence once the word has its audio and the card has a sentence.
      if (which === "sentence" && (!row.audio.word || choices.sentence === "none")) continue;
      const add = h(`<button type="button" class="cb-aud-add">${icon(canRecord() ? "mic" : "upload", 16)} <span></span></button>`);
      add.querySelector("span").textContent = which === "word" ? (canRecord() ? t("Add audio") : t("Choose a sound file")) : t("Add the sentence");
      add.onclick = (e) => {
        if (!canRecord()) { pickFile(row, which); return; }
        const r = e.currentTarget.getBoundingClientRect();
        showMenu(r.left, r.bottom + 4, "", [
          { label: which === "word" ? t("Record the word") : t("Record the sentence"), icon: icon("mic", 16), run: () => record(row, which) },
          { label: t("Choose a sound file"), icon: icon("upload", 16), run: () => pickFile(row, which) },
        ]);
      };
      box.append(add);
    }
  }

  function play(part) {
    otherSound();  // (voice typing isn't listened over)
    try {
      if (player) { player.pause(); URL.revokeObjectURL(player.src); }
      player = appSound(new Audio(URL.createObjectURL(previewBlob(part))));
      player.play().catch(() => {});
    } catch { /* nothing to play */ }
  }

  async function record(row, which) {
    if (recording) recording.ctl.stop();
    row.audioNote = null;
    paintStatus(row);
    let me = null;
    try {
      const ctl = await startRecording({ which, onLevel: (level, ms) => me && me.paint && me.paint(level, ms) });
      me = recording = { row, which, ctl, paint: null };
      paintAudio(row);
      const blob = await ctl.done;
      if (recording === me) recording = null;
      await usePart(row, which, blob);
    } catch (err) {
      if (recording === me) recording = null;
      if (err && err.kind === "mic") offerFix("mic");  // the popup with the way to allow it
      row.audioNote = err && err.message ? err.message : String(err);
      paintAudio(row);
      paintStatus(row);
    }
  }

  function pickFile(row, which) {
    const input = h(`<input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.opus,.aac,.flac,.webm" hidden>`);
    input.onchange = () => {
      const file = input.files && input.files[0];
      input.remove();
      if (file) usePart(row, which, file);
    };
    document.body.append(input);
    input.click();  // (still inside the tap, so a phone lets the file chooser open)
  }

  async function usePart(row, which, blob) {
    row.audio[`${which}Busy`] = true;
    row.audioNote = null;
    paintAudio(row);
    try {
      const part = await partFrom(blob, which);
      row.audio[which] = part;
      if (part.cut) row.audioNote = t("Only the first {0} seconds are kept.", MAX_SECONDS[which]);
      dirtied();
    } catch (err) {
      row.audioNote = err && err.message ? err.message : String(err);
    } finally {
      row.audio[`${which}Busy`] = false;
      paintAudio(row);
      paintStatus(row);
      if (choices.audio === "auto") note($(`.cb-opt[data-opt="audio"]`), "audio");
    }
  }

  // ---------------------------------------------------------------- pasting a list

  const pasteBox = $(".cb-paste-box");
  const meaningWord = t("its meaning");
  pasteBox.placeholder = [`${info.word} – ${meaningWord}`, `${info.word} = ${meaningWord}`, `${info.word}; ${meaningWord}; ${t("a sentence")}`,
    info.wordOrPhrase || info.word].join("\n");
  let pasted = { cards: [], total: 0, cut: false };
  // A list in one language (prototype list_kinds, addwords.js lineLanguage): which language each line alone is in, worked
  // out for the list in the box (`text`); shown in the preview, and asked once on "Use these" for lines it can't tell.
  const listKindsOn = feature("list_kinds") && meaningFirst;
  const chatOn = feature("converse_prompts");
  const speaks = () => definerConfig().language || "English";
  let pasteKinds = { text: null, kinds: null, ask: false };
  async function lineKinds(cards) {
    const bare = cards.map(bareLine);
    if (!bare.some(Boolean)) return { kinds: cards.map(() => ""), ask: false };
    const english = /^english$/i.test(speaks());
    const files = SCRIPTS[lang] ? null : await installedMeanings(lang).catch(() => null);
    const raw = cards.map((c, i) => (!bare[i] ? "" : lineLanguage(c.text, {
      lang,
      study: files ? toEnglish(files, c.text.trim(), lang).length > 0 : null,
      native: files && english ? translationsFor(files, c.text.trim(), lang).length > 0 : null,
    })));
    const told = listKinds(raw.filter(Boolean));
    let j = 0;
    return { kinds: raw.map((k) => (k ? told.kinds[j++] : "")), ask: told.ask };
  }
  /** The cards each line of `text` would make, shown in `el` (the paste box's preview, and Scan's under
   * its box of text from the photo): {cards, total, cut} (addwords.js parseList). `doubt(card)` says a
   * card's line was hard to read on this device ("Check it"). */
  function showPreview(el, text, { doubt = () => false, kinds = null } = {}) {
    // (the words saved in an AI chat: its TAMKEEN WORDS block read as the list's columns, chatwords.js)
    const parsed = parseList((chatOn && chatList(text)) || text, { lang, max: MAX_ROWS, meaningFirst });
    el.innerHTML = "";
    if (!parsed.cards.length) return parsed;
    // (a list in one language: a line in the learner's own is shown as the meaning whose word is found)
    const shown = kinds ? applyKinds(parsed.cards, kinds, "?") : parsed.cards;
    const saved = duplicates(shown.map((c) => c.text), existing().map((v) => v.text));
    const head = h(`<p class="cb-pv-count"><strong></strong></p>`);
    head.querySelector("strong").textContent = `${parsed.cards.length} card${parsed.cards.length === 1 ? "" : "s"}`;
    if (parsed.cut) head.append(" ", h(`<span class="muted">Only the first 100 are used: at most 100 cards can be added at a time.</span>`));
    el.append(head);
    const list = h(`<ol class="cb-pv"></ol>`);
    shown.forEach((c, i) => {
      const li = h(`<li><span class="cb-pv-word ar" ${langAttrs(lang)}></span><span class="cb-pv-rest" dir="auto"></span></li>`);
      li.querySelector(".cb-pv-word").textContent = c.text || "…";  // (a card started from its meaning: its word is found)
      li.querySelector(".cb-pv-rest").textContent = [c.meaning, c.sentence, clean(c.translation)].filter(Boolean).join(" · ");
      if (saved[i].saved || saved[i].sameAs !== undefined) {
        const tag = h(`<span class="cb-pv-tag"></span>`);
        tag.textContent = saved[i].saved ? t("Already saved") : t("Twice in the list");
        li.append(tag);
      } else if (kinds && kinds[i] === "?") {
        const tag = h(`<span class="cb-pv-tag"></span>`);
        tag.textContent = t("Which language?");
        tag.title = t("Tamkeen will ask which language these lines are in.");
        li.append(tag);
      } else if (doubt(c)) {
        const tag = h(`<span class="cb-pv-tag"></span>`);
        tag.textContent = t("Check it");
        tag.title = t("Hard to read: compare it with the photo, and fix it in the box if it's wrong.");
        li.append(tag);
      }
      list.append(li);
    });
    el.append(list);
    return parsed;
  }
  function preview() {
    const text = pasteBox.value;
    const known = listKindsOn && pasteKinds.text === text ? pasteKinds.kinds : null;
    pasted = showPreview($(".cb-paste .cb-preview"), text, { kinds: known });
    $(".cb-use").disabled = !pasted.cards.length;
    if (listKindsOn && !known && pasted.cards.length) {
      const cards = pasted.cards;
      lineKinds(cards).then((k) => {
        if (pasteBox.value !== text) return;  // (typed on since: worked out again then)
        pasteKinds = { text, ...k };
        preview();
      }).catch(() => {});
    }
  }
  pasteBox.oninput = () => { preview(); dirty = true; };
  /** Cards from a pasted list or a photo become rows (typed = the learner's own), after the others. */
  function useCards(cards) {
    // The empty card shown at the start is replaced; otherwise the list's cards come after the others.
    if (rows.length === 1 && !rows[0].text.trim() && !hasValue(rows[0].meaning)) { rows[0].el.remove(); rows.length = 0; }
    const room = MAX_ROWS - rows.length;
    cards.slice(0, room).forEach((c, i) => addRow(c, { open: rows.length === 0 && i === 0, focus: false }));
    if (cards.length > room) toast(t("Only {0} of them fit: at most 100 cards can be added at a time.", Math.max(0, room)));
    setMode("one");
    dirty = true;
    checkRepeats();
  }
  $(".cb-use").onclick = async () => {
    if (!pasted.cards.length) return;
    let cards = pasted.cards;
    if (listKindsOn) {
      // Each line alone in the learner's own language becomes a card started from its meaning; lines it can't tell are
      // asked about once, for the whole list.
      const text = pasteBox.value;
      const k = pasteKinds.text === text ? pasteKinds : await lineKinds(cards).catch(() => ({ kinds: cards.map(() => ""), ask: false }));
      let rest = "foreign";
      if (k.ask) {
        const got = await askListLanguage({ own: t(speaks()), study: t(info.name), count: k.kinds.filter((x) => x === "?").length });
        if (!got) return;
        rest = got;
      }
      cards = applyKinds(cards, k.kinds, rest);
    }
    pasteBox.value = "";
    preview();
    useCards(cards);
  };

  // ----- scanning a photo (components/wordscan.js), made the first time Scan is chosen -----
  let scan = null;
  function scanner() {
    if (!scan) {
      scan = scanPanel({
        lang,
        preview: showPreview,
        onUse: (cards) => useCards(cards),
        onDirty: () => { dirty = true; },
        confirm: (title, text, ok) => confirmBox(title, text, { ok }),
        goTo: async (hash) => {  // going to Settings closes the builder (asking first when something would be lost)
          if (!(await beforeClose())) return;
          done = true;
          sheet.close();
          location.hash = hash;
        },
      });
      $(".cb-scan-wrap").append(scan.el);
    }
    return scan;
  }

  function setMode(m) {
    mode = m;
    for (const b of box.querySelectorAll(".cb-modes .seg-btn")) {
      b.classList.toggle("on", b.dataset.mode === m);
      b.setAttribute("aria-selected", String(b.dataset.mode === m));
    }
    $(".cb-one").hidden = m !== "one";
    $(".cb-paste").hidden = m !== "paste";
    $(".cb-scan-wrap").hidden = m !== "scan";
    if (m === "one") for (const r of rows) grow(r.el.querySelector(".cb-word"));  // (sized while hidden: again now)
    if (m === "paste") pasteBox.focus();
    if (m === "scan") scanner().shown();
  }
  for (const b of box.querySelectorAll(".cb-modes .seg-btn")) b.onclick = () => setMode(b.dataset.mode);

  // A picture dropped anywhere on the builder (or beside it: the window would otherwise open the picture
  // in place of the app), or pasted (Ctrl+V) anywhere in it, is scanned. Pasted text always wins over a picture
  // (a copy from a spreadsheet or a document carries a picture of itself too: the owner's 2026-11-16 report).
  const pictures = (list) => [...(list || [])].filter((f) => f && /^image\//.test(f.type || ""));
  const hasPicture = (dt) => !!dt && [...(dt.items || [])].some((i) => i.kind === "file" && /^image\//.test(i.type || ""));
  sheet.el.addEventListener("dragover", (e) => {
    if (!hasPicture(e.dataTransfer)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    box.classList.add("cb-dropping");
  });
  sheet.el.addEventListener("dragleave", (e) => { if (!sheet.el.contains(e.relatedTarget)) box.classList.remove("cb-dropping"); });
  sheet.el.addEventListener("drop", (e) => {
    box.classList.remove("cb-dropping");
    const files = pictures(e.dataTransfer && e.dataTransfer.files);
    if (!files.length) return;
    e.preventDefault();
    setMode("scan");
    scanner().take(files);
  });
  const onPaste = (e) => {
    if (!sheet.el.isConnected || busy) return;
    const text = (e.clipboardData && e.clipboardData.getData("text/plain")) || "";
    if (text.trim()) {
      // A list (more than one line, or a spreadsheet's columns) pasted anywhere but the list box goes into the list
      // box to be looked over and put right: nothing becomes a card until "Use these" is pressed.
      const target = e.target && e.target.closest ? e.target : null;
      const inList = target && target.closest(".cb-paste-box");
      const inOtherBox = target && !target.closest(".cb-word") && target.closest("input, textarea, [contenteditable]");
      if (!inList && !inOtherBox && isList(text)) {
        e.preventDefault();
        const list = text.replace(/\r\n?/g, "\n").replace(/\s+$/, "");
        const before = pasteBox.value.replace(/\s+$/, "");
        pasteBox.value = before ? `${before}\n${list}` : list;
        setMode("paste");
        preview();
        dirty = true;
      }
      return;  // (a word or a single line: pasted where it was, as usual)
    }
    const files = pictures([...((e.clipboardData && e.clipboardData.items) || [])].filter((i) => i.kind === "file").map((i) => i.getAsFile()));
    if (!files.length) return;
    // (A picture pasted while typing in a box would do nothing there: it is scanned too.)
    e.preventDefault();
    setMode("scan");
    scanner().take(files);
  };
  document.addEventListener("paste", onPaste);

  // ---------------------------------------------------------------- filling in

  const footNote = (text, kind = "") => {
    const p = $(".cb-foot-note");
    p.textContent = text;
    p.className = `cb-foot-note small${kind ? ` is-${kind}` : ""}`;
    p.hidden = !text;
  };

  /** A line under a card about what Fill in put in one of its fields ("" takes it away). */
  function setNote(row, field, text) {
    if (text) row.fillNotes[field] = text;
    else delete row.fillNotes[field];
    paintStatus(row);
  }

  /** The card's meaning, for finding a sentence of that sense and picturing it in a mnemonic: none when it is
   * the app's word-by-word guess at a phrase (its words would mislead both). */
  const meaningOf = (r) => (r.meaningFrom === "words" && r.meaning.auto ? "" : r.meaning.value);

  /**
   * A card's meaning from the built-in dictionary: {meaning, pos, from: "entry" | "words"}. A word as written,
   * then its core ("der Hund, -e": Hund). A phrase: only an entry for the whole phrase ("por favor", "darse
   * cuenta", "إن شاء الله"; in Japanese, Chinese and Thai also the whole as one word), and with `byWords` (no AI
   * to ask) else its words one by one, the longest runs with an entry first (addwords.js wordByWord). Throws
   * NO_MEANINGS when the dictionary isn't on this device, and an error when nothing was found.
   */
  async function dictionaryMeaning(text, { phrase = false, byWords = false } = {}) {
    const language = definerConfig().language;
    const ask = (word, several = false, quick = true) => dictionaryDefine({ word, lang, marked: "", ...(several ? { phrase: true } : {}) }, { quick, language });
    // "Which meaning?" (prototype sense_choice): a word's whole answer, so its other meanings are there to choose from.
    const senses = feature("sense_choice") && !phrase;
    const bare = bareText(text) || text, core = coreText(text, lang);
    const tries = phrase ? [[bare, true], ...(info.unspaced ? [[bare, false]] : [])] : [[text, false], ...(core && core !== text ? [[core, false]] : [])];
    for (const [word, several] of tries) {
      try {
        const d = await ask(word, several, !senses);
        // (`form`: what form the word is, "plural of كِتَاب", for its Grammar notes: meaningdata.js translatedForms)
        if (d && d.meaning) return { meaning: d.meaning, pos: d.pos || "", from: "entry", spelled: d.spelled || "",
          form: d.morphology && !/^also /.test(d.morphology) ? d.morphology : "",
          senses: senses ? distinctSenses(dictionarySenses(d.meaning, d.pos, d.other_meanings), { alike: d.alike }) : null };
      } catch (err) { if (err && err.message === NO_MEANINGS) throw err; }
    }
    if (phrase && byWords) {
      // (all of a word's senses: its first may be no use here, "de" is first the letter D)
      const look = async (word, several) => {
        const sense = await ask(word, several, false).then((d) => usableSense(d ? [d.meaning, ...(d.other_meanings || [])] : []), () => "");
        // Arabic, Persian: "and" written onto a run of words (والحمد لله): the run's own entry, with "and" before it
        if (!sense && several && (lang === "ar" || lang === "fa") && /^و\S{2,}/u.test(word)) {
          const rest = await look(word.slice(1), true);
          return rest ? `and ${rest}` : "";
        }
        return sense;
      };
      const got = await wordByWord(wordsIn(bare, lang), look, { lang, all: !!info.unspaced });
      if (got) return { meaning: t("Word by word: {0}", got.literal), pos: "", from: "words" };
    }
    throw new Error("NOT_FOUND");
  }

  /** Fill in what the choices say is the app's to fill, for these rows: meanings from the dictionary
   * (by the lookup setting), then one AI request per AI_CHUNK words for the rest. Each row shows how
   * it went. Resolves when all is done. */
  async function fill(list) {
    if (meaningFirst) {
      if (!(await findWords(list))) return false;  // ("Which word?" closed: nothing more is done)
      list = list.filter((r) => wordKey(r.text));  // (one whose word wasn't found says so, and waits)
    }
    const cfg = definerConfig();
    const ai = aiReady();                  // meanings: the AI, by the lookup setting
    const aiSentences = makes("sentence");  // sentences: the AI's, unless Free was chosen (else found below)
    // What the AI is asked for a row: with Free sentences, no sentence (and a translation only of a sentence it has).
    const askFor = (r) => {
      const want = needs(r, choices);
      return aiSentences ? want : { ...want, sentence: false, translation: want.translation && hasValue(r.sentence) };
    };
    // A word, a phrase, or a phrase that is a sentence already (addwords.js entryKind). That last one is its own
    // example: nothing is looked for or written for it (only its translation is).
    for (const r of list) {
      r.kind = entryKind(r.text, lang);
      if (r.kind === "sentence" && choices.sentence === "auto" && !hasValue(r.sentence)) r.sentence = fillIn(r.sentence, r.text.trim());
    }
    const todo = list.filter((r) => needsAny(r, choices));
    if (!todo.length) { for (const r of list) paintRow(r); return; }
    const refused = []; // rows whose AI request found the key refused: filled in again without AI at the end
    const withoutAi = []; // rows the AI failed for, with "Always do this" (no_ai_continue): the same
    for (const r of todo) setStatus(r, { kind: "busy", text: t("Filling in…") });

    // 1. Meanings from the built-in dictionary first, where the lookup setting says so. A phrase: the entry for
    // the whole phrase; without one, the AI explains it (step 2), or with no AI it is put together word by word.
    const forAi = [];
    for (const r of todo) {
      const want = needs(r, choices);
      const phrase = r.kind !== "word";
      let dictionaryFailed = "";
      let noDictionary = false; // (the dictionary isn't on this device: the row offers to download it right there)
      if (want.meaning && usesDictionary()) {
        try {
          const d = await dictionaryMeaning(r.text.trim(), { phrase, byWords: phrase && !ai });
          r.meaning = fillIn(r.meaning, d.meaning);
          r.meaningPos = d.pos;
          r.meaningFrom = d.from;
          r.senses = d.senses && d.senses.length > 1 ? d.senses : null;
          // What form it is goes in the card's Grammar notes, when the learner wrote none (the owner, 2026-11-20).
          if (d.form && !String(r.notes || "").trim()) {
            r.notes = d.form;
            const box = r.el && r.el.querySelector(".cb-notes");
            if (box) box.value = d.form;
            growNotes(r);
          }
          // Typed without its accents ("vacio"): the card takes the dictionary's spelling (meanings.js respellings).
          if (d.spelled && d.spelled !== r.text.trim()) {
            r.text = d.spelled;
            const box = r.el && r.el.querySelector(".cb-word");
            if (box) box.value = d.spelled;
          }
          setNote(r, "meaning", d.from === "words"
            ? t("The dictionary has no entry for the whole phrase, so this is word by word. The phrase may mean something else: change it if you know.")
            : d.spelled ? t("Spelled “{0}” in the dictionary, so the card is spelled that way too.", d.spelled) : "");
        } catch (err) {
          noDictionary = !!err && err.message === NO_MEANINGS;
          dictionaryFailed = noDictionary
            ? t("The built-in dictionary isn't on this device yet. Download it, or type the meaning.")
            : phrase ? t("This phrase isn't in the built-in dictionary. Type its meaning.")
            : t("This word isn't in the built-in dictionary. Type its meaning.");
        }
      }
      const still = askFor(r);
      if (ai && (still.meaning || still.sentence || still.translation)) forAi.push(r);
      else if (!still.meaning && needs(r, choices).sentence) continue;  // (no AI, or Free chosen: a sentence is found below)
      else if (still.meaning) setStatus(r, { kind: "error", text: dictionaryFailed || t("No meaning was found. Type its meaning."), getDict: noDictionary });
      else setStatus(r, null);
      paintRow(r);
    }

    // 2. The AI: one request for many words, a few requests at a time.
    await pool(chunks(forAi, AI_CHUNK), 2, async (group) => {
      const items = group.map((r) => {
        const want = askFor(r);
        // (a phrase is asked about as one unit: its meaning as a whole, a sentence with all of it)
        return { word: r.text.trim(), meaning: r.meaning.value.trim(), sentence: hasValue(r.sentence) ? r.sentence.value.trim() : "",
          phrase: r.kind !== "word", want };
      });
      let answers;
      try {
        answers = readBatch(await askAi(batchPrompt(items, { study: info.name, speaks: cfg.language || "English", senses: feature("sense_choice") })), items);
      } catch (err) {
        if (err && err.kind === "key" && feature("key_fallback")) { refusedKey = cfg.key; refusedProvider = err.provider; refused.push(...group); return; }
        const text = err && err.message ? err.message : String(err);
        // (no_ai_continue: "Always do this" goes on without AI at once; otherwise each card offers to)
        if (feature("no_ai_continue") && alwaysFree()) { skipAi = true; withoutAi.push(...group); return; }
        for (const r of group) setStatus(r, { kind: "error", text, noAi: feature("no_ai_continue") });
        return;
      }
      group.forEach((r, i) => {
        const a = answers[i];
        if (!a) { setStatus(r, { kind: "error", text: t("The AI sent nothing back for this word. Press Fill in to try again.") }); return; }
        const want = items[i].want;
        if (want.meaning && a.meaning) {
          r.meaning = fillIn(r.meaning, a.meaning); r.meaningFrom = "ai"; r.meaningPos = ""; setNote(r, "meaning", "");
          const several = a.senses && items[i].phrase === false ? aiSenses([a.meaning, ...a.senses]) : [];
          r.senses = several.length > 1 ? several : null;
        }
        if (want.sentence) r.sentence = fillIn(r.sentence, a.sentence);
        if (want.translation) r.translation = fillIn(r.translation, a.translation);
        const left = needs(r, choices);
        // (with Free sentences, a sentence still to come is found below, not missing)
        setStatus(r, left.meaning || (aiSentences && left.sentence) ? { kind: "error", text: t("Part of it couldn't be filled in. Type it, or press Fill in to try again.") } : null);
        paintRow(r);
      });
    });

    // 3. No AI, or Free chosen: a real sentence that uses the word (Tatoeba, Wiktionary), with its English translation.
    // A phrase: sentences that have all of it (other forms of its words too, with the word tables). A phrase that
    // is a sentence already gets its translation: the examples' own, when they have that very sentence, or the
    // dictionary's meaning of the whole phrase.
    if (!aiSentences) {
      for (const r of todo) {
        if (r.kind === "sentence" && needs(r, choices).translation && !needs(r, choices).sentence && wordKey(r.sentence.value) === wordKey(r.text)) {
          let english = "";
          try { const p = await examplesOf(lang); english = p ? p.translationOf(r.text.trim()) : ""; } catch { /* no connection the first time */ }
          if (!english && r.meaningFrom === "entry" && r.meaning.auto) english = firstSense(r.meaning.value);
          if (english) r.translation = fillIn(r.translation, english);
          paintRow(r);
          continue;
        }
        if (!needs(r, choices).sentence) continue;
        let found = null, failed = null;
        // (no connection the first time: said as such, not as "none found")
        try { found = await freeExample(r.text.trim(), lang, { meaning: meaningOf(r) }); } catch (e) { failed = e && e.code === NO_EXAMPLES ? e : null; }
        // None in the files (a rarer word): a real sentence from the learner's own transcripts, books and pages, the one
        // the word was met in being the likeliest. It has no translation (the AI isn't asked here).
        let fromLibrary = null;
        if (!found) {
          try { fromLibrary = await librarySentence({ text: r.text.trim(), meaning: meaningOf(r) }, lang); } catch { /* no library search here */ }
          if (fromLibrary) { found = { sentence: fromLibrary.sentence, translation: "", readable: false }; failed = null; }
        }
        if (found) {
          r.sentence = fillIn(r.sentence, found.sentence);
          r.translation = fillIn(r.translation, found.translation);
        }
        if (!needs(r, choices).meaning) {
          setStatus(r, fromLibrary ? { kind: "note", text: t("From your own library: {0}", fromLibrary.title || t("your library")) }
            : found ? (found.readable ? { kind: "note", text: t("Every other word in this sentence is one you know.") } : null)
            : failed ? { kind: "note", text: failed.message }
            : { kind: "note", text: r.kind === "word" ? t("No example sentence was found for this word. Type one, or leave it empty.")
              : t("No example sentence was found for this phrase. Type one, or leave it empty.") });
        }
        paintRow(r);
      }
    }

    // 5. The key was refused: those rows again, now without AI (aiReady() is false for this key), and the popup.
    // Or the AI couldn't be used and "Always do this" was ticked once: those rows again without AI, and a message.
    if (withoutAi.length) {
      paintOptions();
      await fill(withoutAi);
      toast(t("The AI couldn't be used, so these cards were filled in without it."));
    }
    if (refused.length) {
      await fill(refused);
      keyRefusedPopup(refusedProvider);
    }
  }
  let refusedProvider = "";

  /**
   * The words of the cards in `list` started from their meaning (prototype meaning_first): the AI's, one request for
   * them all, the most common first; with no AI (or none from it), the built-in dictionary turned round (voiceask.js
   * translationsFor, as Ask by voice's "How do I say …"), which reads English meanings. Several words for a meaning:
   * "Which word?" (components/wordchoice.js), the most common chosen to start with. The card's meaning stays the
   * learner's; its word box gets the word, and the rest is filled in as for any word. False when "Which word?" was closed.
   */
  /**
   * "Which meaning?" (prototype sense_choice): the cards in `list` whose filled-in meaning has others that really differ
   * ask which one each card is for, all on one screen, the commonest chosen to start with. A choice other than the
   * first: the sentence and its translation were made for the first, so they are made again for the one
   * chosen. Asked on Add, and (prototype list_kinds) right after Fill in, so a word's meaning is chosen, not guessed.
   * False when the box was closed.
   */
  async function askMeanings(list) {
    const asking = list.filter((r) => r.meaning.auto && Array.isArray(r.senses) && r.senses.length > 1 && !r.senseChosen);
    if (!asking.length) return true;
    footNote("");
    const picked = await chooseSenses(asking.map((r) => ({ word: r.text.trim(), senses: r.senses })), { lang });
    if (!picked) return false;
    const redo = [];
    asking.forEach((r, i) => {
      r.senseChosen = true;
      const meaning = String(picked[i] || "").trim();
      // (the sense's fuller wording, its notes in brackets, goes in the card's notes: the meaning stays short)
      const gloss = String((picked.glosses && picked.glosses[i]) || "").trim();
      if (gloss && !String(r.notes || "").includes(gloss)) {
        r.notes = [String(r.notes || "").trim(), gloss].filter(Boolean).join(" · ");
        const box = r.el && r.el.querySelector(".cb-notes");
        if (box) box.value = r.notes;
        growNotes(r);
      }
      if (!meaning || meaning === r.meaning.value.trim()) return;
      // (the same sense, only its short form: the sentence and the rest were made for it, so they stay)
      if (meaning === plainMeaning(r.meaning.value)) { r.meaning = typed(meaning); paintRow(r); return; }
      r.meaning = typed(meaning);
      for (const f of ["sentence", "translation"]) if (r[f].auto) r[f] = filled("");
      redo.push(r);
      paintRow(r);
    });
    if (redo.length) { footNote(t("Filling in…")); await fill(redo); }
    return true;
  }

  let finding = null;  // the words being found now: a second Fill in (the download button's, say) waits for it
  async function findWords(list) {
    while (finding) await finding.catch(() => true);
    const run = findNow(list);
    finding = run;
    try { return await run; } finally { if (finding === run) finding = null; }
  }
  async function findNow(list) {
    const todo = list.filter((r) => fromMeaning(r));
    if (!todo.length) return true;
    for (const r of todo) setStatus(r, { kind: "busy", text: t("Finding the word…") });
    const found = new Map();
    const speaks = definerConfig().language || "English";
    if (aiReady()) {
      const items = todo.map((r) => ({ meaning: r.meaning.value.trim() }));
      try {
        const got = readReverse(await askAi(reversePrompt(items, { study: info.name, speaks, vowels: lang === "ar",
          variety: varietyOf(lang, pickedCountry(lang), info.name) })), items);
        todo.forEach((r, i) => { if (got[i] && got[i].length) found.set(r, got[i]); });
      } catch (err) {
        console.warn("Add words: the AI couldn't find the words", err);  // (the dictionary is tried instead)
      }
    }
    const left = todo.filter((r) => !found.has(r));
    if (left.length) {
      const english = /^english$/i.test(speaks);
      let files = null;
      if (english) { try { files = await installedMeanings(lang); } catch { files = null; } }
      const common = files ? await commonWords(lang).catch(() => []) : [];
      for (const r of left) {
        const words = files ? translationsFor(files, r.meaning.value.trim(), lang, { common }) : [];
        if (words.length) { found.set(r, words.map((w) => ({ word: w.word, reading: w.reading, meaning: w.sense }))); continue; }
        setStatus(r, !english && !aiReady()
          ? { kind: "error", text: t("Finding the word from a meaning in {0} needs AI: set one up in Settings → Word definitions, or type the word.", t(speaks)) }
          : english && !files && lang !== "en"
            ? { kind: "error", text: t("The built-in dictionary isn't on this device yet. Download it, or type the word."), getDict: true }
            : { kind: "error", text: aiReady() ? t("No word was found for this meaning. Type the word, or say the meaning another way.")
              : t("The built-in dictionary has no word for this meaning. Type the word, say the meaning another way, or set up AI in Settings → Word definitions.") });
      }
    }
    const several = todo.filter((r) => (found.get(r) || []).length > 1);
    if (several.length) {
      const picked = await chooseWords(several.map((r) => ({ meaning: r.meaning.value.trim(), words: found.get(r) })), { lang });
      if (!picked) {
        for (const r of todo) if (r.status && r.status.kind === "busy") { setStatus(r, null); meaningHint(r); }
        return false;
      }
      several.forEach((r, i) => found.set(r, [found.get(r)[picked[i]] || found.get(r)[0]]));
    }
    for (const r of todo) {
      const w = (found.get(r) || [])[0];
      if (!w) continue;
      r.text = w.word;
      const box = r.el && r.el.querySelector(".cb-word");
      if (box) { box.value = w.word; grow(box); }
      // (how it is read, for a language not written in Latin letters: in its notes, as a looked-up word's are)
      if (w.reading && w.reading !== w.word && lang !== "ar" && !String(r.notes || "").trim()) {
        r.notes = `Reading: ${w.reading}`;
        const notes = r.el && r.el.querySelector(".cb-notes");
        if (notes) notes.value = r.notes;
      }
      setStatus(r, null);
      paintRow(r);
    }
    checkRepeats();
    return true;
  }

  $(".cb-fill").onclick = async () => {
    if (busy) return;
    busy = true;
    countUp();
    await settleVoiceTyping();  // (notes being spoken: their last words first)
    footNote(t("Filling in…"));
    try {
      if ((await fill(addableNow())) === false) { footNote(t("Nothing was filled in. Choose the words, then press Fill in again.")); return; }
      // (prototype list_kinds: a word with several meanings is chosen now, not guessed and looked over)
      if (listKindsOn && feature("sense_choice") && !(await askMeanings(addableNow()))) {
        footNote(t("Choose the meanings when you're ready: Add asks again."));
        return;
      }
      const bad = rows.filter((r) => r.status && r.status.kind === "error").length;
      footNote(bad ? t("{0} of the cards need a look: see the red notes.", bad) : t("Filled in. Look them over, then add them."), bad ? "error" : "");
    } finally {
      busy = false;
      countUp();
    }
  };

  // ---------------------------------------------------------------- adding

  $(".cb-add").onclick = async () => {
    if (busy) return;
    let list = addableNow();
    if (!list.length) return;
    busy = true;
    countUp();
    await settleVoiceTyping();  // (notes being spoken: their last words are on the card before it is saved)
    try {
      // 1. Whatever is still the app's to fill and empty (and, prototype meaning_first, the words of cards started
      // from their meaning).
      if (list.some((r) => needsAny(r, choices) || fromMeaning(r))) {
        footNote(t("Filling in…"));
        if ((await fill(list)) === false) { footNote(t("Nothing was added. Choose the words, then press Add again.")); return; }
      }
      // (a card whose word wasn't found waits, its note saying why; one whose word they have already isn't added twice)
      if (meaningFirst) { const now = addableNow(); list = list.filter((r) => wordKey(r.text) && now.includes(r)); }
      if (!list.length) { footNote(t("No word was found for these meanings: see the red notes."), "error"); return; }
      const troubled = list.filter((r) => r.status && r.status.kind === "error");
      if (troubled.length && !warned) {
        warned = true;
        for (const r of troubled) { r.open = true; paintRow(r); }
        troubled[0].el.scrollIntoView({ block: "center", behavior: "smooth" });
        footNote(t("{0} of the cards need a look (the red notes). Press Add again to add them as they are.", troubled.length), "error");
        return;
      }
      // 1b. "Which meaning?" (prototype sense_choice): see askMeanings.
      if (feature("sense_choice") && !(await askMeanings(list))) { footNote(t("Nothing was added. Choose the meanings, then press Add again.")); return; }
      // 2. The cards themselves, all in one go.
      footNote(t("Adding…"));
      for (const r of list) setStatus(r, { kind: "busy", text: t("Adding…") });
      const answer = await api("/vocab/batch", { method: "POST", body: { cards: list.map((r) => cardOf(r, { choices, folder: choices.folder })) } });
      const cards = (answer && answer.cards) || [];
      list.forEach((r, i) => { r.saved = cards[i] || null; setStatus(r, { kind: "ok", text: t("Added") }); });
      done = true;
      // (notes the learner wrote: their sound-alikes in CAPITALS teach the Mnemonic maker, in the background)
      learnFromRows(list.filter((r) => r.saved && !r.memo.auto && hasValue(r.memo)));
      // 3. Their audio: the learner's own recordings, then voices made now (Azure). A few at a time.
      const problems = [];
      // (first their pictures, prototype add_word_picture: each on its card, as its own "Add picture" puts it)
      await pool(list.filter((r) => r.saved && r.picture), 2, async (r) => {
        try {
          const card = await savePicture(r.saved.id, r.picture.blob, cleanMeta(pictureMeta(null)));
          if (card && card.picture) r.saved.picture = card.picture;
        } catch (err) {
          problems.push(r);
          setStatus(r, { kind: "error", text: t("Added, but its picture couldn't be kept: {0}", t(err && err.message ? err.message : String(err))) });
        }
      });
      const own = choices.audio !== "none" ? list.filter((r) => r.saved && r.audio.word) : [];
      const voiced = choices.audio === "auto" && azureReady(settings()) ? list.filter((r) => r.saved && !r.audio.word) : [];
      if (own.length || voiced.length) footNote(t("Keeping their audio…"));
      await pool(own, 2, async (r) => {
        setStatus(r, { kind: "busy", text: t("Keeping its audio…") });
        try {
          const made = await cardAudio({ word: r.audio.word, sentence: choices.sentence === "none" ? null : r.audio.sentence });
          const kept = await saveRecording(r.saved.id, made.blob, made.times);
          r.saved.voice = (kept && kept.voice) || JSON.stringify(made.times);
          setStatus(r, { kind: "ok", text: t("Added, with your audio") });
        } catch (err) {
          problems.push(r);
          setStatus(r, { kind: "error", text: t("Added, but its audio couldn't be kept: {0}", t(err && err.message ? err.message : String(err))) });
        }
      });
      const make = voiceMaker(settings());
      await pool(voiced, 3, async (r) => {
        setStatus(r, { kind: "busy", text: t("Making its voice…") });
        try {
          if (make) await make(r.saved);
          setStatus(r, { kind: "ok", text: t("Added, with its voice") });
        } catch (err) {
          problems.push(r);
          setStatus(r, { kind: "error", text: t("Added, but its voice couldn't be made: {0} This device's voice reads it meanwhile.", t(err && err.message ? err.message : String(err))) });
        }
      });
      onAdded(cards);
      const n = cards.length, skipped = rows.filter((r) => r.text.trim()).length - list.length;
      if (!problems.length) {
        sheet.close();
        toast(skipped ? `Added ${n} card${n === 1 ? "" : "s"}. ${skipped} repeated word${skipped === 1 ? " was" : "s were"} left out.`
          : `Added ${n} card${n === 1 ? "" : "s"}.`);
        return;
      }
      showResult(cards.length, problems);
    } catch (err) {
      footNote(err && err.message ? err.message : String(err), "error");
      for (const r of list) if (r.status && r.status.kind === "busy") setStatus(r, null);
    } finally {
      busy = false;
      countUp();
    }
  };

  /** Cards added with Memorization notes the learner wrote: the Mnemonic maker learns from their sound-alikes in
   * CAPITALS (review/ownmnemonic.js, cardtools.js learnFromNote), one card after another, and says so once in a
   * short note at the bottom of the screen (the sheet has closed by then). */
  async function learnFromRows(added) {
    const learned = [], failed = [];
    for (const r of added) {
      const v = { text: r.text.trim(), meaning: r.meaning.value, ...(r.saved || {}) };
      const got = await learnFromNote(v, "", r.memo.value, { lang, quiet: true, skip: r.made || [] });
      if (got) { learned.push(...got.learned); failed.push(...got.failed); }
    }
    if (learned.length) toast(t("Learned from {0}", learned.join(", ")), { timeout: 4000 });
    else if (failed.length === 1 && added.length === 1) toast(t("{0} doesn't sound like {1}, so nothing was learned.", failed[0], added[0].text.trim()), { timeout: 4000 });
  }

  /** Added, but some audio couldn't be kept or made: say so card by card, then close. */
  function showResult(n, problems) {
    sheet.setTitle(t("Added"));
    sheet.body.innerHTML = "";
    const res = h(`<div class="cb-result">
      <span class="cb-result-ico">${icon("check", 30)}</span>
      <p class="cb-result-head"></p>
      <ul class="cb-result-list"></ul>
      <p class="small muted">You can make their voices later in Settings → Card voices → Make them now.</p>
    </div>`);
    res.querySelector(".cb-result-head").textContent = `Added ${n} card${n === 1 ? "" : "s"}. The audio of ${problems.length} couldn't be kept or made:`;
    for (const r of problems) {
      const li = h(`<li><span class="ar" ${langAttrs(lang)}></span><span class="muted"></span></li>`);
      li.querySelector(".ar").textContent = r.text.trim();
      li.querySelector(".muted").textContent = r.status ? r.status.text : "";
      res.querySelector("ul").append(li);
    }
    sheet.body.append(res);
    foot.innerHTML = "";
    const close = h(`<div class="cb-foot-buttons"><button type="button" class="primary cb-done">Done</button></div>`);
    close.querySelector("button").onclick = () => sheet.close();
    foot.append(close);
    close.querySelector("button").focus();
  }

  // ---------------------------------------------------------------- closing

  async function beforeClose() {
    if (busy && !done) return false;  // (adding: wait for it to finish)
    if (!hasInput()) return true;
    return confirmBox(t("Leave without adding?"), t("What you typed here isn't saved yet, and will be lost."), { ok: t("Leave"), danger: true });
  }

  function cleanUp() {
    document.removeEventListener("paste", onPaste);
    otherSound();
    if (scan) scan.close();  // (the photos and their copies are let go of: nothing is kept)
    if (recording) { try { recording.ctl.stop(); } catch { /* gone */ } recording = null; }
    if (player) { player.pause(); try { URL.revokeObjectURL(player.src); } catch { /* gone */ } }
    for (const r of rows) dropPicture(r);  // (the pictures' copies are let go of: the added cards keep their own)
  }

  // ---------------------------------------------------------------- start

  $(".cb-another").onclick = () => addRow();
  drawOptions();
  const given = (Array.isArray(start) ? start : []).filter((c) => c && String(c.text || "").trim());
  if (given.length) for (const c of given) addRow(c, { open: true, focus: false });
  else addRow({}, { open: true, focus: startMode === "one" });
  if (startMode === "paste" || startMode === "scan") setMode(startMode);
  if (paste) { pasteBox.value = String(paste).replace(/\r\n?/g, "\n").trim(); setMode("paste"); preview(); dirty = true; }
  if (given.length && addNow) setTimeout(() => $(".cb-add").click(), 0);
  meaningsStatus(lang).then((st) => { dict = st; paintOptions(); }, () => {});
  return sheet;
}
