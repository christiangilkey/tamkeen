// Adventure mode's Item book on the screen (prototype "adventure"; advbook.js keeps it). A game sheet: one line of
// totals, the chosen item's card at the top (its picture in its tier frame, name, what it does, how copies stack, a
// Fog-touched item's price, and its one lore line), then every item by tier as a grid of pictures to tap. Items not
// found yet are a dark "?" frame; seen ones show their picture dimmed. Nothing about foes or creatures is shown here
// (decision 17 C, and no pet rankings): only the items, the relics, and how deep the player has gone.
//
//   openItemBook(game, {back})    the sheet (from the Battle screen's Adventure block); with `back` (a label, "Battle")
//                                 it opens on top of that screen, with a "‹ Battle" button back to it
//   itemCard(id, {fresh})         an item's card as an element (also the pickup card in a run)
//   itemPic(id, big)              an item or relic picture in its tier frame, with a plain stand-in until the art exists

import { h } from "../app.js";
import { t } from "../i18n.js";
import { feature } from "../prototype.js";
import { icon as lineIcon } from "../icons.js";
import { sheet } from "./info.js";
import { cardOf as cardOfItem, itemById, relicById, iconOf, TIERS } from "./advitems.js";
import { bookPages, cleanBook } from "./advbook.js";
import { hintPage } from "./bosshints-ui.js"; // (prototype boss_hints)
import { CHAINS, inPlay as chainsInPlay } from "./advcombo.js";

const cardOf = (id) => cardOfItem(id, { cards: feature("adv_cards") }); // (the card fights' own lines for Glyph chalk, the jar)

const STYLE = `
.ab-top { font-family: var(--fun-font); font-size: var(--fs-20); line-height: var(--lh-head); }
.ab-sub { color: var(--ink-2); font-size: var(--fs-14); }
.ab-card { display: grid; grid-template-columns: auto 1fr; gap: var(--s-4) var(--s-12); align-items: start; padding-block: var(--s-8) var(--s-16);
  border-bottom: 1px solid var(--line); }
.ab-card .ab-pic { grid-row: span 4; }
.ab-name { font-family: var(--fun-font); font-size: var(--fs-20); line-height: var(--lh-head); }
.ab-tier { font-size: var(--fs-12); font-weight: 600; color: var(--tier, var(--ink-2)); }
.ab-text { font-size: var(--fs-16); line-height: var(--lh-text); }
.ab-per, .ab-price { font-size: var(--fs-14); color: var(--ink-2); }
.ab-lore { grid-column: 1 / -1; font-style: italic; font-size: var(--fs-14); color: var(--ink-2); line-height: var(--lh-text); margin: 0; }
.ab-new { font-family: var(--fun-font); font-size: var(--fs-12); color: var(--gold-ink); background: var(--gold); padding: 0 var(--s-4); border-radius: var(--r-pill); margin-inline-start: var(--s-8); }
.ab-tierhead { font-size: var(--fs-14); font-weight: 600; margin: var(--s-16) 0 var(--s-8); display: flex; gap: var(--s-8); align-items: baseline; }
.ab-tierhead small { color: var(--ink-2); font-weight: 400; font-size: var(--fs-12); }
.ab-grid { display: grid; grid-template-columns: repeat(auto-fill, 48px); gap: var(--s-8); }
.ab-cell { position: relative; width: 48px; height: 48px; padding: 0; border: 0; background: none; display: grid; place-items: center; cursor: pointer; border-radius: var(--r-s); }
.ab-cell[aria-pressed="true"] { outline: 2px solid var(--teal); outline-offset: 0; }
.ab-cell .ab-count { position: absolute; inset-inline-end: 0; bottom: 0; font-family: var(--fun-font); font-size: var(--fs-12); line-height: 1; }
.ab-pic { position: relative; display: inline-grid; place-items: center; image-rendering: pixelated; flex: none; }
.ab-pic img { image-rendering: pixelated; grid-area: 1 / 1; }
.ab-pic .ab-frame { width: 100%; height: 100%; }
.ab-pic.no-frame { border: 2px solid var(--tier, var(--line)); border-radius: var(--r-s); }
.ab-pic.big.no-frame { border-width: 4px; }
.ab-pic .ab-stand { grid-area: 1 / 1; display: grid; place-items: center; width: 60%; height: 60%; border-radius: 50%; background: var(--tier, var(--surface-2));
  color: var(--surface); font-family: var(--fun-font); font-size: var(--fs-12); font-weight: 700; }
.ab-pic.big .ab-stand { font-size: var(--fs-16); }
.ab-pic.unknown .ab-stand { background: var(--surface-2); color: var(--ink-2); }
.ab-chain { padding-block: var(--s-4); }
.ab-chain b { font-family: var(--fun-font); }
.ab-pic.seen img:not(.ab-frame) { opacity: .45; filter: grayscale(.6); }
`;
function addStyle() {
  if (document.getElementById("ab-style")) return;
  const s = document.createElement("style");
  s.id = "ab-style";
  s.textContent = STYLE;
  document.head.append(s);
}

const tierOf = (id) => (itemById(id) ? itemById(id).tier : relicById(id) ? "relic" : "unknown");
const RELIC_COLOUR = "var(--teal)";

/**
 * An item's (or relic's) picture in its tier frame: `big` 32 px in a 40 px frame (the card), else 16 px in 20 px.
 * `state`: "found" (default), "seen" (dimmed) or "unknown" (the dark "?" frame, no picture). Until the asset chat's art
 * exists (game/adventure-items-art-brief.md), the frame is a border in the tier's colour and the picture a plain
 * round stand-in with the name's first letter.
 */
export function itemPic(id, big = false, state = "found") {
  addStyle(); // (its frame and stand-in need the book's styles, also when only the picture is used: the run's bag)
  const tier = state === "unknown" ? "unknown" : tierOf(id);
  const px = big ? 32 : 16, fr = big ? 40 : 20;
  const box = h(`<span class="ab-pic${big ? " big" : ""} ${state}" style="width:${fr}px;height:${fr}px"></span>`);
  const colour = TIERS[tier] ? TIERS[tier].colour : tier === "relic" ? RELIC_COLOUR : "";
  if (colour) box.style.setProperty("--tier", colour);
  const frame = h(`<img class="ab-frame" alt="" width="${fr}" height="${fr}">`);
  frame.addEventListener("error", () => { frame.remove(); box.classList.add("no-frame"); }, { once: true });
  frame.src = `game-art/adventure/ui/tier_${tier}${big ? "_big" : ""}.png`;
  box.append(frame);
  const card = cardOf(id);
  const stand = () => { const s = h(`<span class="ab-stand" aria-hidden="true"></span>`); s.textContent = state === "unknown" ? "?" : (card ? t(card.name) : "?").slice(0, 1); return s; };
  if (state === "unknown") { box.append(stand()); return box; }
  const img = h(`<img alt="" width="${px}" height="${px}">`);
  img.addEventListener("error", () => img.replaceWith(stand()), { once: true });
  img.src = `game-art/adventure/${relicById(id) ? "relics" : "items"}/${iconOf(id)}${big ? "_big" : ""}.png`; // (its own picture, or the one standing in until it is drawn)
  box.append(img);
  return box;
}

/** An item's card: picture, name, tier, what it does, how copies stack, a Fog-touched price, a relic's cooldown, and
 * its lore line. `fresh`: first time found ("New"); `state` as itemPic's (an unknown item shows only "Not found yet"). */
export function itemCard(id, { fresh = false, state = "found" } = {}) {
  addStyle();
  const c = cardOf(id);
  const box = h(`<div class="ab-card"></div>`);
  if (!c) return box;
  box.append(itemPic(id, true, state));
  const name = h(`<div class="ab-name" dir="auto"></div>`);
  name.textContent = state === "unknown" ? t("Not found yet") : t(c.name);
  if (fresh) { const n = h(`<span class="ab-new"></span>`); n.textContent = t("New"); name.append(n); }
  const tier = h(`<div class="ab-tier" dir="auto"></div>`);
  tier.style.setProperty("--tier", c.tier === "relic" ? RELIC_COLOUR : c.colour);
  tier.textContent = t(c.tierName);
  box.append(name, tier);
  if (state === "unknown") return box;
  const text = h(`<div class="ab-text" dir="auto"></div>`);
  text.textContent = t(c.text);
  box.append(text);
  const rel = relicById(id);
  const per = h(`<div class="ab-per" dir="auto"></div>`);
  per.textContent = rel ? t("Ready again {0} s after use", rel.cd) : c.partner ? t("Replaces every {0} you carry", t(c.partner)) + (c.per ? ` · ${t(c.per, ...c.perArgs)}` : "") : c.per ? t(c.per, ...c.perArgs) : "";
  if (per.textContent) box.append(per);
  if (c.price) { const p = h(`<div class="ab-price" dir="auto"></div>`); p.textContent = t(c.price); box.append(p); }
  if (state === "seen") { const s = h(`<div class="ab-per" dir="auto"></div>`); s.textContent = t("Seen, not taken yet"); box.append(s); }
  const lore = h(`<p class="ab-lore" dir="auto"></p>`);
  lore.textContent = t(c.lore);
  box.append(lore);
  return box;
}

const TIER_HEAD = { relic: "Relics" };

/** (prototype adv_combos) The chain effects found, under the items: each one's name and what it does, a "?" for the
 * rest, and the one rule to try. */
function chainPage(body, book) {
  const ids = chainsInPlay(), has = book.chains || {};
  const head = h(`<div class="ab-tierhead"><span dir="auto"></span><small dir="auto"></small></div>`);
  head.querySelector("span").textContent = t("Chain effects");
  head.querySelector("small").textContent = t("{0} of {1}", ids.filter((id) => has[id]).length, ids.length);
  const tip = h(`<div class="ab-per" dir="auto"></div>`);
  tip.textContent = t("Leave something behind with one move, then set it off with another.");
  body.append(head, tip);
  for (const id of ids) {
    const row = h(`<div class="ab-text ab-chain" dir="auto"><b></b> <span></span></div>`);
    row.querySelector("b").textContent = has[id] ? t(CHAINS[id].name) : "?";
    row.querySelector("span").textContent = has[id] ? t(CHAINS[id].line) : t("Not found yet");
    body.append(row);
  }
}

/** The Item book sheet. `game` is the game save (its `adventure` holds the book). `back`: the name of the screen it
 * was opened from ("Battle"); then the book opens on top of that screen instead of in its place, and a back button
 * like the Battle screen's own (owner's bug, 2026-12-14: "no back button in the item book menu") closes the book and
 * leaves the player where they were. Returns the sheet's close. */
export function openItemBook(game, { back = null } = {}) {
  if (!feature("adventure")) return () => {};
  addStyle();
  const book = cleanBook(game && game.adventure);
  const view = bookPages(book);
  const { body, close } = sheet(t("Item book"), `<img class="ab-book" alt="" width="32" height="32">`, { over: !!back });
  if (back) {
    const b = h(`<button type="button" class="ghost bt-back ab-back">${lineIcon("chevronLeft", 18)}<span></span></button>`);
    b.querySelector("span").textContent = t(back);
    b.onclick = close;
    body.append(b);
  }
  const bookImg = body.parentElement.querySelector(".ab-book");
  if (bookImg) { bookImg.style.imageRendering = "pixelated"; bookImg.addEventListener("error", () => bookImg.remove(), { once: true }); bookImg.src = "game-art/adventure/ui/book.png"; }
  const top = h(`<div><div class="ab-top" dir="auto"></div><div class="ab-sub" dir="auto"></div></div>`);
  top.querySelector(".ab-top").textContent = t("{0} of {1} found", view.found, view.total);
  const bits = [view.runs === 1 ? t("1 run") : t("{0} runs", view.runs)];
  if (view.best) bits.push(view.best === 1 ? t("deepest run: 1 area") : t("deepest run: {0} areas", view.best));
  if (view.wins) bits.push(view.wins === 1 ? t("the Word Collector beaten once") : t("the Word Collector beaten {0} times", view.wins));
  top.querySelector(".ab-sub").textContent = bits.join(" · ");
  const slot = h(`<div class="ab-slot" aria-live="polite"></div>`);
  body.append(top, slot);
  const stateOf = (e) => (e.found ? "found" : e.seen ? "seen" : "unknown");
  let chosen = null;
  const show = (e, btn) => {
    slot.replaceChildren(itemCard(e.id, { state: stateOf(e) }));
    if (chosen) chosen.setAttribute("aria-pressed", "false");
    chosen = btn;
    btn.setAttribute("aria-pressed", "true");
  };
  let first = null;
  for (const page of view.pages) {
    const head = h(`<div class="ab-tierhead"><span dir="auto"></span><small dir="auto"></small></div>`);
    head.querySelector("span").textContent = t(TIER_HEAD[page.tier] || TIERS[page.tier].name);
    const got = page.entries.filter((e) => e.found).length;
    head.querySelector("small").textContent = t("{0} of {1}", got, page.entries.length);
    const grid = h(`<div class="ab-grid" role="list"></div>`);
    for (const e of page.entries) {
      const st = stateOf(e);
      const b = h(`<button type="button" class="ab-cell" role="listitem" aria-pressed="false"></button>`);
      b.append(itemPic(e.id, true, st));
      b.setAttribute("aria-label", st === "unknown" ? t("Not found yet") : t(cardOf(e.id).name));
      if (e.found > 1) { const n = h(`<span class="ab-count"></span>`); n.textContent = `×${e.found}`; b.append(n); }
      b.onclick = () => show(e, b);
      grid.append(b);
      if (!first && e.found) first = [e, b];
    }
    body.append(head, grid);
  }
  if (feature("adv_combos")) chainPage(body, book);
  if (feature("boss_hints")) hintPage(body, game);
  if (first) show(...first);
  else { const p = h(`<p class="ab-sub" dir="auto"></p>`); p.textContent = t("Items you find on an Adventure run are kept here, with a line of their story."); slot.append(p); }
  return close;
}
