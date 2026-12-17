// "Test yourself" on anything in the Content tab (prototype content_test, the owner 2026-12-16: "a test icon on each
// piece of content ... it will ask you what part of the media it wants to make tests from ... and the user can select
// what ILR level the questions will be at"). One sheet, four steps: which part (lines picked from the transcript, in
// a chapter or a stretch of time when the item is long), the ILR level and how many questions, the questions one at a
// time, then the score with the line each answer comes from. The questions are written by the learner's own AI
// (Settings → Word definitions); with none set up, the sheet says how to get one. Nothing is kept afterwards.
// Shared by the desktop app, the phone and the web app.

import { api, esc, h } from "../app.js";
import { t } from "../i18n.js";
import { icon } from "../icons.js";
import { episodeLanguage, langAttrs, langInfo } from "../languages.js";
import { isBook } from "../books.js";
import { layoutBlocks } from "../readerlayout.js";
import { DefinerError } from "../definer.js";
import { askAi, definerConfig, noAi } from "../define-service.js";
import { openModal } from "./modal.js";
import { showKeyHelp } from "./keyhelp.js";
import { fitQuestion, steady } from "./steady.js";
import { ILR_IDS, MAX_WORDS, QUESTION_COUNTS, linesOf, partWords, quizPrompt, readQuizAnswer, sectionsOf } from "../quizai.js";

/** What a learner at each ILR level can do, in a few words (under the level buttons). */
const LEVEL_ABOUT = {
  "0+": "Single words, numbers and names",
  "1": "Simple facts in short, everyday sentences",
  "1+": "The main idea and plain facts of short passages",
  "2": "Main ideas and most facts of news, stories and descriptions",
  "2+": "Facts, plus opinions, causes and simple inferences",
  "3": "Argument, implied meaning, tone and attitude",
  "3+": "Nuance: irony, cultural references and subtle tone",
};
const LEVEL_KEY = "content-test-level";
const COUNT_KEY = "content-test-count";
const remembered = (key, ok, fallback) => {
  try { const v = localStorage.getItem(key); return ok(v) ? v : fallback; } catch { return fallback; }
};
const remember = (key, v) => { try { localStorage.setItem(key, String(v)); } catch { /* (private window) */ } };

const isPageItem = (ep) => (ep.audio_type || "") === "text/html";
/** 75 -> "1:15", 3725 -> "1:02:05". */
export const stamp = (sec) => {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return hh ? `${hh}:${String(mm).padStart(2, "0")}:${ss}` : `${mm}:${ss}`;
};

/** The Test button for an item's row in the Content tab. `getEp` gives the item as it is when tapped. */
export function testButton(getEp) {
  const b = h(`<button type="button" class="ghost ct-btn" title="Test yourself on this" aria-label="Test yourself on this">${icon("check", 16)} <span>Test</span></button>`);
  b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openContentTest(getEp()); };
  return b;
}

/** Open the Test sheet for a Content tab item ({id, title, language, audio_type, status}). */
export function openContentTest(ep) {
  if (!ep) return;
  const modal = openModal({ title: t("Test yourself"), wide: true, cls: "ct-back" });
  const body = modal.body;
  const lang = episodeLanguage(ep);
  const study = langInfo(lang).name || "Arabic";
  const timed = !isPageItem(ep) && !isBook(ep);
  const st = {
    lines: [], sections: [], sec: 0, a: -1, b: -1,
    level: remembered(LEVEL_KEY, (v) => ILR_IDS.includes(v), "2"),
    count: Number(remembered(COUNT_KEY, (v) => QUESTION_COUNTS.includes(Number(v)), "10")),
    ask: "English", questions: [], picks: [], at: 0,
  };
  const live = () => body.isConnected;
  const screen = (html) => {
    body.innerHTML = "";
    const el = h(`<div class="ct stack">${html}</div>`);
    body.append(el);
    return el;
  };
  const foot = (el) => {
    const f = h(`<div class="ct-foot"></div>`);
    el.append(f);
    return f;
  };
  const button = (f, label, cls, fn) => {
    const b = h(`<button type="button" class="${cls}"></button>`);
    b.textContent = label;
    b.onclick = fn;
    f.append(b);
    return b;
  };

  // ---------- no AI yet ----------
  function noAiScreen(off) {
    const el = screen(off
      ? `<p>Tests are written by an AI, and AI is turned off in Settings (Word definitions → No AI).</p>
         <p class="muted">Pick an AI service there and add its key to make tests.</p>`
      : `<p>Tests are written by an AI using your own key, and there's no key in Settings yet.</p>
         <p class="muted">Google's Gemini key is free for everyday use and takes a few minutes to get. Then paste it in Settings → Word definitions.</p>`);
    const f = foot(el);
    const open = h(`<a class="btn${off ? " primary" : " ghost"}" href="#/settings?s=words">Open Settings</a>`);
    open.onclick = () => modal.close();
    f.append(open);
    if (!off) button(f, t("How to get a free key"), "primary", () => showKeyHelp("gemini", { used: "write test questions about your videos, podcasts and books" }));
  }

  // ---------- 1. which part ----------
  async function load() {
    if (noAi()) { noAiScreen(true); return; }
    if (!definerConfig().key) { noAiScreen(false); return; }
    screen(`<p class="muted">Loading…</p>`);
    let data = null;
    try { data = await api(`/episodes/${encodeURIComponent(ep.id)}/transcript`); } catch { data = null; }
    if (!live()) return;
    st.lines = data ? linesOf(data) : [];
    if (!st.lines.length || (timed && ep.status && ep.status !== "done")) { noText(); return; }
    let starts = [];
    if (isBook(ep)) {
      const blocks = layoutBlocks(data.segments || [], { book: true, title: ep.title || "" });
      const at = new Map((data.segments || []).map((s, k) => [s.idx, blocks[k]]));
      st.lines.forEach((l, k) => { const b = at.get(l.seg); if (b && b.role === "h" && b.level && b.level <= 2) starts.push(k); });
    }
    st.sections = sectionsOf(st.lines, { starts, timed });
    pickSection(0);
    partScreen();
  }

  function noText() {
    const el = screen(timed
      ? `<p>This has no transcript yet, so there's nothing to make questions from.</p>
         <p class="muted">Open it and tap Transcribe (or wait for it to finish), then come back to Test.</p>`
      : `<p>There's no text in this yet to make questions from.</p>`);
    const f = foot(el);
    const open = h(`<a class="btn primary" href="#/episode/${esc(ep.id)}">Open it</a>`);
    open.onclick = () => modal.close();
    f.append(open);
  }

  function pickSection(k) {
    st.sec = k;
    const s = st.sections[k] || { from: 0, to: st.lines.length };
    st.a = s.from;
    st.b = s.to - 1;
  }

  const where = (a, b) => {
    const A = st.lines[a];
    const B = st.lines[b];
    if (!A || !B) return "";
    if (timed) return t("From {0} to {1}", stamp(A.at), stamp(B.end));
    return a === b ? t("Paragraph {0}", a + 1) : t("Paragraphs {0} to {1}", a + 1, b + 1);
  };
  const sectionLabel = (s, k) => {
    if (s.title) return s.title;
    if (timed) return `${stamp(st.lines[s.from].at)} – ${stamp(st.lines[s.to - 1].end)}`;
    return t("Part {0} · paragraphs {1} to {2}", k + 1, s.from + 1, s.to);
  };

  function partScreen() {
    const el = screen(`<h3 class="ct-h">Which part should the questions come from?</h3>
      <p class="small muted ct-hint">Tap the first line you want, then the last.</p>
      <label class="ct-sec-row" hidden><span class="small muted">Section</span> <select class="ct-sec"></select></label>
      <div class="ct-lines" role="listbox" aria-multiselectable="true"></div>
      <p class="small ct-sum"></p>`);
    const sel = el.querySelector(".ct-sec");
    if (st.sections.length > 1) {
      el.querySelector(".ct-sec-row").hidden = false;
      st.sections.forEach((s, k) => {
        const o = document.createElement("option");
        o.value = String(k);
        o.textContent = sectionLabel(s, k);
        if (s.title) o.setAttribute("translate", "no");
        sel.append(o);
      });
      sel.value = String(st.sec);
      sel.onchange = () => { pickSection(Number(sel.value)); drawLines(); };
    }
    const list = el.querySelector(".ct-lines");
    const sum = el.querySelector(".ct-sum");
    let first = -1; // (the first tap of a new pick, waiting for the last)
    function paint() {
      for (const row of list.children) {
        const k = Number(row.dataset.k);
        const lo = Math.min(st.a, st.b);
        const hi = Math.max(st.a, st.b);
        row.classList.toggle("in", k >= lo && k <= hi);
        row.classList.toggle("edge", k === lo || k === hi);
        row.setAttribute("aria-selected", String(k >= lo && k <= hi));
      }
      const lo = Math.min(st.a, st.b);
      const hi = Math.max(st.a, st.b);
      const words = partWords(st.lines, lo, hi);
      let text = `${where(lo, hi)} · ${t("{0} words", words)}`;
      if (words > MAX_WORDS) text += ` · ${t("only the first {0} are used", MAX_WORDS)}`;
      sum.textContent = text;
      next.disabled = words < 20;
    }
    function drawLines() {
      list.innerHTML = "";
      const s = st.sections[st.sec] || { from: 0, to: st.lines.length };
      for (let k = s.from; k < s.to; k++) {
        const l = st.lines[k];
        const row = h(`<button type="button" class="ct-line" role="option" data-k="${k}">
          <span class="ct-at small muted">${timed ? stamp(l.at) : k + 1}</span><span class="ar ct-text" ${langAttrs(lang)}></span></button>`);
        row.querySelector(".ct-text").textContent = l.text;
        row.onclick = () => {
          if (first < 0) { first = k; st.a = k; st.b = k; } else { st.a = first; st.b = k; first = -1; }
          paint();
        };
        list.append(row);
      }
      first = -1;
      paint();
      list.scrollTop = 0;
    }
    const f = foot(el);
    const next = button(f, t("Next"), "primary", levelScreen);
    drawLines();
  }

  // ---------- 2. level and how many ----------
  function levelScreen() {
    const el = screen(`<h3 class="ct-h">ILR level</h3>
      <div class="segmented ct-seg ct-levels" role="radiogroup" aria-label="ILR level"></div>
      <p class="ct-about small muted"></p>
      <h3 class="ct-h">Questions</h3>
      <div class="segmented ct-seg ct-counts" role="radiogroup" aria-label="Number of questions"></div>
      <div class="ct-ask-wrap" hidden><h3 class="ct-h">Write the questions in</h3>
      <div class="segmented ct-seg ct-asks" role="radiogroup" aria-label="Language of the questions"></div></div>
      <p class="small muted">${esc(where(Math.min(st.a, st.b), Math.max(st.a, st.b)))}</p>`);
    const about = el.querySelector(".ct-about");
    steady(about, ILR_IDS.map((id) => ["", t(LEVEL_ABOUT[id])]));
    const seg = (box, items, now, set) => {
      for (const [value, label] of items) {
        const b = h(`<button type="button" class="seg-btn" role="radio"></button>`);
        b.textContent = label;
        b.onclick = () => { set(value); for (const x of box.children) { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", String(x === b)); } };
        b.classList.toggle("on", value === now);
        b.setAttribute("aria-checked", String(value === now));
        box.append(b);
      }
    };
    const showAbout = () => { about.textContent = t(LEVEL_ABOUT[st.level]); };
    seg(el.querySelector(".ct-levels"), ILR_IDS.map((id) => [id, id]), st.level, (v) => { st.level = v; remember(LEVEL_KEY, v); showAbout(); });
    showAbout();
    seg(el.querySelector(".ct-counts"), QUESTION_COUNTS.map((n) => [n, String(n)]), st.count, (v) => { st.count = v; remember(COUNT_KEY, v); });
    if (lang !== "en") {
      el.querySelector(".ct-ask-wrap").hidden = false;
      seg(el.querySelector(".ct-asks"), [["English", t("English")], [study, langInfo(lang).native || study]], st.ask, (v) => { st.ask = v; });
    }
    const f = foot(el);
    button(f, t("Back"), "ghost", partScreen);
    button(f, t("Make the test"), "primary", make);
  }

  // ---------- 3. the AI writes it ----------
  async function make() {
    const lo = Math.min(st.a, st.b);
    const hi = Math.max(st.a, st.b);
    const lines = st.lines.slice(lo, hi + 1);
    screen(`<p class="ct-wait">Writing your questions…</p><p class="small muted">This usually takes 10 to 30 seconds.</p>`);
    let questions = [];
    try {
      const answer = await askAi(quizPrompt(lines, { study, level: st.level, count: st.count, ask: st.ask, timed, title: ep.title || "" }));
      questions = readQuizAnswer(answer, lines);
    } catch (e) {
      if (!live()) return;
      if (e instanceof DefinerError && e.message === "NO_KEY") { noAiScreen(false); return; }
      if (noAi()) { noAiScreen(true); return; }
      failed(t("The AI couldn't write the test: {0}", String((e && e.message) || e)));
      return;
    }
    if (!live()) return;
    if (!questions.length) { failed(t("The AI didn't send back any questions Tamkeen could use. Try again, or pick a longer part.")); return; }
    st.questions = questions;
    st.picks = questions.map(() => -1);
    st.at = 0;
    questionScreen();
  }

  function failed(message) {
    const el = screen(`<p class="ct-error"></p>`);
    el.querySelector(".ct-error").textContent = message;
    const f = foot(el);
    button(f, t("Back"), "ghost", levelScreen);
    button(f, t("Try again"), "primary", make);
  }

  // ---------- 4. the questions ----------
  const askAttrs = () => (st.ask === "English" ? langAttrs("en") : langAttrs(lang));
  function questionScreen() {
    const i = st.at;
    const q = st.questions[i];
    const el = screen(`<p class="small muted ct-count"></p>
      <p class="ct-q" translate="no" ${askAttrs()}></p>
      <div class="ct-opts" role="radiogroup"></div>`);
    el.querySelector(".ct-count").textContent = t("Question {0} of {1}", i + 1, st.questions.length);
    el.querySelector(".ct-q").textContent = q.q;
    const opts = el.querySelector(".ct-opts");
    q.options.forEach((o, k) => {
      const b = h(`<button type="button" class="ct-opt${st.ask === "English" ? "" : " ar"}" role="radio" translate="no" ${askAttrs()}><span class="ct-opt-text"></span></button>`);
      b.firstChild.textContent = o;
      b.setAttribute("aria-checked", String(st.picks[i] === k));
      b.onclick = () => {
        st.picks[i] = k;
        for (const x of opts.children) x.setAttribute("aria-checked", String(x === b));
        next.disabled = false;
      };
      opts.append(b);
    });
    const f = foot(el);
    fitQuestion(el.querySelector(".ct-q"), [...opts.querySelectorAll(".ct-opt-text")]);
    if (i > 0) button(f, t("Back"), "ghost", () => { st.at = i - 1; questionScreen(); });
    const last = i === st.questions.length - 1;
    const next = button(f, last ? t("See my score") : t("Next"), "primary", () => {
      if (last) scoreScreen(); else { st.at = i + 1; questionScreen(); }
    });
    next.disabled = st.picks[i] < 0;
  }

  // ---------- 5. the score ----------
  function scoreScreen() {
    const right = st.questions.filter((q, i) => st.picks[i] === q.right).length;
    const el = screen(`<div class="ct-score"><strong></strong><span class="small muted"></span></div>
      <div class="ct-review"></div>`);
    el.querySelector(".ct-score strong").textContent = t("{0} of {1} right", right, st.questions.length);
    el.querySelector(".ct-score span").textContent = `ILR ${st.level} · ${where(Math.min(st.a, st.b), Math.max(st.a, st.b))}`;
    const box = el.querySelector(".ct-review");
    const byN = new Map(st.lines.map((l) => [l.n, l]));
    st.questions.forEach((q, i) => {
      const ok = st.picks[i] === q.right;
      const item = h(`<section class="ct-rev ${ok ? "ok" : "no"}">
        <p class="ct-rev-q"><span class="ct-mark">${icon(ok ? "check" : "close", 16)}</span><span translate="no" ${askAttrs()}></span></p>
        <p class="small ct-yours"><span class="muted">Your answer:</span> <span class="ct-pick" translate="no" ${askAttrs()}></span></p>
        <p class="small ct-right" ${ok ? "hidden" : ""}><span class="muted">Right answer:</span> <span class="ct-good" translate="no" ${askAttrs()}></span></p>
        <p class="small muted ct-why" translate="no" ${askAttrs()}></p>
      </section>`);
      item.querySelector(".ct-rev-q span[translate]").textContent = `${i + 1}. ${q.q}`;
      item.querySelector(".ct-pick").textContent = q.options[st.picks[i]] || "—";
      item.querySelector(".ct-good").textContent = q.options[q.right];
      const why = item.querySelector(".ct-why");
      why.textContent = q.why;
      why.hidden = !q.why;
      const l = q.line != null ? byN.get(q.line) : null;
      if (l) {
        const src = h(`<blockquote class="ct-src"><p class="ar" ${langAttrs(lang)}></p></blockquote>`);
        src.querySelector("p").textContent = l.text;
        if (timed || isPageItem(ep)) {
          const go = h(`<a class="small ct-go" href="#/episode/${esc(ep.id)}?t=${Math.floor(l.at)}"></a>`);
          go.textContent = timed ? t("Play from {0}", stamp(l.at)) : t("Show it in the page");
          go.onclick = () => modal.close();
          src.append(go);
        }
        item.append(src);
      }
      box.append(item);
    });
    const f = foot(el);
    button(f, t("New test"), "ghost", partScreen);
    button(f, t("Try again"), "ghost", () => { st.picks = st.questions.map(() => -1); st.at = 0; questionScreen(); });
    button(f, t("Done"), "primary", () => modal.close());
  }

  load().catch(() => { if (live()) noText(); });
}
