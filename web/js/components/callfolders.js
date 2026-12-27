// "Use my words" in "You could say" on a voice call's screen (prototype "call_folder_words"; the owner, 2026-12-26): a switch,
// and the folders whose words the suggestions try to use. The folders are ticked in the same place, where the suggestions
// stand, so the script, Mute and Hang up stay in sight. Which words go with a request, and which came back, are
// callwords.js. Words are only read here: no card is answered or changed.

import { api, h } from "../app.js";
import { choiceOf, folderWords, startWith, stillThere, wordPicker } from "../callwords.js";
import { t } from "../i18n.js";
import { icon } from "../icons.js";
import { states } from "../review/deck.js";
import { NONE, picksName } from "../review/folderpicks.js";
import { dayNumber } from "../review/fsrs.js";
import { folderCount, sortFolders } from "../review/vocabedit.js";

const KEY = "callFolderWords"; // {language: {on, folders: "a,b,none"}}
const REST_MS = 500;           // the suggestions are asked for once, after the last tap
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };
const keep = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage off: chosen again next time */ } };

/** `setup`: {folder, picked} chosen for this conversation; `picking(yes)`: the folders are (not) being ticked; `changed()`: other words count from now on. */
export function callFolders({ lang, setup = null, picking = () => {}, changed = () => {} }) {
  const el = h(`<div class="vc-words">
    <div class="vc-words-row"><button type="button" class="vc-words-pick" aria-expanded="false" aria-label="Choose folders" hidden>${icon("folder", 20)}<span class="vc-words-names"></span>${icon("chevron", 16)}</button>
      <label class="lvh-key vc-words-switch"><span>Use my words</span><input type="checkbox" role="switch"></label></div>
    <p class="vc-words-note" role="status" hidden></p>
    <div class="vc-words-box" role="group" aria-label="Choose folders" hidden><p class="cp-note">These words go to Google, the folder names don't.</p>
      <ul class="cp-items vc-words-list"></ul>
      <button type="button" class="vc-words-done">Done</button></div></div>`);
  const [pick, names, input, note, box, list, done] = [".vc-words-pick", ".vc-words-names", "input", ".vc-words-note", ".vc-words-box", ".vc-words-list", ".vc-words-done"].map((s) => el.querySelector(s));
  let { on, folders: picks, only } = startWith(choiceOf(read(), lang), setup);
  let got = null, loading = null, picker = null, timer = 0, closed = false;

  const save = () => keep({ ...read(), [lang]: { on, folders: picks.join(",") } });
  const say = (text) => { note.textContent = text; note.hidden = !text; };
  const later = () => { clearTimeout(timer); timer = setTimeout(() => { if (!closed) changed(); }, REST_MS); };

  /** The words, the folders and the reviews, read once a call. */
  function load() {
    if (got) return Promise.resolve(got);
    loading = loading || Promise.all([api("/vocab"), api(`/vocab/folders?language=${encodeURIComponent(lang)}`), api("/reviews").catch(() => ({}))])
      .then(([words, folders, log]) => {
        got = { words: (words || []).filter((v) => !v.language || v.language === lang), folders: sortFolders(folders), log: (log && log.reviews) || {} };
        return got;
      }).finally(() => { loading = null; });
    return loading;
  }

  /** The words that count now, ready to be sent a few at a time; what is wrong with the choice, in plain words. */
  function ready({ quiet = false } = {}) {
    const { live, gone } = stillThere(picks, got.folders);
    if (gone) { picks = live; only = null; save(); }
    const words = folderWords(got.words, picks, lang, only);
    const uids = new Set(words.map((w) => w.uid));
    picker = on && words.length ? wordPicker(words, states(Object.fromEntries(Object.entries(got.log).filter(([uid]) => uids.has(uid)))), dayNumber(), lang) : null;
    if (picker) picker.words = words;
    say(!on || quiet ? "" : gone ? t("A folder you chose is gone.") : picks.length && !words.length ? t("No words to use in these folders.") : "");
  }

  function paint() {
    input.checked = on;
    pick.hidden = !on || !box.hidden;
    const nameOf = (uid) => (((got && got.folders) || []).find((f) => f.uid === uid) || {}).name;
    const own = got && picksName(picks, nameOf, t("Not in a folder"));
    names.textContent = own || t("Choose folders");
    if (own) names.setAttribute("translate", "no"); else names.removeAttribute("translate"); // (a folder's name is the learner's)
    pick.setAttribute("aria-label", own ? `${t("Choose folders")}: ${own}` : t("Choose folders"));
  }

  function drawList(focus = "") {
    const loose = folderCount(got.words, NONE);
    list.replaceChildren(...[...got.folders.map((f) => ({ id: f.uid, name: f.name })), ...(loose ? [{ id: NONE, name: "" }] : [])].map((o) => {
      const yes = picks.includes(o.id);
      const li = h(`<li><button type="button" class="cp-row vc-words-item" role="checkbox" aria-checked="${yes}"><span class="pick-box${yes ? " on" : ""}" aria-hidden="true">${icon("check", 14)}</span><span class="cp-row-text"><span></span></span><small></small></button></li>`);
      const b = li.firstChild, name = b.querySelector(".cp-row-text span");
      name.textContent = o.name || t("Not in a folder");
      if (o.name) name.setAttribute("translate", "no");
      b.querySelector("small").textContent = String(folderCount(got.words, o.id));
      b.dataset.id = o.id;
      b.onclick = () => { picks = yes ? picks.filter((p) => p !== o.id) : [...picks, o.id]; only = null; drawList(o.id); };
      return li;
    }));
    if (focus) [...list.querySelectorAll("button")].find((b) => b.dataset.id === focus)?.focus();
  }

  function shut({ focus = false } = {}) {
    if (box.hidden) return false;
    box.hidden = true;
    pick.setAttribute("aria-expanded", "false");
    picking(false);
    if (!picks.length) on = false; // (nothing chosen: the switch goes back)
    save();
    ready();
    paint();
    later();
    if (focus) (pick.hidden ? input : pick).focus();
    return true;
  }
  async function open() {
    say("");
    try { await load(); } catch { on = picks.length > 0 && on; paint(); say(t("Your words couldn't be loaded. Try again.")); return; }
    if (closed || !on) return;
    if (!got.folders.length && !folderCount(got.words, NONE)) { on = false; paint(); say(t("You have no folders in this language yet. Make one on the Vocab page.")); return; }
    picks = stillThere(picks, got.folders).live;
    drawList();
    box.hidden = false;
    pick.setAttribute("aria-expanded", "true");
    paint();
    picking(true);
    (list.querySelector("[aria-checked=true]") || list.querySelector("button")).focus({ preventScroll: true });
  }

  input.onchange = async () => {
    on = input.checked;
    if (!on) { if (!shut()) { save(); say(""); picker = null; paint(); later(); } return; }
    if (!picks.length) { paint(); open(); return; }
    save();
    paint();
    await begin();
    later();
  };
  pick.onclick = open;
  done.onclick = () => shut({ focus: true });

  /** On already: the words are fetched, so that the first suggestions can have them. */
  async function begin() {
    if (!on) return;
    try { await load(); } catch { say(t("Your words couldn't be loaded. Try again.")); return; }
    if (closed) return;
    ready();
    if (!picks.length) { on = false; }
    paint();
  }
  paint();
  return {
    el,
    begin,
    /** The words for the next request, less what the learner has just said; [] when the switch is off. */
    batch: (said) => (on && picker ? picker.next(said) : []),
    /** Every word that counts now (for the built-in ideas). */
    get words() { return on && picker ? picker.words : []; },
    /** Escape: closes the folders if they are open. */
    shut: () => shut({ focus: true }),
    close() { closed = true; clearTimeout(timer); },
  };
}
