// The live conversation helper (prototype "live_helper", the owner, 2026-12-16), opened from Content → Conversation.
// While the learner talks out loud with an AI in its voice mode, this listens to the AI's side only, writes what it
// says on the screen as it goes (every word tappable: meaning, add to my words) and keeps up to three things the
// learner could say next, on the topic and leaning towards the points they ticked to focus on.
//
// It works for a learner who has set up nothing (the owner, 2026-12-16: "a version that uses an AI key and another one
// that doesn't, because the majority of my students probably won't be able to figure that out"). The screen picks its
// way by itself and never sends anyone to Settings:
//   Hearing:  1. the device's own live recognition, free, no key (livehear.js: the browser's, or the phone's own),
//                through the microphone ("live"). First for everyone, even with a transcription key saved (the
//                owner, 2026-12-17, decision A: a saved key's cost line read to him like a request to pay).
//             2. a switch, off unless the learner turns it on (or there is no free listening): the way the device
//                writes recorded speech down (hear-service.js: a transcription key, or the desktop app's/phone's
//                own model), in pieces, from
//                - "tab": the AI in another tab or window on this computer: the browser's own "share a tab" box
//                  (getDisplayMedia) with its sound. Only the AI's voice is in it. Not on phones.
//                - "mic": the AI on another device: this device's microphone hears it from that speaker. The
//                  learner's voice is in it too; with an AI the suggestion request sorts the lines.
//                A key is tried before it listens, and when the switch goes on (hearcheck.js; the owner, 2026-12-18):
//                "Listening" is only ever said about a key that works, and it stops, saying why, when one gives out.
//             3. neither: the learner types or taps what the talk is about.
//   The sheet (the owner, 2026-12-17: "it just looks like a wall of text"): one main button (Start listening,
//             Pause, Listen again) under a dot and the state; "Where is your AI?" (this computer or another device,
//             only on a computer); the key switch; what the AI says, as bubbles; what you could say; the topic.
//   Ideas:    the learner's own AI when they have one (livehelp.js); otherwise Tamkeen's own (liveideas.js: the
//             written topic chats for Spanish and Arabic, conversation moves for every language). Also when the AI
//             doesn't answer.
// Tamkeen never signs in to or reads the learner's AI account: it only hears what the AI says out loud.
// What the requests say is livehelp.js (pure, tested). Shared by the desktop app, the phones and the web app.

import { h } from "../app.js";
import { icon } from "../icons.js";
import { t } from "../i18n.js";
import { setLang } from "../languages.js";
import { askAi, definerConfig, noAi } from "../define-service.js";
import { hear, hearCheck, hearInfo } from "../hear-service.js";
import { PIECE_MS, STOP_AFTER, checkKey, forget, hopeless, inTime, passed, problemText, remember, whyNot } from "../hearcheck.js";
import { liveListen, liveTag, liveWay, liveWhere } from "../livehear.js";
import { offlineIdeas } from "../liveideas.js";
import { CHAT_TOPICS } from "../conversedata.js";
import { GROQ_TURBO, PIECE_SECONDS, QUIET_LEVEL, KEEP_LINES, cleanHelp, helpLevel, helpPrompt, isNoise, sentencesOf } from "../livehelp.js";
import { openModal } from "./modal.js";
import { courseWords, tappable } from "./coursewords.js";

const SHOWN_LINES = 40;           // lines of the AI's speech kept on the screen
const QUIET_CUT_MS = 650;         // a pause this long after speech ends a piece (so words aren't cut in half)
const IDEAS_MS = 8000;            // an answer about what to say next is waited for this long, then Tamkeen's own ideas come
const MIN_MS = PIECE_SECONDS * 500, MAX_MS = PIECE_SECONDS * 1500;

/** A phone or tablet? (Then the AI is on another device: a phone can't listen to an app behind it.) */
const onPhone = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
/** Can this browser share another tab's sound? (Not on phones; some school computers block it by policy.) */
const canShareTab = () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !onPhone();
const WHERE_KEY = "tamkeenLiveWhere", KEY_KEY = "tamkeenLiveUseKey"; // (this device's last answers)
const kept = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode: asked again next time */ } };

/** Open the helper. `focus`: ladder points [{title, drill}]; `topic`: what the learner chose to talk about. */
export function openLiveHelper({ lang, variety = "", level = "2", topic = "", focus = [], explain = "English" } = {}) {
  const ear = hearInfo(lang); // (recorded sound written down: this device's own model, or a transcription key)
  const free = liveWay();     // (the device's own live recognition: free, nothing to set up)
  // The owner, 2026-12-17 (decision A): free listening first for everyone, even with a transcription key saved. The
  // key (or the device's own model) is a switch, off unless the learner turns it on; with no free listening it's used.
  const keySwitch = !!(free && ear.can);
  let useKey = ear.can && (!free || kept(KEY_KEY) === "1");
  const twoPlaces = !onPhone(); // (a computer: the AI may be in another window on it, or on another device)
  let where = twoPlaces && kept(WHERE_KEY) === "computer" ? "computer" : "device";
  const aiOff = noAi() || !definerConfig().key; // ("No AI" chosen, or no AI key: Tamkeen's own ideas)
  const m = openModal({ title: t("Live helper"), wide: true, onClose: () => stopAll() });
  const page = h(`<div class="lvh">
    <div class="lvh-hero">
      <p class="lvh-status"><span class="lvh-dot" aria-hidden="true"></span><span class="lvh-state" aria-live="polite"></span></p>
      <button type="button" class="primary lvh-go"></button>
      <p class="lvh-problem" role="alert" hidden></p>
      <button type="button" class="lvh-free" hidden>${t("Use free listening")}</button>
      <p class="cp-note lvh-cost"></p>
    </div>
    <section class="lvh-how lvh-part">
      <h3>${t("How it listens")}</h3>
      <div class="lvh-wherebox">
        <p class="lvh-q">${t("Where is your AI?")}</p>
        <div class="segmented lvh-where" role="radiogroup" aria-label="${t("Where is your AI?")}">
          <button type="button" class="seg-btn" role="radio" data-where="computer">${icon("computer", 20)}<span>${t("On this computer")}</span></button>
          <button type="button" class="seg-btn" role="radio" data-where="device">${icon("mic", 20)}<span>${t("On another device")}</span></button>
        </div>
      </div>
      <p class="lvh-tip"></p>
      <label class="switch lvh-key"><input type="checkbox" role="switch"><span></span></label>
    </section>
    <section class="lvh-heard lvh-part" aria-label="${t("What your AI said")}">
      <h3>${t("What your AI says")}</h3>
      <p class="lvh-empty">${t("What your AI says shows here as it talks. Tap any word for its meaning.")}</p>
      <div class="lvh-lines"></div>
    </section>
    <section class="lvh-ideas lvh-part" aria-label="${t("What you could say next")}">
      <h3>${icon("speak", 20)}<span>${t("You could say")}</span></h3>
      <ul class="cp-items lvh-idealist"></ul>
      <p class="cp-note lvh-ideanote" aria-live="polite"></p>
    </section>
    <section class="lvh-topic lvh-part">
      <h3>${t("What are you talking about?")}</h3>
      <div class="cp-chips lvh-chips"></div>
      <form class="lvh-typed"><input type="text" class="cp-own lvh-own" maxlength="200" autocomplete="off"><button type="submit" class="lvh-ask">${icon("sparkle", 18)}<span>${t("Suggest")}</span></button></form>
    </section>
  </div>`);
  m.body.append(page);
  const $ = (s) => page.querySelector(s);
  const stopWords = courseWords(page, { dialect: variety });
  const own = $(".lvh-own");
  own.placeholder = t("A few words, or what it just said");
  if (topic) own.value = topic;

  // ----- how it hears, what that costs, and where things stand -----
  const go = $(".lvh-go"), state = $(".lvh-state"), problem = $(".lvh-problem"), cost = $(".lvh-cost"), tip = $(".lvh-tip");
  const keyBox = $(".lvh-key input");
  // idle, checking (the key is being tried), ready (it works: one more tap), on, paused, or failed (it didn't start, or
  // stopped by itself; the problem line says why). `src`: what it's listening with.
  let mode = "idle", src = "", broke = false, checkRun = 0;
  const freeBtn = $(".lvh-free");
  let costText = "";
  /** How it would listen now: "live" (free), "tab" (the shared tab, recorded), "mic" (recorded), "" (it can't). */
  const way = () => (free && !useKey ? "live" : !ear.can ? "" : where === "computer" && canShareTab() ? "tab" : "mic");
  const say = (text = "", calm = false) => { problem.textContent = text; problem.hidden = !text; problem.classList.toggle("calm", calm); };
  const groq = /groq/i.test(ear.provider || "");
  const perHour = `$${GROQ_TURBO.perHour.toFixed(2)}`;
  function showState() {
    const w = way();
    page.classList.toggle("on", mode === "on");
    go.hidden = !w;
    go.classList.toggle("primary", mode !== "on");
    go.disabled = mode === "checking";
    go.innerHTML = mode === "on" ? `${icon("pause", 20)}<span>${t("Pause")}</span>`
      : mode === "checking" ? `<span class="spinner" aria-hidden="true"></span><span>${t("Checking…")}</span>`
        : mode === "failed" ? `${icon("refresh", 20)}<span>${t("Try again")}</span>`
          : mode === "ready" && w === "tab" ? `${icon("computer", 20)}<span>${t("Choose the tab")}</span>`
            : `${icon("mic", 20)}<span>${mode === "paused" ? t("Listen again") : t("Start listening")}</span>`;
    state.textContent = !w ? t("This device can't listen")
      : mode === "on" ? (src === "tab" ? t("Listening to the shared tab") : t("Listening to your AI"))
        : mode === "checking" ? t("Checking your key") : mode === "ready" ? t("Your key works")
          : mode === "failed" ? (broke ? t("Listening has stopped") : t("Not listening"))
            : mode === "paused" ? t("Paused") : t("Not listening yet");
    // (When it failed, what still works takes the place of what it costs.)
    freeBtn.hidden = !(mode === "failed" && free);
    cost.hidden = mode === "failed" && !!free;
    cost.textContent = mode !== "failed" ? costText
      : ear.local ? t("Tamkeen still helps: tap a topic or type what your AI said, below.") : t("The topics below still work without a key.");
    $(".lvh-how").hidden = mode === "on" || !w;
  }
  function showHow() {
    const w = way();
    for (const b of page.querySelectorAll(".lvh-where .seg-btn")) {
      const on = b.dataset.where === where;
      b.classList.toggle("on", on);
      b.setAttribute("aria-checked", String(on));
    }
    $(".lvh-wherebox").hidden = !twoPlaces;
    tip.textContent = w === "tab" ? t("When you press Start, pick your AI's tab in the box that opens and tick \"Also share tab audio\".")
      : where === "computer" ? t("Let your AI talk through this computer's speakers, not headphones. Tamkeen hears it through the microphone.")
        : t("Put this device near the speaker of the one your AI is on (not headphones).");
    $(".lvh-key").hidden = !keySwitch;
    keyBox.checked = useKey;
    $(".lvh-key span").textContent = ear.local ? t("Use this device's own speech model instead (works offline)")
      : groq ? t("Use my Groq key instead (more accurate, about {0} an hour)", perHour)
        : t("Use my {0} key instead (more accurate, charged by the minute)", ear.provider);
    costText = !w ? t("Tamkeen still helps: tap a topic or type what your AI said, below.")
      : w === "live" ? t("Free. The sound goes to {0} to be written down.", liveWhere())
        : ear.local ? t("Free. Nothing leaves this device.")
          : groq ? t("Uses your Groq key: about {0} an hour. Each line shows {1} after it's said.", perHour, t(GROQ_TURBO.delay))
            : t("Uses your {0} key, which charges by the minute.", ear.provider);
    showState();
  }
  /** Back to not listening yet, when how it listens has changed (a check still running no longer counts). */
  function rest() {
    checkRun++;
    say();
    if (mode !== "on" && mode !== "paused") mode = "idle";
  }
  /** It didn't start, or it stopped by itself: say which, why, and what to do. */
  function failed(kind, stopped = false) {
    mode = "failed";
    broke = stopped;
    say(ear.local ? t("This device's speech model didn't work.") : problemText(kind, ear.provider));
    showState();
  }
  /** Is the key good? Tried for real, unless it worked a moment ago. False also when that no longer matters. */
  async function tryKey() {
    const check = hearCheck(lang), mine = ++checkRun;
    if (passed(check.id)) return true;
    mode = "checking";
    say();
    showState();
    const why = await checkKey(check);
    if (closed || mine !== checkRun) return false;
    if (why) { failed(why); return false; }
    mode = "ready";
    showState();
    return true;
  }
  for (const b of page.querySelectorAll(".lvh-where .seg-btn")) {
    b.onclick = () => { where = b.dataset.where; keep(WHERE_KEY, where); rest(); showHow(); };
  }
  keyBox.onchange = () => { useKey = keyBox.checked; keep(KEY_KEY, useKey ? "1" : "0"); rest(); showHow(); if (useKey) tryKey(); };
  freeBtn.onclick = () => { useKey = false; rest(); showHow(); start(way()); }; // (for now: the switch is remembered as it was)
  showHow();

  // ----- the talk so far, and the ideas -----
  const heard = [];      // the AI's lines, newest last
  let topicNow = topic;
  let asking = false, again = false;
  const lines = $(".lvh-lines");
  function addLine(text, { pending = false } = {}) {
    $(".lvh-empty").hidden = true;
    const p = h(`<p class="lvh-line${pending ? " pending" : ""}"></p>`);
    setLang(p, lang);
    p.textContent = text;
    if (!pending) tappable(p, lang, { source: t("Live helper") });
    lines.append(p);
    while (lines.children.length > SHOWN_LINES) lines.firstElementChild.remove();
    lines.scrollTop = lines.scrollHeight; // the newest line in view, without moving the rest of the sheet
    return p;
  }
  function keepLines(text) {
    for (const s of sentencesOf(text)) heard.push(s);
    heard.splice(0, Math.max(0, heard.length - KEEP_LINES * 2));
  }
  const ideaNote = $(".lvh-ideanote");
  const WAITING = t("Ideas appear here when your AI speaks, or tap a topic.");
  ideaNote.textContent = WAITING;
  function showIdeas(ideas) {
    const ul = $(".lvh-idealist");
    ul.style.minHeight = `${Math.max(parseFloat(ul.style.minHeight) || 0, ul.offsetHeight)}px`; // (what is under it stays put)
    ul.innerHTML = "";
    for (const i of ideas) {
      const li = h(`<li class="lvh-idea"><span class="lvh-kind" aria-hidden="true">${icon(i.kind === "question" ? "question" : i.kind === "focus" ? "target" : i.kind === "help" ? "words" : "speak", 20)}</span><span class="cp-row-text"><span class="lvh-say"></span><small></small></span></li>`);
      const say = li.querySelector(".lvh-say");
      setLang(say, lang);
      say.textContent = i.text;
      tappable(say, lang, { tr: i.meaning, source: t("Live helper") });
      li.querySelector("small").textContent = i.meaning;
      ul.append(li);
    }
  }
  /** Tamkeen's own ideas, with no AI (liveideas.js), and the point to practise, if any. `why`: a line said first. */
  let turn = 0;
  function builtIn(why = "") {
    const got = offlineIdeas({ lang, variety, topic: topicNow, heard, focus, turn: turn++ });
    showIdeas(got.ideas); // (also when there are none: the ones for an older line don't stay)
    const tip = got.tip ? t("Try to use: {0}", got.tip) : "";
    ideaNote.textContent = [why, got.ideas.length ? tip : WAITING].filter(Boolean).join(" ");
  }
  /** Ask for what to say next (one request at a time: a piece heard meanwhile asks again when it's back). */
  async function suggest({ fresh = "", mixed = false, pending = null } = {}) {
    if (aiOff) { builtIn(); return; }
    if (asking) { again = true; if (pending) { pending.classList.remove("pending"); tappable(pending, lang, { source: t("Live helper") }); keepLines(fresh); } return; }
    asking = true;
    if (!mixed) showIdeas([]); // (they were for the line before; a mixed piece may be the learner reading one of them out)
    ideaNote.textContent = t("Thinking of what you could say…");
    try {
      const prompt = helpPrompt({ lang, variety, explain, level: helpLevel(level), topic: topicNow, heard, fresh, mixed, focus });
      const answer = cleanHelp(await inTime(askAi(prompt), IDEAS_MS));
      if (closed) return;
      if (pending) {
        pending.remove();
        if (answer.partner) { addLine(answer.partner); keepLines(answer.partner); }
      }
      if (answer.ideas.length) { showIdeas(answer.ideas); ideaNote.textContent = ""; }
      else if (mixed && !answer.partner) ideaNote.textContent = ""; // (only the learner was heard: the ideas still fit)
      else builtIn();
    } catch (e) {
      if (closed) return;
      if (pending) { pending.classList.remove("pending"); tappable(pending, lang, { source: t("Live helper") }); keepLines(fresh); }
      builtIn(t("Your AI didn't answer ({0}), so these are Tamkeen's own ideas.", (e && e.kind !== "slow" && e.message) || t("no answer")));
    } finally {
      asking = false;
      if (again && !closed) { again = false; suggest({ fresh: "", mixed: false }); }
    }
  }

  // ----- topics and typing (works with no listening at all) -----
  const chips = $(".lvh-chips");
  for (const name of CHAT_TOPICS.filter((x) => x !== "Just chat")) {
    const b = h(`<button type="button" class="cp-chip"></button>`);
    b.textContent = t(name);
    b.onclick = () => { own.value = t(name); topicNow = name; for (const c of chips.children) c.classList.toggle("on", c === b); suggest(); };
    chips.append(b);
  }
  $(".lvh-typed").onsubmit = (e) => {
    e.preventDefault();
    const said = own.value.trim();
    if (!said) { own.focus(); return; }
    topicNow = said;
    for (const c of chips.children) c.classList.remove("on");
    suggest();
  };

  // ----- listening: pieces of about PIECE_SECONDS, cut at a pause; silent ones are never sent -----
  let stream = null, extra = null, ctx = null, recorder = null, watch = 0, wake = null, closed = false;
  let lost = 0; // (pieces in a row that couldn't be written down)
  let queue = Promise.resolve();
  let ear2 = null, liveRun = 0; // (live recognition now running: {stop, cancel, done}; which loop may go on)
  function stopAll() {
    closed = true;
    if (ear2) { ear2.cancel(); ear2 = null; }
    clearInterval(watch);
    if (recorder && recorder.state !== "inactive") { recorder.onstop = null; try { recorder.stop(); } catch { /* gone */ } }
    for (const s of [stream, extra]) if (s) s.getTracks().forEach((tr) => tr.stop());
    stream = extra = recorder = null;
    if (ctx) { ctx.close().catch(() => {}); ctx = null; }
    if (wake) { wake.release().catch(() => {}); wake = null; }
    stopWords();
  }
  function pause() {
    liveRun++;
    if (ear2) { ear2.cancel(); ear2 = null; }
    clearInterval(watch);
    if (recorder && recorder.state !== "inactive") { recorder.onstop = null; try { recorder.stop(); } catch { /* gone */ } }
    for (const s of [stream, extra]) if (s) s.getTracks().forEach((tr) => tr.stop());
    stream = extra = recorder = null;
    if (wake) { wake.release().catch(() => {}); wake = null; }
    page.style.setProperty("--lvh-level", "0");
    if (!closed) { mode = "paused"; showState(); }
  }
  /** Now listening: the hero says so and its button becomes Pause. */
  function listening() { mode = "on"; lost = 0; say(); showState(); }

  /** Hear with the device's own live recognition (no key): one stretch of speech at a time, again and again. */
  async function startLive() {
    src = "live";
    try { wake = navigator.wakeLock ? await navigator.wakeLock.request("screen") : null; } catch { wake = null; }
    listening();
    const tag = liveTag(lang, variety);
    let quietRuns = 0;
    const mine = ++liveRun;
    while (!closed && mine === liveRun) {
      let shown = null;
      const run = await liveListen(tag, (words) => {
        if (!words) return;
        if (!shown) shown = addLine("", { pending: true });
        shown.textContent = words;
        lines.scrollTop = lines.scrollHeight;
      });
      ear2 = run;
      const { text, problem } = await run.done;
      if (ear2 === run) ear2 = null;
      if (shown) shown.remove();
      if (closed || mine !== liveRun) return;
      if (problem) {
        pause();
        const orKey = keySwitch && problem !== "mic" ? ` ${t("Or switch on your key below and try again.")}` : "";
        say((problem === "mic" ? t("Tamkeen needs permission to use the microphone to hear your AI.")
          : problem === "language" ? t("This device can't write down this language as it's spoken. Type or tap what you're talking about below.")
            : problem === "network" ? t("Listening needs the internet on this device. Type or tap what you're talking about below.")
              : t("Couldn't start listening.")) + orKey);
        return;
      }
      if (text && !isNoise(text)) { quietRuns = 0; gotWords(text); }
      else if (++quietRuns >= 3) await new Promise((r) => setTimeout(r, 400)); // (a short breath between silent runs)
    }
  }

  async function start(kind) {
    if (!kind) return;
    if (kind === "live") return startLive();
    src = kind;
    // (The sound meter is made while the tap is fresh: after the check some browsers would leave it asleep.)
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    if (!(await tryKey())) return;
    // (A browser only opens its share box straight after a tap. If the check took too long, one more tap does it.)
    if (kind === "tab" && navigator.userActivation && !navigator.userActivation.isActive) { mode = "ready"; showState(); return; }
    go.disabled = true;
    try {
      if (kind === "tab") {
        extra = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
          systemAudio: "include", selfBrowserSurface: "exclude", surfaceSwitching: "include",
        });
        const sound = extra.getAudioTracks();
        if (!sound.length) {
          extra.getTracks().forEach((tr) => tr.stop());
          extra = null;
          throw new Error(t("No sound was shared. Choose the AI's tab, and tick \"Also share tab audio\" before Share."));
        }
        stream = new MediaStream(sound);
        sound[0].addEventListener("ended", () => { if (!closed) pause(); });
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      }
    } catch (e) {
      go.disabled = false;
      if (kind === "tab" && e && (e.name === "InvalidStateError" || e.name === "InvalidAccessError")) { mode = "ready"; showState(); return; } // (that tap was too old)
      const blocked = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
      say(blocked
        ? (kind === "tab"
          ? t("The tab wasn't shared (you may have pressed Cancel, or this computer blocks it). Try again, choose \"On another device\", or type below.")
          : t("Tamkeen needs permission to use the microphone to hear your AI."))
        : ((e && e.message) || t("Couldn't start listening.")));
      return;
    }
    go.disabled = false;
    if (closed) { pause(); return; }
    try { wake = navigator.wakeLock ? await navigator.wakeLock.request("screen") : null; } catch { wake = null; }
    listening();
    if (ctx.state === "suspended") await ctx.resume().catch(() => {});
    const node = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser();
    an.fftSize = 1024;
    node.connect(an);
    const buf = new Float32Array(an.fftSize);
    const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((x) => window.MediaRecorder && MediaRecorder.isTypeSupported(x));
    let began = 0, loudest = 0, quietSince = 0, chunks = [];
    const piece = () => {
      if (!stream) return;
      chunks = [];
      loudest = 0; quietSince = 0; began = Date.now();
      recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      recorder.onstop = () => {
        const blob = loudest >= QUIET_LEVEL && chunks.length ? new Blob(chunks, { type: recorder.mimeType || type || "audio/webm" }) : null;
        if (stream) piece();
        if (blob) queue = queue.then(() => writeDown(blob)).catch(() => {});
      };
      recorder.start();
    };
    piece();
    clearInterval(watch);
    watch = setInterval(() => {
      if (!recorder || recorder.state !== "recording") return;
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const s of buf) sum += s * s;
      const level = Math.sqrt(sum / buf.length);
      page.style.setProperty("--lvh-level", String(Math.min(1, level * 9)));
      const now = Date.now(), long = now - began;
      if (level >= QUIET_LEVEL) { loudest = Math.max(loudest, level); quietSince = 0; } else if (!quietSince) quietSince = now;
      const spoke = loudest >= QUIET_LEVEL;
      if ((spoke && long >= MIN_MS && quietSince && now - quietSince >= QUIET_CUT_MS) || long >= MAX_MS || (!spoke && long >= PIECE_SECONDS * 1000)) recorder.stop();
    }, 60);
  }
  async function writeDown(blob) {
    if (closed || mode === "failed") return;
    let said = "";
    try { said = (await (ear.local ? hear(blob, lang) : inTime(hear(blob, lang), PIECE_MS))).text; } catch (e) {
      if (closed || mode === "failed") return;
      // One lost piece is only mentioned; several in a row, or a key that is no good any more, stop the listening.
      const why = whyNot(e);
      if (mode === "on" && (++lost >= STOP_AFTER || (!ear.local && hopeless(why)))) { forget(); pause(); failed(why, true); }
      else say(t("The last bit didn't come through."), true);
      return;
    }
    if (closed || mode === "failed") return;
    lost = 0;
    if (!ear.local) remember(hearCheck(lang).id);
    say();
    if (isNoise(said)) return;
    gotWords(said);
  }
  /** A piece of what was heard, written down: on the screen, then ideas. */
  function gotWords(said) {
    if (src !== "tab" && !aiOff) {
      // (heard with the learner's own voice: shown greyed until the request says which words were the AI's)
      suggest({ fresh: said, mixed: true, pending: addLine(said, { pending: true }) });
    } else if (aiOff) {
      addLine(said);
      keepLines(said);
      suggest();
    } else {
      addLine(said);
      suggest({ fresh: said, mixed: false }); // (its request is made at once, so the piece isn't in "so far" twice)
      keepLines(said);
    }
  }
  go.onclick = () => (mode === "on" ? pause() : start(way()));
  return m;
}
