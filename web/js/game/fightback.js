// "Back to your fight" (prototype practice_cards; the owner, 2026-12-29: "I want to ensure that the game knows what to do
// when you run out of cards and how to get more cards, and then when you get those cards, you can resume back to playing
// like normal"). "Find words in Content" leaves an Adventure run, saved where it stands (advkeep.js); while the player looks
// for words this one button stays at the foot of every page, and brings them back into the same fight with the new words.
// Only Adventure can be saved in the middle: every other fight says so before it is left (livebattle-ui.js lbLeaveTo).

import { h, toast } from "../app.js";
import { t } from "../i18n.js";
import { icon } from "./render.js";

let bar = null;
export function hideBack() { if (bar) { bar.remove(); bar = null; } }

/** Put the button up. It goes when pressed, when put away, and when a fight is on or the run is over by the time it is pressed. */
export function offerBack() {
  hideBack();
  bar = h(`<div class="fight-back"><button type="button" class="primary fight-back-go">${icon("battle", 24)}<span></span></button><button type="button" class="ghost icon fight-back-x">${icon("close")}</button></div>`);
  bar.querySelector("span").textContent = t("Back to your fight");
  const x = bar.querySelector(".fight-back-x");
  x.title = t("Close");
  x.setAttribute("aria-label", t("Close"));
  x.onclick = hideBack;
  bar.querySelector(".fight-back-go").onclick = async (e) => {
    e.currentTarget.disabled = true;
    const [{ savedRun, startAdventure }, { loadWords }, { getGame }] = await Promise.all([import("./adventure-ui.js"), import("./battle-ui.js"), import("./game.js")]);
    if (!savedRun()) { hideBack(); toast(t("That run is over. Start a new one from Battle.")); return; }
    const words = await loadWords(getGame());
    hideBack();
    document.querySelectorAll(".modal-back [data-close], .game-sheet-wrap [data-close]").forEach((b) => b.click());
    startAdventure(words, { resume: true });
  };
  document.body.append(bar);
}
