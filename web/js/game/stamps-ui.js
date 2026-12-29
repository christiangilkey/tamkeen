// The daily stamps on screen (prototype "daily_stamps"; the rules are stamps.js, chests.js and rarity.js): a stamp button
// in the row above the cottage scene, the daily join moment (the first open of the day stamps the day with a short
// animation of just the week's loop), the stamp card (the button's), opening a Keepsake chest, the Chances sheet (the
// odds, published as the owner asked) and the spool shelf.
//
// Opening a chest: it drops in, rocks, and light leaks out under its lid, climbing the rarities' colours a note higher at
// each step (the answer rolls' reveal does the same, reveal.js), then the lid bursts open and the keepsake rises out. A
// tap, Space, Enter or Escape skips to the end; someone who asked for less motion sees the end at once.

import { h, toast } from "../app.js";
import { appOut } from "../appvolume.js";
import { gameOn, soundOn } from "../components/gameswitch.js";
import { t, uiLanguage } from "../i18n.js";
import { icon as lineIcon } from "../icons.js";
import { feature } from "../prototype.js";
import { RARITIES, itemTier, rarityOf, thingById } from "./rarity.js";
import { ODDS, PITY, PRICE, RIBBON, DUP, buyWithSpools, openChest, pityLeft, pool, shelf, spools } from "./chests.js";
import { MILESTONES, MONTH, WEEK, card as cardAt, noteTime, pastPieces, ready, stamp } from "./stamps.js";
import { grantView } from "./lootview.js";
import { icon } from "./render.js";
import { art } from "./screenparts.js";
import { sheet } from "./info.js";
import { itemById } from "./data.js";
import { DECORATE_HIDDEN } from "./cottage.js";
import { equip, fits } from "./rules.js";
import { onGame, saveGame } from "./game.js";

const ART = new URL("../../game-art/", import.meta.url).href;
const SHOWN_KEY = "tamkeen.stamps.shown"; // (this device: the day the card last opened by itself)
/** Another box open over the page (as gamepad.js counts them): the card doesn't open by itself over it. */
const BUSY = [".game-sheet-wrap", ".fe.hatching", ".st-reveal", ".lex-offer-back", ".lex-offer", ".modal-back", ".fix-back", ".tour", "dialog[open]",
  ".sel-sheet-back", ".battle-wrap", '[role="dialog"]:not(.rv):not(.word-bubble)', '[role="alertdialog"]'].join(", ");
const SEEN_KEY = "tamkeen.stamps.seen";   // (this device: the latest time it has seen, for stamps.js's clock guard)
/** The latest time this device has seen (kept on the device, never synced: stamps.js blocked). */
function seenHere() { try { return Number(localStorage.getItem(SEEN_KEY)) || 0; } catch { return 0; } }
function noteSeen() { try { localStorage.setItem(SEEN_KEY, String(noteTime(seenHere()))); } catch { /* no memory here: no guard */ } }
/** The stamp card's state now, with this device's clock guard. */
const card = (game) => cardAt(game, new Date(), seenHere());
const on = () => gameOn() && feature("daily_stamps");
const calm = () => typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const cottageOn = () => feature("cottage_decor") && !DECORATE_HIDDEN;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// ---------- pictures ----------
/** A thing's picture, as big as fits in a `box`-pixel square (cottage pieces too). */
function picOf(it, box = 48) {
  if (it && it.slot === "cottage") {
    const id = it.id.replace(/^cottage\//, "");
    return `<img class="px-icon gs-art" alt="" width="${box}" height="${box}" style="object-fit:contain" src="${ART}cottage/${esc(id)}.png">`;
  }
  return it ? art(it, box) : icon("gift", 32);
}
/** The chest, small: its closed frame. */
const chestIcon = (px = 32) => `<span class="st-chest-ico" style="--w:${px}px" aria-hidden="true"></span>`;
/** What a week's step or a month's milestone gives, as a small picture. */
function giftIcon(g) {
  if (g.chest) return chestIcon(24);
  if (g.piece) return icon("star", 16);
  if (g.shield && !g.food) return icon("streak_shield", 16);
  if (g.food) return icon("food_berry", 16);
  return icon("glow", 16);
}
const monthName = (n) => { try { return new Date(Date.UTC(2026, n - 1, 15)).toLocaleString(uiLanguage() || undefined, { month: "long", timeZone: "UTC" }); } catch { return String(n); } };

// ---------- sound: a few synthesised notes (as the rolls' reveal) ----------
let audioCtx = null;
function tone(freq, start, length, type = "triangle", volume = 0.05) {
  if (!gameOn() || !soundOn()) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const at = audioCtx.currentTime + start;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(appOut(audioCtx));
    osc.start(at);
    osc.stop(at + length);
  } catch { /* no sound here */ }
}
const NOTE = [392, 440, 523, 587, 659, 784];

// ---------- the button in the scene ----------
/** The stamp button (in `scene`: the row above the cottage scene), with a dot while today's stamp or a chest waits. The first
 * open of the day makes the day's stamp, with its moment (joinMoment), once no other box is open. Returns {tick(), dispose()}. */
export function mountStamps({ scene, game }) {
  const btn = h(`<button type="button" class="habitat-name st-open" hidden><span class="st-dot" hidden></span></button>`);
  btn.insertAdjacentHTML("afterbegin", lineIcon("calendar", 18));
  btn.title = t("Daily stamps");
  btn.setAttribute("aria-label", t("Daily stamps"));
  btn.onclick = () => openStamps(game, { changed: paint });
  scene.append(btn);
  function paint() {
    const show = on() && ready(game); // (not on an egg nobody has played: sync would throw its stamp away)
    btn.hidden = !show;
    if (!show) return;
    const c = card(game);
    btn.querySelector(".st-dot").hidden = !(c.why === "" || c.waiting.length);
  }
  paint();
  // (another device's copy arrived, or the first XP made the game count: the button and its dot as they are now)
  const stop = onGame(() => paint());
  let timer = 0;
  if (on() && ready(game)) {
    noteSeen();
    const c = card(game);
    let shown = "";
    try { shown = localStorage.getItem(SHOWN_KEY) || ""; } catch { /* no memory here: it may open again */ }
    if (c.why === "" && shown !== String(c.today)) {
      // (never over another box: the one-time dictionary offer, a guide, a game screen; it waits for them to close)
      const tryOpen = () => {
        if (!btn.isConnected || card(game).why !== "") return;
        if ([...document.querySelectorAll(BUSY)].some((el) => el.getClientRects().length)) { timer = setTimeout(tryOpen, 1500); return; }
        try { localStorage.setItem(SHOWN_KEY, String(c.today)); } catch { /* as above */ }
        // (the day's stamp is made as the game opens, with its moment: just the week's loop; the card is the button's)
        const r = stamp(game, new Date(), Math.random, seenHere());
        if (!r) return;
        saveGame();
        paint();
        joinMoment(game, r, { changed: paint });
      };
      timer = setTimeout(tryOpen, 900);
    }
  }
  return { tick: paint, dispose() { clearTimeout(timer); stop(); btn.remove(); } };
}

// ---------- the stamp card ----------
/** Open the stamp card. `opts.changed()`: after a stamp or a chest. `opts.just`: the stamp just made (stamps.stamp). */
export function openStamps(game, opts = {}) {
  const { body, close } = sheet(t("Daily stamps"), lineIcon("calendar", 28), opts.over ? { over: true } : {});
  body.closest(".game-sheet").classList.add("st-sheet");
  const c = card(game);
  const just = opts.just || null;
  const done = c.done;
  const steps = c.step; // steps done in this round of the loop

  // The week's loop.
  const week = h(`<section class="st-week" aria-label="${esc(t("This week"))}"></section>`);
  WEEK.forEach((g, i) => {
    const stamped = i < steps;
    const today = done ? i === steps - 1 : i === steps;
    const cell = h(`<div class="st-day${stamped ? " on" : ""}${today ? " today" : ""}${just && today ? " just" : ""}${g.chest ? " big" : ""}">
      <span class="st-n">${i + 1}</span>${giftIcon(g)}</div>`);
    week.append(cell);
  });
  body.append(h(`<p class="st-line"><strong>The week's loop</strong> · day ${Math.max(1, done ? steps : steps + 1)} of 7</p>`), week);
  body.append(h(`<p class="st-note">Log in on days in a row: day 7 gives a Keepsake chest. Miss a day and the loop starts again from day 1.</p>`));

  // Today.
  const now = h(`<div class="st-today"></div>`);
  // Today's part is as tall before the stamp as after it ("Stamped!" over a row of gifts: app.css). The stamp puts
  // the card away and opens it again, and everything above this part used to come up 19px (the owner, 2026-12-01:
  // "Fix all issues like this where things shift when selecting a response"). A month's milestone gives more, so on
  // such a day the part is taller from the start (by about what it gives: a row more, and the month's piece).
  const mile = just ? MONTH[just.total] : !done && c.why === "" ? MONTH[c.total + 1] : null;
  if (mile) now.classList.add(mile.piece ? "st-piece" : "st-mile");
  if (just) {
    const lines = just.grants.map(grantView);
    const piece = just.piece ? itemById(just.piece) : null;
    now.append(h(`<p class="st-got"><strong>Stamped!</strong></p>`));
    const got = h(`<div class="st-gifts"></div>`);
    for (const g of lines) {
      const el = h(`<span class="st-gift">${icon(g.art, 16)}<span></span></span>`);
      el.querySelector("span").textContent = g.text;
      got.append(el);
    }
    if (piece) {
      const p = h(`<span class="st-gift">${picOf(piece, 32)}<span></span></span>`);
      p.querySelector("span").textContent = just.pieceSpools ? t("{0}: you have it, +{1} spools", t(piece.name), String(just.pieceSpools)) : t("The month's piece: {0}", t(piece.name));
      got.append(p);
    }
    now.append(got);
  } else if (c.why === "") {
    const b = h(`<button type="button" class="primary st-stamp">Stamp today</button>`);
    b.onclick = () => {
      const r = stamp(game, new Date(), Math.random, seenHere());
      if (!r) return;
      saveGame();
      tone(NOTE[2], 0, 0.12); tone(NOTE[4], 0.08, 0.2);
      if (opts.changed) opts.changed();
      close();
      openStamps(game, { ...opts, just: r });
    };
    now.append(b);
  } else if (c.why === "done") {
    now.append(h(`<p class="st-wait">Today's stamp is in. Come back tomorrow for the next one.</p>`));
  } else if (c.why === "behind") {
    now.append(h(`<p class="st-wait">Your device's clock seems to have been set back. Today's stamp waits until it's right again.</p>`));
  } else {
    now.append(h(`<p class="st-wait">Today's stamp opens a little later.</p>`));
  }
  body.append(now);

  // The month's total.
  const month = h(`<section class="st-month"><p class="st-line"><strong></strong> · <span></span></p><div class="st-bar"><i></i></div><div class="st-miles"></div></section>`);
  month.querySelector("strong").textContent = t("{0}'s total", monthName(c.monthNumber));
  month.querySelector(".st-line span").textContent = t("{0} days", String(c.total));
  month.querySelector(".st-bar i").style.width = `${Math.min(100, (c.total / 28) * 100)}%`;
  for (const at of MILESTONES) {
    const g = MONTH[at];
    const reached = c.total >= at;
    const m = h(`<div class="st-mile${reached ? " on" : ""}"><span class="st-mi">${g.piece ? picOf(itemById(c.piece), 24) : giftIcon(g)}</span><span class="st-ml"></span></div>`);
    m.querySelector(".st-ml").textContent = t("{0} days", String(at));
    month.querySelector(".st-miles").append(m);
  }
  body.append(month);
  body.append(h(`<p class="st-note">Every day you log in this month counts, in a row or not. 14 days gives a chest (Rare or better); 28 days gives this month's own piece and a chest.</p>`));

  // Chests and spools.
  const keep = h(`<div class="st-row"></div>`);
  if (c.waiting.length) {
    const r = h(`<div class="st-chests">${chestIcon(32)}<span class="st-txt"></span></div>`);
    r.querySelector(".st-txt").textContent = c.waiting.length === 1 ? t("A Keepsake chest is waiting") : t("{0} Keepsake chests are waiting", String(c.waiting.length));
    const b = h(`<button type="button" class="primary">Open</button>`);
    b.onclick = () => { close(); revealChest(game, c.waiting[0], () => { if (opts.changed) opts.changed(); openStamps(game, { changed: opts.changed }); }); };
    r.append(b);
    keep.append(r);
  }
  const sp = h(`<div class="st-spools"><span class="st-txt"></span></div>`);
  sp.querySelector(".st-txt").textContent = t("You have {0} spools", String(spools(game)));
  const shelfBtn = h(`<button type="button">Spool shelf</button>`);
  shelfBtn.onclick = () => openShelf(game, opts);
  sp.append(shelfBtn);
  keep.append(sp);
  body.append(keep);
  const more = h(`<button type="button" class="ghost st-chances">Chances and how it works</button>`);
  more.onclick = () => openChances(game);
  body.append(more);
  return { close };
}

// ---------- the daily join moment ----------
/**
 * The first open of the day (the owner, 2026-11-30: "The current week's loop should pop up immediately when the player
 * joins ... an animation with just the loop ... like a daily join-in streak gift. And it should be satisfying looking"):
 * only this week's seven days, the earlier ones already stamped; the rubber stamp winds up and slams onto today, with a
 * burst, sparks, a shake and a thunk; today's gift pops up; on day 7 the chest at the end opens right there. A tap (or
 * Enter, Space, the controller's B) skips to the end, and another closes it; it also closes by itself after a moment.
 * Reduced motion: the end at once. Everything else stays behind the calendar button. `r`: the stamp just made
 * (stamps.stamp).
 */
export function joinMoment(game, r, { changed = () => {} } = {}) {
  const step = r.step || 1;
  const chest = step === 7 ? (r.chests || []).find((c) => c.why === "week") : null;
  const wrap = h(`<div class="st-join" role="dialog" aria-modal="true">
    <p class="st-join-kicker"></p>
    <p class="st-join-title"></p>
    <div class="st-join-row"></div>
    <div class="st-join-gifts" hidden></div>
    <p class="st-skip"></p></div>`);
  wrap.setAttribute("aria-label", t("Your daily stamp"));
  wrap.querySelector(".st-join-kicker").textContent = t("Your daily stamp");
  wrap.querySelector(".st-join-title").textContent = t("Day {0} of 7", String(step));
  wrap.querySelector(".st-skip").textContent = t("Tap to close");
  const row = wrap.querySelector(".st-join-row");
  const cells = WEEK.map((g, i) => {
    const cell = h(`<div class="st-jday${i < step - 1 ? " on" : ""}${i === step - 1 ? " today" : ""}${g.chest ? " big" : ""}">
      <span class="st-n">${i + 1}</span><span class="st-jgift">${giftIcon(g)}</span></div>`);
    if (i < step - 1) cell.append(h(`<span class="st-mark" aria-hidden="true"></span>`));
    row.append(cell);
    return cell;
  });
  const today = cells[step - 1];
  const gifts = wrap.querySelector(".st-join-gifts");
  for (const g of r.grants.map(grantView)) {
    const el = h(`<span class="st-gift">${icon(g.art, 16)}<span></span></span>`);
    el.querySelector("span").textContent = g.text;
    gifts.append(el);
  }
  if (r.piece) {
    const p = itemById(r.piece);
    if (p) {
      const el = h(`<span class="st-gift">${picOf(p, 24)}<span></span></span>`);
      el.querySelector("span").textContent = r.pieceSpools ? t("{0}: you have it, +{1} spools", t(p.name), String(r.pieceSpools)) : t("The month's piece: {0}", t(p.name));
      gifts.append(el);
    }
  }
  document.body.append(wrap);

  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  let landed = false, ended = false, closed = false;
  function land(quiet) {
    if (landed) return;
    landed = true;
    today.classList.add("on", quiet ? "still" : "inked");
    today.append(h(`<span class="st-mark" aria-hidden="true"></span>`));
    if (quiet) return;
    today.append(h(`<span class="st-burst" aria-hidden="true"></span>`));
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + 0.3;
      const d = 34 + (k % 3) * 10;
      const s = h(`<i class="st-spark" aria-hidden="true"></i>`);
      s.style.setProperty("--dx", `${Math.round(Math.cos(a) * d)}px`);
      s.style.setProperty("--dy", `${Math.round(Math.sin(a) * d)}px`);
      if (k % 2) s.classList.add("b");
      today.append(s);
    }
    row.classList.add("thump");
    tone(82, 0, 0.22, "sine", 0.2); tone(164, 0, 0.07, "square", 0.025);
    tone(NOTE[3], 0.07, 0.22); tone(NOTE[5], 0.15, 0.36);
  }
  function showGifts() { gifts.hidden = false; }
  function finish() {
    if (ended) return;
    ended = true;
    timers.splice(0).forEach(clearTimeout);
    wrap.querySelector(".st-tool")?.remove();
    land(true);
    showGifts();
    if (chest) cells[6].classList.add("ready");
    later(chest ? 1400 : 3200, close);
  }
  function close() {
    if (closed) return;
    closed = true;
    timers.splice(0).forEach(clearTimeout);
    document.removeEventListener("keydown", onKey, true);
    wrap.remove();
    changed();
    if (chest) revealChest(game, chest, changed); // (day 7: the chest opens right there, its own reveal)
  }
  const onKey = (e) => {
    if (!(e.key === "Escape" || e.key === "Enter" || e.code === "Space")) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape" || ended) close(); else finish();
  };
  document.addEventListener("keydown", onKey, true);
  wrap.addEventListener("click", () => (ended ? close() : finish()));
  if (calm()) { finish(); return { close }; }

  // Anticipation: the rubber stamp comes in over today and winds up; impact; the gift; on day 7, the chest wakes.
  const tool = h(`<img class="st-tool" alt="" src="${ART}fx/stamp_tool.png" width="16" height="20">`);
  today.append(tool);
  wrap.classList.add("in");
  later(860, () => land(false));
  later(1150, showGifts);
  if (chest) later(1500, () => { cells[6].classList.add("ready"); tone(NOTE[4], 0, 0.2); tone(NOTE[5] * 1.5, 0.1, 0.4); });
  later(chest ? 1650 : 1700, () => { ended = true; tool.remove(); later(chest ? 1300 : 2600, close); });
  return { close };
}

// ---------- opening a chest ----------
let chestImg = null;
function chestArt() {
  if (!chestImg) { chestImg = new Image(); chestImg.src = `${ART}fx/keepsake_chest.png`; }
  return chestImg.complete && chestImg.naturalWidth ? Promise.resolve(chestImg) : new Promise((res) => { chestImg.addEventListener("load", () => res(chestImg), { once: true }); chestImg.addEventListener("error", () => res(null), { once: true }); });
}
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixWhite = (rgb, k) => rgb.map((v) => Math.round(v + (255 - v) * k));
const GLOW = new Set(["255,250,240", "255,233,168", "255,246,192"]);
/** Draw frame `f` (0 closed, 1 light at the seam, 2 open) on `cv`, its light in `colour`. */
function drawChest(cv, img, f, colour) {
  const ctx = cv.getContext("2d");
  ctx.clearRect(0, 0, 16, 20);
  if (!img) return;
  ctx.drawImage(img, f * 16, 0, 16, 20, 0, 0, 16, 20);
  if (!f) return;
  try {
    const data = ctx.getImageData(0, 0, 16, 12);
    const c = hex(colour);
    for (let p = 0; p < data.data.length; p += 4) {
      const key = `${data.data[p]},${data.data[p + 1]},${data.data[p + 2]}`;
      if (data.data[p + 3] && GLOW.has(key)) {
        const v = key === "255,250,240" ? mixWhite(c, 0.55) : mixWhite(c, 0.15);
        data.data[p] = v[0]; data.data[p + 1] = v[1]; data.data[p + 2] = v[2];
      }
    }
    ctx.putImageData(data, 0, 0);
  } catch { /* a picture from elsewhere can't be read back: its light stays white */ }
}

/** Open chest `chest` ({name, floor}, stamps.waiting) with its reveal; `done()` after it is put away. */
export async function revealChest(game, chest, done = () => {}) {
  const r = openChest(game, chest.name, { floor: chest.floor || 0, cottage: cottageOn() });
  if (!r) { done(); return; }
  saveGame();
  const it = r.id ? thingById(r.id) : null;
  const tier = rarityOf(r.tier);
  const wrap = h(`<div class="st-reveal" role="dialog" aria-modal="true">
    <div class="st-rays" hidden></div><div class="st-halo"></div>
    <div class="st-stage"><div class="st-thing" hidden></div><canvas class="st-chest" width="16" height="20"></canvas></div>
    <div class="st-pips">${RARITIES.map(() => "<i></i>").join("")}</div>
    <div class="st-card" hidden></div>
    <p class="st-skip">Tap to skip</p></div>`);
  wrap.setAttribute("aria-label", t("Keepsake chest"));
  document.body.append(wrap);
  const cv = wrap.querySelector(".st-chest");
  const stageEl = wrap.querySelector(".st-stage");
  const img = await chestArt();
  drawChest(cv, img, 0, RARITIES[0].colour);
  const timers = [];
  let ended = false;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const pip = (i) => wrap.querySelectorAll(".st-pips i").forEach((el, k) => { el.style.background = k <= i ? RARITIES[k].colour : ""; });

  function finish() {
    if (ended) return;
    ended = true;
    timers.forEach(clearTimeout);
    wrap.classList.remove("shake", "drop");
    wrap.style.setProperty("--tier", tier.colour);
    drawChest(cv, img, 2, tier.colour);
    pip(r.tier);
    wrap.querySelector(".st-rays").hidden = r.tier < 2;
    wrap.classList.add("open", `t${r.tier}`);
    const thing = wrap.querySelector(".st-thing");
    thing.hidden = false;
    thing.innerHTML = it ? picOf(it, 64) : chestIcon(40);
    wrap.querySelector(".st-skip").hidden = true;
    const box = wrap.querySelector(".st-card");
    box.hidden = false;
    box.innerHTML = `<div class="st-rank"></div><div class="st-name"></div><div class="st-sub"></div><div class="st-new"></div><div class="row st-buttons"></div>`;
    box.querySelector(".st-rank").textContent = t(tier.name);
    box.querySelector(".st-name").textContent = it ? t(it.name) : t("A duplicate");
    box.querySelector(".st-sub").textContent = it ? t(it.slot === "decor" ? "Decoration: it's in your home" : it.slot === "cottage" ? "For the cottage: place it when you decorate" : "Something to wear") : t("You own every {0} piece", t(tier.name));
    box.querySelector(".st-new").textContent = r.dup ? t("+{0} spools", String(r.spools)) : t("New! +{0} spools", String(r.spools));
    const row = box.querySelector(".st-buttons");
    const wearable = it && it.slot !== "decor" && it.slot !== "cottage" && fits(game.creature, it);
    if (wearable) {
      const wear = h(`<button type="button" class="primary">Put it on</button>`);
      wear.onclick = (e) => { e.stopPropagation(); equip(game, it.slot, it.id); saveGame(); close(); };
      row.append(wear);
    }
    const ok = h(`<button type="button"${wearable ? "" : ' class="primary"'}>Done</button>`);
    ok.onclick = (e) => { e.stopPropagation(); close(); };
    row.append(ok);
    later(0, () => (wearable ? row.firstChild : ok).focus());
  }
  function close() {
    timers.forEach(clearTimeout);
    document.removeEventListener("keydown", onKey, true);
    wrap.remove();
    done();
  }
  const onKey = (e) => {
    if (!(e.key === "Escape" || e.key === "Enter" || e.code === "Space")) return;
    if (!ended) { e.preventDefault(); e.stopPropagation(); finish(); return; }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
  };
  document.addEventListener("keydown", onKey, true);
  wrap.addEventListener("click", () => { if (!ended) finish(); });
  if (calm()) { finish(); return; }

  // The drop, the climb through the colours, the lid.
  wrap.classList.add("drop");
  tone(70, 0.32, 0.4, "sine", 0.14);
  let at = 700;
  for (let i = 0; i <= r.tier; i++) {
    const step = i;
    later(at, () => {
      wrap.classList.remove("shake");
      void wrap.offsetWidth;
      wrap.style.setProperty("--shake", `${1 + step}px`);
      wrap.style.setProperty("--tier", RARITIES[step].colour);
      wrap.classList.add("shake", "lit");
      drawChest(cv, img, 1, RARITIES[step].colour);
      pip(step);
      tone(NOTE[step], 0, 0.18, step >= 3 ? "square" : "triangle", 0.04);
    });
    at += 420 + step * 160;
  }
  later(at, () => {
    finish();
    const chord = [1, 1.25, 1.5, 2];
    chord.slice(0, 2 + Math.min(2, r.tier)).forEach((k, i) => tone(NOTE[Math.min(r.tier, 5)] * k, i * 0.07, 0.45, i % 2 ? "triangle" : "square", 0.04));
    stageEl.classList.add("pop");
  });
}

// ---------- the Chances sheet ----------
/** The odds, published: each rarity's chance, the pity, what each holds and how many are owned. */
export function openChances(game) {
  const { body } = sheet(t("Chances"), lineIcon("calendar", 28), { over: true });
  const left = pityLeft(game);
  const all = pool({ cottage: cottageOn() });
  const table = h(`<table class="st-odds"><tbody></tbody></table>`);
  RARITIES.forEach((r, i) => {
    const mine = all.filter((it) => itemTier(it) === i);
    const owned = mine.filter((it) => (game.owned || []).includes(it.id)).length;
    const row = h(`<tr><td class="st-r" style="color:${r.colour}"></td><td class="st-pc"></td><td class="st-own"></td></tr>`);
    row.querySelector(".st-r").textContent = t(r.name);
    row.querySelector(".st-pc").textContent = `${Math.round(ODDS[i] * 1000) / 10}%`;
    row.querySelector(".st-own").textContent = mine.length ? t("{0} of {1} owned", String(owned), String(mine.length)) : t("New pieces are coming");
    table.querySelector("tbody").append(row);
  });
  body.append(table);
  body.append(h(`<p class="info-now">Your next Epic or better is sure within ${left.epic} chests, a Legendary or better within ${left.legendary}, and a Mythic within ${left.mythic}.</p>`));
  body.append(h(`<div><strong>How it works</strong><ul class="info-list">
    <li>One stamp a day, the first time you open the game. Days in a row move the week's loop (day 7: a chest); every day this month counts toward the month's total (14 days: a chest, Rare or better; 28 days: the month's own piece and a chest).</li>
    <li>Away 2 weeks or more? Your next stamp brings a welcome-back chest, Rare or better.</li>
    <li>Each chest holds one thing to wear, a decoration or a piece for the cottage, at the chances above.</li>
    <li>Pity: the ${PITY[2].every}th chest without an Epic is one, the ${PITY[1].every}th without a Legendary is one, the ${PITY[0].every}th without a Mythic is one.</li>
    <li>No repeats: a chest gives something you don't have, until you own every piece of that rarity. Then a repeat turns into spools.</li>
    <li>Every chest's ribbon gives ${RIBBON} spools; a repeat gives more (${DUP.join(", ")} by rarity). Spools buy the piece you want at the spool shelf (${PRICE.join(", ")} by rarity).</li>
    <li>Chests are never sold, and nothing in them helps in a battle.</li></ul></div>`));
}

// ---------- the spool shelf ----------
/** Every chest piece not owned yet, and past month pieces, for spools. */
export function openShelf(game, opts = {}) {
  const { body, close } = sheet(t("Spool shelf"), lineIcon("calendar", 28), { over: true });
  const have = spools(game);
  const note = h(`<p class="info-now"></p>`);
  note.textContent = t("You have {0} spools. Chests give them; a repeat gives more.", String(have));
  body.append(note);
  const grid = h(`<div class="st-shelf"></div>`);
  for (const row of shelf(game, { cottage: cottageOn(), months: pastPieces() }).slice(0, 120)) {
    const it = thingById(row.id);
    const r = rarityOf(row.tier);
    const b = h(`<button type="button" class="st-piece" style="--tier:${r.colour}"${row.price > have ? " disabled" : ""}>${picOf(it, 40)}<span class="st-pn"></span><span class="st-pr"></span></button>`);
    b.querySelector(".st-pn").textContent = t(row.name);
    b.querySelector(".st-pr").textContent = t("{0} · {1} spools", t(r.name), String(row.price));
    b.onclick = () => {
      const why = buyWithSpools(game, row.id, { cottage: cottageOn(), months: pastPieces() });
      if (why) { toast(t(why)); return; }
      saveGame();
      toast(t("{0} is yours.", t(row.name)));
      close();
      if (opts.changed) opts.changed();
      openShelf(game, opts);
    };
    grid.append(b);
  }
  body.append(grid);
}

