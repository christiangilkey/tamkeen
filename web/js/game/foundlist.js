// "What you found" (prototype calm_finds): the list at the end of a fight, a review, a visit to the pond or the farm. While
// cards were answered a find was only a small thing at the edge (calmfinds.js); here is time for it. The best Legendary
// gets the big moment: large, on its gold plate, with a soft glint and its own sound; nothing covers anything and nothing
// has to be tapped away. Rare and Epic have a row each, the small ones are added up.

import { h } from "../app.js";
import { t } from "../i18n.js";
import { sfx } from "./game.js";
import { TIERS } from "./loot.js";
import { clear, kept, sorted } from "./haul.js";
import { INK, PLAIN_INK, still } from "./calmfinds.js";
import { findArt, findPic, plateOf } from "./findpics.js";

const STYLE = `
.fl { display: grid; gap: var(--s-12); width: 100%; margin-block: var(--s-12) var(--s-16); text-align: start; }
.fl-title { font-size: var(--fs-14); font-weight: 700; text-align: center; }
.fl img, .fl canvas { image-rendering: pixelated; } .fl * { transition: none !important; }
.fl-best { display: grid; justify-items: center; gap: var(--s-4); text-align: center; }
.fl-best > span { position: relative; width: 64px; height: 64px; }
.fl-best > span > :is(img, canvas, .farm-ico) { width: 64px; height: 64px; }
.fl-best.moment > span { animation: fl-land .4s steps(8) both; }
.fl-best i { position: absolute; width: 32px; height: 32px; background: url("${findArt("sparkle_legendary")}") 0 0 / 128px 32px no-repeat; image-rendering: pixelated; opacity: 0; animation: fl-glint .9s steps(1) var(--at) 2; }
@keyframes fl-land { from { transform: translateY(-24px); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes fl-glint { 0% { opacity: 1; background-position-x: 0; } 15% { opacity: 1; background-position-x: -32px; } 30% { opacity: 1; background-position-x: -64px; } 45% { opacity: 1; background-position-x: -96px; } 60% { opacity: 0; } }
.fl-best b { font-size: var(--fs-20); line-height: 1.2; overflow-wrap: anywhere; } .fl-best small { font-size: var(--fs-14); font-weight: 700; }
.fl-rows { display: grid; gap: var(--s-8); }
.fl-row { display: grid; grid-template-columns: 32px minmax(0, 1fr) auto; align-items: center; gap: var(--s-8); min-height: 32px; font-size: var(--fs-14); }
.fl-row > :is(img, canvas, .farm-ico), .fl-small > span > :is(img, canvas, .farm-ico) { width: 32px; height: 32px; flex: none; }
.fl-row > span { min-width: 0; overflow-wrap: anywhere; font-weight: 600; } .fl-row small { display: block; font-size: var(--fs-12); font-weight: 400; opacity: .85; } .fl-row > b { font-size: var(--fs-12); }
.fl-small { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--s-8) var(--s-16); }
.fl-small > span { display: inline-flex; align-items: center; gap: var(--s-4); font-size: var(--fs-16); font-weight: 700; }
.fl.game { font-family: var(--fun-font); }
.fl.game .fl-plate { position: relative; max-width: 100%; box-sizing: border-box; min-width: 176px; height: 48px; padding: 0 24px; display: grid; place-items: center; color: #2e222f; font-size: var(--fs-16); font-weight: 700; white-space: nowrap; border: 0 solid; isolation: isolate; }
.fl.game .fl-plate::before { content: ""; position: absolute; inset: 0; z-index: -1; border-style: solid; border-color: transparent; border-width: 24px 28px; border-image: var(--fl-plate) 12 14 fill / 24px 28px repeat stretch; image-rendering: pixelated; }
`;
function addStyle() { if (!document.getElementById("fl-style")) document.head.append(Object.assign(document.createElement("style"), { id: "fl-style", textContent: STYLE })); }

const picture = (x) => { if (x.make) return x.make(); const i = h(`<img alt="" draggable="false">`); i.src = findPic(x.art, 32); return i; };
const words = (cls, text) => { const e = document.createElement(cls === "sub" ? "small" : "b"); e.dir = "auto"; e.textContent = text; return e; };
/** The words of `e` smaller until they fit its width, never cut. */
export function shrink(e, from, least = 8) {
  for (let s = from; s >= least; s--) { e.style.fontSize = `${s}px`; if (e.scrollWidth <= e.clientWidth + 1) return; }
}

/**
 * The list of `place` (haul.js) at the end of `into`, or nothing when nothing was found. `game`: in a battle's own look.
 * `keepIt`: the finds stay for a later list too (a session that may go on); they are cleared by the caller.
 * Returns the finds shown, or null.
 */
export function foundList(place, into, { game = false, keepIt = false } = {}) {
  const all = kept(place);
  if (!all.length) return null;
  addStyle();
  const { best, rows, small, notes } = sorted(all), el = h(`<section class="fl${game ? " game" : ""}" translate="no"><div class="fl-title" dir="auto"></div></section>`);
  el.firstChild.textContent = t("What you found");
  const ink = (e, tier) => { e.style.color = (game ? INK : PLAIN_INK)[tier]; return e; };
  if (best.length) {
    const [x, ...more] = best, box = h(`<div class="fl-best moment"><span></span></div>`);
    box.firstChild.append(picture(x));
    if (!still()) for (const [l, tp, at] of [[-26, 0, 0.5], [58, -10, 0.8], [54, 40, 1.1]]) { const g = document.createElement("i"); g.style.cssText = `left:${l}px;top:${tp}px;--at:${at}s`; box.firstChild.append(g); }
    else box.classList.remove("moment");
    if (game) { const p = h(`<div class="fl-plate" dir="auto"></div>`); p.textContent = x.text; p.style.setProperty("--fl-plate", `url("${plateOf(x.tier, false)}")`); box.append(p); requestAnimationFrame(() => shrink(p, 16)); }
    else box.append(words("b", x.text));
    if (x.sub) box.append(words("sub", x.sub));
    box.append(ink(words("sub", `${t(TIERS[x.tier].name)} · ${t("1 in {0}", TIERS[x.tier].odds.toLocaleString())}`), x.tier));
    el.append(box);
    rows.unshift(...more);
    setTimeout(() => { if (el.isConnected) sfx("lucky"); }, 700); // (after the end's own sound)
  }
  if (rows.length || notes.length) {
    const list = h(`<div class="fl-rows"></div>`);
    for (const x of [...rows, ...notes]) {
      const r = h(`<div class="fl-row"><span dir="auto"></span></div>`);
      r.prepend(picture(x));
      r.querySelector("span").textContent = x.text;
      if (x.sub) r.querySelector("span").append(words("sub", x.sub));
      if (!x.note) r.append(ink(words("b", t(TIERS[x.tier].name)), x.tier));
      list.append(r);
    }
    el.append(list);
  }
  if (small.length) {
    const list = h(`<div class="fl-small"></div>`);
    for (const x of small) { const s = h(`<span role="img"><b dir="ltr"></b></span>`); s.prepend(picture(x)); s.querySelector("b").textContent = x.n; s.setAttribute("aria-label", x.text); s.title = x.text; list.append(s); }
    el.append(list);
  }
  into.append(el);
  if (!keepIt) clear(place);
  return all;
}
