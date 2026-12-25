// The microphone in the notes boxes (prototype notes_mic; the owner, 2026-12-25: "There should be a little microphone on
// the right of the notes. And that should allow voice dictation, so it'll type what you speak."): inside the right end of
// Grammar notes and Memorization notes (the left end where the app reads right to left), on the back of a review card
// (pages/review.js), on a word opened on the Vocab list (components/wordeditor.js) and in Add words
// (components/wordbuilder.js).
//
// A tap listens and types what is said, at the cursor or at the end; another tap, a pause or typing stops it. The words
// are put in the way typing puts them ("input" on the box), so each screen saves them as it always does. They are only
// added, as they were heard: nothing rewrites them.
//   - Where the device hears live (livehear.js: Chrome, Edge, Safari, the Android and iPhone apps) the words appear
//     as they are said, with no key.
//   - Elsewhere (the computer's app; a phone or browser with Tamkeen's own model or a transcription key) it records,
//     then the text comes once it is written down (hear-service.js).
//   - Where nothing can hear (Firefox with neither), there is no microphone.
// It listens in the app's language; the language's name under the microphone switches to the one being learned and back
// (remembered on this device). One microphone at a time: micturn.js. No sound is kept anywhere.

import { h, toast } from "../app.js";
import { icon } from "../icons.js";
import { t, uiLanguage } from "../i18n.js";
import { langInfo } from "../languages.js";
import { feature } from "../prototype.js";
import { hear, hearCheck, hearInfo } from "../hear-service.js";
import { hearFailed, keyProblem, passed } from "../hearcheck.js";
import { canRecord, listen } from "../hearmic.js";
import { liveCan, liveListen, liveMissing, liveTag, liveTold, liveWay, liveWhere } from "../livehear.js";
import { hearingTag } from "../voiceask.js";
import { stopTyping, takeMic, writingUntil } from "../micturn.js";
import { topBox } from "../gamepad.js";
import { placeIn, putIn, putLate } from "../notestyping.js";
import { offerFix } from "./fixit.js";

const LANG_KEY = "notesMicLang";       // "study": it listens in the language being learned; else the app's own
const SERVICE_KEY = "notesMicService"; // the online service the learner has been told their voice goes to
const SAY_MS = 6000;                   // how long a line about what went wrong stays

const read = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage off: until the app closes */ } };
const bare = (code) => String(code || "en").toLowerCase().split("-")[0];

/** Can a recording in `lang` be written down here (the computer's model, this device's, or the learner's service)? */
function writesDown(lang) {
  try { return canRecord() && !!hearInfo(lang).can; } catch { return false; }
}

let micAllowed = false; // the browser has said yes while the app is open
/** The browser's own question about the microphone, asked first: its speech recognition alone can be refused with no
 * question at all (the web app opened from a phone's home screen: components/voiceask.js). False when refused. */
async function askedForMic() {
  if (micAllowed || !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) return true;
  try {
    const now = await navigator.permissions.query({ name: "microphone" });
    if (now && now.state === "granted") { micAllowed = true; return true; }
  } catch { /* (some browsers can't be asked) */ }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    micAllowed = true;
    return true;
  } catch (e) {
    return !(e && (e.name === "NotAllowedError" || e.name === "SecurityError"));
  }
}

/**
 * Put a microphone in a notes box. Null (and nothing changed) with the prototype off, or where nothing can hear.
 *   host       what is wrapped: the box itself, or the line that turns into one (`box`, `open` below)
 *   study()    the code of the language being learned; `variety()` its Arabic dialect ("lev") or kind of Spanish
 *   stopAudio()  silences whatever this screen plays
 *   late(put)  words arrived after the box had gone (the card was answered, the editor closed): put(text) gives the
 *              card's notes with them in, for the screen to save on that card
 *   box()      the text box now, or null; `open()` opens it (a box that is only there while it is typed in)
 *   changed()  it started, stopped, or its line came or went (the card may need measuring again)
 *   ended(box) it is over, and every word is in
 * Returns {busy(), listening(), stop(), cancel()}: `busy` until the last word is in; `cancel` drops what is still to come.
 */
export function notesMic(host, { study = () => "en", variety = () => "", stopAudio = () => {}, late = () => {},
  box = () => host, open = null, changed = () => {}, ended = () => {} } = {}) {
  if (!feature("notes_mic")) return null;
  const own = () => bare(uiLanguage());
  const learned = () => bare(study());
  const tagOf = (code) => (code === own() ? hearingTag(uiLanguage() || "en", navigator.language || "") : liveTag(code, variety()));
  const hears = (code) => liveCan(tagOf(code)) || writesDown(code);
  if (!hears(own()) && !hears(learned())) return null;
  /** The language it listens in: the one chosen, or the other where only that one can be heard. */
  const chosen = () => {
    const [want, other] = read(LANG_KEY) === "study" ? [learned(), own()] : [own(), learned()];
    return hears(want) || !hears(other) ? want : other;
  };

  const wrap = document.createElement("div");
  wrap.className = "nm-box";
  host.before(wrap);
  const mic = h(`<button type="button" class="nm-mic" data-state="idle" aria-pressed="false"><span class="nm-ico"></span></button>`);
  const line = h(`<div class="nm-line" hidden><i class="nm-dot" aria-hidden="true"></i><span class="nm-say" role="status" translate="no"></span>
    <button type="button" class="nm-lang" translate="no" hidden><span></span>${icon("swap", 16)}</button></div>`);
  wrap.append(host, mic);
  wrap.after(line);
  const ico = mic.querySelector(".nm-ico"), says = line.querySelector(".nm-say"), lang = line.querySelector(".nm-lang");

  let me = null;      // the listening going on (or being written down)
  let hiding = 0;

  function say(text, { stay = false } = {}) {
    clearTimeout(hiding);
    says.textContent = text;
    if (!text) { line.hidden = true; changed(); return; }
    line.hidden = false;
    changed();
    if (!stay) hiding = setTimeout(() => say(""), SAY_MS);
  }
  /** What went wrong, or that nothing was heard: under the box, or at the bottom of the screen when that has gone. */
  function tell(text) {
    say(text);
    if (text && !line.getClientRects().length) toast(text, { timeout: SAY_MS });
  }
  /** "idle", "ask" (the browser is asking for the microphone), "rec" or "wait" (being written down). */
  function paint(state) {
    mic.dataset.state = state;
    wrap.dataset.state = line.dataset.state = state;
    mic.setAttribute("aria-pressed", String(state === "rec"));
    mic.setAttribute("aria-disabled", String(state === "wait"));
    const label = state === "rec" || state === "ask" ? t("Stop listening") : t("Speak to type");
    mic.title = label;
    mic.setAttribute("aria-label", label);
    ico.innerHTML = state === "rec" ? icon("stop", 20) : state === "wait" ? `<span class="spinner" aria-hidden="true"></span>` : icon("mic", 20);
    lang.hidden = state !== "rec" || own() === learned() || !hears(own()) || !hears(learned());
    if (!lang.hidden) {
      const name = (code) => t((langInfo(code) || {}).name || code), other = chosen() === own() ? learned() : own();
      lang.firstElementChild.textContent = name(chosen());
      lang.title = t("Listen in {0} instead", name(other));
      lang.setAttribute("aria-label", `${name(chosen())}. ${lang.title}`);
    }
  }

  // ----- the words into the box -----
  /** Everything heard in this stretch so far, put where it began. */
  function type(run, words) {
    if (run.dropped || !words) return;
    run.heard = true;
    const { el } = run;
    if (!el.isConnected) { run.waiting = words; return; }  // (handed to the screen once it is over: late)
    let next;
    if (el.value === run.value) next = putIn(run.at, words, Math.max(0, el.maxLength));
    else if (!run.shown) next = { value: putLate(el.value, run.at, "", words, Math.max(0, el.maxLength)), caret: -1 };
    else { run.stop(); return; }  // (something else was put in meanwhile, by Paste, say: what is there stays as it is)
    run.shown = words;
    if (next.value === el.value) return;
    const inIt = document.activeElement === el, from = el.selectionStart, to = el.selectionEnd, tall = el.offsetHeight;
    el.value = next.value;
    if (inIt) { if (next.caret >= 0) el.setSelectionRange(next.caret, next.caret); else el.setSelectionRange(from, to); }
    run.writing = true;
    el.dispatchEvent(new Event("input", { bubbles: true }));  // (the screen saves it and fits the box, as for typing)
    run.writing = false;
    run.value = el.value;
    run.caret = next.caret >= 0 ? next.caret : el.value.length;
    if (!run.at.after) { el.scrollTop = el.scrollHeight; el.scrollLeft = el.scrollWidth; }
    if (el.offsetHeight !== tall) line.scrollIntoView({ block: "nearest" });
  }

  /** Ctrl+Z straight after: the box as it was before the words (a box filled by the app has no undo of its own). */
  function undoable(run) {
    const { el } = run;
    if (el.nmUndo) el.removeEventListener("keydown", el.nmUndo);
    el.nmUndo = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || String(e.key).toLowerCase() !== "z") return;
      if (el.value !== run.value || run.value === run.first) return;
      e.preventDefault();
      if (me === run) cancel();
      el.value = run.value = run.first;
      el.dispatchEvent(new Event("input", { bubbles: true }));
    };
    el.addEventListener("keydown", el.nmUndo);
  }

  // ----- hearing -----
  function refused() {
    const message = t("Tamkeen needs permission to use the microphone to hear you.");
    say("");
    offerFix("mic", { onSkip: () => tell(message) });  // (where to allow it, and a button that asks again)
    if (me) me.told = true;
  }
  /** Listening for real now. `note`: said this once beside it (where the voice goes). */
  function hearing(run, note) {
    paint("rec");
    say(note ? `${t("Listening…")} ${note}` : t("Listening…"), { stay: true });
    line.scrollIntoView({ block: "nearest" });
  }

  /** Words as they are spoken. False when this device can't after all: another way is tried. */
  async function byLive(run, code) {
    const tag = tagOf(code);
    if (!liveCan(tag)) return false;
    if (liveWay() === "browser") {
      paint("ask");
      if (!(await askedForMic())) { refused(); return true; }
      if (run.over) return true;
    }
    let ctl;
    try { ctl = await liveListen(tag, (words) => type(run, words)); } catch { return false; }
    run.ctl = ctl;
    const shown = !run.over;
    if (shown) hearing(run, liveTold() ? "" : t("Your voice goes to {0} to be written down.", liveWhere())); else ctl.cancel();
    const { text, problem } = await ctl.done;
    run.ctl = null;
    if (!problem) { if (shown) liveTold(true); type(run, text); return true; }
    if (problem === "mic") { micAllowed = false; refused(); return true; }
    if (problem === "language") liveMissing(tag);
    if (run.over) return true;
    if (problem === "network" && !(writesDown(code) && hearInfo(code).local)) {
      run.told = true;
      tell(t("No connection: words as you speak need the internet. Type it instead, or try again."));
      return true;
    }
    run.why = problem;
    return false;
  }

  /** A recording, written down once it is over. False when nothing here can do that. */
  async function byRecording(run, code) {
    if (!writesDown(code)) return false;
    const ear = hearInfo(code);
    // (a key is tried before the first recording, so nobody speaks for nothing)
    if (!passed(hearCheck(code).id)) {
      paint("wait");
      say(t("Checking your key"), { stay: true });
      const bad = await keyProblem(ear, hearCheck(code));
      if (bad) { run.told = true; tell(bad.text); return true; }
      if (run.over) return true;
    }
    paint("ask");
    let ctl;
    try { ctl = await listen({ onLevel: (v) => mic.style.setProperty("--level", String(v)) }); } catch (e) {
      const message = (e && e.message) || String(e);
      if (/permission/i.test(message)) refused(); else { run.told = true; tell(t(message)); }
      return true;
    }
    run.ctl = ctl;
    if (run.over) ctl.cancel();
    else {
      const to = ear.local || !ear.provider || read(SERVICE_KEY) === ear.provider ? "" : ear.provider;
      hearing(run, to ? t("Your voice goes to {0} to be written down.", to) : "");
      if (to) write(SERVICE_KEY, to);
    }
    const blob = await ctl.done;
    run.ctl = null;
    mic.style.removeProperty("--level");
    if (!blob || run.dropped) return true;
    if (!run.again) run.free();  // (the microphone is let go: only the writing is left)
    paint("wait");
    say(t("Writing it down…"), { stay: true });
    try {
      type(run, (await hear(blob, code)).text);
    } catch (e) {
      run.told = true;
      if (run.dropped) return true;
      // (no model on this computer, no key: the popup with the way to it. Never the service's raw words.)
      const wrong = ear.local ? t((e && e.message) || "") || hearFailed(e, ear).text : hearFailed(e, ear).text;
      say("");
      if (!offerFix(e, { onSkip: () => tell(wrong) })) tell(wrong);
    }
    return true;
  }

  async function start() {
    const el = open ? open() : box();
    if (!el) return;
    const inIt = document.activeElement === el;
    const run = { el, value: el.value, first: el.value, at: placeIn(el.value, inIt ? el.selectionEnd : null), shown: "", caret: 0,
      ctl: null, over: false, dropped: false, again: false, told: false, heard: false, waiting: "", why: "", writing: false };
    run.caret = run.at.before.length;
    run.stop = () => { if (run.over) return; run.over = true; run.again = false; if (run.ctl) run.ctl.stop(); };
    me = run;
    let finished;
    writingUntil(new Promise((done) => { finished = done; }));
    run.free = takeMic(run.stop, wrap);
    stopAudio();
    undoable(run);
    const typedOver = () => { if (!run.writing) run.stop(); };  // (the keyboard takes over: the words so far stay)
    const away = () => { if (document.visibilityState === "hidden") run.stop(); };
    // (Escape ends the listening and nothing else; the next one is for the card, its Cancel or the popup it is in)
    const esc = (e) => { if (e.key === "Escape" && (run.over ? e.repeat : stopTyping(topBox()))) { e.preventDefault(); e.stopImmediatePropagation(); } };
    window.addEventListener("keydown", esc, true);
    el.addEventListener("input", typedOver);
    document.addEventListener("visibilitychange", away);
    const watch = setInterval(() => { if (!run.el.isConnected) run.stop(); }, 300);  // (the card or the page has gone)
    try {
      do {
        run.again = false;
        const code = chosen();
        if (!(await byLive(run, code)) && !run.over && !(await byRecording(run, code)) && !run.over) {
          run.told = true;
          tell(run.why === "unavailable" ? t("The microphone couldn't be used just now.") : t("This device can't write down this language as you speak."));
        }
        // (the other language was chosen: what comes now goes after what was said)
        if (run.again) { run.at = placeIn(run.el.value, run.caret); run.value = run.el.value; run.shown = ""; }
      } while (run.again && !run.over);
    } catch (e) {
      console.warn("Voice typing stopped", e);
      run.told = true;
      tell(t("The microphone couldn't be used just now."));
    } finally {
      run.free();
      clearInterval(watch);
      window.removeEventListener("keydown", esc, true);
      el.removeEventListener("input", typedOver);
      document.removeEventListener("visibilitychange", away);
      if (me === run) me = null;
      paint("idle");
      if (!run.told) { if (run.heard || run.over || run.dropped) say(""); else tell(t("I didn't hear anything. Press the microphone and try again.")); }
      if (run.waiting && !run.dropped && run.waiting !== run.shown) late((text) => putLate(text, run.at, run.shown, run.waiting, Math.max(0, el.maxLength)));
      changed();
      ended(el);
      finished();
    }
  }

  function stop() { if (me) me.stop(); }
  function cancel() {
    if (!me) return;
    me.dropped = me.over = true;
    me.again = false;
    if (me.ctl) me.ctl.cancel();
  }

  // (a press never takes the focus from the box: the cursor and a phone's keyboard stay as they are)
  for (const b of [mic, lang]) b.addEventListener("mousedown", (e) => e.preventDefault());
  mic.onclick = (e) => {
    e.preventDefault();
    if (!me) start(); else if (mic.dataset.state !== "wait") stop();
  };
  lang.onclick = (e) => {
    e.preventDefault();
    write(LANG_KEY, chosen() === own() ? "study" : "own");
    if (!me || me.over) return;
    paint("rec");
    me.again = true;
    if (me.ctl) me.ctl.stop();
  };
  line.addEventListener("click", (e) => { if (!e.target.closest("button")) e.preventDefault(); });  // (inside a label: a tap on it is no tap on the box)
  paint("idle");
  return { busy: () => !!me, listening: () => !!me && mic.dataset.state === "rec", stop, cancel };
}
