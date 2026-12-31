// Dress up and Feed, easy to find (prototype "dress_feed"; the owner, 2026-11-28: "I feel like there should be an easier
// way to see how to dress up and how to feed your creature", and his pick: "tapping the creature shows three boxes to
// the right of it showing Feed, Dress up and Pat"). The boxes are habitat.js's; here are the two sheets they open:
//   - Dress up: the creature big in the middle with its slots round it, what you own for the chosen slot (one tap puts
//     it on, None takes it off), and its colourings. Eggs wear a hat and something on the back only; a creature with
//     wings of its own wears nothing on its back (rules.wearProblem, the same rules as everywhere).
//   - Feed: its hearts, today's meals, whether it is hungry, and every food you have in one grid: the baker's, the
//     farm's crops and the basket's fish. One tap feeds it; its favourite is starred and counts double.
// Both in the game side's look (the stepped pixel frame of info.sheet, pixel tiles).

import { h, toast } from "../app.js";
import { t } from "../i18n.js";
import { icon as lineIcon } from "../icons.js";
import { FOODS, itemById, prizeOf } from "./data.js";
import { formOf } from "./genome.js";
import { FEEDS_PER_DAY, feed, hearts, isHungry } from "./idle.js";
import { dayKey, equip, reshape, variantOptions, wearProblem } from "./rules.js";
import { eggPicture, icon, loadImage } from "./render.js";
import { portrait, badgeToast } from "./battle-ui.js";
import { saveGame, sfx } from "./game.js";
import { sheet } from "./info.js";
import { art, grid, progressText, tile } from "./screenparts.js";
import { marketStall } from "./market.js";
import { feature } from "../prototype.js";
import { inSkin, lettersPlace, outOfSkin, skinOff, skinOption, skinPut } from "./halo-ui.js";
import { BACKS, backsOn, hasBack, wearBack, wornBack } from "./cardbacks.js";
import { loadCards, part } from "./cardart.js";
import { barnKey, barnList } from "./farm.js";
import { feedCrop, isFavourite } from "./farmuses.js";
import { cropIcon } from "./farm-ui.js";
import { feedFish, fishingOf } from "./fishing.js";
import { fishById } from "./fishdata.js";
import { fishPicture } from "./fishart.js";
import { TIERS } from "./loot.js";
import { HUNGRY_PERCENT } from "./hunger-ui.js";

/** Is the prototype on? */
export const dressFeedOn = () => feature("dress_feed");

/** The slots, in the order they sit round the creature: three on its left, three on its right. */
const ORDER = ["hat", "face", "neck", "held", "back", "shirt"];
const SLOT_WORD = { hat: "Hat", face: "Face", neck: "Neck", held: "Held", back: "Back", shirt: "Shirt" };
const isEggNow = (c) => formOf(c).id === "egg";
/** Which slots this creature uses: an egg only the hat and the back. */
export const slotsFor = (c) => (isEggNow(c) ? ["hat", "back"] : ORDER);
/** Why it can't wear anything in `slot` at all: "wings" for the back of a creature with wings of its own, "shirt" for
 * one with no place for a shirt, else "". */
export function slotProblem(c, slot) {
  if ((slot !== "back" && slot !== "shirt") || isEggNow(c)) return "";
  // (any item of the slot tells: rules.wearProblem says the same for every one of them)
  return wearProblem(c, { id: `${slot}/x`, slot });
}
/** The same in words: under the slot, and in full. */
const NO_WORD = { wings: "Own wings", shirt: "No shirts" };
const NO_TEXT = { wings: "It has wings of its own, so nothing goes on its back.", shirt: "It has no place for a shirt." };

/** The picture of the creature out, as big as the sheet has room for. */
const bigPicture = (c, size) => (isEggNow(c) ? eggPicture(c, Math.round(size * 0.55), "px-icon") : portrait(c, size));

let lastSlot = "hat"; // (the slot last looked at, for next time)

/** The Dress up sheet. `changed()` runs after anything is put on or taken off; `go(tab)` opens a game page. */
export function openDressUp(game, { changed = () => {}, go = null } = {}) {
  const c = game.creature;
  const { body, close } = sheet("Dress up", "nav_wardrobe");
  body.closest(".game-sheet").classList.add("df-sheet");
  const slots = slotsFor(c);
  if (!slots.includes(lastSlot) || slotProblem(c, lastSlot)) lastSlot = slots.find((s) => !slotProblem(c, s)) || slots[0];

  const paint = () => {
    body.replaceChildren();
    const on = c.equipped || {};
    // the creature, its slots round it
    const stage = h(`<div class="df-stage"><div class="df-side"></div><div class="df-pic"></div><div class="df-side"></div></div>`);
    const [left, right] = stage.querySelectorAll(".df-side");
    const half = Math.ceil(slots.length / 2);
    slots.forEach((s, i) => {
      const no = slotProblem(c, s);
      const it = on[s] ? itemById(on[s]) : null;
      const b = h(`<button type="button" class="df-slot${it ? " worn" : ""}${s === lastSlot ? " picked" : ""}${no ? " no" : ""}">
        <span class="df-slot-pic">${no ? icon("ui/slot_empty", 24) : it ? art(it, 40) : icon("ui/slot_empty", 24)}</span><span class="df-slot-word"></span></button>`);
      b.querySelector(".df-slot-word").textContent = no ? t(NO_WORD[no]) : t(SLOT_WORD[s]);
      b.setAttribute("aria-pressed", s === lastSlot ? "true" : "false");
      if (no) b.title = t(NO_TEXT[no]);
      b.onclick = () => {
        if (no) { toast(t(NO_TEXT[no])); return; }
        lastSlot = s; sfx("tick"); paint();
      };
      (i < half ? left : right).append(b);
    });
    stage.querySelector(".df-pic").append(bigPicture(c, 144));
    body.append(stage);

    // what you own for the chosen slot
    const head = h(`<div class="df-head"><span class="df-label"></span><span class="df-sub"></span></div>`);
    head.querySelector(".df-label").textContent = t(SLOT_WORD[lastSlot]);
    head.querySelector(".df-sub").textContent = t("Tap one to put it on");
    body.append(head);
    const mine = game.owned.map(itemById).filter((it) => it && it.slot === lastSlot);
    // The things lie in a place as tall as the fullest slot's (unseen blank tiles in the same place; every tile is
    // one height, app.css), so choosing a slot moves nothing: the creature and its slots above jumped by up to 90px
    // on a phone when two slots held different numbers of things (the owner, 2026-12-01: "Fix all issues like this
    // where things shift when selecting a response").
    const items = h(`<div class="steady df-items"></div>`);
    if (!mine.length) {
      const empty = h(`<p class="df-note"></p>`);
      empty.textContent = t("Nothing for this slot yet. The tailor at the market has more.");
      items.append(empty);
    } else {
      const g = grid();
      g.classList.add("df-grid");
      g.append(tile({ pic: icon("ui/slot_empty", 32), name: t("None"), on: !on[lastSlot], open: on[lastSlot] ? () => wear(null) : null }));
      for (const it of mine) {
        const worn = on[lastSlot] === it.id;
        const cant = worn ? "" : wearProblem(c, it);
        const b = tile({ pic: art(it, 48), name: it.name, on: worn, rarity: it, sub: worn ? `${icon("check")}<span>${t("Wearing")}</span>` : "",
          open: worn ? () => wear(null) : cant ? () => cantWear(c, it, cant) : () => wear(it.id) });
        g.append(b);
      }
      items.append(g);
    }
    const room = grid();
    room.classList.add("df-grid", "steady-ghost");
    room.setAttribute("aria-hidden", "true");
    const most = Math.max(...slots.map((slot) => game.owned.map(itemById).filter((it) => it && it.slot === slot).length + 1));
    for (let i = 0; i < most; i++) room.append(tile({ pic: "", name: "", sub: "" }));
    items.append(room);
    body.append(items);
    if (isEggNow(c)) body.append(note("Eggs wear a hat and something on the back. Everything else waits until it hatches."));

    // its colourings (a juvenile's: rules.reshape; the skin for beating the Word Collector at any age: halo-ui.js)
    const skin = skinOption(c), young = formOf(c).id === "juvenile";
    if (young || skin) {
      const look = h(`<div class="df-head"><span class="df-label"></span></div>`);
      look.querySelector(".df-label").textContent = t("Colouring");
      body.append(look);
      const row = h(`<div class="df-colours"></div>`);
      const index = game.roster.indexOf(c);
      // (a Collector's skin won and not chosen yet: open to a tap, which takes it, rules.reshape)
      for (const o of [{ id: null, name: "Usual", open: true }, ...(young ? variantOptions(game, c).map((x) => (x.choose ? { ...x, open: true } : x)) : []), ...(skin ? [skin] : [])]) {
        const now = o.skin ? o.on : !inSkin(c) && (!young || (c.variant || null) === o.id);
        const b = h(`<button type="button" class="df-colour${now ? " picked" : ""}${o.open ? "" : " locked"}"><span class="df-colour-pic"></span><span class="df-colour-word"></span></button>`);
        b.querySelector(".df-colour-pic").append(portrait(o.look || { ...outOfSkin(c), ...(young ? { show: null, variant: o.id } : {}) }, 56));
        if (!o.open) b.querySelector(".df-colour-pic").append(h(`<span class="df-lock">${icon("lock")}</span>`));
        b.querySelector(".df-colour-word").textContent = t(o.name);
        b.setAttribute("aria-pressed", now ? "true" : "false");
        b.onclick = () => {
          if (!o.open) { lockedColouring(c, o); return; } // (how to earn it, in a popup of this sheet's own look)
          if (now) return; // (one it has: a tap puts it on, as before; no popup in the way)
          if (o.skin) skinPut(c);
          else { skinOff(c); if (young) reshape(game, index, { variant: o.id }); }
          saveGame(); sfx("tick"); changed(); paint();
        };
        row.append(b);
      }
      body.append(row);
    }

    // the freed letters, won by beating the Word Collector with this creature (halo.js; null while the reward is the skin)
    const letters = lettersPlace(c, () => { changed(); paint(); });
    if (letters) body.append(letters);

    // the back of its battle cards (prototype cards_backs): the player's, whichever creature is dressed
    if (backsOn()) body.append(cardBacksRow(game, () => { changed(); paint(); }));

    // more things to wear
    const more = h(`<div class="row df-more"><button type="button">${icon("market")}<span></span></button></div>`);
    more.querySelector("span").textContent = t("More at the tailor");
    more.querySelector("button").onclick = () => { close(); if (go) { marketStall("tailor"); go("market"); } };
    body.append(more);
  };
  const wear = (id) => {
    equip(game, lastSlot, id);
    saveGame();
    sfx(id ? "lucky" : "tick");
    changed();
    paint();
  };
  paint();
  return close;
}

/** "Your battle cards" (the owner, 2026-12-29, of its old heading "Card backs": "I don't understand that card backs here, like what the
 * purpose of these are"): a part of its own under a line, with what it is for; the plain one and the bosses' (cardbacks.js), each not won
 * yet with a lock and whose it is under it. */
function cardBacksRow(game, done) {
  const box = h(`<section class="df-cards"><div class="df-label"></div><p class="df-note"></p><div class="df-colours"></div></section>`), row = box.lastElementChild;
  box.querySelector(".df-label").textContent = t("Your battle cards");
  box.querySelector(".df-note").textContent = t("How your cards look in battle. Beat a boss to win a new design.");
  const picture = (b, px) => {
    const c = Object.assign(document.createElement("canvas"), { width: 33, height: 46, className: "df-back" });
    c.style.width = `${33 * px}px`;
    loadCards(loadImage).then((ok) => { const p = ok && part(`card_back_${b.art || "plain"}`, b.art ? b.glow : "", "", { coarse: true }); if (p) c.getContext("2d").drawImage(p, 0, 0); });
    return c;
  };
  for (const b of BACKS) {
    const open = hasBack(game, b), now = wornBack(game) === b;
    const btn = h(`<button type="button" class="df-colour${now ? " picked" : ""}${open ? "" : " locked"}"><span class="df-colour-pic"></span><span class="df-colour-word"></span></button>`);
    btn.querySelector(".df-colour-pic").append(picture(b, 2));
    btn.querySelector(".df-colour-word").textContent = t(b.name);
    if (!open) {
      const who = h(`<span class="df-boss">${lineIcon("lock", 16)}<span></span></span>`);
      who.lastElementChild.textContent = t(b.of);
      btn.append(who);
    }
    btn.setAttribute("aria-pressed", now ? "true" : "false");
    btn.onclick = () => {
      if (now) return;
      if (!open) { popup(t(b.name), picture(b, 4), (body) => body.append(Object.assign(h(`<p class="df-note"></p>`), { textContent: t("Beat {0} in Adventure to earn it.", t(b.of)) }))); return; }
      wearBack(game, b.id);
      saveGame(); sfx("tick"); done();
    };
    row.append(btn);
  }
  return box;
}

const note = (text) => Object.assign(h(`<p class="df-note"></p>`), { textContent: t(text) });

// A small popup over the Dress up sheet, in its own look (info.sheet over it: the gold-rimmed pixel panel, its title
// with a picture and the close x): the thing big, and a few lines under it. The owner, 2026-11-29: "When clicking on
// the creature costumes in this screen, it should have a pop-up in the same style as this screen is that shows you how
// to unlock each costume."
function popup(title, pic, fill) {
  const { body, close } = sheet(title, "nav_wardrobe", { over: true });
  body.closest(".game-sheet").classList.add("df-pop");
  const view = h(`<div class="df-pop-pic"></div>`);
  view.append(pic);
  body.append(view);
  fill(body);
  const ok = h(`<div class="row df-pop-ok"><button type="button" class="primary"></button></div>`);
  ok.querySelector("button").textContent = t("OK");
  ok.querySelector("button").onclick = () => close();
  body.append(ok);
  return close;
}

/** A colouring not earned yet: it on this creature, and how to earn it, from the game's own rule (data.VARIANTS
 * `how`; rules.variantOptions), with how far it has got for one earned by a feat ("143 / 200 words"), and the thing
 * to wear that comes with it. Nothing here is bought: a colouring is only ever earned. */
export function lockedColouring(c, o) {
  popup(t(o.name), portrait(o.look || { ...outOfSkin(c), show: null, variant: o.id }, 144), (body) => {
    const head = h(`<div class="df-head"><span class="df-label"></span><span class="df-sub"></span></div>`);
    head.querySelector(".df-label").textContent = t("How to unlock it");
    head.querySelector(".df-sub").innerHTML = `${icon("lock")} <span></span>`;
    head.querySelector(".df-sub span").textContent = t("Not earned yet");
    body.append(head, Object.assign(h(`<p class="df-note"></p>`), { textContent: o.line ? o.line : `${t(o.why)}.` }));
    if (o.progress) {
      const [n, goal] = o.progress;
      const bar = h(`<div class="df-progress"><div class="df-bar"><i></i></div><span class="df-sub" translate="no"></span></div>`);
      bar.querySelector("i").style.width = `${Math.round((100 * Math.min(n, goal)) / Math.max(goal, 1e-9))}%`;
      bar.querySelector("span").textContent = progressText(o);
      body.append(bar);
    }
    const prize = prizeOf(o.id);
    if (prize) {
      const gift = h(`<div class="df-prize"><span class="df-prize-pic"></span><span class="df-note"></span></div>`);
      gift.querySelector(".df-prize-pic").innerHTML = art(prize, 32);
      gift.querySelector(".df-note").textContent = t("It comes with {0}.", t(prize.name));
      body.append(gift);
    }
  });
}

/** A thing it has but can't wear (rules.wearProblem): an egg's "not until it hatches", wings of its own, or no place for a shirt. */
function cantWear(c, it, why) {
  popup(t(it.name), h(art(it, 96)), (body) => {
    body.append(note(why === "egg" ? "Eggs wear a hat and something on the back. Everything else waits until it hatches."
      : NO_TEXT[why]));
  });
}

/** How many meals the creature out has had today (of FEEDS_PER_DAY). */
export const mealsToday = (c, now = new Date()) => (c.fed && c.fed.day === dayKey(now) ? c.fed.n : 0);

/**
 * Everything the creature out could eat now, for the Feed sheet: [{key, kind, pic, name, n, loved, tier}], the
 * favourites first. kind: "food" (the baker's: game.items), "crop" (the farm's barn: "crop:tier") or "fish" (the
 * basket: one entry per kind and rarity, fed from the first of them).
 */
export function foodsFor(game, c) {
  const out = [];
  for (const f of FOODS) if (game.items[f.id] > 0) out.push({ key: f.id, kind: "food", name: f.name, n: game.items[f.id], loved: f.loves === c.type, tier: -1 });
  if (feature("farm")) for (const b of barnList(game)) out.push({ key: barnKey(b.crop.id, b.tier), kind: "crop", name: b.crop.name, crop: b.crop, n: b.n, loved: isFavourite(c.type, b.crop.id), tier: b.tier });
  const bag = (fishingOf(game).bag || []);
  const seen = new Map();
  for (const fish of bag) {
    const k = `${fish.sp}:${fish.t}`;
    if (seen.has(k)) { seen.get(k).n++; continue; }
    const kind = fishById(fish.sp);
    if (!kind) continue;
    const e = { key: k, kind: "fish", name: kind.name, sp: fish.sp, n: 1, loved: c.type === "tide", tier: fish.t };
    seen.set(k, e);
    out.push(e);
  }
  // (favourites first; then the baker's, the crops, the fish, each as they came)
  return out.map((e, i) => [e, i]).sort((a, b) => (b[0].loved - a[0].loved) || a[1] - b[1]).map(([e]) => e);
}

/** Feed it one of foodsFor's entries. Returns {loved, badges} or an error message string. */
export function feedOne(game, e, now = new Date()) {
  if (e.kind === "food") { const r = feed(game, e.key, now); return typeof r === "string" ? r : { loved: r.loved, badges: [] }; }
  if (e.kind === "crop") { const r = feedCrop(game, e.key, null, now, FEEDS_PER_DAY); return typeof r === "string" ? r : { loved: r.loved, badges: [] }; }
  const bag = fishingOf(game).bag || [];
  const i = bag.findIndex((f) => `${f.sp}:${f.t}` === e.key);
  if (i < 0) return "That fish isn't in your basket.";
  const r = feedFish(game, i, now);
  return typeof r === "string" ? r : { loved: r.loved, badges: r.badges || [] };
}

/** The Feed sheet. `changed()` runs after a meal; `go(tab)` opens a game page (the baker's stall for more food). */
export function openFeed(game, { changed = () => {}, go = null } = {}) {
  const c = game.creature;
  const { body, close } = sheet("Feed", "food_berry");
  body.closest(".game-sheet").classList.add("df-sheet");
  const seen = new Map(); // every food shown since the sheet opened, in the order it first showed (key → its entry)
  const paint = () => {
    body.replaceChildren();
    const now = new Date();
    const top = h(`<div class="df-feedtop"><span class="df-feedpic"></span><div class="df-who"><b class="df-name" translate="no"></b>
      <span class="df-hearts"></span><span class="df-meals"></span></div></div>`);
    top.querySelector(".df-feedpic").append(bigPicture(c, 96));
    top.querySelector(".df-name").textContent = c.name || "";
    top.querySelector(".df-name").hidden = !c.name;
    const n = hearts(c);
    top.querySelector(".df-hearts").innerHTML = Array.from({ length: 5 }, (_, i) => icon(i < n ? "heart_full" : "heart_empty")).join("");
    top.querySelector(".df-hearts").title = t("{0} of 5 hearts", n);
    const meals = mealsToday(c, now);
    top.querySelector(".df-meals").textContent = t("Meals today: {0} of {1}", meals, FEEDS_PER_DAY);
    body.append(top);
    if (isEggNow(c)) {
      body.append(note("Eggs don't eat. Hatch it first."));
      body.append(moreFood());
      return;
    }
    // One place for the line about being hungry and the line about being full, there from the start with both lying
    // in it (the one that doesn't apply unseen): a meal takes the first away and the day's last meal brings the
    // second, and the creature above and the food below used to move by a line or two each time (the owner,
    // 2026-12-01: "Fix all issues like this where things shift when selecting a response").
    const full = meals >= FEEDS_PER_DAY;
    const state = h(`<div class="steady df-status"></div>`);
    const lines = [[note("Full for today: it eats again tomorrow."), full]];
    if (feature("hunger")) {
      const hungry = h(`<p class="df-hungry">${icon("food_berry", 16)}<span></span></p>`);
      hungry.querySelector("span").textContent = t("Hungry: it fights at {0}% strength until it eats.", 100 - HUNGRY_PERCENT);
      lines.unshift([hungry, isHungry(c, now)]);
    }
    for (const [line, on] of lines) {
      line.classList.toggle("steady-ghost", !on);
      if (!on) line.setAttribute("aria-hidden", "true");
      state.append(line);
    }
    body.append(state);
    // (a food eaten up keeps its tile, empty, until the sheet is closed: the tiles after it don't close up)
    const have = foodsFor(game, c);
    for (const e of have) if (!seen.has(e.key)) seen.set(e.key, e);
    const foods = [...seen.keys()].map((key) => have.find((e) => e.key === key) || { ...seen.get(key), n: 0 });
    if (!foods.length) {
      body.append(note("You have no food yet. The baker at the market sells it, and crops from the farm and fish from the pond feed it too."));
      body.append(moreFood(true));
      return;
    }
    const head = h(`<div class="df-head"><span class="df-label"></span><span class="df-sub"></span></div>`);
    head.querySelector(".df-label").textContent = t("Your food");
    head.querySelector(".df-sub").textContent = t("Tap one to feed it");
    if (full) head.querySelector(".df-sub").style.visibility = "hidden"; // (its room stays: the line is as tall as before)
    body.append(head);
    const g = grid();
    g.classList.add("df-grid");
    for (const e of foods) {
      const pic = e.kind === "food" ? icon(e.key, 32) : e.kind === "crop" ? cropIcon(e.crop, 32) : "";
      const sub = e.tier >= 0 && TIERS[e.tier] ? `<span style="color:${TIERS[e.tier].colour}">${t(TIERS[e.tier].name)}</span>` : "";
      const b = tile({ pic, name: e.name, sub, count: e.n, open: full || !e.n ? null : () => {
        const r = feedOne(game, e);
        if (typeof r === "string") { toast(t(r), { error: true }); return; }
        sfx(r.loved ? "lucky" : "pet");
        toast(r.loved ? t("It loved that! {0} of 5 hearts", hearts(c)) : t("Yum. {0} of 5 hearts", hearts(c)));
        for (const id of r.badges) badgeToast(id);
        saveGame(); changed(); paint();
      } });
      if (e.kind === "fish") b.querySelector(".gs-tile-pic").append(fishPicture(e.sp, e.tier, 2));
      if (!e.n) b.classList.add("df-gone"); // (eaten up: its tile stays, dimmed, with ×0)
      if (e.loved) { b.classList.add("df-loved"); b.prepend(h(`<span class="df-star" title="Its favourite: counts double">${icon("star", 16)}</span>`)); }
      g.append(b);
    }
    body.append(g);
    if (foods.some((e) => e.loved)) {
      const star = h(`<p class="df-note">${icon("star", 12)} <span></span></p>`);
      star.querySelector("span").textContent = t("Its favourite: a meal of it counts double.");
      body.append(star);
    }
    body.append(moreFood());
  };
  const moreFood = (primary = false) => {
    const row = h(`<div class="row df-more"><button type="button"${primary ? ` class="primary"` : ""}>${icon("market")}<span></span></button></div>`);
    row.querySelector("span").textContent = t("More food at the baker");
    row.querySelector("button").onclick = () => { close(); if (go) { marketStall("baker"); go("market"); } };
    return row;
  };
  paint();
  return close;
}

/** The three boxes' words and pictures: [{id, word, pic}] (no Feed for an egg: eggs don't eat). */
export function actionsFor(c) {
  const list = [];
  if (!isEggNow(c)) list.push({ id: "feed", word: "Feed", pic: (FOODS.find((f) => f.loves === c.type) || FOODS[0]).id });
  list.push({ id: "dress", word: "Dress up", pic: "nav_wardrobe" }, { id: "pat", word: "Pat", pic: "heart_full" });
  return list;
}
