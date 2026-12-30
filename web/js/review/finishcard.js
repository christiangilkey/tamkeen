// The end of the cards in a game, on one papyrus card (prototype practice_cards; the owner's pick A, 2026-12-29), the fight
// standing still in the picture above. At the top the learner's goal and how far it is ("communicate clearly what your goal
// is and your progress in it"); then three choices in the owner's words ("the find new cards, the pick from a folder, or
// practice same cards. I feel like that clearly communicates what each thing does"): the one to do now is large and says why
// (recommend.js); the others keep their order under it.
//
//   Find new cards      Content's own word lists (wordlists.js) by their sections, then the words of one, as many as one
//                       wants, the suggested number ticked; "Add 12 words and play" makes them cards as Content does and
//                       deals them at once in the same fight. Words saved but never started come first, one tap away.
//   Pick from a folder  the learner's folders with what is due and new in each: what the games deal from now on (the same
//                       setting as Game words, battle-ui.js).
//   Practice same cards the words already learned (keepgoing.js).
// Nothing is added but by that one button. Lists of thousands open at once: only the rows in sight are drawn (rowsFor).
// Vocab's own end screen is review.js finish.

import { t } from "../i18n.js";
import { icon as gameIcon, loadImage } from "../game/render.js";
import { loadCards, paper, urlOf } from "../game/cardart.js";

const el = (tag, cls, text = "") => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const button = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };

/** Why the large button is the one to press, in one line that follows from the goal above it. Never a reproach. */
export function reasonText({ why, n = 0 }) {
  if (why === "today") return n === 1 ? t("1 more word reaches today's goal") : t("{0} more words reach today's goal", n);
  if (why === "behind") return n === 1 ? t("You're 1 day behind: new words catch you up") : t("You're {0} days behind: new words catch you up", n);
  if (why === "heavy") return t("{0} reviews are coming tomorrow, so no new words now", n);
  if (why === "hard") return t("You missed {0} of your words today", n);
  if (why === "done") return t("Goal reached! Practice makes them stick");
  if (why === "light") return n === 0 ? t("No reviews tomorrow, so there's room for new words") : n === 1 ? t("Only 1 review tomorrow, so there's room for new words") : t("Only {0} reviews tomorrow, so there's room for new words", n);
  if (why === "tomorrow") return t("{0} reviews tomorrow, so practice is enough today", n);
  if (why === "enough") return t("You learned {0} new words today. Practice makes them stick", n);
  return t("Your first words to play with");
}
const GOAL = { learned: (n) => (n === 1 ? t("Today's goal: 1 new word") : t("Today's goal: {0} new words", n)), reviews: (n) => t("Today's goal: {0} reviews", n), minutes: (n) => t("Today's goal: {0} minutes", n) };
export const addText = (n) => (n === 1 ? t("Add 1 word and play") : t("Add {0} words and play", n));

/** The ways on, the suggested one first, the others always in the same order: [what it does, its picture, its words, what that is]. */
export function finishRows({ canPlay = true, folders = true, icon = "battle", advice = { pick: "practice" } } = {}) {
  const ways = [["find", "words", t("Find new cards"), t("From the word lists")], ["folder", "folder", t("Pick from a folder"), t("Your own folders")], ["play", icon, t("Practice same cards"), t("Words you already know")]]
    .filter(([act]) => (act === "play" ? canPlay : act === "folder" ? folders : true));
  const first = ways.find(([act]) => act === (canPlay && advice.pick !== "new" ? "play" : "find"));
  return [first, ...ways.filter((w) => w !== first)];
}

/** The quick choices for a section of `n` words: as many of 5, 10 and 20 as it has more than, then all. */
export const quickPicks = (n) => [...[5, 10, 20].filter((k) => k < n), n];
/** The first and last row to draw (last not included) of `n` rows `rowH` high in a list `viewH` high scrolled to `top`. */
export function rowsFor(n, top, viewH, rowH, extra = 4) {
  const from = Math.max(0, Math.min(n, Math.floor(top / rowH) - extra));
  return [from, Math.min(n, Math.ceil((top + viewH) / rowH) + extra)];
}

const ROW = 48, LAST = "tamkeenFindIn";
let barWas = null; // the goal's bar as it was last seen, {key, done}: it moves on from there
/** A row's words as large as fit in it: the meaning on two lines at most, smaller before it is ever cut. */
function fitRow(b) {
  const sense = b.querySelector("span"), word = b.querySelector("bdi");
  for (const size of ["", "14px", "12px"]) { sense.style.fontSize = size; if (sense.scrollHeight <= ROW - 6) break; }
  for (const size of ["", "16px", "14px", "12px"]) { word.style.fontSize = size; if (word.scrollHeight <= ROW - 4 && word.scrollWidth <= word.clientWidth + 1) break; }
}

/** The goal and its count on one line, smaller where they need it; two lines only for the longest at the smallest. */
function fitGoal(line) {
  const says = line.firstElementChild;
  says.style.whiteSpace = "nowrap";
  for (const size of ["", "15px", "14px", "13px", "12px"]) { line.style.fontSize = size; if (line.scrollWidth <= line.clientWidth) return; }
  says.style.whiteSpace = "";
}

/**
 * Lay the card in `panel`. `o`:
 *   icon                         the game's picture (swords in a fight, a rod at the pond)
 *   canPlay, advice, empty       the facts (recommend.js); `empty`: a learner with no words at all
 *   goal                         {key, kind, done, target}: today's part of the goal, or null; `long`: {text, state} of the long-term
 *                                one, or null; neither: "No goal yet" and `setGoal()`
 *   lang                         the language, under which the list opened last is kept
 *   saved                        how many saved words wait in what the games deal from, and `learn()`: deal the first of them
 *   folders                      [{id, name, own, due, fresh, count, on}] ("": every word), and `folder(id)`: deal from it from now on
 *   lists()                      wordlists.js wordLists; `open(list, onPart)`: openList
 *   load(n)                      the reviews of the next two days with `n` more new words, when that is a lot (else 0)
 *   add(opened, section, words)  resolves to how many were added (0: it failed); the first is dealt by it
 *   play, content, leave         what those ways do
 *   due                          only for "Change words" (game/changewords.js): how many cards are still due in what the games deal from; `extra`:
 *                                something of its own under the ways
 *   finds(into)                  puts what was found since the last list into `into`; true when there was something
 */
export function finishCard(panel, o) {
  const root = el("div", "rv-finish"), sheet = el("i", "rvf-paper"), head = el("div", "rvf-head"), title = el("h2", ""), body = el("div", "rvf-body");
  sheet.setAttribute("aria-hidden", "true");
  const back = button("rvf-back", "←", () => backTo()); // (turned round by the stylesheet, right to left)
  back.title = t("Back");
  back.setAttribute("aria-label", t("Back"));
  head.append(back, title);
  root.append(sheet, head, body);
  let backTo = () => {}, all = null, seen = null, listAt = 0;
  const opened = new Map(); // list id -> what openList gave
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
  const go = (pic, text, main, fn, { label = "", sub = "" } = {}) => {
    const b = button(main ? "rvf-go main" : "rvf-go", "", fn), says = el("span", "rvf-says");
    if (pic) b.innerHTML = gameIcon(pic, 32);
    if (label) says.append(el("em", "", label));
    says.append(el("strong", "", text));
    if (sub) says.append(el("small", "", sub));
    b.append(says);
    return b;
  };
  const link = (text, fn) => button("rvf-link", text, fn);
  /** One row of a list: its name (`own`: not the app's words, never translated), a small line under it, and a fact at the end. */
  const row = ({ name, own = false, sub = "", fact = "", dim = false, on = false, fn }) => {
    const b = button("rvf-row", "", fn), text = el("span", "rvf-name"), n = el("bdi", "", name);
    if (own) n.setAttribute("translate", "no");
    text.append(n);
    if (sub) text.append(el("small", "", sub));
    b.append(text, el("b", "", fact));
    b.classList.toggle("dim", dim);
    if (on) { b.classList.add("on"); b.setAttribute("aria-current", "true"); }
    return b;
  };

  /** The goal: what it is, how far it is, and the long-term one's line. */
  function goalBlock() {
    const box = el("div", "rvf-goal"), { goal, long } = o;
    if (goal) {
      const line = el("p", "rvf-aim"), bar = el("div", "rvf-bar"), fill = el("i", ""), share = (n) => `${Math.min(100, (n / goal.target) * 100)}%`;
      line.append(el("span", "", GOAL[goal.kind](goal.target)), el("b", "", t("{0} of {1}", Math.min(goal.done, goal.target), goal.target)));
      for (const [k, v] of [["role", "progressbar"], ["aria-label", GOAL[goal.kind](goal.target)], ["aria-valuemin", 0], ["aria-valuemax", goal.target], ["aria-valuenow", Math.min(goal.done, goal.target)]]) bar.setAttribute(k, String(v));
      const was = barWas && barWas.key === goal.key ? Math.min(barWas.done, goal.done) : goal.done;
      barWas = { key: goal.key, done: goal.done };
      fill.style.width = share(was);
      bar.classList.toggle("full", goal.done >= goal.target);
      if (was < goal.done) setTimeout(() => { fill.style.width = share(goal.done); if (was < goal.target && goal.done >= goal.target) bar.classList.add("reached"); }, 350); // (seen as it was, then it moves on)
      bar.append(fill);
      box.append(line, bar);
      requestAnimationFrame(() => fitGoal(line));
    }
    if (long) { const line = el("p", "rvf-long"); line.append(el("span", "", long.text), el("b", "", long.state)); box.append(line); }
    if (!goal && !long) { const line = el("p", "rvf-aim"); line.append(el("span", "", t("No goal yet")), link(t("Set a goal"), o.setGoal)); box.append(line); }
    return box;
  }

  function done() {
    side("done", o.empty ? t("No words yet") : o.due == null ? t("All cards done") : t("Change words"));
    body.append(goalBlock());
    const acts = { play: o.play, find, folder: folders };
    // ("Change words" with cards still due: going on with them comes first, and there is nothing to practise yet)
    if (o.due) body.append(go(o.icon, t("Keep these words"), true, o.leave, { sub: t("{0} due", o.due) }));
    finishRows({ ...o, canPlay: o.canPlay && !o.due, folders: o.folders.length > 1 }).forEach(([act, pic, text, sub], i) => body.append(go(pic, text, !i && !o.due, () => acts[act](), i || o.due ? { sub }
      : { label: o.goal || o.long ? t("Best for your goal") : t("Best for today"), sub: reasonText(o.advice) })));
    if (!o.canPlay && !o.due) body.append(link(t("Not now"), o.leave)); // (nothing to play with: never a dead end)
    const found = Object.assign(el("div", "rvf-finds"), { hidden: true });
    body.append(found);
    found.hidden = !(o.finds && o.finds(found)); // ("What you found", game/foundlist.js; empty it takes no room)
    if (o.extra) body.append(o.extra);
    body.querySelector(".rvf-go").focus({ preventScroll: true });
  }

  /** Pick from a folder: a tap, and the cards come from there. */
  function folders() {
    side("folders", t("Pick from a folder"), done);
    const list = el("div", "rvf-list");
    list.append(...o.folders.map((f) => {
      const fact = [f.due ? t("{0} due", f.due) : "", f.fresh ? t("{0} new", f.fresh) : ""].filter(Boolean).join(" · ");
      const b = row({ name: f.name, own: f.own, sub: f.on ? t("Playing now") : "", fact, dim: !f.count, on: f.on, fn: () => o.folder(f.id) });
      b.disabled = !f.count;
      return b;
    }));
    body.append(list);
  }

  /** Find new cards, step 1: the word lists of Content, by their sections. */
  function find(keep = false) {
    side("find", t("Find new cards"), done);
    if (keep !== true) listAt = 0;
    const list = el("div", "rvf-list"), top = [];
    if (o.saved) top.push(row({ name: t("Already saved: {0}", o.saved), fact: t("Learn {0}", Math.min(o.saved, Math.max(1, o.advice.count))), fn: o.learn }));
    const foot = link(t("Find words in Content"), o.content), here = () => list.isConnected;
    const say = (text, again = null) => {
      list.replaceChildren(...top, el("p", "rvf-note", text), ...(again ? [link(t("Try again"), again)] : []), foot);
    };
    const noNet = () => typeof navigator !== "undefined" && navigator.onLine === false;
    const failed = (again) => say(noNet() ? t("You're offline. The word lists need the internet.") : t("The word list couldn't be loaded."), again);
    body.append(list);
    async function lists() {
      if (!all) {
        say(t("Loading the word lists…"));
        all = await o.lists().catch(() => null);
        if (!here()) return;
        if (!all) { failed(lists); return; }
      }
      const every = [...all.decks, ...all.freq];
      if (!every.length) { say(t("There's no word list for this language yet.")); return; }
      const pick = every.find((l) => l.id === lastUsed()) || every.find((l) => l.id === all.first) || every[0];
      if (every.length > 1) { // (as Content's own picker: the DLI decks, then the Frequency words)
        const choose = el("select", "rvf-lists");
        choose.setAttribute("aria-label", t("Which word list"));
        for (const [name, group] of [[t("DLI decks"), all.decks], [t("Frequency words"), all.freq]]) {
          if (!group.length) continue;
          const g = document.createElement("optgroup");
          g.label = name;
          for (const l of group) {
            const x = new Option(l.name || name, l.id);
            if (l.deck) x.setAttribute("translate", "no");
            g.append(x);
          }
          choose.append(g);
        }
        choose.value = pick.id;
        choose.onchange = () => { try { localStorage.setItem(key, choose.value); } catch { /* not kept */ } listAt = 0; open(every.find((l) => l.id === choose.value)); };
        list.before(choose);
      }
      open(pick);
    }
    let shown = "";
    async function open(l) {
      shown = l.id;
      const now = () => here() && shown === l.id;
      if (!opened.has(l.id)) {
        const line = l.bytes ? t("Loading the word list… ({0} MB)", (l.bytes / 1048576).toFixed(1)) : t("Loading the word list…");
        say(line);
        try {
          opened.set(l.id, await o.open(l, (part) => { const p = now() && list.querySelector(".rvf-note"); if (p) p.textContent = `${line} ${Math.round(part * 100)}%`; }));
        } catch { if (now()) failed(() => open(l)); return; }
        const got = opened.get(l.id);
        got.known().then((sections) => { if (sections) { got.sections = sections; if (now()) draw(got); } }).catch(() => {}); // (the words ticked Known)
      }
      if (now()) draw(opened.get(l.id));
    }
    let drawn = false;
    const draw = (got) => {
      const at = drawn ? list.scrollTop : listAt;
      drawn = true;
      list.replaceChildren(...top, ...got.sections.map((s) => row({
        name: s.title || t("Words {0}–{1}", s.from, s.to), own: Boolean(s.title), sub: s.next ? t("Next for you") : "",
        fact: t("{0} of {1}", s.done, s.count), dim: s.done >= s.count, on: s.next, fn: () => { listAt = list.scrollTop; words(got, s); },
      })), foot);
      list.scrollTop = at;
    };
    lists();
  }

  /** Step 2: the words of a section, as many as the player wants. Those already among the cards say so; those ticked Known in
   *  Content can be added all the same, but no quick choice takes them. */
  function words(got, section) {
    side("words", section.title || t("Words {0}–{1}", section.from, section.to), () => find(true));
    if (section.title) title.setAttribute("translate", "no");
    const every = section.words, free = every.map((w, i) => (w.state ? -1 : i)).filter((i) => i >= 0), on = new Set();
    const list = el("div", "rvf-list"), room = el("div", "rvf-room"), quick = el("div", "rvf-quick");
    const take = (n) => { on.clear(); for (const i of free.slice(0, n)) on.add(i); };
    take(Math.max(1, o.advice.count));
    const says = el("p", "rvf-note"), add = go("", "", true, async () => {
      const chosen = [...on].sort((a, b) => a - b).map((i) => every[i].w);
      add.disabled = back.disabled = true;
      add.querySelector("strong").textContent = t("Adding the words…");
      const n = await o.add(got, section, chosen);
      if (n || !root.isConnected) return;
      back.disabled = false;
      count();
      says.textContent = t("The words couldn't be added. Try again.");
    });
    says.setAttribute("role", "status");
    const picks = (free.length ? quickPicks(free.length) : []).map((n) => {
      const b = button("rvf-pick", n === free.length ? t("All") : String(n), () => { take(n); drawn = ""; draw(); count(); });
      b.dataset.n = n;
      return b;
    });
    quick.append(...picks);
    const count = () => {
      const n = on.size, heavy = o.load(n), first = free.slice(0, n).every((i) => on.has(i));
      add.querySelector("strong").textContent = n ? addText(n) : free.length ? t("Pick some words") : t("All in your cards");
      add.disabled = !n;
      says.textContent = heavy ? t("About {0} reviews in the next 2 days", heavy) : "";
      for (const b of picks) b.setAttribute("aria-pressed", String(first && Number(b.dataset.n) === n));
    };
    // (only the rows in sight are there: the room keeps the height of them all)
    let drawn = "";
    const draw = () => {
      const [from, to] = rowsFor(every.length, list.scrollTop, list.clientHeight || 400, ROW), k = `${from}/${to}`;
      if (k === drawn) return;
      drawn = k;
      const rows = [];
      for (let i = from; i < to; i++) {
        const { w, state } = every[i], b = button("rvf-word", "", () => { if (on.has(i)) on.delete(i); else on.add(i); b.setAttribute("aria-checked", String(on.has(i))); count(); });
        b.setAttribute("role", "checkbox");
        b.setAttribute("aria-checked", String(state === "added" || on.has(i)));
        b.style.top = `${i * ROW}px`;
        b.disabled = state === "added";
        const word = el("bdi", "", w.word), sense = el("span", "", String(w.meaning || ""));
        for (const x of [word, sense]) x.setAttribute("translate", "no");
        b.append(el("i", "rvf-tick"), word, sense);
        if (state) b.append(el("small", "", state === "added" ? t("Added") : t("Known")));
        rows.push(b);
      }
      const held = document.activeElement && room.contains(document.activeElement) ? document.activeElement.style.top : "";
      room.replaceChildren(...rows);
      rows.forEach(fitRow);
      if (held) { const b = rows.find((x) => x.style.top === held); if (b) b.focus({ preventScroll: true }); }
    };
    room.style.height = `${every.length * ROW}px`;
    list.append(room);
    list.addEventListener("scroll", draw, { passive: true });
    body.append(quick, list, says, add);
    if (free.length && free[0]) list.scrollTop = free[0] * ROW; // (past those already added)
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
