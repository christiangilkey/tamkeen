// Adventure mode's chests on the screen (advchests.js; the areas team's file): the button's words at each chest, the
// shield's line, the cards' count line, and the "take one of three" sheet of the Muffle cart and the word shrine. adventure-ui.js asks these
// for any kind that isn't the Waystone.
import { h } from "../app.js";
import { t } from "../i18n.js";
import { sheet } from "./info.js";
import { itemCard } from "./advbook-ui.js";
import * as CWUI from "./advcrew-ui.js";

/** The button at chest `near` (advbattle nearThing). `have`: the run's loose letters; when short of the price, the
 * button says how many more are needed rather than the price (the owner's "tapping does nothing", 2026-12-12). */
/** Something one opens, which the button names ("Open the big chest"). */
export const isChestLike = (near) => ["satchel", "big", "cloaked", "cart", "vault", "capsule", "cracked_jar"].includes(near.kind);
export function buttonText(near, have = null) {
  if (near.kind === "crew") return CWUI.buttonText(near); // (prototype adv_crew: a Muffle to help)
  const n = near.letters;
  const short = !near.can && near.why === "letters" && have !== null && n > have ? n - have : 0;
  if (short) {
    switch (near.kind) {
      case "big": return near.cards === 1 ? t("Open the big chest · {0} more letters + 1 card", short) : t("Open the big chest · {0} more letters + {1} cards", short, near.cards);
      case "cart": return t("Uncover the Muffle cart · {0} more letters", short);
      case "cloaked": return t("Open the cloaked chest · {0} more letters", short);
      default: return t("Open the satchel · {0} more letters", short);
    }
  }
  switch (near.kind) {
    case "big": return near.cards === 1 ? t("Open the big chest · {0} letters + 1 card", n) : t("Open the big chest · {0} letters + {1} cards", n, near.cards); // (1: come back to with the rest answered, prototype adv_progress)
    case "vault": return near.cards === 1 ? t("Break the vault's word seal · 1 card") : t("Break the vault's word seal · {0} cards", near.cards);
    case "cart": return near.cards === 1 ? t("Uncover the Muffle cart · {0} letters + 1 card", n) : t("Uncover the Muffle cart · {0} letters + {1} cards", n, near.cards);
    case "pick": return near.chest === "shrine" ? t("Choose at the word shrine") : near.chest === "satchel" ? t("Choose your relic") : t("Choose from the Muffle cart");
    case "shrine": return near.cards === 1 ? t("Answer at the word shrine · 1 card") : t("Answer at the word shrine · {0} cards", near.cards);
    case "cloaked": return near.cards === 1 ? t("Open the cloaked chest · {0} letters + 1 card", n) : t("Open the cloaked chest · {0} letters + {1} cards", n, near.cards);
    case "stone": return near.look === "limb" ? (near.last ? t("Read its last words · 1 card") : t("Read it: a limb turns to stone · 1 card")) : t("Light the word stone · 1 card"); // (`look`: El Testigo's writing, prototype adv_bosses_new)
    case "lantern": return t("Light the lantern · 1 card");
    case "capsule": return t("Open the letter capsule · 1 card"); // (advcapsule.js: letters, no item)
    case "altar": return t("Answer at the Fog altar · 1 card"); // (prototype adv_finds: a Fog-touched item)
    case "cracked_jar": return t("Open the cracked jar · 1 card"); // (prototype adv_finds: an Echo)
    case "sealed": return near.cards === 1 ? t("Break the seals · 1 card") : t("Break the seals · {0} cards", near.cards); // (the sealed door, advsealed.js)
    case "stall": return near.mat ? t("Sit down at the bowls") : t("Look at the stall"); // (prototype adv_shops, advworld-ui.js)
    case "walkon": return t("Walk on to the fork");
    case "road": if (near.wagon) return t("Climb onto the wagon"); // (prototype road_fork)
      return near.road === "fog" ? t("Walk into the fog") : near.road === "portal" ? t("Step through the fog portal")
      : near.title ? t("Take this road · {0}", near.title) : t("Through the door"); // (a road on, standing in the world: advbattle takeRoad)
    default: return near.cards === 1 ? t("Open the satchel · {0} letters + 1 card", n) : t("Open the satchel · {0} letters + {1} cards", n, near.cards); // (a secret's prize: 1 card)
  }
}
/** What the creature says as the shield goes up. */
export function shieldLine(near) {
  if (near.kind === "crew") return CWUI.shieldLine(near);
  switch (near.kind) {
    case "big": return near.cards === 1 ? t("The shield is up: answer a flashcard to open the big chest.") : t("The shield is up: answer {0} flashcards to open the big chest.", near.cards);
    case "vault": return near.cards === 1 ? t("The shield is up: answer a flashcard to break the vault's word seal.") : t("The shield is up: answer {0} flashcards to break the vault's word seal.", near.cards);
    case "cart": return near.cards === 1 ? t("The shield is up: answer a flashcard to uncover the cart.") : t("The shield is up: answer {0} flashcards to uncover the cart.", near.cards);
    case "cloaked": return near.cards === 1 ? t("The shield is up: answer a flashcard to open the cloaked chest.") : t("The shield is up: answer {0} flashcards to open the cloaked chest.", near.cards);
    case "shrine": return near.cards === 1 ? t("The shield is up: answer a flashcard at the word shrine.") : t("The shield is up: answer {0} flashcards at the word shrine.", near.cards);
    case "stone": return near.look === "limb" ? t("The shield is up while you read.") : t("The shield is up: answer a flashcard to light the word stone.");
    case "lantern": return t("The shield is up: answer a flashcard to light the lantern.");
    case "capsule": return t("The shield is up: answer a flashcard to open the capsule.");
    case "altar": return t("The shield is up: answer a flashcard at the Fog altar.");
    case "cracked_jar": return t("The shield is up: answer a flashcard to open the cracked jar.");
    case "sealed": return near.cards === 1 ? t("The shield is up: answer a flashcard to break the seals.") : t("The shield is up: answer {0} flashcards to break the seals.", near.cards);
    case "stall": return near.cards === 1 ? t("Answer a flashcard, and it is yours.") : t("Answer {0} flashcards, and it is yours.", near.cards);
    default: return near.cards === 1 ? t("The shield is up: answer a flashcard to open the satchel.") : t("The shield is up: answer {0} flashcards to open the satchel.", near.cards);
  }
}
/** The cards' count line while they are open (`got` of `need`); before the first: got null. */
export function progress(kind, got, need) {
  if (kind === "crew") return CWUI.progress(kind, got, need);
  if (got === null) {
    switch (kind) {
      case "big": return need === 1 ? t("Big chest: answer a flashcard") : t("Big chest: answer {0} flashcards", need);
      case "vault": return need === 1 ? t("Vault: answer a flashcard") : t("Vault: answer {0} flashcards", need);
      case "cart": return need === 1 ? t("Muffle cart: answer a flashcard") : t("Muffle cart: answer {0} flashcards", need);
      case "cloaked": return need === 1 ? t("Cloaked chest: answer a flashcard") : t("Cloaked chest: answer {0} flashcards", need);
      case "shrine": return need === 1 ? t("Word shrine: answer a flashcard") : t("Word shrine: answer {0} flashcards", need);
      case "stone": return t("Word stone: answer a flashcard");
      case "lantern": return t("Lantern: answer a flashcard");
      case "capsule": return t("Letter capsule: answer a flashcard");
      case "altar": return t("Fog altar: answer a flashcard");
      case "cracked_jar": return t("Cracked jar: answer a flashcard");
      case "sealed": return need === 1 ? t("Answer a flashcard to break the seals.") : t("Answer {0} flashcards to break the seals.", need);
      case "stall": return need === 1 ? t("The stall: answer a flashcard") : t("The stall: answer {0} flashcards", need);
      default: return need === 1 ? t("Satchel: answer a flashcard") : t("Satchel: answer {0} flashcards", need);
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
    case "capsule": return t("Letter capsule: {0} of {1}", got, need);
    case "altar": return t("Fog altar: {0} of {1}", got, need);
    case "cracked_jar": return t("Cracked jar: {0} of {1}", got, need);
    case "sealed": return t("Seals: {0} of {1} flashcards", got, need); // (as on the door screen)
    case "stall": return t("The stall: {0} of {1}", got, need);
    default: return t("Satchel: {0} of {1}", got, need);
  }
}
/** A line for the chest events the screen speaks (null: none). */
export function eventLine(e) {
  if (e.kind === "chest-found") return t("A cloaked chest! The fog was hiding it.");
  if (e.kind === "sealed-door") return t("A sealed door rises where the guardian fell. Break its seals, or walk on.");
  if (e.kind === "sealed-open") return t("The seals break, and the door swings open.");
  if (e.kind === "roads") return e.sealed ? t("The next roads rise, a sealed door among them. Walk into one.") : t("The next roads rise. Walk into one.");
  if (e.kind === "lit" && e.look === "limb") return e.last ? t("It bends down to hear you.") : ""; // (El Testigo, prototype adv_bosses_new)
  if (e.kind === "lit") return e.chest === "lantern" ? t("The lantern is lit: {0} of {1}.", e.got, e.need) : t("The word stone lights up: {0} of {1}.", e.got, e.need);
  if (e.kind === "capsule") return t("The capsule pops open: +{0} loose letters.", e.n);
  if (e.kind === "guardian-item") return t("The guardian leaves something behind.");
  if (e.kind === "offer") return e.chest === "shrine" ? t("The shrine lights up three gifts: take one.")
    : e.chest === "satchel" ? t("A relic! You can carry only one: keep one.") : t("The cart's cloths come off: take one of the three.");
  return null;
}

/** A cart's or shrine's three items (`chest`: "cart" or "shrine"): tapping one takes it (`pick(id)`); closing leaves
 * the choice for later. `gone()` runs once the sheet is gone either way (the engine's closeOffer: the shield held while
 * it was open comes down). */
export function offerSheet(chest, choices, pick, gone = () => {}) {
  const title = chest === "shrine" ? t("The word shrine: take one") : chest === "satchel" ? t("Keep one relic") : t("The Muffle cart: take one");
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
