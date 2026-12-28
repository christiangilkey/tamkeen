// The battle's notices on the stone screen (prototype battle_stone; the hub, 2026-12-28: they keep clear of the creature, the
// card over its head and the warnings; two lines at most; gone after a few seconds).
//
//   fighting        on the vine under the picture: nothing of the fight is ever covered
//   a card is open  at the top of the picture beside the little map, where there is room over everything that matters;
//                   where there isn't, it waits, and is shown when the card has gone
//
//   newSay(el, {free}) -> {show(text, ms, icon), stop()}   `el`: .live-wrap; `free()`: px of the picture's top nothing important is in
import { h } from "../app.js";

/** px between a notice and what is under it. */
export const CLEAR = 8;
/** Not shorter than this when it comes back (ms): it has to be read from the start. */
export const LEAST = 1800;
/** Where a notice `high` px tall goes: "vine", "top", or "" (it waits). */
export const spotFor = ({ now, free, high, down }) => (now === "fight" ? "vine" : down + high + CLEAR <= free ? "top" : "");

export function newSay(el, { free = () => 0, clock = () => performance.now() } = {}) {
  const box = h(`<div class="st-say" dir="auto" role="status" hidden></div>`), words = h(`<span></span>`);
  box.append(words);
  el.append(box);
  let note = null, timer = 0; // {text, icon, left: ms still to be shown, since: when it came up, or 0}
  const off = () => { clearTimeout(timer); box.hidden = true; if (note && note.since) { note.left = Math.max(LEAST, note.left - (clock() - note.since)); note.since = 0; } };
  /** At the largest size that needs two lines at most. */
  function fit() {
    for (const s of ["", "small", "small slim"]) {
      box.className = `st-say at-${box.dataset.at}${s && ` ${s}`}`;
      if (words.getClientRects().length && words.offsetHeight <= 2.2 * parseFloat(getComputedStyle(words).lineHeight)) return;
    }
  }
  function put() {
    off();
    if (!note) return;
    const now = el.dataset.stone || "fight";
    words.replaceChildren(...(note.icon ? [note.icon] : []), note.text);
    box.hidden = false;
    box.dataset.at = now === "fight" ? "vine" : "top";
    fit();
    const at = spotFor({ now, free: free(), high: box.offsetHeight, down: 6 });
    if (!at) { box.hidden = true; return; }
    note.since = clock();
    timer = setTimeout(() => { note = null; box.hidden = true; }, note.left);
  }
  let was = el.dataset.stone || ""; // (a card opens or goes)
  const seen = new MutationObserver(() => { const now = el.dataset.stone || ""; if (now !== was) { was = now; put(); } });
  seen.observe(el, { attributes: true, attributeFilter: ["data-stone"] });
  return {
    show(text, ms = 1800, icon = null) { note = { text, icon, left: ms, since: 0 }; put(); },
    stop() { clearTimeout(timer); seen.disconnect(); box.remove(); },
  };
}
