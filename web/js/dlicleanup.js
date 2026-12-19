// The old DLI deck folders cleared out (prototype "dli_cleanup"; the owner, 2026-12-07: "Delete all of the DLI and icpt
// folders from students that have them saved as folders from selecting I am a DLI student. Redirect them to the new
// content words tab explain in the tab that words added will be automatically sent to a new folder created for that
// Unit. If they e already reviewed that folder with the unit stuff or icpt stuff in it then those words only will be
// marked as known and saved into that folder including their scheduling data.").
//
// Before Content → Words had the decks (dliwords.js), ticking "I'm a DLI student" put every deck in the Vocab tab whole:
// a folder for each chapter ("DLI Arabic ICPT · Military & security · Level 1–1+") and a card for each word, its source
// "<folder> · word N" (dlicontent.js addDeck). Here, once for the account:
//  - a deck's card never reviewed (no answer in /reviews) is deleted;
//  - a deck's card reviewed at least once stays, with its reviews (its scheduling is made from them), in its chapter's
//    folder, which is the folder a word saved from that chapter in Words goes in (the same name), and is ticked Known in
//    the deck (and its Frequency twin: dliwords.js onKnown);
//  - a folder left with no reviewed card is deleted; the learner's own cards that were filed in one too (prototype
//    "word_pool") are only taken out of it, never deleted;
//  - then a box says the decks are in Content → Words, with a button there.
// Safe across devices: it waits for a finished sync on this device first when the account syncs (another device's
// reviews must be here before "never reviewed" is decided), and the synced setting dli_cleanup says it ran (any
// device, any later start: never again). Cards and folders are deleted the app's usual way (marked deleted, which the
// sync carries). Undo: what was deleted is kept on this device first (localStorage BACKUP); undo() makes those folders
// and cards again (as new cards: they had no reviews to lose). Shared by the computer, the phones and the web app.

import { api, on, platform, saveSettings, state, toast } from "./app.js";
import { t } from "./i18n.js";
import { feature } from "./prototype.js";
import * as dli from "./dli.js";
import { deckLists, loadIndex } from "./dlicontent.js";
import { courseIdOf, dliCourseOf } from "./coursedata.js";

const BACKUP = "tamkeenDliCleanupBackup"; // what was deleted: { at, language, folders: [name], cards: [card] }
const KNOWN_LATER = "tamkeenDliCleanupKnown"; // Known ticks still to make (Arabic's word lists not downloaded yet)
const SETTING = "dli_cleanup"; // synced: "done <date>" (or "undone <date>")
const stamp = (word) => [word, new Date().toISOString().slice(0, 10)].join(" "); // (not words shown: no t())

const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const write = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

let synced = false; // a sync has finished on this device since the app started
let watching = false;
/** Start noting finished syncs (dlicontent.js startDli calls it as the app starts). */
export function watchSync() {
  if (watching) return;
  watching = true;
  on("sync", (st) => { if (st && st.state === "idle" && !st.error && st.last_sync) synced = true; });
}

async function settingsNow() {
  if (platform === "desktop") {
    try { return await api("/settings"); } catch { /* the page's copy then */ }
  }
  return (state.status && state.status.settings) || {};
}
async function syncsHere(s) {
  if (platform === "desktop") {
    try { return !!(await api("/sync/status")).signed_in; } catch { return true; } // (unknown: wait for a sync)
  }
  return !!(s && s.signed_in);
}

/** Tick these deck words Known ([{ deckId, ns }]); what can't be yet waits for the next run. */
async function markKnown(groups, decks, key, lang) {
  if (!groups.length) return;
  // (Arabic's ticks need its word lists: not downloaded, they wait, with no offer popping up in the middle of a sync)
  const { needsDictionaries } = await import("./lexicon/words.js");
  const { dictionaries } = await import("./lexicon/seen.js");
  if (needsDictionaries(lang) && (await dictionaries(lang)) === null) { write(KNOWN_LATER, { lang, groups }); return; }
  const later = [];
  const { setKnown } = await import("./components/courseknown.js");
  const { deckSource } = await import("./dliwords.js");
  for (const g of groups) {
    const deck = decks.find((d) => d.id === g.deckId);
    if (!deck || !g.ns.length) continue;
    try {
      const course = dliCourseOf(deck, await deckLists(deck, key), lang);
      const ns = new Set(g.ns);
      const words = course.words.filter((w) => ns.has(w.n));
      if (!words.length) continue;
      if (!(await setKnown(words, lang, true, course, courseIdOf(course)))) { later.push(g); continue; }
      await deckSource(deck, lang, key).onKnown(words, true).catch(() => {});
    } catch { later.push(g); }
  }
  write(KNOWN_LATER, later.length ? { lang, groups: later } : null);
}

let running = null;
/** Clear the old deck folders, once for the account (see the top). Resolves to what was done, or null. */
export function cleanupDeckFolders() {
  if (!running) running = run().catch((e) => { console.warn("DLI clean-up:", e); return null; }).finally(() => { running = null; });
  return running;
}

async function run() {
  watchSync();
  if (!feature("dli_cleanup")) return null;
  let s = await settingsNow();
  const st = dli.dliState(s);
  if (!st.ready) return null;
  const decks = dli.contentFor(await loadIndex(st.key), st.language).filter((x) => x.kind === "deck");
  if (!decks.length) return null;
  const left = read(KNOWN_LATER);
  if (left && left.lang === st.language) await markKnown(left.groups || [], decks, st.key, st.language);
  if (String(s[SETTING] || "")) return null;
  if ((await syncsHere(s)) && !synced) return null; // (after this device's next sync: startDli runs it again)
  s = await settingsNow(); // (that sync may have brought another device's "done")
  if (String(s[SETTING] || "")) return null;

  const lang = st.language;
  const [cards, folders, log] = await Promise.all([api("/vocab"), api(`/vocab/folders?language=${encodeURIComponent(lang)}`),
    api("/reviews").then((r) => (r && r.reviews) || {})]);
  const { gone, kept, drop, keptFolders, out } = dli.oldDeckPlan(decks, cards, folders, log, s);
  const nameOf = new Map(folders.map((f) => [f.uid, f.name]));
  const groups = decks.map((d) => ({ deckId: d.id, ns: kept.filter((k) => k.deck === d).map((k) => k.n) })).filter((g) => g.ns.length);
  const finish = (r) => saveSettings({ [SETTING]: stamp("done") }).then(() => r);
  // (nothing to delete: the reviewed words are still ticked Known)
  if (!gone.length && !drop.length) { await markKnown(groups, decks, st.key, lang); return finish({ deleted: 0, kept: kept.length, folders: 0 }); }

  // Kept on this device first: no backup, nothing deleted.
  const backup = { at: Date.now(), language: lang, folders: drop.map((f) => f.name),
    own: out.map((c) => ({ id: c.id, folders: (c.folders || []).filter((u) => keptFolders.includes(u)).map((u) => nameOf.get(u)) })),
    cards: gone.map(({ c }) => ({ text: c.text, meaning: c.meaning || "", notes: c.notes || "", sentence: c.sentence || "",
      translation: c.translation || "", source: c.episode_title || c.source || "", language: c.language || lang,
      folders: (c.folders || []).map((u) => nameOf.get(u)).filter(Boolean) })) };
  if (!write(BACKUP, backup)) return null;

  for (const { c } of gone) await api(`/vocab/${c.id}`, { method: "DELETE" });
  // (words the student added meanwhile keep their folder)
  const drops = dli.dropStill(drop, cards, await api("/vocab"));
  for (const f of drops) await api(`/vocab/folders/${f.uid}`, { method: "DELETE" });
  if (out.length) await api("/vocab/bulk-folders", { method: "POST", body: { ids: out.map((c) => c.id), remove: keptFolders } });

  await markKnown(groups, decks, st.key, lang);
  const result = { deleted: gone.length, kept: kept.length, folders: drops.length, waiting: !!read(KNOWN_LATER) };
  await finish(result);
  tell(result);
  return result;
}

/** The box: the decks are in Content → Words now. */
async function tell({ kept, waiting }) {
  const { openModal } = await import("./components/modal.js");
  const { h } = await import("./app.js");
  const m = openModal({ title: t("Your DLI decks are now in Content → Words") });
  const p = h(`<p class="confirm-text"></p>`);
  p.textContent = t("Open a deck there and add the words you want: each goes into a folder made for its chapter.");
  const p2 = h(`<p class="muted confirm-text"></p>`);
  p2.textContent = !kept ? t("The old DLI folders are gone.")
    : waiting ? t("The old DLI folders are gone. The {0} words you had reviewed stay in their chapter's folder, with their reviews. They are marked known once Arabic's word lists are downloaded.", kept.toLocaleString())
    : t("The old DLI folders are gone. The {0} words you had reviewed stay in their chapter's folder, with their reviews, and are marked known.", kept.toLocaleString());
  const row = h(`<div class="confirm-buttons"><button type="button" class="ghost"></button><button type="button" class="primary"></button></div>`);
  row.firstElementChild.textContent = t("Undo");
  row.lastElementChild.textContent = t("Open Words");
  row.firstElementChild.onclick = async () => { m.close(); await undo(); };
  row.lastElementChild.onclick = () => { m.close(); location.hash = "#/library?show=courses"; };
  m.body.append(p, p2, row);
  row.lastElementChild.focus();
}

/** Whether the old folders can still be brought back on this device. */
export const canUndo = () => { const b = read(BACKUP); return !!(b && Array.isArray(b.cards)); };

/** Bring the deleted folders and cards back (from this device's backup), and never clear them again. */
export async function undo() {
  const b = read(BACKUP);
  if (!b || !Array.isArray(b.cards)) return false;
  try {
    const have = await api(`/vocab/folders?language=${encodeURIComponent(b.language)}`);
    const uidOf = new Map(have.map((f) => [f.name, f.uid]));
    const names = [...new Set([...(b.folders || []), ...b.cards.flatMap((c) => c.folders || [])])];
    for (const name of names) {
      if (!uidOf.has(name)) uidOf.set(name, (await api("/vocab/folders", { method: "POST", body: { name, language: b.language } })).uid);
    }
    for (let i = 0; i < b.cards.length; i += 100) {
      await api("/vocab/batch", { method: "POST", body: { cards: b.cards.slice(i, i + 100).map((c) => ({ ...c,
        folders: (c.folders || []).map((n) => uidOf.get(n)).filter(Boolean) })) } });
    }
    for (const o of b.own || []) {
      const add = (o.folders || []).map((n) => uidOf.get(n)).filter(Boolean);
      if (add.length) await api("/vocab/bulk-folders", { method: "POST", body: { ids: [o.id], add } }).catch(() => {});
    }
    write(BACKUP, null);
    await saveSettings({ [SETTING]: stamp("undone") });
    toast(t("The old DLI folders are back."));
    return true;
  } catch (e) {
    toast(e.message, { error: true });
    return false;
  }
}
