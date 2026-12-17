// The live conversation helper (prototype "live_helper", the owner, 2026-12-16), opened from Content → Conversation.
// While the learner talks out loud with an AI in its voice mode, this listens to the AI's side only, writes what it
// says on the screen as it goes (every word tappable: meaning, add to my words) and keeps up to three things the
// learner could say next, on the topic and leaning towards the points they ticked to focus on.
//
// It works for a learner who has set up nothing (the owner, 2026-12-16: "a version that uses an AI key and another one
// that doesn't, because the majority of my students probably won't be able to figure that out"). The screen picks its
// way by itself and never sends anyone to Settings:
//   Hearing:  1. the device already writes speech down (hear-service.js: the desktop app's own model, the phone's
//                on-device model, or a transcription key): recorded in pieces, from
//                - "tab": the AI in another tab or window on this computer: the browser's own "share a tab" box
//                  (getDisplayMedia) with its sound. Only the AI's voice is in it. Not on phones.
//                - "mic": the AI on another device: this device's microphone hears it from that speaker. The
//                  learner's voice is in it too; with an AI the suggestion request sorts the lines.
//             2. otherwise the device's own live recognition, free, no key (livehear.js: the browser's, or the
//                phone's own), through the microphone ("live").
//             3. neither: the learner types or taps what the talk is about.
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
import { hear, hearInfo } from "../hear-service.js";
import { liveListen, liveTag, liveWay, liveWhere } from "../livehear.js";
import { offlineIdeas } from "../liveideas.js";
import { CHAT_TOPICS } from "../conversedata.js";
import { GROQ_TURBO, PIECE_SECONDS, QUIET_LEVEL, KEEP_LINES, cleanHelp, helpLevel, helpPrompt, isNoise, sentencesOf } from "../livehelp.js";
import { openModal } from "./modal.js";
import { courseWords, tappable } from "./coursewords.js";

const SHOWN_LINES = 40;           // lines of the AI's speech kept on the screen
const QUIET_CUT_MS = 650;         // a pause this long after speech ends a piece (so words aren't cut in half)
const MIN_MS = PIECE_SECONDS * 500, MAX_MS = PIECE_SECONDS * 1500;

/** Can this browser share another tab's sound? (Not on phones; some school computers block it by policy.) */
const canShareTab = () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia)
  && !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");

/** Open the helper. `focus`: ladder points [{title, drill}]; `topic`: what the learner chose to talk about. */
export function openLiveHelper({ lang, variety = "", level = "2", topic = "", focus = [], explain = "English" } = {}) {
  const ear = hearInfo(lang);
  const live = ear.can ? "" : liveWay(); // (no way to write speech down set up: the device's own, free)
  const aiOff = noAi() || !definerConfig().key; // ("No AI" chosen, or no AI key: Tamkeen's own ideas)
  const m = openModal({ title: t("Live helper"), wide: true, onClose: () => stopAll() });
  const page = h(`<div class="lvh">
    <div class="lvh-start">
      <p class="cp-note lvh-lead">${t("Talk to your AI out loud as usual. Tamkeen listens to the AI, writes down what it says, and suggests what you could say next.")}</p>
      <div class="lvh-sources">
        <button type="button" class="cp-row lvh-source" data-src="tab">${icon("computer", 20)}<span class="cp-row-text"><span>${t("The AI is in another tab on this computer")}</span><small>${t("Pick its tab in the box that opens and tick \"Also share tab audio\".")}</small></span></button>
        <button type="button" class="cp-row lvh-source" data-src="mic">${icon("mic", 20)}<span class="cp-row-text"><span>${t("The AI is on another device")}</span><small>${t("Put this device near the other one's speaker. Tamkeen hears it through the microphone.")}</small></span></button>
      </div>
      <p class="cp-note lvh-cost"></p>
    </div>
    <div class="lvh-run" hidden>
      <div class="lvh-status"><span class="lvh-dot" aria-hidden="true"></span><span class="lvh-state" aria-live="polite"></span><button type="button" class="linkish lvh-stop"></button></div>
    </div>
    <section class="lvh-heard" hidden aria-label="${t("What your AI said")}">
      <h3>${t("Your AI said")}</h3>
      <div class="lvh-lines"></div>
    </section>
    <section class="lvh-ideas" aria-label="${t("What you could say next")}">
      <h3>${t("You could say")}</h3>
      <ul class="cp-items lvh-idealist"></ul>
      <p class="cp-note lvh-ideanote" aria-live="polite"></p>
    </section>
    <section class="lvh-topic">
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

  // ----- how it hears, and what that costs -----
  const tabBtn = $('[data-src="tab"]');
  if (!canShareTab() || !ear.can) tabBtn.remove();
  const cost = $(".lvh-cost");
  if (live) {
    const mic = $('[data-src="mic"]');
    mic.dataset.src = "live";
    mic.querySelector(".cp-row-text").innerHTML = `<span>${t("Listen to my AI")}</span><small>${t("Let its voice come out of a speaker near this device (not headphones). Tamkeen hears it through the microphone.")}</small>`;
    cost.textContent = t("Free, with nothing to set up: this device writes down what it hears (it sends the sound to {0} to do that).", liveWhere());
  } else if (!ear.can) {
    for (const b of page.querySelectorAll(".lvh-source")) b.remove();
    cost.textContent = t("This device can't listen to your AI, but Tamkeen still helps: type or tap what you're talking about below.");
  } else if (ear.local) {
    cost.textContent = t("What the AI says is written down on this device: nothing is sent anywhere, and it costs nothing.");
  } else if (/groq/i.test(ear.provider)) {
    cost.textContent = t("Written down by Groq with your key: about {0} an hour of listening (under a cent for 10 minutes). Each piece shows {1} after it's said.", `$${GROQ_TURBO.perHour.toFixed(2)}`, t(GROQ_TURBO.delay));
  } else {
    cost.textContent = t("Written down by {0} with your key, which charges for each minute of sound.", ear.provider);
  }

  // ----- the talk so far, and the ideas -----
  const heard = [];      // the AI's lines, newest last
  let topicNow = topic;
  let asking = false, again = false;
  const lines = $(".lvh-lines");
  function addLine(text, { pending = false } = {}) {
    $(".lvh-heard").hidden = false;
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
    ul.innerHTML = "";
    for (const i of ideas) {
      const li = h(`<li class="lvh-idea"><span class="lvh-kind" aria-hidden="true">${icon(i.kind === "question" ? "question" : i.kind === "focus" ? "target" : i.kind === "help" ? "words" : "speak", 18)}</span><span class="cp-row-text"><span class="lvh-say"></span><small></small></span></li>`);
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
    if (got.ideas.length) showIdeas(got.ideas);
    const tip = got.tip ? t("Try to use: {0}", got.tip) : "";
    ideaNote.textContent = [why, got.ideas.length ? tip : WAITING].filter(Boolean).join(" ");
  }
  /** Ask for what to say next (one request at a time: a piece heard meanwhile asks again when it's back). */
  async function suggest({ fresh = "", mixed = false, pending = null } = {}) {
    if (aiOff) { builtIn(); return; }
    if (asking) { again = true; if (pending) { pending.classList.remove("pending"); tappable(pending, lang, { source: t("Live helper") }); keepLines(fresh); } return; }
    asking = true;
    ideaNote.textContent = t("Thinking of what you could say…");
    try {
      const prompt = helpPrompt({ lang, variety, explain, level: helpLevel(level), topic: topicNow, heard, fresh, mixed, focus });
      const answer = cleanHelp(await askAi(prompt));
      if (pending) {
        pending.remove();
        if (answer.partner) { addLine(answer.partner); keepLines(answer.partner); }
      }
      if (answer.ideas.length) { showIdeas(answer.ideas); ideaNote.textContent = ""; }
      else ideaNote.textContent = t("No ideas this time. They come again when your AI speaks.");
    } catch (e) {
      if (pending) { pending.classList.remove("pending"); tappable(pending, lang, { source: t("Live helper") }); keepLines(fresh); }
      builtIn(t("Your AI didn't answer ({0}), so these are Tamkeen's own ideas.", (e && e.message) || t("no answer")));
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
  let stream = null, extra = null, ctx = null, recorder = null, watch = 0, wake = null, closed = false, src = "";
  let queue = Promise.resolve();
  const state = $(".lvh-state"), stopBtn = $(".lvh-stop");
  const setState = (s) => { state.textContent = s; };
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
    page.classList.remove("on");
    $(".lvh-start").hidden = false;
    $(".lvh-run").hidden = true;
  }
  stopBtn.onclick = () => (stream || src === "live" ? pause() : null);
  const LISTENING = { tab: "Listening to the shared tab…", mic: "Listening through the microphone…", live: "Listening through the microphone…" };

  /** Hear with the device's own live recognition (no key): one stretch of speech at a time, again and again. */
  async function startLive() {
    src = "live";
    try { wake = navigator.wakeLock ? await navigator.wakeLock.request("screen") : null; } catch { wake = null; }
    page.classList.add("on");
    $(".lvh-start").hidden = true;
    $(".lvh-run").hidden = false;
    stopBtn.textContent = t("Stop listening");
    setState(t(LISTENING.live));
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
        cost.textContent = problem === "mic" ? t("Tamkeen needs permission to use the microphone to hear your AI.")
          : problem === "language" ? t("This device can't write down this language as it's spoken. Type or tap what you're talking about below.")
            : problem === "network" ? t("Listening needs the internet on this device. Type or tap what you're talking about below.")
              : t("Couldn't start listening.");
        return;
      }
      if (text && !isNoise(text)) { quietRuns = 0; gotWords(text); }
      else if (++quietRuns >= 3) await new Promise((r) => setTimeout(r, 400)); // (a short breath between silent runs)
    }
  }

  async function start(kind) {
    if (kind === "live") return startLive();
    src = kind;
    const sources = page.querySelectorAll(".lvh-source");
    for (const b of sources) b.disabled = true;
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
        sound[0].addEventListener("ended", () => { if (!closed) { pause(); setState(""); } });
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      }
    } catch (e) {
      for (const b of sources) b.disabled = false;
      const blocked = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
      cost.textContent = blocked
        ? (kind === "tab"
          ? t("The tab wasn't shared (you may have pressed Cancel, or this computer blocks it). Try again, use the other device, or type below.")
          : t("Tamkeen needs permission to use the microphone to hear your AI."))
        : ((e && e.message) || t("Couldn't start listening."));
      return;
    }
    for (const b of sources) b.disabled = false;
    if (closed) { pause(); return; }
    try { wake = navigator.wakeLock ? await navigator.wakeLock.request("screen") : null; } catch { wake = null; }
    page.classList.add("on");
    $(".lvh-start").hidden = true;
    $(".lvh-run").hidden = false;
    stopBtn.textContent = t("Stop listening");
    setState(t(LISTENING[kind]));
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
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
    if (closed) return;
    let said = "";
    try { said = (await hear(blob, lang)).text; } catch (e) {
      setState(t("Couldn't write it down: {0}", (e && e.message) || t("no answer")));
      return;
    }
    if (closed || isNoise(said)) return;
    setState(t(LISTENING[src] || LISTENING.mic));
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
  for (const b of page.querySelectorAll(".lvh-source")) b.onclick = () => start(b.dataset.src);
  return m;
}
