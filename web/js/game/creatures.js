// The "Creatures" and "Badges" pages of the game sheet, laid out like a handheld monster game's creature dex: with
// several creatures a grid of them first, and each creature's entry broken into blocks (its picture and name, its
// stats, how its owner's study raised it, its look, its battle moves). Badges are a badge case. Explanations live
// behind the sheet's "?" (info.js), not on the pages. The blocks use the shared .gs-block / .gs-label look.

import { h } from "../app.js";
import { BADGES, BASE_STATS, GROWN, STAGES, TRAITS, TYPES, prizeOf, said } from "./data.js";
import { progressText } from "./screenparts.js";
import { describe, formOf, isGrown, stageOf } from "./genome.js";
import { reshape, setActive, setShowcase, showcaseOf, variantOptions } from "./rules.js";
import { fighter } from "./battle.js";
import { feature } from "../prototype.js";
import { portrait } from "./battle-ui.js";
import { eggPicture, icon } from "./render.js";
import { icon as lineIcon } from "../icons.js";
import { saveGame } from "./game.js";
import { gift, publishNow } from "./friends-game.js";
import { openModal } from "../components/modal.js";
import { keepWordsWhole } from "../components/steady.js";
import { t } from "../i18n.js";
import { elementBadge, movesBlocks } from "./movesui.js";
import { isHungry } from "./idle.js";
import { hungryButton, hungrySignHtml } from "./hunger-ui.js";
import { creatureBadges, eggTalentLine, livingStage, talentCard, talentRows } from "./talents-ui.js";
import { livelyList, livingPlace } from "./creatures-lively.js";
import { kindName, kindOrName, nameStory, namesNew } from "./beastnames.js";
import { legendOf } from "./beastlegends.js";
import { inSkin, lettersPlace, outOfSkin, skinOff, skinOption, skinPut } from "./halo-ui.js";

const ART = new URL("../../game-art/", import.meta.url).href;
const STAGE_NAME = { egg: "Egg", hatchling: "Hatchling", juvenile: "Juvenile" };
const STAT_NAME = { hp: "Health", atk: "Attack", def: "Defence", spd: "Speed" };
const HABIT_NAME = { listener: "Listening", reader: "Reading", collector: "Collecting", curious: "Curiosity" }; // as in info.js
// A stat's bar is full at the best of that stat among the body plans (BASE_STATS).
const STAT_TOP = Object.fromEntries(["hp", "atk", "def", "spd"].map((k) => [k, Math.max(...Object.values(BASE_STATS).map((s) => s[k]))]));
const HATCH_AT = STAGES.find((s) => s.id === "hatchling").from;
const isEgg = (g) => stageOf(g.growth).id === "egg";
// (prototype "creature_names_new": the kind's name from folklore, beastnames.js; with it off, the old name as before)
const titleOf = kindOrName;
/** Whether a creature's title is a name (its owner's, or a kind's new one), which the page's translator leaves alone. */
const isNamed = (g) => !!g.name || (namesNew() && !isEgg(g));

/** Fill `body` again and keep where the page was scrolled to. */
function keepScroll(body, fill) {
  const top = body.scrollTop;
  fill();
  body.scrollTop = top;
}

// Friends see each creature's moves; tell them a little after the last change (not on every tap).
let publishTimer = 0;
const publishSoon = () => { clearTimeout(publishTimer); publishTimer = setTimeout(() => publishNow(true), 3000); };

/**
 * Fill `body` with the Creatures page. With one creature its entry; with several, the grid of them, or the entry
 * of the one whose seed is `seed`. `changed()` runs after anything is altered.
 */
export function creaturesPanel(body, game, changed, seed = null) {
  body.innerHTML = "";
  const one = game.roster.length === 1;
  const g = one ? game.roster[0] : game.roster.find((x) => x.seed === seed);
  if (g) entry(body, game, changed, g, !one);
  else list(body, game, changed);
}

/** Every creature as a tile: its picture, name and element. A tap opens its entry. */
function list(body, game, changed) {
  // (prototype "creatures_lively": each creature in a window onto its own land, the one at home big: creatures-lively.js)
  if (feature("creatures_lively")) { body.append(livelyList(game, { title: titleOf, named: isNamed, stage: (g) => STAGE_NAME[stageOf(g.growth).id], open: (g) => { creaturesPanel(body, game, changed, g.seed); body.scrollTop = 0; } })); return; }
  const block = h(`<div class="gs-block"><div class="gs-label">Your creatures</div><div class="cr-grid"></div></div>`);
  game.roster.forEach((g, i) => {
    const tile = h(`<button type="button" class="cr-tile${i === game.active ? " on" : ""}"><span class="cr-tile-pic"></span><strong></strong></button>`);
    tile.querySelector(".cr-tile-pic").append(picture(g, 88, 64));
    const name = tile.querySelector("strong");
    name.textContent = titleOf(g);
    if (isNamed(g)) name.setAttribute("translate", "no"); // a name its owner gave it
    tile.append(elementBadge(g.type));
    if (isHungry(g)) tile.append(h(hungrySignHtml(g))); // (prototype "hunger")
    if (i === game.active) {
      tile.append(h(`<span class="cr-here" title="In the habitat">${lineIcon("home", 16)}</span>`));
      tile.setAttribute("aria-label", `${titleOf(g)}, ${t("In the habitat")}`);
    }
    tile.onclick = () => { creaturesPanel(body, game, changed, g.seed); body.scrollTop = 0; };
    block.querySelector(".cr-grid").append(tile);
  });
  body.append(block);
}

/** A creature's picture: its portrait, or its egg (in its hat and wings, when it wears them). */
function picture(g, size, eggSize) {
  if (!isEgg(g)) return portrait(g, size);
  return eggPicture(g, eggSize);
}

/** One creature's entry, as blocks. `back` adds the way back to the grid. */
function entry(body, game, changed, g, back) {
  const i = game.roster.indexOf(g);
  const repaint = () => { saveGame(); changed(); keepScroll(body, () => creaturesPanel(body, game, changed, g.seed)); };
  if (back) {
    const b = h(`<button type="button" class="ghost cr-back">${lineIcon("chevron", 18)}<span>All creatures</span></button>`);
    b.onclick = () => { creaturesPanel(body, game, changed); body.scrollTop = 0; };
    body.append(b);
  }
  body.append(hero(body, game, changed, g, i, repaint));
  if (isEgg(g)) return;
  const origin = nameBlock(g); // (prototype "creature_names_new": where its kind's name comes from)
  if (origin) body.append(origin);
  // Battle things together (its numbers, then its moves), then its look, then the record of how it was raised.
  const toShop = () => import("./shop.js").then((m) => m.openShop("shop", changed));
  // (prototype "talents": the stats are on the card itself, with the talents in blue)
  if (!talentCard(g)) body.append(statsBlock(game, g));
  body.append(...movesBlocks(game, g, () => { repaint(); publishSoon(); }, toShop));
  const looks = lookBlock(game, g, i, repaint);
  if (looks) body.append(looks);
  const letters = lettersPlace(g, repaint); // (the freed letters: halo.js; the skin is among the colourings)
  if (letters) { const place = h(`<section class="gs-block"></section>`); place.append(letters); body.append(place); }
  body.append(raisedBlock(g));
}

/**
 * Where a creature kind's name comes from (prototype "creature_names_new"): the name, in its own letters too, how to
 * say it, the language it is from and a few sentences of the story. Small and quiet, under the creature's own block.
 * Null with the prototype off. (Prototype "creature_legends": the legend's whole entry in its place.)
 */
function nameBlock(g) {
  const legend = legendOf(describe(g).beast);
  if (legend) return legendBlock(legend);
  const about = nameStory(describe(g).beast);
  if (!about) return null;
  const block = h(`<div class="gs-block cr-origin"><div class="gs-label">Where its name comes from</div>
    <p class="cr-origin-name"><strong translate="no"></strong><span class="cr-origin-own" translate="no" hidden></span></p>
    <p class="cr-origin-say"></p><p class="small muted cr-origin-story"></p></div>`);
  block.querySelector("strong").textContent = about.name;
  if (about.script) {
    const own = block.querySelector(".cr-origin-own");
    own.hidden = false;
    own.textContent = about.script;
    if (about.scriptNote) own.title = t(about.scriptNote);
  }
  sayLine(block.querySelector(".cr-origin-say"), about.say, t(about.from));
  block.querySelector(".cr-origin-story").textContent = t(about.story);
  return block;
}

/**
 * How a name is said and its language, "ta-RASK · French" (the owner, 2026-12-26: "Remove the 'Say it' but leave the
 * phonetic and the language"). What it is, is said to screen readers only. The sounds are written for an English
 * reader, so they run left to right in an Arabic page too.
 */
function sayLine(el, say, language) {
  el.append(Object.assign(h(`<bdi dir="ltr" translate="no"></bdi>`), { textContent: say }), ` · ${language}`);
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", `${t("How to say it: {0}", say)} · ${language}`);
}

/**
 * The legend a creature kind comes from (prototype "creature_legends", beastlegends.js), as a page of a creature book:
 * its name in both scripts, its sounds and language, the place, the legend, and a line about the one on screen.
 * (dir="auto": a text not translated yet still reads from its own side in an Arabic page.)
 */
function legendBlock(about) {
  const block = h(`<section class="gs-block cr-legend"><div class="gs-label">The story behind it</div>
    <div class="cr-legend-name"><strong translate="no"></strong><span translate="no" hidden></span></div>
    <div class="cr-legend-facts"><p class="cr-legend-say"></p><p class="cr-legend-place"></p></div>
    <p class="cr-legend-text" dir="auto"></p><p class="cr-legend-mine" dir="auto"></p></section>`);
  block.querySelector("strong").textContent = about.name;
  if (about.script) {
    const own = block.querySelector(".cr-legend-name span");
    own.hidden = false;
    own.lang = about.code;
    own.textContent = about.script;
    if (about.scriptNote) own.title = t(about.scriptNote);
  }
  sayLine(block.querySelector(".cr-legend-say"), about.say, t(about.lang));
  block.querySelector(".cr-legend-place").textContent = t(about.place);
  block.querySelector(".cr-legend-text").textContent = t(about.legend);
  block.querySelector(".cr-legend-mine").textContent = t(about.mine);
  return block;
}

/** The top block: a big picture on its element's colour, the name, element, stage and growth, and what to do with it. */
function hero(body, game, changed, g, i, repaint) {
  const egg = isEgg(g);
  const out = i === game.active;
  const block = h(`<div class="gs-block cr-hero">
    <div class="cr-stage tint-${g.type}"></div>
    <div class="cr-name"><span class="cr-no small muted" translate="no"></span><strong></strong></div>
    <div class="cr-tags"></div>
    <div class="cr-grow"><span class="small muted"></span><span class="cr-bar"><i></i></span><span class="small cr-pct"></span></div>
    <div class="confirm-buttons cr-acts"></div></div>`);
  block.querySelector(".cr-stage").append(picture(g, 176, 96));
  block.querySelector(".cr-no").textContent = `#${g.seed}`;
  const name = block.querySelector("strong");
  name.textContent = titleOf(g);
  if (isNamed(g)) name.setAttribute("translate", "no");
  // The element, then what it is (when it has a name of its own) and its stage.
  const tags = block.querySelector(".cr-tags");
  tags.append(elementBadge(g.type));
  const what = [g.name && !egg ? kindName(describe(g).beast) : "", egg && !g.name ? "" : STAGE_NAME[stageOf(g.growth).id]].filter(Boolean);
  for (const w of what) {
    const tag = Object.assign(h(`<span class="cr-tag"></span>`), { textContent: w });
    if (namesNew() && w !== STAGE_NAME[stageOf(g.growth).id]) tag.setAttribute("translate", "no"); // (the kind's new name)
    tags.append(tag);
  }
  if (isHungry(g)) tags.append(hungryButton(game, g, repaint)); // (prototype "hunger": a tap says so, and feeds it)
  // Growing: an egg towards hatching, a creature towards fully grown.
  const share = egg ? g.growth / HATCH_AT : g.growth / GROWN;
  const grown = !egg && isGrown(g);
  block.querySelector(".cr-grow .muted").textContent = egg ? "Hatching" : "Growth";
  block.querySelector(".cr-bar i").style.width = `${Math.round(Math.min(1, Math.max(0, share)) * 100)}%`;
  block.querySelector(".cr-pct").textContent = grown ? "Fully grown" : `${Math.min(99, Math.floor(share * 100))}%`;
  if (grown) block.querySelector(".cr-grow").classList.add("done");

  // Talents (prototype "talents", look C "Element card", no stars): the card in its element's colour with the creature
  // walking and idling on it, its stats with the talent in blue on a dark panel, its badges on another; an egg says its
  // talents come at hatching.
  const growRow = block.querySelector(".cr-grow");
  if (talentCard(g)) {
    block.classList.add("tl-card", `tint-${g.type}`);
    if (!feature("creatures_lively")) block.querySelector(".cr-stage").replaceChildren(livingStage(g));
    block.insertBefore(talentRows(game, g), growRow);
    const badges = creatureBadges(game, g);
    if (badges) block.insertBefore(badges, growRow);
  } else {
    const line = eggTalentLine(g);
    if (line) block.insertBefore(line, growRow);
  }
  // (prototype "creatures_lively": it stands in its own land, as in the list, with the rest on the page's own surface.
  // The owner, 2026-12-26: "the background behind the creature is hella boring")
  if (feature("creatures_lively")) {
    block.classList.remove("tl-card", `tint-${g.type}`);
    block.classList.add("cr-live");
    block.querySelector(".cr-stage").replaceWith(livingPlace(g));
  }

  // Two buttons of one width: bring it out, and show it to friends (an egg: give it to a friend).
  const acts = block.querySelector(".cr-acts");
  const bring = h(`<button type="button" class="${out ? "" : "primary"}"></button>`);
  bring.textContent = out ? "In the habitat" : "Bring out";
  bring.disabled = out;
  bring.onclick = () => { setActive(game, i); repaint(); };
  acts.append(bring);
  if (egg) {
    const give = h(`<button type="button">${icon("gift")} <span>Give this egg to a friend</span></button>`);
    give.disabled = out || game.roster.length < 2;
    give.onclick = () => gift("egg", i, () => { changed(); creaturesPanel(body, game, changed); });
    acts.append(give);
    block.insertBefore(Object.assign(h(`<p class="small muted cr-about"></p>`), { textContent: out ? "It hatches as you study." : "Bring it out and study to hatch it." }), acts);
  } else {
    // The favourite: the creature friends see next to my name in their friends list.
    const shown = showcaseOf(game) === g;
    const fav = h(`<button type="button" class="fav-btn${shown ? " on" : ""}">${icon("star")} <span></span></button>`);
    fav.querySelector("span").textContent = shown ? "Shown to friends" : "Show to friends";
    fav.onclick = () => { setShowcase(game, shown && game.showcase === g.seed ? null : g.seed); repaint(); publishNow(true); };
    acts.append(fav);
  }
  return block;
}

/** Labelled rows, each a picture, a name, a number and a bar. */
function rows(items) {
  const grid = h(`<div class="cr-rows"></div>`);
  for (const it of items) {
    grid.append(h(`<span class="cr-ri">${icon(it.icon)}</span>`), Object.assign(h(`<span class="cr-rl"></span>`), { textContent: it.label }),
      Object.assign(h(`<b class="cr-rn" translate="no"></b>`), { textContent: it.value }),
      h(`<span class="cr-bar"><i style="width:${Math.round(Math.min(1, Math.max(0, it.share)) * 100)}%"></i></span>`));
  }
  return grid;
}

/** Its battle numbers. */
function statsBlock(game, g) {
  const f = fighter(game, g);
  const value = { hp: f.max, atk: f.atk, def: f.def, spd: f.spd };
  const block = h(`<div class="gs-block"><div class="gs-label">Stats</div></div>`);
  block.append(rows(Object.keys(STAT_NAME).map((k) => ({ icon: `stat_${k}`, label: STAT_NAME[k], value: String(Math.round(value[k])), share: value[k] / STAT_TOP[k] }))));
  return block;
}

/** How each way of studying has shaped it. */
function raisedBlock(g) {
  const block = h(`<div class="gs-block"><div class="gs-label">How you raised it</div></div>`);
  block.append(rows(TRAITS.map((k) => {
    const n = Math.max(0, Math.min(1, Number(g.traits && g.traits[k]) || 0));
    return { icon: `trait_${k}`, label: HABIT_NAME[k], value: `${Math.round(n * 100)}%`, share: n };
  })));
  return block;
}

/** Its look: a younger look it has grown through, and (a juvenile) a special colouring, each shown as a picture. */
function lookBlock(game, g, i, repaint) {
  const reached = STAGES.filter((s) => s.id !== "egg" && s.from <= g.growth);
  const skin = skinOption(g), young = reached.length < 2; // (a hatchling has only the one look; the skin for beating the Word Collector it may wear)
  if (young && !skin) return null;
  const latest = reached[reached.length - 1].id;
  const block = h(`<div class="gs-block"><div class="gs-label">Look</div><div class="cr-looks"></div>
    <div class="gs-label">Special colouring</div><div class="cr-looks"></div></div>`);
  const [looks, colours] = block.querySelectorAll(".cr-looks");
  if (young) { looks.previousElementSibling.remove(); looks.remove(); }
  else for (const s of reached) {
    const show = s.id === latest ? null : s.id;
    looks.append(lookTile({ ...g, show }, STAGE_NAME[s.id], formOf(g).id === s.id, () => { reshape(game, i, { show }); repaint(); }));
  }
  // (a Collector's skin won and not chosen yet: open to a tap, which takes it, rules.reshape)
  for (const o of [{ id: null, name: "None", open: true }, ...(young ? [] : variantOptions(game, g).map((x) => (x.choose ? { ...x, open: true } : x))), ...(skin ? [skin] : [])]) {
    const put = o.skin ? () => skinPut(g) : () => { skinOff(g); reshape(game, i, { variant: o.id }); };
    const tile = lookTile(lookOf(g, o), o.name, o.skin ? o.on : (g.variant || null) === o.id && !inSkin(g),
      o.open ? () => { put(); repaint(); } : () => lockedColouring(g, o));
    if (!o.open) {
      tile.classList.add("locked");
      // The lock goes under the name, not over the picture (it covered the hat); beside it, for a colouring earned by
      // a feat, how far this creature has got ("143 / 200 words").
      const state = h(`<span class="cr-look-state">${icon("lock")}</span>`);
      if (o.progress) state.append(Object.assign(h(`<span class="small" translate="no"></span>`), { textContent: progressText(o) }));
      tile.append(state);
    }
    colours.append(tile);
  }
  if (!young && formOf(g).id !== "juvenile" && !inSkin(g)) block.append(h(`<p class="small muted mv-rule">Colourings show on the Juvenile look.</p>`));
  // (a long name, "Raidgeschmiedet", gets smaller with its row instead of breaking inside the word)
  for (const row of [looks, colours]) keepWordsWhole(row, () => [...row.querySelectorAll(".cr-look-name")]);
  return block;
}

/** `g` in colouring `o`, for its picture. */
const lookOf = (g, o) => o.look || { ...outOfSkin(g), show: null, variant: o.id };

function lookTile(look, name, on, pick) {
  const b = h(`<button type="button" class="cr-look${on ? " on" : ""}"><span class="cr-look-pic"></span><span class="cr-look-name"></span></button>`);
  b.querySelector(".cr-look-pic").append(portrait(look, 88));
  b.querySelector(".cr-look-name").textContent = name;
  b.setAttribute("aria-pressed", on ? "true" : "false");
  b.onclick = pick;
  return b;
}

/** A colouring not earned yet: what it looks like, and how to earn it (and, earned by a feat, how far it has got). */
function lockedColouring(g, o) {
  const prize = prizeOf(o.id); // (a colouring earned by a feat comes with a thing to wear)
  const why = prize ? `${t(o.why)}. ${t("It comes with {0}.", t(prize.name))}` : o.line ? o.line : o.why;
  infoBox(o.name, portrait(lookOf(g, o), 176), why, false,
    o.progress ? `${t("Not earned yet")} · ${progressText(o)}` : "Not earned yet");
}

/** A small popup about one thing: its picture, a line of text, and whether it is earned. */
function infoBox(title, pic, text, earned, status) {
  const box = openModal({ title, cls: "cr-info-back" });
  const view = h(`<div class="cr-info"><div class="cr-info-pic${earned ? "" : " dim"}"></div><p class="cr-info-text"></p>
    <p class="small cr-info-status${earned ? " got" : ""}"></p><div class="confirm-buttons"><button type="button" class="primary">OK</button></div></div>`);
  view.querySelector(".cr-info-pic").append(pic);
  view.querySelector(".cr-info-text").textContent = text;
  const st = view.querySelector(".cr-info-status");
  st.innerHTML = earned ? lineIcon("check", 16) : icon("lock");
  st.append(" ", status);
  view.querySelector("button").onclick = () => box.close();
  box.body.append(view);
}

/** The badge case: every badge in its slot, earned ones in colour and the rest as dim outlines. A tap says what it is for. */
export function badgesPanel(body, game) {
  body.innerHTML = "";
  // (opened: every badge earned is seen, so its trophy on the cottage's shelf stops twinkling: trophyshelf.js)
  if (game.badges.some((id) => !(game.trophySeen || []).includes(id))) { game.trophySeen = [...game.badges]; saveGame(); }
  // (a badge still in prototype is in the case only where its prototype is on, or once it has been earned)
  const shown = BADGES.filter((b) => !b.proto || feature(b.proto) || game.badges.includes(b.id));
  const got = shown.filter((b) => game.badges.includes(b.id)).length;
  const block = h(`<div class="gs-block"><div class="gs-label"></div><div class="badge-case"></div></div>`);
  if (feature("creatures_lively")) block.classList.add("cl-badges"); // (the same plain look as the Creatures page beside it: no box round each badge)
  block.querySelector(".gs-label").textContent = t("{0} of {1} earned", String(got), String(shown.length));
  for (const b of shown) {
    const have = game.badges.includes(b.id);
    const src = `${ART}badge/${b.art || b.id}.png`;
    const slot = h(`<button type="button" class="badge-slot${have ? " got" : ""}"><span class="badge-pic"><img alt="" width="48" height="48" src="${src}"></span>
      <span class="badge-name"></span></button>`);
    slot.querySelector(".badge-name").textContent = said(b, "name");
    slot.onclick = () => infoBox(said(b, "name"), h(`<img alt="" width="96" height="96" src="${src}">`), said(b), have, have ? "Earned" : "Not earned yet");
    block.querySelector(".badge-case").append(slot);
  }
  body.append(block);
}
