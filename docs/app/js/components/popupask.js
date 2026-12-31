// The line at the bottom of the word popup to ask the AI more about the word (prototype "popup_ask"; the owner, 2026-12-28:
// "at the very bottom of the pop-up window, I want there to be a little chat box to where you can ask it further questions
// about the selection"). What is asked and the course of a conversation are popupask.js; the popup is wordbubble.js.
//
// The line is the popup's last row, under its buttons, so it never takes their place; questions and answers are the end of
// the popup's upper part and scroll with it. It shows with an answer on screen, whether the AI's or the dictionary's, when
// the learner has an AI for word lookups; without one there is no line. A request goes out only when a question is sent.

import { api, esc, h, platform } from "../app.js";
import { icon } from "../icons.js";
import { t } from "../i18n.js";
import { langAttrs, vocabFromDefinition, wordRanges } from "../languages.js";
import { askAi, definerConfig, noAi } from "../define-service.js";
import { kindOf } from "../trouble.js";
import { feature } from "../prototype.js";
import { showTroubleshoot } from "./troubleshoot.js";
import { Empty, Late, Offline, QUESTION_MAX, askPrompt, cleanQuestion, conversation, levelWords, answerNote, pieces, suggestions, talkKey, talkStore } from "../popupask.js";

const talks = talkStore(); // (one for the whole app: the same selection opened again has its conversation)
const kept = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const aiReady = () => { try { return !noAi() && !!definerConfig().key; } catch { return false; } };
const finger = () => !!window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
const LOW = 330; // a popup this low has no room for its answer, its buttons and the line under them
const ISOLATE = String.fromCharCode(0x2068), END = String.fromCharCode(0x2069); // (a word of another direction keeps its place)

/** The questions offered (popupask.js suggestions): what the learner reads, and asks. */
const QUESTIONS = {
  tense: () => t("Why this tense?"),
  case: () => t("Why this case?"),
  words: () => t("What does each word mean?"),
  different: (about) => t("How is it different from {0}?", ISOLATE + about + END),
  where: () => t("Where do people say this?"),
  irregular: () => t("Is it irregular?"),
  example: () => t("Another example"),
};

/** Why there is no answer, in a line. */
function reason(e) {
  if (e instanceof Offline) return t("You're offline. Connect to the internet and try again.");
  if (e instanceof Late) return t("No answer came back in time. Check your connection and tap Try again.");
  if (e instanceof Empty) return t("Your AI gave no answer. Try again.");
  if (e && (e.blocked || /declined/.test(e.message || ""))) return t("Message refused. Try saying it another way.");
  return t((e && e.message) || String(e));
}

/**
 * The line for the popup `el`. `main`: the popup's upper part. `note(text)`: put an answer in the card's notes; resolves to
 * true once it is there. `lookUp(word)`: a word of an answer was tapped, {word, marked, meaning, lang}.
 * Returns {show(ctx, def), hide(), place(), typing}.
 */
export function askLine(el, main, { note, lookUp }) {
  const cards = platform !== "extension"; // (the extension keeps no cards of its own)
  let ctx = null, def = null;
  const line = h(`<form class="wb-ask" hidden>
    <div class="wb-ask-chips"></div>
    <div class="wb-ask-row"><textarea class="wb-ask-in" rows="1" maxlength="${QUESTION_MAX}" enterkeyhint="send" autocomplete="off" placeholder="Ask about this…" aria-label="Ask about this…"></textarea>
      <button type="submit" class="ghost icon wb-ask-go"></button></div></form>`);
  const talkEl = h(`<div class="wb-talk" role="log" aria-live="polite" hidden></div>`);
  const [chips, input, go] = [".wb-ask-chips", ".wb-ask-in", ".wb-ask-go"].map((s) => line.querySelector(s));
  const drawn = new Map(); // an answered question: its piece of the page

  const chat = conversation({
    ask: askAi,
    prompt: (q, earlier) => askPrompt(q, { ctx, def, earlier, explain: definerConfig().language || "English", level: levelWords(kept) }),
    online: () => navigator.onLine !== false,
    changed: () => { draw(); reveal(); },
  });

  /** An answer's text, the words of the language being learned tappable. */
  function studied(text, meaning = "") {
    const span = h(`<bdi class="ar tw-root" ${langAttrs(ctx.lang || "ar")} translate="no"></bdi>`);
    let at = 0;
    for (const [a, b] of cards ? wordRanges(text, ctx.lang || "ar") : []) {
      if (a > at) span.append(text.slice(at, a));
      const w = document.createElement("span");
      w.className = "tw";
      w.textContent = text.slice(a, b);
      w.onclick = () => lookUp({ word: w.textContent, marked: `${text.slice(0, a)}⟦${text.slice(a, b)}⟧${text.slice(b)}`, meaning, lang: ctx.lang || "ar" });
      span.append(w);
      at = b;
    }
    span.append(text.slice(at));
    return span;
  }

  const asked = (q) => { const p = h(`<p class="wb-asked" dir="auto" translate="no"></p>`); p.textContent = q; return p; };

  function answered(item) {
    const box = h(`<div class="wb-qa"></div>`);
    box.append(asked(item.q));
    const text = h(`<p class="wb-answer" dir="auto" translate="no"></p>`);
    for (const p of pieces(item.a.text)) text.append(p.study ? studied(p.text) : p.text);
    if (item.a.text) box.append(text);
    for (const ex of item.a.examples) {
      const row = h(`<div class="wb-example" translate="no"></div>`);
      row.append(studied(ex.text, ex.meaning));
      if (ex.meaning) { const m = h(`<span class="wb-example-means" dir="auto"></span>`); m.textContent = ex.meaning; row.append(m); }
      box.append(row);
    }
    if (!item.a.sure) box.append(h(`<p class="wb-unsure">${esc(t("The AI isn't sure about this one."))}</p>`));
    if (cards) {
      const b = h(`<button type="button" class="ghost wb-note"></button>`);
      const paint = () => { b.innerHTML = `${icon(item.noted ? "check" : "plus", 16)}<span>${esc(item.noted ? t("In your notes") : t("Add to notes"))}</span>`; b.setAttribute("aria-disabled", String(!!item.noted)); };
      let busy = false;
      b.onclick = async () => {
        if (busy || item.noted) return;
        busy = true;
        try { item.noted = !!(await note(answerNote(item.a))); } finally { busy = false; paint(); }
      };
      paint();
      box.append(b);
    }
    return box;
  }

  function draw() {
    const talk = chat.talk;
    if (!talk) return;
    const want = talk.items.map((item) => { if (!drawn.has(item)) drawn.set(item, answered(item)); return drawn.get(item); });
    const extra = [];
    if (chat.waiting) {
      const box = h(`<div class="wb-qa"><p class="wb-loading"><span class="spinner"></span> ${esc(t("Thinking…"))}</p></div>`);
      box.prepend(asked(chat.waiting));
      extra.push(box);
    } else if (chat.failed) {
      const f = chat.failed;
      const box = h(`<div class="wb-qa"><p class="wb-error">${esc(reason(f.error))}</p><div class="row"><button type="button" class="wb-again">Try again</button>
        ${kindOf(f.error) ? `<button type="button" class="ghost wb-trouble">Troubleshoot</button>` : ""}</div></div>`);
      if (!f.back) box.prepend(asked(f.q)); // (else it stands in the line again)
      box.querySelector(".wb-again").onclick = () => chat.again();
      const trouble = box.querySelector(".wb-trouble");
      if (trouble) trouble.onclick = () => showTroubleshoot(f.error);
      extra.push(box);
    }
    for (const child of [...talkEl.children]) if (!want.includes(child)) child.remove();
    want.forEach((box, i) => { if (talkEl.children[i] !== box) talkEl.insertBefore(box, talkEl.children[i] || null); });
    talkEl.append(...extra);
    talkEl.hidden = !talkEl.children.length;

    if (input.value !== talk.draft) input.value = talk.draft;
    const offered = talkEl.hidden ? suggestions(ctx, def) : []; // (gone once something was asked)
    const texts = offered.map((s) => QUESTIONS[s.id](s.about));
    if (chips.dataset.of !== texts.join("\n")) {
      chips.dataset.of = texts.join("\n");
      chips.replaceChildren(...texts.map((text) => { const b = h(`<button type="button" class="wb-ask-chip" translate="no"></button>`); b.textContent = text; b.onclick = () => send(text); return b; }));
    }
    chips.hidden = !texts.length;
    button();
  }

  /** The line's own state: how high it is, which way its text runs, and whether its button sends or stops. */
  function button() {
    const stop = !!chat.waiting;
    if (go.dataset.is !== String(stop)) {
      go.dataset.is = String(stop);
      go.innerHTML = icon(stop ? "stop" : "send", 20);
      go.title = t(stop ? "Stop" : "Send");
      go.setAttribute("aria-label", go.title);
    }
    go.setAttribute("aria-disabled", String(!stop && !cleanQuestion(input.value)));
    if (input.value) input.dir = "auto"; else input.removeAttribute("dir");
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 116)}px`;
  }

  let settling = 0; // until then the popup may still change its height (the keyboard going): what was asked stays in view
  /** What was just asked, or its answer, from its first line on. */
  function reveal() {
    settling = Date.now() + 1200;
    toAsked();
  }
  function toAsked() {
    const last = talkEl.lastElementChild;
    if (!last || line.hidden) return;
    arrange();
    const head = main.querySelector(".wb-head"), stuck = head && getComputedStyle(head).position === "sticky" ? head.offsetHeight : 0;
    main.scrollTop += last.getBoundingClientRect().top - main.getBoundingClientRect().top - stuck - 8;
  }

  function send(text) {
    if (!chat.send(text)) return;
    if (finger()) input.blur(); // (the keyboard goes, so that the answer has the room)
  }

  input.oninput = () => { if (chat.talk) chat.talk.draft = input.value; button(); };
  line.onsubmit = (e) => { e.preventDefault(); if (chat.waiting) { chat.stop(); input.focus({ preventScroll: true }); } else send(input.value); };
  line.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target === input && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!chat.waiting) send(input.value); }
    if (e.key === "Escape" && !e.isComposing) { // (the page's own Escape closes the popup, but not from a box typed in)
      e.preventDefault();
      input.blur();
      el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true }));
    }
    e.stopPropagation(); // what is typed here is never the player's or the book's shortcut
  });
  // A phone's keyboard leaves little room: while the line is typed in, the popup's buttons make way for it where it is low
  // (media.css .wb-asking), and the page's top bars (html.wb-asks: only on a phone). A phone may also push the page up to
  // show the line: it goes back to where it was. The buttons come back a moment later, so that a tap still hits its target.
  let pageAt = 0, leaving = 0;
  const typing = (on) => { el.classList.toggle("wb-asking", on); document.documentElement.classList.toggle("wb-asks", on); window.dispatchEvent(new Event("resize")); };
  input.addEventListener("focus", () => { clearTimeout(leaving); if (!el.classList.contains("wb-asking")) { pageAt = window.scrollY; typing(true); } });
  input.addEventListener("blur", () => {
    clearTimeout(leaving);
    leaving = setTimeout(() => { typing(false); place(); if (window.scrollY !== pageAt) window.scrollTo(window.scrollX, pageAt); }, 200);
  });
  go.addEventListener("mousedown", (e) => e.preventDefault()); // (the line keeps the keyboard until the tap has counted)

  /** Under the buttons where the popup is high enough, else at the end of what scrolls, so the buttons keep their place. */
  function place() {
    if (line.hidden) return;
    if (document.activeElement === input) { // (never moved while typed in; at the end of what scrolls, it stays in view)
      if (line.parentNode === main) main.scrollTop = main.scrollHeight;
    } else if (Date.now() < settling) toAsked();
    else arrange();
  }
  function arrange() {
    if (document.activeElement === input) return;
    const high = parseFloat(el.style.maxHeight) || el.clientHeight;
    const inside = !!el.closest(".reel-pop") || (high < LOW && (line.parentNode === main || main.scrollHeight > main.clientHeight + 1));
    const home = inside ? main : el;
    if (line.parentNode !== home || (inside && main.lastElementChild !== line)) home.append(line);
  }

  return {
    /** The popup was drawn with an answer in it. */
    show(c, d) {
      if (!feature("popup_ask") || !aiReady()) { this.hide(); return; }
      ctx = c;
      def = d;
      const talk = talks(talkKey(c));
      if (chat.talk !== talk) { drawn.clear(); chat.open(talk); }
      main.append(talkEl);
      line.hidden = false;
      if (!line.parentNode) el.append(line); else if (line.parentNode === main) main.append(line);
      draw();
      place();
    },
    /** No answer on screen. `closed`: the popup is closing or shows another word: a question on its way is stopped. */
    hide(closed = false) {
      if (closed) { input.blur(); chat.stop(); chat.open(null); }
      line.hidden = true;
      talkEl.remove();
    },
    place,
    focus() { input.focus({ preventScroll: true }); },
    get typing() { return !line.hidden && document.activeElement === input; },
  };
}

/** What the popup does for a word of an answer: said by the card voice, saved as a card of its own. Nothing here touches the player. */
export function answerWord(word, page) {
  // (by a name, so that the browser extension, which offers no such words, doesn't carry the voices along: its build.mjs)
  const [voice, cards] = ["../saytext.js", "../voiceplay.js"];
  const say = (text) => import(voice).then((m) => m.sayText(text, word.lang)).catch(() => {});
  return {
    voiceless: true, noFrom: true, fetch: page.fetch, onSettings: page.onSettings, onPlayFrom: () => {},
    onPlayWord: () => say(word.word),
    onPlaySentence: () => say(word.marked.replace(/[⟦⟧]/g, "")),
    onSave: async (def) => {
      const card = vocabFromDefinition(def, word.word, word.lang);
      const alone = word.marked === `⟦${word.word}⟧`; // (no sentence round it)
      const row = await api("/vocab", { method: "POST", body: { ...card, translation: card.translation || word.meaning, sentence: alone ? "" : word.marked, language: word.lang } });
      import(cards).then((m) => m.voiceNewCard(row, "missing")).catch(() => {});
    },
  };
}
