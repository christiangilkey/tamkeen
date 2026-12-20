// The first time the app is opened: four boxes, one after the other.
//   1. What is your native language? (Asked in every language; from then on the app's own words
//      are in that one, and the AI explains words in it: see i18n.js.)
//   2. Which language are you learning? (English is offered to everyone who speaks another one.)
//   3. Have you already started, or are you a complete beginner? (For someone who has started,
//      the language's 1000 most common words count as already seen: see commonwords.js.)
//   4. Tapping a word works at once (the free built-in dictionary); an AI key adds what the word means
//      in its sentence, and where to set one (Gemini, with its free allowance, is the first suggested).
// Shared by the desktop app and the phone (each shows it from its welcome screen).

import { esc, h, state, saveSettings, toast } from "../app.js";
import { LANGUAGES, isLanguage, langAttrs } from "../languages.js";
import { PROVIDERS } from "../definer.js";
import { COMMON_WORDS, addCommonWords, commonWords } from "../commonwords.js";
import { SPEAK_QUESTION, UI_LANGUAGES, UI_LANGUAGE_CODES, isUiLanguage, startTranslating, uiLanguage } from "../i18n.js";
import { languagePicker, speakPicker } from "./langpicker.js";
import { showKeyHelp } from "./keyhelp.js";
import { openModal } from "./modal.js";
import { feature, prototypeTaps } from "../prototype.js";
import { DLI_LANGUAGES, dliState } from "../dli.js";

/** The app's language as the phone or computer has it set (navigator.languages), when the app can be shown in it;
 *  else English. */
export function deviceUiLanguage(list = typeof navigator === "undefined" ? [] : (navigator.languages || [navigator.language])) {
  for (const tag of list || []) {
    let code = String(tag || "").toLowerCase().split(/[-_]/)[0];
    if (code === "fil") code = "tl"; // (Filipino: the app's Tagalog)
    if (isUiLanguage(code)) return code;
  }
  return "en";
}

/** The owner's secret switch for prototype mode (prototype.js), also on the first box: so a fresh device can try the
 *  new first run. Five quick taps on the box's question; the page then starts again with it. */
function secretSwitch(el) {
  prototypeTaps(el, (said) => { toast(said); setTimeout(() => location.reload(), 1500); });
}

/**
 * The user speaks this language: save it, show the app in it, and have the AI explain words in it
 * (unless they had already picked an explanation language of their own in Settings).
 * Going from one translation to another reloads the page (the English is not kept on screen).
 */
export async function chooseUiLanguage(code) {
  const s = state.status.settings;
  const before = isUiLanguage(s.ui_language) ? s.ui_language : "en";
  const values = { ui_language: code };
  if (!s.definer_language || s.definer_language === UI_LANGUAGES[before].name) values.definer_language = UI_LANGUAGES[code].name;
  // (The language being learned stays, even when it is this one: there must always be one, and the
  // learn list keeps showing it until another is picked.)
  try {
    await saveSettings(values);
  } catch (e) {
    toast(e.message || "Couldn't change the language.", { error: true });
    throw e;
  }
  if (uiLanguage() === code) return;
  if (uiLanguage() === "en") await startTranslating(code);
  else location.reload();
}

/** Has this person been through the boxes (or used the app since before they existed)? */
export const needsOnboarding = (settings) => !settings.onboarded || !isLanguage(settings.study_language);

let running = null; // the boxes are on screen (the welcome page can be drawn twice)

/** Show the boxes. Resolves when the last one is answered. */
export function runOnboarding() {
  running ||= ask().finally(() => { running = null; });
  return running;
}

/**
 * The quick first run (prototype "quick_start", the owner's pick, 2026-12-01: "B"): one box. The app's own language is
 * taken from the device, with a switch on the same box to change it; one tap on the language to learn and the app opens.
 * Beginner or not moves to Content's Words (components/knowsome.js), and the AI key is explained at the first tapped
 * word (components/firsttips.js).
 * Someone new who came by the DLI students' link (learntamkeen.com/dli, prototype "dli_link") has "I'm a DLI student"
 * ticked already: their box asks which language they study at DLI, once for both. "All languages" is the way out for someone
 * who isn't a DLI student: the tick goes and the usual box shows.
 */
function quick(modal, resolve) {
  const settings = () => state.status.settings;
  let speaks = isUiLanguage(settings().ui_language) ? settings().ui_language : "";
  let done = false;
  const atDli = () => feature("dli_link") && dliState(settings()).student && !settings().onboarded;
  function paint() {
    const dli = atDli();
    modal.body.innerHTML = "";
    modal.body.scrollTop = 0;
    modal.setTitle(dli ? "Which language are you studying at DLI?" : "Which language are you learning?");
    const box = h(`<div class="stack">
      <label class="ob-applang"><span>App language</span>
        <select>${UI_LANGUAGE_CODES.map((c) => `<option value="${c}" lang="${c}"${c === (speaks || "en") ? " selected" : ""}>${esc(UI_LANGUAGES[c].native)}</option>`).join("")}</select></label>
      <div id="ob-lang"></div>
      <button type="button" class="link ob-all"${dli ? "" : " hidden"}>All languages</button>
      <p class="small muted">By continuing, you agree to Tamkeen's <a href="https://christiangilkey.github.io/tamkeen/terms.html" target="_blank" rel="noopener">Terms of Service</a> and <a href="https://christiangilkey.github.io/tamkeen/privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.</p>
    </div>`);
    box.querySelector(".ob-all").onclick = async () => {
      try { await saveSettings({ dli_student: "" }); } catch { return; }
      paint();
    };
    box.querySelector("select").onchange = async (e) => {
      speaks = e.target.value;
      try { await chooseUiLanguage(speaks); } catch { return; } // (another translation: the page starts again in it)
      paint();
    };
    box.querySelector("#ob-lang").append(languagePicker("", async (code) => {
      if (done) return;
      done = true;
      try {
        await saveSettings({ study_language: code, onboarded: true, ...(dli ? { dli_language: code } : {}) });
      } catch {
        done = false;
        return;
      }
      modal.close();
      window.dispatchEvent(new CustomEvent("tamkeen:onboarded", { detail: { lang: code, level: "" } }));
      resolve({ lang: code, level: "", dli });
    }, { speaks: speaks || "en", only: dli ? DLI_LANGUAGES : null }));
    modal.body.append(box);
  }
  paint();
  secretSwitch(modal.el.querySelector("h2"));
  // A new device: the app in the device's own language straight away (the switch above changes it).
  if (!speaks) {
    speaks = deviceUiLanguage();
    chooseUiLanguage(speaks).then(paint, () => {});
  }
}

function ask() {
  return new Promise((resolve) => {
    const modal = openModal({ canClose: false });
    if (feature("quick_start")) { quick(modal, resolve); return; }
    // The four boxes are one height, with Next and Back on the bottom edge (app.css .ob-box; the owner's pick,
    // 2026-12-01: "Fix all issues like this where things shift when selecting a response"): each box used to be as
    // tall as what was in it, so Next landed 200 to 480px away from where it had just been tapped, and on the first
    // two boxes it sat under the list, below the screen.
    modal.el.querySelector(".modal-box").classList.add("ob-box");
    const settings = () => state.status.settings;
    let speaks = isUiLanguage(settings().ui_language) ? settings().ui_language : "";
    let lang = isLanguage(settings().study_language) && settings().study_language !== speaks ? settings().study_language : "";
    let level = settings().study_level || "";
    // (after a reload for a new language, carry on from the second box)
    let step = speaks ? 1 : 0;

    const dots = () => `<div class="ob-steps" aria-label="Step ${step + 1} of 4">${[0, 1, 2, 3].map((n) =>
      `<i class="${n === step ? "on" : n < step ? "done" : ""}"></i>`).join("")}</div>`;
    const go = (n) => { step = n; paint(); };

    function paint() {
      modal.body.innerHTML = "";
      modal.body.scrollTop = 0; // each box opens at its top (the first box's list leaves it scrolled down)
      if (step === 0) {
        modal.setTitle("");
        const box = h(`<div class="stack">
          <div class="ob-speak">${UI_LANGUAGE_CODES.map((c) =>
            `<p lang="${c}" dir="${UI_LANGUAGES[c].dir}">${esc(SPEAK_QUESTION[c])}</p>`).join("")}</div>
          <div id="ob-speak"></div>
          <div class="row ob-nav">${dots()}<span class="spacer"></span>
            <button type="button" class="primary big" id="ob-next" ${speaks ? "" : "disabled"}><span class="ob-word">Next →</span><span class="ob-word ob-word-other" aria-hidden="true">Got it</span></button></div>
        </div>`);
        box.querySelector("#ob-speak").append(speakPicker(speaks, async (code) => {
          speaks = code;
          if (lang === code) lang = "";
          box.querySelector("#ob-next").disabled = false;
          await chooseUiLanguage(code);
        }));
        box.querySelector("#ob-next").onclick = () => go(1);
        secretSwitch(box.querySelector(".ob-speak"));
        modal.body.append(box);
      } else if (step === 1) {
        modal.setTitle("Which language are you learning?");
        const box = h(`<div class="stack">
          <div id="ob-lang"></div>
          <p class="small muted">This sets what the app listens for, how words are explained, and which way the text runs.
            You can change it later in Settings.</p>
          <p class="small muted">By continuing, you agree to Tamkeen's <a href="https://christiangilkey.github.io/tamkeen/terms.html" target="_blank" rel="noopener">Terms of Service</a> and <a href="https://christiangilkey.github.io/tamkeen/privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.</p>
          <div class="row ob-nav">${dots()}<span class="spacer"></span>
            <button type="button" class="ghost" id="ob-back">← Back</button>
            <button type="button" class="primary big" id="ob-next" ${lang ? "" : "disabled"}><span class="ob-word">Next →</span><span class="ob-word ob-word-other" aria-hidden="true">Got it</span></button></div>
        </div>`);
        box.querySelector("#ob-lang").append(languagePicker(lang, async (code) => {
          lang = code;
          box.querySelector("#ob-next").disabled = false;
          await saveSettings({ study_language: code });
        }, { speaks }));
        box.querySelector("#ob-back").onclick = () => go(0);
        box.querySelector("#ob-next").onclick = () => go(2);
        modal.body.append(box);
      } else if (step === 2) {
        const name = LANGUAGES[lang].name;
        modal.setTitle(`Have you already started learning ${name}?`);
        const box = h(`<div class="stack">
          <div class="ob-choices" role="radiogroup">
            <button type="button" class="ob-choice" role="radio" data-level="beginner" aria-checked="${level === "beginner"}">
              <strong>I'm a complete beginner</strong>
              <span class="small">Every word is new to me.</span></button>
            <button type="button" class="ob-choice" role="radio" data-level="started" aria-checked="${level === "started"}">
              <strong>I've already started</strong>
              <span class="small">Count the ${COMMON_WORDS} most common ${esc(name)} words as words I already know,
                so the app doesn't treat them as new.</span>
              <span class="ob-sample ar" ${langAttrs(lang)}></span></button>
          </div>
          <div class="row ob-nav">${dots()}<span class="spacer"></span>
            <button type="button" class="ghost" id="ob-back">← Back</button>
            <button type="button" class="primary big" id="ob-next" ${level ? "" : "disabled"}><span class="ob-word">Next →</span><span class="ob-word ob-word-other" aria-hidden="true">Got it</span></button></div>
        </div>`);
        commonWords(lang).then((words) => {
          // (a right-to-left language's own comma: و، به، در)
          const comma = LANGUAGES[lang].unspaced ? "、" : LANGUAGES[lang].dir === "rtl" ? "، " : ", ";
          if (words.length) box.querySelector(".ob-sample").textContent = `${words.slice(0, 8).join(comma)}…`;
        });
        for (const b of box.querySelectorAll(".ob-choice")) {
          b.onclick = () => {
            level = b.dataset.level;
            for (const o of box.querySelectorAll(".ob-choice")) o.setAttribute("aria-checked", String(o === b));
            box.querySelector("#ob-next").disabled = false;
          };
        }
        box.querySelector("#ob-back").onclick = () => go(1);
        box.querySelector("#ob-next").onclick = () => go(3);
        modal.body.append(box);
      } else {
        modal.setTitle("Tap any word to see what it means");
        const names = Object.values(PROVIDERS).map((p) => p.short);
        const box = h(`<div class="stack">
          <p>That works straight away: a free built-in dictionary shows the word's usual meanings.</p>
          <p>For more, add an <strong>AI key</strong>. Then Tamkeen also tells you what the word means <em>in that sentence</em>,
            with its grammar and idioms. An API key is a kind of password from an AI provider's website
            (${esc(names.slice(0, -1).join(", "))} or ${esc(names[names.length - 1])}). You pay the provider directly, a fraction of a cent
            a word, and <strong>Gemini has a free allowance</strong>.</p>
          <p class="ob-where">Add a key now or later in <strong>Settings → Word definitions (AI)</strong>.</p>
          <p class="ob-helprow"><button type="button" id="ob-help">How do I get a key?</button></p>
          <div class="row ob-nav">${dots()}<span class="spacer"></span>
            <button type="button" class="ghost" id="ob-back">← Back</button>
            <button type="button" class="primary big" id="ob-done"><span class="ob-word">Got it</span><span class="ob-word ob-word-other" aria-hidden="true">Next →</span></button></div>
        </div>`);
        box.querySelector("#ob-back").onclick = () => go(2);
        // (Gemini first, for its free allowance, unless a key is already set for the chosen provider)
        box.querySelector("#ob-help").onclick = () => {
          const chosen = settings().definer_provider;
          showKeyHelp(settings()[`llm_key_${chosen}`] ? chosen : "gemini");
        };
        box.querySelector("#ob-done").onclick = async (e) => {
          e.target.disabled = true;
          try {
            if (level === "started") await addCommonWords(lang); // (Arabic waits for its dictionaries)
            await saveSettings({ onboarded: true, study_level: level });
          } catch (err) {
            e.target.disabled = false;
            return;
          }
          modal.close();
          window.dispatchEvent(new CustomEvent("tamkeen:onboarded", { detail: { lang, level } }));
          resolve({ lang, level });
        };
        modal.body.append(box);
      }
    }
    paint();
  });
}
