// A voice call with an AI inside Tamkeen (prototype "voice_call", the owner, 2026-12-18), opened from Content →
// Conversation. One phone can't run an AI app's call and the live helper at once (Android lets no app hear another
// app's call), so here Tamkeen makes the call itself: the learner talks, the AI answers out loud (Google's Gemini Live,
// voicecall.js), what it says appears as it says it, every word tappable, with up to three things to say next. The
// learner's own words are not written down. With the prototype "call_script" (the owner, 2026-12-25) the call fills the
// screen and both sides stand in one script, the learner's mistakes marked at once (callscript.js here and in js/).
//
// It runs on the learner's own "Gemini key for calls", a setting of its own: no other key is used for calls, and this
// one for nothing but calls (the owner). The key is tried before each call. The key field here is the one in Settings.
//
// Only for learners who answered that they are 18 or older (callage.js): asked before the key field shows, and checked
// again before a key is saved or used, before the microphone, and before every connection.

import { h, saveSettings, state } from "../app.js";
import { callStatus, callYoungNote, callsOpenNow, requireCallAge } from "../callage.js";
import { changeLink } from "../onlineage.js";
import { callAudio } from "../callaudio.js";
import { ideaKeeper } from "../callideas.js";
import { mannerRule } from "../convprompt.js";
import { asWritten, wordsRule, wordsUsed } from "../callwords.js";
import { cleanKey, askJson } from "../definer.js";
import { transport } from "../define-service.js";
import { CHECK_MS, hopeless, inTime, problemText } from "../hearcheck.js";
import { t } from "../i18n.js";
import { keyboardRoom } from "../gamelook.js";
import { icon } from "../icons.js";
import { setLang } from "../languages.js";
import { offlineIdeas } from "../liveideas.js";
import { KEEP_LINES, cleanHelp, helpLevel, helpPrompt, sentencesOf } from "../livehelp.js";
import { meterView } from "../micmeter.js";
import { feature } from "../prototype.js";
import { micProblem } from "../review/pronounce.js";
import { kindOf } from "../trouble.js";
import { CALL_KEY, checkCallKey, clock, makeCall } from "../voicecall.js";
import { askView } from "./callask.js";
import { callFolders } from "./callfolders.js";
import { likely } from "../callscript.js";
import { callScriptView, wrapStretch } from "./callscript.js";
import { courseWords, tappable } from "./coursewords.js";
import { KEY_GUIDES, showKeyHelpOver } from "./keyhelp.js";
import { openModal } from "./modal.js";

const TOLD = "callPrivacyTold";   // the line about where the voice goes has been read once on this device
const TOLD_SCRIPT = "callPrivacyToldScript"; // ... and the one that says the learner's words are written down too
const FIXES = "callCorrections";  // "0": the learner switched the corrections off (call_script)
const FOLDED = "callIdeasFolded"; // "1": "You could say" is folded away (call_script)
const LINES = 40;                 // turns of the AI's kept on the screen
const NO_SPACE = ["ja", "zh", "th"];
const ICON = { question: "question", focus: "target", help: "words", own: "edit" };
const SAID = 8;                   // lines of the talk sent with what the learner types (call_ask)
const ASK_SECONDS = 15;           // a request for ideas nobody answers is given up (the screen stops waiting sooner: callideas.js)
const TIGHT = 520;                // px: with less screen than this left while typing, the rest makes room

const savedKey = () => cleanKey(((state.status && state.status.settings) || {})[CALL_KEY] || "");
const kept = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage off: asked or chosen again next time */ } };
const toldKey = () => (feature("call_script") ? TOLD_SCRIPT : TOLD);
const told = () => kept(toldKey()) === "1";

let goodKey = "";                 // the key that last worked, so the next call starts without trying it again

/** Why this key can't make a call right now ("" = it can). */
async function keyTrouble(key) {
  if (!callsOpenNow()) return "age";
  if (key === goodKey) return "";
  if (navigator.onLine === false) return "network";
  let slow = false;
  const ask = async ({ url, headers }) => {
    try {
      const res = await inTime(fetch(url, { headers, cache: "no-store" }), CHECK_MS);
      return { status: res.status, text: await res.text() };
    } catch (e) {
      slow = kindOf(e) === "slow";
      return { status: 0, text: "" };
    }
  };
  const kind = await checkCallKey(key, ask);
  if (!kind) goodKey = key;
  return slow ? "slow" : kind;
}

/** A failure in plain words. A key or model problem is put right on this screen, not in another part of Settings. */
export function callProblem(kind) {
  if (kind === "key") return t("Gemini refused this key. It may be wrong or expired. Paste another one.");
  if (kind === "model") return t("This key can't make voice calls. Paste another one.");
  return problemText(kind, "Gemini");
}

/** The "Gemini key for calls" field, here and in Settings. `flush()` saves what is typed at once. */
export function callKeyField({ onSaved = () => {} } = {}) {
  const el = h(`<div class="ai-field ai-wide vc-keyfield">
    <label for="vcKey">Gemini key for calls</label>
    <div class="ai-key"><input type="password" id="vcKey" autocomplete="off" spellcheck="false" autocapitalize="off"><button type="button" class="vc-show" aria-pressed="false">Show</button></div>
    <span class="small vc-saved" role="status"></span>
    <button type="button" class="vc-gethelp">How to get a key</button></div>`);
  // (the owner, 2026-12-24: the screen that asks for a key also shows how to get one)
  el.querySelector(".vc-gethelp").onclick = () => showKeyHelpOver("gemini", { guides: { gemini: KEY_GUIDES.gemini }, used: "talk with you in voice calls", // (calls run on Gemini only)
    paste: ["Paste it into Tamkeen", "Come back here and paste the key into the box called <b>Gemini key for calls</b>."] });
  const input = el.querySelector("input");
  const note = el.querySelector(".vc-saved");
  const show = el.querySelector(".vc-show");
  input.value = savedKey();
  let timer = 0;
  const say = (text, bad = false) => { note.textContent = text; note.style.color = bad ? "var(--danger)" : "var(--teal)"; };
  async function save() {
    clearTimeout(timer);
    const key = cleanKey(input.value);
    if (key === savedKey()) return;
    if (key && (await callStatus()) !== "ok") return; // (the field isn't shown then: an account changed under it)
    try {
      await saveSettings({ [CALL_KEY]: key });
      say(key ? t("Saved") : t("Key removed."));
      onSaved(key);
    } catch (e) { say(t("The key couldn't be saved: {0}", e.message), true); }
  }
  input.addEventListener("input", (e) => {
    clearTimeout(timer);
    if (/^insertFrom(Paste|Drop)/.test(e.inputType || "")) save();
    else timer = setTimeout(save, 700);
  });
  input.addEventListener("change", save);
  show.onclick = () => {
    const hidden = input.type === "password";
    input.type = hidden ? "text" : "password";
    show.setAttribute("aria-pressed", String(hidden));
    show.textContent = hidden ? t("Hide") : t("Show");
  };
  return { el, input, flush: save, quiet: () => { note.textContent = ""; } };
}

/** The card in Settings, with the other keys, while the prototype is on. Returns what to do on leaving. */
export function callKeyCard(body) {
  if (!feature("voice_call")) return () => {};
  const card = h(`<section class="card stack" id="callkey"><h2>Voice calls</h2>
    <p class="small">For talking with an AI in Content, under Conversation. This key is used only for calls.</p>
    <div class="vc-agepart"></div></section>`);
  const about = card.querySelector("p"), part = card.querySelector(".vc-agepart");
  let field = null;
  // The key field only for 18 or older (or a DLI student); the age question behind a button; a younger learner sees why
  // not, and when calls open.
  async function draw() {
    const status = await callStatus();
    if (status === "ok" && field) return;
    field = status === "ok" ? callKeyField() : null;
    about.hidden = status === "young";
    if (field) part.replaceChildren(field.el);
    else if (status === "young") { // (why, and "Change it" for a mistyped date: the page draws itself again after)
      part.replaceChildren(h(`<p class="small vc-young"></p>`), changeLink());
      part.firstChild.textContent = callYoungNote();
    }
    else {
      part.replaceChildren(h(`<button type="button" class="vc-setup">Set up voice calls</button>`));
      part.firstChild.onclick = async () => { await requireCallAge(); draw(); };
    }
  }
  const onAge = () => { if (card.isConnected) { draw(); return; } window.removeEventListener("tamkeen:online-age", onAge); window.removeEventListener("tamkeen:call-age", onAge); };
  window.addEventListener("tamkeen:online-age", onAge);
  window.addEventListener("tamkeen:call-age", onAge);
  body.append(card);
  draw();
  return () => field && field.flush();
}

/**
 * The call, in a sheet. `prompt`: what the AI is told (convprompt.js, the version for a call). `useOwn()`: the learner
 * would rather use their own AI app. Call it from the tap itself: sound can only start from a tap on an iPhone. The age
 * comes first: nothing of the call opens until it is settled.
 */
export async function openVoiceCall(opts) {
  if (callsOpenNow()) callSheet(opts, true);
  else if (await requireCallAge(opts)) callSheet(opts, false); // (the question came between the tap and here: no sound yet)
}

/** The parts only the whole-screen call has (prototype "call_script"): its own top row, the fold, the quiet line. */
function fullScreen(el) {
  el.classList.add("vc-full");
  const top = el.querySelector(".vc-top");
  const now = h(`<div class="vc-now"></div>`);
  now.append(...top.children);
  top.append(h(`<h2 class="vc-title">Voice call</h2>`), now,
    h(`<label class="lvh-key vc-fixes"><span>Corrections</span><input type="checkbox" role="switch"></label>`),
    h(`<button type="button" class="ghost icon vc-x" data-close title="Close" aria-label="Close">${icon("close", 24)}</button>`));
  el.querySelector(".vc-privacy").textContent = t("What you say or type goes to Google, and it is written on this screen during the call. Tamkeen doesn't keep it. Depending on your key's plan, Google may use it to improve its products, and people there may review it.");
  const head = el.querySelector(".vc-ideas h3");
  const fold = h(`<button type="button" class="vc-fold">${icon("chevron", 16)}</button>`);
  fold.prepend(...head.childNodes);
  head.append(fold);
  const paused = h(`<p class="vc-paused" role="status" hidden>Corrections are paused for now. The call goes on.</p>`);
  el.querySelector(".vc-said").after(paused);
  let meter = null, nomic = null;
  if (feature("call_mic_meter")) {
    meter = meterView(icon("micoff", 20));
    now.querySelector(".lvh-dot").after(meter.el); // (the dot goes: it moved by itself)
    now.querySelector(".lvh-dot").hidden = true;
    nomic = h(`<p class="vc-nomic" role="status" hidden>We can't hear your microphone. Check that it's switched on and that no other app is using it.</p>`);
    paused.before(nomic);
  }
  return { title: top.querySelector(".vc-title"), now, fixes: top.querySelector("input"), fold, paused, meter, nomic, folded: false };
}

function callSheet(opts, fromTap) {
  const { lang, variety = "", level = "2", topic = "", focus = [], explain = "English", prompt = "", scene = "", words = null, useOwn = () => {} } = opts;
  const gap = NO_SPACE.includes(lang) ? "" : " ";
  const el = h(`<div class="vc lvh" data-view="ready">
    <div class="vc-top"><p class="lvh-status" role="status"><span class="lvh-dot" aria-hidden="true"></span><span class="lvh-state"></span></p>
      <p class="vc-time" role="timer" aria-live="off" aria-label="Length of the call" hidden></p></div>
    <p class="lvh-problem vc-problem" role="alert" hidden></p>
    <div class="vc-key" hidden><p class="vc-need">Calls need a Gemini key.</p></div>
    <p class="cp-note vc-privacy" hidden>What you say goes to Google. Depending on your key's plan, Google may use it to improve its products, and people there may review it.</p>
    <section class="vc-said" aria-label="What the AI says" hidden><p class="lvh-empty">What the AI says appears here. Tap a word to see what it means.</p><div class="vc-lines"></div></section>
    <section class="vc-ideas" hidden><h3>${icon("speak", 20)}<span>You could say</span></h3><div class="vc-next"><p class="vc-wait" hidden>Thinking of what you could say…</p><p class="vc-none" role="status"></p><button type="button" class="vc-retry" hidden>${icon("refresh", 20)}<span>Try again</span></button><ul class="cp-items lvh-idealist"></ul></div></section>
    <div class="vc-bar">
      <button type="button" class="primary vc-start">${icon("phone", 20)}<span>Start call</span></button>
      <button type="button" class="vc-own">Use my own AI app</button>
      <button type="button" class="vc-mute" aria-pressed="false">${icon("mic", 20)}<span>Mute</span></button>
      <button type="button" class="danger-solid vc-hang">${icon("hangup", 20)}<span>Hang up</span></button>
    </div></div>`);
  const $ = (s) => el.querySelector(s);
  const full = feature("call_script") ? fullScreen(el) : null; // (the whole screen, one script: callscript.js)
  const [dot, word, time, problem, keyBox, privacy, said, lines, ideas, place, wait, none, retry, list, startBtn, ownBtn, muteBtn, hangBtn] =
    [".lvh-dot", ".lvh-state", ".vc-time", ".vc-problem", ".vc-key", ".vc-privacy", ".vc-said", ".vc-lines", ".vc-ideas", ".vc-next", ".vc-wait", ".vc-none", ".vc-retry", ".lvh-idealist", ".vc-start", ".vc-own", ".vc-mute", ".vc-hang"].map($);
  const field = callKeyField({ onSaved: () => { problem.hidden = true; } });
  keyBox.append(field.el);

  let audio = null, call = null, lock = null, ticking = 0;
  let view = "ready", stage = "";       // stage: checking, connecting, talking, lost
  let began = 0, length = 0, muted = false;
  let turn = null;                      // the AI's turn being spoken: {p, rest, text, done}
  let heard = [];
  const live = () => view === "call";
  const script = full && callScriptView({
    lang, variety, level, explain, hopeless, why: kindOf,
    ask: (prompt) => { if (!callsOpenNow()) throw new Error("NO_KEY"); return askJson({ provider: "gemini", model: "", key: savedKey(), effort: "low" }, prompt, transport); },
    onSay: (text) => { if (audio) audio.sayingWord(text); },
    paused: (yes) => { full.paused.hidden = !yes; },
  });
  /** How formal what the learner is given to say must be: one rule for what they type and for the suggestions. */
  const manner = () => mannerRule({ lang, variety, scene, opening: script.opening(SAID) });
  const own = full && feature("call_ask") ? askView({
    about: () => ({ lang, variety, explain, level: helpLevel(level), topic, lines: script.soFar(SAID).filter((l) => l.who !== "me" || likely(l.text, lang)), manner: manner() }),
    ask: (prompt) => { if (!callsOpenNow()) throw new Error("NO_KEY"); return askJson({ provider: "gemini", model: "", key: savedKey(), effort: "low" }, prompt, transport); },
    row: (idea) => ideaRow(idea),
    trouble(e) {
      const kind = navigator.onLine === false ? "network" : kindOf(e) || "key";
      // (Google answers "quota" for a limit that passes and for an empty account alike)
      return kind === "rate" || kind === "credit" ? t("Your Gemini key has reached its limit for now. The call goes on. Try this again later.") : callProblem(kind);
    },
    onAnswer: () => { ideas.scrollTop = 0; },
  }) : null;
  // The learner's own words in the suggestions (call_folder_words; callfolders.js)
  const theirs = full && feature("call_folder_words") ? callFolders({
    lang, setup: words,
    picking(yes) { el.classList.toggle("vc-picking", yes); ideas.scrollTop = 0; },
    changed() { keeper.renew(); },
  }) : null;
  if (full) {
    if (own) place.before(own.el);
    if (theirs) place.before(theirs.el);
    lines.replaceWith(script.el);
    said.removeAttribute("aria-label"); // (the script inside it has its own)
    $(".vc-said > .lvh-empty").remove();
    full.fixes.checked = kept(FIXES) !== "0";
    script.setMarks(full.fixes.checked);
    full.fixes.onchange = () => { keep(FIXES, full.fixes.checked ? "1" : "0"); script.setMarks(full.fixes.checked); };
    fold(kept(FOLDED) === "1");
    full.fold.onclick = () => { fold(!full.folded); keep(FOLDED, full.folded ? "1" : "0"); keeper.fold(full.folded); };
  }
  /** "You could say" folded away: no ideas are asked for until it is opened again. */
  function fold(yes) {
    full.folded = yes;
    full.fold.setAttribute("aria-expanded", String(!yes));
    place.hidden = yes;
    if (theirs) theirs.el.hidden = yes;
    if (own) own.el.hidden = yes; // (what is typed in it stays)
  }
  const nothingSaid = () => (full ? script.empty : !lines.children.length);

  function show(next) {
    view = next;
    el.dataset.view = next;
    el.classList.toggle("on", next === "call");
    startBtn.hidden = next === "call";
    startBtn.querySelector("span").textContent = next === "ended" ? t("Call again") : t("Start call");
    ownBtn.hidden = next !== "ready";
    muteBtn.hidden = hangBtn.hidden = next !== "call";
    time.hidden = next === "ready" || !length && next === "ended";
    said.hidden = next === "ready" || (next === "ended" && nothingSaid());
    if (next !== "call") ideas.hidden = true;
    if (next === "ready") { keyBox.hidden = !!savedKey(); privacy.hidden = told(); }
    else { keyBox.hidden = true; privacy.hidden = true; }
    $(".vc-top").hidden = next === "ready" && !full;
    if (full) { full.title.hidden = next !== "ready"; full.now.hidden = next === "ready"; }
    tick();
  }

  /** The state line and the clock. */
  function tick() {
    if (live() && began) length = (Date.now() - began) / 1000;
    let unheard = false;
    if (full && full.meter) {
      const mine = stage === "talking" && !!audio && !audio.talking();
      unheard = full.meter.unheard(Date.now(), { yours: live() && mine, muted, off: !!audio && audio.micOff() }) && live() && stage === "talking";
      el.dataset.mic = !live() || stage !== "talking" ? "off" : muted ? "muted" : unheard ? "none" : mine ? "you" : "ai";
      full.nomic.hidden = !unheard;
    }
    const now = view === "ended" ? t("Call ended")
      : stage === "lost" ? t("Reconnecting…")
        : stage !== "talking" ? t("Connecting…")
          : audio && audio.talking() ? t("Speaking")
            : muted ? t("You're muted") : unheard ? t("Can't hear you") : t("Listening to you…");
    if (word.textContent !== now) word.textContent = now;
    el.classList.toggle("quiet", live() && (stage !== "talking" || muted));
    const c = clock(length);
    if (time.textContent !== c) time.textContent = c;
  }

  // ---- what the AI says ----
  function addText(text) {
    if (!turn) {
      const p = h(`<p class="vc-line"><span class="vc-rest"></span></p>`);
      setLang(p, lang);
      lines.append(p);
      while (lines.children.length > LINES) lines.firstChild.remove();
      $(".lvh-empty").hidden = true;
      turn = { p, rest: p.firstChild, text: "", done: 0 };
    }
    turn.text += text;
    settle(false);
  }
  /** Finished sentences become tappable; the one still being said stays plain until it ends. */
  function settle(all) {
    if (!turn) return;
    const parts = sentencesOf(turn.text);
    const till = all ? parts.length : parts.length - 1;
    while (turn.done < till) {
      const s = parts[turn.done++];
      const span = document.createElement("span");
      span.textContent = s;
      turn.rest.before(span, gap);
      tappable(span, lang, { source: t("Voice call") });
      heard.push(s);
    }
    heard = heard.slice(-KEEP_LINES);
    turn.rest.textContent = all ? "" : parts[parts.length - 1] || "";
    lines.scrollTop = lines.scrollHeight;
    if (all) turn = null;
  }

  // ---- what the learner could say ----
  /** One thing to say: the words, each tappable, and what they mean. */
  function ideaRow(i) {
    const li = h(`<li class="lvh-idea"><span class="lvh-kind" aria-hidden="true">${icon(ICON[i.kind] || "speak")}</span><span class="cp-row-text"><span class="lvh-say"></span><small></small></span></li>`);
    const say = li.querySelector(".lvh-say");
    setLang(say, lang);
    say.textContent = i.text;
    tappable(say, lang, { tr: i.meaning, source: t("Voice call") });
    for (const m of i.marks || []) wrapStretch(say, m.from, m.to, () => Object.assign(document.createElement("span"), { className: "vc-mine" }));
    if (i.marks && i.marks.length) { // (for a screen reader, which doesn't see the line under them)
      const note = h(`<span class="vc-mine-note"></span>`);
      note.textContent = t("Your words: {0}", i.marks.map((m) => m.word).join(", "));
      li.querySelector(".cp-row-text").append(note);
    }
    if (i.meaning) { // (its full stop stays at its own end when the app runs the other way)
      const own = document.createElement("bdi");
      own.textContent = i.meaning;
      li.querySelector("small").append(own);
    }
    return li;
  }
  /**
   * What stands under "You could say" (callideas.js says when): the ideas, or a line in their place: "thinking", or
   * "none", with "Try again" when there is something to ask about. The place keeps its height, so the script above stays
   * where it is. Only "none" is read out by a screen reader: "Thinking" would talk over the AI at every turn.
   */
  function showIdeas(what, got, again) {
    const height = place.offsetHeight;
    if (full && place.contains(document.activeElement)) full.fold.focus({ preventScroll: true }); // (what had the focus goes)
    list.replaceChildren(...got.slice(0, 3).map(ideaRow));
    list.hidden = what !== "ideas";
    wait.hidden = what !== "thinking";
    none.textContent = what === "none" ? t("No ideas this time. They come again when your AI speaks.") : "";
    retry.hidden = what !== "none" || !again;
    place.setAttribute("aria-busy", String(what === "thinking"));
    ideas.hidden = false;
    place.style.minHeight = `${Math.max(parseFloat(place.style.minHeight) || 0, height, place.offsetHeight)}px`;
    ideas.scrollTop += Math.min(0, place.getBoundingClientRect().top - ideas.getBoundingClientRect().top); // (scrolled to the last idea: back to the first)
    lines.scrollTop = lines.scrollHeight;
  }
  const aiLines = () => (full ? script.aiSaid(KEEP_LINES) : [...heard, turn ? turn.rest.textContent : ""].filter(Boolean).slice(-KEEP_LINES));
  const myLines = () => (full ? script.soFar(Infinity).filter((l) => l.who === "me" && likely(l.text, lang)).map((l) => l.text) : []);
  /** The built-in ideas, set `n`; with "Use my words" on, the first set from there that holds one, if any does. */
  function builtIn(n) {
    const at = (turn) => offlineIdeas({ lang, variety, topic, heard: aiLines(), focus, turn }).ideas;
    const words = theirs ? theirs.words : [];
    if (!words.length) return at(n);
    const marked = (list) => list.map((i) => ({ ...i, marks: wordsUsed(asWritten(i, words, lang), words, lang) }));
    const sets = [0, 1, 2, 3].map((k) => marked(at(n + k)));
    return sets.find((got) => got.some((i) => i.marks.length)) || sets[0];
  }
  /** One request for what to say to the AI's newest line. (Given up by the device itself after ASK_SECONDS.) */
  async function askIdeas() {
    if (!callsOpenNow()) throw new Error("NO_KEY");
    const batch = theirs ? theirs.batch(script.soFar(SAID).filter((l) => l.who === "me").slice(-2).map((l) => l.text)) : [];
    const ask = helpPrompt({ lang, variety, explain, level: helpLevel(level), topic, heard: aiLines(), said: myLines(), fresh: "", mixed: false, focus, call: true, manner: own ? manner() : "", words: wordsRule(batch, { lang, variety }) });
    const answer = await askJson({ provider: "gemini", model: "", key: savedKey(), effort: "low" }, ask, (req) => transport({ ...req, timeout: ASK_SECONDS }));
    return cleanHelp(answer).ideas.filter((i) => likely(i.text, lang)).map((i) => (batch.length ? { ...i, marks: wordsUsed(i, batch, lang) } : i));
  }
  const keeper = ideaKeeper({ lang, said: myLines, ask: askIdeas, builtIn, show: showIdeas, hopeless: (e) => hopeless(kindOf(e)) });
  retry.onclick = () => keeper.retry();
  if (full) keeper.fold(full.folded);

  // ---- the call ----
  function fail(text) {
    stop();
    problem.textContent = text;
    problem.hidden = false;
    field.quiet();
    show(nothingSaid() ? "ready" : "ended");
  }
  let aged = false; // (sent back to the age question, once)
  function failKind(kind) {
    if (kind === "age") { if (!aged) { aged = true; m.close(); openVoiceCall(opts); } return; }
    if (kind === "key" || kind === "model") goodKey = "";
    fail(callProblem(kind));
    if (kind === "key" || kind === "model") { keyBox.hidden = false; $(".vc-need").hidden = true; }
  }
  /** Everything off: the line, the microphone, the sound, the screen kept awake. */
  function stop() {
    const c = call, a = audio;
    call = null; audio = null;
    keeper.reset();
    if (c) c.hangUp();
    if (a) a.close();
    if (full) script.end(); else settle(true);
    if (own) own.stop();
    if (full && full.meter) full.meter.clear({ mic: true });
    stage = "";
    clearInterval(ticking);
    if (lock) lock.release().catch(() => {});
    lock = null;
  }
  const hangUp = () => { if (!live()) return; stop(); show("ended"); };

  async function keepAwake() {
    if (!live() || lock || !navigator.wakeLock) return;
    try {
      const l = await navigator.wakeLock.request("screen");
      if (!live()) { l.release().catch(() => {}); return; }
      lock = l;
      l.addEventListener("release", () => { if (lock === l) lock = null; });
    } catch { /* low battery: the screen may go dark, the call goes on */ }
  }

  async function start() {
    if (live()) return;
    if (!callsOpenNow()) { failKind("age"); return; }
    let mine;
    // The sound is made first, inside the tap.
    try { mine = callAudio({ onPiece: (b) => call && call.speak(b), onLevel: (n) => (full && full.meter) ? full.meter.level(n) : dot.parentNode.style.setProperty("--lvh-level", Math.min(1, n * 6).toFixed(2)), onLost: () => back() }); }
    catch { fail(t("This browser can't make voice calls. Try the newest Chrome, Edge, Safari or Firefox.")); return; }
    if ((await callStatus()) !== "ok") { mine.close(); failKind("age"); return; } // (another account since the sheet opened)
    if (field.input.value && !keyBox.hidden) await field.flush();
    const key = savedKey();
    if (!key) {
      mine.close();
      problem.hidden = true;
      keyBox.hidden = false;
      field.input.focus();
      return;
    }
    if (!privacy.hidden) keep(toldKey(), "1");
    audio = mine;
    problem.hidden = true;
    if (full) { script.reset(); if (own) own.reset(); }
    else { lines.replaceChildren(); $(".lvh-empty").hidden = false; }
    keeper.reset();
    list.replaceChildren(); wait.hidden = retry.hidden = true; none.textContent = ""; place.style.minHeight = "";
    ideas.hidden = !full;
    if (theirs) theirs.begin();
    heard = []; turn = null; began = 0; length = 0;
    setMute(false);
    stage = "checking";
    show("call");
    clearInterval(ticking);
    ticking = setInterval(tick, 200);
    const kind = await keyTrouble(key);
    if (audio !== mine) return;         // hung up meanwhile
    if (kind) { failKind(kind); return; }
    try { await mine.mic(); } catch (e) {
      if (audio === mine) fail(t(micProblem(e)) || t("Tamkeen needs permission to use the microphone to hear you."));
      return;
    }
    if (audio !== mine) return;
    call = makeCall({
      key, lang, prompt, mine: !!full,
      on: {
        state(s) { if (audio !== mine) return; if (s === "ended") { hangUp(); return; } stage = s; if (s === "talking" && !began) began = Date.now(); if (s === "lost") { if (full) script.end(); keeper.interrupted(); } tick(); },
        audio: (b) => { mine.play(b); if (audio === mine) keeper.voice(); },
        said: (s) => { if (audio !== mine) return; if (full) script.said(s); else addText(s); keeper.words(s); },
        heard: (s) => { if (full && audio === mine) script.heard(s); },
        interrupted: () => { mine.hush(); if (audio !== mine) return; if (full) script.interrupted(); else settle(true); keeper.interrupted(); },
        written: () => { if (audio === mine) keeper.written(); },
        turn: () => { if (audio !== mine) return; if (full) script.turn(); else settle(true); keeper.turn(); },
        failed: (k) => { if (audio === mine) failKind(k); },
      },
    });
    call.start();
    keepAwake();
  }

  function setMute(yes) {
    muted = yes;
    if (full && full.meter) full.meter.clear();
    if (audio) audio.mute(yes);
    if (call) call.mute(yes);
    muteBtn.setAttribute("aria-pressed", String(yes));
    muteBtn.innerHTML = `${icon(yes ? "micoff" : "mic", 20)}<span></span>`;
    muteBtn.lastChild.textContent = yes ? t("Unmute") : t("Mute");
    tick();
  }

  /** Back from a dark screen, another app, or a spell without internet. */
  async function back() {
    if (!live() || !audio || document.visibilityState === "hidden") return;
    const mine = audio;
    mine.wake();
    keepAwake();
    if (!call) return;
    call.nudge();
    if (mine.micAlive()) return;
    if (full && full.meter) full.meter.clear({ mic: true });
    try { await mine.remic(); } catch (e) { if (audio === mine) fail(t(micProblem(e)) || t("Tamkeen needs permission to use the microphone to hear you.")); }
  }

  startBtn.onclick = start;
  hangBtn.onclick = hangUp;
  muteBtn.onclick = () => setMute(!muted);
  ownBtn.onclick = () => { m.close(); useOwn(); };
  document.addEventListener("visibilitychange", back);
  window.addEventListener("online", back);
  window.addEventListener("pagehide", hangUp);
  // Escape during a call closes a word's popup, never the call (caught before the sheet hears it).
  let shutAt = 0; // (call_script: when Escape last closed a word or a mistake's card)
  const onEscape = (e) => {
    if (e.key !== "Escape" || [...document.querySelectorAll(".modal-back")].pop() !== m.el && full) return;
    if (theirs && theirs.shut()) { e.stopImmediatePropagation(); e.preventDefault(); shutAt = Date.now(); return; }
    if (full && script.closeTop()) { shutAt = Date.now(); e.stopImmediatePropagation(); e.preventDefault(); return; }
    if (!live()) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    word.click(); // (a tap beside the popup closes it)
  };
  const m = openModal({
    title: t("Voice call"), wide: true, cls: full ? "vc-modal vc-whole" : "vc-modal", cross: !full,
    onClose() {
      stop();
      if (full) script.close();
      view = "ended";
      if (own) typing(false);
      if (theirs) theirs.close();
      stopWords();
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("online", back);
      window.removeEventListener("pagehide", hangUp);
      window.removeEventListener("keydown", onEscape, true);
    },
  });
  m.body.append(el);
  if (full) {
    script.listen(el, () => word.click());
    // Android's back button and a controller's B send Escape, then press the X if the screen is still there: when that
    // Escape closed something open over the call, the X waits for the next press.
    m.el.addEventListener("click", (e) => { if (!e.isTrusted && Date.now() - shutAt < 100 && e.target.closest("[data-close]")) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }
  // Typing on a phone: the call takes the part of the screen the keyboard leaves, and what isn't needed for typing makes
  // room. The script gets its height back as the keyboard goes, at the place where it was.
  function room() {
    const on = !!own && document.activeElement === own.input;
    const over = on ? keyboardRoom(window.visualViewport, window.innerHeight) : null;
    m.el.style.top = over ? `${over.top}px` : "";
    m.el.style.height = over ? `${over.height}px` : "";
    m.el.style.bottom = over ? "auto" : "";
    const tight = on && (over ? over.height : window.innerHeight) < TIGHT;
    if (tight && !el.classList.contains("vc-typing")) ideas.scrollTop = 0;
    el.classList.toggle("vc-typing", tight);
  }
  function typing(yes) {
    for (const [on, what] of [[window.visualViewport, "resize"], [window.visualViewport, "scroll"], [window, "resize"]]) if (on) on[yes ? "addEventListener" : "removeEventListener"](what, room);
    if (yes) { own.input.addEventListener("focus", room); own.input.addEventListener("blur", () => setTimeout(room, 0)); }
  }
  if (own) typing(true);
  const stopWords = courseWords(el, { dialect: variety, onSay: (text) => { if (audio) audio.sayingWord(text); } });
  window.addEventListener("keydown", onEscape, true);
  // A stray tap beside the sheet must not end a call.
  m.el.addEventListener("click", (e) => { if (e.target === m.el && live()) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  show("ready");
  if (fromTap && savedKey() && told()) start();
  else callStatus().then((status) => { if (status !== "ok") failKind("age"); }); // (an account changed since the last look)
}
