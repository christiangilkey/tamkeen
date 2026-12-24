// Settings as every device lays it out: a short home screen listing the sections, each with what
// it is set to now, a search box that finds any setting, and one screen per section
// (#/settings?s=<id>) with a way back. A section shows the few things most people change; the rest
// waits under a quiet "More options". The pages (web/js/pages/settings.js on the computer,
// mobile/src/js/pages/settings.js on the phone, iPhone and web app) fill the sections; this file is
// the frame, the search, the yes/no box and the looks. #/settings?show=<find id> opens the section
// that holds that setting and brings it into view (the Vocab page's Anki button uses show=anki).

import { esc, h } from "../app.js";
import { icon } from "../icons.js";
import { t } from "../i18n.js";
import { openModal } from "./modal.js";
import { pageGuide } from "./tour.js";
import { soundVolume } from "./soundvolume.js";
import { feature } from "../prototype.js";
import { themeDue } from "../game/theme.js";

/** The sections, in the order a learner thinks of them. */
export const SECTIONS = [
  // The web app only (the owner, 2026-11-16): a section of its own at the top, with a download for each device
  { id: "getapp", icon: "computer", title: "Get the app", about: "Tamkeen for Windows, Mac, Linux, Android and iPhone." },
  { id: "languages", icon: "page", title: "Languages", about: "The language you speak and the one you're learning." },
  // DLI students (components/dlicard.js): a section of its own (the owner's wish), no longer inside Languages
  { id: "dli", icon: "lock", title: "DLI students", about: "For students and teachers at the Defense Language Institute." },
  { id: "words", icon: "message", title: "Word definitions", about: "What you see when you tap a word." },
  { id: "listening", icon: "audio", title: "Listening & transcripts", about: "Who writes down what is said in podcasts, videos and reels." },
  { id: "voices", icon: "sound", title: "Card voices", about: "The voice that reads out flashcards without a recording." },
  { id: "reviews", icon: "vocab", title: "Review cards", about: "How many of your cards are reading checks.", prototype: "reading_share" },
  { id: "look", icon: "sun", title: "Look & feel", about: "Theme, text size and the game." },
  { id: "controller", icon: "game", title: "Controller", about: "A game controller for the whole app: choose what each button does on each screen." },
  { id: "account", icon: "cloud", title: "Account & sync", about: "Google Drive sync, and Friends." },
  { id: "apps", icon: "link", title: "Apps & connections", about: "Other apps Tamkeen works with." },
  { id: "data", icon: "data", title: "Data & updates", about: "Backups, updates and starting again." },
  // About (prototype "about_page", the owner, 2026-12-08; components/aboutpage.js): the research, Best practices
  // for DLPT and OPI scores, and the guides, moved out of Data & updates onto a page of their own
  { id: "about", icon: "learn", title: "About", about: "The research behind Tamkeen, tips to raise your scores, and how to use it.", prototype: "about_page" },
  // Every device (the owner, 2026-11-16): email the developer a problem or a question (components/contact.js)
  { id: "contact", icon: "message", title: "Contact", about: "Send a problem, a question or an idea." },
];
export const sectionInfo = (id) => SECTIONS.find((x) => x.id === id) || null;

/**
 * What the search box finds: each setting's section, its place on that screen (an element with
 * data-find="<id>"), its name, and other words people may type (lower case, English).
 * `on` limits one to some devices: "desktop", "phone" (Android, iPhone and the web app),
 * "android", "ios", "web", "vibrates" (a phone that can vibrate); `langs` to some languages being learned; `prototype` to where that prototype (prototype.js) is on.
 * tests/js/parity.test.mjs checks each one against the Settings pages of the devices it names.
 */
export const FINDS = [
  { s: "languages", id: "speak", label: "Language I speak", words: "interface translation english menus" },
  { s: "languages", id: "learn", label: "Languages I'm learning", words: "study target change switch several multiple tick add remove" },
  { s: "languages", id: "basics", label: "Count common words as seen", words: "beginner basics already know frequent" },
  { s: "languages", id: "reading", label: "Word dictionaries", words: "purple seen words stress marks download" },
  { s: "languages", id: "reading", label: "Vowel marks", words: "harakat tashkeel diacritics", langs: ["ar"] },
  { s: "languages", id: "reading", label: "Furigana", words: "kana kanji reading", langs: ["ja"] },
  { s: "languages", id: "reading", label: "Pinyin and characters", words: "tones simplified traditional", langs: ["zh"] },
  { s: "languages", id: "reading", label: "Korean readings", words: "romanization romanisation pronunciation hangul", langs: ["ko"] },
  { s: "dli", id: "dli", label: "DLI students", words: "defense language institute dli student military password unlock content course class code username share" },
  { s: "dli", id: "dliteacher", label: "I'm a DLI teacher", words: "defense language institute dli teacher instructor class classes students progress code" },
  // (the admin's switch, creators only, prototype "dli_words": dliwords.js adminCard)
  { s: "dli", id: "dliadmin", label: "Show DLI decks as a student", words: "dli admin creator decks words student view as see" },
  { s: "words", id: "mode", label: "AI explanations or built-in dictionary", words: "offline wiktionary free definitions meanings" },
  { s: "words", id: "key", label: "AI provider and API key", words: "claude gemini openai chatgpt grok key test" },
  { s: "words", id: "aimodel", label: "AI model", words: "price cost tokens cheaper faster" },
  { s: "words", id: "explain", label: "Language words are explained in", words: "definitions translation" },
  { s: "words", id: "usage", label: "Tokens used today", words: "usage cost spend" },
  { s: "words", id: "mnemonic", label: "Mnemonic maker", words: "sound-alike memory review thinking" },
  { s: "words", id: "sentencesource", label: "Example sentences: free or AI", words: "sentence example tatoeba wiktionary free no key how it works" },
  { s: "words", id: "mnemonicsource", label: "Mnemonic maker: free or AI", words: "mnemonic keyword memory trick sound-alike free no key how it works" },
  { s: "words", id: "mnemonicown", label: "Learn from my own mnemonics", words: "capitals capital letters memorization notes own mnemonic keyword sound-alike teach learn" },
  { s: "listening", id: "who", label: "Who writes the transcripts", words: "cloud transcription whisper groq openai speech" },
  { s: "listening", id: "ownmodel", label: "Thai listening model: Pathumma", words: "accuracy mistakes compare groq openai local", langs: ["th"] },
  { s: "listening", id: "ownmodel", label: "Bisaya listening model", words: "buzzasr cebuano accuracy mistakes compare groq openai local", langs: ["ceb"] },
  { s: "listening", id: "localstt", label: "Listening on this device", words: "whisper turbo private offline download model local keyless", on: ["android", "ios", "web"], prototype: "local_stt" },
  { s: "listening", id: "sttkey", label: "Transcription provider and key", words: "cloud groq openai deepgram key test" },
  { s: "listening", id: "whisper", label: "Transcription model", words: "whisper small medium large download", on: ["desktop"] },
  { s: "listening", id: "gpu", label: "GPU acceleration", words: "nvidia cuda graphics faster", on: ["desktop"] },
  { s: "listening", id: "storage", label: "Audio storage", words: "delete stream disk space downloaded", on: ["desktop"] },
  { s: "voices", id: "cardvoice", label: "Voice for cards without audio", words: "tts speech read aloud pronunciation flashcards device" },
  { s: "voices", id: "azurekey", label: "Azure Speech key and region", words: "microsoft azure neural voices dialect egyptian key test" },
  { s: "voices", id: "voiceonsave", label: "Add the voice when a word is saved", words: "azure audio automatic netflix youtube save word sentence add audio" },
  { s: "voices", id: "pictures", label: "Pictures on cards", words: "picture image photo openverse flashcard back add pictures camera", prototype: "card_pictures_openverse" },
  { s: "voices", id: "localvoice", label: "Voices on this computer", words: "piper offline download model computer queue" },
  { s: "voices", id: "dialectvoices", label: "Arabic dialect voices", words: "levantine egyptian iraqi gulf dialect accent azure pronunciation", langs: ["ar"] },
  { s: "voices", id: "latinvoice", label: "Italian voice reading Latin", words: "church ecclesiastical pronunciation italian latin", langs: ["la"] },
  { s: "reviews", id: "readingshare", label: "Reading checks", words: "percent percentage share how many often normal cards flashcards sentence underlined schedule reverse", prototype: "reading_share" },
  { s: "look", id: "theme", label: "Theme", words: "dark light night colours", on: ["desktop", "android", "ios"] }, // (the web app is always dark)
  { s: "look", id: "textsize", label: "Text size", words: "font bigger smaller larger" },
  { s: "look", id: "haptics", label: "Vibration", words: "haptics buzz vibrate", on: ["vibrates"] }, // (no iPhone or computer can)
  { s: "look", id: "game", label: "Game features", words: "creature rewards chimes sounds" },
  { s: "look", id: "sound", label: "Sound effects", words: "sounds chimes jingles mute silent quiet noise audio sfx" },
  { s: "look", id: "lighting", label: "Lighting effects", words: "light lights shadows sunlight glow lamps graphics effects slow phone battery smooth game scenes auto automatic quality", prototype: "hd_lighting" },
  { s: "look", id: "winterdecor", label: "Winter decorations", words: "snow christmas santa hat tree snowing season theme weather holiday", when: () => themeDue() }, // (only while there is a theme: game/theme.js)
  { s: "controller", id: "padconnect", label: "Connect a game controller", words: "gamepad xbox playstation switch bluetooth usb joystick" },
  { s: "controller", id: "padhow", label: "How to connect a controller", words: "gamepad pair pairing bluetooth usb cable" },
  { s: "controller", id: "padvideo", label: "Controller buttons for videos", words: "gamepad map mapping play pause buttons" },
  { s: "controller", id: "padreview", label: "Controller buttons for review cards", words: "gamepad map mapping flashcards again good" },
  { s: "controller", id: "padgeneral", label: "Controller buttons everywhere", words: "gamepad map back highlight scroll menu d-pad" },
  { s: "controller", id: "padscreens", label: "Controller buttons for each screen", words: "gamepad map home library vocab lessons books popup settings friends" },
  { s: "controller", id: "padlegend", label: "What the controller's buttons do, on screen", words: "gamepad legend hints guide xbox buttons" },
  { s: "look", id: "guides", label: "Page guides", words: "help tour tips explain buttons tutorial" },
  { s: "account", id: "drive", label: "Google Drive sync", words: "google sign account backup devices phone computer" },
  { s: "account", id: "friends", label: "Friends & sharing", words: "username online share quiz connect" },
  { s: "apps", id: "anki", label: "Anki", words: "flashcards deck addon cards", on: ["desktop"] },
  { s: "apps", id: "anki", label: "AnkiDroid", words: "flashcards deck cards", on: ["android"] },
  { s: "apps", id: "tasks", label: "Today's review as a to-do", words: "google tasks onyx calendar" },
  { s: "getapp", id: "getapp", label: "Get the app", words: "download install android iphone windows mac linux desktop computer phone apk altstore", on: ["web"] },
  { s: "data", id: "backup", label: "Your data", words: "export import backup folder zip", on: ["desktop"] },
  { s: "data", id: "updates", label: "Updates", words: "version update latest", on: ["desktop", "android", "ios"] },
  { s: "data", id: "whatis", label: "What is Tamkeen", words: "features abilities everything design research studies science sources about how it works how to use guide help getting started special techniques", prototype: "!about_page" },
  { s: "about", id: "studies", label: "Supporting studies", words: "research studies science sources evidence design why", prototype: "about_page" },
  { s: "about", id: "bestpractices", label: "Best practices", words: "tips dlpt opi scores reading listening speaking improve test exam dli advice", prototype: "about_page" },
  { s: "about", id: "howto", label: "How to use Tamkeen", words: "guide help getting started features everything", prototype: "about_page" },
  { s: "about", id: "special", label: "What makes Tamkeen special", words: "features abilities techniques different special", prototype: "about_page" },
  { s: "data", id: "changelog", label: "Changelog", words: "changelog changes versions history what's new release notes" },
  { s: "data", id: "reset", label: "Reset Tamkeen", words: "start again sign out first" },
  { s: "data", id: "privacy", label: "Privacy policy, terms and cookies", words: "privacy data terms service conditions cookies legal" },
  { s: "data", id: "about", label: "About and open-source licenses", words: "licenses licences credits version source code" },
  { s: "contact", id: "contact", label: "Contact", words: "email mail help support problem bug question feedback report idea developer" },
];

/** The search entries for this device (`where`: { desktop, phone, android, ios, web }) and study language. */
export function findsFor(where, lang) {
  return FINDS.filter((f) => (!f.on || f.on.some((o) => where[o])) && (!f.langs || f.langs.includes(lang))
    && prototypeFits(f.prototype) && (!f.when || f.when()));  // (a prototype's setting: found only where it is on, prototype.js)
}

/** A section's or search entry's `prototype`: none, "<id>" (shown only where it is on) or "!<id>" (only where it is
 * off: the old place of something the prototype moves). */
export const prototypeFits = (id) => !id || (id.startsWith("!") ? !feature(id.slice(1)) : feature(id));

/** The section that holds a setting found by `show` (a data-find id), or "". */
export const sectionOfFind = (show) => (FINDS.find((f) => f.id === show) || {}).s || "";

// Typed words match a setting's name in English or in the interface's language, whatever the accents.
const fold = (s) => String(s || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

let cameFromHome = false; // the section was opened from the home screen, so "back" can go back there

function rowHtml({ href, ic, name, sum = "", s = "" }) {
  return `<a class="set-row" href="${href}" ${s ? `data-s="${s}"` : ""}>
    <span class="set-ico">${icon(ic, 22)}</span>
    <span class="set-text"><span class="set-name">${esc(name)}</span><span class="set-sum">${esc(sum)}</span></span>
    <span class="set-chev">${icon("chevron", 18)}</span></a>`;
}

/** One summary line under a section on the home screen: parts, each { text, warn }. */
function paintSummary(el, parts) {
  if (!parts) return;
  const list = (Array.isArray(parts) ? parts : [parts]).filter((p) => p && p.text);
  if (!list.length) return;
  el.innerHTML = list.map((p) => `<span class="${p.warn ? "set-warn" : ""}">${esc(p.text)}</span>`).join(`<span aria-hidden="true"> · </span>`);
}

// The sound volume sliders are on the home screen itself, under the search (the owner, 2026-11-17: "the app sounds
// volume bar should go on the top here right under search settings"). Searching for them keeps them in view and rings them.
const VOLUME_WORDS = "sound volume loud louder quiet quieter softer level sounds voice audio chimes mute";

/**
 * The home screen. `summaries` = { sectionId: () => parts or a promise of them } (what the section
 * is set to now); `abouts` = { sectionId: text } replaces a section's own line on this device;
 * `finds` = this device's search entries (findsFor). `hide` = sections this device doesn't have.
 */
export function settingsHome(view, { summaries = {}, abouts = {}, finds = [], hide = [] } = {}) {
  cameFromHome = false;
  const shown = SECTIONS.filter((x) => !hide.includes(x.id) && prototypeFits(x.prototype));
  const page = h(`<div class="page settings set-v2">
    <div class="set-head"><h1>Settings</h1></div>
    <label class="set-search">${icon("search", 18)}
      <input type="search" id="set-find" placeholder="Search settings" aria-label="Search settings" autocomplete="off" spellcheck="false"></label>
    <section class="card set-card set-volume" id="sound-volume"></section>
    <nav class="card set-list" aria-label="Settings">${shown.map((x) =>
      rowHtml({ href: `#/settings?s=${x.id}`, ic: x.icon, name: x.title, sum: abouts[x.id] || x.about, s: x.id })).join("")}</nav>
    <div class="card set-list set-results" hidden></div>
    <p class="set-none muted" hidden>Nothing found. Try another word.</p>
  </div>`);
  view.append(page);
  const volume = page.querySelector("#sound-volume");
  soundVolume(volume, { short: true });
  pageGuide("settings", page, [ // the "?" in the top bar
    { target: ".set-search", title: "Find a setting", text: "Type a word (voice, dark, key…) to go straight to the setting." },
    { target: "nav.set-list", title: "The sections", text: "Settings are grouped: your languages, how words are explained, listening, card voices, the look, your account… Under each name, what it is set to now." },
  ]);
  const list = page.querySelector("nav.set-list");
  const results = page.querySelector(".set-results");
  const none = page.querySelector(".set-none");
  for (const x of shown) {
    const fn = summaries[x.id];
    if (!fn) continue;
    const el = list.querySelector(`[data-s="${x.id}"] .set-sum`);
    Promise.resolve().then(fn).then((parts) => paintSummary(el, parts)).catch(() => {});
  }
  page.addEventListener("click", (e) => { if (e.target.closest(".set-row")) cameFromHome = true; });

  const input = page.querySelector("#set-find");
  input.addEventListener("input", () => {
    const words = fold(input.value).split(/\s+/).filter(Boolean);
    list.hidden = words.length > 0;
    const forVolume = words.length > 0 && words.every((w) => fold([VOLUME_WORDS, t("Sound volume")].join(" ")).includes(w));
    volume.classList.toggle("set-found", forVolume);
    if (!words.length) { results.hidden = true; none.hidden = true; return; }
    const hits = finds.filter((f) => {
      const sec = sectionInfo(f.s);
      if (!sec || hide.includes(f.s) || !prototypeFits(sec.prototype)) return false;
      const hay = fold([f.label, t(f.label), sec.title, t(sec.title), f.words].join(" "));
      return words.every((w) => hay.includes(w));
    });
    results.innerHTML = hits.map((f) => rowHtml({ href: `#/settings?s=${f.s}&show=${f.id}`, ic: sectionInfo(f.s).icon,
                                                  name: f.label, sum: sectionInfo(f.s).title })).join("");
    results.hidden = !hits.length;
    none.hidden = hits.length > 0 || forVolume; // (the sliders above are what was looked for)
  });
  // Enter opens the first thing found.
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const first = results.hidden ? null : results.querySelector(".set-row");
    if (first) { cameFromHome = true; location.hash = first.getAttribute("href"); }
  });
  return page;
}

/** One section's screen: a way back, its name and line, and an empty body to fill. */
export function sectionPage(view, id, { about } = {}) {
  const sec = sectionInfo(id);
  const page = h(`<div class="page settings set-v2" data-section="${esc(id)}">
    <a class="set-back" href="#/settings">${icon("chevron", 18)}<span>Settings</span></a>
    <div class="set-head"><h1>${esc(sec.title)}</h1><p>${esc(about || sec.about)}</p></div>
    <div class="set-body"></div>
  </div>`);
  pageGuide("settings-section", page, [ // the "?" in the top bar
    { target: ".set-body", title: sec.title, text: "Changes here are saved straight away: there is no Save button. They reach your other devices with your other settings." },
    { target: ".set-more", title: "More options", text: "Tap a line with an arrow to open its extra options." },
    { target: ".set-back", title: "Back", text: "Back to all the settings." },
  ]);
  // Back the way the user came (so the phone's own back button doesn't return here), else to the list.
  page.querySelector(".set-back").addEventListener("click", (e) => {
    if (!cameFromHome) return;
    e.preventDefault();
    cameFromHome = false;
    history.back();
  });
  view.append(page);
  return { page, body: page.querySelector(".set-body") };
}

/** A quiet "More options" fold holding the things only some people need (HTML in, HTML out). */
export function moreOptions(inner, { label = "More options", find = "" } = {}) {
  return `<details class="set-more" ${find ? `data-find="${find}"` : ""}><summary>${icon("chevron", 16)}<span>${esc(label)}</span></summary>
    <div class="set-more-body stack">${inner}</div></details>`;
}

/** Bring the setting `show` (a data-find id) into view, opening any fold it is in, and ring it a moment.
 * Twice: the parts above it are still filling in when the screen opens, and push it down as they grow. */
export function revealFind(root, show) {
  if (!show) return;
  const go = (ring) => {
    const el = root.querySelector(`[data-find~="${CSS.escape(show)}"]`);
    if (!el || !el.isConnected) return;
    for (let d = el.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true;
    if (el.tagName === "DETAILS") el.open = true;
    el.scrollIntoView({ block: "center" });
    if (ring) {
      el.classList.remove("set-found");
      void el.offsetWidth; // (so the ring plays again)
      el.classList.add("set-found");
    }
  };
  setTimeout(() => go(false), 60);
  setTimeout(() => go(true), 500);
}

/** The in-app yes/no box (components/modal.js), here too for the Settings pages that import it from here. */
export { confirmBox } from "./modal.js";

// ---------- looks ----------
// Added once, here rather than in app.css, so they come and go with this file and work the same in
// the computer's, the phone's and the web app's pages. Plain solid surfaces: no shadows, no
// gradients, no coloured bars; one centred column.
if (typeof document !== "undefined" && !document.getElementById("settings-css")) {
  const style = document.createElement("style");
  style.id = "settings-css";
  style.textContent = `
    .set-v2 { max-width: 680px; margin: 0 auto; }
    .set-v2 .card { box-shadow: none; }
    /* A section of a settings page: space and a heading set it apart, a line above it; no frame (DESIGN.md). */
    .set-v2 .set-body section.card { margin: 0; padding: var(--s-24) 0; background: transparent; border: 0; border-top: 1px solid var(--line); border-radius: 0; }
    .set-v2 .set-body section.card:first-of-type { border-top: 0; padding-top: var(--s-8); }
    .set-head { text-align: center; margin: var(--s-4) 0 var(--s-16); }
    .set-head h1 { font-size: var(--fs-26); margin: 0; }
    .set-head p { color: var(--ink-2); margin: var(--s-8) auto 0; max-width: 460px; font-size: var(--fs-16); }
    .set-search { position: relative; display: block; margin-bottom: var(--s-16); }
    .set-search .ic { position: absolute; inset-inline-start: 16px; top: 50%; transform: translateY(-50%); color: var(--ink-2); pointer-events: none; }
    .set-v2 .set-search input { width: 100%; min-height: 48px; padding-inline-start: var(--s-48); font-size: var(--fs-16); }
    /* The list of sections: rows with a line between them, on the page (no card, no tinted squares). */
    .set-list { padding: 0; overflow: hidden; background: transparent; border: 0; border-radius: 0; border-block: 1px solid var(--line); }
    .set-row { display: flex; align-items: center; gap: var(--s-16); padding: var(--s-12) 0; min-height: 72px; color: var(--ink); }
    .set-row + .set-row { border-top: 1px solid var(--line); }
    .set-row:hover { text-decoration: none; }
    .set-row:hover .set-name { color: var(--teal); }
    .set-row:focus-visible { outline-offset: -2px; }
    .set-ico { width: 24px; display: grid; place-items: center; flex: none; color: var(--ink-2); }
    .set-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--s-4); }
    .set-name { font-weight: 600; font-size: var(--fs-16); }
    .set-sum { font-size: var(--fs-14); color: var(--ink-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .set-warn { color: var(--danger); font-weight: 600; }
    .set-chev { color: var(--ink-2); display: inline-flex; }
    [dir="rtl"] .set-chev .ic { transform: rotate(180deg); }
    .set-none { text-align: center; padding: var(--s-24) 0; }
    .set-back { display: inline-flex; align-items: center; gap: var(--s-4); font-weight: 600; padding: var(--s-8) var(--s-12) var(--s-8) 0; margin-bottom: var(--s-4); }
    .set-back .ic { transform: rotate(180deg); }
    [dir="rtl"] .set-back .ic { transform: none; }
    .set-back:hover { text-decoration: none; }
    .getapp-h { font-size: var(--fs-16); margin: var(--s-8) 0 0; }
    .getapp-gains { margin: 0; padding-inline-start: var(--s-24); display: grid; gap: var(--s-4); font-size: var(--fs-14); line-height: var(--lh-text); }
    .set-v2 .card h2 { font-size: var(--fs-20); margin: 0 0 var(--s-4); }
    .set-v2 .card h3 { font-size: var(--fs-16); margin: 0 0 var(--s-4); }
    .set-hint { font-size: var(--fs-14); color: var(--ink-2); margin: 0 0 var(--s-12); }
    .set-more { border-top: 1px solid var(--line); margin-top: var(--s-16); }
    .set-more > summary { list-style: none; cursor: pointer; display: flex; align-items: center; gap: var(--s-8);
      padding: var(--s-12) 0 var(--s-4); color: var(--ink-2); font-weight: 600; font-size: var(--fs-14); width: fit-content; }
    .set-more > summary::-webkit-details-marker { display: none; }
    .set-more > summary:hover { color: var(--ink); }
    .set-more > summary .ic { transform: rotate(90deg); transition: transform .15s ease; }
    .set-more[open] > summary .ic { transform: rotate(-90deg); }
    .set-more-body { padding-top: var(--s-12); }
    .set-info > summary { cursor: pointer; color: var(--ink-2); font-size: var(--fs-14); text-decoration: underline; width: fit-content; }
    .set-info[open] > summary { margin-bottom: var(--s-8); }
    .set-info { font-size: var(--fs-14); }
    .set-seg { display: flex; gap: var(--s-4); padding: var(--s-4); border-radius: var(--r-s); background: var(--surface-2); }
    .set-seg label { flex: 1; position: relative; display: flex; align-items: center; justify-content: center; min-height: 40px;
      border-radius: var(--r-s); cursor: pointer; font-weight: 600; color: var(--ink-2); user-select: none; }
    .set-seg input { position: absolute; opacity: 0; pointer-events: none; }
    .set-seg label:has(input:checked) { background: var(--surface); color: var(--ink); }
    .set-seg label:has(input:focus-visible) { outline: 2px solid var(--teal); outline-offset: 1px; }
    .set-slider { display: flex; align-items: center; gap: var(--s-12); flex-wrap: wrap; }
    .set-slider > label { flex: 1 1 100%; font-weight: 600; font-size: var(--fs-14); }
    .set-slider input[type=range] { flex: 1; min-width: 0; accent-color: var(--teal); }
    .set-slider output { min-width: 44px; text-align: end; font-variant-numeric: tabular-nums; color: var(--ink-2); }
    .set-sample { text-align: center; padding: var(--s-12) var(--s-12); margin: var(--s-8) 0 var(--s-16); border-radius: var(--r-s); background: var(--surface-2); overflow-wrap: anywhere; }
    .set-state { display: flex; align-items: center; gap: var(--s-12); flex-wrap: wrap; padding: var(--s-12) var(--s-16); border-radius: var(--r-s); background: var(--surface-2); }
    .set-state strong { overflow-wrap: anywhere; }
    .set-actions { display: flex; gap: var(--s-8); flex-wrap: wrap; margin-top: var(--s-12); }
    .set-sub { border-top: 1px solid var(--line); margin-top: var(--s-16); padding-top: var(--s-16); }
    .stack > .set-hint { margin-bottom: 0; }
    .stack > h2 + .set-hint { margin-top: 0; }
    .set-found { animation: set-ring 1.8s ease-out; border-radius: var(--r-s); }
    .set-v2 .set-volume { background: transparent; border: 0; border-radius: 0; padding: 0 0 var(--s-24); }
    .set-volume h2 { font-size: var(--fs-16); }
    @keyframes set-ring { 0%, 40% { outline: 3px solid var(--teal); outline-offset: 3px; } 100% { outline: 3px solid transparent; outline-offset: 3px; } }
    .ai-more { display: flex; flex-direction: column; gap: var(--s-12); }
    .ai-more-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--s-8) var(--s-16); align-items: end; }
    .ai-more .ai-use, .ai-more .ai-mnemo { padding-top: var(--s-12); }
    .def-mode .badge { vertical-align: 1px; }
    .ai-more .model-btn .badge { display: none; } /* no room beside the price; the list still shows it */
    .set-v2 .lex-row { margin-top: 0; }
    .set-v2 .lex-row:not([hidden]) ~ .lex-row:not([hidden]) { margin-top: var(--s-12); padding-top: var(--s-12); border-top: 1px solid var(--line); }
    @media (max-width: 640px) { .ai-more-row { grid-template-columns: minmax(0, 1fr); } }
    @media (max-width: 480px) {
      .set-head h1 { font-size: var(--fs-26); }
      .set-row { padding: var(--s-12) var(--s-16); gap: var(--s-12); min-height: 66px; }
      .set-ico { width: 38px; height: 38px; }
    }
  `;
  document.head.append(style);
}
