// The top of the Vocab page in one strip (prototype "vocab_top"; the owner, 2026-12-01: "I feel like this looks too
// overwhelming, and it doesn't show the words quick enough with the folders ... a lot of these things can be made
// smaller or indicated in a more effective way"). The Review box, today's bar and the long-term goal become one line:
// a ring for how much of today is done, "3 new · 0 due" with the numbers large, the goal small under it, and Start.
// The strip keeps the Review box's colours (teal when cards are due, a softer plum when only new words are, a dashed
// outline when all is done: review.css). A tap on it opens the rest in a sheet: today's bar (where "new words a day"
// changes), the goal with its pace and week, and the review calendar. The page fills in what to show (pages/vocab.js
// renderReview); this draws it.

import { openModal } from "../components/modal.js";
import { dayNumber } from "./fsrs.js";
import { states } from "./deck.js";
import { today } from "./goal.js";
import { newPerDay } from "../pages/review.js";
import { goalBar } from "./goalbar.js";
import { heatmap } from "./heatmapview.js";
import { goalGlance, longGoal } from "./longgoalview.js";

/**
 * Draw the strip into `root` (an empty element). Its Start button gets the id `goId` (the page's Review button, which
 * the controller and the first-visit tour know). `onChange()`: the day's new words were changed in the sheet.
 * Returns {draw(view), close()}. `view`: {hidden, disabled, state ("due" | "fresh" | "done" | ""), due, fresh, head,
 * line, own (the line is already in the reader's language), go, scope, all, log}.
 */
export function vocabStrip(root, { goId = "review", onChange = () => {} } = {}) {
  root.classList.add("vstrip");
  root.innerHTML = `
    <button type="button" class="vs-info" aria-haspopup="dialog">
      <span class="vs-ring" aria-hidden="true"><svg viewBox="0 0 44 44"><circle class="vs-track" cx="22" cy="22" r="19"/><circle class="vs-done" cx="22" cy="22" r="19" pathLength="100"/></svg></span>
      <span class="vs-text"><span class="vs-main"></span><span class="vs-sub"></span></span>
    </button>
    <button type="button" class="vs-go" id="${goId}"></button>`;
  const $ = (s) => root.querySelector(s);
  const info = $(".vs-info"), go = $(".vs-go");
  let last = null;   // the view drawn last (the sheet draws from it too)
  let sheet = null;  // the open sheet's parts: {bar, goal, calendar, close}

  /** One counted thing: the number large, its word after it ("3 new"); a nought in the quiet colour. */
  const count = (n, word) => `<span class="vs-c${n ? "" : " zero"}"><b>${n}</b> <span>${word}</span></span>`;
  const span = (text) => { const s = document.createElement("span"); s.textContent = text; return s; };

  function draw(view) {
    last = view;
    root.hidden = Boolean(view.hidden);
    if (root.hidden) return;
    root.classList.remove("due", "fresh", "done");
    if (view.state) root.classList.add(view.state);
    const main = $(".vs-main"), sub = $(".vs-sub");
    sub.replaceChildren();
    sub.removeAttribute("translate");
    if (view.state === "due" || view.state === "fresh") {
      main.innerHTML = count(view.fresh, "new") + count(view.due, "due");
    } else {
      main.textContent = view.head || view.line || "";
    }
    // Under it, small: the folder reviewed, then the goal ("Goal 4%", "74 days left"); when all is done, when the
    // next cards come back instead.
    if (view.state === "done" || (!view.state && view.head)) {
      if (view.line) sub.append(span(view.line));
      if (view.own) sub.setAttribute("translate", "no");
    } else if (view.state) {
      if (view.scope) sub.append(span(`Review “${view.scope}”`));
      const g = goalGlance(view.all, view.log);
      if (g) { sub.append(span(`Goal ${g.pct}%`)); if (g.left) sub.append(span(g.left)); }
    }
    sub.hidden = !sub.childElementCount;
    // The ring: how much of today's cards (new and reviews) is done; full when there is nothing left to do.
    const t = today(view.all, states(view.log), dayNumber(), newPerDay());
    const total = t.newTarget + t.revTarget, done = t.newDone + t.revDone;
    const share = total ? done / total : 1;
    root.style.setProperty("--vs-p", (share * 100).toFixed(1));
    info.setAttribute("aria-label", `Today: new words ${t.newDone} of ${t.newTarget}, reviews ${t.revDone} of ${t.revTarget}. Open today's numbers, your goal and the review calendar`);
    info.disabled = !view.all.length && !Object.keys(view.log || {}).length;
    go.textContent = view.go || "";
    go.hidden = !view.go;
    go.disabled = Boolean(view.disabled);
    if (sheet) sheet.update();
  }

  // ----- the sheet: today's bar, the goal and the calendar, as they were on the page -----
  function openSheet() {
    if (sheet || !last) return;
    const m = openModal({ title: "Your progress", wide: true, cls: "vs-sheet", onClose: () => { closeParts(); sheet = null; } });
    m.body.innerHTML = `<div class="vs-today"></div><div class="vs-goal"></div><div class="vs-cal"></div>`;
    const calendar = heatmap(m.body.querySelector(".vs-cal"));
    const bar = goalBar(m.body.querySelector(".vs-today"), { sendSlot: m.body.querySelector(".vs-cal .hm-send") });
    m.body.querySelector(".vs-today").addEventListener("goalchange", () => onChange());
    const goal = longGoal(m.body.querySelector(".vs-goal"), { learnButton: false });
    const closeParts = () => { bar.close(); goal.close(); calendar.close(); };
    sheet = {
      update() { bar.update(last.all, last.log); goal.update(last.log, last.all); calendar.update(last.all, last.log); },
      close: () => m.close(),
    };
    sheet.update();
  }
  info.onclick = openSheet;

  return { draw, close() { if (sheet) sheet.close(); } };
}
