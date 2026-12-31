// The farm page (prototype "farm_page"; the owner, 2026-11-27: "tapping on the farm icon ... should just pop open a
// farming page, which allows more real estate to make a dedicated farming type game, purchasing seeds should be able to
// be done there and all the watering planting harvesting ... visually interesting, fun satisfying and addicting", and
// "each interaction with them should require a question answered"). Full screen, like the fishing pond: the season,
// glow and barn at the top, then the field with big plots and your creature among the rows, as big as the room allows,
// with what needs doing today, the seed tray and the seed stand on its grass (the owner, 2026-11-30, layout B: "it
// pushes it all in that tiny box and everything else is taking over"; the watering chain went: "it takes up space for
// no reason"). Since 2026-11-28 the docked flashcards (review_play) do the jobs:
// each card answered plants, waters or harvests (the page's own question panel is gone with Quick play); a growing plant
// can be dug up by hand from its card. Each job's moment plays on the plot (game-art/farm/card.png): planting
// digs, drops the seed and a sprout pops up; watering pours the can, the soil darkens and the plant grows; a wrong
// watering drizzles; a harvest pops out with its rarity reveal (reveal.js, as fishing's catch). The owner's rules hold:
// nothing pays for speed, every word studied grows every plant, nothing dies.

import { h, toast } from "../app.js";
import { t } from "../i18n.js";
import { icon as lineIcon } from "../icons.js";
import { getGame, saveGame, sfx } from "./game.js";
import { describe, formOf } from "./genome.js";
import { garden } from "./idle.js";
import { artCache, composeCreature, icon, loadImage } from "./render.js";
import { dayKey } from "./rules.js";
import { reveal } from "./reveal.js";
import { EPIC } from "./loot.js";
import { CROPS, RIPE_STAGE, WILTED, barnCap, barnCount, cropCol, digUp, farmOf, fieldSize, harvest, inSeason, plant, plantState, seasonOf, underGlass, water, waterAround } from "./farm.js";
import { fitSteps, holdFigures, holdHeight } from "../components/steady.js";
import { calmFinds } from "./calmfinds.js";
import { cropIcon, harvestLine, nextSeasonLine, openBarn, openFence, openFruitStall, openPlotPlan, openSeasonPeek, openSeedStand, plantCard, seasonTag } from "./farm-ui.js";
import { orderBubble } from "./farmingame-ui.js";
import { canHarvest, keepPlan, makeRoom, plantFor, seedFor, setPlan } from "./farmloop.js";
import { friendOffers, pctLabel } from "./companions.js";
import { shownCues } from "./cue.js";
import { drawRing, openCueBox, ringsFor } from "./cue-ui.js";
import { feature } from "../prototype.js";
import { hatchFirst } from "./firstegg-ui.js";
/** The farm loop (prototype "farm_loop", farmloop.js): the cards replant by plan, top up seeds, make room in the barn. */
const loopOn = () => feature("farm_loop");
import { dockReview } from "./reviewplay.js";
import { PRACTICE_TOP_TIER } from "./spotcheck.js";
import { buffsOf } from "./farmuses.js";
import { NIGHT_DARK, darkAt, hourOf, isNight, nightShare, rainyOn } from "./daylight.js";
import { calm, glows, nightShade, rainDrops, rainShade } from "./daylight-ui.js";
import { lawn, newLand } from "./landlook.js"; // (prototype new_ground)
import { cleanSnow } from "./snowmap.js";
import { snowfall, themeNow } from "./theme.js";
import { snowFlakes } from "./theme-ui.js";
import { FRAME_MIN_MS, frameWatch, lightingLevel, stepDown, upLevel } from "./lighting.js";
import { drew } from "./away.js";
import { finish as lightFinish, lightMap } from "./lighting-ui.js";
import { SOIL_X, newRounds, roundPick, roundsOn, soilLook, tick, untill, watered } from "./farmrounds.js";

const SEASON_NAME = { spring: "Spring", summer: "Summer", autumn: "Autumn", winter: "Winter", all: "All year" };
const CELL = 26;            // a plot's square in the scene, in pixels (its soil 22 across)
const EDGE = 8;             // grass round the field
const pic = artCache(); // (asks again after a failed load)
const lawnOf = lawn(loadImage);
const SOIL_QUARTERS = [[-11, -11], [0, -11], [-11, 0], [0, 0]]; // (a plot's soil, four tiles: made once, not every frame)

/** Open the farm page. `changed()` runs after anything changes (for the Home screen's numbers). Returns close(). */
export function openFarm({ changed = () => {} } = {}) {
  if (hatchFirst()) return () => {}; // (prototype first_egg: the games wait for the first creature)
  const game = getGame();
  // (prototype "farm_in_game", farmingame.js: a Sell button at the top opens the fruit stall over the farm, and a
  // Muffle's bubble over the field fills one of today's orders with one tap, without leaving the cards)
  const inGame = feature("farm_in_game");
  document.querySelector(".farm-wrap")?.remove();
  const wrap = h(`<div class="live-wrap farm-wrap" role="dialog" aria-label="Farm"><div class="farmp">
    <div class="farmp-top">
      <span class="farmp-title"><b></b><button type="button" class="farmp-season"><span></span></button></span>
      ${inGame ? `<button type="button" class="farmp-chip farmp-sell">${icon("market")}<span></span></button>` : ""}
      <span class="farmp-chip farmp-glow" title="Glow">${icon("glow")}<b translate="no"></b></span>
      <button type="button" class="farmp-chip farmp-barn" title="Your barn">${icon("basket")}<b translate="no"></b></button>
      <button type="button" class="ghost icon farmp-close" title="Close (Esc)" aria-label="Close">${lineIcon("close", 20)}</button>
    </div>
    <div class="farmp-stage">
      <div class="farmp-field"><canvas aria-label="Your field: tap a plot"></canvas></div>
      <div class="farmp-today"></div>
      <div class="farmp-tools">
        <p class="farmp-tray-head"></p>
        <div class="farmp-tray" role="listbox" aria-label="Seeds"></div>
        <div class="farmp-actions"><button type="button" class="farmp-stand"></button></div>
      </div>
    </div>
    <div class="farmp-foot"></div>
  </div></div>`);
  const $ = (q) => wrap.querySelector(q);
  document.body.append(wrap);
  const canvas = $("canvas");
  const ctx = canvas.getContext("2d");
  $(".farmp-title b").textContent = t("Farm");
  $(".farmp-stand").textContent = t("Seed stand");
  if (inGame) $(".farmp-sell span").textContent = t("Sell");
  const today$ = () => $(".farmp-today");
  const orders = inGame ? orderBubble($(".farmp-stage"), { top: () => (today$().offsetHeight ? today$().offsetTop + today$().offsetHeight : 0) + 8, changed: () => paint() }) : null;
  // (once the game's font is in, everything takes its place again: its letters are wider than the stand-in's)
  document.fonts?.ready.then(() => { if (alive) { today$().style.minHeight = ""; fit(); paint(); } }).catch(() => {});
  $(".farmp-season").onclick = () => { sfx("tick"); openSeasonPeek(); }; // (the next season, and the seeds it brings)

  let alive = true, busy = false, seed = null;
  // The vocab reviewer docked over the field (review_play). It is the only way to play: no plot is tapped and no question
  // of the field's own is asked (the owner, 2026-11-28: "There shouldn't be a Quick play
  // button to bring it back to how it was", and "That entire option shouldn't be available"). Until it has come up,
  // `rp` holds its place.
  const PENDING = { close() {}, reviewing: () => false };
  let rp = PENDING;
  let pet = { x: 0, y: 0, tx: 0, ty: 0, frame: null };
  const moments = []; // {kind: "plant" | "water" | "drizzle" | "harvest", key, t0, grew}
  let flash = null;   // {key, until}
  let cues = [];      // the rings on empty plots (prototype "decision_cues"): a friend worth planting there (companions.js)
  const rounds = newRounds(); // (prototype "farm_rounds", farmrounds.js: who is watered next, how wet the soil looks, the hoed plots)
  let walkKey = null, walkFrom = null; // the plot your creature walks to, and the one it left (not hoed as it leaves it)

  // ----- your creature among the rows -----
  if (formOf(game.creature).id !== "egg") composeCreature(describe(game.creature), { eyes: "open", mouth: "smile" }).then((c) => { pet.frame = c; }).catch(() => {});

  // ----- the field's size and where each plot is -----
  const size = () => fieldSize(game);
  // The meadow round the field (layout B, the owner, 2026-11-30): the scene grows by padX of grass on each side and padT /
  // padB above and below, so the picture fills the room it has; the light, the night and the rain cover it all. The plots
  // sit in the middle of the room between the chips on the top and bottom grass, never under them.
  let padX = 0, padT = 0, padB = 0;
  // Canvas pixels to each art pixel: the screen's own (a whole number, fit()), up to 3. It was always 3, so beside the
  // cards on a computer (2 of the screen's pixels to each art pixel, or 1) every frame was drawn, lit and shrunk again
  // at two to nine times the pixels the screen shows; the art and the light look the same either way.
  let PX = 3;
  const TOP_CHIPS = 40, BOTTOM_CHIPS = 56; // (css px: today's counts over the top grass; the seeds and the seed stand over the bottom)
  const fieldW = () => size()[0] * CELL + EDGE * 2, fieldH = () => size()[1] * CELL + EDGE * 2 + 18;
  const sceneW = () => fieldW() + padX * 2, sceneH = () => fieldH() + padT + padB;
  /** The middle of plot (c, r) in the scene. Columns count from the field's right edge, as farmmap.spotXY. */
  const plotXY = (c, r) => { const [w] = size(); return { x: padX + EDGE + (w - 1 - c) * CELL + CELL / 2, y: padT + EDGE + 14 + r * CELL + CELL / 2 }; };
  /** The field as big as the room between the top and the cards' line allows (the cards keep their size: the owner, "It
   * shouldn't make the reviewer smaller"): about four columns across a phone, never under a fingertip away from the
   * cards (44 px a plot; 24 beside them, where the cards do the jobs), at most 120 px a plot on a big screen, and a whole
   * number of the screen's pixels to each of the art's, so it stays crisp. The meadow fills the rest. */
  function fit() {
    fitTop();
    const [w, hh] = size();
    const stage = $(".farmp-stage");
    const W = Math.max(1, stage.clientWidth), H = Math.max(1, stage.clientHeight);
    const dpr = window.devicePixelRatio || 1;
    const plotsH = hh * CELL + 4; // (the plots and their fence posts: always between the chips)
    const cell = Math.max(rp ? 24 : 44, Math.min(W / (Math.min(w, 4.2) + (EDGE * 2) / CELL), (H / fieldH()) * CELL, ((H - TOP_CHIPS - BOTTOM_CHIPS) / plotsH) * CELL, 120));
    const k = Math.max(1, Math.floor((cell / CELL) * dpr)) / dpr;
    const was = canvas.style.width, wasX = padX, wasT = padT;
    padX = Math.max(0, Math.floor((W / k - fieldW()) / 2));
    // (the plots in the middle of the room between the chips, the meadow above and below)
    const plotsTop = (TOP_CHIPS + (H - BOTTOM_CHIPS - TOP_CHIPS) / 2) / k - (hh * CELL) / 2;
    padT = Math.max(0, Math.floor(plotsTop - EDGE - 14));
    padB = Math.max(0, Math.floor(H / k) - fieldH() - padT);
    // (your creature stays on the same plot when the meadow round it changes)
    pet.x += padX - wasX; pet.tx += padX - wasX; pet.y += padT - wasT; pet.ty += padT - wasT;
    PX = Math.min(3, Math.round(k * dpr));
    canvas.width = sceneW() * PX; canvas.height = sceneH() * PX;
    canvas.style.width = `${Math.round(sceneW() * k)}px`;
    canvas.style.height = `${Math.round(sceneH() * k)}px`;
    ctx.imageSmoothingEnabled = false;
    if (canvas.style.width !== was) toStart(); // (a new size, as when the cards beside it close: back to its first plots)
  }
  /** The top: one row, or two on a phone (the title and season, then the chips), so the season and the numbers are
   * whole (the owner, 2026-12-18: the farm's header was cut to "Far..." and "Sp..."); on a phone on its side, where
   * height is short, one row with the season on two lines in place of the word "Farm". */
  function fitTop() {
    const top = $(".farmp-top"), small = top.clientWidth < 520, low = window.innerHeight < 480;
    top.classList.toggle("two", small && !low);
    top.classList.toggle("low", small && low);
    top.dataset.fit = "";
    const season = $(".farmp-season span");
    const over = () => season.scrollWidth > season.clientWidth + 1 || season.scrollHeight > season.clientHeight + 1;
    const fitSeason = () => { if (season.clientWidth) fitSteps(season, over, 2); };
    fitSeason();
    // (a phone on its side with the cards beside the farm leaves that one row too narrow for the chips and the season:
    // there the season, in place of "Farm", goes over the chips, which get closer, then smaller, to keep to one row, or
    // else wrap)
    if (small && low && (top.scrollWidth > top.clientWidth + 1 || !season.clientWidth || over())) {
      top.classList.add("two");
      fitSeason();
      const chips = [...top.querySelectorAll(".farmp-chip")];
      const wraps = () => chips.some((c) => c.offsetTop !== chips[0].offsetTop);
      fitSteps(top, wraps, 2);
      if (wraps()) top.dataset.fit = ""; // (smaller letters didn't save the row: whole letters, the chip on a row of its own)
    }
  }
  /** Scroll the field to its right edge, where it starts by the gate and its first plots are (it grows west as the
   * fence grows); right to left the scroll runs the other way. */
  function toStart() {
    const field = $(".farmp-field");
    field.scrollLeft = getComputedStyle(field).direction === "rtl" ? 0 : field.scrollWidth;
  }
  const keys = () => { const [w, hh] = size(); const out = []; for (let r = 0; r < hh; r++) for (let c = 0; c < w; c++) out.push(`${c},${r}`); return out; };
  const at = (key) => { const [c, r] = key.split(",").map(Number); return plotXY(c, r); };
  /** Every plot and where it is, as keys() and at() give them: kept until the field or the meadow round it changes. */
  let laid = null, laidW = -1, laidH = -1, laidX = -1, laidT = -1;
  const states = []; // (each plot's plantState, this frame)
  function laidOut() {
    const [w, hh] = size();
    if (!laid || w !== laidW || hh !== laidH || padX !== laidX || padT !== laidT) {
      laidW = w; laidH = hh; laidX = padX; laidT = padT;
      laid = keys().map((key) => ({ key, p: at(key) }));
    }
    return laid;
  }
  /** The moment playing on a plot, or undefined (moments.find, without a new function each time). */
  const momentAt = (key) => { for (let i = 0; i < moments.length; i++) if (moments[i].key === key) return moments[i]; return undefined; };

  // ----- the numbers at the top, today's chips, the tray -----
  function paint() {
    const now = new Date();
    // (in a span of its own: a button centres text too long for it, cutting both ends off; the span trims the end only)
    $(".farmp-season span").textContent = `${t(SEASON_NAME[seasonOf(now)])} · ${nextSeasonLine(now)}`;
    fitTop(); // ("Summer · Autumn in 3 days")
    // (kept as wide as their widest so far, so a new count moves nothing beside it)
    holdFigures($(".farmp-glow b"), Math.floor(garden(game).glow).toLocaleString(), { never: "narrower" });
    holdFigures($(".farmp-barn b"), barnCount(game).toLocaleString(), { never: "narrower", room: 2 });
    if (inGame) $(".farmp-sell").classList.toggle("full", barnCount(game) >= barnCap(game)); // (a full barn: the Sell button lights up)
    let thirsty = 0, ripe = 0, empty = 0, growing = 0;
    for (const k of keys()) { const s = plantState(game, k); if (!s) empty++; else if (s.ripe) ripe++; else { if (s.thirsty) thirsty++; if (s.growing) growing++; } }
    const today = $(".farmp-today");
    today.replaceChildren();
    const chip = (cls, ico, text) => { const s = h(`<span class="farmp-tag ${cls}">${ico}<span></span></span>`); s.lastChild.textContent = text; today.append(s); };
    if (thirsty) chip("water", dropIcon(), t("{0} need water", thirsty));
    if (ripe) chip("ripe", lineIcon("sparkle", 16), t("{0} ripe", ripe));
    if (empty) chip("", lineIcon("plus", 16), t("{0} empty", empty));
    // (on one row where they can be, in smaller letters if need be: a second row took the bubble's place on a short phone)
    fitSteps(today, () => today.lastChild && today.lastChild.offsetTop > today.firstChild.offsetTop + 4, 2);
    holdHeight(today); // (a chip gone, from two rows to one: the Muffle's bubble under them stays where it is)
    // (the seeds to plant, labelled as seeds: they show their crop's picture, and the owner took them for harvests;
    // harvests are in the barn, the basket at the top)
    $(".farmp-tray-head").textContent = t("Seeds to plant");
    const tray = $(".farmp-tray");
    tray.replaceChildren();
    const f = farmOf(game);
    const have = CROPS.filter((c) => f.seeds[c.id] > 0);
    if (seed && !have.some((c) => c.id === seed)) seed = null;
    if (!seed) { const first = have.find((c) => inSeason(c)); seed = first ? first.id : null; }
    for (const c of have) {
      const ok = inSeason(c);
      const b = h(`<button type="button" class="farmp-seed${c.id === seed ? " on" : ""}" role="option" aria-selected="${c.id === seed}">${cropIcon(c, 32)}<span class="farmp-seed-name"></span><b translate="no"></b></button>`);
      b.querySelector(".farmp-seed-name").textContent = t(c.name); // (its own class: the crop's picture is a span too)
      b.querySelector("b").textContent = `×${f.seeds[c.id]}`;
      b.title = ok ? t(c.name) : seasonTag(c); // (beside the cards only the picture shows; "Back in Autumn")
      if (!ok) b.classList.add("off");
      b.onclick = () => { seed = c.id; sfx("tick"); paint(); };
      tray.append(b);
    }
    if (!have.length) { const p = h(`<p class="farmp-empty"></p>`); p.textContent = t("No seeds yet: the seed stand sells them for glow."); tray.append(p); }
    cues = shownCues(friendOffers(game, garden(game), seed));
    ringsFor(wrap, cues.map((o) => ({ key: o.key, open: () => { flash = { key: o.plot, until: performance.now() + 420 }; sfx("tick"); friendBox(o); } }))); // (a controller's Y)
    if (orders) orders.paint(game); // (under today's chips, now they're laid out)
    changed();
  }

  // ----- the scene -----
  // The lighting (prototype "hd_lighting", lighting.js; the owner, 2026-11-30: "all the lighting effects should be
  // present during the mini games, like fishing, farming"): the village's light by the hour, leaf shadows, shafts, the
  // night's blue with the Lantern soup glow, the rain. Under the field's marks (what a plot needs, the rings, the "+"):
  // they stay as clear as by day. The level is this device's; the fair step-down watches these frames too.
  let lightLv = "off", lightLvAt = -1e9, canUp = false, lastTs = -1e9, framePrev = 0;
  const lightLevel = (now) => {
    if (now - lightLvAt > 1000) { lightLvAt = now; lightLv = feature("hd_lighting") ? lightingLevel() : "off"; canUp = feature("hd_lighting") && !!upLevel(); }
    return lightLv;
  };
  const lightWatch = frameWatch();
  let drawFailed = false;
  // The next frame is booked first: a frame that fails is skipped and the field carries on. (It was booked last, so one
  // frame's error stopped the farm for good: it looked frozen.) The first failure is logged, for finding it.
  function draw(now) {
    if (!alive) return;
    if (!wrap.isConnected) { close(); return; } // (its screen taken away without closing it, a live battle opening over it: stop)
    requestAnimationFrame(draw);
    if (now - lastTs < FRAME_MIN_MS) return; // (60 a second at most: lighting.js)
    lastTs = now;
    drew();
    // (it waits under the end screen of the cards, once what is under way has played: reviewplay.js)
    const at = rp && rp.time ? rp.time(now, busy || moments.length > 0 || Math.hypot(pet.tx - pet.x, pet.ty - pet.y) > 1) : now;
    try { drawNow(at); if (at < now) framePrev = 0; } catch (err) { if (!drawFailed) { drawFailed = true; console.error("Farm frame failed:", err); } }
  }
  function drawNow(now) {
    const t0 = performance.now();
    const winter = themeNow(), snowy = !!winter && winter.snow; // (prototype "winter_theme": the village's snow; the crops and their seasons are as ever)
    const grass = pic(snowy ? "battle/terrain/snow_fill.png" : "battle/terrain/grass_fill.png"), soil = pic("farm/soil.png"), crops = pic("farm/crops.png"), fx = pic("farm/card.png"), fence = pic("farm/gate.png");
    ctx.setTransform(PX, 0, 0, PX, 0, 0);
    // (the scene's size and its plots, worked out once a frame: asked for in every loop below, each asking made new lists,
    // and the litter made the garbage collector stop the frames now and then)
    const SW = sceneW(), SH = sceneH(), plots = laidOut();
    for (let i = 0; i < plots.length; i++) states[i] = plantState(game, plots[i].key);
    states.length = plots.length;
    ctx.clearRect(0, 0, SW, SH);
    const field = newLand() && lawnOf(SW, SH, snowy);
    if (field) ctx.drawImage(field, 0, 0);
    else if (grass) for (let y = 0; y < SH; y += 16) for (let x = 0; x < SW; x += 16) ctx.drawImage(grass, (snowy ? cleanSnow((x / 16 + y / 16) % 4) : (x / 16 + y / 16) % 4) * 16, 0, 16, 16, x, y, 16, 16);
    // the fence round the field (its posts and rails, the planks of the farm's gate)
    const [w, hh] = size();
    const fx0 = padX + EDGE - 3, fy0 = padT + EDGE + 11, fx1 = padX + EDGE + w * CELL + 2, fy1 = padT + EDGE + 14 + hh * CELL + 2;
    ctx.fillStyle = "#5e3a22"; ctx.fillRect(fx0, fy0, fx1 - fx0, 2); ctx.fillRect(fx0, fy0, 2, fy1 - fy0); ctx.fillRect(fx1 - 2, fy0, 2, fy1 - fy0);
    ctx.fillRect(fx0, fy1, (fx1 - fx0) / 2 - 8, 2); ctx.fillRect(fx0 + (fx1 - fx0) / 2 + 8, fy1, (fx1 - fx0) / 2 - 8, 2);
    ctx.fillStyle = "#b28048"; for (let x = fx0; x <= fx1 - 2; x += 8) ctx.fillRect(x, fy0 - 3, 2, 5); for (let y = fy0; y <= fy1; y += 8) { ctx.fillRect(fx0, y, 2, 3); ctx.fillRect(fx1 - 2, y, 2, 3); }
    void fence;
    // the plots
    for (let i = 0; i < plots.length; i++) {
      const { key, p } = plots[i], s = states[i];
      const m = momentAt(key);
      const t1 = m ? now - m.t0 : 0;
      const wet = (s && s.watered) || (m && m.kind === "water" && t1 > 700);
      ctx.fillStyle = "#3e2414"; ctx.fillRect(p.x - 12, p.y - 12, 24, 24);
      let sx = wet ? SOIL_X.wet : SOIL_X.dry;
      if (roundsOn()) sx = !s ? (rounds.tilled.has(key) ? SOIL_X.tilled : SOIL_X.dry) : SOIL_X[m && m.kind === "water" && t1 <= 700 ? m.was : soilLook(rounds, key, s.watered)];
      if (soil) for (const [dx, dy] of SOIL_QUARTERS) ctx.drawImage(soil, sx, 0, 16, 16, p.x + dx, p.y + dy, 11, 11);
      if (m && m.kind === "till" && t1 < 600) { // (hoed in passing: a few clods fly up and fall back; none with "reduce motion")
        const q = t1 / 600;
        for (let k = 0; k < 5; k++) { ctx.fillStyle = k % 2 ? "#7a5030" : "#3a2414"; ctx.fillRect(Math.round(p.x - 8 + k * 4), Math.round(p.y + 4 - Math.sin(q * Math.PI) * (4 + (k % 3) * 2)), 1, 1); }
      }
      if (!s && !(m && (m.kind === "plant" || m.kind === "dig"))) continue; // (an empty plot: its "+" comes after the night, below)
      // the plant at its stage (by how far it has grown): planting shows its sprout only once the seed is in; a
      // watering that moves it on a stage shows the last one first; a harvest pops it out; digging up tugs it, then it
      // comes up out of the ground
      let stage = s ? (s.wilted ? WILTED : s.stage) : 0;
      let lift = 0, show = true, tug = 0;
      if (m && m.kind === "plant") { show = t1 > 1900; lift = show ? Math.max(0, Math.round((2300 - t1) / 100)) : 0; stage = 0; }
      if (m && m.kind === "water" && m.from !== undefined && t1 < 1100) stage = m.from;
      if (m && m.kind === "harvest") { lift = -Math.round(Math.min(1, t1 / 400) * 14); show = t1 < 700; stage = RIPE_STAGE; }
      if (m && m.kind === "dig") { stage = m.stage; tug = t1 < 450 ? (Math.floor(t1 / 60) % 2 ? 1 : -1) : 0; lift = -Math.round(Math.min(1, Math.max(0, t1 - 450) / 350) * 18); show = t1 < 950; }
      const c = s ? s.crop : CROPS.find((x) => x.id === (m && m.crop));
      const row = c ? CROPS.indexOf(c) : -1;
      if (show && crops && row >= 0) {
        ctx.save(); ctx.beginPath(); ctx.rect(p.x - 14, 0, 28, p.y + 12); ctx.clip();
        ctx.drawImage(crops, cropCol(stage) * 16, row * 24, 16, 24, p.x - 8 + tug, p.y - 17 + lift, 16, 24);
        ctx.restore();
      }
      // the job's moment over the plot (the card's frames: the plot sits at 8, 16 in each 32 x 32 frame, 16 across)
      if (m && fx) {
        const frame = (i) => ctx.drawImage(fx, i * 32, 0, 32, 32, p.x - 16, p.y - 20, 32, 32);
        if (m.kind === "plant") { if (t1 < 900) frame(Math.floor(t1 / 150) % 2); else if (t1 < 1300) frame(2); else if (t1 < 1500) frame(3); else if (t1 < 1900) frame(4 + (Math.floor(t1 / 120) % 2)); else if (t1 < 2500) frame(13); }
        else if (m.kind === "water") { // the splash (the owner's pick): a big drop, its crown and ripples, then sparkles (farm/splash.png: 48 x 48 frames, the soil at 16, 26)
          const sp = pic("farm/splash.png");
          if (sp && t1 < 1700) ctx.drawImage(sp, Math.min(13, Math.floor(t1 / 110)) * 48, 0, 48, 48, p.x - 24, p.y - 34, 48, 48);
        }
        else if (m.kind === "drizzle") frame(11 + (Math.floor(t1 / 200) % 2));
        else if (m.kind === "harvest") { frame(13); ctx.fillStyle = "#ffe680"; for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2, d = Math.min(1, t1 / 600) * 14; ctx.fillRect(Math.round(p.x + Math.cos(a) * d), Math.round(p.y - 6 + Math.sin(a) * d * 0.7), 1, 1); } }
        else if (m.kind === "dig" && t1 > 400 && t1 < 1300) { // (the soil flies as it comes up: clods arcing out and falling back)
          const q = (t1 - 400) / 900;
          for (let k = 0; k < 8; k++) {
            const side = k % 2 ? 1 : -1, reach = 5 + (k % 4) * 3;
            ctx.fillStyle = k % 3 ? "#6b4426" : "#3e2414";
            ctx.fillRect(Math.round(p.x + side * reach * q), Math.round(p.y + 2 - Math.sin(q * Math.PI) * (6 + (k % 3) * 3)), k % 3 ? 1 : 2, k % 3 ? 1 : 2);
          }
        }
      }
    }
    // your creature, walking to the plot being tended, a little bob as it goes
    pet.x += (pet.tx - pet.x) * 0.08; pet.y += (pet.ty - pet.y) * 0.08;
    // (prototype "farm_rounds": an empty plot it walks past, or up to, is hoed; not the one it is leaving)
    if (roundsOn() && Math.hypot(pet.tx - pet.x, pet.ty - pet.y) > 3) for (let i = 0; i < plots.length; i++) {
      const { key, p } = plots[i];
      if (key === walkFrom || rounds.tilled.has(key) || states[i]) continue;
      if (Math.hypot(p.x + 12 - pet.x, p.y + 18 - pet.y) < 13) { rounds.tilled.add(key); if (!calm()) moments.push({ kind: "till", key, t0: now }); }
    }
    if (pet.frame) { const s = 40; ctx.drawImage(pet.frame, 0, 0, pet.frame.width, pet.frame.height, Math.round(pet.x - s / 2), Math.round(pet.y - s + 4 + Math.abs(Math.sin(now / 160)) * (Math.abs(pet.tx - pet.x) > 1 ? 1.5 : 0)), s, s); }
    // The village's day, night and weather (daylight.js, the same clock as the village): after dark its shade over
    // the whole field, the creature too; on a rainy day the grey sky; on a Lantern soup night the creature's glow, as
    // in the village. Then what each plot needs on top, so it reads at night as by day, and the rain over it all.
    const hour = hourOf(), dark = darkAt(hour), rain = !snowy && rainyOn(), lv = lightLevel(now);
    const lantern = (isNight(hour) || hour >= 18) && buffsOf(game).lantern === dayKey();
    if (lv !== "off") {
      const share = nightShare(hour);
      lightMap(ctx, { w: SW, h: SH, cam: 0, hour, lights: lantern ? [[Math.round(pet.x), Math.round(pet.y) - 14, 40, 0.6 * Math.min(1, dark / NIGHT_DARK), undefined, [255, 214, 120]]] : [],
        share, rain, now, calm: calm(), lv, leafMode: snowy ? "none" : "strip" });
      if (rain) rainShade(ctx, 0, 0, SW, SH);
      // (no lens fringe or soft top edge: the field's top row and its edges stay sharp)
      lightFinish(ctx, { hour, share, cam: 0, now, calm: calm(), rain, lv, px: PX, lens: false });
    } else {
      nightShade(ctx, 0, 0, SW, SH, dark);
      if (rain) rainShade(ctx, 0, 0, SW, SH);
    }
    if (lantern) glows(ctx, [[Math.round(pet.x), Math.round(pet.y) - 14, 34, 0.45]], NIGHT_DARK, [255, 214, 120]);
    let ripeN = 0; // (their sparkle takes turns: below)
    for (let i = 0; i < plots.length; i++) if (states[i] && states[i].ripe) ripeN++;
    let twinkling = null;
    if (ripeN && now % 2800 < 800) { let n = Math.floor(now / 2800) % ripeN; for (let i = 0; i < plots.length; i++) if (states[i] && states[i].ripe && n-- === 0) { twinkling = plots[i].key; break; } }
    for (let i = 0; i < plots.length; i++) {
      const { key, p } = plots[i], s = states[i], m = momentAt(key);
      if (flash && flash.key === key && now < flash.until) { ctx.fillStyle = "#fff8d0"; ctx.fillRect(p.x - 12, p.y - 12, 24, 1); ctx.fillRect(p.x - 12, p.y + 11, 24, 1); ctx.fillRect(p.x - 12, p.y - 12, 1, 24); ctx.fillRect(p.x + 11, p.y - 12, 1, 24); }
      if (!s && !(m && (m.kind === "plant" || m.kind === "dig"))) { ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(p.x - 1, p.y - 4, 2, 8); ctx.fillRect(p.x - 4, p.y - 1, 8, 2); continue; }
      if (s && s.thirsty && !m) { const bx = p.x + 7, by = p.y - 14 + Math.round(Math.sin(now / 260 + p.x) * 1.5); ctx.fillStyle = "#1e2a44"; ctx.fillRect(bx - 2, by - 1, 5, 6); ctx.fillRect(bx - 1, by - 3, 3, 2); ctx.fillStyle = "#4a9ae8"; ctx.fillRect(bx - 1, by, 3, 4); ctx.fillRect(bx, by - 2, 1, 2); ctx.fillStyle = "#c8e8ff"; ctx.fillRect(bx - 1, by, 1, 1); }
      // (a ripe plot's sparkle: one at a time, taking turns slowly, as on the yard's farm; the owner, 2026-11-28: "way too
      // much sparkling happening here with all the plants")
      if (s && s.ripe && !m && twinkling === key) { ctx.fillStyle = "#fff4b4"; for (const [dx, dy] of [[-8, -10], [8, -6], [0, -16]]) { ctx.fillRect(p.x + dx, p.y + dy, 1, 3); ctx.fillRect(p.x + dx - 1, p.y + dy + 1, 3, 1); } }
    }
    for (const o of cues) if (!farmOf(game).plots[o.plot] && !moments.some((m) => m.key === o.plot)) { const p = at(o.plot); drawRing(ctx, p.x, p.y, 15, o.key, now); }
    for (let i = moments.length - 1; i >= 0; i--) if (now - moments[i].t0 > 2700) moments.splice(i, 1);
    if (rain) rainDrops(ctx, pic("habitat/rain.png"), 0, 0, SW, SH, now); // (still with "reduce motion")
    if (snowy) snowFlakes(ctx, 0, 0, SW, SH, now, { amount: snowfall() * 0.6, dark: nightShare(hour) }); // (thinner: the plots are read here)
    // (a steady slow spell steps the lighting down; room to spare steps it back up)
    if ((lv !== "off" || canUp) && framePrev && lightWatch.add(now - framePrev, performance.now() - t0)) { stepDown(); lightLvAt = -1e9; }
    framePrev = now;
  }

  // ----- a plot tapped: what it needs, asked with a word -----
  function walkTo(key) { if (key !== walkKey) { walkFrom = walkKey; walkKey = key; } const p = at(key); pet.tx = p.x + 12; pet.ty = p.y + 18; }
  function plotAtPoint(e) {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * sceneW(), y = ((e.clientY - r.top) / r.height) * sceneH();
    const [w, hh] = size();
    let best = null, bd = Infinity;
    for (let r2 = 0; r2 < hh; r2++) for (let c = 0; c < w; c++) { const p = plotXY(c, r2); const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = `${c},${r2}`; } }
    return bd < CELL ? best : null; // (the nearest plot, a near miss included)
  }
  canvas.addEventListener("click", (e) => {
    const key = plotAtPoint(e);
    if (key) { tapPlot(key); return; }
    if (!busy) { sfx("tick"); openFence({ changed: () => { fit(); paint(); } }); } // (the fence and the grass round it: how big the field is, and growing it)
  });

  // A plot tapped: the cards plant, water and harvest; a growing (or resting) plant can still be dug up by hand (the
  // owner, 2026-11-28: "add the way to dig up plants if the user selects it"): its card, how far it has grown, Dig up,
  // and what grows there next (the farm loop's plot plan, farmloop.js). An empty plot: what grows there next. A ripe
  // one waits for the cards.
  function tapPlot(key) {
    if (busy) return;
    const s = plantState(game, key);
    const cue = !s && cues.find((o) => o.plot === key); // (an empty plot's ring: a friend to plant there, prototype "decision_cues")
    if (cue) { flash = { key, until: performance.now() + 420 }; sfx("tick"); friendBox(cue); return; }
    if (s && s.ripe) return;
    flash = { key, until: performance.now() + 420 };
    sfx("tick");
    const plan = loopOn() ? () => openPlotPlan(key, { changed: () => paint() }) : null;
    if (!s) { if (plan) plan(); return; }
    plantCard(key, { dig: () => digPlot(key), plan });
  }
  /** An empty plot's ring tapped (planting with friends, prototype "decision_cues"): a friend its neighbours help, for the
   * next card to plant there (the plot's plan, farmloop.js), or what it would have had; "Not now" leaves it as it is. */
  function friendBox(o) {
    const name = t(o.crop.name);
    const opts = [{ label: t("Plant {0} next", name), sub: o.own ? t("{0} growth here", pctLabel(o.pct)) : t("{0} growth here · a seed from the stand", pctLabel(o.pct)), on: true,
      run: () => { setPlan(game, o.plot, o.crop.id); saveGame(); sfx("tick"); paint(); } }];
    if (o.was) opts.push({ label: t("Plant {0} as usual", t(o.was.crop.name)), sub: o.was.pct ? t("{0} growth here", pctLabel(o.was.pct)) : t("No friends beside it"),
      run: () => { setPlan(game, o.plot, o.was.crop.id); saveGame(); paint(); } });
    openCueBox({ host: $(".farmp"), key: o.key, title: t("Plant best crop here"), art: h(cropIcon(o.crop, 32)),
      text: t("{0} and its neighbours here help each other grow. Your next card plants it.", name), options: opts });
  }
  /** Dig a plot up: it comes up and its seed goes back in the tray (farm.js digUp, as before), no word asked. */
  function digPlot(key) {
    const s = plantState(game, key);
    if (!s || s.ripe) return;
    walkTo(key);
    const err = digUp(game, key);
    finish("dig", key, s.crop, true, err || { stage: s.wilted ? WILTED : s.stage });
  }

  /** The job done: its moment, its sound, the harvest's reveal. */
  function finish(kind, key, crop, correct, r) {
    if (r === null || r === undefined || typeof r === "string") { if (typeof r === "string") toast(t(r), { error: true }); paint(); return; }
    saveGame();
    const now = performance.now();
    for (let i = moments.length - 1; i >= 0; i--) if (moments[i].key === key && moments[i].kind === "till") moments.splice(i, 1);
    if (kind !== "water") untill(rounds, key); // (planted, harvested or dug up: bare until it is passed again)
    if (kind === "plant") { moments.push({ kind: "plant", key, t0: now, crop: crop.id }); sfx("tick"); setTimeout(() => alive && sfx("plant"), 1900); }
    else if (kind === "water") { // (a full watering either way: a right answer's splash, a wrong one's drizzle and the right word)
      const was = rounds.wateredAt.has(key) ? soilLook(rounds, key, true) : "dry"; // (its look until the splash lands: prototype "farm_rounds")
      watered(rounds, key);
      if (correct) { moments.push({ kind: "water", key, t0: now, from: r.from, was }); sfx("chain1"); } // (one note: no rising chain)
      else { moments.push({ kind: "drizzle", key, t0: now }); sfx("surprise"); }
    } else if (kind === "dig") { moments.push({ kind: "dig", key, t0: now, crop: crop.id, stage: r.stage }); sfx("tick"); setTimeout(() => alive && sfx("plant"), 450); }
    else if (kind === "harvest") {
      moments.push({ kind: "harvest", key, t0: now, crop: crop.id });
      if (feature("calm_finds") && wrap.querySelector(".rv-docked")) { calmFinds($(".farmp-field")).got({ tier: r.tier, name: `${t(crop.name)} ×${r.n}`, make: () => h(cropIcon(crop, 32)) }); paint(); return; } // (small, beside the cards: calmfinds.js)
      // (a chip over the field; a big find (Epic and up) over the whole screen, where all its words fit on any phone)
      const field = $(".farmp-field");
      const shown = reveal(r.tier >= EPIC ? null : field, { rolled: true, tier: r.tier, reward: null }, { art: h(cropIcon(crop, 32)), title: t(crop.name), text: harvestLine(r), top: 10 });
      // (in the middle of the part of the field on screen: a wide field scrolls sideways, and the card with it)
      const card = r.tier >= EPIC ? null : field.querySelector(":scope > .loot:last-of-type");
      if (card) card.style.left = `${Math.round(field.scrollLeft + field.clientWidth / 2)}px`;
      shown.then(() => {}).catch(() => {});
    }
    paint();
  }

  // ----- review while you play (prototype "review_play": game/reviewplay.js) -----
  // With cards waiting, the vocab reviewer comes up over the field (beside it on a computer). Turning a card sends your
  // creature to the next job; each answer does it, the same whichever answer: a ripe crop harvested first, then a
  // thirsty one watered, then an empty plot planted with the seed picked in the tray.
  // The seeds to plant and the seed stand stay under the field beside the cards (the cards plant the seed picked there).
  // Done at the end of the cards (or on "All caught up") closes the farm.
  async function startReview() {
    if (rp !== PENDING || !alive) return;
    // (`relaid`: Keep playing's compact box on a phone leaves the farm more room, or takes it back: the field is fitted again)
    const r = await dockReview({ wrap, foot: $(".farmp-foot"), kind: "farm", turn: () => reviewWalk(), act: (a, luck) => reviewTend(luck, a.practice ? PRACTICE_TOP_TIER : Infinity), relaid: () => { if (alive) fit(); },
      again: () => againLook(), // (a "Practise again" answer, prototype practice_again: a look over the plots, nothing done)
      ended: () => { rp = null; close(); } });
    if (!r) { fit(); return; } // (the words couldn't be loaded: the field shows, with nothing to tap)
    if (!alive) { r.close(); return; }
    rp = r;
    fit();
  }
  /** The next job a card does (the farm loop, farmloop.js: so a card always has one): a ripe crop (with room in the
   * barn, or Commons sold to make it, by the barn rule), else one not watered today, else an empty plot planted with
   * its plan's crop (a seed bought for glow if need be), the picked seed or any that can grow there, else a growing
   * one nearest ripe (no daily cap); the nearest your creature. With nothing else to do and ripe crops waiting for room
   * in the barn, a "wait": your creature goes to one and the bar says the barn is full and how to make room (the owner,
   * 2026-12-09: "farming is doing nothing here when I answer", every plot ripe and the barn full, so no card had a job
   * and nothing said why). Null when nothing is growing and nothing can be planted. */
  function nextJob() {
    const near = (list) => list.sort((a, b) => Math.hypot(at(a).x - pet.x, at(a).y - pet.y) - Math.hypot(at(b).x - pet.x, at(b).y - pet.y))[0];
    const all = keys().map((k) => [k, plantState(game, k)]);
    const ripe = all.filter(([, s]) => s && s.ripe && (loopOn() ? canHarvest(game, s.crop) : barnCount(game) < barnCap(game))).map(([k]) => k);
    if (ripe.length) return { kind: "harvest", key: near(ripe) };
    const dry = all.filter(([, s]) => s && s.thirsty).map(([k]) => k);
    if (dry.length) return { kind: "water", key: near(dry) };
    const g = garden(game);
    const picked = seed ? CROPS.find((x) => x.id === seed) : null; // (without the loop: only the seed picked in the tray)
    const choose = (k) => (loopOn() ? seedFor(game, g, k, seed)
      : picked && farmOf(game).seeds[picked.id] > 0 && (inSeason(picked) || underGlass(game, k)) ? { crop: picked, buy: false, why: "picked" } : null);
    const free = new Map(all.filter(([, s]) => !s).map(([k]) => [k, choose(k)]).filter(([, ch]) => ch));
    if (free.size) { const key = near([...free.keys()]); return { kind: "plant", key, crop: free.get(key).crop, choice: free.get(key) }; }
    const next = waterNext();
    if (next) return { kind: "water", key: next };
    const waiting = all.filter(([, s]) => s && s.ripe).map(([k]) => k); // (ripe, and the barn has no room for them)
    return waiting.length ? { kind: "wait", key: near(waiting) } : null;
  }
  /** What a full barn says beside the cards: a line short enough for the bar, and once a visit how to make room. */
  let toldFull = false;
  const barnFull = () => {
    if (!toldFull) { toldFull = true; toast(inGame ? t("The barn is full, so ripe crops wait. Tap Sell at the top to make room, or build a bigger barn.") : t("The barn is full, so ripe crops wait. Sell or use some in the barn (the basket at the top), or build a bigger barn.")); }
    return t("The barn is full ({0} of {1}): ripe crops wait.", barnCount(game).toLocaleString(), barnCap(game).toLocaleString());
  };
  /** A card turned: your creature walks to the next job. */
  function reviewWalk() {
    const job = alive ? nextJob() : null;
    if (!job) return "";
    walkTo(job.key);
    flash = { key: job.key, until: performance.now() + 420 };
    const name = t((job.crop || plantState(game, job.key).crop).name).toLowerCase();
    if (job.kind === "wait") return barnFull();
    return job.kind === "harvest" ? t("Off to harvest the {0}…", name) : job.kind === "water" ? t("Off to water the {0}…", name) : t("Off to plant the {0}…", name);
  }
  /** A card answered: the next job done, whatever the answer (the owner: the same in the game for "Remembered" and
   * "Not remembered", so a watering is a full one either way); a harvest's rarity takes `luck` (the memory calls meter,
   * a spot check passed). */
  async function reviewTend(luck, topTier = Infinity) {
    if (!alive) return null;
    tick(rounds);
    const job = nextJob();
    if (!job) { paint(); return { text: t("Everything is tended for now. Your cards still count."), lucky: false }; }
    walkTo(job.key);
    if (job.kind === "wait") { flash = { key: job.key, until: performance.now() + 420 }; paint(); return { text: barnFull(), lucky: false }; }
    const crop = job.crop || plantState(game, job.key).crop;
    const name = t(crop.name).toLowerCase();
    if (job.kind === "harvest") {
      const room = loopOn() ? makeRoom(game, garden(game), crop) : null; // (the barn full: just enough Commons sold first, by the barn rule)
      if (room && room.sold.length) toast(t("Sold {0} common crops for {1} glow to make room in the barn.", room.sold.reduce((n, x) => n + x.n, 0).toLocaleString(), Math.floor(room.glow).toLocaleString()));
      if (loopOn()) keepPlan(game, job.key); // (the plot remembers what grew there: the next card replants it)
      const r = harvest(game, job.key, Math.random, new Date(), luck, topTier);
      finish("harvest", job.key, crop, true, r);
      return typeof r === "string" ? null : { text: t("Harvested the {0}", name), lucky: true };
    }
    if (job.kind === "water") {
      const from = plantState(game, job.key).stage;
      const w = water(game, job.key, true);
      finish("water", job.key, crop, true, typeof w === "string" ? w : { ...w, from, more: waterAround(game, job.key).length });
      return typeof w === "string" ? null : { text: t("Watered the {0}", name), lucky: false };
    }
    const err = plantFor(game, garden(game), job.key, job.choice); // (its seed bought first if need be; the plot remembers it)
    finish("plant", job.key, crop, true, err || {});
    return err ? null : { text: job.choice.buy ? t("Bought a seed and planted the {0}", name) : t("Planted the {0}", name), lucky: false };
  }

  /** A "Practise again" answer beside the field (prototype "practice_again", reviewplay.js): your creature goes to the
   * plot it would have tended and looks it over. Nothing is watered, planted or harvested, nothing grows, and nothing
   * is bought, sold, rolled or paid. */
  async function againLook() {
    if (!alive) return null;
    const job = nextJob();
    if (job) { walkTo(job.key); flash = { key: job.key, until: performance.now() + 420 }; }
    sfx("pet");
    paint();
    return { text: t("Practice: your creature looks the plots over. Nothing grows from it.") };
  }

  // ----- the buttons, the keyboard, closing -----
  /** The nearest plot not watered today; else the growing one nearest ripe (no daily cap); with the prototype
   * "farm_rounds", the one watered longest ago, the nearest of those (farmrounds.js roundPick). */
  function waterNext() {
    const near = (list) => list.sort((a, b) => Math.hypot(at(a).x - pet.x, at(a).y - pet.y) - Math.hypot(at(b).x - pet.x, at(b).y - pet.y))[0];
    const all = keys().map((k) => [k, plantState(game, k)]).filter(([, s]) => s && s.growing);
    const dry = all.filter(([, s]) => s.thirsty).map(([k]) => k);
    if (dry.length) return near(dry);
    if (roundsOn()) return roundPick(rounds, all.map(([k]) => k), (k) => Math.hypot(at(k).x - pet.x, at(k).y - pet.y));
    return all.length ? all.sort((a, b) => b[1].pct - a[1].pct)[0][0] : null;
  }
  $(".farmp-stand").onclick = () => openSeedStand({ changed: () => paint() });
  $(".farmp-barn").onclick = () => openBarn({ changed: () => paint() });
  if (inGame) $(".farmp-sell").onclick = () => { sfx("tick"); openFruitStall({ changed: () => paint() }); }; // (the cards wait while it's open: reviewplay.js COVERS)
  $(".farmp-close").onclick = () => close();
  const onKey = (e) => {
    if (document.querySelectorAll(".modal-back").length) return; // (a box over the page answers first)
    if (e.key === "Escape") { e.preventDefault(); close(); }
  };
  document.addEventListener("keydown", onKey);
  const onResize = () => fit();
  window.addEventListener("resize", onResize);
  function close() {
    if (!alive) return;
    alive = false;
    if (rp) { const r = rp; rp = null; r.close(); }
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("resize", onResize);
    wrap.remove();
    changed();
  }

  fit();
  const [w0, h0] = size();
  const start = plotXY(Math.floor(w0 / 2), h0 - 1);
  pet = { ...pet, x: start.x + 12, y: start.y + 22, tx: start.x + 12, ty: start.y + 22 };
  paint();
  requestAnimationFrame(draw);
  toStart(); // (the field's right edge first, where it starts by the gate)
  startReview(); // (with cards waiting, the reviewer comes up over the field: review_play)
  return close;
}

function dropIcon() {
  return `<svg class="ic" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5C8 1.5 3 7.5 3 10.5a5 5 0 0 0 10 0C13 7.5 8 1.5 8 1.5Z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
}
