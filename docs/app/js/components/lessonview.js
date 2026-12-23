// One lesson (lesson bundles): its audio tracks, the passage with its questions in place, and answer boxes that keep
// what is typed or ticked. A lesson from a DLI teacher is handed in; a teacher's own lesson can be sent to a class,
// corrected and sent again, and its answers read (lessonteach.js). Shared by every version.

import { api, esc, h, saveFile, toast } from "../app.js";
import { t } from "../i18n.js";
import { icon } from "../icons.js";
import { LESSON_AUDIO_EXT, LESSON_DOC_ACCEPT, isLessonAudio, readLessonFiles } from "../lessonfiles.js";
import { findQuestions } from "../lessonparse.js";
import { fieldsOf, linkFields } from "../pagelayout.js";
import { feature } from "../prototype.js";
import { readyToTranscribe } from "./modeloffer.js";
import { bodyOf, mark, optionLabel, respot, splitItems, tally } from "../lessons.js";
import { addAudioFiles, addTrack, episodeByUid, passageBlocks, removeLesson, saveLesson, savePassage, trackBlob, trackOfEpisode } from "../lessonstore.js";
import { packTranscript } from "../sharetext.js";
import { confirmBox, openModal } from "./modal.js";
import { openQuestionEditor, openPassageEditor } from "./lessonedit.js";
import { openTranscriptEditor } from "./transcripteditor.js";
import { dropZone } from "../filedrop.js";
import { audioBar } from "./lessonbar.js";
import { lessonWords } from "./lessonwords.js";
import { pageView } from "./pagesheet.js";
import { favButton } from "./favbutton.js";
import { tapSwitch } from "./tapswitch.js";
import { episodeLanguage, studyLanguage } from "../languages.js";

const dir = (text) => (/[֐-ࣿ]/.test(text) ? "rtl" : "auto");
const youTubeId = (url) => ((String(url || "").match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || [])[1] || "");

/** Fill `el` with lesson `rec`. `roles`: {teacher: [classes], student}; `back()` returns to the list. Returns a
 *  cleanup function. */
export function lessonView(el, recIn, { roles = { teacher: [] }, back, assigned = [] } = {}) {
  let rec = recIn;
  let blocks = [];
  let passageEp = null;
  let checking = false;
  let alive = true;
  let saveTimer = 0;
  let bar = null; // the audio bar pinned at the top (prototype lesson_links, components/lessonbar.js)
  let words = null; // the page's own words, tappable (prototype lesson_words, components/lessonwords.js)
  let slots = [];   // the texts drawn as words, in the page's order (filled while the body is drawn)
  let pages = null; // the file's own pages, when kept on this device (prototype file_pages, pagestore.js)
  let sheet = null; // the pages as drawn (components/pagesheet.js)
  let spaceEdit = false; // changing the pages' places to answer ("Answer spaces")
  const modeKey = `pv-mode:${rec.id}`;
  let pageMode = (() => { try { return localStorage.getItem(modeKey) !== "text"; } catch { return true; } })();
  // (a folder pick: Chrome-based windows have one, a phone's file picker doesn't)
  const folderPicking = () => "webkitdirectory" in document.createElement("input") && !(window.matchMedia && matchMedia("(pointer: coarse)").matches);
  const own = !rec.from; // made here (not from a teacher): its questions can be changed
  const teacher = own && (roles.teacher || []).length > 0;
  el.innerHTML = "";
  const page = h(`<div class="lsn-view">
    <div class="lsn-bar"><button type="button" class="ghost" data-a="back" title="Back">← <span>My files</span></button><span class="lsn-bar-gap"></span>
      <button type="button" class="ghost icon" data-a="more" title="More" aria-label="More">${icon("more", 20)}</button></div>
    <h2 class="lsn-title"></h2><p class="small muted lsn-meta"></p>
    <section class="lsn-tracks"></section>
    <div class="lsn-sent" hidden></div>
    <div class="lsn-body"><p class="small muted">Loading…</p></div>
    <div class="lsn-foot set-actions"></div>
  </div>`);
  el.append(page);
  const $ = (s) => page.querySelector(s);

  page.querySelector("[data-a=back]").onclick = () => { flush(); back(); };
  page.querySelector("[data-a=more]").onclick = (e) => moreMenu(e.currentTarget);
  // The favourite heart (prototype favourites): a lesson is marked by its passage (or, with none, its first track), the
  // episode the Library's Favourites lists it by and opens it from (pages/library.js lessonOf).
  let favId = null;
  const fav = favButton(() => favId);
  if (fav) {
    page.querySelector("[data-a=more]").before(fav);
    const uid = rec.passage || (rec.tracks[0] && rec.tracks[0].uid) || "";
    episodeByUid(uid).then((ep) => { favId = ep ? ep.id : null; fav.paint(); });
  }

  // ---------------------------------------------------------------- saving answers
  // Kept on the learner's own devices as they go (the synced record). A lesson from a class sends its answers online
  // only when the student presses Hand in: a teacher never sees work in progress. (What is on screen stays the
  // record to save from: a save that finishes late never puts back an older answer.)
  const keep = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { saveTimer = 0; saveLesson(rec).catch((e) => toast(e.message, { error: true })); }, 600);
  };
  function flush() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = 0; saveLesson(rec).catch(() => null); }
  }

  // ---------------------------------------------------------------- the parts
  /** "You know about 85% of this", of the lesson's passage, under its title (prototype know_about). */
  function knowLine() {
    if (!feature("know_about") || !passageEp) return;
    const slot = document.createElement("div");
    slot.className = "know-slot";
    $(".lsn-meta").after(slot);
    import("./knowabout.js").then((m) => m.headLine(slot, passageEp)).catch((e) => console.warn(e));
  }
  function head() {
    $(".lsn-title").textContent = rec.title;
    $(".lsn-title").dir = dir(rec.title);
    const bits = [];
    if (rec.from) bits.push(rec.from.class_name, rec.from.teachers.join(", "), rec.from.due ? t("Due {0}", rec.from.due) : "");
    if (rec.handed) bits.push(t("Handed in {0}", new Date(rec.handed * 1000).toLocaleDateString()));
    $(".lsn-meta").textContent = bits.filter(Boolean).join(" · ");
  }

  async function tracks() {
    const box = $(".lsn-tracks");
    box.innerHTML = "";
    const headRow = h(`<div class="lsn-sec"><h3>Audio</h3></div>`);
    if (own) {
      const add = h(`<label class="btn ghost small">${icon("plus", 16)} <span>Add audio</span><input type="file" multiple hidden accept="${esc(`audio/*,${LESSON_AUDIO_EXT.map((x) => `.${x}`).join(",")}`)}"></label>`);
      const input = add.querySelector("input");
      input.onchange = () => {
        const files = [...input.files];
        input.value = "";
        addAudio(files);
      };
      headRow.append(add);
      // (prototype lesson_links: a whole folder of sound files at once, where the device can pick folders)
      if (feature("lesson_links") && folderPicking()) {
        const folder = h(`<label class="btn ghost small">${icon("folder", 16)} <span>Add a folder</span><input type="file" multiple webkitdirectory hidden></label>`);
        const fin = folder.querySelector("input");
        fin.onchange = () => { const files = [...fin.files]; fin.value = ""; addAudio(files); };
        headRow.append(folder);
      }
    }
    box.append(headRow);
    if (bar) bar.update(rec);
    const missing = feature("lesson_links") ? (rec.spots || []).filter((sp) => !sp.track).length : 0;
    if (missing) {
      const note = h(`<p class="small lsn-missing"></p>`);
      note.textContent = own ? (folderPicking()
        ? t("{0} of {1} sound links in the file have no sound yet. Add the files (several at once, or a folder): each goes to its place by its name.", missing, rec.spots.length)
        : t("{0} of {1} sound links in the file have no sound yet. Add the files (you can pick several at once): each goes to its place by its name.", missing, rec.spots.length))
        : t("{0} of {1} sounds in this lesson haven't arrived yet.", missing, rec.spots.length);
      box.append(note);
    }
    // (a lesson made before files' links to sound files were read, v0.64.0: its file read again finds them; the
    // file itself isn't kept, so it is picked again)
    if (own && feature("lesson_links") && !rec.linked && !(rec.spots || []).length) {
      const again = h(`<div class="lsn-relink"><p class="small muted"></p><label class="btn ghost small">${icon("page", 16)} <span></span><input type="file" hidden accept="${esc(LESSON_DOC_ACCEPT)}"></label></div>`);
      again.querySelector("p").textContent = t("This lesson was made before Tamkeen read a file's links to sound files. If its PDF or Word file has sound buttons, add the file again to find them.");
      again.querySelector("label span").textContent = t("Add the file again to find its sound links");
      const fin = again.querySelector("input");
      fin.onchange = () => { const f = fin.files[0]; fin.value = ""; if (f) relink(f); };
      box.append(again);
    }
    if (!rec.tracks.length) {
      if (!(rec.spots || []).length) box.append(h(`<p class="small muted">No audio in this lesson.</p>`));
      return;
    }
    await trackRows(box);
  }

  /** Add audio files to this lesson as tracks, in file-name order (Add audio, or files dropped on the lesson). */
  async function addAudio(picked) {
    if (feature("lesson_links")) return addMatched(picked);
    const files = [...picked].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    for (const f of files) {
      try {
        toast(t("Adding {0}…", f.name));
        const tr = await addTrack(rec, f, { title: f.name.replace(/\.[^.]+$/, "") });
        rec = await saveLesson({ ...rec, tracks: [...rec.tracks, { uid: tr.uid, title: tr.title, kind: "file" }] });
      } catch (e) { toast(e.message, { error: true }); }
    }
    tracks();
  }

  /** Several sound files (Add audio, a folder, or dropped): each to the sound spot with its name, the rest as general
   *  audio (prototype lesson_links). */
  async function addMatched(picked) {
    const files = [...picked].filter(isLessonAudio);
    if (!files.length) { toast(t("Those aren't sound files."), { error: true }); return; }
    try {
      const out = await addAudioFiles(rec, files, { isAudio: isLessonAudio,
        onStep: (st) => { if (st.done < st.of && Number.isInteger(st.done)) toast(t("Adding {0} of {1}…", st.done + 1, st.of)); } });
      rec = out.rec;
      toast(!out.general ? t("{0} added, each in its place.", out.matched)
        : !out.matched ? t("{0} added to the lesson's audio.", out.general)
        : t("{0} added in their places, {1} to the lesson's audio.", out.matched, out.general));
    } catch (e) { toast(e.message, { error: true }); }
    tracks();
    paintBody();
  }

  /** The lesson's PDF or Word file read again for its links to sound files (a lesson made before they were read): the
   *  spots go where the links are in the lesson as it is now; audio already in the lesson fills them by name. */
  async function relink(file) {
    try {
      toast(t("Reading the file…"));
      const read = await readLessonFiles([file], { links: true });
      if (read.problems.length) throw new Error(t("{0} couldn't be read.", file.name));
      const found = splitItems(findQuestions(read.lines).items);
      const spots = respot(rec, blocks, found);
      rec = await saveLesson({ ...rec, spots, linked: 1 });
      const have = spots.filter((sp) => sp.track).length;
      toast(!spots.length ? t("That file has no links to sound files.")
        : have ? t("{0} sound links found: {1} of them already have their sound in the lesson.", spots.length, have)
        : t("{0} sound links found. Add the sound files: each goes to its place by its name.", spots.length));
    } catch (e) { toast(e.message || t("That didn't work. Try again in a moment."), { error: true }); }
    tracks();
    paintBody();
  }

  /** One file for one sound spot, whatever its name (the spot's own Add button). */
  async function addForSpot(sp, file) {
    try {
      toast(t("Adding {0}…", file.name));
      const tr = await addTrack(rec, file, { title: file.name.replace(/\.[^.]+$/, "") });
      rec = await saveLesson({ ...rec, tracks: [...rec.tracks, { uid: tr.uid, title: tr.title, kind: "file" }],
        spots: rec.spots.map((x) => (x.id === sp.id ? { ...x, track: tr.uid } : x)) });
    } catch (e) { toast(e.message, { error: true }); }
    tracks();
    paintBody();
  }

  /** A sound spot where the file linked to it sits: a play button once its file is here, else "not added yet". */
  function spotEl(sp) {
    const row = h(`<div class="lsn-spot"><span class="lsn-spot-ico">${icon("sound", 18)}</span><span class="lsn-spot-name"></span><span class="lsn-spot-act"></span></div>`);
    row.querySelector(".lsn-spot-name").textContent = sp.name;
    const act = row.querySelector(".lsn-spot-act");
    if (!sp.track) {
      row.classList.add("lsn-spot-missing");
      const note = h(`<span class="small muted"></span>`);
      note.textContent = t("not added yet");
      act.append(note);
      if (own) {
        const add = h(`<label class="btn ghost small">${icon("plus", 14)} <span>Add</span><input type="file" hidden accept="${esc(`audio/*,${LESSON_AUDIO_EXT.map((x) => `.${x}`).join(",")}`)}"></label>`);
        const input = add.querySelector("input");
        input.onchange = () => { const f = input.files[0]; input.value = ""; if (f) addForSpot(sp, f); };
        act.append(add);
      }
      return row;
    }
    const play = h(`<button type="button" class="primary icon small" title="Play" aria-label="Play">${icon("play", 16)}</button>`);
    play.onclick = () => { if (bar) bar.play(sp.track, sp.name); };
    act.append(play);
    return row;
  }

  async function trackRows(box) {
    for (const [n, tr] of rec.tracks.entries()) {
      const row = h(`<div class="lsn-track"><span class="lsn-track-n"></span><span class="lsn-track-text"><strong></strong><span class="small muted"></span></span>
        <span class="lsn-track-acts"></span></div>`);
      row.querySelector(".lsn-track-n").textContent = String(n + 1);
      row.querySelector("strong").textContent = tr.title || t("Track {0}", n + 1);
      box.append(row);
      const ep = await episodeByUid(tr.uid);
      if (!alive) return;
      const note = row.querySelector(".muted");
      const acts = row.querySelector(".lsn-track-acts");
      if (!ep) { note.textContent = t("Not on this device yet: it arrives with the next sync."); continue; }
      const st = ep.status;
      note.textContent = st === "done" ? (rec.from ? t("Transcript checked by your teacher") : t("Transcribed"))
        : st === "queued" ? t("Waiting to be transcribed") : st === "transcribing" || st === "downloading" ? t("Being transcribed…")
        : st === "failed" ? t("Couldn't be transcribed") : t("Not transcribed yet");
      if (rec.from && st === "done" && ep.model && ep.model !== "teacher") note.textContent = t("Transcribed");
      acts.append(h(`<a class="btn primary small" href="#/episode/${esc(ep.id)}">${icon("play", 16)} <span>Play</span></a>`));
      if (st === "done") {
        const fix = h(`<button type="button" class="ghost small">${icon("edit", 16)} <span>Correct the transcript</span></button>`);
        fix.onclick = () => openTranscriptEditor(ep, { onSaved: () => tracks() });
        acts.append(fix);
      } else if (st === "new" || st === "failed") {
        const go = h(`<button type="button" class="ghost small">Transcribe</button>`);
        const send = async () => { await api("/episodes/transcribe", { method: "POST", body: { ids: [ep.id] } }).catch((e) => toast(e.message, { error: true })); tracks(); };
        go.onclick = async () => { if (await readyToTranscribe(send)) send(); }; // (the speech model is offered first when there is none)
        acts.append(go);
      }
      if (own) {
        const drop = h(`<button type="button" class="ghost icon small" title="Take out of the lesson" aria-label="Take out of the lesson">${icon("close", 14)}</button>`);
        drop.onclick = async () => {
          if (!(await confirmBox(t("Take “{0}” out of the lesson?", tr.title), tr.kind === "file" ? t("Its audio file is removed too.") : t("It stays in Content."), { ok: t("Take out"), danger: true }))) return;
          if (tr.kind === "file") await api(`/episodes/${ep.id}`, { method: "DELETE" }).catch(() => null);
          rec = await saveLesson({ ...rec, tracks: rec.tracks.filter((x) => x.uid !== tr.uid) });
          tracks();
        };
        acts.append(drop);
      }
    }
  }

  function questionEl(q, n) {
    const answer = rec.answers[q.id];
    const m = checking ? mark(q, rec.key, answer) : "";
    const wrap = h(`<fieldset class="lsn-q${m ? ` lsn-${m}` : ""}"><legend><span class="lsn-qn"></span> <span class="lsn-qp"></span></legend><div class="lsn-qa"></div></fieldset>`);
    wrap.querySelector(".lsn-qn").textContent = `${q.number || n + 1}.`;
    const prompt = wrap.querySelector(".lsn-qp");
    prompt.textContent = q.prompt;
    slots.push({ el: prompt, text: q.prompt });
    prompt.dir = dir(q.prompt);
    const area = wrap.querySelector(".lsn-qa");
    const name = `lsn-${rec.id}-${q.id}`;
    if (q.kind === "text") {
      const box = q.lines > 1 ? h(`<textarea rows="${Math.min(10, q.lines + 1)}"></textarea>`) : h(`<input type="text">`);
      box.value = typeof answer === "string" ? answer : "";
      box.dir = "auto";
      if (rec.lang) box.lang = rec.lang;
      box.setAttribute("aria-label", t("Your answer"));
      box.placeholder = t("Your answer");
      box.oninput = () => { rec = { ...rec, answers: { ...rec.answers, [q.id]: box.value } }; if (!box.value) delete rec.answers[q.id]; keep(); };
      area.append(box);
      if (checking && typeof rec.key[q.id] === "string") {
        const k = h(`<p class="small lsn-key"></p>`);
        k.textContent = t("Answer: {0}", rec.key[q.id]);
        area.append(k);
      }
    } else {
      const many = q.kind === "multi";
      for (const o of q.options) {
        const on = many ? Array.isArray(answer) && answer.includes(o.id) : answer === o.id;
        const right = checking && rec.key[q.id] !== undefined && [].concat(rec.key[q.id]).includes(o.id);
        const opt = h(`<label class="lsn-opt${right ? " lsn-right-opt" : ""}"><input type="${many ? "checkbox" : "radio"}" name="${esc(name)}" value="${esc(o.id)}"${on ? " checked" : ""}>
          <span class="lsn-ol"></span><span class="lsn-ot"></span></label>`);
        opt.querySelector(".lsn-ol").textContent = optionLabel(o.label);
        opt.querySelector(".lsn-ot").textContent = o.text;
        slots.push({ el: opt.querySelector(".lsn-ot"), text: o.text });
        opt.querySelector(".lsn-ot").dir = dir(o.text);
        opt.querySelector("input").onchange = () => {
          const picked = [...area.querySelectorAll("input:checked")].map((i) => i.value);
          const answers = { ...rec.answers };
          if (!picked.length) delete answers[q.id]; else answers[q.id] = many ? picked : picked[0];
          rec = { ...rec, answers };
          keep();
          if (checking) paintBody();
        };
        area.append(opt);
      }
    }
    if (m) {
      const tag = h(`<p class="small lsn-mark"></p>`);
      tag.textContent = m === "right" ? t("Right") : m === "wrong" ? t("Not right") : rec.from ? t("Your teacher reads this one") : t("Written answers aren't marked.");
      area.append(tag);
    } else if (checking && q.kind !== "text" && rec.key && rec.key[q.id] !== undefined) {
      // (Checking, and not answered yet: the mark's line is there already, unseen, so picking an answer doesn't push
      // the questions under this one down by a line. The owner, 2026-12-01: "Fix all issues like this where things
      // shift when selecting a response".)
      const tag = h(`<p class="small lsn-mark" aria-hidden="true" style="visibility: hidden"></p>`);
      tag.textContent = t("Not right");
      area.append(tag);
    }
    return wrap;
  }

  /** The Page / Text switch (prototype file_pages): the file as its real pages, or as text with its questions. */
  function modeSwitch() {
    const sw = h(`<div class="segmented pv-switch" role="radiogroup" aria-label="Show the file as">
      <button type="button" class="seg-btn" role="radio" data-v="page">Page</button>
      <button type="button" class="seg-btn" role="radio" data-v="text">Text</button></div>`);
    for (const b of sw.querySelectorAll("button")) {
      const on = (b.dataset.v === "page") === pageMode;
      b.classList.toggle("on", on);
      b.setAttribute("aria-checked", String(on));
      b.onclick = () => {
        if ((b.dataset.v === "page") === pageMode) return;
        pageMode = b.dataset.v === "page";
        try { localStorage.setItem(modeKey, pageMode ? "page" : "text"); } catch { /* kept for now only */ }
        paintBody();
      };
    }
    return sw;
  }

  /** The file as its pages, with their lines as the page's words. "Answer spaces" (the owner's 7A, next to the switch:
   *  22A) changes the places to answer: + Add an answer space, and Done to go back to answering. */
  function paintPages(body) {
    let onPage = {}; // (the answers as the pages show them: set below, and kept up to date by the page view)
    const row = h(`<div class="lsn-sec lsn-words-sec pv-row"><span></span></div>`);
    if (spaceEdit) {
      const add = h(`<button type="button" class="btn ghost small">${icon("plus", 16)} <span>Add an answer space</span></button>`);
      const done = h(`<button type="button" class="btn small">Done</button>`);
      add.onclick = () => { if (sheet) sheet.add(); };
      done.onclick = () => { spaceEdit = false; paintBody(); };
      row.firstElementChild.replaceWith(add);
      row.append(done);
    } else {
      row.firstElementChild.replaceWith(modeSwitch());
      const ed = h(`<button type="button" class="btn ghost small">${icon("edit", 16)} <span>Answer spaces</span></button>`);
      ed.onclick = () => { spaceEdit = true; paintBody(); };
      row.append(ed);
      // The owner's 8B: the pages with the answers written in, as a PDF made on this device, to print or to send
      // (the computer: a save dialog; the phones: the share sheet; the web app: a download). Nothing is sent anywhere.
      const pr = h(`<button type="button" class="btn ghost small">${icon("print", 16)} <span>Print or save as PDF</span></button>`);
      pr.onclick = async () => {
        const label = pr.querySelector("span");
        const was = label.textContent;
        pr.disabled = true;
        try {
          const { printPages } = await import("../pageprint.js");
          const blob = await printPages(pages, { answers: onPage, edits: (rec.sheet && rec.sheet.f) || {},
            onStep: (i, n) => { label.textContent = t("Making page {0} of {1}…", i, n); } });
          await saveFile(blob, `${String(rec.title || "Lesson").replace(/[/:*?"<>|]+/g, " ").trim() || "Lesson"}.pdf`);
        } catch {
          toast(t("The PDF couldn't be made."), { error: true });
        } finally {
          label.textContent = was;
          pr.disabled = false;
        }
      };
      row.append(pr);
      const sw = tapSwitch();
      if (sw) row.append(sw);
    }
    body.append(row);
    const placed = (rec.sheet && rec.sheet.f) || {};
    if (!spaceEdit && rec.questions.length && !pages.some((pg) => fieldsOf(pg, placed).length)) { // (a sheet answered on its pages needs no note)
      const note = h(`<p class="small muted pv-note"></p>`);
      note.textContent = rec.questions.length === 1 ? t("Answer its question in Text.") : t("Answer its {0} questions in Text.", rec.questions.length);
      body.append(note);
    }
    const host = h(`<div class="pv-host"></div>`);
    body.append(host);
    // The owner's 17B: a place on the page that belongs to one of the lesson's questions (pagelayout.js linkFields)
    // shows and changes that question's answer, the same one the Text view has. On a class lesson too (27A): its pages
    // came with it from the teacher (pagepack.js), and Hand in sends the answers written on them.
    const links = linkFields(pages, rec.questions, placed);
    const qOf = new Map(rec.questions.map((q) => [q.id, q]));
    const shown = (l) => {
      const a = rec.answers[l.qid];
      if (l.opt === undefined) return typeof a === "string" ? a : "";
      return (Array.isArray(a) ? a.includes(l.opt) : a === l.opt) ? "x" : "";
    };
    // (answers typed on the page before it was linked: moved to their question when it has none yet)
    const pageA = { ...((rec.sheet && rec.sheet.a) || {}) };
    let moved = false;
    for (const [id, l] of links) {
      if (!pageA[id]) continue;
      const q = qOf.get(l.qid);
      if (rec.answers[q.id] === undefined) {
        const v = l.opt === undefined ? pageA[id] : q.kind === "multi" ? [l.opt] : l.opt;
        rec = { ...rec, answers: { ...rec.answers, [q.id]: v } };
      } else if (shown(l) !== pageA[id]) continue;
      delete pageA[id];
      moved = true;
    }
    if (moved) { rec = { ...rec, sheet: { ...(rec.sheet || {}), a: pageA } }; keep(); }
    onPage = { ...pageA };
    for (const [id, l] of links) onPage[id] = shown(l);
    sheet = pageView(host, pages, { lang: rec.lang || "", answers: onPage,
      onAnswer: (id, text) => {
        const l = links.get(id);
        if (l) {
          const q = qOf.get(l.qid);
          const answers = { ...rec.answers };
          if (l.opt === undefined) { if (text) answers[q.id] = text; else delete answers[q.id]; }
          else if (q.kind === "multi") {
            const on = new Set([].concat(answers[q.id] || []));
            if (text) on.add(l.opt); else on.delete(l.opt);
            const list = q.options.map((o) => o.id).filter((o) => on.has(o));
            if (list.length) answers[q.id] = list; else delete answers[q.id];
          } else if (text) answers[q.id] = l.opt;
          else if (answers[q.id] === l.opt) delete answers[q.id];
          rec = { ...rec, answers };
          keep();
          if (l.opt !== undefined && sheet) for (const [fid, m] of links) if (m.qid === q.id && fid !== id) sheet.set(fid, shown(m));
          return;
        }
        const a = { ...((rec.sheet && rec.sheet.a) || {}) };
        if (text) a[id] = text; else delete a[id];
        rec = { ...rec, sheet: { ...(rec.sheet || {}), a } };
        keep(); // (saved on this device and synced like the lesson's other answers; never sent to anyone)
      },
      // (the places to answer on a page changed by hand: kept with the answers, so they come back the same)
      fields: placed,
      onFields: (n, list) => {
        rec = { ...rec, sheet: { ...(rec.sheet || {}), f: { ...((rec.sheet && rec.sheet.f) || {}), [n]: list } } };
        keep();
      } });
    if (spaceEdit) sheet.edit(true);
    slots = sheet.slots;
    if (words) Promise.resolve(words.paint(slots)).then(() => { if (sheet) sheet.fit(); });
    else sheet.fit();
    foot();
  }

  function paintBody() {
    const body = $(".lsn-body");
    if (sheet) { sheet.close(); sheet = null; }
    body.innerHTML = "";
    slots = [];
    if (pages && pageMode) { paintPages(body); return; }
    if (words && (blocks.length || rec.questions.length)) {
      // (prototype lesson_words: the words are tappable right here, so no separate reader; the Tap words switch sits
      // where its button was)
      const row = h(`<div class="lsn-sec lsn-words-sec">${blocks.length ? "<h3>Passage</h3>" : "<span></span>"}</div>`);
      if (pages) row.firstElementChild.replaceWith(modeSwitch());
      const sw = tapSwitch();
      if (sw) row.append(sw);
      body.append(row);
    } else if (blocks.length && passageEp) {
      const read = h(`<div class="lsn-sec"><h3>Passage</h3><a class="btn ghost small" href="#/episode/${esc(passageEp.id)}">${icon("book", 16)} <span>Read with word help</span></a></div>`);
      body.append(read);
    }
    let n = 0;
    for (const it of bodyOf(blocks, rec.questions, feature("lesson_links") ? rec.spots || [] : [])) {
      if (it.type === "spot") { body.append(spotEl(it.spot)); continue; }
      if (it.type === "block") {
        const kind = String(it.block.kind || "p").split("|")[0];
        const tag = /^h[1-3]$/.test(kind) ? (kind === "h1" ? "h3" : "h4") : kind === "li" ? "p" : kind === "q" ? "blockquote" : "p";
        const p = document.createElement(tag);
        p.className = `lsn-p${kind === "li" ? " lsn-li" : ""}`;
        p.textContent = it.block.text;
        p.dir = dir(it.block.text);
        slots.push({ el: p, text: it.block.text });
        // (the lesson's language on its own text only, not on an English instruction: its font and line height follow)
        if (rec.lang && /[^\u0000-\u024f\u2000-\u206f]/u.test(it.block.text)) p.lang = rec.lang;
        body.append(p);
      } else body.append(questionEl(it.q, n++));
    }
    if (!rec.questions.length && !blocks.length) body.append(h(`<p class="small muted">This lesson has no text. Add questions with Edit questions.</p>`));
    if (words) words.paint(slots);
    foot();
  }

  function foot() {
    const f = $(".lsn-foot");
    f.innerHTML = "";
    if (rec.from && rec.questions.length) {
      const hand = h(`<button type="button" class="primary"></button>`);
      hand.textContent = rec.handed ? t("Hand in again") : t("Hand in");
      hand.onclick = handIn;
      f.append(hand);
    }
    if (own && rec.questions.some((q) => rec.key[q.id] !== undefined)) {
      const chk = h(`<button type="button"></button>`);
      chk.textContent = checking ? t("Hide the answers") : t("Check my answers");
      chk.onclick = () => {
        checking = !checking;
        paintBody();
        if (checking) {
          const s = tally(rec.questions, rec.key, rec.answers);
          toast(t("{0} right, {1} not right, {2} not answered yet.", s.right, s.wrong, s.blank));
        }
      };
      f.append(chk);
    }
    if (own) {
      const edit = h(`<button type="button">${icon("edit", 16)} <span>Edit questions</span></button>`);
      edit.onclick = () => openQuestionEditor(rec, blocks, { onSave: async (questions, key) => { rec = await saveLesson({ ...rec, questions, key }); paintBody(); paintSent(); } });
      f.append(edit);
    }
    if (teacher) {
      const send = h(`<button type="button">${icon("send", 16)} <span>Send to a class</span></button>`);
      send.onclick = () => chooseClass();
      f.append(send);
    }
  }

  async function handIn() {
    const left = rec.questions.length - Object.keys(rec.answers).length;
    if (!(await confirmBox(t("Hand in {0}?", rec.title), left > 0 ? t("{0} questions have no answer yet. Your teacher sees what you hand in.", left)
      : t("Your teacher sees your answers. You can still change them and hand in again."), { ok: t("Hand in") }))) return;
    try {
      await (await import("../dlilessons.js")).saveWork(rec.from.lesson, rec.answers, true);
      rec = await saveLesson({ ...rec, handed: Date.now() / 1000 });
      head(); foot();
      toast(t("Handed in."));
    } catch (e) { toast(e.message, { error: true }); }
  }

  // ---------------------------------------------------------------- a teacher sends it
  function paintSent() {
    const box = $(".lsn-sent");
    box.innerHTML = "";
    box.hidden = !teacher || !rec.sent.length;
    if (box.hidden) return;
    box.append(h(`<h3>Sent to</h3>`));
    for (const s of rec.sent) {
      const row = h(`<div class="lsn-sent-row"><span><strong></strong> <span class="small muted"></span></span><span class="lsn-sent-acts">
        <button type="button" class="primary small" data-a="answers">See answers</button>
        <button type="button" class="small" data-a="again">Send the corrected copy</button>
        <button type="button" class="ghost danger small" data-a="back">Take back</button></span></div>`);
      row.querySelector("strong").textContent = s.class_name;
      row.querySelector(".muted").textContent = t("Version {0}", s.version);
      row.onclick = async (e) => {
        const a = e.target.closest("button") && e.target.closest("button").dataset.a;
        if (a === "answers") (await import("./lessonteach.js")).openLessonReport(s.lesson, { rec, blocks });
        else if (a === "again") sendTo({ id: s.cls, name: s.class_name }, s);
        else if (a === "back") {
          if (!(await confirmBox(t("Take {0} back from {1}?", rec.title, s.class_name), t("It disappears for the students, with their answers. Your copy stays here."), { ok: t("Take back"), danger: true }))) return;
          try {
            await (await import("../dlilessons.js")).removeSent(s.cls, s.lesson);
            rec = await saveLesson({ ...rec, sent: rec.sent.filter((x) => x.lesson !== s.lesson) });
            paintSent();
          } catch (err) { toast(err.message, { error: true }); }
        }
      };
      box.append(row);
    }
  }

  function chooseClass() {
    const classes = (roles.teacher || []).filter((c) => !rec.sent.some((s) => s.cls === c.id));
    if (!classes.length) { toast(t("It's been sent to all your classes. To send a changed copy, use Send the corrected copy.")); return; }
    const box = openModal({ title: t("Send to a class") });
    box.body.append(h(`<p class="small muted">The students get the passage, its audio with the transcripts as you corrected them, and the questions. The answer key stays with you.</p>`));
    for (const c of classes) {
      const b = h(`<button type="button" class="lsn-class"></button>`);
      b.textContent = c.name;
      b.onclick = () => { box.close(); sendTo(c, null); };
      box.body.append(b);
    }
  }

  async function sendTo(klass, before) {
    const box = openModal({ title: t("Sending to {0}", klass.name), canClose: false });
    const say = h(`<p class="lsn-step"></p>`);
    const bar = h(`<div class="progress"><i style="width:0%"></i></div>`);
    box.body.append(say, bar);
    try {
      say.textContent = t("Getting the tracks ready…");
      const parts = [];
      for (const [n, tr] of rec.tracks.entries()) {
        const ep = await episodeByUid(tr.uid);
        if (!ep) throw new Error(t("“{0}” isn't on this device yet. Wait for the sync, then send again.", tr.title));
        const tx = ep.status === "done" ? packTranscript(await api(`/episodes/${ep.id}/transcript`)) : null;
        const kind = trackOfEpisode(ep).kind;
        const part = { title: tr.title || ep.title, kind: kind === "episode" ? "file" : kind, segments: tx && tx.segments ? tx.segments : null, mime: ep.audio_type || "" };
        if (part.kind === "file") {
          const kept = before && before.tracks[n] === tr.uid;
          if (!kept) part.blob = await trackBlob(ep);
        } else if (part.kind === "youtube") part.youtube = { id: youTubeId(ep.audio_url), title: ep.title, channel: ep.description || "" };
        else part.podcast = { feed_url: ep.feed_url, guid: ep.guid, audio_url: ep.audio_url, title: ep.title, image: ep.image || "" };
        parts.push(part);
      }
      const dl = await import("../dlilessons.js");
      const { trackFileName } = await import("../lessons.js");
      const keepNames = parts.map((p, n) => (p.kind === "file" && !p.blob ? trackFileName(n + 1, "", p.mime) : "")).filter(Boolean);
      // (the lesson's pages go with it, with the places to answer as they stand here: the owner's 27A)
      let sheets = [];
      if (feature("file_pages")) {
        const kept = await import("../pagestore.js").then((m) => m.readPages(rec.id)).catch(() => null);
        if (kept) sheets = await (await import("../pagepack.js")).packPages(kept, (rec.sheet && rec.sheet.f) || {});
      }
      const out = await dl.sendLesson({ classId: klass.id, rec, blocks, tracks: parts, existing: before ? before.lesson : null, keepFiles: keepNames, pages: sheets,
        onStep: (s) => { say.textContent = s.done < s.of ? t("Uploading {0}…", s.name || "") : t("Done."); bar.firstElementChild.style.width = `${Math.round(100 * s.done / Math.max(1, s.of))}%`; } });
      const entry = { lesson: out.lesson, cls: klass.id, class_name: klass.name, version: out.version, at: Date.now() / 1000, tracks: rec.tracks.map((x) => x.uid) };
      rec = await saveLesson({ ...rec, sent: [...rec.sent.filter((x) => x.lesson !== out.lesson), entry] });
      box.close();
      toast(before ? t("The corrected copy is on its way to {0}.", klass.name) : t("Sent to {0}.", klass.name));
      paintSent();
    } catch (e) {
      box.close();
      toast(e.message || t("That didn't work. Try again in a moment."), { error: true });
    }
  }

  // ---------------------------------------------------------------- the ⋯ menu
  function moreMenu(anchor) {
    const box = openModal({ title: rec.title });
    const items = [];
    if (own) items.push(["rename", t("Rename")], ["text", t("Correct the passage's text")]);
    if (own) items.push(["ai", t("Find the questions with my AI")]);
    items.push(["remove", t("Remove the lesson")]);
    for (const [a, label] of items) {
      const b = h(`<button type="button" class="lsn-menu-item${a === "remove" ? " danger" : ""}"></button>`);
      b.textContent = label;
      b.onclick = async () => {
        box.close();
        if (a === "rename") {
          const { askName } = await import("./modal.js");
          const name = (await askName(t("Rename the lesson"), t("Title"), { value: rec.title, ok: t("Save") })).trim();
          if (name && name !== rec.title) { rec = await saveLesson({ ...rec, title: name }); await savePassage(rec, blocks); head(); }
        } else if (a === "text") {
          openPassageEditor(rec, blocks, { onSave: async (next) => { await savePassage(rec, next); blocks = next; paintBody(); } });
        } else if (a === "ai") {
          aiQuestions();
        } else if (a === "remove") {
          if (!(await confirmBox(t("Remove {0}?", rec.title), rec.from ? t("It's removed from this device and your others. Your teacher keeps what you handed in.")
            : t("Its passage, questions, answers and own audio files are removed from this device and your others."), { ok: t("Remove"), danger: true }))) return;
          await removeLesson(rec);
          back();
        }
      };
      box.body.append(b);
    }
    void anchor;
  }

  async function aiQuestions() {
    const { lessonPrompt, readLessonAnswer } = await import("../lessonai.js");
    const { askAi } = await import("../define-service.js");
    const { LANGUAGES } = await import("../languages.js");
    const study = (LANGUAGES[rec.lang] && (LANGUAGES[rec.lang].english || LANGUAGES[rec.lang].name)) || "the lesson's language";
    const text = bodyOf(blocks, rec.questions).map((it) => (it.type === "block" ? it.block.text
      : [`${it.q.number || ""} ${it.q.prompt}`.trim(), ...it.q.options.map((o) => `${optionLabel(o.label)} ${o.text}`.trim())].join("\n"))).join("\n\n");
    if (!(await confirmBox(t("Find the questions with your AI?"), t("The lesson's text goes to your AI provider only, to be read, and isn't kept. What it finds replaces the questions; you can check them after."), { ok: t("Find them") }))) return;
    toast(t("Asking your AI…"));
    try {
      const got = readLessonAnswer(await askAi(lessonPrompt(text, { study })));
      if (!got.items.some((x) => x.type === "q")) { toast(t("Your AI found no questions in it."), { error: true }); return; }
      const { splitItems } = await import("../lessons.js");
      const split = splitItems(got.items);
      await savePassage(rec, split.blocks);
      blocks = split.blocks;
      rec = await saveLesson({ ...rec, questions: split.questions, key: got.key, answers: {} });
      paintBody();
      toast(t("{0} questions found. Check them with Edit questions.", split.questions.length));
    } catch (e) { toast(e.message, { error: true }); }
  }

  // ---------------------------------------------------------------- start
  head();
  if (feature("lesson_links")) { bar = audioBar(rec); $(".lsn-meta").after(bar.el); }
  if (feature("lesson_words")) {
    page.classList.add("lsn-words");
    words = lessonWords(page, $(".lsn-body"), {
      lang: () => rec.lang || (passageEp && passageEp.language ? episodeLanguage(passageEp) : "") || studyLanguage(),
      title: () => rec.title,
      episodeId: () => (passageEp ? passageEp.id : ""),
    });
  }
  tracks();
  paintSent();
  const pagesKept = feature("file_pages") && words ? import("../pagestore.js").then((m) => m.readPages(rec.id)).catch(() => null) : Promise.resolve(null);
  Promise.all([passageBlocks(rec), pagesKept]).then(([p, kept]) => { if (!alive) return; blocks = p.blocks; passageEp = p.episode; pages = kept; paintBody(); knowLine(); })
    .catch(() => { if (alive) paintBody(); });
  void assigned;
  // Audio files dropped on a lesson made here (prototype drag_drop, filedrop.js): the same as its Add audio.
  const offDrop = own ? dropZone(page, {
    label: "Drop to add audio to this lesson",
    hint: "MP3, M4A, WAV, OGG… Each file becomes a track.",
    accept: `audio/*,${LESSON_AUDIO_EXT.map((x) => `.${x}`).join(",")}`,
    wrongKind: "That isn't an audio file. Drop audio files here, such as MP3s.",
    onFiles: (files) => addAudio(files),
    say: toast,
  }) : () => {};
  return () => { alive = false; offDrop(); if (bar) bar.destroy(); if (words) words.close(); if (sheet) sheet.close(); flush(); };
}
