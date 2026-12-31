// Adventure's bigger world on the screen: what the creature says of what it finds (advworld.js, advsecrets2.js), the
// "Find the Waystone" line that calls the guiding light, and the stall's counter (advshop.js). adventure-ui.js calls it.
import { h } from "../app.js";
import { t, uiLanguage } from "../i18n.js";
import { studyLanguage } from "../languages.js";
import { sheet } from "./info.js";
import { itemCard } from "./advbook-ui.js";
import { worldWord } from "./advworldwords.js";
import { STALL_NAME } from "./advshop.js";
import { itemById } from "./advitems.js";

let styled = false;
function addStyle() {
  if (styled) return;
  styled = true;
  document.head.append(h(`<style>
.adv-hud .adv-way.find { cursor: pointer; text-decoration: underline; text-underline-offset: 3px; touch-action: manipulation; padding: 8px 4px; margin: -8px -4px; }
.adv-ware { cursor: pointer; }
.adv-ware.cant { cursor: default; }
.adv-ware.cant > :not(.adv-cost) { opacity: .55; }
.adv-cost { font-weight: 600; font-size: var(--fs-14); }
.ab-card.adv-ware > .adv-cost { grid-column: 2; }
.ab-card.adv-ware.bare { grid-template-columns: 1fr; }
.ab-card.adv-ware.bare > .adv-cost { grid-column: 1; } /* (no picture yet: nothing left of its words) */
.ab-card.adv-ware:last-child { border-bottom: 0; }
.ab-card.adv-ware .ab-lore { display: none; } /* (its story waits in the Item book, as in the arena) */
</style>`));
}

/** The line the creature speaks for one of the world's events: {text, ms}, or null (a sound only). `place`: the way on is a boss's
 * own way in, no Waystone (bossplaces.js). */
export function lineOf(e, place = false) {
  // (the learned word set apart, and the line led by the app's own direction: an Arabic word first in an English line
  // would otherwise turn the whole line round)
  const word = (id) => { const w = worldWord(id, studyLanguage(), uiLanguage()); return w ? { ...w, word: `\u2068${w.word}\u2069` } : { word: "", meaning: "", same: true }; };
  const lead = (s) => ((typeof document !== "undefined" && document.documentElement.dir) === "rtl" ? "\u200F" : "\u200E") + s;
  switch (e.kind) {
    case "way-seen": return { text: place ? t("There it is!") : t("There it is: the Waystone!"), ms: 2200 };
    case "way-road": return { text: t("Old road stones. The light in them runs on ahead."), ms: 2600 };
    case "way-help": return { text: e.stage === 1 ? (place ? t("Something hums ahead. Go toward the sound.") : t("The Waystone hums louder. Go toward the sound.")) : e.stage === 2 ? t("A small light comes. Follow it.") : place ? t("The way on is on your map now.") : t("The Waystone is on your map now."), ms: 2600 };
    case "wayfarer": {
      if (e.seen) return null;
      const w = word(e.way); // (the word first; its meaning beside it, so a new word is learnt and not guessed at)
      return { text: w.same ? lead(t("\"{0}!\" The Muffle points the way.", w.word)) : lead(t("\"{0}!\" ({1}) The Muffle points the way.", w.word, w.meaning)), ms: 3600 };
    }
    case "secret-sign": { // (a wrong patch: nothing lost, and the sign's word is told)
      const w = word(e.word);
      return { text: w.same ? t("Nothing here. The sign says: {0}.", w.word) : t("Nothing here. {0} means {1}.", w.word, w.meaning), ms: 3600 };
    }
    case "rock-hoard": return { text: t("Somebody was asleep in there!"), ms: 2200 };
    case "rock-writing": { const w = word(e.word); return { text: w.same ? t("A word is scratched on the wall: {0}.", w.word) : t("A word is scratched on the wall: {0}. It means {1}.", w.word, w.meaning), ms: 3800 }; }
    case "shop-shut": return { text: t("A stall with its shutter down. Somebody is in there, but nobody answers."), ms: 2800 };
    case "shop-open": return { text: e.seen ? t("Back at the stall, the shutter rattles up.") : t("Somewhere behind you a shutter rattles up."), ms: 3000 };
    case "shop-sold": return e.item ? null : { text: t("Hot soup: the whole team feels better."), ms: 2200 };
    default: return null;
  }
}

/** "Find the Waystone" in the run's line: a tap on it calls the guiding light (only while it says so). */
export function wayTap(el, pressNow, call) {
  if (!el) return;
  addStyle();
  el.setAttribute("role", "button");
  el.tabIndex = 0;
  const on = () => { if (el.classList.contains("find")) call(); };
  pressNow(el, on);
  // (the line around it opens the bag on a click, prototype adv_bag: not when this was meant)
  el.addEventListener("click", (e) => { if (el.classList.contains("find")) e.stopPropagation(); });
  el.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && el.classList.contains("find")) { e.preventDefault(); e.stopPropagation(); on(); } });
}

/** The stall's counter: each ware with what it does and what it costs; a tap on one the player can pay for buys it
 * (`buy(id)`: its real cards open). Nothing is paid until the last card is answered. */
export function shopSheet(near, have, buy) {
  addStyle();
  const { body, close } = sheet(near.mat ? t("A swap") : t(STALL_NAME), "basket", { over: true });
  const say = h(`<p class="muted" dir="auto"></p>`);
  say.textContent = near.mat ? t("They take one of yours and give you another. One swap, then they are gone.") : t("One of each. You have {0} loose letters.", have); // (`mat`: advlocks.js bowl_mat)
  body.append(say);
  for (const w of near.wares) {
    if (w.sold) continue;
    const short = Math.max(0, w.letters - have);
    let row;
    if (w.item) row = itemCard(w.item);
    else {
      row = h(`<div class="ab-card bare"><div class="ab-name" dir="auto"></div><div class="ab-text" dir="auto"></div></div>`);
      row.querySelector(".ab-name").textContent = t("Hot soup");
      row.querySelector(".ab-text").textContent = t("The whole team gets back {0}% of its health, now", Math.round((w.heal || 0) * 100));
    }
    const cost = h(`<div class="adv-cost" dir="auto"></div>`);
    cost.textContent = w.takes ? t("For your {0} + {1} cards", t((itemById(w.takes) || { name: "" }).name), w.cards) : short ? t("{0} letters + {1} cards · {2} more letters needed", w.letters, w.cards, short) : t("{0} letters + {1} cards", w.letters, w.cards);
    row.append(cost);
    row.classList.add("adv-ware");
    row.classList.toggle("cant", short > 0);
    row.dataset.ware = w.id;
    row.setAttribute("role", "button");
    row.setAttribute("aria-disabled", String(short > 0));
    row.tabIndex = 0;
    const take = () => { if (short) return; close(); buy(w.id); };
    row.onclick = take;
    row.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); take(); } };
    body.append(row);
  }
  return { close };
}
