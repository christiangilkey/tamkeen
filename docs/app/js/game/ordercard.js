// A Muffle's order, on the game side (the owner, 2026-11-28: "I think maybe the order page should be a little bit more
// fun and interesting as well"): the stepped pixel frame and the pixel font, the Muffle who asked, its speech bubble in
// their forgotten script with what it wants drawn big ("5 x" a pepper: the known-words rule, muffles.js, holds, since
// no real word shows), how many you have as a pixel bar, the coins as a chip, and a game button to give them. When
// you're short it says kindly how many more to grow. Used by the market's orders (farm-ui.js openOrder) and the
// festival's (festival-ui.js).

import { h, toast } from "../app.js";
import { t } from "../i18n.js";
import { glyphsFor } from "./muffles.js";
import { icon } from "./render.js";
import { amount, fmt } from "./screenparts.js";
import { fly } from "./fly.js";
import { sfx } from "./game.js";

const MUFFLE = new URL("../../game-art/muffle/", import.meta.url).href;
const glyphWord = (word) => `<span class="order-gw">${glyphsFor(word).map((g) => `<i class="mg" style="--g:${g}"></i>`).join("")}</span>`;

/**
 * Open an order card. `title` (shown as is), `folk` (the Muffle's id: its sprite, game-art/muffle/<folk>.png),
 * `wants`: [{key, pic(px) (a crop's pixel icon at px), name, n, have}], `coins` (what it pays), `gift` ({pic, name}: a
 * thing that comes with it, or null), `done` (filled already: `doneText` says so), `thanks` (the toast once given:
 * "Thank you!" unless said), `give()` (fills it: an error message string, or anything else when given). Returns {close}.
 */
export function openOrderCard({ title, folk, wants, coins, gift = null, done = false, doneText = "", thanks = "", give }) {
  document.querySelector(".order-wrap")?.remove();
  if (done) wants = wants.map((w) => ({ ...w, have: w.n })); // (filled: its bars full, whatever the barn holds now)
  const short = wants.reduce((s, w) => s + Math.max(0, w.n - w.have), 0);
  const big = wants.length === 1 ? 64 : 48; // (4x or 3x: whole pixels)
  const ask = wants.map((w) => `<span class="order-ask">${w.pic(big)}<b>×${fmt(w.n)}</b></span>`).join("");
  const wrap = h(`<div class="game-sheet-wrap over order-wrap"><div class="game-sheet order-sheet" role="dialog">
    <div class="game-sheet-head"><strong class="info-title"><span></span></strong><span class="spacer"></span>
      <button type="button" class="ghost icon" data-close title="Close">${icon("close")}</button></div>
    <div class="game-sheet-body order-body">
      <div class="order-scene">
        <span class="order-folk" style="background-image:url('${MUFFLE}${encodeURIComponent(folk)}.png')"></span>
        <div class="order-bubble">${glyphWord(`${folk}:${wants.map((w) => w.key).join(",")}`)}<span class="order-asks">${ask}</span>${glyphWord("please")}</div>
      </div>
      <div class="order-wants"></div>
      <div class="order-pays"><span class="order-label"></span><span class="order-chip order-coins">${amount("coins", coins)}</span></div>
      <p class="order-note"></p>
      <button type="button" class="primary order-give"></button>
    </div></div></div>`);
  wrap.querySelector(".info-title span").textContent = title;
  wrap.querySelector(".order-sheet").setAttribute("aria-label", title);
  wrap.querySelector(".order-label").textContent = t("Pays");
  const list = wrap.querySelector(".order-wants");
  for (const w of wants) {
    const full = w.have >= w.n;
    const row = h(`<div class="order-want${full ? " full" : ""}"><span class="order-pic">${w.pic(32)}</span><span class="order-name"></span>
      <span class="order-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${w.n}" aria-valuenow="${Math.min(w.n, w.have)}"><i style="width:${Math.round((100 * Math.min(w.n, w.have)) / w.n)}%"></i></span>
      <b class="order-count">${fmt(Math.min(w.have, w.n))} / ${fmt(w.n)}</b></div>`);
    row.querySelector(".order-name").textContent = w.name;
    list.append(row);
  }
  if (gift) {
    const chip = h(`<span class="order-chip order-gift">${gift.pic}<span></span></span>`);
    chip.querySelector("span").textContent = gift.name;
    wrap.querySelector(".order-pays").append(chip);
  }
  const note = wrap.querySelector(".order-note");
  note.textContent = done ? doneText : short ? t("{0} more to go: grow them on your farm.", fmt(short)) : "";
  note.hidden = !note.textContent;
  const btn = wrap.querySelector(".order-give");
  btn.textContent = done ? t("Filled") : t("Give");
  btn.disabled = done || short > 0;
  const close = () => { wrap.remove(); document.removeEventListener("keydown", onKey, true); };
  const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
  document.addEventListener("keydown", onKey, true);
  wrap.addEventListener("click", (e) => { if (e.target === wrap || e.target.closest("[data-close]")) close(); });
  btn.onclick = () => {
    const r = give();
    if (typeof r === "string") { toast(t(r), { error: true }); return; }
    sfx("lucky");
    fly("coin", btn, document.getElementById("g-coins"), { count: 3 });
    toast(thanks || t("Thank you!"));
    close();
  };
  document.body.append(wrap);
  return { close };
}
