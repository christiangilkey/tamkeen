// The end of the cards in a game, on one papyrus card (prototype practice_cards; the owner's pick A, 2026-12-29: "Let's go
// with your picks"): "Keep playing" large, "More words" under it, the fight standing still in the picture above. "More
// words" turns the same card over: learn new words, another folder, Content, and an arrow back. A player with nothing to
// practise yet has "More words" as the large one and a way back to the game. Vocab's own end screen is review.js finish.

import { t } from "../i18n.js";
import { icon as gameIcon, loadImage } from "../game/render.js";
import { loadCards, paper, urlOf } from "../game/cardart.js";

const el = (tag, cls, text = "") => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };

/** The words on the card for what there is: pure, for the tests. `view` "done" or "more". */
export function finishRows(view, { canPlay = false, left = 0, empty = false, folder = true } = {}) {
  if (view === "done") return canPlay ? [["play", "battle", t("Keep playing")], ["more", "words", t("More words")]] : [["more", "words", t("More words")], ["leave", "", t("Not now")]];
  return [
    ...(empty ? [["start", "", ""]] : left ? [["learn", "words", left === 1 ? t("Learn 1 new word") : t("Learn {0} new words", left)]] : []),
    ...(folder && !empty ? [["folder", "folder", t("Another folder")]] : []),
    ["content", "tv", t("Find in Content")],
  ];
}

/**
 * Lay the card in `panel`. `o`: finishRows' facts, `note` the line under the ways of "More words" (what becomes of the
 * fight when they lead out of it), `start` the button that adds the first words (an element), and what each way does:
 * play, learn, folderPick, content, leave.
 */
export function finishCard(panel, o) {
  const root = el("div", "rv-finish"), sheet = el("i", "rvf-paper"), head = el("div", "rvf-head"), title = el("h2", ""), body = el("div", "rvf-body");
  sheet.setAttribute("aria-hidden", "true");
  const back = el("button", "rvf-back", "←"); // (turned round by the stylesheet, right to left)
  back.type = "button";
  back.title = t("Back");
  back.setAttribute("aria-label", t("Back"));
  back.onclick = () => lay("done");
  head.append(back, title);
  root.append(sheet, head, body);
  const acts = { play: o.play, more: () => lay("more"), leave: o.leave, learn: o.learn, folder: o.folderPick, content: o.content };
  function lay(view) {
    root.dataset.view = view;
    back.hidden = view === "done";
    title.textContent = view === "more" ? t("More words") : o.empty ? t("No words yet") : t("All cards done");
    body.replaceChildren();
    if (view === "done") body.append(el("p", "", o.canPlay ? t("Practice cards keep the game going.") : t("Learn a few new words to play with.")));
    finishRows(view, o).forEach(([go, pic, text], i) => {
      if (go === "start") { body.append(o.start); return; }
      const b = el("button", i ? "rvf-go" : "rvf-go main");
      b.type = "button";
      b.dataset.go = go;
      if (pic) b.innerHTML = gameIcon(pic, 32);
      b.append(el("span", "", text));
      b.onclick = () => acts[go]();
      body.append(b);
    });
    if (view === "more" && o.note) body.append(el("p", "rvf-note", o.note));
    if (view === "done") body.append(Object.assign(el("div", "rvf-finds"), { hidden: true })); // (the place for what was found: popups-redo's list)
    const first = body.querySelector("button");
    if (first) first.focus({ preventScroll: true });
  }
  // the sheet itself, in whole pixels of the card art
  const paint = () => {
    const w = Math.floor(root.clientWidth / 2), h = Math.floor(root.clientHeight / 2), key = `finish/${w}/${h}`;
    if (w < 40 || h < 40 || sheet.dataset.key === key) return;
    const c = paper(w, h, "grove", { band: false, seal: "" });
    if (!c) return;
    sheet.dataset.key = key;
    sheet.style.backgroundImage = urlOf(c, key);
    root.classList.add("drawn");
  };
  panel.replaceChildren(root);
  lay("done");
  Promise.resolve(loadCards(loadImage)).then(() => { if (root.isConnected) paint(); }).catch(() => {});
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => { if (root.isConnected) paint(); }).observe(root);
}
