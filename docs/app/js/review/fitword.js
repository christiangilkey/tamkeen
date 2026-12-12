// The review card's big texts (the word on the back, the meaning on the front) made smaller until their
// longest word fits the card's width, so a word is never broken in the middle ("desped / ir", the owner's
// phone, 2026-12-12). A phrase still wraps between its words. Only below MIN px may a very long word
// break (the CSS's overflow-wrap). Shared by the desktop app, the phone and the web app (pages/review.js).

export const MIN = 18;

/** The words of `el`'s text as shown, without readings drawn over it (furigana / pinyin in <rt>). */
function wordsOf(el) {
  const copy = el.cloneNode(true);
  for (const rt of copy.querySelectorAll("rt, rp")) rt.remove();
  return copy.textContent.split(/\s+/u).filter(Boolean);
}

/** The font size (px) at which the widest of `widths` (measured at `size`) fits `room`, or `size` when it
 * fits already; never under `min`. */
export function fittedSize(size, widths, room, min = MIN) {
  const widest = Math.max(0, ...widths);
  if (!(room > 0) || !(size > 0) || widest <= room) return size;
  return Math.max(min, Math.floor((size * room / widest) * 0.97));  // (a little spare: rounding, a bold last letter)
}

/** Fit `el` (see the top). Safe to call again (a resize, a font that loaded, vowels added): it starts each
 * time from the size the page gave it. */
export function fitWidth(el, { min = MIN } = {}) {
  if (!el || !el.isConnected || el.hidden) return;
  if (!("fitBase" in el.dataset)) el.dataset.fitBase = el.style.fontSize || "";
  el.style.fontSize = el.dataset.fitBase;
  const cs = getComputedStyle(el);
  const room = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  const words = wordsOf(el);
  if (!(room > 0) || !words.length) return;
  // Each word measured on one line in the element's own font (offsetWidth: the card's turning and its
  // entrance animation scale it on screen, not in layout).
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;pointer-events:none";
  el.append(probe);
  const widths = words.map((w) => { probe.textContent = w; return probe.offsetWidth; });
  probe.remove();
  const size = parseFloat(cs.fontSize);
  const fitted = fittedSize(size, widths, room, min);
  if (fitted !== size) el.style.fontSize = `${fitted}px`;
}
