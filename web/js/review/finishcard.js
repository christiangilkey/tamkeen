// The end of the cards in a game, on one papyrus card (prototype practice_cards; the owner's pick A, 2026-12-29: "Let's go
// with your picks"), the fight standing still in the picture above. One large button, the thing to do now, with its reason
// over it; the other choice under it; "More ways" for another folder or Content. Which is large: recommend.js (the owner,
// the same day: "make it really easy to add new words from the game when you run out, but also have it recommend whether
// you should learn new words or review the ones you already know based on your current goals").
//
// New words take one tap: they come as cards at once and the fight goes on. With none waiting the card turns to the next
// words of the learner's list, all ticked, and "Add 5 and play"; nothing is ever added without that tap.
// Vocab's own end screen is review.js finish.

import { t } from "../i18n.js";
import { icon as gameIcon, loadImage } from "../game/render.js";
import { loadCards, paper, urlOf } from "../game/cardart.js";

const el = (tag, cls, text = "") => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };

/** The reason, in one short line. Never a reproach. */
export function reasonText({ why, n = 0 }) {
  if (why === "today") return t("{0} left for today's goal", n);
  if (why === "behind") return t("You're a little behind your goal");
  if (why === "heavy") return t("Tomorrow has {0} reviews", n);
  if (why === "hard") return t("Some words were hard today");
  if (why === "done") return t("Today's goal is done");
  if (why === "light") return t("Tomorrow is a light day");
  if (why === "newdone") return t("Today's new words are done");
  if (why === "off") return t("Your new words are set to 0 a day");
  return t("Learn a few new words to play with.");
}
const learnText = (n) => (n === 1 ? t("Learn 1 new word") : t("Learn {0} new words", n));
export const addText = (n) => (n === 1 ? t("Add 1 word and play") : t("Add {0} words and play", n));

/** The ways on a side of the card: [what it does, its picture, its words]. `waiting`: saved words never asked yet. */
export function finishRows(view, { canPlay = true, advice = { pick: "practice", count: 5 }, waiting = 0, empty = false, folder = true } = {}) {
  if (view === "more") return [...(folder ? [["folder", "folder", t("Another folder")]] : []), ["content", "tv", t("Find in Content")]];
  if (empty) return [["start", "", ""]];
  const fresh = waiting ? ["learn", "words", learnText(Math.min(waiting, advice.count))] : ["suggest", "words", learnText(advice.count)];
  const known = ["play", "battle", t("Practice what you know")];
  return !canPlay ? [fresh] : advice.pick === "new" ? [fresh, known] : [known, fresh];
}

/**
 * Lay the card in `panel`. `o`: finishRows' facts, `note` the line under "More ways" (what becomes of the fight when they
 * lead out of it), `start` the button that adds a new learner's first words (an element), `suggest(n)` the words to offer
 * and `add(course, words)` (resolves to how many were added), and what each way does: play, learn, folderPick, content, leave.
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
  const acts = { play: o.play, learn: o.learn, suggest: () => offer(), folder: o.folderPick, content: o.content };
  let asked = 0; // (a list that comes after the player turned back is not shown)

  const way = ([go, pic, text], main) => {
    const b = el("button", main ? "rvf-go main" : "rvf-go");
    b.type = "button";
    b.dataset.go = go;
    if (pic) b.innerHTML = gameIcon(pic, 32);
    b.append(el("span", "", text));
    b.onclick = () => acts[go]();
    return b;
  };
  const link = (text, fn) => { const b = el("button", "rvf-link", text); b.type = "button"; b.onclick = fn; return b; };
  function side(view, name) {
    asked++;
    root.dataset.view = view;
    back.hidden = view === "done";
    title.textContent = name;
    body.replaceChildren();
  }
  const focus = () => { const b = body.querySelector("button"); if (b) b.focus({ preventScroll: true }); };

  function lay(view, line = "") {
    side(view, view === "more" ? t("More ways") : o.empty ? t("No words yet") : t("All cards done"));
    if (line) body.append(el("p", "", line));
    if (view === "done") body.append(el("p", "", o.empty ? t("Learn a few new words to play with.") : reasonText(o.advice)));
    finishRows(view, o).forEach((w, i) => body.append(w[0] === "start" ? o.start : way(w, !i && view === "done")));
    if (view === "more" && o.note) body.append(el("p", "rvf-note", o.note));
    if (view === "done") {
      const foot = el("div", "rvf-foot");
      foot.append(link(t("More ways"), () => lay("more")));
      if (!o.canPlay) foot.append(link(t("Not now"), o.leave)); // (nothing to play with: never a dead end)
      body.append(foot, Object.assign(el("div", "rvf-finds"), { hidden: true })); // (the place for what was found: popups-redo's list)
    }
    focus();
  }

  /** The next words of the learner's list, to be ticked off and added: their tap, never by itself. */
  async function offer() {
    side("list", t("New words"));
    body.append(el("p", "", t("Finding your next words…")));
    const mine = asked, r = await o.suggest(o.advice.count);
    if (mine !== asked || !root.isConnected) return;
    if (r.state !== "ok") { // (no internet, or no list for this language: the other ways, and back to the same fight)
      lay("more", r.state === "offline" ? t("You're offline. Your own folders still work.") : r.state === "failed" ? t("The word list couldn't be loaded.") : t("There is no ready list for you here."));
      return;
    }
    side("list", t("New words"));
    const list = el("div", "rvf-words"), out = new Set(), go = way(["add", "", ""], true), says = el("p", "rvf-note");
    says.setAttribute("role", "status");
    says.hidden = true;
    const count = () => { const n = r.words.length - out.size; go.lastElementChild.textContent = addText(n); go.disabled = !n; };
    for (const w of r.words) {
      const b = el("button", "rvf-word");
      b.type = "button";
      b.setAttribute("aria-pressed", "true");
      const word = el("bdi", "", w.word), sense = el("span", "", String(w.meaning || ""));
      word.setAttribute("translate", "no");
      sense.setAttribute("translate", "no");
      b.append(el("i", "rvf-tick"), word, sense);
      b.onclick = () => { if (out.has(w)) out.delete(w); else out.add(w); b.setAttribute("aria-pressed", String(!out.has(w))); count(); };
      list.append(b);
    }
    go.onclick = async () => {
      go.disabled = true;
      go.lastElementChild.textContent = t("Adding the words…");
      const n = await o.add(r.course, r.words.filter((w) => !out.has(w)));
      if (n || !root.isConnected) return;
      count();
      says.textContent = t("The words couldn't be added. Try again.");
      says.hidden = false;
    };
    count();
    // (two beside each other only while the meanings are short; more of them below: the foot of the list fades)
    list.classList.toggle("two", r.words.every((w) => String(w.meaning || "").length <= 24 && String(w.word).length <= 12));
    const below = () => list.classList.toggle("on", list.scrollHeight - list.clientHeight - list.scrollTop > 6);
    list.addEventListener("scroll", below, { passive: true });
    body.append(list, go, says);
    below();
    requestAnimationFrame(below);
    go.focus({ preventScroll: true });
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
