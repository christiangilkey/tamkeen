// The Muffle's order bubble over the farm field (prototype "farm_in_game", farmingame.js has the owner's words): once the
// barn holds enough for one of today's orders, the Muffle who asked stands at the field's edge (its own sprite,
// game-art/muffle/<id>.png, gently breathing) with its speech bubble: what it wants drawn as the crop's pixel icon and
// how many (the Muffles' forgotten script round it, so no real word shows: the known-words rule, muffles.js), and a
// Give button with the coins it pays. One tap fills it, as in the village (the same order: filled here, it's filled
// there); nothing opens, so the cards beside the field go on. The x puts that order off until the farm is opened again.

import { h, toast } from "../app.js";
import { fitSteps } from "../components/steady.js";
import { t } from "../i18n.js";
import { cropIcon } from "./farm-ui.js";
import { fillOrder } from "./farmuses.js";
import { FOLK_NAME, orderReady } from "./farmingame.js";
import { fly } from "./fly.js";
import { saveGame, sfx } from "./game.js";
import { garden } from "./idle.js";
import { glyphsFor } from "./muffles.js";
import { icon } from "./render.js";
import { amount, fmt } from "./screenparts.js";

const MUFFLE = new URL("../../game-art/muffle/", import.meta.url).href;
const glyphWord = (word) => `<span class="order-gw" aria-hidden="true">${glyphsFor(word).slice(0, 3).map((g) => `<i class="mg" style="--g:${g}"></i>`).join("")}</span>`;

/** The bubble in `stage` (the field's box). `top()` is where it sits from the stage's top, in css px (under today's
 * chips); `changed()` runs once an order is filled. Returns {paint(game)}, to run whenever the barn may have changed. */
export function orderBubble(stage, { top = () => 0, changed = () => {} } = {}) {
  const skipped = new Set(); // (orders put off on this visit)
  let shown = "", el = null;
  // (the bubble keeps inside the field, its button whole and the x on screen: on a narrow phone or in a long language
  // its parts get closer and its letters smaller, and at last the button goes under what is asked for)
  const fit = () => {
    const say = el?.querySelector(".farmp-order-say");
    if (say?.isConnected) fitSteps(say, () => say.scrollWidth > say.clientWidth + 1, 5);
  };
  // (and again when the field's width changes, as when the cards open beside it on a phone on its side)
  if (typeof ResizeObserver === "function") new ResizeObserver(() => fit()).observe(stage);
  function paint(game) {
    const o = orderReady(game, skipped);
    const key = o ? `${o.i}:${o.crop.id}:${o.n}` : "";
    if (key !== shown) {
      el?.remove();
      el = o ? make(game, o) : null;
      if (el) stage.append(el);
      shown = key;
      fit();
      document.fonts?.ready.then(fit).catch(() => {});
    }
    if (el) el.style.top = `${Math.round(top())}px`;
  }
  function make(game, o) {
    const name = t(FOLK_NAME[o.folk] || "Muffle");
    const b = h(`<div class="farmp-order" role="group">
      <span class="farmp-order-folk" style="background-image:url('${MUFFLE}${encodeURIComponent(o.folk)}.png')"></span>
      <div class="farmp-order-say">${glyphWord(`${o.folk}:${o.crop.id}`)}<span class="farmp-order-ask">${cropIcon(o.crop, 32)}<b translate="no">×${fmt(o.n)}</b></span>
        <button type="button" class="farmp-order-give"><span></span>${amount("coins", o.coins)}</button></div>
      <button type="button" class="farmp-order-later">${icon("close")}</button>
    </div>`);
    b.setAttribute("aria-label", t("{0}'s order", name));
    b.querySelector(".farmp-order-ask").title = `${t(o.crop.name)} ×${fmt(o.n)}`;
    b.querySelector(".farmp-order-folk").title = name;
    b.querySelector(".farmp-order-give span").textContent = t("Give");
    const later = b.querySelector(".farmp-order-later");
    later.title = t("Not now");
    later.setAttribute("aria-label", t("Not now"));
    later.onclick = () => { sfx("tick"); skipped.add(o.i); paint(game); };
    const give = b.querySelector(".farmp-order-give");
    give.onclick = () => {
      const r = fillOrder(game, garden(game), o.i);
      if (typeof r === "string") { toast(t(r), { error: true }); paint(game); return; }
      saveGame();
      sfx("lucky");
      fly("coin", give, document.getElementById("g-coins"), { count: 3 });
      toast(t("Thank you!"));
      changed();
      paint(game);
    };
    return b;
  }
  return { paint };
}
