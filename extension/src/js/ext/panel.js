// Tamkeen for Netflix: the subtitle bar and the transcript sidebar, shown over a Netflix watch page
// (content/netflix.js puts this page in a frame there). Modelled on Tamkeen's YouTube player:
//   - Netflix's own player keeps playing the video; its picture fills the space the bar and the
//     sidebar leave (the "video box"), and nothing of Tamkeen is ever drawn over it;
//   - the bar along the bottom shows the current subtitle line as words you can tap, and Tamkeen's
//     controls (play/pause, back and ahead 5 seconds, speed, quick or detailed lookups);
//   - the sidebar on the right shows the whole transcript, the current line highlighted and kept in
//     view; tapping a line plays from there; it folds away to a slim tab for the full width;
//   - a tapped word opens Tamkeen's word popup (meaning, Save, play the word or sentence again),
//     docked in the sidebar or just above the bar, so the video gets shorter instead of covered.
// The subtitles are Netflix's own: those chosen in Netflix's player. js/netflix-player.js chooses the
// language being learned once per title (and again when Tamkeen's language changes); the viewer may
// pick another soundtrack or other subtitles (or none) in the bar's Audio and Subtitles menus, kept
// for that title. Netflix's player then downloads that subtitle file, the background part catches it
// and hands it over (background.js), and the bar, the transcript and the word lookups follow it (in
// its language). Saved words and the title wait in the extension's storage until the web app takes
// them into the library (web/js/extbridge.js). Words never seen before are purple, as in the web app (its
// list of seen words comes over with the settings); a tap makes a word seen, a hold marks it known (or new
// again), and those go back to the web app too.
import { esc, h, toast } from "../app.js";
import { seenWords } from "../lexicon/seen.js";
import { kv, known, loadSettings, settings } from "../store.js";
import { startTranslating, t } from "../i18n.js";
import { icon } from "../icons.js";
import { sentenceStart } from "../sentencestart.js";
import { isLanguage, joinWords, setLang } from "../languages.js";
import { activeWordIndex, formatTime, isPunctuated, spokenSentence } from "../wordlookup.js";
import { createWordBubble, pauseAfterWord } from "../components/wordbubble.js";
import { phrasePicker } from "../components/phrasepick.js";
import { isPhrase, phraseText } from "../phrase.js";
import { lookupToggle } from "../components/lookupmode.js";
import { getDefinition } from "../define-service.js";
import { markWord } from "../definer.js";
import { baseLanguage, bestSubtitles, captionLines, cleanInfo, displayTitle, selectedSubtitles } from "../netflix-ttml.js";
import { languageName, subtitleNote } from "../netflix.js";
import { SEEN_LIST, TITLE_KEY, WORD_KEY, savedWord, watchedTitle } from "../extbridge.js";
import { loadCover, saveCover, track } from "../playcover.js";
import { applySettings, flash as flashIn, followSettings, pagePort, savedFoot, stuckHelp, transcriptWords, wordsHtml as wordsOf } from "./common.js";
import { PATIENCE, netflixStep, stepClock, stuckText } from "./stuck.js";
import { CONFIG } from "./config.js";

// ---------- the private line to the page (opened by content/netflix.js with this page's token) ----------
// (Its messages wait until this page is drawn: see the end.)
const page = pagePort();
const send = page.send;
const cmd = (name, value = 0) => send({ type: "cmd", name, value });

// ---------- what is known ----------
const SIDE_KEY = "tkSideOpen";
const S = {
  id: "", since: 0, player: null, at: 0,      // the title in the page, and the player's last state
  files: [], fileKey: "", infos: {},            // subtitle files caught in this tab; titles' names
  want: null, wantKey: "", wantSince: 0,        // the subtitles chosen in Netflix's player (selectedSubtitles)
  fileBase: "", cacheTried: false,              // the language of the lines shown; looked in the cache yet
  lang: "", lines: [], n: 0,                    // the transcript shown (lang: the Tamkeen language, "" if not one)
  starts: new Float64Array(0), ends: new Float64Array(0), segOf: new Int32Array(0), texts: [],
  segFirst: [], segLast: [],
  curSeg: -1, curWord: -1, capSeg: -1, capLock: -1,
  clipEnd: null, userScrolled: 0, seeking: false, titleSaved: "",
  seen: null,                                   // the words' seen colours (lexicon/seen.js seenWords)
};
const savedHere = new Set();

// ---------- the page ----------
await loadSettings();
applySettings();

const root = document.getElementById("tk");
root.innerHTML = `
  <aside class="side" id="side">
    <div class="side-head">
      <button type="button" class="ghost icon" id="fold" title="Hide the transcript (T)" aria-label="Hide the transcript">${icon("chevron", 18)}</button>
      <div class="side-what"><div class="nf-name" dir="auto"></div><div class="nf-sub small muted" dir="auto"></div></div>
    </div>
    <div class="side-notes" id="notes"></div>
    <div class="lines" id="lines"></div>
    <div class="side-pop" id="side-pop"></div>
    <div class="side-foot" id="foot" hidden></div>
  </aside>
  <button type="button" class="side-tab" id="tab" hidden title="Show the transcript (T)" aria-label="Show the transcript">${icon("chevron", 16)}</button>
  <section class="bar" id="bar">
    <div class="bar-menu" id="bar-menu" hidden></div>
    <div class="bar-pop" id="bar-pop"></div>
    <div class="cap" id="cap"></div>
    <div class="bar-note small" id="bar-note" hidden></div>
    <div class="seekrow"><span id="cur">0:00</span><input type="range" id="seek" min="0" max="1" step="0.1" value="0" aria-label="Seek"><span id="dur">0:00</span></div>
    <div class="ctl">
      <div class="ctl-side"></div>
      <div class="ctl-main">
        <button type="button" id="restart" title="Back to the start of the sentence (R)" aria-label="Back to the start of the sentence">${icon("sentence-start", 18)}</button>
        <button type="button" id="back" title="Back 5 seconds (←)" aria-label="Back 5 seconds">${icon("back", 18)}<span>5</span></button>
        <button type="button" id="play" class="play primary" title="Play/Pause (Space)" aria-label="Play">${icon("play", 20)}</button>
        <button type="button" id="ahead" title="Forward 5 seconds (→)" aria-label="Forward 5 seconds"><span>5</span>${icon("ahead", 18)}</button>
        <select id="speed" title="Playback speed">${[0.5, 0.75, 0.9, 1, 1.25, 1.5].map((x) => `<option value="${x}">${x}×</option>`).join("")}</select>
      </div>
      <div class="ctl-side end">
        <button type="button" class="ghost icon" id="audio-btn" title="Audio" aria-label="Audio" aria-haspopup="menu" aria-expanded="false" disabled>${icon("sound", 18)}</button>
        <button type="button" class="ghost icon" id="subs-btn" title="Subtitles" aria-label="Subtitles" aria-haspopup="menu" aria-expanded="false" disabled>${icon("subtitles", 18)}</button>
        <button type="button" class="ghost icon" id="side-btn" title="Show or hide the transcript (T)" aria-label="Transcript">${icon("transcript", 18)}</button>
        <button type="button" class="ghost icon" id="full" title="Full screen (F)" aria-label="Full screen">${icon("fullscreen", 18)}</button>
        <button type="button" class="ghost icon" id="leave" title="Back to Netflix's titles" aria-label="Back to Netflix's titles">${icon("leave", 18)}</button>
      </div>
    </div>
  </section>`;
const $ = (sel) => root.querySelector(sel);
const side = $("#side"), bar = $("#bar"), cap = $("#cap"), linesEl = $("#lines"), tab = $("#tab");
setLang(cap, settings.study_language || "ar");
setLang(linesEl, settings.study_language || "ar");
$("#speed").value = "1";
$("#speed").after(lookupToggle());
await startTranslating(settings.ui_language || "en");

// ---------- the space taken: the page fits Netflix's picture into the rest ----------
function sideOpen() { try { return localStorage.getItem(SIDE_KEY) !== "0"; } catch { return true; } }
function setSide(open) {
  try { localStorage.setItem(SIDE_KEY, open ? "1" : "0"); } catch { /* not kept */ }
  root.classList.toggle("folded", !open);
  side.hidden = !open;
  tab.hidden = open;
  if (!open && bubble.open && bubble.el.parentNode === $("#side-pop")) bubble.hide();
  if (open) setTimeout(() => keepInView(true), 50);
  reportLayout();
}
function reportLayout() {
  const w = side.hidden ? tab.offsetWidth : side.offsetWidth;
  root.style.setProperty("--side", `${w}px`);
  send({ type: "layout", side: w, bar: bar.offsetHeight });
}
new ResizeObserver(reportLayout).observe(bar);
new ResizeObserver(reportLayout).observe(side);
addEventListener("resize", reportLayout);

// ---------- the word popup ----------
let target = null; // {i, j, si, sj, text}
const bubble = createWordBubble($("#side-pop"), {
  // Netflix's sound is never kept: a word saved here gets the card voice when the web app takes it in
  // (mobile/src/js/web-extension.js), when the web app's Settings → Card voices is on.
  voiceless: true,
  fetch: (ctx, refresh, opts) => getDefinition(ctx, refresh, opts),
  onPlayWord: () => target && playClip(S.starts[target.i], S.ends[target.j]),
  onPlaySentence: () => target && playClip(S.starts[target.si], S.ends[target.sj]),
  onPlayFrom: () => { if (target) { S.clipEnd = null; seek(S.starts[target.i]); cmd("play"); } },
  onPauseMode: (pause) => {
    S.clipEnd = null;
    if (pause && S.player && !S.player.paused) cmd("pause");
    else if (!pause && S.player && S.player.paused) cmd("play");
  },
  onSettings: () => window.open(`${CONFIG.webApp}#/settings?s=words`, "_blank", "noopener"),
  onSave: async (def) => {
    const tg = target;
    const w = savedWord({ netflixId: S.id, def, word: tg.text, lang: S.lang, sentence: sentenceText(tg.si, tg.sj),
      start: S.starts[tg.i], end: S.ends[tg.j], sentStart: S.starts[tg.si], sentEnd: S.ends[tg.sj], title: titleName() });
    if (!w) { toast("Couldn't save this word.", { error: true }); throw new Error("not saved"); }
    if (S.titleSaved !== S.id) await saveTitle(); // so the word has its title in the library
    await chrome.storage.local.set({ [WORD_KEY + w.uid]: w });
    savedHere.add(`${tg.i}-${tg.j}`);
  },
});

function sentenceText(a, b) { return joinWords(S.texts.slice(a, b + 1), S.lang); }

function contextFor(i, j) {
  const { texts, segOf, n } = S;
  // The whole sentence it was heard in, across the subtitle lines (wordlookup.js spokenSentence), not only the line shown.
  const o = { starts: S.starts, ends: S.ends, punctuated: isPunctuated(texts) };
  const [si, sj] = spokenSentence(texts, segOf, i, j, o);
  const prev = si > 0 ? spokenSentence(texts, segOf, si - 1, si - 1, o) : null;
  const next = sj < n - 1 ? spokenSentence(texts, segOf, sj + 1, sj + 1, o) : null;
  const word = phraseText(texts, i, j, S.lang);
  return {
    si, sj, word,
    ctx: { word, lang: S.lang, marked: markWord(texts.slice(si, sj + 1), i - si, j - si, S.lang),
      before: prev ? sentenceText(prev[0], prev[1]) : "", after: next ? sentenceText(next[0], next[1]) : "",
      podcast: "Netflix", episode: titleName(), phrase: isPhrase(i, j) },
  };
}

/** Look up words i..j (one word, or several dragged across together: components/phrasepick.js). */
function defineAt(i, anchor, where, j = i) {
  if (!isLanguage(S.lang)) { flash(noLookupText()); return; } // subtitles in a language Tamkeen doesn't teach
  const c = contextFor(i, j);
  target = { i, j, si: c.si, sj: c.sj, text: c.word };
  lookedUp(S.seen, i, j); // (looked up: seen, here and, once the web app has it, everywhere)
  S.clipEnd = null;
  if (pauseAfterWord() && S.player && !S.player.paused) cmd("pause");
  const inBar = where === "bar" || side.hidden;
  if (inBar) { S.capLock = S.segOf[i]; drawCaption(S.capLock); anchor = cap.querySelector(`.w[data-i="${i}"]`) || anchor; }
  else S.capLock = -1;
  bubble.show(anchor, c.ctx, { host: inBar ? $("#bar-pop") : $("#side-pop"), docked: true, saved: savedHere.has(`${i}-${j}`) });
  if (!inBar) setTimeout(() => anchor.scrollIntoView({ block: "nearest" }), 30);
}

// ---------- the transcript ----------
const wordsHtml = (a, b) => wordsOf(S.texts, a, b, S.lang);

/** Show `lines` (subtitle lines) as the transcript. `lang`: the Tamkeen language their words are
 * looked up in ("" for one Tamkeen doesn't teach: shown, not looked up); `code`: their own language
 * code (Netflix's, for the text's direction then). */
async function useLines(lines, lang, code = lang) {
  S.lang = lang;
  S.lines = lines;
  // (Japanese and Chinese: split by the dictionary that splits words, if it is here: common.js.)
  Object.assign(S, await transcriptWords(lines, lang));
  S.curSeg = S.curWord = S.capSeg = S.capLock = -1;
  for (const el of [cap, linesEl]) { // (subtitle text: never translated, drawn in its direction)
    setLang(el, lang);
    if (!isLanguage(lang)) { el.lang = /^[a-z]{2,3}(-[A-Za-z0-9]{1,8})*$/.test(code || "") ? code : ""; el.dir = "auto"; }
  }
  linesEl.innerHTML = lines.map((l, si) => S.segFirst[si] < 0 ? "" : `<p class="ln" data-s="${si}"><button type="button" class="ln-t" tabindex="-1">${formatTime(l.start)}</button><span class="ln-x">${wordsHtml(S.segFirst[si], S.segLast[si])}</span></p>`).join("");
  cap.innerHTML = "";
  if (bubble.open) bubble.hide();
  watchSeen();
  paintNotes();
}

/** Colour the transcript's and the caption's words by whether the learner has seen them (purple: never). */
function watchSeen() {
  if (S.seen) { S.seen.close(); S.seen = null; }
  waiting.length = 0; // (the words are counted afresh: old places mean nothing now)
  if (!S.n || !isLanguage(S.lang)) return;
  const none = { classList: { toggle() {} }, dataset: {} }; // (a word with no element: a line left out)
  const els = new Array(S.n).fill(none);
  for (const el of linesEl.querySelectorAll(".w")) els[Number(el.dataset.i)] = el;
  const lines = S.lines;
  S.seen = seenWords({ tokens: S.texts, lang: S.lang, els, start: S.curSeg >= 0 ? S.segFirst[S.curSeg] : 0 });
  const seen = S.seen;
  seen.onPaint = () => {
    if (S.seen !== seen || S.lines !== lines) return;
    for (const [a, b] of waiting.splice(0)) lookedUp(seen, a, b); // (tapped before the dictionaries were here)
    paintCaption();
  };
}
/** Words i..j were looked up: seen. Before the language's dictionaries are here (the first word tapped, which
 * offers them) they can't be told apart yet: marked as soon as they can. */
const waiting = [];
function lookedUp(view, i, j) {
  if (view && view.range(i, j).length) view.markSeen(i, j);
  else if (view) waiting.push([i, j]);
}
function paintCaption() {
  if (S.seen && S.capSeg >= 0) S.seen.paint(Array.from(cap.querySelectorAll(".w")), S.segFirst[S.capSeg]);
}
// The web app handed over a newer list of seen words (another device's taps, ticks in Content -> Words).
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[SEEN_LIST]) window.dispatchEvent(new Event("tamkeen:lexemes"));
});

function clearTranscript() {
  if (S.seen) { S.seen.close(); S.seen = null; }
  waiting.length = 0;
  S.lines = [];
  S.n = 0;
  S.texts = [];
  S.fileKey = "";
  S.fileBase = "";
  linesEl.innerHTML = "";
  cap.innerHTML = "";
  S.curSeg = S.curWord = S.capSeg = S.capLock = -1;
  if (bubble.open) bubble.hide();
}

/** The line on screen at time `t`, or -1 between lines. */
function segAt(t) {
  const L = S.lines;
  let lo = 0, hi = L.length - 1, hit = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (L[mid].start <= t + 0.05) { hit = mid; lo = mid + 1; } else hi = mid - 1; }
  return hit >= 0 && t <= L[hit].end + 0.25 && S.segFirst[hit] >= 0 ? hit : -1;
}

function drawCaption(si) {
  if (si === S.capSeg) return;
  S.capSeg = si;
  cap.innerHTML = si >= 0 ? wordsHtml(S.segFirst[si], S.segLast[si]) : "";
  paintCaption();
}

function keepInView(force = false) {
  if (S.curSeg < 0 || side.hidden) return;
  if (!force && Date.now() - S.userScrolled < 4000) return;
  const el = linesEl.querySelector(`.ln[data-s="${S.curSeg}"]`);
  if (!el) return;
  const box = linesEl.getBoundingClientRect(), r = el.getBoundingClientRect();
  if (force || r.top < box.top + 8 || r.bottom > box.bottom - 8) linesEl.scrollTop += r.top - box.top - box.height * 0.3;
}
linesEl.addEventListener("wheel", () => { S.userScrolled = Date.now(); }, { passive: true });
linesEl.addEventListener("touchmove", () => { S.userScrolled = Date.now(); }, { passive: true });

// ---------- time: Netflix's player reports a few times a second; in between it runs on ----------
function now() {
  const p = S.player;
  if (!p) return 0;
  if (p.paused) return p.t;
  return Math.min(p.t + ((Date.now() - S.at) / 1000) * (p.rate || 1), p.t + 1.5);
}
function seek(sec) { cmd("seek", Math.max(0, sec)); if (S.player) { S.player.t = Math.max(0, sec); S.at = Date.now(); } }
function playClip(a, b) { if (!(b > a)) return; seek(a); S.clipEnd = b; cmd("play"); }

function frame() {
  requestAnimationFrame(frame);
  if (!S.player || !S.n) return;
  const tNow = now();
  if (S.clipEnd !== null && tNow >= S.clipEnd) { S.clipEnd = null; cmd("pause"); }
  if (!bubble.open && !S.picking) S.capLock = -1;
  const si = segAt(tNow);
  drawCaption(S.capLock >= 0 ? S.capLock : si);
  if (si !== S.curSeg) {
    linesEl.querySelector(".ln.cur")?.classList.remove("cur");
    S.curSeg = si;
    if (si >= 0) { linesEl.querySelector(`.ln[data-s="${si}"]`)?.classList.add("cur"); keepInView(); }
  }
  const wi = si >= 0 ? activeWordIndex(S.starts, S.ends, tNow) : -1;
  if (wi !== S.curWord) {
    for (const el of root.querySelectorAll(".w.cur")) el.classList.remove("cur");
    S.curWord = wi;
    if (wi >= 0) for (const el of root.querySelectorAll(`.w[data-i="${wi}"]`)) el.classList.add("cur");
  }
}
requestAnimationFrame(frame);

// ---------- the controls ----------
$("#play").onclick = () => { S.clipEnd = null; cmd(S.player && !S.player.paused ? "pause" : "play"); };
$("#back").onclick = () => { S.clipEnd = null; seek(now() - 5); };
$("#restart").onclick = () => { S.clipEnd = null; seek(sentenceStart(S.lines.map((l) => l.start), now())); };
$("#ahead").onclick = () => { S.clipEnd = null; seek(now() + 5); };
$("#speed").onchange = (e) => cmd("rate", Number(e.target.value) || 1);
$("#fold").onclick = () => setSide(false);
tab.onclick = () => setSide(true);
$("#side-btn").onclick = () => setSide(side.hidden);
$("#full").onclick = () => send({ type: "fullscreen" });
$("#leave").onclick = () => send({ type: "leave" });

// ---------- the Audio and Subtitles menus ----------
// Netflix's own controls are hidden on a watch page, so its soundtracks and subtitles are chosen here.
// The menu docks at the top of the bar (the bar grows and the picture gets shorter for a moment: it is
// never drawn over the picture). A choice made here is Netflix's own, kept for the rest of the title
// (js/netflix-player.js never switches it back); the subtitle line, the transcript and the word
// lookups follow the subtitles chosen.
let menuOpen = ""; // "audio", "text" or ""
let menuSig = "";
const menuEl = $("#bar-menu");

function trackLists() {
  const tr = S.player && S.player.page === "watch" ? S.player.tracks : null;
  return tr && typeof tr === "object" && Array.isArray(tr.audio) && Array.isArray(tr.text) ? tr : null;
}

function paintMenus() {
  const tr = trackLists();
  const audioBtn = $("#audio-btn"), subsBtn = $("#subs-btn");
  audioBtn.disabled = !tr || !tr.audio.length;
  subsBtn.disabled = !tr;
  subsBtn.classList.toggle("on", !!(tr && tr.textNow && tr.textNow !== "off"));
  audioBtn.setAttribute("aria-expanded", String(menuOpen === "audio"));
  subsBtn.setAttribute("aria-expanded", String(menuOpen === "text"));
  if (!menuOpen) return;
  if (!tr) { closeMenu(); return; }
  const audio = menuOpen === "audio";
  const learning = baseLanguage(settings.study_language);
  const now = audio ? tr.audioNow : tr.textNow;
  // The language being learned first, then Netflix's order.
  const items = (audio ? tr.audio : tr.text).slice().sort((a, b) => Number(b.lang === learning) - Number(a.lang === learning));
  const sig = JSON.stringify([menuOpen, now, learning, items]);
  if (sig === menuSig) return;
  menuSig = sig;
  const chip = (id, name, mark) => `<button type="button" role="menuitemradio" class="tchip${id === now ? " on" : ""}" aria-checked="${id === now}" data-id="${esc(id)}">`
    + `<span translate="no" dir="auto">${esc(name)}</span>${mark ? `<span class="tchip-mark" aria-hidden="true"></span>` : ""}</button>`;
  const title = audio ? t("Audio") : t("Subtitles");
  menuEl.innerHTML = `<div class="tmenu" role="menu"><div class="tmenu-head"><span class="tmenu-title"></span>`
    + `<button type="button" class="ghost icon tmenu-close" title="Close" aria-label="Close">${icon("close", 16)}</button></div>`
    + `<div class="tmenu-list">${audio ? "" : chip("off", t("Off"), false)}${items.map((x) => chip(x.id, x.name, !!learning && x.lang === learning)).join("")}</div></div>`;
  menuEl.querySelector(".tmenu").setAttribute("aria-label", title);
  menuEl.querySelector(".tmenu-title").textContent = title;
}

function openMenu(kind) {
  if (menuOpen === kind) { closeMenu(); return; }
  if (bubble.open && bubble.el.parentNode === $("#bar-pop")) bubble.hide();
  menuOpen = kind;
  menuSig = "";
  menuEl.hidden = false;
  paintMenus();
  menuEl.querySelector(".tchip.on, .tchip")?.focus({ preventScroll: true });
}
function closeMenu() {
  if (!menuOpen) return;
  menuOpen = "";
  menuSig = "";
  menuEl.hidden = true;
  menuEl.innerHTML = "";
  paintMenus();
}
$("#audio-btn").onclick = () => openMenu("audio");
$("#subs-btn").onclick = () => openMenu("text");
menuEl.addEventListener("click", (e) => {
  if (e.target.closest(".tmenu-close")) { closeMenu(); return; }
  const b = e.target.closest(".tchip");
  if (!b) return;
  const kind = menuOpen;
  closeMenu();
  cmd(kind, b.dataset.id); // Netflix switches; the next state shows it
});

const seekEl = $("#seek");
seekEl.addEventListener("input", () => { S.seeking = true; $("#cur").textContent = formatTime(Number(seekEl.value)); });
seekEl.addEventListener("change", () => { S.seeking = false; S.clipEnd = null; seek(Number(seekEl.value)); });

cap.addEventListener("click", (e) => {
  const w = e.target.closest(".w");
  if (w) defineAt(Number(w.dataset.i), w, "bar");
});
linesEl.addEventListener("click", (e) => {
  const w = e.target.closest(".w");
  if (w) { defineAt(Number(w.dataset.i), w, "side"); return; }
  const line = e.target.closest(".ln");
  if (line) { S.clipEnd = null; seek(S.lines[Number(line.dataset.s)].start); S.userScrolled = 0; }
});
// Words dragged across with the mouse (or held and slid across) are looked up together, within one line.
// While the mouse is down on a caption word, the caption stays (it may be dragged on to the next words).
phrasePicker(cap, {
  blockOf: (k) => S.segOf[k],
  onPick: (i, j, el) => defineAt(i, el, "bar", j),
  onHold: (i, x, y, el) => { if (!(S.seen && S.seen.toggleKnown(i))) defineAt(i, el, "bar"); }, // (known, or new again: as in the web app)
  onStart: () => { S.picking = true; S.capLock = S.capSeg; },
  onEnd: () => { S.picking = false; },
});
phrasePicker(linesEl, {
  blockOf: (k) => S.segOf[k],
  onPick: (i, j, el) => defineAt(i, el, "side", j),
  onHold: (i, x, y, el) => { if (!(S.seen && S.seen.toggleKnown(i))) defineAt(i, el, "side"); },
});

addEventListener("keydown", (e) => {
  if (e.target.closest && e.target.closest("input, select, textarea")) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === " ") { e.preventDefault(); $("#play").click(); }
  else if (e.key === "ArrowLeft") { e.preventDefault(); $("#back").click(); }
  else if (e.key === "ArrowRight") { e.preventDefault(); $("#ahead").click(); }
  else if (e.key === "r" || e.key === "R") $("#restart").click();
  else if (e.key === "t" || e.key === "T") setSide(side.hidden);
  else if (e.key === "f" || e.key === "F") send({ type: "fullscreen" });
  else if (e.key === "Escape" && menuOpen) closeMenu();
  else if (e.key === "Escape" && bubble.open) bubble.hide();
});

// ---------- the title and its subtitles ----------
function titleInfo() {
  const p = S.player;
  return cleanInfo(S.infos[S.id] || (p && p.id === S.id ? p.info : null) || {});
}
function titleName() { const i = titleInfo(); return i.title || i.show ? displayTitle(i) : ""; }

/** Keep the title (with its subtitles) for the web app's library. */
async function saveTitle() {
  if (!S.id || !S.lines.length || !isLanguage(S.lang)) return; // (subtitles Tamkeen can't look up: not for the library)
  const rec = watchedTitle({ id: S.id, info: titleInfo(), language: S.lang, lines: S.lines, finished: finishedHere.has(S.id) });
  if (rec) { await chrome.storage.local.set({ [TITLE_KEY + S.id]: rec }); S.titleSaved = S.id; }
}

// Watched to near the end without skipping (playcover.js): the title waiting for the web app says so ("finished"), and
// the web app counts it toward the creature game's Broadcast colouring (game/rules.js finishedEpisode; once per title).
const finishedHere = new Set();
let cover = null;
let coverSaved = 0;
function trackWatch(s, at) {
  if (!s.id || !(s.d > 0)) return;
  if (!cover || cover.id !== s.id || Math.abs(cover.d - s.d) >= 2) {
    if (cover) saveCover(cover.key, cover);
    cover = Object.assign(loadCover(`netflix:${s.id}`, s.d), { id: s.id, key: `netflix:${s.id}` });
    if (cover.done) finishedHere.add(s.id);
  }
  if (track(cover, Number(s.t) || 0, !s.paused, Number(s.rate) || 1, at)) {
    finishedHere.add(s.id);
    saveCover(cover.key, cover);
    saveTitle();
  } else if (at - coverSaved > 10000) { coverSaved = at; saveCover(cover.key, cover); }
}

async function newTitle(id) {
  S.id = id;
  S.since = Date.now();
  S.want = null;
  S.wantKey = "";
  savedHere.clear();
  clearTranscript();
  root.classList.remove("subs-off");
  chooseFile();
}

const wantKeyOf = (want) => (want.off ? "off" : `${want.id}|${want.bcp47}`);
// Lines kept per title and language, so a title watched before shows its words at once, before
// Netflix's file arrives again. (Before: one per title, "nf:<id>", with its language inside.)
const cacheKey = (id, base) => `nf:${id}:${base}`;

async function fromCache(id, want) {
  let kept = await kv.get(cacheKey(id, want.base)).catch(() => null);
  if (!kept) {
    const old = await kv.get(`nf:${id}`).catch(() => null);
    if (old && baseLanguage(old.lang) === want.base) kept = old;
  }
  if (!kept || !Array.isArray(kept.lines) || !kept.lines.length) return;
  if (S.id !== id || S.wantKey !== wantKeyOf(want) || S.n) return; // moved on meanwhile, or Netflix's file came
  S.fileKey = kept.key || "";
  S.fileBase = want.base;
  await useLines(kept.lines, want.lang, want.bcp47);
}

/**
 * Follow the subtitles chosen in Netflix's player (selectedSubtitles): the language being learned,
 * as js/netflix-player.js chose it, or whatever the viewer picked in the Subtitles menu. Of the files
 * caught for this title in that language, the best one is shown (bestSubtitles: the variant chosen,
 * then the most lines, so Netflix's few "forced" lines lose); "Off" shows none.
 */
async function chooseFile() {
  const p = S.player;
  if (!S.id || !p || p.id !== S.id) return;
  // While Netflix's player can't say which subtitles it has (not ready, or its API can't be reached),
  // the language being learned: the files from Netflix's list of subtitles still show.
  const learning = settings.study_language;
  const want = selectedSubtitles(p) || (!p.tracks && learning ? selectedSubtitles({ subs: { status: "chosen", bcp47: learning, name: "" } }) : null);
  if (!want) return; // not known yet: what is shown stays
  const key = wantKeyOf(want);
  if (key !== S.wantKey) { // other subtitles than before
    S.wantKey = key;
    S.want = want;
    S.wantSince = Date.now();
    S.cacheTried = false;
    root.classList.toggle("subs-off", !!want.off);
    if (want.off || want.image || want.base !== S.fileBase) clearTranscript(); // another language: its own lines
    else S.fileKey = ""; // the same language (another variant): the best file for it, again
    paintMenus();
    paintNotes();
  }
  if (want.off || want.image) return;
  const id = S.id;
  // A file counts for the title it was downloaded under if it came while the title began or just after
  // these subtitles were chosen (not one Netflix fetched early for the next episode, near the end).
  // A file from Netflix's own list of this title's subtitles (`exact`) counts whenever it came. And when
  // nothing is showing yet, any file caught under this title does: better late words than none (a title
  // whose subtitles were chosen late used to stay empty).
  const ours = S.files.filter((f) => f.watchId === id);
  const timely = ours.filter((f) => f.exact || f.at <= S.since + 120000 || (f.at >= S.wantSince - 5000 && f.at <= S.wantSince + 120000));
  const best = bestSubtitles(timely, want.bcp47, want.bcp47) || (S.n ? null : bestSubtitles(ours, want.bcp47, want.bcp47));
  if (!best) {
    if (!S.n && !S.cacheTried) { S.cacheTried = true; await fromCache(id, want); }
    return;
  }
  if (best.key === S.fileKey) return;
  if (S.n && S.fileKey && S.fileBase === want.base && S.lines.length >= best.cues.length) return; // the words shown have as many lines
  S.fileKey = best.key;
  S.fileBase = want.base;
  const lines = captionLines(best.cues);
  await useLines(lines, want.lang, want.bcp47);
  await kv.set(cacheKey(id, want.base), { key: best.key, lang: want.lang, base: want.base, lines }).catch(() => {});
  await saveTitle();
  if (p.subs && p.subs.status === "chosen") tellOnce(); // (Tamkeen chose them, not the viewer)
}

/** The name of the subtitles shown: the language's name in the user's language, else Netflix's own. */
function subsName() {
  const w = S.want;
  if (!w || w.off) return "";
  return w.lang ? languageName(w.lang) : w.name;
}
const noLookupText = () => t("Tamkeen can't look up words in {0} yet. Its subtitles still show here.", subsName());

/** A short message just above the bar's subtitle line, for a few seconds. */
const flash = (text) => flashIn($("#bar-pop"), text, bubble);

// The one-time note: Netflix remembers the subtitle language for the profile.
let told = false;
async function tellOnce() {
  if (told) return;
  told = true;
  const got = await chrome.storage.local.get("told_subtitles");
  if (got.told_subtitles) return;
  const note = h(`<div class="once"><p></p><button type="button" class="primary">Got it</button></div>`);
  note.querySelector("p").textContent = t("Tamkeen switched Netflix's subtitles to {0}. Netflix remembers this for your profile, so they may show on your other devices too; you can change them there in Netflix's subtitle menu.", languageName(S.lang));
  note.querySelector("button").onclick = () => { note.remove(); chrome.storage.local.set({ told_subtitles: true }); };
  $("#notes").append(note);
}

// ---------- what to say ----------
let lastNotes = "";
const stuckClock = stepClock();
/** The step Tamkeen has waited at for too long ("" = none). */
function stuckAt() {
  const step = known() ? netflixStep(S.player, S.n, S.want) : "";
  // (each title and each choice of subtitles starts its own wait)
  const ms = stuckClock.at(step && `${step} ${S.id} ${step === "subtitles" ? S.wantSince : ""}`, Date.now());
  return step && ms > PATIENCE[step] ? step : "";
}
/** What "Copy details" adds about this page: how Netflix's player was reached, and the counts. */
function stuckAbout(step) {
  const p = S.player || {};
  return { site: "Netflix", step, error: p.error, facts: {
    "Player answers": !!S.player, "Watch page": p.page === "watch", Video: !!p.video, "Way in": p.api,
    "Subtitle choices": (p.tracks && Array.isArray(p.tracks.text)) ? p.tracks.text.length : 0,
    "Subtitle state": p.subs && p.subs.status, "Subtitle files": S.files.filter((f) => f.watchId === S.id).length,
    "Files in all": S.files.length, Lines: S.n } };
}
function paintNotes() {
  const p = S.player;
  const stuck = stuckAt();
  const lines = [];
  let action = "";
  if (!known()) {
    lines.push(t("Open Tamkeen once, so the extension knows the language you're learning and how you look words up."));
    action = "open";
  } else if (!p || p.page !== "watch") {
    lines.push(stuck ? stuckText(stuck) : t("Waiting for Netflix's player…"));
  } else if (p.error) {
    lines.push(t("Netflix says: {0}", p.error));
  } else if (p.prompt) {
    lines.push(t("Netflix is asking something. Answer it on Netflix's page."));
  } else {
    const learning = settings.study_language;
    const note = subtitleNote(p, { words: S.n, lang: learning });
    const w = S.want;
    const status = (p.subs && p.subs.status) || "";
    const missing = ["none", "image", "failed"].includes(status); // no subtitles in the language being learned
    if (missing && note.subs) lines.push(note.subs);
    if (missing && w && !w.off && !w.image && w.base !== baseLanguage(learning)) lines.push(t("Showing Netflix's {0} subtitles instead.", subsName()));
    if (stuck === "video") lines.unshift(stuckText(stuck));
    if (w && w.off) lines.push(t("Subtitles are off."));
    else if (w && w.image) lines.push(t("Netflix has {0} subtitles for this title only as pictures, so Tamkeen can't read their words.", subsName()));
    else if (w && !S.n && p.video) lines.push(stuck ? stuckText(stuck, subsName()) : t("Getting Netflix's {0} subtitles…", subsName()));
    else if (!w && !missing && note.subs) lines.push(stuck === "subtitles" ? stuckText(stuck, languageName(learning)) : note.subs);
    if (w && !w.off && !w.image && !w.lang) lines.push(noLookupText());
    if (note.sound) lines.push(note.sound);
  }
  const help = stuck || (known() && p && (p.error ? "netflix-error" : p.subs && p.subs.status === "failed" ? "choosing-subtitles" : ""));
  const key = [lines.join("\n"), action, help, settings.copy_details].join("|");
  if (key === lastNotes) return;
  lastNotes = key;
  const notes = $("#notes");
  for (const el of notes.querySelectorAll(".note")) el.remove();
  for (const line of lines) {
    const el = h(`<p class="note"></p>`);
    el.textContent = line;
    notes.prepend(el);
  }
  if (action === "open") {
    const b = h(`<p class="note"><a class="btn primary" target="_blank" rel="noopener">Open Tamkeen</a></p>`);
    b.querySelector("a").href = CONFIG.webApp;
    notes.append(b);
  }
  const row = help && stuckHelp(() => stuckAbout(help), flash);
  if (row) notes.append(row);
  const barNote = $("#bar-note");
  barNote.textContent = !S.n && lines.length && !(S.want && S.want.off) ? lines[0] : ""; // (subtitles off: the bar is just the controls)
  barNote.hidden = !barNote.textContent;
}

savedFoot($("#foot"), CONFIG.webApp);
// Tamkeen's language (or how words are looked up) changed in the web app: this follows at once. (The
// part in Netflix's page is told too, and chooses that language's soundtrack and subtitles for the
// title playing, unless the viewer chose them by hand; the subtitles shown follow that choice.)
followSettings(() => { paintNotes(); paintMenus(); });
setInterval(paintNotes, 2000); // (a page that says nothing at all is found by the clock)

// ---------- messages ----------
function onPage(m) {
  if (m.type === "state" && m.s && typeof m.s === "object") {
    const s = m.s;
    S.player = s;
    S.at = Number(m.at) || Date.now();
    if (s.id && s.id !== S.id) newTitle(s.id);
    else chooseFile();
    trackWatch(s, S.at);
    if ($("#play").dataset.paused !== String(!!s.paused)) {
      $("#play").dataset.paused = String(!!s.paused);
      $("#play").innerHTML = icon(s.paused ? "play" : "pause", 20);
      $("#play").setAttribute("aria-label", s.paused ? "Play" : "Pause");
    }
    if (s.d > 0) {
      seekEl.max = String(s.d);
      $("#dur").textContent = formatTime(s.d);
      if (!S.seeking) { seekEl.value = String(now()); $("#cur").textContent = formatTime(now()); }
    }
    if (document.activeElement !== $("#speed") && Number($("#speed").value) !== s.rate && [0.5, 0.75, 0.9, 1, 1.25, 1.5].includes(s.rate)) $("#speed").value = String(s.rate);
    paintNotes();
    paintMenus();
    paintName();
  } else if (m.type === "info" && m.id && m.info) {
    S.infos[m.id] = cleanInfo(m.info);
    paintName();
    if (m.id === S.id) saveTitle();
  } else if (m.type === "fullscreen") {
    $("#full").classList.toggle("on", !!m.on);
  }
}
function paintName() {
  const i = titleInfo();
  root.querySelector(".nf-name").textContent = i.show || i.title || "Netflix";
  root.querySelector(".nf-sub").textContent = i.show ? [i.season && i.episode ? `S${i.season}:E${i.episode}` : "", i.episode_title].filter(Boolean).join(" · ") : "";
}

// The subtitle files this tab's Netflix player downloads (background.js).
function connect() {
  const bg = chrome.runtime.connect({ name: "panel" });
  bg.onMessage.addListener((msg) => {
    if (!msg || msg.type !== "subtitles" || !msg.file || !Array.isArray(msg.file.cues)) return;
    const f = msg.file;
    if (!S.files.some((x) => x.key === f.key && x.watchId === f.watchId)) S.files.push(f);
    chooseFile();
  });
  bg.onDisconnect.addListener(() => setTimeout(connect, 1000)); // the background part slept: again
}
connect();

setSide(sideOpen());
paintNotes();
paintName();
page.listen(onPage); // (the page's messages that came while this was being drawn, then the rest)
page.onConnect(reportLayout);
reportLayout();
