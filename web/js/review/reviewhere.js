// The full-screen flashcards, opened from a screen that has none of its own (Games, and the Battle box): all the
// learner's words, with the tools the Vocab page gives them. Vocab (pages/vocab.js) and the games' docked cards
// (game/reviewplay.js) open the same reviewer themselves.

import { api, toast } from "../app.js";
import { askName } from "../components/modal.js";
import { t } from "../i18n.js";
import { loadLog, newPerDay, openReview } from "../pages/review.js";
import { snippetPlayer } from "../snippetplayer.js";
import { cardSayer, stopDevice } from "../voiceplay.js";
import { eggCards } from "./deck.js";
import { dayNumber } from "./fsrs.js";
import { sortFolders } from "./vocabedit.js";

/** Run `fn` once the closed reviewer's own step in the browser's history is gone (it goes a moment later, and would
 * close a box opened before that), and only on the page it was opened from: not after a link to another page. */
function backHere(page, fn) {
  let ran = false;
  const run = () => {
    if (ran) return;
    ran = true;
    window.removeEventListener("popstate", soon);
    if (location.hash === page) fn();
  };
  const soon = () => setTimeout(run, 0);
  window.addEventListener("popstate", soon);
  setTimeout(run, 400); // (closed by the phone's Back button: that step is gone already)
}

/** Open them. `egg`: () => how many flashcards a first egg still needs (0: hatched): only those are laid out, and the
 * cards close by themselves once it hatches, back to the page under them. `onClose`: run when they are closed and this page is in front again. Resolves to the reviewer's handle, or null when it couldn't open (said in a toast). */
export async function reviewHere({ onClose = null, egg = null } = {}) {
  let words, log, folders;
  try {
    [words, log, folders] = await Promise.all([api("/vocab"), loadLog(), api("/vocab/folders").catch(() => [])]);
  } catch (e) {
    toast(e.message || String(e), { error: true });
    return null;
  }
  folders = sortFolders(folders);
  const player = snippetPlayer();
  const page = location.hash;
  const some = egg && egg() > 0 ? eggCards(words, log, egg(), { today: dayNumber(), perDay: newPerDay() }) : null;
  let ending = 0;
  const hatched = () => { // (the last card flies off, and a big find has its moment, before they close)
    if (ending || egg() > 0) return;
    const by = Date.now() + 8000;
    ending = setInterval(() => {
      if (document.querySelector(".rv .loot") && Date.now() < by) return;
      clearInterval(ending);
      if (view) view.close();
    }, 1100);
  };
  const view = openReview({
    words: some ? some.cards : words, allWords: words, log, extraNew: some ? some.extra : 0, onAnswer: some ? hatched : null, playSnippet: player.playSnippet, say: cardSayer(player.playSnippet),
    stopAudio: () => { try { player.stop(); } catch { /* nothing playing */ } stopDevice(); },
    onDelete: (v) => { const i = words.indexOf(v); if (i >= 0) words.splice(i, 1); },
    folders: () => folders,
    setFolder: async (w, uid, on) => {
      try {
        await api("/vocab/bulk-folders", { method: "POST", body: { ids: [w.id], add: on ? [uid] : [], remove: on ? [] : [uid] } });
        const set = new Set(w.folders || []);
        if (on) set.add(uid); else set.delete(uid);
        w.folders = [...set].sort();
        w.updated_at = Date.now() / 1000;
        return true;
      } catch (e) { toast(e.message, { error: true }); return false; }
    },
    newFolder: async () => {
      const name = await askName(t("New folder"), t("Name for the new folder"));
      if (!name) return null;
      try {
        const f = await api("/vocab/folders", { method: "POST", body: { name } });
        folders = sortFolders([...folders, f]);
        return f;
      } catch (e) { toast(e.message, { error: true }); return null; }
    },
    onClose: () => { try { player.stop(); } catch { /* nothing playing */ } if (onClose) backHere(page, onClose); },
  });
  return view;
}
