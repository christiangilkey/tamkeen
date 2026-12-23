// The reveal of a roll (loot.js): a small tile that turns over in its tier's colour. Shared by the
// flashcards and the mini-games (fishing passes its fish as `opts.art`).
//
// The waiting is the point. The tile lands face down and climbs the tiers one colour at a time, a note
// higher each step, and nobody can tell where it will stop:
//   - Common, Uncommon and Rare stop quickly and stay small (a chip that doesn't hold anything up);
//   - anything better "breaks out": its box goes dark, the tile grows and comes to rest, and each further tier
//     takes longer and trembles harder before it either stops or climbs again. Its box is all of its host, or the
//     part it was given (a card's place: lootview.js centreSlot), and it is made to fit that box (bigFit).
// Someone who has asked for less motion sees the result at once.

import { buzz } from "../app.js";
import { gameOn, soundOn } from "../components/gameswitch.js";
import { t } from "../i18n.js";
import { EPIC, LEGENDARY, MYTHIC, RARE, TIERS } from "./loot.js";
import { BIG, bigFit, bigScale, bigWordsX, centreSlot, climb, cornerSlot, grantView, holdFor, luckText, rewardView } from "./lootview.js";
import { appOut } from "../appvolume.js";

const ART = new URL("../../game-art/", import.meta.url).href;
// (The tile's back and the pictures a chip most often shows are fetched ahead: a chip is up for a second and a
// half, and must not spend the first part of it with an empty tile.)
if (typeof Image !== "undefined") {
  for (const art of ["fx/question", "icon/glow", "icon/gem", "icon/xp", "icon/combo", "icon/clock", "icon/luck", "icon/streak_shield"]) new Image().src = `${ART}${art}.png`;
}
const calm = () => typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export { centreSlot, climb, cornerSlot, grantView, holdFor, luckText, rewardView };

const BREAKOUT_MS = 400;
const CHIP_HOLD_MS = 1500;
const TAP_GUARD_MS = 450; // a tap this soon after landing is taken as "hurry up", not "I have seen it"

// ---------- sound: a few synthesised notes, no audio files ----------
let audioCtx = null;
function tone(freq, start, length, type = "triangle", volume = 0.06) {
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
  } catch { /* no sound available */ }
}
// One note per tier, rising (a pentatonic scale, so any run of them sounds like a tune).
const NOTE = [392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319];
const SOUND = {
  step: (i, big) => { tone(NOTE[i], 0, big ? 0.22 : 0.07, big ? "square" : "triangle", big ? 0.035 : 0.04); if (big) tone(NOTE[i] / 4, 0, 0.25, "sine", 0.09); },
  breakout: () => { tone(70, 0, 0.5, "sine", 0.16); tone(140, 0, 0.3, "sawtooth", 0.03); },
  land: (tier, big) => {
    if (!big) { for (let i = 0; i <= Math.min(tier, 2); i++) tone(NOTE[tier] * [1, 1.25, 1.5][i], i * 0.06, 0.16, "triangle", 0.05); return; }
    const chord = [1, 1.25, 1.5, 2, 2.5, 3, 4];
    const n = Math.min(chord.length, 3 + (tier - EPIC));
    for (let i = 0; i < n; i++) tone(NOTE[Math.min(tier, 6)] * chord[i], i * 0.075, 0.5 + tier * 0.05, i % 2 ? "triangle" : "square", 0.045);
    tone(55, 0, 0.7, "sine", 0.18);
    if (tier >= LEGENDARY) for (let i = 0; i < 6 + tier; i++) tone(1568 + ((i * 397) % 1200), 0.35 + i * 0.07, 0.12, "sine", 0.025);
  },
};

// ---------- the pieces on screen ----------
function picture(art, px) {
  if (art && typeof art === "object" && art.nodeType === 1) { art.classList.add("loot-art"); return art; }
  const img = document.createElement("img");
  img.className = "loot-art";
  img.alt = "";
  img.draggable = false;
  img.width = img.height = px;
  if (art) img.src = /^(https?:|data:|blob:|\/)/.test(art) ? art : `${ART}${art}.png`;
  return img;
}

/** A layer over the whole window, for a reveal with no host of its own. */
function windowLayer() {
  let el = document.getElementById("loot-layer");
  if (!el) {
    el = document.createElement("div");
    el.id = "loot-layer";
    document.body.append(el);
  }
  return el;
}

function bits(root, x, y, count, colour, reach, down = false) {
  if (calm()) return;
  for (let i = 0; i < count; i++) {
    const b = document.createElement("i");
    b.className = "loot-bit";
    // (`down`: only downwards, for a chip in a card's top corner: nothing flies up over the bar above it)
    const angle = down ? Math.PI * (0.12 + (0.76 * (i + Math.random() * 0.6)) / count) : (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const dist = reach * (0.45 + Math.random() * 0.75);
    const size = 5 + Math.round(Math.random() * 2) * 3;
    b.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${i % 4 === 3 ? "#ffffff" : colour};--dx:${Math.cos(angle) * dist}px;--dy:${Math.sin(angle) * dist}px;animation-delay:${Math.round(Math.random() * 90)}ms`;
    root.append(b);
    setTimeout(() => b.remove(), 1250);
  }
}

/**
 * Put a chip where it was asked for: centred at the host's top (the default), or with its corner `left` or
 * `right` pixels in from that edge of the host (lootview.cornerSlot: a card's empty corner). `maxWidth` keeps
 * it clear of what is beside it (its words are made to fit: see fit); `small` is the one-line chip.
 */
function place(root, { top = 8, left = null, right = null, maxWidth = null, small = false } = {}) {
  const px = (n) => `${Math.max(0, Math.round(Number(n) || 0))}px`;
  root.style.setProperty("--loot-top", px(top));
  if (left != null) { root.classList.add("at-left"); root.style.setProperty("--loot-x", px(left)); }
  else if (right != null) { root.classList.add("at-right"); root.style.setProperty("--loot-x", px(right)); }
  if (maxWidth) root.style.setProperty("--loot-max", px(maxWidth));
  if (small) root.classList.add("small");
  return left != null || right != null;
}

/**
 * Make a chip's words fit the width it was given, so that all of them show (the owner: "its text is cut off").
 * In turn, and only as far as needed: the quieter words (the XP) go under the reward's on a line of their own;
 * then smaller letters and a smaller tile; a chip that has grown taller than `room` becomes the one-line chip;
 * and where even that is too narrow (a five-figure find on the narrowest phone) the quieter words are left out
 * rather than shown as "…", and then the reward's own words go over two lines. Call it once the words are showing (they are measured).
 */
function fit(root, room = Infinity) {
  const pill = root.querySelector(".loot-pill");
  const words = root.querySelector(".loot-words");
  if (!pill || !words || !root.style.getPropertyValue("--loot-max")) return;
  // (To a fraction of a pixel: a line half a pixel too wide loses its whole last piece to "…", and whole-pixel
  // numbers such as scrollWidth don't see that.)
  const wide = (e) => {
    const inner = document.createRange();
    inner.selectNodeContents(e);
    return inner.getBoundingClientRect().width > e.getBoundingClientRect().width + 0.25;
  };
  const cut = () => words.scrollWidth > words.clientWidth
    || [...words.querySelectorAll(".loot-name, .loot-text, .loot-got, .loot-also")].some((e) => e.getClientRects().length && wide(e));
  // (`fitting`: each change of size is made at once, so that what is measured next is the new size. With less motion
  // asked for, the app makes every change over a hundredth of a millisecond, and the old size was read back.)
  root.classList.add("fitting");
  if (!root.classList.contains("small")) {
    if (cut()) root.classList.add("stack");
    if (cut()) root.classList.add("tight");
    if (Number.isFinite(room) && pill.offsetHeight > room) { root.classList.remove("stack", "tight"); root.classList.add("small"); }
  }
  if (root.classList.contains("small") && cut()) root.classList.add("tight");
  if (cut()) root.classList.add("brief");
  if (cut()) root.classList.add("wrap");
  root.classList.remove("fitting");
}

/** A small square in a tier's colour with a number or a picture in it (the luck sheet, a session's finds). */
export function tierBadge(tier, inner = "") {
  const tr = TIERS[tier] || TIERS[0];
  const el = document.createElement("span");
  el.className = "loot-badge";
  el.style.setProperty("--tier", tr.colour);
  el.title = t(tr.name);
  if (inner && typeof inner === "object") el.append(inner); else el.textContent = String(inner);
  return el;
}

/**
 * A chip in a reveal's place that only says something (a shield spent, an answer too quick to roll): nothing
 * turns over. `name` and `text` are shown as given (translate them first); `top`, `left`, `right`, `maxWidth`,
 * `room` and `small` place it as reveal()'s do. `art` may be an element (a line icon). Returns a Promise resolved
 * when it has gone.
 */
export function notice(host, { art = "", name = "", text = "", colour = "#aab4c3", top = 8, left = null, right = null, maxWidth = null,
  room = Infinity, small = false, hold = 1700 } = {}) {
  const where = host || windowLayer();
  for (const old of where.querySelectorAll(":scope > .loot")) if (old.lootEnd) old.lootEnd();
  const root = document.createElement("div");
  root.className = "loot open note";
  root.setAttribute("translate", "no");
  root.setAttribute("role", "status");
  place(root, { top, left, right, maxWidth, small });
  root.style.setProperty("--tier", colour);
  root.innerHTML = `<div class="loot-pill"><div class="loot-tile"><div class="loot-face"></div></div>
    <div class="loot-words"><div class="loot-name"></div><div class="loot-text"></div></div></div>`;
  root.querySelector(".loot-face").append(picture(art || "icon/gift", 32));
  root.querySelector(".loot-name").textContent = name;
  root.querySelector(".loot-text").textContent = text;
  return new Promise((done) => {
    let over = false;
    const end = () => { if (over) return; over = true; root.remove(); done(); };
    root.lootEnd = end;
    where.append(root);
    fit(root, room);
    setTimeout(() => { root.classList.add("out"); setTimeout(end, calm() ? 0 : 200); }, hold);
  });
}

/**
 * Play the reveal of `result` (what loot.rollAnswer returned).
 *   host   the element to play in (it must be positioned: the reveal sits at its top, or fills it for a
 *          big one); null plays over the whole window
 *   opts   {art     a picture for the tile's face instead of the reward's own: a URL, a game-art path
 *                   ("icon/gem"), or an element (a canvas)
 *           title   a line over the reward's words (a fish's name); the tier's name shows either way
 *           text    the words under it, instead of the reward's own
 *           mode    "chip" (small, holds nothing up) or "show" (big); by default Epic and better are big
 *           top     where the chip sits, in pixels from the top of the host (default 8)
 *           left, right   put the chip's corner that many pixels in from that edge of the host, instead of
 *                   centring it (a card's empty corner: lootview.cornerSlot gives all of these); a big
 *                   reveal starts there and comes to the middle
 *           box     {left, top, width, height} within the host: the part a big reveal plays in and darkens,
 *                   instead of all of it (a card's place: lootview.centreSlot gives it, with `top`). The reveal is
 *                   made to fit it. A tap anywhere on the host still hurries it or puts it away
 *           maxWidth      the widest the chip may be (its words are made to fit: the XP on its own line, then
 *                   smaller letters); room: how tall it may be (taller, it becomes the one-line chip);
 *                   small: the one-line chip from the start, for where there is little room
 *           also    a few more words after the reward's own, quieter (the XP an answer earned)
 *           hold    how long it stays once landed, in ms
 *           hint    false for a big reveal without "Tap to continue" (one that goes by itself and holds nothing up)
 *           sound   false for none
 *           keys    false to leave the keyboard alone (a big reveal otherwise takes Space, Enter and Escape)}
 * Returns a Promise that resolves when the reveal has gone, with:
 *   .landed  a Promise resolved when the tier shows
 *   .skip()  hurry to the result (before it lands), or put it away (after)
 *   .close() take it off the screen now
 */
export function reveal(host, result, opts = {}) {
  const tier = Math.max(0, Math.min(TIERS.length - 1, Math.floor(Number(result && result.tier) || 0)));
  const big = opts.mode ? opts.mode === "show" : tier >= EPIC;
  const where = host || windowLayer();
  for (const old of where.querySelectorAll(":scope > .loot")) if (old.lootEnd) old.lootEnd();
  const view = rewardView(result && result.reward);
  const sound = opts.sound !== false;
  const still = calm();

  const root = document.createElement("div");
  root.className = `loot${big ? " show" : ""}`;
  root.setAttribute("translate", "no"); // (its words are translated here, with t())
  root.setAttribute("role", "status");
  // A big reveal plays in `opts.box`, a part of its host (a card's place), or in all of the host. Its chip is placed
  // from that box's corner; the caller gave its place in the host.
  const hostW = host ? host.getBoundingClientRect().width : window.innerWidth;
  const num = (v) => Math.round(Number(v) || 0);
  const area = big && opts.box ? { left: num(opts.box.left), top: num(opts.box.top), width: num(opts.box.width), height: num(opts.box.height) } : null;
  const at = !area ? opts : { ...opts, top: (opts.top ?? 8) - area.top, left: opts.left == null ? null : opts.left - area.left,
    right: opts.right == null ? null : opts.right - (hostW - area.left - area.width) };
  // (a chip never wider than where it plays: its words are fitted to that, so none run off a phone's edges; the owner,
  // 2026-11-28: "pop-ups sometimes go beyond the screen on mobile, like when crops are done")
  const roomW = Math.floor((area ? area.width : hostW) - 16);
  const maxWidth = opts.maxWidth ?? (opts.left == null && opts.right == null && roomW > 0 ? roomW : null);
  const cornered = place(root, { ...at, maxWidth, small: opts.small && !big });
  if (area) for (const [name, v] of [["bx", area.left], ["by", area.top], ["bw", area.width], ["bh", area.height]]) root.style.setProperty(`--loot-${name}`, `${v}px`);
  const chip = `<div class="loot-pill"><div class="loot-tile"><div class="loot-flip">
      <div class="loot-face loot-back"></div><div class="loot-face loot-front"></div>
    </div></div><div class="loot-words"><div class="loot-name"></div><div class="loot-text"></div></div></div>`;
  // (a big one: the box it plays in, and inside that the part its flash, rays and burst keep to)
  root.innerHTML = !big ? chip : `<div class="loot-box"><div class="loot-clip"><div class="loot-flash"></div><div class="loot-rays"></div></div>
    ${chip}
    <div class="loot-big" hidden><div class="loot-rank"></div><div class="loot-odds"></div><div class="loot-title"></div>
      <div class="loot-prize"></div><div class="loot-why"></div><div class="loot-hint"></div></div></div>`;
  const $ = (s) => root.querySelector(s);
  $(".loot-back").append(picture("fx/question", 24));
  $(".loot-front").append(picture(opts.art || view.art || "icon/gift", 32));
  const text = opts.text ?? view.text;
  const got = document.createElement("span");  // (the reward's words and the quieter ones after them: two pieces,
  got.className = "loot-got";                  // so that a line break, when one is needed, falls between them)
  got.textContent = text;
  $(".loot-text").append(got);
  if (opts.also && !big) {
    const more = document.createElement("span");
    more.className = "loot-also";
    more.textContent = opts.also;
    $(".loot-text").append(" ", more);
  }
  if (big) {
    $(".loot-title").textContent = opts.title || "";
    $(".loot-title").hidden = !opts.title;
    const prize = $(".loot-prize");
    for (const line of opts.text != null ? [opts.text] : view.lines) { const d = document.createElement("div"); d.textContent = line; prize.append(d); }
    const why = [];
    if (result && result.boss) why.push(t("Boss word beaten"));
    if (result && result.pity) why.push(t("Luck was overdue"));
    const made = luckText(result && result.parts);
    if (made) why.push(made);
    $(".loot-why").textContent = why.join(" · ");
    $(".loot-hint").textContent = opts.hint === false ? "" : t("Tap to continue"); // (none on one that goes by itself)
  }

  const paint = (i) => {
    const tr = TIERS[i];
    root.style.setProperty("--tier", tr.colour);
    root.dataset.tier = String(i);
    $(".loot-name").textContent = opts.title && !big ? opts.title : t(tr.name);
    if (big) { $(".loot-rank").textContent = t(tr.name); $(".loot-odds").textContent = i ? t("1 in {0}", tr.odds.toLocaleString()) : ""; }
  };
  const bump = () => {
    const tile = $(".loot-tile");
    tile.classList.remove("bump");
    void tile.offsetWidth;
    tile.classList.add("bump");
  };

  let ended = false;
  let landed = false;
  let landedAt = 0;
  let hurried = false;
  let wake = null;   // ends the wait in progress
  let finish;
  let hasLanded;
  const done = new Promise((r) => { finish = r; });
  done.landed = new Promise((r) => { hasLanded = r; });
  const beat = (ms) => (hurried || still || ended ? Promise.resolve() : new Promise((r) => {
    const id = setTimeout(() => { wake = null; r(); }, ms);
    wake = () => { clearTimeout(id); wake = null; r(); };
  }));
  const onKey = (e) => {
    if (!root.isConnected) { end(); return; }  // (its host was taken away under it: the keys are everyone's again)
    if (![" ", "Enter", "Escape"].includes(e.key)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) done.skip();
  };
  const end = () => {
    if (ended) return;
    ended = true;
    if (wake) wake();
    window.removeEventListener("keydown", onKey, true);
    root.remove();
    hasLanded();
    finish();
  };
  root.lootEnd = end;
  done.close = end;
  done.skip = () => {
    if (ended) return;
    if (!landed) { hurried = true; if (wake) wake(); return; }
    if (performance.now() - landedAt < TAP_GUARD_MS) return;
    if (wake) wake(); else end();
  };
  if (big) {
    root.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); done.skip(); });
    if (opts.keys !== false) window.addEventListener("keydown", onKey, true);
  }

  where.append(root);
  // Where the tile comes to rest in a big reveal, and how big it and its words can be there (lootview.js bigFit): at
  // full size a little above the middle of its box; in a short box (a card's place beside a game, on a phone) smaller
  // and higher, so that all of it shows; in one shorter still, to one side with its words beside it. Measured now,
  // with the words it will land on, while none of them show.
  const top = Math.max(0, Number(at.top ?? 8) || 0);
  const boxEl = $(".loot-box");
  let rest = { x: 0, y: top + BIG.pill / 2, rim: 0 };  // (x: how far from the box's middle)
  if (big && boxEl.offsetHeight > 0) {
    const words = $(".loot-big");
    const rim = Math.max(0, (boxEl.offsetHeight - $(".loot-clip").offsetHeight) / 2);
    root.classList.add("fitting");  // (sizes change at once while they are measured: see fit)
    paint(tier);
    words.hidden = false;
    words.style.visibility = "hidden";
    const fitted = bigFit({ height: boxEl.offsetHeight, rim, top, words: (size, left, row) => {
      root.style.setProperty("--loot-f", String(Math.round(size * 1000) / 1000));
      for (const line of BIG.drop) root.classList.toggle(`no-${line}`, left.includes(line));
      root.classList.toggle("row", !!row);
      if (row) root.style.setProperty("--loot-wx", `${bigWordsX(size, rim)}px`);
      // (beside the tile the words' block is as tall as the box: their own height is from the first line to the last)
      const lines = [...words.children].filter((e) => e.offsetHeight);
      const tall = lines.length ? lines.at(-1).offsetTop + lines.at(-1).offsetHeight - lines[0].offsetTop : 0;
      return { height: row ? tall : words.offsetHeight, wide: lines.some((e) => e.scrollWidth > e.clientWidth + 1) };
    } });
    words.hidden = true;
    words.style.visibility = "";
    root.classList.remove("fitting");
    // (side by side, the tile is on the side the reading starts from: the left, or the right in Arabic)
    const from = getComputedStyle(root).direction === "rtl" ? 1 : -1;
    const x = fitted.row ? from * Math.round(boxEl.offsetWidth / 2 - (rim + BIG.pad + BIG.side + (BIG.pill * bigScale(fitted.size)) / 2)) : 0;
    rest = { x, y: fitted.restY, rim };
    root.style.setProperty("--loot-s", String(Math.round(fitted.scale * 1000) / 1000));
    root.style.setProperty("--loot-rx", `${x}px`);
    root.style.setProperty("--loot-cy", `${fitted.restY}px`);
    root.style.setProperty("--loot-wy", `${fitted.wordsY}px`);
    root.style.setProperty("--loot-dy", `${Math.round(fitted.restY - top - BIG.pill / 2)}px`);
  }
  /** The tile leaves the chip's place for where it rests (from a corner: measured, so it lands dead on it). */
  const breakOut = () => {
    if (root.classList.contains("big")) return;
    if (cornered) {
      const pill = $(".loot-pill").getBoundingClientRect();
      const box = boxEl.getBoundingClientRect();
      root.style.setProperty("--loot-dx", `${Math.round(box.width / 2 + rest.x - (pill.left - box.left + pill.width / 2))}px`);
      root.style.setProperty("--loot-dy", `${Math.round(rest.y - (pill.top - box.top + pill.height / 2))}px`);
    }
    root.classList.add("big");
  };

  (async () => {
    paint(0);
    await beat(big ? 200 : 150);
    for (const step of climb(tier, big)) {
      if (ended) return;
      paint(step.tier);
      const out = root.classList.contains("big");
      if (step.tier > 0) { bump(); if (sound && !hurried && !still) SOUND.step(step.tier, out); }
      await beat(step.ms);
      if (step.breakout && !ended) {
        breakOut();
        if (sound && !hurried && !still) SOUND.breakout();
        await beat(BREAKOUT_MS);
      }
    }
    if (ended) return;
    if (big) breakOut();
    paint(tier);
    root.classList.add("open");
    if (!big) fit(root, opts.room);
    if (big) $(".loot-big").hidden = false;
    landed = true;
    landedAt = performance.now();
    hasLanded();
    if (sound) SOUND.land(tier, big);
    if (tier >= RARE) buzz("tick");
    const count = big ? 26 + (tier - EPIC) * 10 : [0, 6, 12][tier] || 0;
    if (big) {
      // (from where the tile rests, not where it is this instant: hurried, it is still on its way there)
      bits($(".loot-clip"), boxEl.offsetWidth / 2 + rest.x - rest.rim, rest.y - rest.rim, count, TIERS[tier].colour, 170 + tier * 22);
    } else {
      const tile = $(".loot-tile").getBoundingClientRect();
      const box = root.getBoundingClientRect();
      bits(root, tile.left - box.left + tile.width / 2, tile.top - box.top + tile.height / 2, count, TIERS[tier].colour, 56, cornered);
    }
    if (big && tier >= MYTHIC && !still) { root.classList.add("quake"); setTimeout(() => root.classList.remove("quake"), 520); }
    // It stays a while, then goes by itself; a tap (skip) ends the wait.
    hurried = false;
    await new Promise((r) => {
      const id = setTimeout(() => { wake = null; r(); }, opts.hold ?? (big ? holdFor(tier) : CHIP_HOLD_MS));
      wake = () => { clearTimeout(id); wake = null; r(); };
    });
    if (ended) return;
    root.classList.add("out");
    setTimeout(end, still ? 0 : 200);
  })();
  return done;
}
