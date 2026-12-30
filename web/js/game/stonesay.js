// The battle's notices on the stone screen (prototype battle_stone; the hub, 2026-12-28: they keep clear of the creature, the
// card over its head and the warnings; two lines at most; gone after a few seconds).
//
//   fighting        on the vine under the picture: nothing of the fight is ever covered
//   a card is open  at the picture's foot beside Cancel, under the creature; where there is no room, or something warns, it
//                   waits, and is shown when the card has gone
//
//   the slot is a thing's button's (el.dataset.slot, adventure-ui.js) or a card is open: at the picture's foot too
//   told by a tap (the ground's square): in the slot whatever is there, till the next tap
//
//   newSay(el, {free}) -> {show(text, ms, icon, short), tell(text, ms), stop()}   `short`: said instead where the whole needs more than two lines
//     `el`: .live-wrap; `free()`: px of the picture's foot nothing important is in
import { h } from "../app.js";

/** px between a notice and what is under it. */
export const CLEAR = 8;
/** Not shorter than this when it comes back (ms): it has to be read from the start. */
export const LEAST = 1800;
/** Where a notice `high` px tall goes: "vine", "foot", or "" (it waits). */
export const spotFor = ({ now, free, high, wide = 999 }) => (now === "fight" ? "vine" : wide >= 170 && 2 * CLEAR + high <= free ? "foot" : "");

const SETTLE = 400;
export function newSay(el, { free = () => 0, clock = () => performance.now() } = {}) {
  const box = h(`<div class="st-say" dir="auto" role="status" hidden></div>`), words = h(`<span></span>`);
  box.append(words);
  el.append(box);
  let note = null, timer = 0; // {text, icon, left: ms still to be shown, since: when it came up, or 0}
  const gone = () => { clearTimeout(timer); note = null; box.hidden = true; delete el.dataset.told; removeEventListener("pointerdown", next, true); };
  const next = () => { if (note && note.told) gone(); };
  const off = () => { clearTimeout(timer); box.hidden = true; if (note && note.since) { note.left = Math.max(LEAST, note.left - (clock() - note.since)); note.since = 0; } };
  /** At the largest size that needs two lines at most. */
  function fit() {
    for (const s of note.told ? ["", "small", "small slim", "small slim tiny"] : ["", "small", "small slim"]) {
      box.className = `st-say at-${box.dataset.at}${s && ` ${s}`}`;
      if (words.getClientRects().length && words.offsetHeight <= 2.2 * parseFloat(getComputedStyle(words).lineHeight)) return true;
    }
    return false;
  }
  function put() {
    off();
    if (!note) return;
    const now = el.dataset.stone === "fight" || !el.dataset.stone ? (el.dataset.slot && !note.told ? "slot" : "fight") : el.dataset.stone;
    words.replaceChildren(...(note.icon ? [note.icon] : []), note.text);
    box.hidden = false;
    box.dataset.at = now === "fight" ? "vine" : "foot";
    let wide = 999;
    box.style.left = box.style.maxWidth = "";
    if (now !== "fight") { // (between what stands at the picture's foot: Cancel at one end, Step away at the other)
      const a = el.querySelector(".lb-arena").getBoundingClientRect(), o = el.getBoundingClientRect(), mid = a.left + a.width / 2;
      let x0 = a.left + CLEAR, x1 = a.right - CLEAR;
      for (const b of el.querySelectorAll(".lb-arena > :is(.card-cancel, .adv-leave, .adv-away, .st-shield, .lb-ground.small:not(.none), .adv-relic)")) { const r = b.getBoundingClientRect(); if (!r.width || a.bottom - r.bottom > 40) continue; if (r.left + r.width / 2 < mid) x0 = Math.max(x0, r.right + CLEAR); else x1 = Math.min(x1, r.left - CLEAR); }
      wide = x1 - x0;
      box.style.left = `${Math.round((x0 + x1) / 2 - o.left)}px`; box.style.maxWidth = `${Math.floor(wide)}px`;
    }
    let two = fit();
    if (!two && note.short) { words.replaceChildren(...(note.icon ? [note.icon] : []), note.short); two = fit(); }
    const tag = el.querySelector(".lb-arena > .lb-ground");
    if (tag) tag.classList.add("small"); // (one line at a time: the ground's name gives way)
    const at = now === "fight" || two ? spotFor({ now, free: free(), high: box.offsetHeight, wide }) : ""; // (longer than two lines beside Cancel: it waits)
    if (!at) { box.hidden = true; return; }
    note.since = clock();
    timer = setTimeout(gone, note.left);
  }
  const how = () => `${el.dataset.stone || ""}|${el.dataset.slot || ""}`;
  let was = how(); // (a card opens or goes)
  const seen = new MutationObserver(() => { const now = how(); if (now === was) return; was = now; if (note && note.told) { gone(); return; } if (now.startsWith("fight")) put(); else { off(); timer = setTimeout(put, SETTLE); } }); // (a card: once the picture has its new size and Cancel stands)
  seen.observe(el, { attributes: true, attributeFilter: ["data-stone", "data-slot"] });
  return {
    show(text, ms = 1800, icon = null, short = "") { if (note && note.told) gone(); note = { text, icon, short, left: ms, since: 0 }; put(); },
    /** Asked for by a tap; the same text again: gone. */
    tell(text, ms = 5000) { if ((el.dataset.stone || "fight") !== "fight") return; note = { text, icon: null, told: true, left: ms, since: 0 }; el.dataset.told = "yes"; put(); setTimeout(() => { if (note && note.told) addEventListener("pointerdown", next, true); }, 0); },
    up: () => !box.hidden,
    stop() { gone(); seen.disconnect(); box.remove(); },
  };
}
