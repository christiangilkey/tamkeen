// The script on a voice call's screen (prototype "call_script"; the owner, 2026-12-25): what the AI says and what the
// learner says, one under the other, every word tappable while the rest is still coming (coursewords.js opens the word),
// and the learner's mistakes struck through, each opening a small card with the better way and why. The order of the
// lines, which words are finished and which corrections can be trusted are callscript.js; the call is voicecall.js.
//
// Nothing here is kept: the script is gone when the screen closes.

import { h } from "../app.js";
import { callScript, corrected, corrector } from "../callscript.js";
import { t } from "../i18n.js";
import { icon } from "../icons.js";
import { setLang } from "../languages.js";
import { sayText } from "../saytext.js";
import { tappable } from "./coursewords.js";

const LINES = 300;   // lines kept on the screen
const NEAR = 40;     // pixels from the end that still count as being at the end

/**
 * Put `from`..`to` of what `root` says into marks (`make(how many there are already)`), without drawing any of it again:
 * whole words and the spaces between them share one, and part of a word gets one of its own.
 */
export function wrapStretch(root, from, to, make) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const hit = [];
  let at = 0;
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const a = Math.max(from, at) - at, b = Math.min(to, at + node.data.length) - at;
    if (a < b) hit.push([node, a, b]);
    at += node.data.length;
  }
  let mark = null, count = 0;
  const open = (before) => { mark = make(count++); before.before(mark); };
  for (const [node, a, b] of hit) {
    const word = node.parentNode.closest(".tw");
    const whole = b - a === node.data.length;
    const mid = a > 0 ? node.splitText(a) : node;
    if (b - a < mid.data.length) mid.splitText(b - a);
    const piece = word && whole ? word : mid;
    if (!mark || mark.nextSibling !== piece) open(piece);
    mark.append(piece);
  }
}

/**
 * `ask(prompt)`: one small request with the key for calls; `why(error)`, `hopeless(kind)`: what became of one that failed;
 * `onSay(text)`: before something is said out loud; `paused(yes)`: corrections stopped for a while, or work again.
 */
export function callScriptView({ lang, variety = "", level = "2", explain = "English", ask, why, hopeless, onSay = () => {}, paused = () => {} }) {
  const el = h(`<section class="vcs" aria-label="What you both say">
    <div class="vcs-scroll"><p class="lvh-empty">What you both say appears here. Tap a word to see what it means.</p><div class="vcs-lines"></div></div>
    <button type="button" class="vcs-newest" hidden>${icon("chevron", 16)}<span>Newest</span></button></section>`);
  const card = h(`<div class="vcs-card" role="dialog" aria-label="Your mistake" tabindex="-1" hidden></div>`);
  const [scroll, empty, box, newest] = [".vcs-scroll", ".lvh-empty", ".vcs-lines", ".vcs-newest"].map((s) => el.querySelector(s));
  let script, fixer, drawn = new Map(); // line id -> {el, text, parts: [{el, at, words, tail}], fixes}
  let marks = true, follow = true, from = null;
  let host = null, closeWord = () => {}, shutting = false;

  // ---- staying at the newest line, unless the learner scrolled up or is reading a word ----
  const wordOpen = () => !!(host && host.querySelector(".word-bubble:not([hidden])"));
  const reading = () => !card.hidden || wordOpen();
  const nearEnd = () => scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < NEAR;
  function keepUp() {
    if (follow && !reading()) scroll.scrollTop = scroll.scrollHeight;
    newest.hidden = follow || nearEnd();
  }
  // (only a scroll by hand ends the following: text that arrives while a word is open leaves it on)
  let height = 0;
  scroll.addEventListener("scroll", () => {
    const grown = scroll.scrollHeight !== height;
    height = scroll.scrollHeight;
    if (nearEnd()) follow = true;
    else if (!grown || !reading()) follow = false;
    newest.hidden = follow;
  }, { passive: true });
  newest.onclick = () => { closeCard(); closeWord(); follow = true; keepUp(); };
  const size = typeof ResizeObserver === "function" ? new ResizeObserver(keepUp) : null;
  if (size) size.observe(scroll);

  // ---- a line, drawn as it grows: what is on the screen is never drawn again ----
  function lineOf(line) {
    let d = drawn.get(line.id);
    if (d) return d;
    const row = h(`<div class="vcs-line" data-who="${line.who}"><p class="vcs-who"></p><p class="vcs-text"></p></div>`);
    row.firstChild.textContent = line.who === "me" ? t("You") : t("AI");
    setLang(row.lastChild, lang);
    d = { el: row, text: row.lastChild, parts: [], fixes: [] };
    drawn.set(line.id, d);
    const next = script.lines.slice(script.lines.indexOf(line) + 1).map((l) => drawn.get(l.id)).find(Boolean);
    box.insertBefore(row, next ? next.el : null);
    while (box.children.length > LINES) box.firstChild.remove();
    empty.hidden = true;
    return d;
  }
  function draw(line) {
    const d = lineOf(line);
    line.body.sentences.forEach((s, i) => {
      let p = d.parts[i];
      if (!p) {
        const span = document.createElement("span");
        const tail = document.createTextNode("");
        span.append(tail);
        tappable(span, lang, { source: t("Voice call") }); // (its marks for coursewords.js; the words are added below)
        span.dataset.twLive = "1";
        const before = line.body.sentences[i - 1];
        if (before && before.gap) d.text.append(before.gap);
        d.text.append(span);
        d.parts.push(p = { el: span, tail, at: 0, words: 0 });
      }
      for (; p.words < s.words.length; p.words++) {
        const [a, b] = s.words[p.words];
        const w = document.createElement("span");
        w.className = "tw";
        w.dataset.a = String(a);
        w.dataset.b = String(b);
        w.textContent = s.text.slice(a, b);
        if (a > p.at) p.tail.before(s.text.slice(p.at, a));
        p.tail.before(w);
        p.at = b;
      }
      const rest = s.text.slice(p.at);
      if (p.tail.data !== rest) p.tail.data = rest;
    });
    keepUp();
  }

  /** One speaker's words can finish the other's line, or go before it: the last few are looked at each time. */
  const drawEnd = () => script.lines.slice(-4).forEach(draw);

  // ---- the learner's mistakes ----
  /**
   * Strike `from`..`to` of the line through, without drawing any of it again (an open word stays open). The words and the
   * spaces between them go into one piece together, so the stretch is one thing to point at, tap and focus. It takes more
   * pieces only where one can't hold it: over the end of a sentence, or from the middle of a word (Japanese, Chinese,
   * Thai). light() shows them as one all the same.
   */
  const strike = (d, fix, n) => wrapStretch(d.text, fix.from, fix.to, (count) => {
    const mark = document.createElement("span");
    mark.className = "vcs-wrong";
    mark.dataset.fix = String(n);
    if (!count) mark.dataset.first = "1";
    return mark;
  });
  /** Light up all of one mistake (`mark`: any piece of it; null: none). `how`: "lit" pointed at, "at" focused, "on" its card is open. */
  function light(mark, how) {
    const own = mark && [...mark.closest(".vcs-line").querySelectorAll(`.vcs-wrong[data-fix="${mark.dataset.fix}"]`)];
    for (const m of box.querySelectorAll(`.vcs-wrong.${how}`)) if (!own || !own.includes(m)) m.classList.remove(how);
    if (own) for (const m of own) m.classList.add(how);
  }
  const markOf = (e) => (marks && e.target.closest && e.target.closest(".vcs-wrong")) || null;
  // (a finger has no pointing: its tap opens the card, which lights the stretch)
  box.addEventListener("pointerover", (e) => { if (e.pointerType !== "touch") light(markOf(e), "lit"); });
  box.addEventListener("pointerleave", () => light(null, "lit"));
  box.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) light(markOf(e), "at"); });
  box.addEventListener("focusout", () => light(null, "at"));
  function showFixes(line, fixes) {
    const d = drawn.get(line.id);
    if (!d || !fixes.length || d.fixes.length) return;
    d.fixes = fixes;
    d.said = line.body.text;
    d.sentences = line.body.sentences.map((s) => ({ length: s.text.length, gap: s.gap.length }));
    fixes.forEach((f, i) => strike(d, f, i));
    buttons();
  }
  /** Struck words are buttons while the marks show, and ordinary words while they don't. */
  function buttons() {
    for (const m of box.querySelectorAll(".vcs-wrong[data-first]")) {
      if (marks) { m.setAttribute("role", "button"); m.tabIndex = 0; m.setAttribute("aria-haspopup", "dialog"); }
      else for (const a of ["role", "tabindex", "aria-haspopup"]) m.removeAttribute(a);
    }
  }

  /** What was said in the sentence the mistake is in, with its fixes in place; `shown`: which of them is `fix`. */
  function betterSentence(d, fix) {
    let a = 0, b = d.said.length, at = 0;
    for (const s of d.sentences) {
      if (fix.from >= at && fix.to <= at + s.length) { a = at; b = at + s.length; }
      at += s.length + s.gap;
    }
    const own = d.fixes.filter((f) => f.from >= a && f.to <= b);
    return { pieces: corrected(d.said.slice(a, b), own.map((f) => ({ ...f, from: f.from - a, to: f.to - a }))), shown: own.indexOf(fix) };
  }
  function openCard(mark) {
    const line = mark.closest(".vcs-line");
    const d = [...drawn.values()].find((x) => x.el === line);
    const fix = d && d.fixes[Number(mark.dataset.fix)];
    if (!fix) return;
    closeWord();
    closeCard();
    from = mark;
    const { pieces: whole, shown } = betterSentence(d, fix);
    card.innerHTML = `<div class="vcs-card-top"><p class="vcs-who"></p><button type="button" class="ghost icon vcs-card-x" aria-label="Close">${icon("close", 20)}</button></div>
      <p class="vcs-swap"><del class="vcs-old"></del> <ins class="vcs-new"></ins></p>
      <p class="vcs-why" dir="auto" translate="no"></p>
      <div class="vcs-whole"><p class="vcs-who">The whole sentence</p><p class="vcs-better"></p>
        <button type="button" class="vcs-play">${icon("sound", 20)}<span>Listen</span></button></div>
      <p class="vcs-misheard">Tamkeen may have misheard you.</p>`;
    const $ = (s) => card.querySelector(s);
    $(".vcs-card-top .vcs-who").textContent = fix.kind === "word" ? t("Word choice") : t("Grammar");
    setLang($(".vcs-swap"), lang);
    $(".vcs-old").textContent = fix.wrong;
    $(".vcs-new").textContent = fix.better;
    $(".vcs-why").textContent = fix.why;
    const better = $(".vcs-better");
    setLang(better, lang);
    better.replaceChildren(...whole.map((p) => {
      if (p.fix < 0) return document.createTextNode(p.t);
      const ins = document.createElement("ins");
      ins.className = p.fix === shown ? "vcs-new on" : "vcs-new"; // (the fix for the stretch that is lit in the script)
      ins.textContent = p.t;
      return ins;
    }));
    const text = better.textContent;
    tappable(better, lang, { source: t("Voice call") });
    // (in the script a tap on a crossed-out word opens this card; its words are looked up one by one here)
    tappable($(".vcs-old"), lang, { source: t("Voice call") });
    tappable($(".vcs-new"), lang, { source: t("Voice call") });
    $(".vcs-play").onclick = () => { onSay(text); sayText(text, lang, { dialect: lang === "ar" ? variety : "" }); };
    $(".vcs-card-x").onclick = closeCard;
    light(mark, "on");
    card.hidden = false;
    place();
    card.focus({ preventScroll: true });
  }
  /** Beside the words on a wide screen; along the bottom on a phone (convprompt.css). */
  function place() {
    card.style.left = card.style.top = "";
    if (!host || window.matchMedia("(max-width: 640px)").matches) return;
    const hr = host.getBoundingClientRect(), r = from.getBoundingClientRect();
    const w = card.offsetWidth, tall = card.offsetHeight;
    const left = Math.max(8, Math.min(r.left + r.width / 2 - hr.left - w / 2, hr.width - w - 8));
    const below = r.bottom - hr.top + 8, above = r.top - hr.top - tall - 8;
    card.style.left = `${left}px`;
    card.style.top = `${Math.max(8, below + tall <= hr.height - 8 ? below : above >= 8 ? above : hr.height - tall - 8)}px`;
  }
  function closeCard() {
    if (card.hidden) return;
    const back = card.contains(document.activeElement);
    card.hidden = true;
    light(null, "on");
    if (back && from && from.isConnected) (from.closest("[data-first]") || from).focus({ preventScroll: true });
    keepUp();
  }

  // ---- the call ----
  function reset() {
    if (fixer) fixer.close();
    closeCard();
    drawn = new Map();
    box.replaceChildren();
    empty.hidden = false;
    follow = true;
    paused(false);
    script = callScript(lang, { began: (l) => fixer.began(l), ended: (l) => fixer.ended(l) });
    fixer = corrector({ lang, variety, explain, level, script, ask, why, hopeless, paused, on: showFixes, online: () => navigator.onLine !== false });
    fixer.set(marks);
    keepUp();
  }
  reset();

  return {
    el,
    reset,
    said: (text) => { script.said(text); drawEnd(); },
    heard: (text) => { script.heard(text); drawEnd(); },
    interrupted: () => { script.interrupted(); drawEnd(); },
    turn: () => { script.turn(); drawEnd(); },
    end: () => { script.end(); drawEnd(); },
    /** The AI's sentences so far, newest last. */
    aiSaid: (n) => script.lines.filter((l) => l.who === "ai").flatMap((l) => l.body.sentences.map((s) => s.text)).slice(-n),
    /** The last lines of both sides, newest last: [{who, text}]. */
    soFar: (n) => script.lines.slice(-n).map((l) => ({ who: l.who, text: l.body.sentences.map((s) => s.text).join(" ") })),
    /** The AI's first line, once more than the last `n` lines have been said ("" before that). */
    opening: (n) => { const first = script.lines.length > n && script.lines.find((l) => l.who === "ai"); return first ? first.body.sentences.map((s) => s.text).join(" ") : ""; },
    get empty() { return !script.lines.length; },
    /** Corrections on or off: off, nothing is asked and no mark shows. */
    setMarks(yes) {
      marks = !!yes;
      el.classList.toggle("vcs-plain", !marks);
      fixer.set(marks);
      if (!marks) { closeCard(); paused(false); }
      buttons();
    },
    /** Listen for taps in `screen`; before coursewords.js does, so that a struck word opens its card, not the word. */
    listen(screen, shutWord) {
      host = screen;
      closeWord = shutWord;
      host.append(card);
      host.addEventListener("click", (e) => {
        const mark = marks && e.target.closest(".vcs-wrong");
        if (mark && box.contains(mark)) { e.stopImmediatePropagation(); e.preventDefault(); if (card.hidden || !mark.classList.contains("on")) openCard(mark); else closeCard(); return; }
        if (!shutting && !card.hidden && !card.contains(e.target) && !e.target.closest(".word-bubble")) closeCard();
        setTimeout(keepUp, 0); // (a word's popup just closed: back to the newest line)
      }, true);
      box.addEventListener("keydown", (e) => {
        const mark = marks && (e.key === "Enter" || e.key === " ") && e.target.closest(".vcs-wrong");
        if (mark) { e.preventDefault(); openCard(mark); }
      });
    },
    /** Something is open over the script (a word, else a mistake's card): close it. True if there was. */
    closeTop() {
      if (wordOpen()) { shutting = true; closeWord(); shutting = false; keepUp(); return true; }
      if (card.hidden) return false;
      closeCard();
      return true;
    },
    close() { fixer.close(); if (size) size.disconnect(); },
  };
}
