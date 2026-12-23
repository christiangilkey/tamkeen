// The sheet of "Fill in what's missing" (prototype vocab_fill_missing; the owner, 2026-12-23: "there should be a
// button in vocab to generate all the missing elements of selected cards that are missing things"). Opened from the
// Vocab page's selection bar with the ticked cards (pages/vocab.js).
//
// Three faces, in one sheet:
//   1. What is missing: one row for each part a card can hold, with how many of the cards lack it, where it would come
//      from, and a tick. Under the rows, plainly, what Start will use: how many AI requests, on whose key, roughly what
//      that costs when the model's price is known, and what needs no key at all.
//   2. Running: "12 of 40", what is being done, and Stop. Every card is saved as it is filled, so Stop, closing the
//      sheet or leaving the page keeps what was finished.
//   3. Done: what was filled in, what the AI was really asked, and what couldn't be filled in and why.
// What it does is review/fillmissing.js (no screen there, tested on its own); this file hands it the app's own
// generators and draws. Shared by every version (the phone and the web app take the whole review folder).

import { api, esc, h, state, toast } from "../app.js";
import { t } from "../i18n.js";
import { langInfo } from "../languages.js";
import { openModal } from "../components/modal.js";
import { openverseOn } from "../components/cardpic.js";
import { askAi, definerConfig, noAi } from "../define-service.js";
import { PROVIDERS, definerModeOf, onUsage } from "../definer.js";
import { costCents, formatCents } from "../tokenuse.js";
import { aiMakes } from "../helpersource.js";
import { NO_MEANINGS, dictionaryDefine } from "../meanings.js";
import { freeExample } from "../examples.js";
import { azureReady, voiceMode } from "../cardvoice.js";
import { cardLanguage, voiceMaker } from "../voiceplay.js";
import { addPictures, onProgress as onPictures, stopPictures } from "../picturebatch.js";
import { librarySentence } from "./sentencefind.js";
import { FILL_PARTS, PART_NAMES, START_TICKED, planFill, roughCents, startFill } from "./fillmissing.js";

const settings = () => (state.status && state.status.settings) || {};
const isOnline = () => typeof navigator === "undefined" || navigator.onLine !== false;
const cardsText = (n) => (n === 1 ? t("1 card") : t("{0} cards", n));

/** The settings as review/fillmissing.js reads them (waysToFill). */
export function fillEnv() {
  const s = settings();
  const key = !!definerConfig().key;
  const aiReady = !noAi() && key;
  const mode = voiceMode(s);
  const maker = !!voiceMaker(s);
  return {
    mode: definerModeOf(s),
    aiReady,
    aiProblem: noAi() ? "AI is turned off (Settings → Word definitions → No AI), so this isn't available." : "NO_KEY",
    aiSentences: aiMakes(s, "sentence", aiReady),
    online: isOnline(),
    voice: maker ? mode : mode === "azure" && !azureReady(s) ? "azure-setup" : mode === "computer" ? "elsewhere" : "device",
    pictures: openverseOn(),
  };
}

/**
 * The normal word save (PATCH /vocab/<id>, as an edit on the card: it reaches the other devices) for the parts just
 * filled in. A sentence is sent with `sentence_if`, the save's own "only while it is still exactly this": a card that
 * got a sentence meanwhile (from another device, by sync) keeps it, and then the translation written for ours isn't
 * kept either. Resolves to what was kept; card `v` itself gets it.
 */
export async function saveParts(v, change, now = Date.now() / 1000, send = api) {
  const { sentence, ...rest } = change;
  const kept = {};
  if (sentence) {
    const row = await send(`/vocab/${v.id}`, { method: "PATCH", body: { sentence, sentence_if: v.sentence || "" } });
    if (row && typeof row.sentence === "string" && row.sentence !== sentence) {
      Object.assign(v, { sentence: row.sentence, translation: row.translation || v.translation || "" });
      delete rest.translation;
    } else { v.sentence = sentence; kept.sentence = sentence; }
  }
  if (Object.keys(rest).length) {
    await send(`/vocab/${v.id}`, { method: "PATCH", body: rest });
    Object.assign(v, rest);
    Object.assign(kept, rest);
  }
  if (Object.keys(kept).length) v.updated_at = now;
  return kept;
}

/** The parts of a card this looks at, read again from the device when the sheet opens (the list may be minutes old). */
const FRESH = ["meaning", "sentence", "translation", "picture", "voice"];
async function refresh(cards) {
  try {
    const list = await api("/vocab");
    const byId = new Map((Array.isArray(list) ? list : []).map((w) => [w.id, w]));
    for (const v of cards) {
      const w = byId.get(v.id);
      if (w) for (const k of FRESH) if (w[k] !== undefined && w[k] !== v[k]) v[k] = w[k];
    }
  } catch { /* the list as it is */ }
}

/** Where each part comes from, in a line under its name. */
const HOW = {
  dictionary: "From the built-in dictionary. No key needed.",
  "dictionary+ai": "From the built-in dictionary first, then your AI for the words it doesn't have.",
  ai: "Written by your AI.",
  free: "A real sentence that uses the word, from Tatoeba, Wiktionary or your own library, with its translation when it has one. No key needed.",
  sites: "From Wikimedia Commons, one card every few seconds. A photo is kept only when it clearly shows the word, so many cards get none. No key needed.",
  computer: "Made by this computer's own voices and kept with the card. No key needed.",
  device: "This device's own voice says your cards as you play them, so there is nothing to make.",
  elsewhere: "Your computer makes your cards' voices by itself; they reach this device when it syncs.",
};
const howLine = (part, way, plan) => {
  if (part === "audio" && way.how === "azure") return t("Made with your Azure voice key and kept with the card: about {0} characters of your allowance.", plan.chars.toLocaleString());
  if (part === "sentence" && way.how === "ai") return t("Written by your AI, with its translation.");
  if (part === "translation" && way.how === "ai") return t("Translated by your AI.");
  return t(HOW[way.how] || "");
};

/**
 * Open the sheet for `cards` (the Vocab page's own card objects: they get what is filled in). `onChange()` is called
 * when cards changed and the sheet has stopped working on them (the list is drawn again).
 */
export function openFillMissing(cards, { onChange = () => {} } = {}) {
  const ticks = { ...START_TICKED };
  let run = null;        // the run, once Start was pressed
  let report = null;     // its report, once it ended
  let live = null;       // the run's latest news
  let stopping = false;
  let closed = false;
  let spent = { cents: 0, unpriced: 0 };
  let offUsage = null, offPictures = null;
  let pics = null;       // how the picture finder is going, once it was handed cards

  const langOf = (v) => cardLanguage(v);
  const studyName = (lang) => (langInfo(lang) || {}).name || "the language being learned";
  const options = () => ({ langOf, study: studyName, speaks: definerConfig().language || "English", provider: definerConfig().provider, model: definerConfig().model });

  const m = openModal({ title: t("Fill in what's missing"), cls: "fm-back", onClose: () => leave() });
  const box = h(`<div class="fm"></div>`);
  m.body.append(box);

  /** The sheet went (closed, or the page left): a run stops after the step it is on, and its work is kept. */
  function leave() {
    if (closed) return;
    closed = true;
    window.removeEventListener("hashchange", onHash);
    if (offPictures) offPictures();
    if (run && !report) {
      run.stop();
      run.finished.then((r) => {
        toast(t("Stopped: {0} of {1} cards were done. What was filled in is kept.", r.done, r.total));
        onChange();
      });
    }
  }
  const onHash = () => m.close();
  window.addEventListener("hashchange", onHash);

  // ---------------------------------------------------------------- 1. what is missing
  function drawPlan() {
    const env = fillEnv();
    const plan = planFill(cards, ticks, env, { langOf });
    const { ways, counts } = plan;
    // A part shows when it could ever be filled here; it can be ticked when cards lack it and it can be done now.
    const rows = FILL_PARTS.filter((part) => !(part === "picture" && !env.pictures)).map((part) => {
      const way = ways[part];
      const none = !counts[part];
      const quiet = part === "audio" && !way.can && !way.problem;  // (a device voice: nothing is ever made)
      const can = way.can && !none;
      if (!can) ticks[part] = false;
      const count = quiet ? "" : none ? t("None missing") : cardsText(counts[part]);
      const why = way.problem
        ? `${esc(t(way.problem.text))}${way.problem.href ? ` <a class="fm-go" href="${esc(way.problem.href)}">${esc(t(way.problem.button))}</a>` : ""}`
        : esc(howLine(part, way, plan));
      return `<label class="fm-row${can ? "" : " fm-off"}">
        <input type="checkbox" class="fm-tick" data-part="${part}"${ticks[part] ? " checked" : ""}${can ? "" : " disabled"}>
        <span class="fm-name">${esc(t(PART_NAMES[part]))}</span>
        <span class="fm-count">${esc(count)}</span>
        <span class="fm-how">${none && !quiet ? "" : why}</span>
      </label>`;
    });
    const actionable = FILL_PARTS.some((part) => counts[part] && ways[part].can && !(part === "picture" && !env.pictures));
    const lacking = FILL_PARTS.some((part) => counts[part] && (ways[part].can || ways[part].problem) && !(part === "picture" && !env.pictures));
    if (!lacking) {
      box.innerHTML = `<p class="fm-lead">${esc(cards.length === 1 ? t("Nothing is missing on this card.") : t("Nothing is missing on these {0} cards.", cards.length))}</p>
        <div class="fm-foot"><button type="button" class="primary fm-close">${esc(t("Done"))}</button></div>`;
      box.querySelector(".fm-close").onclick = () => m.close();
      return;
    }
    const todo = plan.todo.length;
    box.innerHTML = `<p class="fm-lead">${esc(cards.length === 1 ? t("1 card selected. Only empty parts are filled in: nothing you wrote is changed.")
        : t("{0} cards selected. Only empty parts are filled in: nothing you wrote is changed.", cards.length))}</p>
      <div class="fm-rows">${rows.join("")}</div>
      <p class="fm-use" role="status">${esc(useLine(plan, env))}</p>
      <div class="fm-foot"><button type="button" class="primary fm-start"${todo ? "" : " disabled"}>${esc(!todo ? t("Start") : todo === 1 ? t("Fill in 1 card") : t("Fill in {0} cards", todo))}</button></div>`;
    for (const tick of box.querySelectorAll(".fm-tick")) {
      tick.onchange = () => {
        ticks[tick.dataset.part] = tick.checked;
        drawPlan();
        const again = box.querySelector(`.fm-tick[data-part="${tick.dataset.part}"]`);  // (drawn anew: the keyboard stays on it)
        if (again) again.focus({ preventScroll: true });
      };
    }
    for (const a of box.querySelectorAll(".fm-go")) a.onclick = () => m.close();  // (the link itself goes to Settings)
    box.querySelector(".fm-start").onclick = () => start(env);
    if (!actionable) box.querySelector(".fm-use").textContent = t("Nothing here can be filled in on this device right now.");
  }

  /** What Start will use, said plainly: the AI requests, on whose key, about what they cost, and what needs no key. */
  function useLine(plan, env) {
    const said = [];
    const ai = FILL_PARTS.some((part) => ticks[part] && plan.counts[part] && plan.ways[part].how.includes("ai")) ? plan.requests : 0;
    if (ai) {
      const name = (PROVIDERS[definerConfig().provider] || {}).short || t("your AI");
      said.push(plan.exact
        ? (ai === 1 ? t("This sends 1 request to {0} with your own key.", name) : t("This sends about {0} requests to {1} with your own key, one at a time ({2} cards in each).", ai, name, 20))
        : (ai === 1 ? t("This sends at most 1 request to {0} with your own key (none if the dictionary has the words).", name)
          : t("This sends at most {0} requests to {1} with your own key, one at a time (fewer if the dictionary has the words).", ai, name)));
      const cents = roughCents(cards, ticks, env, options());
      if (cents !== null) said.push(cents < 0.05 ? t("That costs less than 0.1¢.") : t("That costs roughly {0}.", formatCents(cents)));
    } else if (plan.todo.length) said.push(t("Nothing ticked uses an AI key."));
    if (ticks.audio && plan.ways.audio.how === "azure" && plan.chars) said.push(t("The voices use your Azure allowance."));
    if (!plan.todo.length) return t("Tick what you want filled in.");
    return said.join(" ");
  }

  // ---------------------------------------------------------------- 2. running
  function start(env) {
    spent = { cents: 0, unpriced: 0 };
    offUsage = onUsage((use) => { const c = costCents(use); if (c === null) spent.unpriced += 1; else spent.cents += c; });
    const now = () => Date.now() / 1000;
    run = startFill(cards, ticks, env, {
      ...options(),
      online: isOnline,
      dictionary: async (ctx) => {
        try { return await dictionaryDefine(ctx, { quick: true, language: definerConfig().language || "English" }); }
        catch (e) { if (e && e.message === NO_MEANINGS) e.noDictionary = true; throw e; }
      },
      ask: askAi,
      freeSentence: freeExample,
      librarySentence,
      voice: voiceMaker(settings()),
      pictures: (list) => {
        offPictures = onPictures((p) => { pics = p; if (report && !closed) drawDone(); });
        return addPictures(list);
      },
      save: (v, change) => saveParts(v, change, now()),
      breathe: () => new Promise((r) => setTimeout(r, 0)),
      onProgress: (s) => { live = s; if (!closed && !report) drawRun(); },
    });
    run.finished.then((r) => {
      report = r;
      if (offUsage) offUsage();
      if (closed) return;
      onChange();
      drawDone();
    });
    drawRun();
  }

  const PHASE = {
    start: "Starting…",
    dictionary: "Looking the words up in the built-in dictionary…",
    sentences: "Finding real example sentences…",
    ai: "Asking your AI…",
    audio: "Making the voices…",
    pictures: "Handing the cards to the picture finder…",
    done: "Finishing…",
  };
  function drawRun() {
    const s = live || { phase: "start", done: 0, total: run.plan.todo.length, note: "" };
    const share = s.total ? Math.round((100 * s.done) / s.total) : 100;
    if (!box.querySelector(".fm-run")) {
      box.innerHTML = `<div class="fm-run">
        <p class="fm-big" role="status"></p>
        <div class="progress fm-bar" aria-hidden="true"><i></i></div>
        <p class="fm-note"></p>
        <div class="fm-foot"><button type="button" class="fm-stop">${esc(t("Stop"))}</button></div>
      </div>`;
      box.querySelector(".fm-stop").onclick = () => { stopping = true; run.stop(); drawRun(); };
    }
    box.querySelector(".fm-big").textContent = t("{0} of {1}", s.done, s.total);
    box.querySelector(".fm-bar i").style.width = `${share}%`;
    box.querySelector(".fm-note").textContent = stopping ? t("Stopping after this step. What is filled in is kept.") : t(s.note || PHASE[s.phase] || "");
    box.querySelector(".fm-stop").disabled = stopping;
  }

  // ---------------------------------------------------------------- 3. done
  function drawDone() {
    const r = report;
    const got = ["meaning", "sentence", "translation", "audio"].filter((part) => r.filled[part])
      .map((part) => `<li><span>${esc(t(PART_NAMES[part]))}</span><b>${esc(cardsText(r.filled[part]))}</b></li>`);
    const head = r.stopped ? t("Stopped. {0} of {1} cards done.", r.done, r.total)
      : r.total ? t("{0} of {1} cards done.", r.done, r.total) : "";
    const used = !r.requests ? ""
      : `${r.requests === 1 ? t("Your AI was asked once.") : t("Your AI was asked {0} times.", r.requests)}${spent.unpriced || !spent.cents ? "" : ` ${spent.cents < 0.05 ? t("It cost less than 0.1¢.") : t("It cost about {0}.", formatCents(spent.cents))}`}`;
    // Pictures go on after this sheet: the picture finder says how it is going, here while the sheet is open.
    let picture = "";
    if (r.pictures) {
      picture = pics && pics.stopped === "stopped" ? t("Pictures: stopped. Looked for {0}, added {1}.", pics.done, pics.added)
        : pics && !pics.running ? t("Pictures: looked for {0}, added {1}.", pics.done, pics.added)
        : pics ? t("Pictures: {0} of {1} looked for, {2} added. It carries on while Tamkeen is open.", pics.done, pics.total, pics.added)
        : t("Pictures: looking for {0}, a few seconds apart. It carries on while Tamkeen is open.", r.pictures);
    } else if (ticks.picture && !r.stopped) picture = t("Pictures: none of these cards can have one looked for (a picture needs a meaning a photo can show).");
    const failed = r.failed.map((f) => {
      const shown = f.words.slice(0, 6).join(", ");
      const more = f.words.length - 6;
      const link = f.problem && f.problem.href ? ` <a class="fm-go" href="${esc(f.problem.href)}">${esc(t(f.problem.button))}</a>` : "";
      return `<li><b>${esc(t(PART_NAMES[f.part]))} · ${esc(cardsText(f.words.length))}</b>
        <span class="fm-why">${esc(t(f.why))}${link}</span>
        <span class="fm-words">${esc(more > 0 ? t("{0} and {1} more", shown, more) : shown)}</span></li>`;
    });
    box.innerHTML = `<div class="fm-done">
      ${head ? `<p class="fm-head" role="status">${esc(head)}</p>` : ""}
      ${got.length ? `<ul class="fm-got">${got.join("")}</ul>` : r.total ? `<p class="fm-lead">${esc(t("Nothing could be filled in this time."))}</p>` : ""}
      ${r.stopped && r.left ? `<p class="fm-use">${esc(r.left === 1 ? t("1 card wasn't reached. It is as it was.") : t("{0} cards weren't reached. They are as they were.", r.left))}</p>` : ""}
      ${used ? `<p class="fm-use">${esc(used)}</p>` : ""}
      ${picture ? `<p class="fm-use fm-pics">${esc(picture)}${pics && pics.running && pics.stopped !== "stopped" ? ` <button type="button" class="fm-link fm-nopics">${esc(t("Stop looking"))}</button>` : ""}</p>` : ""}
      ${failed.length ? `<h3 class="fm-h">${esc(t("Couldn't be filled in"))}</h3><ul class="fm-failed">${failed.join("")}</ul>` : ""}
      <div class="fm-foot"><button type="button" class="primary fm-close">${esc(t("Done"))}</button></div>
    </div>`;
    box.querySelector(".fm-close").onclick = () => m.close();
    for (const a of box.querySelectorAll(".fm-go")) a.onclick = () => m.close();
    const no = box.querySelector(".fm-nopics");
    if (no) no.onclick = () => stopPictures();
  }

  box.innerHTML = `<p class="fm-lead">${esc(t("Looking at the cards…"))}</p>`;
  refresh(cards).then(() => { if (!closed) drawPlan(); });
  return { close: () => m.close() };
}
