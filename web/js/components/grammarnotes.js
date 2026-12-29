// The grammar facts of a card (prototype "grammar_notes"): on a word opened on the Vocab list (components/wordeditor.js) and
// on the back of a review card (pages/review.js), over the learner's own Grammar notes. Always built the same way
// (../grammarfields.js says what a verb, a noun, an adjective of each language shows): what this form is in plain words, then
// "Irregular verb" with what is irregular, then the facts, the rest behind More. A card without any gets one button that
// fills them in from the dictionary on this device, and, with a key, one that asks the AI for what is missing. Every fact
// can be put right by hand; what was typed is never changed again. Shared by the desktop app, the phone and the web app.

import { api, h, toast } from "../app.js";
import { icon } from "../icons.js";
import { t, uiLanguage } from "../i18n.js";
import { langInfo, setLang } from "../languages.js";
import { downloadMeanings, meaningsStatus } from "../meanings.js";
import { definerConfig, noAi } from "../define-service.js";
import { askItem } from "../grammarai.js";
import { fillFromWiki, fillWithAi, grammarOn, typed } from "../grammarfill.js";
import { plainEnglish } from "../lexicon/grammarfacts.js";
import { cardRows, factOf, formText, heading, notesOf, pieces, rowsFor } from "../lexicon/grammarrecord.js";
import TABLE from "../grammarfields.js";

// (in a right-to-left language "tuv-" keeps its hyphen at its end: each value between marks of its own)
const say = (s, ...values) => t(s, ...values.map((x) => (document.documentElement.dir === "rtl" ? `\u2068${x}\u2069` : x)));
const PAGE = (w) => `https://en.wiktionary.org/wiki/${encodeURIComponent(String(w).normalize("NFD").replace(/[\u064b-\u0652\u0301]/g, "").normalize("NFC"))}`;

/** A fact's value as it can be typed over: its words, without the marks. */
export const plainFact = (fact) => pieces(fact, say).list.map((p) => (p.t === "note" ? ` (${p.s})` : p.s)).join("").replace(/\s+/g, " ").trim();

/**
 * Put card `v`'s grammar facts in `host`. `lang()` the card's language; `onChange()` after each drawing (the card's height).
 * Returns {paint, close}. Does nothing with the switch off.
 */
export function grammarNotes(host, v, { lang, onChange = () => {} } = {}) {
  if (!host || !grammarOn()) return { paint() {}, close() {} };
  let open = false, editing = false, busy = "", note = "", choices = null, file = null, closed = false;
  host.classList.add("gn");
  host.hidden = false;
  const off = new AbortController();
  window.addEventListener("tk-card-grammar", (e) => {
    const d = e.detail || {};
    if (d.id !== v.id || closed) return;
    v.grammar = d.grammar;
    if (!editing && !busy) paint();
  }, { signal: off.signal });

  const button = (cls, ic, label, run) => {
    const b = h(`<button type="button" class="gn-btn ${cls}">${ic ? icon(ic, 16) : ""}<span></span></button>`);
    b.lastElementChild.textContent = label;
    b.onclick = run;
    return b;
  };
  const line = (cls, s) => Object.assign(document.createElement("p"), { className: cls, textContent: s });

  /** A fact's value: the changed letters stand out, a short remark in the app's own words after it. */
  function value(fact) {
    const el = document.createElement("span");
    el.className = "gn-value";
    el.translate = false;
    setLang(el, lang());
    for (const p of pieces(fact, say).list) {
      const s = document.createElement(p.t === "irr" ? "b" : p.t === "note" ? "bdi" : "span");
      if (p.t === "note") { s.className = "gn-remark"; s.lang = uiLanguage(); }
      s.textContent = p.s;
      el.append(s);
    }
    return el;
  }
  function row({ label, fact }) {
    const el = h(`<div class="gn-row"><dt><span></span></dt><dd></dd></div>`);
    el.querySelector("dt span").textContent = label;
    const { who } = pieces(fact, say);
    if (who) el.querySelector("dt").append(Object.assign(document.createElement("small"), { textContent: who }));
    el.querySelector("dd").append(value(fact));
    if (fact.by === "a") el.querySelector("dd").append(h(`<small class="gn-ai" title="From the AI: tap Edit to put it right">AI</small>`));
    return el;
  }

  function paint() {
    if (closed) return;
    const rec = notesOf(v), l = lang();
    host.replaceChildren();
    const head = h(`<div class="gn-head"><span class="vi-note-label">Grammar</span></div>`);
    host.append(head);
    if (rec && editing) { host.append(editor(rec)); onChange(); return; }
    if (rec) {
      head.append(button("gn-edit", "edit", t("Edit"), () => { editing = true; paint(); }));
      if (rec.f) {
        const said = uiLanguage() === "en" ? plainEnglish(rec, l) : "";
        const top = h(`<div class="gn-form"></div>`);
        if (said) top.append(line("gn-plain", said));
        const form = line(said ? "gn-of" : "gn-plain", formText(rec, l, say));
        form.translate = false;
        top.append(form);
        host.append(top);
      }
      const { title, notes, by } = heading(rec, say);
      const headline = h(`<div class="gn-title"><h4></h4></div>`);
      headline.firstElementChild.textContent = title;
      if (notes.length) { const p = line("gn-why", notes.join(" · ")); p.translate = false; headline.append(p); }
      if (by === "a") headline.firstElementChild.append(h(`<small class="gn-ai">AI</small>`));
      host.append(headline);
      const { must, more } = cardRows(rec, l, say);
      if (must.length || more.length) {
        const dl = h(`<dl class="gn-rows"></dl>`);
        dl.append(...[...must, ...(open ? more : [])].map(row));
        host.append(dl);
      }
      const acts = h(`<div class="gn-acts"></div>`);
      if (more.length) {
        const b = button("gn-more", "", open ? t("Less") : t("More"), () => { open = !open; paint(); });
        b.setAttribute("aria-expanded", String(open));
        acts.append(b);
      }
      if (!busy && canAsk() && askItem(v, { lang: l })) acts.append(button("", "sparkle", t("Ask AI for the rest"), askAi));
      if (acts.childElementCount) host.append(acts);
    } else if (!busy) host.append(offer());
    if (busy) host.append(line("gn-note", busy));
    else if (note) host.append(line("gn-note", note));
    if (rec && rec.t) {
      const foot = h(`<p class="gn-foot"><a target="_blank" rel="noopener">Wiktionary</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA</a></p>`);
      foot.firstElementChild.href = PAGE(rec.w);
      host.append(foot);
    }
    onChange();
  }

  const canAsk = () => { const c = definerConfig(); return !!(c.key || c.plan) && !noAi(); };
  /** What a card without facts gets: one button, or which of two words it is, or the dictionary to download. */
  function offer() {
    const box = h(`<div class="gn-acts"></div>`);
    if (choices) {
      host.append(line("gn-ask", t("Which word is it?")));
      box.classList.add("gn-choices");
      for (const c of choices) {
        const b = h(`<button type="button" class="gn-choice"><b translate="no"></b><span></span></button>`);
        setLang(b.firstElementChild, lang()).textContent = c.w;
        b.lastElementChild.textContent = [t(({ verb: "Verb", noun: "Noun", adj: "Adjective" })[c.k] || "Other words"), c.meaning].filter(Boolean).join(" · ");
        b.onclick = () => wiki(c);
        box.append(b);
      }
      return box;
    }
    if (file) {
      const name = langInfo(lang()).name;
      host.append(line("gn-note", t("The facts come from the {0} dictionary, which isn't on this device yet.", t(name))));
      box.append(button("", "import", t("Download ({0} MB)", file.mb), download));
    } else if (!note) box.append(button("", "book", t("Fill in"), () => wiki()));
    if (canAsk() && (file || note)) box.append(button("", "sparkle", t("Ask AI"), askAi));
    return box;
  }

  async function working(text, run) {
    if (busy) return;
    busy = text; note = "";
    paint();
    try { await run(); } catch (e) { note = e.message === "NO_KEY" ? t("Add an AI key in Settings first.") : e.message; } finally { busy = ""; paint(); }
  }
  const wiki = (pick = null) => working(t("Looking it up…"), async () => {
    const r = await fillFromWiki(v, lang(), pick);
    choices = r.choices || null;
    file = null;
    if (r.none) note = t("The dictionary has nothing on this word.");
    if (r.noFile) {
      const st = await meaningsStatus(lang()).catch(() => null);
      if (st && st.bytes) file = { mb: Math.max(1, Math.round(st.bytes / 1e6)) }; else note = t("There is no dictionary for this language.");
    }
  });
  const download = () => working(t("Downloading…"), async () => {
    await downloadMeanings(lang());
    file = null;
    const r = await fillFromWiki(v, lang());
    choices = r.choices || null;
    if (r.none) note = t("The dictionary has nothing on this word.");
  });
  const askAi = () => working(t("Asking the AI…"), async () => {
    const before = v.grammar || "";
    const r = await fillWithAi(v, lang(), choices);
    if (r.grammar) { choices = null; file = null; }
    if (r.none) note = r.why === "nothing" ? "" : t("The AI wasn't sure, so nothing was filled in.");
    else if (v.grammar && notesOf(v).d && before && JSON.stringify(notesOf(v).a) === JSON.stringify((notesOf({ grammar: before }) || {}).a)) note = t("The AI had nothing to add.");
  });

  /** Every fact this kind of word can have, to type over. */
  function editor(rec) {
    const l = lang(), form = h(`<form class="gn-form-edit"></form>`), boxes = [];
    const fields = [...rowsFor(l, rec.k).map((r) => r[0]).filter((f) => !["gender", "form"].includes(f)), ...Object.keys(rec.y || {}).filter((f) => !rowsFor(l, rec.k).some((r) => r[0] === f))];
    for (const f of fields) {
      const fact = factOf(rec, f);
      const was = !fact ? "" : f === "type" && fact.by !== "y" ? heading(rec, say).notes.join(" · ") || heading(rec, say).title : plainFact(fact);
      const lab = h(`<label class="gn-field"><span></span><input type="text" maxlength="160" autocomplete="off" autocapitalize="off" spellcheck="false" dir="auto"></label>`);
      lab.firstElementChild.textContent = t(TABLE.labels[f]);
      lab.lastElementChild.value = was;
      boxes.push({ f, was, box: lab.lastElementChild });
      form.append(lab);
    }
    const acts = h(`<div class="gn-acts"><button type="submit" class="primary">Save</button><button type="button" class="ghost">Cancel</button></div>`);
    acts.lastElementChild.onclick = () => { editing = false; paint(); };
    form.append(acts);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const changed = boxes.filter(({ box, was }) => box.value.trim() !== was);
      if (changed.length) {
        const now = { ...v };
        for (const { f, box } of changed) now.grammar = typed(now, f, box.value);
        const had = v.grammar;
        v.grammar = now.grammar;
        try { await api(`/vocab/${v.id}`, { method: "PATCH", body: { grammar: now.grammar } }); } catch (err) { v.grammar = had; toast(err.message, { error: true }); return; }
      }
      editing = false;
      paint();
    };
    // (a review card's keys, 1, 2 and the space bar, must not grade the card from inside these boxes)
    form.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") { editing = false; paint(); } });
    return form;
  }

  paint();
  return { paint, close() { closed = true; off.abort(); } };
}
