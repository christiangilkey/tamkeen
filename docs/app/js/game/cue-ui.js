// Decision cues on screen (prototype "decision_cues"; cue.js has the rules). The owner's picks, 2026-11-30: 1C, a small
// gold ring on the thing itself (an empty plot, the bait chip, the "where to cast" chip), and 2B, only for clear gains,
// two at a time. It pulses three times and then glows still (no pulse with "reduce motion"), makes no sound, never sits
// over the cards and never pauses them. A tap opens a small box in the game's own part of the screen: two or three
// choices and "Not now". Leaving it alone keeps what the game does by itself.

import { h } from "../app.js";
import { t, uiLanguage } from "../i18n.js";
import { settle } from "./cue.js";
import { highlightOn, padChoices, padInUse } from "../gamepad.js";

const PULSE_MS = 600;  // one pulse
const PULSES = 3;
const seen = new Map(); // offer key -> when its ring first showed (performance.now())
let stillAsk = null, stillList = null; // (asked every frame: the browser's answer object kept, as daylight-ui.js calm)
const still = () => {
  try {
    if (stillAsk !== matchMedia) { stillAsk = matchMedia; stillList = matchMedia("(prefers-reduced-motion: reduce)"); }
    return !!stillList.matches;
  } catch { return false; }
};

/** How strong a ring is now, 0.55..1: three pulses from when it first showed, then steady. */
function strength(key, now) {
  if (!seen.has(key)) seen.set(key, now);
  const age = now - seen.get(key);
  if (still() || age > PULSE_MS * PULSES) return 0.85;
  return 0.55 + 0.45 * Math.abs(Math.sin((age / PULSE_MS) * Math.PI));
}

/**
 * Draw a cue ring round a thing on a game canvas, in its scene's pixels: a gold ring `r` across from its middle (x, y),
 * a dark edge so it reads on grass, water and at night, and a "!" pip at its top right.
 */
export function drawRing(ctx, x, y, r, key, now = performance.now()) {
  const a = strength(key, now);
  ctx.save();
  ctx.globalAlpha = a;
  const ring = (rr, colour) => {
    ctx.fillStyle = colour;
    const steps = Math.max(24, Math.round(rr * 7));
    for (let i = 0; i < steps; i++) {
      const ang = (i / steps) * Math.PI * 2;
      ctx.fillRect(Math.round(x + Math.cos(ang) * rr), Math.round(y + Math.sin(ang) * rr), 1, 1);
    }
  };
  ring(r + 1, "#1b1420");
  ring(r, "#ffd666");
  ring(r - 1, "#1b1420");
  // the pip: a gold square with a "!" in it
  const px = Math.round(x + r * 0.72), py = Math.round(y - r * 0.72) - 3;
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#1b1420"; ctx.fillRect(px - 3, py - 4, 7, 9);
  ctx.fillStyle = "#ffd666"; ctx.fillRect(px - 2, py - 3, 5, 7);
  ctx.fillStyle = "#1b1420"; ctx.fillRect(px, py - 2, 1, 3); ctx.fillRect(px, py + 2, 1, 1);
  ctx.restore();
}

/** Names joined as the app's language joins them: "beans, basil and corn", "فاصوليا وريحان وذرة", "豆、罗勒和玉米". */
export function listOf(names) {
  const ui = { en: "en-GB", tl: "fil", pt: "pt-BR" }[uiLanguage()] || uiLanguage();
  try { return new Intl.ListFormat(ui, { type: "conjunction" }).format(names); } catch { return names.join(", "); }
}

/** A ring on an element (a chip): the "cue" class pulses it three times and leaves it glowing (app.css .cue). */
export function markCue(el, offer) {
  if (!el) return;
  const on = !!offer;
  if (el.classList.contains("cue") === on && (!on || el.dataset.cue === offer.key)) return;
  el.classList.toggle("cue", on);
  if (on) { el.dataset.cue = offer.key; el.classList.remove("cue-pulse"); void el.offsetWidth; el.classList.add("cue-pulse"); }
  else delete el.dataset.cue;
}

/** The part of `host` not under the docked cards (.rp-dock): {left, top, right, bottom}. */
function openPart(host) {
  const r = host.getBoundingClientRect();
  let box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  const dock = document.querySelector(".rp-dock");
  const d = dock && dock.getBoundingClientRect();
  if (d && d.width && d.height && d.left < box.right && d.right > box.left && d.top < box.bottom && d.bottom > box.top) {
    const strips = [
      { ...box, bottom: d.top }, { ...box, top: d.bottom }, { ...box, right: d.left }, { ...box, left: d.right },
    ].filter((s) => s.right - s.left > 120 && s.bottom - s.top > 90);
    if (strips.length) box = strips.sort((a, b) => (b.right - b.left) * (b.bottom - b.top) - (a.right - a.left) * (a.bottom - a.top))[0];
  }
  return box;
}

let current = null;
let openKey = "";      // the offer whose box is open
/**
 * The small choice box, in the game's part of the screen (`host`, less any of it under the cards), at its bottom:
 * a title, a line on what it is about, two or three choices ({label, sub, run}) and "Not now". `key`: the offer's (it
 * doesn't ring again once answered, cue.settle). Nothing waits on it: the cards go on, and the game with them.
 * Returns close().
 */
export function openCueBox({ host, key = "", title, text = "", options = [], art = null }) {
  if (current) current();
  const part = openPart(host);
  const box = h(`<div class="cue-box game-sheet" role="dialog" aria-modal="false">
    <div class="cue-head"><span class="cue-art"></span><b class="cue-title"></b><button type="button" class="cue-later"></button></div>
    <p class="cue-text"></p>
    <div class="cue-options"></div>
  </div>`);
  box.querySelector(".cue-title").textContent = title;
  if (art) box.querySelector(".cue-art").append(art); else box.querySelector(".cue-art").remove();
  const p = box.querySelector(".cue-text");
  if (text) p.textContent = text; else p.remove();
  box.querySelector(".cue-later").textContent = t("Not now");
  const close = () => {
    if (current !== close) return;
    current = null;
    openKey = "";
    box.remove();
    document.removeEventListener("keydown", onKey, true);
    document.removeEventListener("pointerdown", onAway, true);
  };
  options.forEach((o) => {
    const b = h(`<button type="button" class="cue-option"><span class="cue-label"><b></b><small></small></span></button>`); // (no number keys: 1-4 are the cards')
    b.querySelector("b").textContent = o.label;
    if (o.sub) b.querySelector("small").textContent = o.sub; else b.querySelector("small").remove();
    if (o.on) b.classList.add("on");
    b.onclick = () => { settle(key); close(); o.run(); };
    box.querySelector(".cue-options").append(b);
  });
  box.querySelector(".cue-later").onclick = () => { settle(key); close(); };
  const onKey = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } };
  const onAway = (e) => { if (!box.contains(e.target)) close(); }; // (a tap anywhere else: as it was, the ring stays)
  document.body.append(box);
  // (as wide as the game's part allows, up to 420px; never taller than it: the line on what it is about goes first, then
  // it scrolls inside, so it never reaches over the cards)
  const room = part.bottom - part.top - 16;
  const w = Math.max(220, Math.min(420, part.right - part.left - 16));
  box.style.width = `${w}px`;
  box.style.maxHeight = `${Math.max(120, room)}px`;
  if (box.scrollHeight > box.clientHeight + 1 && box.querySelector(".cue-text")) box.querySelector(".cue-text").remove();
  box.style.left = `${Math.round(part.left + (part.right - part.left - w) / 2)}px`;
  box.style.top = `${Math.round(Math.max(part.top + 8, part.bottom - 8 - box.offsetHeight))}px`;
  document.addEventListener("keydown", onKey, true);
  setTimeout(() => document.addEventListener("pointerdown", onAway, true), 0);
  current = close;
  openKey = key;
  // (opened with a controller: the highlight starts on the choice in use, so A keeps it and the D-pad moves on)
  if (padInUse()) highlightOn(box.querySelector(".cue-option.on") || box.querySelector(".cue-option"));
  return close;
}

// ----- a controller (gamepad.js padChoices): Y opens the first ring's box, Y again the next one's, and after the last
// one Y puts the box away. Where a screen has Y for itself (a card's back plays the sentence) that comes first. -----
const rings = new Map(); // a game's part of the screen -> its rings now: [{key, open}]
/** The rings `host` shows now, the best first, each with what opens its box as a tap on it would. */
export function ringsFor(host, list) {
  // (a screen closed is let go here, not only when a controller asks: the map held every closed farm and pond, whole,
  // for the rest of the session)
  for (const h of rings.keys()) if (h !== host && !h.isConnected) rings.delete(h);
  if (!host) return;
  if (list && list.length) rings.set(host, list); else rings.delete(host);
}
function liveRings() {
  const out = [];
  for (const [host, list] of rings) {
    if (!host.isConnected) rings.delete(host);
    else if (host.getClientRects().length) out.push(...list);
  }
  return out;
}
padChoices({
  can: () => liveRings().length > 0,
  run: () => {
    const list = liveRings();
    const i = current ? list.findIndex((r) => r.key === openKey) : -1;
    if (current && i === list.length - 1) { current(); return; }
    list[i + 1].open();
  },
});
