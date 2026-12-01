// Live words while the learner speaks (Library → Conversation; the owner, 2026-11-30, option A): the device's own
// speech recognition writes the words on the screen as they are said, with no key.
//   the web app:    the browser's SpeechRecognition (Chrome and Edge send the voice to Google or Microsoft, Safari
//                   to Apple; Firefox has none)
//   Android, iPhone: TamkeenSpeech's liveStart (SpeechPlugin.java: Android's SpeechRecognizer, Google's on most
//                   phones; SpeechPlugin.swift: Apple's SFSpeechRecognizer), words sent as "liveWords" events
//   the desktop app: none (its own transcription model writes the recording down, and the voice stays there)
// Where live words can't be had (no recogniser, a language the device lacks, the learner switched them off), the
// caller records and has the recording written down as before (hear-service.js). Shared by every version.

import { hearingTag } from "./voiceask.js";

/** "android", "ios", "web" (the web app) or "desktop" (the desktop app's page), as devicevoice.js deviceKind tells
 * them apart; worked out here so that this file needs nothing of the app shell until the phone's plugin is used. */
function deviceKind() {
  const w = typeof window !== "undefined" ? window : {};
  const cap = w.Capacitor && w.Capacitor.getPlatform && w.Capacitor.getPlatform();
  if (cap === "android" || cap === "ios") return cap;
  return w.TAMKEEN_WEB === true ? "web" : "desktop";
}

const OFF_KEY = "liveWords";          // localStorage: "0" = the learner turned live words off
const TOLD_KEY = "liveWordsTold";     // "1" = told once where the voice goes
const MISSING_KEY = "liveWordsMissing"; // JSON list of language tags this device couldn't hear live
const QUIET_MS = 1800;                 // after words, a pause this long ends the answer (as hearmic.js)
const NOTHING_MS = 8000;               // nothing heard at all
const MAX_MS = 90000;

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage off */ } };
const missing = () => { try { return JSON.parse(read(MISSING_KEY) || "[]"); } catch { return []; } };

/** The language tag to hear `lang` in (and, for Arabic and Spanish, the kind the learner picked: "lev", "es-ES"). */
export function liveTag(lang, variety = "") {
  if (lang === "ar") return { "": "ar-SA", lev: "ar-JO", egy: "ar-EG", glf: "ar-AE", irq: "ar-IQ", mor: "ar-MA" }[variety || ""] || "ar-SA";
  if (lang === "es") return variety === "es-ES" ? "es-ES" : "es-MX";
  return hearingTag(lang);
}

const browserRecognition = () => (typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition)) || null;

/** How live words are had here: "native", "browser", or "" (none, or switched off). */
export function liveWay() {
  return read(OFF_KEY) === "0" ? "" : liveExists();
}
/** The way this device could hear live, whether or not the learner switched it off ("" for none). */
export function liveExists() {
  const kind = deviceKind();
  if (kind === "android" || kind === "ios") return "native"; // (TamkeenSpeech liveStart, built into the same app)
  if (kind === "desktop") return "";
  return browserRecognition() ? "browser" : "";
}
/** Can `tag` be heard live on this device (as far as is known: a tag that failed before is left to the recording)? */
export const liveCan = (tag) => !!liveWay() && !missing().includes(tag);
/** Remember that this device can't hear `tag` live, so the next answer is recorded straight away. */
export function liveMissing(tag) { const m = missing(); if (!m.includes(tag)) write(MISSING_KEY, JSON.stringify([...m, tag].slice(-20))); }
export const liveOff = (off = true) => write(OFF_KEY, off ? "0" : "1");
export const liveIsOff = () => read(OFF_KEY) === "0";
/** Has the learner been told where the voice goes? (`mark` = now they have.) */
export function liveTold(mark = false) { if (mark) write(TOLD_KEY, "1"); return read(TOLD_KEY) === "1"; }
/** Where the voice goes, in a few words, for this device. */
export function liveWhere() {
  const kind = deviceKind();
  if (kind === "ios") return "Apple";
  if (kind === "android") return "Google";
  const ua = (typeof navigator !== "undefined" && navigator.userAgent) || "";
  if (/Edg\//.test(ua)) return "Microsoft";
  if (/Safari/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)) return "Apple";
  return "Google";
}

/**
 * Start hearing in language `tag`. `onWords(text)` is called with everything heard so far, as it grows. Resolves to
 * {stop(), cancel(), done}: `done` resolves to {text, problem}, where `problem` is "" (fine; text may be empty when
 * nothing was said), "mic" (the microphone isn't allowed), "language" (the device can't hear this language live),
 * "network" (the recogniser needs the internet and has none), or "unavailable" (no live recognition after all: record
 * instead). Ends by itself after a pause.
 */
export async function liveListen(tag, onWords = () => {}) {
  return liveWay() === "native" ? nativeListen(tag, onWords) : browserListen(tag, onWords);
}

/** The pause timer every way shares: `end()` after QUIET_MS of no new words (once something was heard). */
function pauses(end) {
  const began = Date.now();
  let last = 0, heard = false;
  const timer = setInterval(() => {
    const now = Date.now();
    if (now - began > MAX_MS || (heard && now - last > QUIET_MS) || (!heard && now - began > NOTHING_MS)) end();
  }, 200);
  return { words() { heard = true; last = Date.now(); }, clear() { clearInterval(timer); } };
}

function browserListen(tag, onWords) {
  const R = browserRecognition();
  const r = new R();
  r.lang = tag;
  r.interimResults = true;
  // (Chrome on Android repeats earlier words when it listens on and on: there it stops at the first pause itself)
  r.continuous = !/Android/i.test((typeof navigator !== "undefined" && navigator.userAgent) || "");
  r.maxAlternatives = 1;
  let finals = "", partial = "", failed = "", settled = false, cancelled = false;
  const text = () => `${finals} ${partial}`.replace(/\s+/g, " ").trim();
  let resolveDone;
  const done = new Promise((res) => { resolveDone = res; });
  const stop = () => { try { r.stop(); } catch { /* ended */ } };
  const quiet = pauses(stop);
  r.onresult = (e) => {
    // (all the results each time: the words so far are the final ones, then those still being heard)
    finals = ""; partial = "";
    for (let i = 0; i < e.results.length; i++) {
      const piece = e.results[i][0] ? e.results[i][0].transcript : "";
      if (e.results[i].isFinal) finals = `${finals} ${piece}`; else partial = `${partial} ${piece}`;
    }
    quiet.words();
    if (!cancelled) onWords(text());
  };
  r.onerror = (e) => { failed = (e && e.error) || "error"; };
  r.onend = () => {
    if (settled) return;
    settled = true;
    quiet.clear();
    const said = cancelled ? "" : text();
    const problem = said || cancelled || !failed || failed === "no-speech" || failed === "aborted" ? ""
      : failed === "not-allowed" ? "mic" : failed === "language-not-supported" ? "language" : failed === "network" ? "network" : "unavailable";
    resolveDone({ text: said, problem });
  };
  try { r.start(); } catch { settled = true; quiet.clear(); resolveDone({ text: "", problem: "unavailable" }); }
  return { stop, cancel: () => { cancelled = true; try { r.abort(); } catch { /* ended */ } }, done };
}

async function nativeListen(tag, onWords) {
  const { speechPlugin } = await import("./app.js");
  let resolveDone, settled = false, cancelled = false, latest = "";
  const done = new Promise((res) => { resolveDone = res; });
  const handles = [];
  const finish = (text, problem) => {
    if (settled) return;
    settled = true;
    quiet.clear();
    for (const h of handles) { try { h.remove(); } catch { /* gone */ } }
    resolveDone({ text: cancelled ? "" : String(text || "").trim(), problem: cancelled ? "" : problem });
  };
  const stop = () => { speechPlugin.liveStop().catch(() => {}); };
  const quiet = pauses(stop);
  handles.push(await speechPlugin.addListener("liveWords", (e) => {
    latest = String((e && e.text) || "");
    quiet.words();
    if (!cancelled) onWords(latest.trim());
  }));
  handles.push(await speechPlugin.addListener("liveEnd", (e) => {
    const err = String((e && e.error) || "");
    const text = String((e && e.text) || latest || "");
    finish(text, text.trim() ? "" : err === "" || err === "NO_MATCH" ? "" : err === "NO_PERMISSION" ? "mic" : err === "LANGUAGE" ? "language" : err === "NETWORK" ? "network" : "unavailable");
  }));
  try { await speechPlugin.liveStart({ lang: tag }); } catch (e) {
    const code = (e && e.code) || "";
    finish("", code === "NO_PERMISSION" ? "mic" : code === "LANGUAGE" ? "language" : "unavailable");
  }
  return { stop, cancel: () => { cancelled = true; speechPlugin.liveCancel().catch(() => {}); finish("", ""); }, done };
}
