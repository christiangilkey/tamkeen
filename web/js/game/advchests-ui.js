// Adventure mode's chests on the screen (advchests.js; the areas team's file): the button's words at each chest, the
// shield's line, the cards' count line, and the "take one of three" sheet of the Muffle cart and the word shrine. adventure-ui.js asks these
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
    case "pick": return near.chest === "shrine" ? t("Choose at the word shrine") : t("Choose from the Muffle cart");
    case "shrine": return t("Answer at the word shrine · {0} cards", near.cards);
    case "cloaked": return t("Open the cloaked chest · {0} letters + 1 card", n);
    case "stone": return t("Light the word stone · 1 card");
    case "lantern": return t("Light the lantern · 1 card");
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
    case "shrine": return t("The shield is up: answer {0} cards at the word shrine.", near.cards);
    case "stone": return t("The shield is up: answer a card to light the word stone.");
    case "lantern": return t("The shield is up: answer a card to light the lantern.");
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
      case "shrine": return t("Word shrine: answer {0} cards", need);
      case "stone": return t("Word stone: answer a card");
      case "lantern": return t("Lantern: answer a card");
      default: return t("Satchel: answer a card");
    }
  }
  switch (kind) {
    case "big": return t("Big chest: {0} of {1}", got, need);
    case "vault": return t("Vault: {0} of {1}", got, need);
    case "cart": return t("Muffle cart: {0} of {1}", got, need);
    case "cloaked": return t("Cloaked chest: {0} of {1}", got, need);
    case "shrine": return t("Word shrine: {0} of {1}", got, need);
    case "stone": return t("Word stone: {0} of {1}", got, need);
    case "lantern": return t("Lantern: {0} of {1}", got, need);
    default: return t("Satchel: {0} of {1}", got, need);
  }
}
/** A line for the chest events the screen speaks (null: none). */
export function eventLine(e) {
  if (e.kind === "chest-found") return t("A cloaked chest! The fog was hiding it.");
  if (e.kind === "lit") return e.chest === "lantern" ? t("The lantern is lit: {0} of {1}.", e.got, e.need) : t("The word stone lights up: {0} of {1}.", e.got, e.need);
  if (e.kind === "offer") return e.chest === "shrine" ? t("The shrine lights up three gifts: take one.") : t("The cart's cloths come off: take one of the three.");
  return null;
}

/** A cart's or shrine's three items (`chest`: "cart" or "shrine"): tapping one takes it (`pick(id)`); closing leaves
 * the choice for later. `gone()` runs once the sheet is gone either way (the engine's closeOffer: the shield held while
 * it was open comes down). */
export function offerSheet(chest, choices, pick, gone = () => {}) {
  const title = chest === "shrine" ? t("The word shrine: take one") : t("The Muffle cart: take one");
  const { body, close } = sheet(title, chest === "shrine" ? "gift" : "basket", { over: true }); // (over the battle screen)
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
