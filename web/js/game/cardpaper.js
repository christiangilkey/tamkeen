// The docked reviewer dressed as an attack's papyrus card (prototype papyrus_cards; review.css .rp-dock.papyrus): the sheet
// lies in the reviewer's own card, so it flies, turns and is dragged with it, and reaches down under the answer buttons,
// which stand on it. Only looks: every part of the reviewer stays where and what it is.

import { paper, partUrl, urlOf } from "./cardart.js";

/** How many screen pixels a game pixel of the card is: 3, or 2 where there is little room (a small phone, one on its side). */
export const scaleOf = (w, h) => (w >= 330 && h >= 370 ? 3 : 2);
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

const watch = new WeakMap();
/** Dress the dock `el` for an attack called `name`, the border in the colours of `element`, `seal` its own element's ("" none for
 *  either); again for its next card. */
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
    card.append(band);
  }
  const kind = card.querySelector(".rv-kind");
  band.firstChild.textContent = name;
  if (kind) band.lastChild.textContent = kind.textContent; // (new word, review: the reviewer's own word for it, up in the band)
  band.classList.toggle("sealed", !!seal);
  for (const [k, v] of [["show", "button_show"], ["no", "button_no"], ["yes", "button_yes"]]) el.style.setProperty(`--pc-${k}`, partUrl(v));
  const fit = () => { for (const x of el.querySelectorAll(".rv-actions button > :is(span, small)")) fitLabel(x); };
  const lay = () => {
    const actions = el.querySelector(".rv-actions"), wrap = card.offsetParent, stage = wrap && wrap.offsetParent;
    if (!actions || !stage || !card.offsetWidth) return;
    fit();
    const s = scaleOf(el.clientWidth, el.clientHeight);
    el.style.setProperty("--pc-s", `${s}px`);
    el.style.setProperty("--pc-w", `${card.offsetWidth}px`);
    const end = actions.offsetHeight ? actions.offsetTop + actions.offsetHeight - (parseFloat(getComputedStyle(actions).paddingBottom) || 0) + 9 * s : 0;
    const foot = Math.max(0, Math.round(end - (stage.offsetTop + wrap.offsetTop + card.offsetTop + card.offsetHeight)));
    const { w, h } = sheetOf(card.offsetWidth, card.offsetHeight, foot, s), rtl = getComputedStyle(el).direction === "rtl";
    const key = `paper/${w}/${h}/${element}/${seal}/${rtl}`;
    el.style.setProperty("--pc-foot", `${foot}px`);
    sheet.style.width = `${w * s}px`;
    sheet.style.height = `${h * s}px`;
    if (sheet.dataset.key === key) return;
    const c = paper(w, h, element, { seal, rtl });
    if (!c) return;
    sheet.dataset.key = key;
    sheet.style.backgroundImage = urlOf(c, key);
  };
  const old = watch.get(el);
  if (old) old.disconnect();
  if (typeof ResizeObserver !== "undefined") {
    const o = new ResizeObserver(lay);
    for (const x of [el, card, el.querySelector(".rv-actions")]) if (x) o.observe(x);
    // (the answers come into the same place as Show the word: nothing changes its size, so new buttons are watched for)
    const buttons = el.querySelector(".rv-actions"), m = buttons && typeof MutationObserver !== "undefined" && new MutationObserver(fit);
    if (m) m.observe(buttons, { childList: true });
    watch.set(el, { disconnect() { o.disconnect(); if (m) m.disconnect(); } });
  }
  lay();
}
