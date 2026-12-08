// Library → Courses → DLI: the material for the learner's DLI language (Settings → DLI
// students), opened on the device with the key the password made (dlicontent.js). Podcasts are in the
// learner's podcasts with every episode transcribed (added by themselves on unlocking; "Add to my
// podcasts" brings one back after it was removed); vocabulary decks are in the Vocab tab, a folder per chapter;
// other files open in a box. Until there is material
// for a language it says it is coming soon. It all opens with the password alone (the owner's pick "A",
// 2026-12-01). A student who hasn't joined their class gets one quiet line on top pointing to Settings, where
// joining is (components/dlishare.js); it can be put away for good.
// Shared by the computer and the phone.

import { api, esc, h, state, toast } from "../app.js";
import { t } from "../i18n.js";
import { icon } from "../icons.js";
import { contentFor, deckMarks, dliLanguageName, dliState } from "../dli.js";
import { addPodcast, loadIndex, onDeckProgress, openFile, podcastReady, runDli } from "../dlicontent.js";
import { gate, joined, refresh, serviceOn } from "../dliclass.js";
import { openModal } from "./modal.js";
import { mediaSound } from "../appvolume.js";
import { feature } from "../prototype.js";
import { holdSize } from "./steady.js";

const settings = () => (state.status && state.status.settings) || {};
/** localStorage: "hide" once the "Join your class" note was put away on this device. */
const JOIN_NOTE_KEY = "tamkeenDliJoinNote";

const iconFor = (type) => (type.startsWith("audio/") ? "audio" : type.startsWith("video/") ? "video" : type.startsWith("image/") ? "image"
  : type === "application/pdf" ? "book" : "transcript");
/** "12 kB", "3.4 MB" (the app's fmtBytes says "0 MB" for anything small). */
const size = (n) => (n < 1024 ** 2 ? `${Math.max(1, Math.round(n / 1024))} kB` : `${(n / 1024 ** 2).toFixed(n < 10 * 1024 ** 2 ? 1 : 0)} MB`);

/** Is the DLI tab there for this language: unlocked, and it is the DLI language? */
export function dliShown(language, s = settings()) {
  const st = dliState(s);
  return st.ready && st.language === language;
}

/** Fill `el` with the DLI material of `language`. Returns a cleanup function. */
export function dliPanel(el, language) {
  const st = dliState(settings());
  const name = t(dliLanguageName(language));
  el.innerHTML = "";
  const page = h(`<div class="dli-panel">
    <div class="dli-head"><span class="dli-head-ico">${icon("lock", 22)}</span>
      <div><h2></h2><p class="small muted">Defense Language Institute</p></div></div>
    <div class="dli-body"><p class="course-note">Loading…</p></div></div>`);
  page.querySelector("h2").textContent = t("DLI {0}", name);
  el.append(page);
  const bodyEl = page.querySelector(".dli-body");
  let alive = true;
  const urls = [];
  const cleanups = [];

  function soon() {
    bodyEl.innerHTML = "";
    const p = h(`<div class="dli-soon"><p></p></div>`);
    p.querySelector("p").textContent = t("Content for DLI {0} students is coming soon.", name);
    bodyEl.append(p);
  }

  async function podcastRow(pod) {
    const row = h(`<div class="dli-row"><span class="dli-row-ico">${icon("podcast", 22)}</span>
      <span class="dli-row-text"><strong></strong><span class="small muted"></span></span><span class="dli-row-act"></span></div>`);
    row.querySelector("strong").textContent = pod.title;
    row.querySelector(".muted").textContent = pod.episodes.length === 1 ? t("1 episode, already transcribed")
      : t("{0} episodes, already transcribed", pod.episodes.length);
    const act = row.querySelector(".dli-row-act");
    const paint = (feedId) => {
      // (the button's place and the row never get smaller: "Open" is narrower than "Add to my podcasts", and the
      // words beside it used to wrap again, the rows under this one moving with them; the owner, 2026-12-01)
      holdSize(act);
      holdSize(row, { width: false });
      act.innerHTML = "";
      if (feedId) {
        act.append(h(`<a class="btn" href="#/feed/${esc(feedId)}">${esc(t("Open"))}</a>`));
        return;
      }
      const add = h(`<button type="button" class="primary"></button>`);
      add.textContent = t("Add to my podcasts");
      add.onclick = async () => {
        add.disabled = true;
        add.textContent = t("Adding…");
        try {
          const r = await addPodcast(pod, language, st.key, { follow: true });
          if (podcastReady(r)) toast(t("{0} is in your podcasts, every episode already transcribed.", pod.title));
          paint(r.feedId);
        } catch (e) {
          toast(e.message, { error: true });
          paint(null);
        }
      };
      act.append(add);
    };
    // Followed already? (the ordinary podcast door answers without changing anything)
    const r = await api("/premade", { method: "POST", body: { feed_url: pod.feed, language, follow: false, items: [] } }).catch(() => null);
    paint(r && r.feed_id);
    return row;
  }

  /** A vocabulary deck: its size, how much has audio yet, and where it is (the Vocab tab, a folder per
   *  chapter, put there by dlicontent.js addDeck on starting and after each sync; this row can start it too). */
  function deckRow(deck) {
    const row = h(`<div class="dli-row"><span class="dli-row-ico">${icon("vocab", 22)}</span>
      <span class="dli-row-text"><strong></strong><span class="small muted dli-deck-size"></span>
        <span class="small muted dli-deck-state"></span></span><span class="dli-row-act"></span></div>`);
    row.querySelector("strong").textContent = deck.title;
    const voiced = deck.chapters.reduce((s, c) => s + c.voiced, 0);
    row.querySelector(".dli-deck-size").textContent = t("{0} words in {1} chapters, each with a sentence and its translation",
      deck.words.toLocaleString(), deck.chapters.length);
    const stateEl = row.querySelector(".dli-deck-state");
    const act = row.querySelector(".dli-row-act");
    const paint = (busy) => {
      const marks = deckMarks(settings(), deck.id);
      const all = deck.chapters.every((c) => marks.has(Number(c.id.slice(1))));
      stateEl.textContent = busy ? busy
        : voiced >= deck.words ? t("With audio for every word.")
        : voiced ? t("Audio for {0} words so far; the rest comes with the next updates.", voiced.toLocaleString())
        : t("Audio comes with the next updates; until then this device's voice reads them.");
      holdSize(act); // (as the podcasts' rows: the button's place and the row never get smaller while it adds)
      holdSize(row, { width: false });
      act.innerHTML = "";
      if (busy) return;
      // (prototype "dli_words": the deck is in Content → Words, where each word is saved on its own, into its chapter's folder)
      if (feature("dli_words")) {
        act.append(h(`<a class="btn primary" href="#/library?show=courses">${esc(t("Open in Words"))}</a>`));
        return;
      }
      if (all) {
        act.append(h(`<a class="btn" href="#/vocab">${esc(t("Open Vocab"))}</a>`));
        return;
      }
      const add = h(`<button type="button" class="primary"></button>`);
      add.textContent = t("Add to my Vocab");
      add.onclick = () => { paint(t("Adding…")); runDli().finally(() => alive && paint("")); };
      act.append(add);
    };
    paint("");
    const stop = onDeckProgress((p) => {
      if (!alive) return;
      if (p && p.deck === deck.title) paint(t("Adding chapter {0} of {1}: {2}", p.step, p.of, p.chapter));
      else if (!p) paint("");
    });
    cleanups.push(stop);
    return row;
  }

  function fileRow(item) {
    const row = h(`<button type="button" class="dli-row dli-file"><span class="dli-row-ico">${icon(iconFor(item.type), 22)}</span>
      <span class="dli-row-text"><strong></strong><span class="small muted"></span></span></button>`);
    row.querySelector("strong").textContent = item.title;
    row.querySelector(".muted").textContent = item.size ? size(item.size) : "";
    row.onclick = () => showFile(item);
    return row;
  }

  async function showFile(item) {
    const box = openModal({ title: item.title, wide: true, onClose: () => urls.forEach((u) => URL.revokeObjectURL(u)) });
    box.body.classList.add("dli-view");
    box.body.append(h(`<p class="muted">${esc(t("Opening…"))}</p>`));
    try {
      const blob = await openFile(st.key, item);
      const url = URL.createObjectURL(blob);
      urls.push(url);
      box.body.innerHTML = "";
      const type = item.type;
      if (type.startsWith("audio/")) box.body.append(mediaSound(h(`<audio controls src="${url}"></audio>`)));
      else if (type.startsWith("video/")) box.body.append(mediaSound(h(`<video controls playsinline src="${url}"></video>`)));
      else if (type.startsWith("image/")) box.body.append(h(`<img alt="" src="${url}">`));
      else if (type.startsWith("text/") || type === "application/json") {
        const pre = h(`<pre class="dli-text" dir="auto"></pre>`);
        pre.textContent = await blob.text();
        box.body.append(pre);
      } else if (type === "application/pdf") box.body.append(h(`<iframe class="dli-pdf" title="" src="${url}"></iframe>`));
      const save = h(`<div class="set-actions"><a class="btn" download></a></div>`);
      const a = save.querySelector("a");
      a.href = url;
      a.download = item.name || item.title;
      a.textContent = t("Save a copy");
      box.body.append(save);
    } catch (e) {
      box.body.innerHTML = "";
      box.body.append(h(`<p class="muted">${esc(t("This file couldn't be opened."))}</p>`));
      console.warn("DLI file", e);
    }
  }

  /** "Join your class", one quiet line above the content for a student who hasn't joined, until it is put away.
   *  Joining itself is in Settings (dlishare.js); nothing here asks for or shares anything. */
  const note = h(`<p class="dli-join" hidden><span class="dli-join-text"></span>
    <a class="dli-join-go" href="#/settings?s=dli&amp;join=1"></a>
    <button type="button" class="ghost icon dli-join-x" title="Hide this" aria-label="Hide this">${icon("close", 16)}</button></p>`);
  note.querySelector(".dli-join-text").textContent = t("Want your teachers to see your weekly progress?");
  note.querySelector(".dli-join-go").textContent = t("Join your class");
  note.querySelector(".dli-join-x").onclick = () => {
    note.hidden = true;
    try { localStorage.setItem(JOIN_NOTE_KEY, "hide"); } catch { /* storage off */ }
  };
  page.querySelector(".dli-head").after(note);
  const showNote = () => {
    let away = false;
    try { away = localStorage.getItem(JOIN_NOTE_KEY) === "hide"; } catch { /* storage off */ }
    note.hidden = !alive || away || !serviceOn() || joined();
  };

  const content = () => loadIndex(st.key).then(async (index) => {
    if (!alive || gate(settings()) !== "open") return;
    const items = contentFor(index, language);
    if (!items.length) { soon(); return; }
    bodyEl.innerHTML = "";
    const decks = items.filter((x) => x.kind === "deck");
    if (decks.length) {
      const sec = h(`<section class="dli-sec"><h3></h3><div class="dli-list"></div></section>`);
      sec.querySelector("h3").textContent = t("Vocabulary");
      for (const d of decks) sec.querySelector(".dli-list").append(deckRow(d));
      bodyEl.append(sec);
    }
    const pods = items.filter((x) => x.kind === "podcast");
    if (pods.length) {
      const sec = h(`<section class="dli-sec"><h3>Podcasts</h3><div class="dli-list"></div></section>`);
      bodyEl.append(sec);
      for (const pod of pods) sec.querySelector(".dli-list").append(await podcastRow(pod));
    }
    const groups = new Map();
    for (const f of items.filter((x) => x.kind === "file")) {
      if (!groups.has(f.group)) groups.set(f.group, []);
      groups.get(f.group).push(f);
    }
    for (const [group, files] of groups) {
      const sec = h(`<section class="dli-sec"><h3></h3><div class="dli-list"></div></section>`);
      sec.querySelector("h3").textContent = group || t("Files");
      for (const f of files) sec.querySelector(".dli-list").append(fileRow(f));
      bodyEl.append(sec);
    }
  }).catch((e) => {
    if (!alive || gate(settings()) !== "open") return;
    console.warn("DLI content", e);
    bodyEl.innerHTML = "";
    const p = h(`<div class="dli-soon"><p></p><a class="btn" href="#/settings?s=dli"></a></div>`);
    p.querySelector("p").textContent = t("The DLI content couldn't be opened. Unlock it again in Settings.");
    p.querySelector("a").textContent = t("Open Settings");
    bodyEl.append(p);
  });

  // The content at once; the online service is asked meanwhile only to know whether to show the note (a student
  // who joined on another device doesn't get it). Offline, what this device last knew stands.
  content();
  showNote();
  refresh().then(showNote);

  return () => { alive = false; urls.forEach((u) => URL.revokeObjectURL(u)); cleanups.forEach((fn) => fn()); };
}

// ---------- looks (added once) ----------
if (typeof document !== "undefined" && !document.getElementById("dli-panel-css")) {
  const style = document.createElement("style");
  style.id = "dli-panel-css";
  style.textContent = `
    .dli-panel { max-width: 680px; margin: 0 auto; }
    .dli-head { display: flex; align-items: center; justify-content: center; gap: var(--s-12); text-align: start; margin: var(--s-8) 0 var(--s-16); }
    .dli-head h2 { margin: 0; font-size: var(--fs-20); }
    .dli-head p { margin: var(--s-4) 0 0; }
    .dli-head-ico { display: grid; place-items: center; flex: none; color: var(--ink-2); }
    .dli-soon { text-align: center; padding: var(--s-32) var(--s-12); border-radius: var(--r-s); background: var(--surface); border: 1px solid var(--line);
      display: flex; flex-direction: column; align-items: center; gap: var(--s-12); }
    .dli-soon p { margin: 0; color: var(--ink-2); font-size: var(--fs-16); max-width: 420px; }
    .dli-join { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: var(--s-4) var(--s-8);
      margin: 0 0 var(--s-16); color: var(--ink-2); font-size: var(--fs-14); text-align: center; }
    .dli-join[hidden] { display: none; }
    .dli-join-go { color: var(--teal); font-weight: 600; text-decoration: none; }
    .dli-join-go:hover { text-decoration: underline; }
    .dli-join-x { flex: none; color: var(--ink-2); }
    .dli-sec { margin-bottom: var(--s-16); }
    .dli-sec h3 { font-size: var(--fs-16); margin: 0 0 var(--s-8); color: var(--ink-2); }
    .dli-list { border-radius: var(--r-s); background: var(--surface); border: 1px solid var(--line); overflow: hidden; }
    .dli-row { display: flex; align-items: center; gap: var(--s-12); padding: var(--s-12) var(--s-16); min-height: 64px; width: 100%; text-align: start;
      border: 0; border-radius: 0; background: none; color: var(--ink); font: inherit; }
    .dli-row + .dli-row { border-top: 1px solid var(--line); }
    button.dli-row:hover:not(:disabled) { background: var(--surface-2); }
    .dli-row-ico { width: 24px; display: grid; place-items: center; flex: none; color: var(--ink-2); }
    .dli-row-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--s-4); white-space: normal; }
    .dli-row-text strong { overflow-wrap: anywhere; }
    .dli-row-act { flex: none; }
    .dli-view audio, .dli-view video, .dli-view img { width: 100%; max-height: 70vh; object-fit: contain; display: block; }
    .dli-view .dli-pdf { width: 100%; height: 70vh; border: 0; border-radius: var(--r-s); background: var(--surface); }
    .dli-text { white-space: pre-wrap; overflow-wrap: anywhere; max-height: 60vh; overflow: auto; margin: 0; padding: var(--s-12); border-radius: var(--r-s);
      background: var(--surface-2); font: inherit; }
  `;
  document.head.append(style);
}
