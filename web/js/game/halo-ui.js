// The reward of the creature that beat the Word Collector (halo.js), in Dress up and on the creature's page: the skin, one more
// tile among the colourings (`skinOption`), or, with reward_skin off, the freed letters in a place of their own (`lettersPlace`).

import { h, toast } from "../app.js";
import { t } from "../i18n.js";
import { feature } from "../prototype.js";
import { studyLanguage } from "../languages.js";
import { icon } from "./render.js";
import { portrait } from "./battle-ui.js";
import { saveGame, sfx } from "./game.js";
import { formOf } from "./genome.js";
import { haloOf, hasHalo, wearHalo } from "./halo.js";

/** The reward worn now is the skin (glass.js), not the letters (prototype reward_skin; it is drawn on the new creatures only). */
export const asSkin = () => feature("reward_skin") && feature("creatures_new_art");
/** The skin's name: the one place it is written (Chris hasn't settled it; 2026-12-30). */
export const skinName = () => t("Nightglass");

/** Whether `c` has the skin on: it lies over its colouring. */
export const inSkin = (c) => asSkin() && !!haloOf(c);
/** `c` without the skin, for pictures of its other colourings. */
export const outOfSkin = (c) => (inSkin(c) ? { ...c, halo: "" } : c);
/** Another colouring is chosen for `c`: the skin comes off, so that it shows. */
export const skinOff = (c) => { if (inSkin(c)) wearHalo(c, ""); };

/** The skin as one more colouring of `c`, as rules.variantOptions gives the others (Chris, 2026-12-30: "Night Glass isn't shown with
 * the rest of the skins"), or null for an egg and with the skin switched off. `look`: `c` in it; `line`: how to earn it, a whole sentence. */
export function skinOption(c) {
  if (!feature("run_end") || !asSkin() || formOf(c).id === "egg") return null;
  return { id: "nightglass", skin: true, name: skinName(), open: hasHalo(c), on: inSkin(c), line: t("Beat the Word Collector with this creature."),
    look: { ...c, show: null, cw: 1, halo: haloOf(c) || studyLanguage() } };
}
/** Put it on; another colouring, or none, takes it off (skinOff). */
export const skinPut = (c) => wearHalo(c, studyLanguage());

/** The letters' place for creature `c`, or null for an egg and while the reward is the skin. `done()`: after a change. */
export function lettersPlace(c, done = () => {}) {
  if (!feature("run_end") || asSkin() || formOf(c).id === "egg") return null;
  const won = hasHalo(c), on = !!haloOf(c), lang = haloOf(c) || studyLanguage(), name = t("Freed letters");
  const box = h(`<section class="df-letters"><button type="button" class="df-colour${on ? " picked" : ""}${won ? "" : " locked"}"><span class="df-colour-pic"></span></button><div><div class="df-label"></div><p class="df-note" dir="auto"></p></div></section>`);
  const b = box.firstChild, how = t("Beat the Word Collector with this creature.");
  b.firstChild.append(portrait({ ...c, cw: 1, halo: lang }, 72));
  if (!won) b.firstChild.append(h(`<span class="df-lock">${icon("lock")}</span>`));
  box.querySelector(".df-label").textContent = name;
  box.querySelector(".df-note").textContent = !won ? how : on ? t("Tap to take them off") : t("Tap to put them on");
  b.setAttribute("aria-pressed", on ? "true" : "false");
  b.setAttribute("aria-label", name);
  b.onclick = () => {
    if (!won) { toast(how); return; }
    wearHalo(c, on ? "" : studyLanguage()); saveGame(); sfx(on ? "tick" : "lucky"); done();
  };
  return box;
}
