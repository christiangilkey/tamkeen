// The "Practise again" box (prototype "practice_again", review/practice.js): which cards to go over again, as plain
// full-width rows in the app's study look (the same rows as "Get more words" on the Vocab page: review.css .gw). One
// quiet line over them says what a practice round is. Opened from the reviewer's summary, the Review strip on the Vocab
// page when all is done, and the day's bar; under a game too.

import { openModal } from "../components/modal.js";
import { icon } from "../icons.js";
import { t } from "../i18n.js";
import { reviewable } from "./deck.js";

/** What one set says under its name. */
const cardsText = (n) => (n === 1 ? t("1 card") : t("{0} cards", n.toLocaleString()));

/** The line over the choices (and on a round's summary): what practice is, and what it isn't. */
export const PRACTICE_NOTE = "Go over cards again, as often as you like. It doesn't change when they come due, and it earns nothing.";

/**
 * Open the box. `choices`: practice.js practiceChoices. `start(choice)` runs with the one picked (the box is closed
 * first). Returns the box, or null when there is nothing to offer.
 */
export function openPracticePicker(choices, start) {
  if (!choices || !choices.length) return null;
  const m = openModal({ title: t("Practise again"), cls: "gw-back pa-back" });
  const note = document.createElement("p");
  note.className = "pa-note muted";
  note.textContent = t(PRACTICE_NOTE);
  const box = document.createElement("div");
  box.className = "gw";
  for (const c of choices) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "gw-opt pa-opt";
    b.innerHTML = `<span class="gw-ic">${icon(c.key === "today" ? "calendar" : "folder", 24)}</span><span class="gw-text"><strong></strong><span></span></span>${icon("chevron", 20)}`;
    const name = b.querySelector("strong");
    name.textContent = c.title;
    if (c.own) name.setAttribute("translate", "no"); // (a folder's name is the learner's own)
    b.querySelector("strong + span").textContent = cardsText(c.words.filter(reviewable).length);
    b.onclick = () => { m.close(); start(c); };
    box.append(b);
  }
  m.body.append(note, box);
  box.querySelector(".pa-opt").focus({ preventScroll: true }); // (for the keyboard and the controller)
  return m;
}
