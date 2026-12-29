// The end of the cards in a game, on one papyrus card (prototype practice_cards; the owner's pick A, 2026-12-29), the fight
// standing still in the picture above. One large button, the thing to do now, with its reason over it, and the other choice
// under it; which is large: recommend.js. Content is one quiet line at the foot.
//
// "Add new words" (the owner, the same day: "you should select which folder it's from and then select as many cards as you
// want"): the card turns to the folders, then to the words of one, the suggested number ticked, and "Add 12 words and play"
// deals them as cards at once in the same fight. The learner's ready list is one of the folders; its words become cards
// only by that tap. Lists of thousands open at once: only the rows in sight are drawn (rowsFor).
// Vocab's own end screen is review.js finish.

import { t } from "../i18n.js";
import { icon as gameIcon, loadImage } from "../game/render.js";
import { loadCards, paper, urlOf } from "../game/cardart.js";

const el = (tag, cls, text = "") => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const button = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };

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
export const addText = (n) => (n === 1 ? t("Add 1 word and play") : t("Add {0} words and play", n));

/** The two ways on, the suggested one first: [what it does, its picture, its words]. */
export function finishRows({ canPlay = true, advice = { pick: "practice" } } = {}) {
  const fresh = ["add", "words", t("Add new words")], known = ["play", "battle", t("Practice what you know")];
  return !canPlay ? [fresh] : advice.pick === "new" ? [fresh, known] : [known, fresh];
}

/** The folders as the card lists them: the one used last first, then as the learner has them, those with nothing new last. */
export function folderOrder(list, last = "") {
  const rank = (f) => (!f.count ? 2 : f.id === last ? 0 : 1);
  return [...list].sort((a, b) => rank(a) - rank(b)); // (a stable sort: the learner's own order within each)
}
/** The quick choices for a folder of `n` words: as many of 5, 10 and 20 as it has more than, then all. */
export const quickPicks = (n) => [...[5, 10, 20].filter((k) => k < n), n];
/** The first and last row to draw (last not included) of `n` rows `rowH` high in a list `viewH` high scrolled to `top`. */
export function rowsFor(n, top, viewH, rowH, extra = 4) {
  const from = Math.max(0, Math.min(n, Math.floor(top / rowH) - extra));
  return [from, Math.min(n, Math.ceil((top + viewH) / rowH) + extra)];
}

const ROW = 48, LAST = "tamkeenAddFrom";
/** A row's words as large as fit in it: the meaning on two lines at most, smaller before it is ever cut. */
function fitRow(b) {
  const sense = b.lastElementChild, word = sense.previousElementSibling;
  for (const size of ["", "14px", "12px"]) { sense.style.fontSize = size; if (sense.scrollHeight <= ROW - 6) break; }
  for (const size of ["", "16px", "14px", "12px"]) { word.style.fontSize = size; if (word.scrollHeight <= ROW - 4 && word.scrollWidth <= word.clientWidth + 1) break; }
}

/**
 * Lay the card in `panel`. `o`:
 *   canPlay, advice, empty       finishRows' facts; `empty`: a learner with no words at all
 *   lang                         the language, under which the folder used last is kept
 *   folders                      [{id, name, count, words()}], words() -> [{word, meaning, of}] never asked yet
 *   ready()                      resolves to the ready list as one more of them, {id, name, count, words()}, or {note} why not,
 *                                or {name, go} a way out to it
 *   load(n)                      the reviews of the next two days with `n` more new words, when that is a lot (else 0)
 *   add(folder, words)           resolves to how many were added (0: it failed); the first is dealt by it
 *   play, content, leave         what those ways do
 */
export function finishCard(panel, o) {
  const root = el("div", "rv-finish"), sheet = el("i", "rvf-paper"), head = el("div", "rvf-head"), title = el("h2", ""), body = el("div", "rvf-body");
  sheet.setAttribute("aria-hidden", "true");
  const back = button("rvf-back", "←", () => backTo()); // (turned round by the stylesheet, right to left)
  back.title = t("Back");
  back.setAttribute("aria-label", t("Back"));
  head.append(back, title);
  root.append(sheet, head, body);
  let backTo = () => {}, ready = null, seen = null;
  const key = `${LAST}:${o.lang || ""}`;
  const lastUsed = () => { try { return localStorage.getItem(key) || ""; } catch { return ""; } };
  const side = (view, name, to = null) => {
    root.dataset.view = view;
    back.hidden = !to;
    backTo = to || (() => {});
    title.textContent = name;
    title.removeAttribute("translate");
    body.replaceChildren();
    if (seen) { seen.disconnect(); seen = null; }
  };
  const go = (pic, text, main, fn) => {
    const b = button(main ? "rvf-go main" : "rvf-go", "", fn);
    if (pic) b.innerHTML = gameIcon(pic, 32);
    b.append(el("span", "", text));
    return b;
  };
  const link = (text, fn) => button("rvf-link", text, fn);

  function done() {
    side("done", o.empty ? t("No words yet") : t("All cards done"));
    body.append(el("p", "", o.empty ? t("Learn a few new words to play with.") : reasonText(o.advice)));
    const acts = { play: o.play, add: () => folders() };
    finishRows(o).forEach(([act, pic, text], i) => body.append(go(pic, text, !i, acts[act])));
    const foot = el("div", "rvf-foot");
    foot.append(link(t("Find words in Content"), o.content));
    if (!o.canPlay) foot.append(link(t("Not now"), o.leave)); // (nothing to play with: never a dead end)
    body.append(foot, Object.assign(el("div", "rvf-finds"), { hidden: true })); // (the place for what was found: popups-redo's list)
    body.querySelector("button").focus({ preventScroll: true });
  }

  /** Step 1: which folder. The ready list comes in when it is there; without it the learner's own still work. */
  function folders() {
    side("folders", t("Which folder?"), done);
    const list = el("div", "rvf-list");
    body.append(list);
    const draw = (from) => {
      const at = list.scrollTop, all = folderOrder([...o.folders, ...(from && from.words ? [from] : [])], lastUsed());
      const rows = all.map((f) => {
        const b = button("rvf-row", "", () => words(f)), name = el("bdi", "", f.name), n = el("b", "", String(f.count));
        name.setAttribute("translate", "no");
        n.title = t("{0} new words", f.count);
        b.disabled = !f.count;
        b.append(name, n);
        return b;
      });
      if (!from) rows.push(el("p", "rvf-note", t("Finding your next words…")));
      else if (from.go) { const b = button("rvf-row", "", from.go); b.append(el("bdi", "", from.name)); rows.unshift(b); }
      else if (from.note) rows.push(el("p", "rvf-note", from.note));
      if (from && !all.some((f) => f.count) && !from.go) rows.push(link(t("Find words in Content"), o.content));
      list.replaceChildren(...rows);
      list.scrollTop = at;
    };
    draw(ready);
    if (!ready || ready.note) o.ready().then((r) => { ready = r; if (list.isConnected) draw(r); }); // (asked again after it failed)
  }

  /** Step 2: its words, as many as the player wants. */
  function words(f) {
    side("words", f.name, folders);
    title.setAttribute("translate", "no");
    const all = f.words(), on = new Set(), list = el("div", "rvf-list"), room = el("div", "rvf-room"), quick = el("div", "rvf-quick");
    for (let i = 0; i < Math.min(all.length, Math.max(1, o.advice.count)); i++) on.add(i);
    const says = el("p", "rvf-note"), add = go("", "", true, async () => {
      const chosen = [...on].sort((a, b) => a - b).map((i) => all[i]);
      add.disabled = back.disabled = true;
      add.lastElementChild.textContent = t("Adding the words…");
      try { localStorage.setItem(key, f.id); } catch { /* not kept */ }
      const n = await o.add(f, chosen);
      if (n || !root.isConnected) return;
      back.disabled = false;
      count();
      says.textContent = t("The words couldn't be added. Try again.");
    });
    says.setAttribute("role", "status");
    const picks = quickPicks(all.length).map((n) => {
      const b = button("rvf-pick", n === all.length ? t("All") : String(n), () => { on.clear(); for (let i = 0; i < n; i++) on.add(i); drawn = ""; draw(); count(); });
      b.dataset.n = n;
      return b;
    });
    quick.append(...picks);
    const count = () => {
      const n = on.size, heavy = o.load(n), first = [...on].every((i) => i < n);
      add.lastElementChild.textContent = n ? addText(n) : t("Pick some words");
      add.disabled = !n;
      says.textContent = heavy ? t("About {0} reviews in the next 2 days", heavy) : "";
      for (const b of picks) b.setAttribute("aria-pressed", String(first && Number(b.dataset.n) === n));
    };
    // (only the rows in sight are there: the room keeps the height of them all)
    let drawn = "";
    const draw = () => {
      const [from, to] = rowsFor(all.length, list.scrollTop, list.clientHeight || 400, ROW), k = `${from}/${to}`;
      if (k === drawn) return;
      drawn = k;
      const rows = [];
      for (let i = from; i < to; i++) {
        const w = all[i], b = button("rvf-word", "", () => { if (on.has(i)) on.delete(i); else on.add(i); b.setAttribute("aria-checked", String(on.has(i))); count(); });
        b.setAttribute("role", "checkbox");
        b.setAttribute("aria-checked", String(on.has(i)));
        b.style.top = `${i * ROW}px`;
        const word = el("bdi", "", w.word), sense = el("span", "", w.meaning);
        for (const x of [word, sense]) x.setAttribute("translate", "no");
        b.append(el("i", "rvf-tick"), word, sense);
        rows.push(b);
      }
      const held = document.activeElement && room.contains(document.activeElement) ? document.activeElement.style.top : "";
      room.replaceChildren(...rows);
      rows.forEach(fitRow);
      if (held) { const b = rows.find((x) => x.style.top === held); if (b) b.focus({ preventScroll: true }); }
    };
    room.style.height = `${all.length * ROW}px`;
    list.append(room);
    list.addEventListener("scroll", draw, { passive: true });
    body.append(quick, list, says, add);
    if (typeof ResizeObserver !== "undefined") { seen = new ResizeObserver(() => requestAnimationFrame(() => { if (list.isConnected) { drawn = ""; draw(); } })); seen.observe(list); }
    draw();
    count();
  }

  // the sheet itself, in whole pixels of the card art
  const paint = () => {
    const w = Math.floor(root.clientWidth / 2), h = Math.floor(root.clientHeight / 2), k = `finish/${w}/${h}`;
    if (w < 40 || h < 40 || sheet.dataset.key === k) return;
    const c = paper(w, h, "grove", { band: false, seal: "" });
    if (!c) return;
    sheet.dataset.key = k;
    sheet.style.backgroundImage = urlOf(c, k);
    root.classList.add("drawn");
  };
  panel.replaceChildren(root);
  done();
  Promise.resolve(loadCards(loadImage)).then(() => { if (root.isConnected) paint(); }).catch(() => {});
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => { if (root.isConnected) paint(); }).observe(root);
}
