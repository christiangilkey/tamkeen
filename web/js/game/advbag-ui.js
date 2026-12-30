// What the player carries in an Adventure run, opened from the run's strip over the map (prototype "adv_bag"; the
// owner, 2026-12-12: "tapping it expands it to show every item the player is carrying and what each one does").
// The game's gold-rimmed popup (.gs-game) in the pixel font: the relic first, then every item as a row (its picture
// in its tier frame, its name and ×count, its tier, what it does, how copies stack). A tap outside, ✕ or Esc closes it;
// the battle holds still while it is open (`hold`, livebattle-ui's lbHold) as it does for the pause box.
//
//   openBag({ items, relic, ground, hold, onClose })   the popup; `items` { id: count }, `relic` an id or null, `hold()`
//                                             returns a release (called on close, then `onClose`)
//   openBagPage({ wrap, ... })                the same inside the game's own frame (prototype run_pages)
//   (the rows' data: advitems.js bagRows, tested in advbag.test.mjs)

import { h } from "../app.js";
import { t } from "../i18n.js";
import { openModal } from "../components/modal.js";
import { bagRows, relicById } from "./advitems.js";
import { itemPic } from "./advbook-ui.js";
import { pageLook } from "./pausepage.js";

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
  const count = rows.reduce((s, r) => s + r.n, 0); // (the relic too, as on the satchel)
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

/** How many items lie in the window at once: large pictures while they fit, then small ones; more go on another page. `w`, `ht`: the window, px;
 *  `art`: px of the screen to a pixel of the pictures. */
export function packOf(n, w, ht, art = 2) {
  const at = (px, gap) => { const cols = Math.max(1, Math.floor((w + gap) / (px + gap))), rows = Math.max(1, Math.floor((ht + gap) / (px + gap))); return { px, gap, cols, rows, big: px >= 40 * art }; };
  const big = at(40 * art, 0), small = at(Math.max(44, 20 * art), 0);
  const p = n <= big.cols * big.rows ? big : n <= small.cols * small.rows ? small : at(Math.max(44, 20 * art), 0);
  if (n > p.cols * p.rows && p.rows > 1) p.rows--; // (the foot is for the arrows)
  return { ...p, each: p.cols * p.rows, pages: Math.max(1, Math.ceil(n / (p.cols * p.rows))) };
}

/** The same inside the game's own frame (prototype run_pages; Chris, 2026-12-29: "it should stay in our game screen ... it
 *  shouldn't just take up the whole screen"): the items lie in the window, the one tapped is told on the stone where the cards
 *  are, nothing scrolls. The X, Pause, Escape and the phone's back close it. Returns { close }. */
export function openBagPage({ wrap, items = {}, relic = null, ground = "", hold = null, onClose = null }) {
  const rows = bagRows(items, relic), count = rows.reduce((s, r) => s + r.n, 0); // (the relic too, as on the satchel)
  let release = null, page = 0, open = true, pack = null, size = "", on = rows[0] || null;
  try { release = typeof hold === "function" ? hold() : null; } catch { release = null; }
  const box = h(`<div class="st-pack" role="dialog"><div class="st-pack-in"></div><p class="st-pack-head" dir="auto"></p><div class="st-pack-say" dir="auto" aria-live="polite"></div><button type="button" class="st-pack-shut"></button></div>`);
  const field = box.querySelector(".st-pack-in"), head = box.querySelector(".st-pack-head"), says = box.querySelector(".st-pack-say"), shut = box.querySelector(".st-pack-shut");
  head.textContent = !count ? t("Your items") : count === 1 ? t("Your 1 item") : t("Your {0} items", count);
  box.setAttribute("aria-label", head.textContent);
  shut.textContent = t("Keep playing");
  const line = (cls, text) => { const p = document.createElement("p"); p.className = cls; p.dir = "auto"; p.textContent = text; return p; };
  /** The words of the one tapped, smaller where they need it. */
  function tell() {
    says.replaceChildren();
    if (on) {
      const c = on.card, name = line("st-pack-name", t(c.name) + (on.n > 1 ? ` ×${on.n}` : "")), tier = line("st-pack-tier", t(c.tierName)), per = perLine(on);
      tier.style.setProperty("--tier", on.relic ? "var(--teal)" : c.colour);
      says.append(name, tier, line("st-pack-text", t(c.text)));
      if (per) says.append(line("st-pack-per", per));
    } else says.append(line("st-pack-text", t("No items yet: open satchels and chests to find some.")));
    if (ground) says.append(line("st-pack-per st-pack-ground", t("The ground here: {0}", ground)));
    fit();
  }
  function fit() {
    for (const [el, sizes] of [[says, [16, 14, 13, 12]], [head, [16, 14, 12]], [shut, [18, 16, 14, 12]]]) {
      for (const s of sizes) { el.style.fontSize = `${s}px`; if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) break; }
    }
  }
  function draw() {
    field.replaceChildren();
    field.style.setProperty("--n", Math.min(pack.cols, Math.max(1, rows.length))); // (a few on a wide screen lie in its middle)
    field.style.setProperty("--px", `${pack.px}px`);
    for (const r of rows.slice(page * pack.each, (page + 1) * pack.each)) {
      const b = h(`<button type="button" class="st-pack-item"></button>`);
      b.classList.toggle("small", !pack.big);
      b.append(itemPic(r.id, pack.big));
      b.setAttribute("aria-label", t(r.card.name) + (r.n > 1 ? ` ×${r.n}` : ""));
      b.setAttribute("aria-pressed", String(r === on));
      if (r.n > 1) { const k = document.createElement("b"); k.dir = "ltr"; k.textContent = `×${r.n}`; b.append(k); }
      b.onclick = () => { on = r; for (const x of field.querySelectorAll(".st-pack-item")) x.setAttribute("aria-pressed", String(x === b)); tell(); };
      field.append(b);
    }
    if (pack.pages > 1) {
      const nav = h(`<div class="st-pack-nav"><button type="button">‹</button><span></span><button type="button">›</button></div>`), [a, z] = nav.querySelectorAll("button");
      a.setAttribute("aria-label", t("Back")); z.setAttribute("aria-label", t("Next"));
      nav.querySelector("span").textContent = t("{0} of {1}", page + 1, pack.pages);
      a.disabled = page === 0; z.disabled = page === pack.pages - 1;
      const go = (d) => { page += d; on = rows[page * pack.each]; draw(); tell(); };
      a.onclick = () => go(-1); z.onclick = () => go(1);
      field.append(nav);
    }
  }
  function lay() {
    const key = `${field.clientWidth},${field.clientHeight}`;
    if (!open || key === size || !field.clientWidth) return;
    size = key;
    pack = packOf(rows.length, field.clientWidth, field.clientHeight, parseFloat(getComputedStyle(wrap).getPropertyValue("--art")) || 2);
    page = on ? Math.floor(rows.indexOf(on) / pack.each) : 0;
    draw(); tell();
  }
  const seen = new ResizeObserver(lay);
  // (the X and Pause of the bar are the way out of the page first, and so is the phone's back, which presses the X)
  const out = (e) => { if (e.target.closest && e.target.closest(".lb-exit, .lb-pause")) { e.stopPropagation(); e.preventDefault(); close(); } };
  const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); close(); } };
  function close() {
    if (!open) return;
    open = false;
    seen.disconnect();
    wrap.removeEventListener("click", out, true);
    document.removeEventListener("keydown", esc, true);
    wrap.classList.remove("st-page");
    box.remove();
    if (release) { release(); release = null; }
    if (onClose) onClose();
  }
  shut.onclick = close;
  wrap.addEventListener("click", out, true);
  document.addEventListener("keydown", esc, true);
  wrap.classList.add("st-page");
  wrap.append(box);
  pageLook(box); // (the pause page's own sizes for the pixel font)
  seen.observe(field);
  shut.focus({ preventScroll: true });
  return { close };
}
