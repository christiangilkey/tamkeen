// A class's classroom as a student (or a class guest) sees it in the Class tab (prototype "class_start";
// supabase/v24-dli-class-content.sql; the owner's answers to the Class decisions, 2026-12-03/04).
//
//   The list      everything the teachers shared, by folder; a dot on what is new since I last looked (18 A).
//   Viewable      "assessment mode": no transcript, no dictionary, no teacher's notes. A reading item (page, book,
//                 text) shows its text; tapping a word opens a popup with only "Save" (decision 1). Audio and video
//                 show their player and, under it, the line being said as blank word boxes; tapping a box saves that
//                 word for later (19 B). Saved words stay on this device (3 A; a guest's in their browser, 24 A).
//   Review        everything opens: "Open" puts it in my library with the teacher's transcript and notes (as the
//                 Library's Classroom does), and "Words you saved" lists what I saved, with the teacher's meaning
//                 first, then the dictionary's, up to 3 and "More" (38 A, 39 A), the sentence it came from, and
//                 "Add to vocab" each and "Add all" (10, 36 B), into a card folder named after the item (37 A).
//   Word folders  a list of words with their meanings, "Add" each and "Add all" (12); one attached to a lesson
//                 shows always open above it (40 B).
// The words' side (saving, meanings, the dot) is classwords.js. Shared by the computer, the phones and the web app.

import { api, h, toast } from "../app.js";
import { t } from "../i18n.js";
import { icon } from "../icons.js";
import { unpackTranscript, gunzipText } from "../sharetext.js";
import { dictionaryDefine } from "../meanings.js";
import { createYouTubeMedia } from "../ytmedia.js";
import { noteKey } from "../classnotes.js";
import { take } from "./classroompanel.js";
import { MEDIA_KINDS, openMedia } from "./sendmedia.js";
import { SAVED_KEY, SEEN_KEY, addSaved, asWords, cleanSavedMap, dropSaved, folderWords, glossaryOf, isSaved, lineAt, lineWords,
  markSeen, meaningsOf, recordingIcon, savedWords, unseen } from "../classwords.js";
import { driveMediaUrl } from "../drivekey.js";

const READING = ["page", "book", "text"];
const KIND_ICON = { youtube: "video", podcast: "podcast", reel: "reel", words: "list" };
const STAGE_WORDS = { viewable: "To study", review: "Open for review" };
const readJson = (key) => { try { const v = JSON.parse(localStorage.getItem(key) || "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; } };
const writeJson = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage off */ } };
export const savedMap = () => cleanSavedMap(readJson(SAVED_KEY));
/** A teacher's own recording (47 A): Tamkeen's own player, fetched from the teacher's Drive with Tamkeen's key
 *  (drivekey.js). Null while there is no key: the screen then says it can't play yet. */
function recordingPlayer(item) {
  const src = driveMediaUrl(item.drive);
  if (!src) return null;
  const el = h(/^video\//.test(item.mime || "") ? `<video controls playsinline preload="metadata" class="crv-video"></video>` : `<audio controls preload="metadata"></audio>`);
  el.src = src;
  return el;
}
const kindName = (item) => (item.kind === "recording" ? t("Recording") : t(MEDIA_KINDS[item.kind] || ""));
const youTubeId = (url) => { const m = /(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/.exec(String(url || "")); return m ? m[1] : ""; };

/** How many items of this classroom are new to me (the dot, 18 A). */
export const newCount = (data) => unseen(data && data.items, readJson(SEEN_KEY)).length;

/** A word's meanings from the dictionary on this device, or null (none downloaded, or not found). */
async function dictMeanings(word, lang) {
  if (!lang) return null;
  try { return await dictionaryDefine({ word, lang }, {}); } catch { return null; }
}

/** Words into my flashcards, in a folder named after `title` (37 A). Words I have already are put in the folder,
 *  not made twice. Resolves to how many cards were made. `words`: [{ w, meaning, s }]. */
export async function addToVocab(title, lang, words, source = title) {
  const list = words.filter((x) => noteKey(x.w));
  if (!list.length) return 0;
  const name = String(title || t("Class")).slice(0, 60);
  let folder = null;
  try {
    const folders = await api(`/vocab/folders?language=${encodeURIComponent(lang || "")}`);
    folder = (folders || []).find((f) => f.name === name) || await api("/vocab/folders", { method: "POST", body: { name, language: lang || "" } });
  } catch { folder = null; }
  let mine = [];
  try { const v = await api("/vocab"); mine = Array.isArray(v) ? v : (v && v.items) || []; } catch { /* make them all */ }
  const have = new Map(mine.filter((c) => !c.language || !lang || c.language === lang).map((c) => [noteKey(c.text), c]));
  const old = list.map((x) => have.get(noteKey(x.w))).filter(Boolean);
  const fresh = list.filter((x) => !have.has(noteKey(x.w)));
  if (folder && old.length) {
    try { await api("/vocab/bulk-folders", { method: "POST", body: { ids: old.map((c) => c.id), add: [folder.uid] } }); } catch { /* they stay where they are */ }
  }
  const cards = fresh.map((x) => ({ text: x.w, meaning: x.meaning || "", sentence: x.s || "", source, language: lang || "", folders: folder ? [folder.uid] : [] }));
  for (let i = 0; i < cards.length; i += 100) await api("/vocab/batch", { method: "POST", body: { cards: cards.slice(i, i + 100) } });
  return cards.length;
}
const addedSay = (made, title) => (made ? (made === 1 ? t("1 card made, in the folder {0}.", title.slice(0, 60)) : t("{0} cards made, in the folder {1}.", made, title.slice(0, 60)))
  : t("You have those words already. They are in the folder {0} now.", title.slice(0, 60)));

/** The small popup over a tapped word or box: only "Save" (decision 1), or "Saved" to take it back. */
function savePopup(anchor, { saved, onToggle }) {
  document.querySelectorAll(".crv-pop").forEach((x) => x.remove());
  const pop = h(`<div class="crv-pop" role="dialog"><button type="button" class="primary"></button></div>`);
  const b = pop.firstChild;
  const paint = (on) => { b.innerHTML = on ? `${icon("check", 16)} <span>Saved</span>` : `${icon("plus", 16)} <span>Save</span>`; };
  paint(saved);
  b.onclick = () => { const on = onToggle(); paint(on); setTimeout(() => pop.remove(), 600); };
  document.body.append(pop);
  const r = anchor.getBoundingClientRect();
  pop.style.left = `${Math.max(8, Math.min(window.innerWidth - pop.offsetWidth - 8, r.left + r.width / 2 - pop.offsetWidth / 2))}px`;
  pop.style.top = `${Math.max(8, r.top - pop.offsetHeight - 8 + window.scrollY)}px`;
  const away = (e) => { if (!pop.contains(e.target) && e.target !== anchor) { pop.remove(); document.removeEventListener("pointerdown", away, true); } };
  setTimeout(() => document.addEventListener("pointerdown", away, true), 0);
  b.focus();
}

/** A list of words with their meanings and "Add" each, "Add all" at the top: "Words you saved" (`saved`) and a word
 *  folder or glossary. `rows`: [{ w, s }]; `notes`: the teacher's (their meanings come first). */
function wordList(rows, { title, heading, lang, notes = [], empty = "", canAdd = true }) {
  const part = h(`<section class="crv-words"><div class="crv-words-head"><h3></h3><button type="button" class="crv-addall">Add all to vocab</button></div><div class="crv-wlist"></div></section>`);
  part.querySelector("h3").textContent = heading;
  const list = part.querySelector(".crv-wlist");
  const all = part.querySelector(".crv-addall");
  all.hidden = !canAdd || rows.length < 2;
  if (!rows.length) { const p = h(`<p class="small muted"></p>`); p.textContent = empty; list.append(p); return part; }
  const meaningOf = new Map();
  for (const x of rows) {
    const row = h(`<div class="crv-wrow"><div class="crv-wtext"><strong class="crv-w" translate="no"></strong>
      <ol class="crv-means"></ol><button type="button" class="link crv-more" hidden></button><p class="small muted crv-s" translate="no" hidden></p></div>
      <button type="button" class="crv-add">Add to vocab</button></div>`);
    row.querySelector(".crv-w").textContent = x.w;
    const s = row.querySelector(".crv-s");
    s.textContent = x.s ? t("From: {0}", x.s) : "";
    s.hidden = !x.s;
    const ol = row.querySelector(".crv-means");
    const more = row.querySelector(".crv-more");
    const fill = (m) => {
      ol.innerHTML = "";
      for (const v of m.shown) { const li = document.createElement("li"); li.textContent = v; ol.append(li); }
      if (!m.shown.length) { const li = h(`<li class="muted"></li>`); li.textContent = t("No meaning on this device yet."); ol.append(li); }
      more.hidden = !m.more.length;
      more.textContent = t("More ({0})", m.more.length);
      more.onclick = () => { for (const v of m.more) { const li = document.createElement("li"); li.textContent = v; ol.append(li); } more.hidden = true; };
      meaningOf.set(noteKey(x.w), m.shown[0] || "");
    };
    fill(meaningsOf(x.w, notes, null));
    dictMeanings(x.w, lang).then((d) => { if (d) fill(meaningsOf(x.w, notes, d)); });
    const add = row.querySelector(".crv-add");
    add.hidden = !canAdd;
    add.onclick = async () => {
      add.disabled = true;
      try { toast(addedSay(await addToVocab(title, lang, [{ ...x, meaning: meaningOf.get(noteKey(x.w)) }]), title)); add.textContent = t("Added"); } catch (e) { toast(e.message, { error: true }); add.disabled = false; }
    };
    list.append(row);
  }
  all.onclick = async () => {
    all.disabled = true;
    try {
      toast(addedSay(await addToVocab(title, lang, rows.map((x) => ({ ...x, meaning: meaningOf.get(noteKey(x.w)) || "" }))), title));
      part.querySelectorAll(".crv-add").forEach((b) => { b.disabled = true; b.textContent = t("Added"); });
    } catch (e) { toast(e.message, { error: true }); all.disabled = false; }
  };
  return part;
}

/**
 * The classroom of one class, in `el`. `source`: where it comes from, { load(): the classroom (dliweeks.js cleanRoom),
 * file(path): an item's words as a gzipped Blob or null, language: the class's language }. A guest's comes from
 * classguest.js, a student's from dliclass.js. `canAdd`: whether "Add to vocab" and "Open" are offered (a guest's
 * browser keeps a library too, so it is, unless the page says otherwise). Returns a function that stops it.
 */
export function classroomView(el, source, { canAdd = true, onLoaded = null } = {}) {
  let alive = true;
  let data = null;
  let player = null;
  el.innerHTML = "";
  const page = h(`<div class="crv"><div class="crv-body"><p class="small muted">Loading…</p></div></div>`);
  el.append(page);
  const body = page.querySelector(".crv-body");
  const stopPlayer = () => { if (player) { try { player.stop(); } catch { /* gone */ } player = null; } };
  const langOf = (p) => (p && p.item.language) || source.language || "";

  async function load() {
    try { data = await source.load(); } catch (e) {
      if (!alive) return;
      body.innerHTML = "";
      const p = h(`<p class="muted crv-say"></p>`);
      p.textContent = e.message;
      body.append(p);
      return;
    }
    if (!alive) return;
    if (onLoaded) onLoaded(data);
    list();
  }

  function list() {
    stopPlayer();
    body.innerHTML = "";
    const shown = data.items.filter((p) => p.stage !== "draft");
    if (!shown.length) {
      const p = h(`<p class="muted crv-say"></p>`);
      p.textContent = t("Your teachers haven't shared anything yet.");
      body.append(p);
      return;
    }
    const fresh = new Set(unseen(shown, readJson(SEEN_KEY)).map((p) => p.id));
    const section = (folder) => {
      const items = shown.filter((p) => p.folder === (folder ? folder.id : ""));
      if (!items.length) return;
      const part = h(`<section class="crv-folder"><h3></h3><div class="crv-list"></div></section>`);
      part.querySelector("h3").textContent = folder ? folder.name : (data.folders.length ? t("Not in a folder") : t("What your teachers shared"));
      for (const p of items) {
        const row = h(`<button type="button" class="crv-row"><span class="crv-ico">${icon(recordingIcon(p.item) || KIND_ICON[p.item.kind] || "book", 22)}</span>
          <span class="crv-row-text"><strong translate="no"></strong><span class="small muted"></span></span><span class="crv-dot" hidden></span>${icon("chevron", 18)}</button>`);
        row.querySelector("strong").textContent = p.item.title;
        row.querySelector(".muted").textContent = [p.item.kind === "words" ? t("Word list") : kindName(p.item),
          p.item.kind === "words" ? "" : t(STAGE_WORDS[p.stage] || "")].filter(Boolean).join(" · ");
        const dot = row.querySelector(".crv-dot");
        dot.hidden = !fresh.has(p.id);
        dot.setAttribute("aria-label", t("New"));
        row.onclick = () => openItem(p);
        part.querySelector(".crv-list").append(row);
      }
      body.append(part);
    };
    section(null);
    for (const f of data.folders) section(f);
  }

  function openItem(p) {
    writeJson(SEEN_KEY, markSeen(readJson(SEEN_KEY), [p]));
    if (onLoaded) onLoaded(data);
    stopPlayer();
    body.innerHTML = "";
    const top = h(`<div class="crv-top"><button type="button" class="ghost crv-back">${icon("chevronLeft", 18)} <span>Back</span></button>
      <div class="crv-title"><h2 translate="no"></h2><span class="small muted"></span></div></div>`);
    top.querySelector("h2").textContent = p.item.title;
    top.querySelector(".muted").textContent = p.item.kind === "words" ? t("Word list")
      : p.stage === "viewable" ? t("Before review: no transcript or dictionary yet. Tap a word to save it for later.") : t("Open for review");
    top.querySelector(".crv-back").onclick = () => { list(); };
    body.append(top);
    const lang = langOf(p);
    if (p.item.kind === "words") {
      body.append(wordList(folderWords(p.notes).map((x) => ({ w: x.w, s: "" })), { title: p.item.title, heading: t("Words"), lang, notes: p.notes, canAdd }));
      return;
    }
    const glossary = glossaryOf(p, data.items);
    if (glossary) {
      body.append(wordList(folderWords(glossary.notes).map((x) => ({ w: x.w, s: "" })),
        { title: glossary.item.title, heading: t("Glossary: {0}", glossary.item.title), lang, notes: glossary.notes, canAdd }));
    }
    const main = h(`<div class="crv-main"></div>`);
    body.append(main);
    if (p.stage === "viewable") assessment(main, p);
    else review(main, p, lang);
  }

  async function wordsOf(p) {
    if (!p.path) return null;
    try { const f = await source.file(p.path); return f ? unpackTranscript(await gunzipText(f)) : null; } catch { return null; }
  }

  /** Before review: read (tap a word, Save) or listen (blank boxes of the line being said). */
  async function assessment(main, p) {
    const saving = (x) => () => {
      const map = savedMap();
      const on = !isSaved(map, p.id, x);
      writeJson(SAVED_KEY, on ? addSaved(map, p.id, x) : dropSaved(map, p.id, x));
      return on;
    };
    if (READING.includes(p.item.kind)) {
      main.append(h(`<p class="small muted">Loading…</p>`));
      const words = await wordsOf(p);
      if (!alive) return;
      main.innerHTML = "";
      const blocks = (words && (words.blocks || (words.segments || []).map((s) => ({ text: s.text })))) || [];
      if (!blocks.length) { main.append(Object.assign(h(`<p class="muted crv-say"></p>`), { textContent: t("Its text hasn't come through. Try again in a moment.") })); return; }
      const text = h(`<div class="crv-read" translate="no"></div>`);
      if (/^(ar|fa)$/.test(langOf(p))) text.dir = "rtl";
      for (const b of blocks) {
        const para = document.createElement("p");
        for (const w of String(b.text).split(/(\s+)/)) {
          if (!w.trim()) { para.append(w); continue; }
          const span = h(`<span class="crv-tap" role="button" tabindex="0"></span>`);
          span.textContent = w;
          const x = { w, s: b.text.slice(0, 400) };
          span.classList.toggle("on", isSaved(savedMap(), p.id, x));
          const go = () => savePopup(span, { saved: isSaved(savedMap(), p.id, x), onToggle: () => { const on = saving(x)(); span.classList.toggle("on", on); return on; } });
          span.onclick = go;
          span.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
          para.append(span);
        }
        text.append(para);
      }
      main.append(text);
      return;
    }
    // Audio and video (19 B): the player, and under it the line being said as blank word boxes.
    const shape = p.shape || [];
    const stage = h(`<div class="crv-media"></div>`);
    const boxes = h(`<div class="crv-boxes" aria-live="polite"></div>`);
    const hint = h(`<p class="small muted crv-hint"></p>`);
    main.append(stage, boxes, hint);
    let media = null;
    const vid = p.item.kind === "youtube" ? youTubeId(p.item.url) : "";
    if (vid) { try { media = createYouTubeMedia(stage, vid, {}); } catch { media = null; } }
    else if (p.item.kind === "podcast" && p.item.audio_url) {
      media = h(`<audio controls preload="metadata"></audio>`);
      media.src = p.item.audio_url;
      stage.append(media);
    } else if (p.item.kind === "recording") {
      media = recordingPlayer(p.item);
      if (media) stage.append(media);
      else stage.append(Object.assign(h(`<p class="small muted"></p>`), { textContent: t("This recording can't play here yet.") }));
    } else {
      const a = h(`<a class="btn" target="_blank" rel="noopener"></a>`);
      a.href = p.item.url;
      a.textContent = p.item.kind === "reel" ? t("Watch it on Instagram") : t("Open it");
      stage.append(a);
    }
    const lineRow = (i) => {
      const row = h(`<div class="crv-line"></div>`);
      for (let k = 0; k < shape[i].n; k++) {
        const x = { line: i, word: k, t: shape[i].s };
        const box = h(`<button type="button" class="crv-box"></button>`);
        box.setAttribute("aria-label", t("Word {0}", k + 1));
        box.classList.toggle("on", isSaved(savedMap(), p.id, x));
        box.onclick = () => savePopup(box, { saved: isSaved(savedMap(), p.id, x), onToggle: () => { const on = saving(x)(); box.classList.toggle("on", on); return on; } });
        row.append(box);
      }
      return row;
    };
    const drawLine = (i) => { boxes.innerHTML = ""; if (i >= 0 && shape[i]) boxes.append(lineRow(i)); };
    if (!shape.length) { hint.textContent = t("Your teacher hasn't marked its lines yet, so there are no word boxes."); return; }
    if (!media || !("currentTime" in media)) {
      // (no player with a clock here, a reel: every line's boxes, one under the other)
      hint.textContent = t("Each row is a line. Tap the box of a word you want to look at later.");
      boxes.innerHTML = "";
      shape.forEach((_, i) => boxes.append(lineRow(i)));
      return;
    }
    hint.textContent = t("The boxes are the words of the line being said. Tap one you want to look at later.");
    let shownLine = -2;
    const tick = () => {
      if (!alive || !player) return;
      const i = lineAt(shape, Number(media.currentTime) || 0);
      if (i !== shownLine && !boxes.contains(document.activeElement)) { shownLine = i; drawLine(i); }
      player.raf = requestAnimationFrame(tick);
    };
    player = { stop: () => { cancelAnimationFrame(player.raf); try { if (media.pause) media.pause(); if (media.dispose) media.dispose(); } catch { /* gone */ } } };
    player.raf = requestAnimationFrame(tick);
  }

  /** At review: open it in my library, and the words I saved before. */
  async function review(main, p, lang) {
    const open = h(`<div class="set-actions crv-open"><button type="button" class="primary"></button></div>`);
    const b = open.querySelector("button");
    b.textContent = canAdd ? t("Open with its transcript") : t("Open");
    b.hidden = !canAdd;
    b.onclick = async () => {
      b.disabled = true;
      try { const r = await take(p, source.file); await openMedia(asWords(p.item), r.hash); } catch (e) { toast(e.message, { error: true }); b.disabled = false; }
    };
    if (p.item.kind === "recording") {
      // (at review the recording still plays here; in my library it goes as its words)
      const rec = recordingPlayer(p.item);
      if (rec) {
        const box = h(`<div class="crv-media"></div>`);
        box.append(rec);
        main.append(box);
        player = { stop: () => { try { rec.pause(); } catch { /* gone */ } } };
      }
    }
    main.append(open);
    const mine = savedMap()[p.id] || [];
    if (!mine.length) return;
    const holder = h(`<div></div>`);
    main.append(holder);
    const words = mine.some((x) => x.w == null) ? await wordsOf(p) : null;
    if (!alive) return;
    const rows = savedWords(mine, (words && words.segments) || []);
    holder.append(wordList(rows, { title: p.item.title, heading: rows.length === 1 ? t("1 word you saved") : t("Words you saved ({0})", rows.length),
      lang, notes: p.notes, canAdd, empty: t("The words you saved couldn't be found in its transcript.") }));
  }

  load();
  return () => { alive = false; stopPlayer(); document.querySelectorAll(".crv-pop").forEach((x) => x.remove()); };
}

if (typeof document !== "undefined" && !document.getElementById("crv-css")) {
  const style = document.createElement("style");
  style.id = "crv-css";
  style.textContent = `
    .crv { display: flex; flex-direction: column; gap: var(--s-16); }
    .crv-body { display: flex; flex-direction: column; gap: var(--s-16); }
    .crv-video { width: 100%; max-height: 60vh; border-radius: var(--r-s); }
    .crv-say { text-align: center; margin: var(--s-16) 0; }
    .crv-folder h3 { margin: 0 0 var(--s-8); font-size: var(--fs-16); }
    .crv-list { display: flex; flex-direction: column; border-radius: var(--r-s); background: var(--surface); overflow: hidden; }
    .crv-row { display: flex; align-items: center; gap: var(--s-12); padding: var(--s-12) var(--s-16); min-height: 60px; width: 100%;
      text-align: start; border: 0; border-radius: 0; background: none; }
    .crv-row + .crv-row { border-top: 1px solid var(--line); }
    .crv-ico { display: inline-flex; color: var(--teal); flex: none; }
    .crv-row-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--s-4); overflow-wrap: anywhere; }
    .crv-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--alert); flex: none; }
    .crv-top { display: flex; align-items: flex-start; gap: var(--s-12); flex-wrap: wrap; }
    .crv-title { flex: 1; min-width: 200px; display: flex; flex-direction: column; gap: var(--s-4); }
    .crv-title h2 { margin: 0; }
    .crv-main { display: flex; flex-direction: column; gap: var(--s-12); }
    .crv-read { font-size: var(--fs-20); line-height: var(--lh-head); }
    .crv-read p { margin: 0 0 var(--s-12); }
    .crv-tap { cursor: pointer; border-radius: var(--r-s); }
    .crv-tap:hover, .crv-tap:focus-visible { background: var(--surface-2); outline: none; }
    .crv-tap.on { text-decoration: underline; text-decoration-color: var(--teal); text-decoration-thickness: 2px; text-underline-offset: 4px; }
    .crv-media { display: flex; justify-content: center; }
    .crv-media audio { width: 100%; }
    .crv-media iframe, .crv-media > div { width: 100%; aspect-ratio: 16 / 9; border: 0; border-radius: var(--r-s); }
    .crv-boxes { display: flex; flex-direction: column; gap: var(--s-8); min-height: 52px; }
    .crv-line { display: flex; flex-wrap: wrap; gap: var(--s-8); justify-content: center; }
    .crv-box { width: 56px; height: 40px; padding: 0; border-radius: var(--r-s); border: 2px dashed var(--line); background: var(--surface); }
    .crv-box.on { border-style: solid; border-color: var(--teal); background: var(--teal); }
    .crv-hint { text-align: center; margin: 0; }
    .crv-pop { position: absolute; z-index: 60; padding: var(--s-8); border-radius: var(--r-s); background: var(--surface); box-shadow: var(--shadow-float); }
    .crv-pop button { min-height: 44px; display: inline-flex; align-items: center; gap: var(--s-8); }
    .crv-words { display: flex; flex-direction: column; gap: var(--s-8); }
    .crv-words-head { display: flex; align-items: center; justify-content: space-between; gap: var(--s-12); flex-wrap: wrap; }
    .crv-words-head h3 { margin: 0; font-size: var(--fs-16); }
    .crv-wlist { display: flex; flex-direction: column; border-radius: var(--r-s); background: var(--surface); }
    .crv-wrow { display: flex; align-items: flex-start; gap: var(--s-12); padding: var(--s-12) var(--s-16); }
    .crv-wrow + .crv-wrow { border-top: 1px solid var(--line); }
    .crv-wtext { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--s-4); }
    .crv-w { font-size: var(--fs-20); }
    .crv-means { margin: 0; padding-inline-start: var(--s-24); }
    .crv-s { margin: 0; }
    .crv-more { align-self: flex-start; padding: 0; min-height: 0; }
    .crv-add, .crv-addall { min-height: 40px; white-space: nowrap; }
    .crv-open { justify-content: flex-start; }
  `;
  document.head.append(style);
}
