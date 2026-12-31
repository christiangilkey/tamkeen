// The docked reviewer dressed as an attack's papyrus card (prototype papyrus_cards; review.css .rp-dock.papyrus): the sheet
// lies in the reviewer's own card, so it flies, turns and is dragged with it, and reaches down under the answer buttons,
// which stand on it. Only looks: every part of the reviewer stays where and what it is.

import { ART_PX, CHECK, cardSet, paper, partUrl, urlOf } from "./cardart.js";

/** How many screen pixels a game pixel of the card is: ART_PX, and 2 at the most where there is little room (a small phone, one on its side). */
export const scaleOf = (w, h) => (!cardSet.fine && w >= 330 && h >= 370 ? ART_PX : Math.min(2, ART_PX));
/** The sheet's size in game pixels, `foot` px longer than the card. */
export const sheetOf = (cardW, cardH, foot, s) => ({ w: Math.floor(cardW / s), h: Math.floor((cardH + foot) / s) });

/** An answer's words in its button: as large as fit (the word 16 px, the line under it 12), on two lines before they are ever cut. */
export function fitLabel(x) {
  const room = x.parentElement.clientWidth - 16;
  if (!(room > 0) || x.dataset.room === `${room}/${x.textContent}`) return;
  x.dataset.room = `${room}/${x.textContent}`;
  x.style.whiteSpace = "nowrap";
  for (const size of x.localName === "small" ? ["12px"] : ["16px", "14px", "12px"]) {
    x.style.fontSize = size;
    if (x.scrollWidth <= room && x.offsetWidth <= room) return;
  }
  x.style.whiteSpace = "normal";
}

const DOWN = `<svg viewBox="0 0 9 6" width="18" height="12" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="M0 0h2v1h1v1h1v1h1v-1h1v-1h1v-1h2v2h-1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-1h-1z"/></svg>`;
/** Is there more of the card's side below its edge than a finger would notice? */
export const moreBelow = (face) => face.scrollHeight - face.clientHeight - face.scrollTop > 6;

const watch = new WeakMap();
/** Dress the dock `el` for an attack called `name`, the border in the colours of `element`, `seal` its own element's ("" none for
 *  either); again for its next card. A reading check on the card (pages/review.js, rv-checking) lies on a copper sheet, its attack's seal
 *  still at its head. */
export function dressCard(el, { element = "", seal = "", name = "" } = {}) {
  const card = el && el.querySelector && el.querySelector(".rv-card");
  if (!card || !card.append) return;
  let sheet = card.querySelector(".pc-paper"), band = card.querySelector(".pc-band");
  if (!sheet) {
    sheet = Object.assign(document.createElement("i"), { className: "pc-paper" });
    sheet.setAttribute("aria-hidden", "true");
    band = Object.assign(document.createElement("div"), { className: "pc-band" });
    band.append(document.createElement("strong"), document.createElement("span"));
    card.prepend(sheet);
    // (the notes, the folders and the other tools lie further down: an arrow says so until the end is reached; only a sign,
    // so what lies under it can still be pressed)
    const down = Object.assign(document.createElement("i"), { className: "pc-down", hidden: true, innerHTML: DOWN });
    down.setAttribute("aria-hidden", "true");
    card.append(band, down);
  }
  // (`name` a function, prototype card_words: what this card is for, asked again for each)
  const head = () => {
    if (typeof name !== "function") return;
    const s = band.firstChild, says = name(), kind = card.querySelector(".rv-kind"), side = says.side && !card.classList.contains("rv-checking") ? says.side : kind ? kind.textContent : "";
    if (s.textContent !== says.text) s.textContent = says.text;
    if (side && band.lastChild.textContent !== side) band.lastChild.textContent = side;
    s.style.whiteSpace = "nowrap";
    for (const [face, size] of [["", ""], ["", "13px"], ["", "12px"], ["var(--ui-font)", "13px"], ["var(--ui-font)", "12px"], ["var(--ui-font)", "11px"]]) { s.style.fontFamily = face; s.style.fontSize = size; if (s.scrollWidth <= s.clientWidth + 1) return; }
    s.style.whiteSpace = "normal";
  };
  if (typeof name !== "function") band.firstChild.textContent = name;
  const called = () => { const kind = card.querySelector(".rv-kind"); if (typeof name !== "function" && kind && band.lastChild.textContent !== kind.textContent) band.lastChild.textContent = kind.textContent; head(); }; // (new word, review, reading check: the reviewer's own word for it, up in the band)
  called();
  band.classList.toggle("sealed", !!seal);
  for (const [k, v] of [["show", "button_show"], ["no", "button_no"], ["yes", "button_yes"]]) el.style.setProperty(`--pc-${k}`, partUrl(v));
  const fit = () => { for (const x of el.querySelectorAll(".rv-actions button > :is(span, small)")) fitLabel(x); };
  const lay = () => {
    const actions = el.querySelector(".rv-actions"), wrap = card.offsetParent, stage = wrap && wrap.offsetParent;
    if (!actions || !stage || !card.offsetWidth) return;
    const s = scaleOf(el.clientWidth, el.clientHeight), wide = card.offsetWidth; // (both read before either is written: each write has the whole card styled anew)
    el.style.setProperty("--pc-s", `${s}px`);
    el.style.setProperty("--pc-w", `${wide}px`);
    fit();
    const end = actions.offsetHeight ? actions.offsetTop + actions.offsetHeight - (parseFloat(getComputedStyle(actions).paddingBottom) || 0) + (cardSet.fine ? 13 : 9) * s : 0;
    const foot = Math.max(0, Math.round(end - (stage.offsetTop + wrap.offsetTop + card.offsetTop + card.offsetHeight)));
    const { w, h } = sheetOf(card.offsetWidth, card.offsetHeight, foot, s), rtl = getComputedStyle(el).direction === "rtl";
    const tone = card.classList.contains("rv-checking") ? CHECK : element, key = `paper/${w}/${h}/${tone}/${seal}/${rtl}/${s}`;
    el.style.setProperty("--pc-foot", `${foot}px`);
    sheet.style.width = `${w * s}px`;
    sheet.style.height = `${h * s}px`;
    if (sheet.dataset.key === key) return;
    const c = paper(w, h, tone, { seal, rtl });
    if (!c) return;
    sheet.dataset.key = key;
    sheet.style.backgroundImage = urlOf(c, key);
  };
  const face = card.querySelector(".rv-scroll"), down = card.querySelector(".pc-down");
  const below = () => { const no = !moreBelow(face); if (down.hidden !== no) down.hidden = no; };
  const old = watch.get(el);
  if (old) old.disconnect();
  if (typeof ResizeObserver !== "undefined") {
    const o = new ResizeObserver(lay);
    for (const x of [el, card, el.querySelector(".rv-actions")]) if (x) o.observe(x);
    // (the answers come into the same place as Show the word: nothing changes its size, so new buttons are watched for)
    const buttons = el.querySelector(".rv-actions"), m = buttons && typeof MutationObserver !== "undefined" && new MutationObserver(fit);
    if (m) m.observe(buttons, { childList: true });
    const size = new ResizeObserver(below), sides = m && face && new MutationObserver(() => { size.disconnect(); for (const x of [face, face.firstElementChild]) if (x) size.observe(x); below(); called(); lay(); });
    if (sides) { sides.observe(face, { childList: true }); size.observe(face); if (face.firstElementChild) size.observe(face.firstElementChild); face.addEventListener("scroll", below, { passive: true }); }
    watch.set(el, { disconnect() { o.disconnect(); size.disconnect(); if (m) m.disconnect(); if (sides) { sides.disconnect(); face.removeEventListener("scroll", below); } } });
  }
  lay();
}
