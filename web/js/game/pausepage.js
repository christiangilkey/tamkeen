// The pause page of a fight (prototype pause_page; Chris, 2026-12-30: "It needs to be like properly separated and legible,
// and kernings should be good, and padding should be good"). One even dark face inside the stone's frame, no cracks behind
// words. From top to bottom: the title, rows of one height that open something, what can be set, and at the foot, under the
// thumb and always in sight, the two ways on. What is read is in the app's reading font; the pixel font has the title and
// the buttons, at whole sizes of its own pixels (pageLook). Its look: css/stone.css, .pp.

import { h } from "../app.js";
import { openModal } from "../components/modal.js";
import { icon } from "../icons.js";
import { t } from "../i18n.js";
import { feature } from "../prototype.js";
import { SHARE_MAX, SHARE_STEP, readingShare, setReadingShare } from "../review/readsched.js";
import { readingShareOn } from "../components/readingshare.js";
import { pixelUnit } from "../pixelicons.js";

export const pausePageOn = () => feature("pause_page");

/** The pixel font draws a letter's pixel 1/11 of its size: these sizes make that a whole number of the screen's own. */
export const PIXEL_FONT = 11;
export function pageLook(back, dpr = window.devicePixelRatio || 1) {
  back.classList.add("pp");
  back.style.setProperty("--pp-title", `${PIXEL_FONT * pixelUnit(dpr, 2)}px`);
  back.style.setProperty("--pp-button", `${(PIXEL_FONT * Math.ceil(dpr * 1.3)) / dpr}px`);
}

/** How to walk, for what the player holds: "touch", "pad" or "keys". */
export const walkWords = (device) => (device === "touch" ? t("Tap or drag to walk.")
  : device === "pad" ? t("Walk with the left stick or the D-pad.") : t("Walk with W A S D or the arrow keys, or click where to go."));

let ids = 0;
/** A part with a name, what it is set to, and the control under them. */
function part(name, about = "") {
  const id = `pp-${++ids}`, el = h(`<section class="pp-part"><div class="pp-name"><b id="${id}"></b><span class="pp-value" translate="no"></span></div><p class="pp-about" id="${id}-about"></p></section>`);
  el.querySelector("b").textContent = name;
  if (about) el.querySelector("p").textContent = about; else el.querySelector("p").remove();
  return { el, id, value: el.querySelector(".pp-value") };
}

/** Reading checks: how many of the cards, from none to the most there can be, both ends said. */
export function checksPart() {
  if (!readingShareOn() || !feature("reading_in_games")) return null;
  const p = part(t("Reading checks"), t("Extra cards: read a word in a sentence."));
  const slider = h(`<input type="range" min="0" max="${SHARE_MAX}" step="${SHARE_STEP}" aria-labelledby="${p.id}" aria-describedby="${p.id}-about">`);
  const ends = h(`<div class="pp-ends" aria-hidden="true"><span></span><span></span></div>`);
  ends.firstElementChild.textContent = t("{0}%", 0); ends.lastElementChild.textContent = t("{0}%", SHARE_MAX);
  const paint = () => {
    const n = Number(slider.value), says = n ? t("{0}%", n) : t("Off");
    p.value.textContent = says; slider.setAttribute("aria-valuetext", says); slider.style.setProperty("--full", `${(n / SHARE_MAX) * 100}%`);
  };
  slider.value = String(readingShare());
  slider.oninput = () => { setReadingShare(slider.value); paint(); };
  paint();
  p.el.append(slider, ends);
  return p.el;
}

/** Hints in fights: one of three, side by side. `hints` {level, levels, set(id)}. */
function hintsPart(hints) {
  const p = part(t("Hints in fights")), row = h(`<div class="pp-three" role="group" aria-labelledby="${p.id}"></div>`), names = { all: t("All"), fewer: t("Fewer"), off: t("Off") };
  for (const id of hints.levels) {
    const b = h(`<button type="button"></button>`);
    b.textContent = names[id]; b.setAttribute("aria-pressed", String(hints.level === id));
    b.onclick = () => { hints.set(id); for (const q of row.children) q.setAttribute("aria-pressed", String(q === b)); };
    row.append(b);
  }
  p.el.append(row);
  return p.el;
}

/**
 * Open it. `leave`, `stay`: the two buttons' words; `help`: how to play, a text for each paragraph; `helpFirst`: opened at
 * that; `checks`: with the reading checks; `words(modal)`: opens Change words; `ground`: what the ground here does;
 * `hints`: bosshints-ui.js forPause; `dress(el)`: the battle's own stone. Resolves to true to leave.
 */
export function pausePage({ leave, stay, help, helpFirst = false, checks = false, words = null, ground = "", hints = null, crew = null, dress }) {
  return new Promise((resolve) => {
    let go = false;
    const m = openModal({ title: t("Paused"), onClose: () => resolve(go) });
    pageLook(m.el);
    const main = h(`<div class="pp-main"><div class="pp-rows"></div></div>`), how = h(`<div class="pp-main pp-help" tabindex="-1" hidden></div>`), rows = main.firstElementChild;
    const row = (name, press) => {
      const b = h(`<button type="button" class="pp-row"><span></span>${icon("chevron", 16)}</button>`);
      b.firstElementChild.textContent = name; b.onclick = () => press(b);
      rows.append(b);
      return b;
    };
    if (words) row(t("Change words"), () => words(m));
    const back = h(`<button type="button" class="pp-row pp-back">${icon("chevron", 16)}<span></span></button>`);
    back.lastElementChild.textContent = t("Back");
    how.append(back);
    for (const line of help) { const p = h(`<p></p>`); p.textContent = line; how.append(p); }
    const show = (on) => { main.hidden = on; how.hidden = !on; m.setTitle(on ? t("How to play") : t("Paused")); m.body.scrollTop = 0; };
    const toHelp = row(t("How to play"), () => { show(true); how.focus(); });
    back.onclick = () => { show(false); toHelp.focus(); };
    if (hints && hints.can()) {
      const said = h(`<p class="pp-said" dir="auto" aria-live="polite" hidden></p>`);
      const b = row(t("Hint for this place"), () => {
        const s = hints.ask();
        if (!s) return;
        said.textContent = s; said.hidden = false;
        b.firstElementChild.textContent = t("A plainer hint");
        if (!hints.can()) { b.hidden = true; said.tabIndex = -1; said.focus(); }
      });
      rows.append(said);
    }
    if (ground) { const p = part(t("The ground here"), ground); main.append(p.el); }
    if (crew && crew.length) { const p = part(t("Muffles with you"), crew[0]); for (const line of crew.slice(1)) { const q = h(`<p class="pp-about"></p>`); q.textContent = line; p.el.append(q); } main.append(p.el); }
    const share = checks ? checksPart() : null;
    if (share) main.append(share);
    if (hints) main.append(hintsPart(hints));
    const foot = h(`<div class="confirm-buttons"><button type="button" class="ghost"></button><button type="button" class="primary"></button></div>`);
    foot.firstElementChild.textContent = leave; foot.lastElementChild.textContent = stay;
    foot.firstElementChild.onclick = () => { go = true; m.close(); };
    foot.lastElementChild.onclick = () => m.close();
    m.body.append(main, how);
    m.body.after(foot); // (outside what scrolls: always in sight)
    if (helpFirst) show(true);
    dress(m.el);
    foot.lastElementChild.focus({ preventScroll: true });
  });
}
