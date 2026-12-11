// Library → Lessons: lesson bundles (lessons.js). A teacher's PDF (with its sounds inside) or Word file (with its
// MP3s beside it) becomes one lesson: the passage to read, its audio tracks, and its questions to answer. Learners
// add their own; a DLI student also gets the lessons their teachers sent (dlilessons.js), with any study words.
// Shared by the computer, the phones and the web app.

import { esc, h, state, toast } from "../app.js";
import { t } from "../i18n.js";
import { icon } from "../icons.js";
import { studyLanguage } from "../languages.js";
import { findQuestions } from "../lessonparse.js";
import { LESSON_AUDIO_EXT, isLessonAudio, isLessonDoc, isLessonInput, lessonDocAccept, readLessonFiles } from "../lessonfiles.js";
import { liveLessons } from "../lessons.js";
import { EVENT, addStudyWords, createLesson, readState, saveLesson, takeAssigned } from "../lessonstore.js";
import { openModal } from "./modal.js";
import { lessonView } from "./lessonview.js";
import { dropZone } from "../filedrop.js";
import { feature } from "../prototype.js";

const settings = () => (state.status && state.status.settings) || {};
const dateText = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { month: "short", day: "numeric" }); };

/** Who I am in DLI classes, asked once per panel: {teacher: [classes I teach], student: bool}. Never throws. */
async function dliRoles() {
  try {
    const { dliState } = await import("../dli.js");
    const cls = await import("../dliclass.js");
    const r = await cls.refresh();
    const me = r && r.me;
    if (!me) return { teacher: [], student: false, cls };
    const classes = me.classes || [];
    return { teacher: classes.filter((c) => c.role === "teacher"), student: classes.some((c) => c.role === "student") && cls.gate(settings()) === "open" && !!dliState(settings()).ready, cls };
  } catch { return { teacher: [], student: false, cls: null }; }
}

/** Keep the file's pages on this device to show them as they look (prototype file_pages, pagefiles.js): every PDF's
 *  pages and every photo of a page, one file after another in the order they were listed (the owner's 10B and 5A); a
 *  Word or text file among them is kept as its text, shown between them. `parts`: readLessonFiles's; `scans`: file →
 *  {page → kept page} read while the lesson was made; `photos`: file → kept page. Never stops the lesson being made:
 *  without its pages it opens as text. */
async function keepPages(rec, parts, scans, photos, step) {
  if (!parts.some((p) => p.kind === "pdf" || p.kind === "photo")) return;
  try {
    const { readPdfPages } = await import("../pagefiles.js");
    const { renumber } = await import("../pagelayout.js");
    const out = [];
    for (const part of parts) {
      if (part.kind === "photo") { if (photos.get(part.file)) out.push(renumber(photos.get(part.file), out.filter((p) => p.img).length + 1)); continue; }
      if (part.kind === "text") { out.push({ kind: "text", name: part.file.name, text: part.lines.map((l) => ({ t: l.text, ...(l.para ? { para: 1 } : {}), ...(l.heading ? { heading: 1 } : {}) })) }); continue; }
      try {
        const pages = await readPdfPages(new Uint8Array(await part.file.arrayBuffer()), { scans: scans.get(part.file) || new Map(),
          onStep: (s) => step(t("Keeping page {0} of {1}…", s.page, s.pages), 0.9 + 0.1 * (s.page / s.pages)) });
        for (const pg of pages) out.push(renumber(pg, out.filter((p) => p.img).length + 1));
      } catch { /* this file's pages stay out */ }
    }
    if (out.some((p) => p.img)) await (await import("../pagestore.js")).savePages(rec.id, out);
  } catch { /* the text view only */ }
}

/** Read the chosen files into a new lesson (a box shows how it is going), then open it. (Also My files with folders:
 *  components/myfiles.js, pages/library.js.) */
export async function importFiles(files, { onDone }) {
  const pagesOn = feature("file_pages");
  const docs = [...files].filter(isLessonInput);
  const sounds = [...files].filter((f) => !isLessonInput(f) && isLessonAudio(f));
  if (!docs.length && !sounds.length) { toast(t("Choose a PDF, a Word file (.docx) or a text file, and any MP3s that go with it."), { error: true }); return; }
  const box = openModal({ title: t("Making the lesson"), canClose: false });
  const say = h(`<p class="lsn-step"></p>`);
  const bar = h(`<div class="progress"><i style="width:0%"></i></div>`);
  box.body.append(say, bar);
  const step = (text, frac = null) => { say.textContent = text; if (frac !== null) bar.firstElementChild.style.width = `${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%`; };
  try {
    step(t("Reading the file…"), 0.05);
    const lang = studyLanguage();
    // (prototype file_pages: every PDF's pages are kept to show as they look, their scanned pages as they're read, and
    // photos of pages are read like scans and kept as pages)
    const scans = new Map(); // file → {page number → kept page}
    const photos = new Map(); // file → kept page
    const ocr = async (canvas, page, file) => {
      step(t("Reading scanned page {0}…", page));
      const { ocrPage, ocrPageLines } = await import("../lessonocr.js");
      if (!pagesOn) return ocrPage(canvas, lang);
      const got = await ocrPageLines(canvas, lang);
      try {
        if (!scans.has(file)) scans.set(file, new Map());
        scans.get(file).set(page, await (await import("../pagefiles.js")).scanPage(got.canvas || canvas, got.lines, { n: page }));
      } catch { /* drawn again later */ }
      return got.text;
    };
    const photoList = docs.filter((f) => !isLessonDoc(f));
    const ocrPhoto = async (file) => {
      step(t("Reading photo {0} of {1}…", photoList.indexOf(file) + 1, photoList.length), 0.05 + 0.4 * ((photoList.indexOf(file) + 1) / photoList.length));
      const { ocrPageLines } = await import("../lessonocr.js");
      const pf = await import("../pagefiles.js");
      const canvas = await pf.photoCanvas(file);
      const got = await ocrPageLines(canvas, lang);
      try { photos.set(file, await pf.scanPage(got.canvas || canvas, got.lines, { kind: "photo", n: 1 })); } catch { /* text only */ }
      return got.text;
    };
    const read = await readLessonFiles([...docs, ...sounds], { ocr, ocrPhoto: pagesOn ? ocrPhoto : null, links: feature("lesson_links"),
      onStep: (s) => s && s.pages && step(s.reading ? t("Reading scanned page {0}…", s.page) : t("Reading page {0} of {1}…", s.page, s.pages), 0.05 + 0.4 * (s.page / s.pages)) });
    for (const p of read.problems) toast(p.why === "big" ? t("{0} is too big (over 200 MB).", p.name) : p.why === "kind" ? t("{0} isn't a kind of file a lesson can use.", p.name)
      : p.message === "password" ? t("{0} is password-protected, so its text can't be read.", p.name) : t("{0} couldn't be read.", p.name), { error: true });
    const found = findQuestions(read.lines);
    if (!found.items.length && !read.audio.length) throw new Error(t("Nothing could be read from those files."));
    const title = read.title || (sounds[0] ? sounds[0].name.replace(/\.[^.]+$/, "") : t("Lesson"));
    const rec = await createLesson({ title, lang, items: found.items, key: found.key, audio: read.audio,
      onStep: (s) => s.of && step(s.done < s.of ? t("Adding track {0} of {1}…", Math.floor(s.done) + 1, s.of) : t("Done."), 0.45 + 0.55 * (s.done / s.of)) });
    if (pagesOn) await keepPages(rec, read.parts, scans, photos, step);
    box.close();
    const n = rec.questions.length;
    const missing = (rec.spots || []).filter((sp) => !sp.track).length;
    if (found.cut) toast(t("This file has {0} questions; a lesson keeps the first {1}. To keep the rest, make a second lesson from the file's later part.", n + found.cut, n), { error: true });
    else if (missing) toast(t("The file links to {0} sound files that aren't in it. Add them on the lesson page: each goes to its place by its name.", missing));
    else toast(read.scanned ? t("{0} scanned pages were read with the text reader: check the text and the questions.", read.scanned)
      : n ? t("{0} questions found. Check them with Edit questions.", n) : t("No questions were found: add them with Edit questions."));
    onDone(rec);
  } catch (e) {
    box.close();
    toast(e.message || t("That didn't work. Try again in a moment."), { error: true });
  }
}

/** Fill `el` with the My files tab (key "lessons"). `openId`: a lesson to open at once (#/library?show=lessons&lesson=…,
 *  from the Library's Favourites). Returns a cleanup function.
 *  With folders (prototype my_files_folders, pages/library.js draws the list): `onBack` is where Back from a lesson goes,
 *  `onOpen(rec)` opens a lesson instead of opening it here, and `assignedOnly` draws only "From your teachers" (and
 *  keeps teachers' lessons up to date), the list itself being the Library's. */
export function lessonPanel(el, language, { openId = "", onBack = null, onOpen = null, assignedOnly = false } = {}) {
  let alive = true;
  let roles = { teacher: [], student: false, cls: null };
  let assigned = [];
  let open = null; // the lesson screen's cleanup while one is open
  el.innerHTML = "";
  const page = h(`<div class="lsn-panel">
    <div class="lsn-top"><div><h2>My files</h2>
      <p class="small muted">A reading passage with its audio and its questions. Add a PDF (its sounds come with it) or a Word file with its MP3s.</p></div>
      <label class="btn primary lsn-add">${icon("upload", 18)} <span>Add a lesson</span>
        <input type="file" multiple hidden accept="${esc(`${lessonDocAccept()},audio/*,${LESSON_AUDIO_EXT.map((e) => `.${e}`).join(",")}`)}"></label></div>
    <div class="lsn-assigned" hidden></div>
    <div class="lsn-list"></div>
  </div>`);
  el.append(page);
  if (assignedOnly) { page.querySelector(".lsn-top").hidden = true; page.querySelector(".lsn-list").hidden = true; }
  const listEl = page.querySelector(".lsn-list");
  const assignedEl = page.querySelector(".lsn-assigned");
  const input = page.querySelector("input[type=file]");
  input.onchange = () => {
    const files = [...input.files];
    input.value = "";
    if (files.length) importFiles(files, { onDone: (rec) => show(rec) });
  };
  // Files dropped on My files (prototype drag_drop, filedrop.js): the same import as Add a lesson, which sorts the
  // files itself (a document and its MP3s; anything else is named in a message). An open lesson has its own drop.
  // (over the whole Library area beside the kinds, not just this list, which is short while it has few lessons)
  const offDrop = assignedOnly ? () => {} : dropZone(el.closest(".lib-main") || page, {
    label: "Drop to make a lesson",
    hint: "A PDF, a Word file (.docx) or a text file, and any MP3s that go with it.",
    accept: input.accept,
    check: "some",
    wrongKind: "Choose a PDF, a Word file (.docx) or a text file, and any MP3s that go with it.",
    active: () => !page.hidden && page.getClientRects().length > 0, // (shown: My files is the tab, no lesson open)
    onFiles: (files) => importFiles(files, { onDone: (rec) => show(rec) }),
    say: toast,
  });

  function show(rec) {
    if (onOpen) { onOpen(rec); return; }
    if (open) open();
    page.hidden = true;
    const spot = h(`<div class="lsn-open"></div>`);
    el.append(spot);
    const close = lessonView(spot, rec, { roles, back: () => { if (open) open(); open = null; spot.remove(); page.hidden = false; if (onBack) onBack(); else paint(); }, assigned });
    open = () => { close(); spot.remove(); };
  }

  async function paint() {
    if (!alive) return; // (it may be built a moment before it is on the page: it draws anyway)
    const lessons = liveLessons(await readState(), language);
    listEl.innerHTML = "";
    if (!lessons.length && !assignedOnly) {
      listEl.append(h(`<div class="lsn-empty"><p>No lessons yet.</p><p class="small muted">Choose a teacher's PDF or Word file with Add a lesson. Pick its MP3s at the same time, or add them later.</p></div>`));
    }
    for (const rec of assignedOnly ? [] : lessons) {
      const answered = Object.keys(rec.answers).length;
      const row = h(`<button type="button" class="lsn-row"><span class="lsn-row-ico">${icon("list", 22)}</span>
        <span class="lsn-row-text"><strong></strong><span class="small muted"></span></span><span class="lsn-row-tag"></span></button>`);
      row.querySelector("strong").textContent = rec.title;
      const bits = [rec.questions.length === 1 ? t("1 question") : t("{0} questions", rec.questions.length),
        rec.tracks.length === 1 ? t("1 track") : t("{0} tracks", rec.tracks.length)];
      if (rec.questions.length) bits.push(t("{0} of {1} answered", answered, rec.questions.length));
      row.querySelector(".muted").textContent = bits.join(" · ");
      const tag = row.querySelector(".lsn-row-tag");
      if (rec.from) tag.textContent = rec.handed ? t("Handed in") : rec.from.class_name;
      else if (rec.sent.length) tag.textContent = t("Sent to {0}", rec.sent.map((s) => s.class_name).join(", "));
      row.onclick = () => show(rec);
      listEl.append(row);
    }
    paintAssigned(lessons);
    if (openId) { // (once: Back from it shows the list)
      const want = lessons.find((r) => r.id === openId);
      openId = "";
      if (want && !open) show(want);
    }
  }

  function paintAssigned(lessons) {
    assignedEl.innerHTML = "";
    const fresh = assigned.filter((a) => !lessons.some((r) => r.from && r.from.lesson === a.id));
    assignedEl.hidden = !fresh.length;
    if (!fresh.length) return;
    assignedEl.append(h(`<h3>From your teachers</h3>`));
    for (const a of fresh) {
      const row = h(`<div class="lsn-row lsn-new"><span class="lsn-row-ico">${icon("send", 22)}</span>
        <span class="lsn-row-text"><strong></strong><span class="small muted"></span></span><button type="button" class="primary">Open</button></div>`);
      row.querySelector("strong").textContent = a.title;
      row.querySelector(".muted").textContent = [a.class_name, a.due ? t("Due {0}", dateText(a.due)) : "", a.teachers.join(", ")].filter(Boolean).join(" · ");
      const btn = row.querySelector("button");
      btn.onclick = async () => {
        btn.disabled = true;
        btn.textContent = t("Getting it…");
        try { show(await take(a, (s) => { if (s.of) btn.textContent = t("Track {0} of {1}…", Math.min(s.of, Math.floor(s.done) + 1), s.of); })); }
        catch (e) { toast(e.message || t("That didn't work. Try again in a moment."), { error: true }); btn.disabled = false; btn.textContent = t("Open"); }
      };
      assignedEl.append(row);
    }
  }

  async function take(item, onStep) {
    const dl = await import("../dlilessons.js");
    const pack = await dl.downloadPack(item);
    return takeAssigned(item, pack, (name) => dl.downloadFile(item, name), { onStep });
  }

  /** Lessons from teachers: a newer version is taken in by itself (the corrected transcripts and passage); study
   *  words go in the Vocab once. */
  async function checkAssigned() {
    roles = await dliRoles();
    if (!alive || !roles.student) return;
    let items = [];
    try { items = await (await import("../dlilessons.js")).myLessons(); } catch { return; }
    assigned = items.filter((a) => !a.language || a.language === language);
    const st = await readState();
    for (const a of assigned) {
      const rec = liveLessons(st).find((r) => r.from && r.from.lesson === a.id);
      if (!rec) continue;
      try {
        let cur = rec;
        if (a.version > rec.from.version) {
          cur = await take(a, () => {});
          toast(t("{0} was updated by your teacher.", a.title));
        }
        if (a.words.length && a.words_at && (!a.words_taken_at || a.words_at > a.words_taken_at) && a.words_at !== cur.from.words_at) {
          const n = await addStudyWords(cur, a.words, a.language || cur.lang);
          await (await import("../dlilessons.js")).tookWords(a.id);
          await saveLesson({ ...cur, from: { ...cur.from, words_at: a.words_at, took: Date.now() / 1000 } });
          if (n) toast(n === 1 ? t("Your teacher gave you 1 study word from {0}. It's in your Vocab.", a.title)
            : t("Your teacher gave you {0} study words from {1}. They're in your Vocab.", n, a.title));
        }
      } catch { /* next time */ }
    }
    paint();
  }

  const redraw = () => { if (!open) paint(); };
  window.addEventListener(EVENT, redraw);
  paint();
  checkAssigned();
  return () => { alive = false; offDrop(); window.removeEventListener(EVENT, redraw); if (open) open(); };
}
