// "Change words": which words the games ask, chosen in a window of its own, from the pause page, the Words tile on Home and
// Adventure's roads (Chris, 2026-12-30, of the old one between two zones: "This screen does not match our game design").
// The same papyrus card as "All cards done" (review/finishcard.js) and the same choices, on the battles' carved stone. A
// choice counts from the next card on; nothing else is asked, and closing it changes nothing.
//
// The old choices (the newest 100, all-time, those due) made no difference to flashcards, which come from every word when
// they are due: a folder is the one that does.

import { api } from "../app.js";
import { t } from "../i18n.js";
import { openModal } from "../components/modal.js";
import { dayNumber } from "../review/fsrs.js";
import { plan, states, uidOf } from "../review/deck.js";
import { finishCard } from "../review/finishcard.js";
import { gameWords } from "../review/gamewords.js";
import { keepGoing } from "../review/keepgoing.js";
import { langLog } from "../review/longgoal.js";
import { openGoalEditor } from "../review/longgoalview.js";
import { CONTENT_WORDS } from "../review/morewords.js";
import { sortFolders } from "../review/vocabedit.js";
import { loadLog, newPerDay } from "../pages/review.js";
import { getGame, saveGame } from "./game.js";
import { chosenSet } from "./reviewplay.js";
import { loadImage } from "./render.js";
import { battlePicks, setBattlePicks } from "./rules.js";
import { endWall, loadStone } from "./stonelook.js";

/**
 * Open it. `picked()`: a choice was made (the window has closed); `closed()`: it is gone, whatever was done;
 * `leaveTo(hash)`: how the place is left for Content (a fight asks first); `extra`: something of the place's own under the choices.
 */
export function openChangeWords({ picked = () => {}, closed = () => {}, leaveTo = (hash) => { location.hash = hash; }, extra = null } = {}) {
  let chose = false, stop = () => {};
  const again = () => { if (m.el.isConnected) lay(); };
  const m = openModal({ title: t("Change words"), cls: "cw-back", onClose: () => { stop(); window.removeEventListener("tamkeen:goal", again); closed(); if (chose) picked(); } });
  const wait = document.createElement("p");
  wait.className = "cw-wait";
  wait.setAttribute("role", "status");
  wait.textContent = t("Loading your words…");
  m.body.append(wait);
  Promise.resolve(loadStone(loadImage)).then(() => { if (m.el.isConnected) stop = wall(m.el); }).catch(() => {});
  let vocab = [], log = {}, folders = [];
  const done = () => { chose = true; m.close(); };
  function lay() {
    const game = getGame(), cards = states(log), chosen = chosenSet(vocab, game, folders), words = chosen ? [...chosen.words] : vocab;
    const going = keepGoing({ words: () => vocab, pool: () => (chosen ? chosen.words : null) });
    const pickFolder = {
      now: () => (chosen ? battlePicks(game) : []),
      set(id) {
        if (id) { setBattlePicks(game, [id]); game.battleMode = "folder"; } else if (game.battleMode === "folder") game.battleMode = "last100";
        saveGame();
        const now = chosenSet(vocab, game, folders);
        words.splice(0, words.length, ...(now ? now.words : vocab.slice()));
        return plan(words, cards, dayNumber(), 0).due.length > 0 || words.some((v) => cards.has(uidOf(v)));
      },
      added(made) { // (their folder is one of those chosen from now on, or they would never come)
        const ids = made.length ? made[0].folders || [] : [];
        if (chosen && ids.length && !battlePicks(game).some((x) => ids.includes(x))) { setBattlePicks(game, [...battlePicks(game), ids[0]]); saveGame(); }
      },
    };
    const o = gameWords({ words, allWords: vocab, log, cards, perDay: newPerDay(), keepGoing: going, pickFolder, folders, begin: done, open: () => m.el.isConnected,
      deal: (list) => { going.pick(list.map(uidOf)); done(); }, setGoal: () => openGoalEditor(null, langLog(log, vocab)) });
    finishCard(m.body, { ...o, due: plan(words, cards, dayNumber(), 0).due.length, extra, content: () => { m.close(); leaveTo(CONTENT_WORDS); }, leave: () => m.close() });
  }
  Promise.all([api("/vocab"), loadLog(), api("/vocab/folders").catch(() => [])]).then(([v, l, f]) => {
    if (!m.el.isConnected) return;
    vocab = v; log = l; folders = sortFolders(Array.isArray(f) ? f : []);
    window.addEventListener("tamkeen:goal", again); // (a goal set from here: it comes back with it)
    lay();
  }).catch(() => { if (wait.isConnected) wait.textContent = t("Your words couldn't be loaded. Try again."); });
  return m;
}

/** The carved stone behind it: the vine over the slab the papyrus lies on, as at a fight's end. Returns the way to stop. */
function wall(back) {
  const canvas = document.createElement("canvas"), box = back.querySelector(".modal-box");
  canvas.className = "cw-wall";
  canvas.setAttribute("aria-hidden", "true");
  back.prepend(canvas);
  back.classList.add("cw-stone");
  let was = "";
  const lay = () => {
    const step = 2, W = Math.ceil(back.clientWidth / step), H = Math.ceil(back.clientHeight / step), r = box.getBoundingClientRect(), at = back.getBoundingClientRect();
    const slab = { x: Math.floor((r.left - at.left) / step), y: Math.floor((r.top - at.top) / step), w: Math.round(r.width / step), h: Math.round(r.height / step) }, key = JSON.stringify([W, H, slab]);
    if (key === was || !W || !H) return;
    was = key;
    endWall(canvas, { W, H, slab, mood: "", step, calm: true });
  };
  lay();
  const seen = new ResizeObserver(lay);
  for (const n of [back, box]) seen.observe(n);
  return () => seen.disconnect();
}
