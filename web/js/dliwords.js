// DLI decks in Content → Words (prototype "dli_words"; the owner, 2026-12-01: "I want the DLI decks to appear in words
// now, and be the default selected, I really like how the frequency words is setup and I want DLI decks to be setup the
// exact same way, except when a student saves a word from one it automatically gets added to a folder that's named after
// what it came from").
//
// A deck (dli.js: the index's "deck" items, opened with the key the DLI password made) is drawn by the Frequency words'
// own panel (components/coursepanel.js), which takes the deck through `deckSource` below: its words (coursedata.js
// dliCourseOf: a unit is a chapter), their audio (the chapter's recordings, dlicontent.js chapterAudio; this device's voice
// until a chapter is voiced), and the cards a saved word becomes: in the folder of the chapter it was saved from
// ("DLI Arabic ICPT · Military & security · Level 1–1+", made the first time, the same folder the old whole-deck adding
// made), with the deck's own source line so its audio still finds it later (dlicontent.js addDeck).
//
// Known: a deck word ticked Known is marked as a Frequency word is (courseknown.js). Where it is also one of the
// Frequency words of the language, that word is ticked too, so it counts on the Wellspring Glyph and toward the Glyph
// colouring as any Frequency word does (the owner, 2026-12-01: commit c424b4955); and a Frequency word known shows as
// known in the decks.
//
// Who sees the decks: a DLI student with the content unlocked, for their DLI language (Words opens on the first deck),
// and Tamkeen's admin (a creator: supabase/v14-creator.sql) with the switch "Show DLI decks as a student" in Settings →
// DLI students (adminCard). The decks are encrypted, so the admin's device needs the content key too: the one there from
// unlocking as a student, or the DLI password typed once in the switch's card (only the key it makes is kept, on this
// device). Shared by the computer, the phones and the web app.

import { api, h, platform, state, toast } from "./app.js";
import { t } from "./i18n.js";
import { feature } from "./prototype.js";
import * as dli from "./dli.js";
import { chapterAudio, deckLists, loadIndex } from "./dlicontent.js";
import { courseIdOf, courseUrl, dliCourseId, dliCourseOf, vowelledKey, wordKey } from "./coursedata.js";
import { isCreator } from "./components/creatorbar.js";

const settings = () => (state.status && state.status.settings) || {};
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* storage off */ } };

const VIEW_KEY = "tamkeenDliAdminView"; // "on": the admin sees Words as a DLI student does
const ADMIN_KEY = "tamkeenDliAdminKey"; // the content key the DLI password made, typed in the admin's card (never the password)
/** Sent on `window` when the admin's switch changes. */
export const VIEW_EVENT = "tamkeen:dli-view";

export const adminViewOn = () => read(VIEW_KEY) === "on";
/** The content key the admin's view can use: the one from unlocking as a student, else the one kept for the view. */
function adminKey(s = settings()) {
  if (dli.isKeyText(s && s.dli_key)) return s.dli_key;
  const k = read(ADMIN_KEY);
  return dli.isKeyText(k) ? k : "";
}

/**
 * The DLI decks Content → Words shows for `lang`: { key, decks } (the decks in the index's order), or null (none: not a
 * DLI student of that language, the prototype off, nothing published, or the key doesn't open the index).
 */
export async function dliWordsFor(lang, s = settings()) {
  if (!feature("dli_words") || !dli.isDliLanguage(lang)) return null;
  const st = dli.dliState(s);
  let key = st.ready && st.language === lang ? st.key : "";
  if (!key && adminViewOn()) {
    key = adminKey(s);
    if (key && !(await isCreator())) key = "";
  }
  if (!key) return null;
  try {
    const decks = dli.contentFor(await loadIndex(key), lang).filter((x) => x.kind === "deck");
    return decks.length ? { key, decks } : null;
  } catch { return null; }
}

// Words as compared across a deck and the Frequency words: with their vowel marks when written with them (Arabic), as
// coursedata.js progress compares them, so عَمَل and عَمِلَ stay two words.
const marked = (s) => /[ً-ْ]/.test(String(s || ""));
const keyOf = (text, lang) => (lang === "ar" && marked(text) ? `v:${vowelledKey(text)}` : `p:${wordKey(text, lang)}`);

/** A deck as coursePanel's `source`. */
export function deckSource(deck, lang, key) {
  const chOf = new Map(deck.chapters.map((c) => [c.id, c]));
  let freq = null; // the language's Frequency words (course.json), for the Known ticks they share; false: none
  async function freqCourse() {
    if (freq !== null) return freq;
    try {
      const r = await fetch(courseUrl(`${lang}/course.json`, { platform, host: typeof location !== "undefined" ? location.hostname : "" }), { cache: "no-cache" });
      freq = r.ok ? await r.json() : false;
    } catch { return false; } // (offline: asked again next time)
    return freq;
  }
  const known = async (fc) => (await import("./components/courseknown.js")).knownOf(fc.words || [], lang, fc, courseIdOf(fc));
  return {
    kind: "dli",
    title: deck.title,
    id: dliCourseId(deck),
    async load(onPart) {
      const course = dliCourseOf(deck, await deckLists(deck, key, onPart), lang);
      // (every word has a Word and Sentence button: the chapter's recording, or this device's voice until it has one)
      for (const w of course.words) w.voiced = !!(chOf.get(w.ch) || {}).audio;
      return { ...course, voice: { name: "" } };
    },
    /** The word's recording, or null: not voiced yet. Its times are put on `w` for Word and Sentence, with the name of
     *  the recordings it is in (`audio`), which is how the panel knows a word has audio (coursepacks.js clipOf). */
    async clip(w) {
      const f = (await chapterAudio(chOf.get(w.ch), key)).get(w.n);
      if (!f) { w.voiced = false; return null; }
      w.times = f.times;
      w.audio = `dli:${w.ch}`;
      return new Blob([f.bytes], { type: "audio/ogg" });
    },
    warm(words) { for (const id of new Set(words.map((w) => w.ch))) chapterAudio(chOf.get(id), key).catch(() => {}); },
    /** The folder a word saved from `unit` goes in: named after the chapter. */
    folderName: (unit) => dli.deckFolderName(deck, chOf.get(unit.id) || { title: unit.title }),
    cardOf(w, folder) {
      const clean = (s, n) => String(s ?? "").trim().slice(0, n);
      return { text: clean(w.word, 200), meaning: clean(w.meaning, 500), notes: clean(w.note, 2000), sentence: clean(w.sentence, 1000),
        translation: clean(w.translation, 1000), folders: folder ? [folder] : [], language: lang,
        source: dli.deckSource(deck, chOf.get(w.ch) || { title: "" }, w.n) };
    },
    /** The deck's words known because the same Frequency word is ticked Known. */
    async knownAlso(course) {
      const fc = await freqCourse();
      if (!fc) return new Set();
      const fk = await known(fc);
      const keys = new Set((fc.words || []).filter((w) => fk.has(w.n)).map((w) => keyOf(w.word, lang)));
      return new Set(((course && course.words) || []).filter((w) => keys.has(keyOf(w.word, lang))).map((w) => w.n));
    },
    /** Deck words ticked Known (or not): the same Frequency words follow, and the Glyph colouring counts them. */
    async onKnown(words, on) {
      const fc = await freqCourse();
      if (!fc) return;
      const keys = new Set(words.map((w) => keyOf(w.word, lang)));
      const twins = (fc.words || []).filter((w) => keys.has(keyOf(w.word, lang)));
      if (!twins.length) return;
      const { setKnown } = await import("./components/courseknown.js");
      await setKnown(twins, lang, on, fc, courseIdOf(fc));
      try {
        const { countCourseWords } = await import("./game/game.js");
        countCourseWords(await api("/vocab"), { [fc.title]: [...(await known(fc))] });
      } catch { /* no game here */ }
    },
  };
}

/**
 * Settings → DLI students: the admin's switch "Show DLI decks as a student" (Tamkeen's creators only; the owner,
 * 2026-12-01: "As the admin I also want access to see it in the same way that my DLI students can, make that a togglable
 * switch for me"). Off unless switched on; kept on this device. Without a content key on the device it asks for the DLI
 * password once. Appends to `body`; returns a cleanup function.
 */
export function adminCard(body) {
  if (!feature("dli_words")) return () => {};
  const card = h(`<section class="card set-card stack dli-card dlw-admin" data-find="dliadmin" hidden>
    <label class="check dli-student"><input type="checkbox">
      <span><span class="dli-student-title">Show DLI decks as a student</span>
        <span class="small muted dli-sub">Admin only. Content → Words shows the DLI decks of the language you're studying, as a DLI student sees them.</span></span></label>
    <form class="dli-part dlw-pass" hidden>
      <h3><label for="dlw-pw">DLI password</label></h3>
      <p class="set-hint">The decks are locked with it. Enter it once on this device; only the key it makes is kept here.</p>
      <div class="dli-pw-row"><input type="password" id="dlw-pw" autocomplete="off" autocapitalize="characters" spellcheck="false">
        <button type="submit" class="primary">Unlock</button></div>
      <p class="small dli-wrong" role="alert" hidden>That password isn't right.</p>
    </form>
  </section>`);
  body.append(card);
  const tick = card.querySelector("input[type=checkbox]");
  const form = card.querySelector(".dlw-pass");
  const pw = card.querySelector("#dlw-pw");
  let alive = true;
  const paint = () => {
    tick.checked = adminViewOn();
    form.hidden = !tick.checked || !!adminKey();
  };
  isCreator().then((yes) => { if (alive && yes) { card.hidden = false; paint(); } });
  tick.onchange = () => {
    write(VIEW_KEY, tick.checked ? "on" : null);
    paint();
    if (tick.checked && !form.hidden) pw.focus();
    window.dispatchEvent(new CustomEvent(VIEW_EVENT));
  };
  pw.oninput = () => { card.querySelector(".dli-wrong").hidden = true; };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const button = form.querySelector("button");
    if (!pw.value.trim() || button.disabled) { pw.focus(); return; }
    button.disabled = true;
    button.textContent = t("Checking…");
    try {
      if (!(await dli.checkPassword(pw.value))) { card.querySelector(".dli-wrong").hidden = false; pw.select(); return; }
      write(ADMIN_KEY, await dli.contentKey(pw.value));
      pw.value = "";
      paint();
      toast(t("DLI decks are in Content → Words while you study a DLI language."));
      window.dispatchEvent(new CustomEvent(VIEW_EVENT));
    } catch (err) {
      toast(err.message, { error: true });
    } finally {
      button.disabled = false;
      button.textContent = t("Unlock");
    }
  };
  return () => { alive = false; };
}
