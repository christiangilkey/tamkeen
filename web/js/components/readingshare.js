// "Reading checks": the learner chooses what share of their cards are reading checks (prototype reading_share; the
// owner, 2026-12-22: "I want students to be able to change what percentage is reverse and what percentage is forward",
// with a note that only the normal cards count for the schedule). One slider showing both shares. Used in the reviewer's
// own settings (pages/review.js) and in Settings, Review cards, on the computer and on the phone, iPhone and web app.
// The rule it sets: review/readsched.js.

import { esc, h } from "../app.js";
import { feature } from "../prototype.js";
import { t } from "../i18n.js";
import { SHARE_MAX, SHARE_STEP, checksFor, readingShare, setReadingShare } from "../review/readsched.js";

const EXAMPLE = 20;  // (normal cards in the example under the slider)

export const readingShareOn = () => feature("reading_checks") && feature("reading_share");

/** The slider with its two shares, what the share means, and the note about the schedule. */
export function readingShareControl() {
  const el = h(`<div class="rsh">
    <p class="rsh-hint">${esc(t("A word you know, underlined in a sentence: you say what it means."))}</p>
    <input type="range" min="0" max="${SHARE_MAX}" step="${SHARE_STEP}" aria-label="${esc(t("Reading checks"))}">
    <div class="rsh-two">
      <span><span>${esc(t("Normal cards"))}</span><b data-share="normal"></b></span>
      <span><span>${esc(t("Reading checks"))}</span><b data-share="reading"></b></span>
    </div>
    <p class="rsh-hint rsh-means" role="status"></p>
    <p class="rsh-note">${esc(t("Only your normal cards set your review schedule: you see the meaning and say the word. Reading checks are kept as a record of their own and never change it."))}</p>
  </div>`);
  const slider = el.querySelector("input");
  const paint = () => {
    const share = Number(slider.value);
    el.querySelector('[data-share="normal"]').textContent = t("{0}%", 100 - share);
    el.querySelector('[data-share="reading"]').textContent = share ? t("{0}%", share) : t("Off");
    slider.setAttribute("aria-valuetext", share ? t("{0}%", share) : t("Off"));
    el.querySelector(".rsh-means").textContent = share
      ? t("They come on top of your normal cards: up to about {0} extra for every {1}. Fewer come when not enough words are ready.", checksFor(share, EXAMPLE), EXAMPLE)
      : t("No reading checks: every card is a normal one.");
  };
  slider.value = String(readingShare());
  slider.oninput = () => { setReadingShare(slider.value); paint(); };
  paint();
  return el;
}

/** The same slider in one line, for a fight's own menu (prototype reading_in_games; Chris, 2026-12-29: "it's not in the
 * game menu settings"): the same one value, so what is set here is set in the reviewer and in Settings too. Null: no
 * reading checks in games. */
export function readingShareLine() {
  if (!readingShareOn() || !feature("reading_in_games")) return null;
  const el = h(`<label class="rsh-line"><span><span>${esc(t("Reading checks"))}</span><b translate="no"></b></span>
    <input type="range" min="0" max="${SHARE_MAX}" step="${SHARE_STEP}">
    <small>${esc(t("A word you know, underlined in a sentence: you say what it means."))}</small></label>`);
  const slider = el.querySelector("input"), paint = () => { const n = Number(slider.value), word = n ? t("{0}%", n) : t("Off"); el.querySelector("b").textContent = word; slider.setAttribute("aria-valuetext", word); };
  slider.value = String(readingShare()); slider.oninput = () => { setReadingShare(slider.value); paint(); }; paint();
  return el;
}

/** Settings, Review cards: the control as a card of the page (`body`: the section's place). */
export function readingShareCard(body) {
  const card = h(`<section class="card set-card" data-find="readingshare"><h2>${esc(t("Reading checks"))}</h2></section>`);
  card.append(readingShareControl());
  body.append(card);
  return [];
}

/** What it is set to, for the Settings home. */
export function readingShareSummary() {
  const share = readingShare();
  return { text: share ? t("Reading checks: {0}%", share) : t("Reading checks off") };
}
