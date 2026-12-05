// The teacher's classroom editor in the Class tab (prototype "class_start"; supabase/v24-dli-class-content.sql; the
// owner's Class answers 14 and 34 A, 35 A, 2 A, 12, 15 A, 16 A, 40 B). One screen, two sides:
//   left   the class's items (any teacher of the class sees drafts too, 15 A), and adding: from my library, a
//          link (YouTube or a web page; its transcript is started on this device at once, 35 A), a new word list
//   right  the open item: its stage and the buttons that move it on (draft -> "Show to students" -> "Open for
//          review", which is final, 2 A; a word list has no test stage: "Share with the class", 12), its transcript
//          (tap a line to fix it), its words (tap one to mark it important, give it a meaning or a note), the word
//          list attached to it as a glossary (40 B), and for a shared word list "Use for class battles" (16 A).
// On a phone the two sides stack: the list, then the open item.
// The words' file is the packed transcript (sharetext.js); students' blank boxes come from its shape (classwords.js).

import { api, h, toast } from "../app.js";
import { t } from "../i18n.js";
import { icon } from "../icons.js";
import * as cls from "../dliclass.js";
import { gunzipText, gzipText, unpackTranscript, MAX_FILE_BYTES } from "../sharetext.js";
import { cleanNotes, noteKey } from "../classnotes.js";
import { BATTLE_MIN_WORDS, battleWords, driveFileIdOk, folderNotes, folderWords, lineWords, ownRecording, recordingIcon, shapeOf } from "../classwords.js";
import { MEDIA_KINDS, acceptMediaInfo, classPayload, mediaFromEpisode, mineOf, normalizeMedia, rememberMine } from "./sendmedia.js";
import { askName, confirmBox, openModal } from "./modal.js";

const READING = ["page", "book", "text"];
const KIND_ICON = { youtube: "video", podcast: "podcast", reel: "reel", words: "list" };
const STAGE_NAME = { draft: "Draft", viewable: "Students can view", review: "Open for review" };

/** What a teacher pasted, as a classroom item: a YouTube video or a web page; null when it isn't a link. */
export function itemFromLink(raw) {
  const s = String(raw || "").trim();
  if (!/^https?:\/\/[^\s<>"']+$/i.test(s) || s.length > 600) return null;
  const yt = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(s);
  if (yt) return { kind: "youtube", url: `https://www.youtube.com/watch?v=${yt[1]}`, title: t("YouTube video") };
  let host = "";
  try { host = new URL(s).hostname.replace(/^www\./, ""); } catch { return null; }
  return { kind: "page", url: s, title: host };
}

/** A line fixed by hand keeps its time; its words share the line's time evenly (the old timings no longer fit). */
export function fixLine(seg, text) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  const start = Number(seg.start) || 0, end = Math.max(start, Number(seg.end) || start);
  const step = words.length ? (end - start) / words.length : 0;
  return { ...seg, text: words.join(" "), words: words.map((w, i) => [Math.round((start + i * step) * 1000) / 1000, Math.round((start + (i + 1) * step) * 1000) / 1000, w]) };
}

export function classEditor(el, c, { changed = null } = {}) {
  let alive = true;
  let data = null;
  let open = null; // the open item's id
  el.innerHTML = "";
  const page = h(`<div class="ced"><div class="ced-side ced-left">
      <div class="ced-drop" tabindex="0"><p><strong>Drop a link here</strong></p><p class="small muted">A YouTube video or a web page. Its transcript starts on this device straight away.</p>
        <input type="url" class="ced-link" placeholder="Paste a link…" autocomplete="off" aria-label="Paste a link"></div>
      <div class="ced-adds"><button type="button" class="ced-lib">${icon("library", 18)} <span>From my library</span></button>
        <button type="button" class="ced-words">${icon("list", 18)} <span>New word list</span></button></div>
      <div class="ced-list"><p class="small muted">Loading…</p></div></div>
    <div class="ced-side ced-right"><p class="muted ced-pick">Pick something on the left to mark it up and share it.</p></div></div>`);
  el.append(page);
  const listEl = page.querySelector(".ced-list");
  const right = page.querySelector(".ced-right");

  async function load(keep = open) {
    try { data = await cls.classroom(c.id); } catch (e) {
      if (!alive) return;
      listEl.innerHTML = "";
      listEl.append(Object.assign(h(`<p class="small muted"></p>`), { textContent: e.message }));
      return;
    }
    if (!alive) return;
    paintList();
    if (keep && data.items.some((x) => x.id === keep)) show(keep); else { open = null; right.innerHTML = ""; right.append(h(`<p class="muted ced-pick">Pick something on the left to mark it up and share it.</p>`)); }
    if (changed) changed(data);
  }

  function paintList() {
    listEl.innerHTML = "";
    if (!data.items.length) { listEl.append(h(`<p class="small muted">Nothing here yet. Drop a link above, or add from your library.</p>`)); return; }
    for (const p of data.items) {
      const row = h(`<button type="button" class="ced-row"><span class="ced-ico">${icon(recordingIcon(p.item) || KIND_ICON[p.item.kind] || "book", 20)}</span>
        <span class="ced-row-text"><strong translate="no"></strong><span class="ced-chip"></span></span></button>`);
      row.querySelector("strong").textContent = p.item.title;
      const chip = row.querySelector(".ced-chip");
      chip.textContent = p.item.kind === "words" && p.stage === "review" ? t("Shared") : t(STAGE_NAME[p.stage]);
      chip.classList.add(`on-${p.stage}`);
      if (data.battle === p.id) chip.textContent += ` · ${t("class battles")}`;
      row.classList.toggle("on", p.id === open);
      row.onclick = () => { show(p.id); if (window.matchMedia("(max-width: 899px)").matches) right.scrollIntoView({ behavior: "smooth", block: "start" }); };
      listEl.append(row);
    }
  }

  // ---------- adding
  const addLink = async (raw) => {
    const item = itemFromLink(raw);
    if (!item) { toast(t("That isn't a link to a YouTube video or a web page."), { error: true }); return; }
    const media = normalizeMedia(item);
    if (!media) { toast(t("That link can't be shared with a class."), { error: true }); return; }
    try {
      const r = await acceptMediaInfo(media, media); // (my own copy, where the transcript is made: 35 A)
      const ep = r.episode && r.episode.id;
      const title = (r.episode && r.episode.title) || media.title;
      if (ep && media.kind === "youtube") { try { await api("/episodes/transcribe", { method: "POST", body: { ids: [ep] } }); } catch { /* "Get its transcript" can start it later */ } }
      let pay = null;
      if (ep) { try { pay = await classPayload({ ...media, title, episode_id: ep }); } catch { pay = null; } }
      const made = await cls.roomAdd(c.id, pay ? pay.item : { ...media, title, episode_id: undefined }, { file: pay && pay.file, notes: [], stage: "draft" });
      if (made.id && ep) rememberMine(made.id, ep);
      if (made.id && pay && pay.file) await sendShape(made.id, pay.file);
      toast(made.withWords ? t("Added as a draft, with its words.") : t("Added as a draft. Its transcript is being made on this device: open it here and press “Get its transcript” when it's done."));
      load(made.id);
    } catch (e) { toast(e.message, { error: true }); }
  };
  const linkInput = page.querySelector(".ced-link");
  linkInput.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); const v = linkInput.value; linkInput.value = ""; addLink(v); } };
  const drop = page.querySelector(".ced-drop");
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("over"); };
  drop.ondragleave = () => drop.classList.remove("over");
  drop.ondrop = (e) => {
    e.preventDefault();
    drop.classList.remove("over");
    const text = e.dataTransfer.getData("text/uri-list") || e.dataTransfer.getData("text/plain");
    if (text) { addLink(text.split(/\s+/)[0]); return; }
    if (e.dataTransfer.files && e.dataTransfer.files.length) toast(t("Add your own files in Content first (Library → +), then add them here with “From my library”."), { error: true });
  };
  page.querySelector(".ced-lib").onclick = () => pickFromLibrary();
  page.querySelector(".ced-words").onclick = async () => {
    const name = (await askName(t("Name the word list"), t("Word list name"), { ok: t("Make the word list") })).slice(0, 120);
    if (!name) return;
    try { const made = await cls.roomAdd(c.id, { kind: "words", title: name }, { notes: [], stage: "draft" }); load(made.id); } catch (e) { toast(e.message, { error: true }); }
  };

  async function pickFromLibrary() {
    const box = openModal({ title: t("Add from my library"), wide: true });
    const view = h(`<div class="ced-pickbox"><p class="small muted">It goes in as a draft with its transcript as it is now. Only you and the class's other teachers see a draft.</p>
      <input type="search" placeholder="Search your library…" autocomplete="off"><div class="ced-picklist"><p class="small muted">Loading…</p></div></div>`);
    box.body.append(view);
    const list = view.querySelector(".ced-picklist");
    let turn = 0;
    const paint = async () => {
      const mine = ++turn;
      const q = view.querySelector("input").value.trim();
      let items = [];
      try { items = (await api(`/episodes?${new URLSearchParams({ limit: 120, ...(q ? { q } : {}) })}`)).items || []; } catch (e) { list.textContent = e.message; return; }
      if (mine !== turn) return;
      const shown = items.map((ep) => ({ ep, media: mediaFromEpisode(ep) })).filter((x) => x.media && (x.media.kind !== "text" || x.media.ready));
      list.innerHTML = "";
      if (!shown.length) { list.append(h(`<p class="small muted">Nothing found.</p>`)); return; }
      for (const x of shown) {
        const line = h(`<div class="ced-pickrow"><span translate="no"></span><button type="button">Add</button></div>`);
        line.firstChild.textContent = x.media.title;
        const b = line.querySelector("button");
        b.onclick = async () => {
          b.disabled = true;
          try {
            const pay = await classPayload(x.media);
            if (ownRecording(x.ep)) {
              // My own audio or video file: a copy goes to the class through my Google Drive (44 A via Drive, 45 A,
              // 46 A; app/classmedia.py, mobile/src/js/classmedia.js). The item keeps only the copy's Drive id.
              let shared = null;
              try { shared = await api("/class/media", { method: "POST", body: { episode_id: x.ep.id } }); } catch (e) {
                toast(t("Added without its recording: {0}", e.message), { error: true, timeout: 8000 });
              }
              if (shared && shared.needs_permission) {
                toast(t("Allow Tamkeen to share files in the browser window that opened, then press Add again."), { timeout: 8000 });
                b.disabled = false;
                return;
              }
              // (kind "recording": students play it from there, 47 A, and like other audio its transcript waits for review)
              if (shared && driveFileIdOk(shared.drive)) pay.item = { ...pay.item, kind: "recording", drive: shared.drive, mime: String(shared.mime || "") };
            }
            const made = await cls.roomAdd(c.id, pay.item, { file: pay.file, notes: pay.notes, stage: "draft" });
            if (made.id && pay.episodeId) rememberMine(made.id, pay.episodeId);
            if (made.id && pay.file) await sendShape(made.id, pay.file);
            b.textContent = t("Added");
            load(made.id);
          } catch (e) { toast(e.message, { error: true }); b.disabled = false; }
        };
        list.append(line);
      }
    };
    let wait = 0;
    view.querySelector("input").oninput = () => { clearTimeout(wait); wait = setTimeout(paint, 250); };
    paint();
  }

  /** An audio or video item's shape (line lengths, no words) for students' blank word boxes (19 B). */
  async function sendShape(postId, file) {
    try {
      const words = unpackTranscript(await gunzipText(file));
      if (words && words.segments) await cls.roomShape(postId, shapeOf(words.segments));
    } catch { /* no boxes until it is saved again */ }
  }

  // ---------- the open item
  async function show(id) {
    open = id;
    paintList();
    const p = data.items.find((x) => x.id === id);
    right.innerHTML = "";
    const head = h(`<div class="ced-head"><div class="ced-title"><h3 translate="no"></h3><span class="small muted"></span></div><div class="ced-stage"></div></div>`);
    head.querySelector("h3").textContent = p.item.title;
    head.querySelector(".muted").textContent = p.item.kind === "words" ? t("Word list") : p.item.kind === "recording" ? t("Recording") : t(MEDIA_KINDS[p.item.kind] || "");
    right.append(head);
    stageButtons(head.querySelector(".ced-stage"), p);
    if (p.item.kind === "words") { wordListEditor(p); return; }
    attachRow(p);
    const words = h(`<div class="ced-words-area"><p class="small muted">Loading its words…</p></div>`);
    right.append(words);
    let text = null;
    try { const f = p.path ? await cls.postFile(p.path) : null; text = f ? unpackTranscript(await gunzipText(f)) : null; } catch { text = null; }
    if (!alive || open !== id) return;
    words.innerHTML = "";
    if (!text) { noWordsYet(words, p); } else transcriptEditor(words, p, text);
    const end = h(`<div class="set-actions ced-end"><button type="button" class="ghost danger">Remove from the class</button></div>`);
    end.querySelector("button").onclick = () => removeItem(p);
    right.append(end);
  }

  function stageButtons(el, p) {
    const chip = h(`<span class="ced-chip"></span>`);
    chip.textContent = p.item.kind === "words" && p.stage === "review" ? t("Shared") : t(STAGE_NAME[p.stage]);
    chip.classList.add(`on-${p.stage}`);
    el.append(chip);
    const move = async (stage, b) => {
      b.disabled = true;
      try {
        if (stage !== "draft" && p.item.kind !== "words" && !p.shape.length && p.path) { const f = await cls.postFile(p.path); if (f) await sendShape(p.id, f); }
        await cls.roomStage(p.id, stage);
        load(p.id);
      } catch (e) { toast(e.message, { error: true }); b.disabled = false; }
    };
    const add = (label, stage, { primary = false, ask = null } = {}) => {
      const b = h(`<button type="button"></button>`);
      if (primary) b.className = "primary";
      b.textContent = label;
      b.onclick = async () => { if (ask && !(await ask())) return; move(stage, b); };
      el.append(b);
    };
    if (p.item.kind === "words") {
      if (p.stage !== "review") add(t("Share with the class"), "review", { primary: true, ask: () => confirmBox(t("Share “{0}” with the class?", p.item.title), t("Students see its words and meanings and can add them to their cards. Once shared it stays shared; to take it away, remove it."), { ok: t("Share") }) });
      return;
    }
    if (p.stage === "draft") add(t("Show to students"), "viewable", { primary: true });
    if (p.stage === "viewable") {
      add(t("Open for review"), "review", { primary: true, ask: () => confirmBox(t("Open “{0}” for review?", p.item.title),
        t("Students then see its transcript, your notes and the meanings of the words they saved. This can't be undone: to take it away, remove it."), { ok: t("Open for review") }) });
      add(t("Back to draft"), "draft");
    }
  }

  /** "Attach word list" (14, 40 B): a word list of the class shown above this item as its glossary. */
  function attachRow(p) {
    const lists = data.items.filter((x) => x.item.kind === "words");
    const row = h(`<label class="ced-attach"><span>Word list on top</span><select></select></label>`);
    const sel = row.querySelector("select");
    for (const [id, name] of [["", t("None")], ...lists.map((x) => [x.id, x.stage === "review" ? x.item.title : t("{0} (not shared yet)", x.item.title)])]) {
      const o = document.createElement("option"); o.value = id; o.textContent = name; sel.append(o);
    }
    sel.value = p.item.glossary || "";
    sel.disabled = !lists.length;
    sel.title = lists.length ? "" : t("Make a word list first (New word list, on the left).");
    sel.onchange = async () => {
      const item = { ...p.item };
      if (sel.value) item.glossary = sel.value; else delete item.glossary;
      try { await cls.roomUpdate(c.id, p.id, { item }); p.item = item; toast(sel.value ? t("Attached. Students see that list above it once both are shared.") : t("No word list on top now.")); } catch (e) { toast(e.message, { error: true }); }
    };
    right.append(row);
  }

  /** An item with no words yet (a link whose transcript is being made on this device). */
  function noWordsYet(el, p) {
    const box = h(`<div class="ced-nowords"><p class="muted">No transcript yet.</p><div class="set-actions"><button type="button">Get its transcript</button></div></div>`);
    const b = box.querySelector("button");
    b.onclick = async () => {
      b.disabled = true;
      try {
        const ep = mineOf(p.id);
        if (!ep) throw new Error(t("Its transcript is made on the device it was added from. Open the Class tab there."));
        const pay = await classPayload({ ...p.item, episode_id: ep });
        if (!pay || !pay.file) throw new Error(t("Its transcript isn't ready yet. Try again in a few minutes."));
        await cls.roomUpdate(c.id, p.id, { file: pay.file });
        await sendShape(p.id, pay.file);
        load(p.id);
      } catch (e) { toast(e.message, { error: true }); b.disabled = false; }
    };
    el.append(box);
  }

  /** Fix the lines and mark the words (14): tap a line's pen to fix it, tap a word to mark it. One Save. */
  function transcriptEditor(el, p, text) {
    const timed = !READING.includes(p.item.kind) && Array.isArray(text.segments);
    let lines = (text.segments || (text.blocks || []).map((b) => ({ text: b.text, kind: b.kind }))).map((s) => ({ ...s }));
    let notes = p.notes.map((n) => ({ ...n }));
    let dirtyText = false, dirtyNotes = false;
    const wrap = h(`<div class="ced-tx"><p class="small muted">Tap a word to mark it important or give it your meaning or a note. Tap ✎ to fix a line.</p>
      <div class="ced-lines" translate="no"></div><div class="ced-word" hidden></div>
      <div class="set-actions ced-save"><button type="button" class="primary" disabled>Save changes</button><span class="small muted ced-saved"></span></div></div>`);
    const linesEl = wrap.querySelector(".ced-lines");
    if (/^(ar|fa)$/.test(p.item.language || text.language || c.language || "")) linesEl.dir = "rtl";
    const wordEl = wrap.querySelector(".ced-word");
    const save = wrap.querySelector(".ced-save button");
    const dirty = () => { save.disabled = !(dirtyText || dirtyNotes); wrap.querySelector(".ced-saved").textContent = ""; };
    const noteFor = (w) => notes.find((n) => noteKey(n.w) === noteKey(w));
    const paint = () => {
      linesEl.innerHTML = "";
      lines.forEach((seg, i) => {
        const row = h(`<div class="ced-line"><span class="ced-ltext"></span><button type="button" class="ghost ced-fix" aria-label="Fix this line">✎</button></div>`);
        const span = row.querySelector(".ced-ltext");
        lineWords(seg).forEach((w, k) => {
          if (k) span.append(" ");
          const b = h(`<span class="ced-w" role="button" tabindex="0"></span>`);
          b.textContent = w;
          const n = noteFor(w);
          b.classList.toggle("imp", !!(n && n.important));
          b.classList.toggle("noted", !!(n && (n.meaning || n.note)));
          b.onclick = () => markWord(w, seg.text);
          b.onkeydown = (e) => { if (e.key === "Enter") markWord(w, seg.text); };
          span.append(b);
        });
        row.querySelector(".ced-fix").onclick = () => {
          const ta = h(`<textarea rows="2" class="ced-edit"></textarea>`);
          ta.value = seg.text;
          span.replaceWith(ta);
          ta.focus();
          ta.onblur = () => {
            const v = ta.value.replace(/\s+/g, " ").trim();
            if (v && v !== seg.text) { lines[i] = timed ? fixLine(seg, v) : { ...seg, text: v }; dirtyText = true; dirty(); }
            paint();
          };
        };
        linesEl.append(row);
      });
    };
    const markWord = (w, sentence) => {
      const clean = w.replace(/^[\s\p{P}\p{S}]+|[\s\p{P}\p{S}]+$/gu, "");
      const n = noteFor(clean) || { w: clean, important: false, meaning: "", note: "", s: sentence };
      wordEl.hidden = false;
      wordEl.innerHTML = "";
      const form = h(`<div class="ced-wform"><strong class="ced-wword" translate="no"></strong>
        <label class="ced-check"><input type="checkbox"> <span>Important</span></label>
        <label><span class="small muted">Your meaning</span><input type="text" maxlength="300" class="ced-mean"></label>
        <label><span class="small muted">A note</span><input type="text" maxlength="500" class="ced-note"></label>
        <div class="set-actions"><button type="button">Done</button></div></div>`);
      form.querySelector(".ced-wword").textContent = clean;
      const imp = form.querySelector("input[type=checkbox]");
      imp.checked = n.important;
      form.querySelector(".ced-mean").value = n.meaning;
      form.querySelector(".ced-note").value = n.note;
      form.querySelector("button").onclick = () => {
        const next = { ...n, important: imp.checked, meaning: form.querySelector(".ced-mean").value.trim(), note: form.querySelector(".ced-note").value.trim(), s: n.s || sentence };
        notes = cleanNotes([...notes.filter((x) => noteKey(x.w) !== noteKey(clean)), next]);
        dirtyNotes = true;
        dirty();
        wordEl.hidden = true;
        paint();
      };
      wordEl.append(form);
      form.querySelector(".ced-mean").focus();
    };
    save.onclick = async () => {
      save.disabled = true;
      try {
        let file = null;
        if (dirtyText) {
          const packed = timed ? { model: text.model || "teacher", language: text.language || null, segments: lines }
            : { model: text.model || "teacher", language: text.language || null, blocks: lines.map((l) => ({ kind: l.kind, text: l.text })) };
          file = await gzipText(packed);
          if (file.size > MAX_FILE_BYTES) throw new Error(t("Its transcript is too long to send."));
        }
        await cls.roomUpdate(c.id, p.id, { file, notes: dirtyNotes ? notes : null });
        if (file && timed) await sendShape(p.id, file);
        dirtyText = dirtyNotes = false;
        wrap.querySelector(".ced-saved").textContent = t("Saved.");
        load(p.id);
      } catch (e) { toast(e.message, { error: true }); save.disabled = false; }
    };
    paint();
    el.append(wrap);
  }

  /** A word list (12): its words and meanings, typed or pasted, then shared; one shared list can be the class's
   *  battle words (16 A). */
  function wordListEditor(p) {
    let words = folderWords(p.notes);
    const wrap = h(`<div class="ced-wl"><p class="small muted">One word a row with its meaning. Students see them with the dictionary's meanings too, and add them to their cards.</p>
      <div class="ced-wlrows"></div><div class="ced-wladd"><button type="button">${icon("plus", 16)} <span>Add a word</span></button></div>
      <label class="ced-check ced-battle"><input type="checkbox"> <span>Use for class battles</span></label><p class="small muted ced-battle-why"></p>
      <div class="set-actions"><button type="button" class="ced-wlsave" disabled>Save the list</button></div>
      <div class="set-actions ced-end"><button type="button" class="ghost danger">Remove from the class</button></div></div>`);
    const rows = wrap.querySelector(".ced-wlrows");
    const saveB = wrap.querySelector(".ced-wlsave");
    const paint = () => {
      rows.innerHTML = "";
      words.forEach((x, i) => {
        const r = h(`<div class="ced-wlrow"><input type="text" class="ced-wlw" maxlength="80" aria-label="Word" translate="no"><input type="text" class="ced-wlm" maxlength="300" aria-label="Meaning"><button type="button" class="ghost" aria-label="Remove">${icon("close", 16)}</button></div>`);
        r.querySelector(".ced-wlw").value = x.w;
        r.querySelector(".ced-wlm").value = x.meaning;
        r.querySelector(".ced-wlw").oninput = (e) => { words[i] = { ...words[i], w: e.target.value }; saveB.disabled = false; };
        r.querySelector(".ced-wlm").oninput = (e) => { words[i] = { ...words[i], meaning: e.target.value }; saveB.disabled = false; };
        r.querySelector("button").onclick = () => { words.splice(i, 1); saveB.disabled = false; paint(); };
        rows.append(r);
      });
    };
    wrap.querySelector(".ced-wladd button").onclick = () => { words.push({ w: "", meaning: "" }); paint(); rows.lastElementChild.querySelector("input").focus(); };
    saveB.onclick = async () => {
      saveB.disabled = true;
      try { await cls.roomUpdate(c.id, p.id, { notes: folderNotes(words) }); toast(t("Saved.")); load(p.id); } catch (e) { toast(e.message, { error: true }); saveB.disabled = false; }
    };
    const battle = wrap.querySelector(".ced-battle input");
    const why = wrap.querySelector(".ced-battle-why");
    const ready = p.stage === "review" && battleWords(p.notes).length > 0;
    battle.checked = data.battle === p.id;
    battle.disabled = !ready && !battle.checked;
    why.textContent = ready ? t("Students battle each other with its words; ratings don't change.")
      : t("Share it first, with at least {0} words that have a meaning.", BATTLE_MIN_WORDS);
    battle.onchange = async () => {
      try { await cls.setBattleWords(c.id, battle.checked ? p.id : null); load(p.id); } catch (e) { toast(e.message, { error: true }); battle.checked = !battle.checked; }
    };
    wrap.querySelector(".ced-end button").onclick = () => removeItem(p);
    paint();
    right.append(wrap);
  }

  async function removeItem(p) {
    if (!(await confirmBox(t("Remove “{0}” from the class?", p.item.title), t("Students who opened it keep their own copy."), { ok: t("Remove"), danger: true }))) return;
    try { await cls.deletePost(p.id); open = null; load(null); } catch (e) { toast(e.message, { error: true }); return; }
    // A recording of mine shared through my Google Drive: its link sharing is taken back (46 A). The copy stays in
    // my Drive ("Tamkeen class files").
    if (p.item.drive && p.mine) {
      try {
        const r = await api("/class/media/stop", { method: "POST", body: { drive: p.item.drive } });
        if (r && r.needs_permission) toast(t("Allow Tamkeen to share files in the browser window that opened, then remove it again."), { timeout: 8000 });
      } catch (e) { toast(t("Removed. Its recording is still shared by link in your Google Drive: {0}", e.message), { error: true, timeout: 8000 }); }
    }
  }

  load();
  return () => { alive = false; };
}

if (typeof document !== "undefined" && !document.getElementById("ced-css")) {
  const style = document.createElement("style");
  style.id = "ced-css";
  style.textContent = `
    .ced { display: grid; grid-template-columns: 1fr; gap: var(--s-16); }
    @media (min-width: 900px) { .ced { grid-template-columns: minmax(260px, 1fr) 2fr; align-items: start; } }
    .ced-side { display: flex; flex-direction: column; gap: var(--s-12); min-width: 0; }
    .ced-drop { border: 2px dashed var(--line); border-radius: var(--r-s); padding: var(--s-12); text-align: center; display: flex; flex-direction: column; gap: var(--s-8); }
    .ced-drop.over { border-color: var(--teal); }
    .ced-drop p { margin: 0; }
    .ced-link { min-height: 44px; font-size: var(--fs-16); }
    .ced-adds { display: flex; gap: var(--s-8); flex-wrap: wrap; }
    .ced-adds button { min-height: 44px; display: inline-flex; align-items: center; gap: var(--s-8); }
    .ced-list { display: flex; flex-direction: column; background: var(--surface); border-radius: var(--r-s); overflow: hidden; }
    .ced-row { display: flex; align-items: center; gap: var(--s-12); padding: var(--s-12); width: 100%; text-align: start; border: 0; border-radius: 0; background: none; min-height: 56px; }
    .ced-row + .ced-row { border-top: 1px solid var(--line); }
    .ced-row.on { background: var(--surface-2); }
    .ced-ico { display: inline-flex; color: var(--teal); flex: none; }
    .ced-row-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--s-4); overflow-wrap: anywhere; }
    .ced-chip { align-self: flex-start; font-size: var(--fs-12); font-weight: 700; border-radius: var(--r-pill); corner-shape: round; padding: var(--s-4) var(--s-8); background: var(--surface-2); }
    .ced-chip.on-viewable { background: var(--teal); color: var(--teal-ink); }
    .ced-chip.on-review { background: var(--teal-ink); color: var(--surface); }
    .ced-head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--s-12); flex-wrap: wrap; }
    .ced-title { display: flex; flex-direction: column; gap: var(--s-4); min-width: 0; }
    .ced-title h3 { margin: 0; font-size: var(--fs-20); overflow-wrap: anywhere; }
    .ced-stage { display: flex; align-items: center; gap: var(--s-8); flex-wrap: wrap; }
    .ced-stage button { min-height: 44px; }
    .ced-attach { display: flex; align-items: center; gap: var(--s-12); flex-wrap: wrap; }
    .ced-attach select { min-height: 40px; max-width: 100%; }
    .ced-lines { display: flex; flex-direction: column; gap: var(--s-4); font-size: var(--fs-18, var(--fs-16)); line-height: var(--lh-head); max-height: 60vh; overflow: auto; }
    .ced-line { display: flex; align-items: flex-start; gap: var(--s-8); }
    .ced-ltext { flex: 1; }
    .ced-w { cursor: pointer; border-radius: var(--r-s); }
    .ced-w:hover, .ced-w:focus-visible { background: var(--surface-2); outline: none; }
    .ced-w.imp { font-weight: 700; text-decoration: underline; text-decoration-color: var(--teal); text-underline-offset: 4px; }
    .ced-w.noted { color: var(--teal); }
    .ced-fix { min-height: 32px; padding: 0 var(--s-8); flex: none; }
    .ced-edit { flex: 1; font: inherit; }
    .ced-wform { display: flex; flex-direction: column; gap: var(--s-8); padding-top: var(--s-8); border-top: 1px solid var(--line); }
    .ced-wform label { display: flex; flex-direction: column; gap: var(--s-4); }
    .ced-wform input[type=text] { min-height: 40px; }
    .ced-wword { font-size: var(--fs-20); }
    .ced-check { flex-direction: row !important; align-items: center; gap: var(--s-8); }
    .ced-wl { display: flex; flex-direction: column; gap: var(--s-8); }
    .ced-wlrows { display: flex; flex-direction: column; gap: var(--s-8); }
    .ced-wlrow { display: grid; grid-template-columns: 1fr 2fr auto; gap: var(--s-8); align-items: center; }
    .ced-wlrow input { min-height: 40px; min-width: 0; }
    .ced-wladd button { display: inline-flex; align-items: center; gap: var(--s-8); }
    .ced-pickbox { display: flex; flex-direction: column; gap: var(--s-12); }
    .ced-pickbox input { min-height: 44px; }
    .ced-picklist { display: flex; flex-direction: column; }
    .ced-pickrow { display: flex; align-items: center; justify-content: space-between; gap: var(--s-12); padding: var(--s-8) 0; }
    .ced-pickrow + .ced-pickrow { border-top: 1px solid var(--line); }
    .ced-end { justify-content: flex-start; }
    .ced-pick { text-align: center; margin: var(--s-24) 0; }
  `;
  document.head.append(style);
}
