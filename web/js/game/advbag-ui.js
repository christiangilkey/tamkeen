// What the player carries in an Adventure run, opened from the run's strip over the map (prototype "adv_bag"; the
// owner, 2026-12-12: "tapping it expands it to show every item the player is carrying and what each one does").
// The game's gold-rimmed popup (.gs-game) in the pixel font: the relic first, then every item as a row (its picture
// in its tier frame, its name and ×count, its tier, what it does, how copies stack). A tap outside, ✕ or Esc closes it;
// the battle holds still while it is open (`hold`, livebattle-ui's lbHold) as it does for the pause box.
//
//   openBag({ items, relic, ground, hold, onClose })   the popup; `items` { id: count }, `relic` an id or null, `hold()`
//                                             returns a release (called on close, then `onClose`)
//   (the rows' data: advitems.js bagRows, tested in advbag.test.mjs)

import { h } from "../app.js";
import { t } from "../i18n.js";
import { openModal } from "../components/modal.js";
import { bagRows, relicById } from "./advitems.js";
import { itemPic } from "./advbook-ui.js";

const STYLE = `
.adv-bag-back .modal-box { width: min(420px, calc(100vw - 24px)); }
.adv-bag-list { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--s-12); max-height: min(60vh, 520px); overflow-y: auto; }
.adv-bag-row { display: grid; grid-template-columns: 40px 1fr; gap: 2px var(--s-12); align-items: start; }
.adv-bag-row .ab-pic { grid-row: 1 / span 4; grid-column: 1; }
.adv-bag-row > :not(.ab-pic) { grid-column: 2; }
.adv-bag-name { font-family: var(--fun-font); font-size: var(--fs-16); line-height: var(--lh-head); }
.adv-bag-name small { font-size: var(--fs-14); margin-inline-start: var(--s-4); color: var(--gold); }
.adv-bag-tier { font-size: var(--fs-12); font-weight: 600; color: var(--tier, var(--ink-2)); }
.adv-bag-text { font-size: var(--fs-14); line-height: var(--lh-text); }
.adv-bag-per { font-size: var(--fs-12); color: var(--ink-2); }
.adv-bag-ground { margin: 0 0 var(--s-12); font-size: var(--fs-14); line-height: var(--lh-text); color: var(--ink-2); }
.adv-bag-none { margin: 0; color: var(--ink-2); }
`;
let styled = false;
function addStyle() {
  if (styled) return;
  styled = true;
  const s = document.createElement("style");
  s.textContent = STYLE;
  document.head.append(s);
}

/** How copies stack, or a relic's wait, as one plain line ("" for none). */
function perLine(r) {
  const c = r.card, rl = r.relic ? relicById(r.id) : null;
  if (rl) return t("Ready again {0} s after use", rl.cd);
  if (c.partner) return t("Replaces every {0} you carry", t(c.partner)) + (c.per ? ` · ${t(c.per, ...c.perArgs)}` : "");
  return c.per ? t(c.per, ...c.perArgs) : "";
}

/** The popup. Returns { close }. */
export function openBag({ items = {}, relic = null, ground = "", hold = null, onClose = null } = {}) {
  addStyle();
  const rows = bagRows(items, relic);
  const count = rows.reduce((s, r) => s + (r.relic ? 0 : r.n), 0);
  let release = null;
  try { release = typeof hold === "function" ? hold() : null; } catch { release = null; }
  const m = openModal({ title: count === 1 ? t("Your 1 item") : t("Your {0} items", count), cls: "gs-game adv-bag-back",
    onClose: () => { if (release) { release(); release = null; } if (onClose) onClose(); } });
  if (ground) { // (what the ground under the creature does: in the fight itself only its picture shows)
    const g = h(`<p class="adv-bag-ground" dir="auto"></p>`);
    g.textContent = t("The ground here: {0}", ground);
    m.body.append(g);
  }
  if (!rows.length) {
    const p = h(`<p class="adv-bag-none" dir="auto"></p>`);
    p.textContent = t("No items yet: open satchels and chests to find some.");
    m.body.append(p);
    return { close: m.close };
  }
  const list = h(`<ul class="adv-bag-list"></ul>`);
  for (const r of rows) {
    const c = r.card;
    const li = h(`<li class="adv-bag-row"><div class="adv-bag-name" dir="auto"></div><div class="adv-bag-tier" dir="auto"></div><div class="adv-bag-text" dir="auto"></div></li>`);
    li.prepend(itemPic(r.id, true));
    const name = li.querySelector(".adv-bag-name");
    name.textContent = t(c.name);
    if (r.n > 1) { const k = document.createElement("small"); k.textContent = `×${r.n}`; name.append(k); }
    const tier = li.querySelector(".adv-bag-tier");
    tier.style.setProperty("--tier", r.relic ? "var(--teal)" : c.colour);
    tier.textContent = t(c.tierName);
    li.querySelector(".adv-bag-text").textContent = t(c.text);
    const per = perLine(r);
    if (per) { const d = h(`<div class="adv-bag-per" dir="auto"></div>`); d.textContent = per; li.append(d); }
    list.append(li);
  }
  m.body.append(list);
  return { close: m.close };
}
