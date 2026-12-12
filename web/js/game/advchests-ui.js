// Adventure mode's chests on the screen (advchests.js; the areas team's file): the button's words at each chest, the
// shield's line, the cards' count line, and the Muffle cart's "take one of three" sheet. adventure-ui.js asks these
// for any kind that isn't the Waystone.
import { h } from "../app.js";
import { t } from "../i18n.js";
import { sheet } from "./info.js";
import { itemCard } from "./advbook-ui.js";

/** The button at chest `near` (advbattle nearThing). */
export function buttonText(near) {
  const n = near.letters;
  switch (near.kind) {
    case "big": return t("Open the big chest · {0} letters + {1} cards", n, near.cards);
    case "vault": return t("Break the vault's word seal · {0} cards", near.cards);
    case "cart": return t("Uncover the Muffle cart · {0} letters + 1 card", n);
    case "cart-pick": return t("Choose from the Muffle cart");
    case "cloaked": return t("Open the cloaked chest · {0} letters + 1 card", n);
    default: return t("Open the satchel · {0} letters + 1 card", n);
  }
}
/** What the creature says as the shield goes up. */
export function shieldLine(near) {
  switch (near.kind) {
    case "big": return t("The shield is up: answer {0} cards to open the big chest.", near.cards);
    case "vault": return t("The shield is up: answer {0} cards to break the vault's word seal.", near.cards);
    case "cart": return t("The shield is up: answer a card to uncover the cart.");
    case "cloaked": return t("The shield is up: answer a card to open the cloaked chest.");
    default: return t("The shield is up: answer a card to open the satchel.");
  }
}
/** The cards' count line while they are open (`got` of `need`); before the first: got null. */
export function progress(kind, got, need) {
  if (got === null) {
    switch (kind) {
      case "big": return t("Big chest: answer {0} cards", need);
      case "vault": return t("Vault: answer {0} cards", need);
      case "cart": return t("Muffle cart: answer a card");
      case "cloaked": return t("Cloaked chest: answer a card");
      default: return t("Satchel: answer a card");
    }
  }
  switch (kind) {
    case "big": return t("Big chest: {0} of {1}", got, need);
    case "vault": return t("Vault: {0} of {1}", got, need);
    case "cart": return t("Muffle cart: {0} of {1}", got, need);
    case "cloaked": return t("Cloaked chest: {0} of {1}", got, need);
    default: return t("Satchel: {0} of {1}", got, need);
  }
}
/** A line for the chest events the screen speaks (null: none). */
export function eventLine(e) {
  if (e.kind === "chest-found") return t("A cloaked chest! The fog was hiding it.");
  if (e.kind === "cart") return t("The cart's cloths come off: take one of the three.");
  return null;
}

/** The Muffle cart's three items: tapping one takes it (`pick(id)`); closing leaves the choice for later. `gone()` runs
 * once the sheet is gone either way (the engine's closeCart: the shield held while it was open comes down). */
export function cartSheet(choices, pick, gone = () => {}) {
  const { body, close } = sheet(t("The Muffle cart: take one"), "basket", { over: true }); // (over the battle screen)
  const say = h(`<p class="muted" dir="auto"></p>`);
  say.textContent = t("Tap the one you want: you can take only one.");
  body.append(say);
  for (const id of choices) {
    const c = itemCard(id); // (the card itself is the button: no box around a box)
    c.setAttribute("role", "button");
    c.tabIndex = 0;
    c.style.cursor = "pointer";
    const take = () => { close(); pick(id); };
    c.onclick = take;
    c.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); take(); } };
    body.append(c);
  }
  const wrap = body.closest(".game-sheet-wrap");
  if (wrap && wrap.parentNode) {
    const seen = new MutationObserver(() => { if (!wrap.isConnected) { seen.disconnect(); gone(); } });
    seen.observe(wrap.parentNode, { childList: true });
  }
  return { close };
}
