// The freed letters' own place (halo.js), in Dress up and on the creature's page: shut, with how to win them, until this creature
// has beaten the Word Collector; then a tap puts them on or takes them off.

import { h, toast } from "../app.js";
import { t } from "../i18n.js";
import { feature } from "../prototype.js";
import { studyLanguage } from "../languages.js";
import { icon } from "./render.js";
import { portrait } from "./battle-ui.js";
import { saveGame, sfx } from "./game.js";
import { formOf } from "./genome.js";
import { haloOf, hasHalo, wearHalo } from "./halo.js";

/** The place for creature `c`, or null for an egg. `done()`: after a change. */
export function lettersPlace(c, done = () => {}) {
  if (!feature("run_end") || formOf(c).id === "egg") return null;
  const won = hasHalo(c), on = !!haloOf(c), lang = haloOf(c) || studyLanguage();
  const box = h(`<section class="df-letters"><button type="button" class="df-colour${on ? " picked" : ""}${won ? "" : " locked"}"><span class="df-colour-pic"></span></button><div><div class="df-label"></div><p class="df-note" dir="auto"></p></div></section>`);
  const b = box.firstChild, how = t("Beat the Word Collector with this creature.");
  b.firstChild.append(portrait({ ...c, cw: 1, halo: lang }, 72));
  if (!won) b.firstChild.append(h(`<span class="df-lock">${icon("lock")}</span>`));
  box.querySelector(".df-label").textContent = t("Freed letters");
  box.querySelector(".df-note").textContent = won ? (on ? t("Tap to take them off") : t("Tap to put them on")) : how;
  b.setAttribute("aria-pressed", on ? "true" : "false");
  b.setAttribute("aria-label", t("Freed letters"));
  b.onclick = () => {
    if (!won) { toast(how); return; }
    wearHalo(c, on ? "" : studyLanguage()); saveGame(); sfx(on ? "tick" : "lucky"); done();
  };
  return box;
}
