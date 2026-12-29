// What an answer found, said quietly (prototype calm_finds; the owner, 2026-12-29: the pop-ups while answering cards "don't
// really fit our new style at all" and are "kind of intrusive and they block things ... They should be smaller, maybe
// somewhere else"; of the choices "Let's go with your picks", A). Nothing here is ever over the card, a button, the fight
// or a warning; nothing takes a tap or holds up the next card. The rolls and what they pay are loot.js, unchanged.
//
//   Common, Uncommon  the thing slips into a pouch, with its number and the XP beside it; no box, no words
//   Rare, Epic        a small plate: the thing, its name, its rarity in words and by the plate's rim: about two seconds
//   Legendary up      the same plate with a gold rim and a soft glint; its big moment is in the list at the end
//   a note            "5 in a row!", a streak shield used, too fast to roll: a line in the same place, no box
// One at a time. A small one gives way to whatever comes next; at most three plates wait, the rest are in the list only.
//
// Everything found is kept (haul.js) and shown at the end (foundlist.js), also where there is no place for it meanwhile:
// the plain reviewer's Calm setting has no line over the card, so there the list is all.
//
// Where: in a battle the lower rail of the picture's frame and the bare stone under it, there with a card open and without
// (stonelook.js gives the numbers; nothing is measured on the page). In the plain reviewer the line over the card, where
// "Best today" stands (its words come back after), in that screen's own plain look.

import { h } from "../app.js";
import { t } from "../i18n.js";
import { LEGENDARY, RARE, TIERS } from "./loot.js";
import { rewardView } from "./lootview.js";
import { findArt, findPic, plateOf } from "./findpics.js";
import { PLATE_MS, SMALL_MS, keep, lined, showFor } from "./haul.js";

/** The tiers' colours on a dark ground, from the game's 68. */
export const INK = ["#c7dcd0", "#91db69", "#4d9be6", "#a884f3", "#f9c22b", "#f68181", "#30e1b9", "#8fd3ff", "#eaaded", "#ffffff"];
/** The same on the plain screens' blue and teal. */
export const PLAIN_INK = ["#ffffff", "#cddf6c", "#8fd3ff", "#eaaded", "#f9c22b", "#fdcbb0", "#8ff8e2", "#ffffff", "#eaaded", "#ffffff"];
/** The same on the plate's papyrus. */
const ON_PAPER = ["#45293f", "#165a4c", "#484a77", "#6b3e75", "#9e4539", "#831c5d", "#0b5e65", "#323353", "#6b3e75", "#2e222f"];

const STYLE = `
.cf { position: absolute; z-index: 5; box-sizing: border-box; pointer-events: none; display: grid; place-items: center; overflow: hidden; line-height: 1.1; color: #fff; }
.cf * { pointer-events: none; transition: none !important; /* (with less movement every change is a very short transition: a size measured at once would be the old one) */ } .cf img { image-rendering: pixelated; flex: none; }
.cf-line { position: relative; display: flex; align-items: center; justify-content: center; gap: 6px; max-width: 100%; box-sizing: border-box; white-space: nowrap; }
.cf-n { font-size: 16px; font-weight: 700; } .cf-xp { font-size: 12px; font-weight: 600; color: #c7dcd0; }
.cf-words { min-width: 0; }
.cf-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.live-wrap.stone .cf { left: var(--pic-x); width: var(--pic-w); height: calc(12 * var(--st)); top: min(calc(var(--frame-y) + var(--frame-h) - 5 * var(--st)), calc(100% - 12 * var(--st))); font-family: var(--fun-font); }
.live-wrap.stone.rt-on .cf:not(.big) { width: calc(var(--pic-w) - 192px); } html:not([dir="rtl"]) .live-wrap.stone.rt-on .cf:not(.big) { left: calc(var(--pic-x) + 192px); }
.live-wrap.stone:has(.lb-end:not([hidden])) .cf { display: none; }
.live-wrap.stone .cf img { width: 32px; height: 32px; }
.live-wrap.stone .cf :is(.cf-n, .cf-xp, .cf-words.bare) { text-shadow: 2px 0 #2e222f, -2px 0 #2e222f, 0 2px #2e222f, 0 -2px #2e222f, 2px 2px #2e222f, -2px 2px #2e222f, 2px -2px #2e222f, -2px -2px #2e222f; }
.cf-pouch { position: relative; z-index: 1; flex: none; width: 24px; height: 28px; background: url("${findArt("pouch_small")}") 0 0 / 96px 28px no-repeat; image-rendering: pixelated; }
.live-wrap.stone .cf-plate { width: max-content; height: 36px; padding: 0 18px 0 12px; gap: 4px; color: #2e222f; isolation: isolate; }
[dir="rtl"] .live-wrap.stone .cf-plate { padding: 0 12px 0 18px; }
/* (the plain plate's rim is as dark as the stone: light falls on it) */
.live-wrap.stone .cf-plate.low::before { filter: drop-shadow(0 -2px 0 #ab947a) drop-shadow(0 2px 0 #966c6c); }
.live-wrap.stone .cf-plate::before { content: ""; position: absolute; z-index: -1; inset: 0; border: 18px solid transparent; border-width: 18px 16px 18px 18px; border-image: var(--cf-plate) 9 8 9 9 fill / 18px 16px 18px 18px repeat stretch; /* (its left piece takes the one column with the notch: it is there once) */ image-rendering: pixelated; }
.live-wrap.stone .cf-plate .cf-words { overflow: hidden; font-size: 14px; font-weight: 700; } .cf-plate .cf-words b { margin-inline-start: 8px; font-weight: 700; }
.cf-glint { position: absolute; width: 32px; height: 32px; background: url("${findArt("sparkle_legendary")}") 0 0 / 128px 32px no-repeat; image-rendering: pixelated; opacity: 0; animation: cf-glint .6s steps(1) var(--at) 1; }
@keyframes cf-glint { 0% { opacity: 1; background-position-x: 0; } 25% { opacity: 1; background-position-x: -32px; } 50% { opacity: 1; background-position-x: -64px; } 75% { opacity: 1; background-position-x: -96px; } 100% { opacity: 0; } }
.cf.plain { inset: 0; overflow: visible; font-family: var(--ui-font); }
.cf.plain img, .cf.plain :is(canvas, .farm-ico) { width: 32px; height: 32px; }
.cf.plain .cf-line { justify-content: center; } .cf.plain .cf-n { font-size: 14px; }
.cf.plain .cf-words { display: grid; font-size: 14px; font-weight: 600; } .cf.plain .cf-words b { margin: 0; font-size: 12px; font-weight: 700; }
.cf-in { position: relative !important; } .cf-in > :not(.cf) { visibility: hidden !important; }
`;
function addStyle() {
  if (!document.getElementById("cf-style")) document.head.append(Object.assign(document.createElement("style"), { id: "cf-style", textContent: STYLE }));
}
export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Which list a reviewer's or a game's finds go to (haul.js). */
export const placeKey = (el) => (el.closest(".fish-wrap") ? "pond" : el.closest(".farm-wrap") ? "farm" : el.closest(".live-wrap") ? "battle" : "vocab");

const tellers = new WeakMap(); // (a fight opens a new reviewer for every card: what they find goes through the fight's one)
/** The teller for `el`: a reviewer (.rv, docked or not), or a game's screen. */
export function calmFinds(el) {
  const wrap = el.closest(".live-wrap") || el;
  if (!tellers.has(wrap)) tellers.set(wrap, newTeller(wrap, placeKey(el)));
  return tellers.get(wrap);
}

function newTeller(wrap, place) {
  addStyle();
  const stone = wrap.classList.contains("stone");
  const spoken = h(`<div class="cf-sr" role="status" aria-live="polite" translate="no"></div>`); // (only what is worth it: one after every card would talk over the words)
  wrap.append(spoken);
  let queue = [], now = null;

  /** Where it goes: the battle itself, or the middle of the line over the card; null when there is no such line. */
  function home() {
    if (stone) return wrap;
    const mid = wrap.querySelector(".rv-speedline:not([hidden]) .rv-mid");
    return mid && mid.getClientRects().length ? mid : null;
  }
  const picture = (x) => { if (x.make) return x.make(); const i = h(`<img alt="" draggable="false">`); i.src = findPic(x.art, stone ? 16 : 32); return i; };
  // (begun once it is on the page: Chrome keeps the first frame for good when an animation starts on an element not yet in it)
  const move = (el, frames, ms, steps, more = {}) => { if (!still() && el.animate) queueMicrotask(() => el.animate(frames, { duration: ms, easing: `steps(${steps})`, fill: "backwards", ...more })); };
  const span = (cls, text) => { const s = document.createElement("span"); s.className = cls; s.textContent = text; return s; };

  function small(x) {
    const line = h(`<div class="cf-line"></div>`), img = picture(x);
    line.append(img);
    if (x.note) { const w = span("cf-words bare", x.text); w.dir = "auto"; line.append(w); if (x.sub) { const s = span("cf-xp", x.sub); s.dir = "auto"; line.append(s); } }
    else {
      const pouch = stone && x.n ? h(`<i class="cf-pouch"></i>`) : null, n = span("cf-n", x.n), xp = span("cf-xp", x.xp);
      n.dir = "ltr"; n.style.color = (stone ? INK : PLAIN_INK)[x.tier];
      if (pouch) {
        line.append(pouch);
        if (!still()) { // (beside it, then behind it, and it swallows; all in the strip's own height)
          const far = document.documentElement.dir === "rtl" ? -34 : 34; // (17 art pixels)
          img.style.visibility = "hidden";
          move(img, [{ visibility: "visible", transform: "none" }, { visibility: "visible", transform: "none", offset: 0.55, easing: "steps(17)" }, { visibility: "visible", transform: `translate(${far}px, 0)` }], 420, 12, { easing: "linear" });
          move(pouch, [{ backgroundPositionX: "-24px" }, { backgroundPositionX: "-24px" }], 420, 1);
          move(pouch, [{ backgroundPositionX: "-48px" }, { backgroundPositionX: "-48px" }], 120, 1, { delay: 420, fill: "none" });
        }
      }
      line.append(...(x.n ? [n] : []), ...(x.xp ? [xp] : []));
      for (const e of [n, xp]) move(e, [{ transform: "translateY(6px)", opacity: 0 }, { transform: "none", opacity: 1 }], 120, 3, { delay: pouch ? 420 : 0 });
    }
    return line;
  }
  function plate(x) {
    const line = h(`<div class="cf-line cf-plate"><div class="cf-words" dir="auto"></div></div>`), w = line.firstChild;
    line.prepend(picture(x));
    const rank = document.createElement("b"), name = document.createElement("span");
    rank.textContent = x.note ? x.sub || "" : [t(TIERS[x.tier].name), x.sub].filter(Boolean).join(" · ");
    name.textContent = x.text;
    if (stone) { w.append(name, ...(rank.textContent ? [rank] : [])); if (!x.note) rank.style.color = ON_PAPER[x.tier]; line.classList.toggle("low", !!x.note || x.tier < RARE); line.style.setProperty("--cf-plate", `url("${plateOf(x.note ? 0 : x.tier)}")`); }
    else { w.append(...(rank.textContent ? [rank] : []), name); rank.style.color = x.note ? "" : PLAIN_INK[x.tier]; }
    if (stone && x.tier >= LEGENDARY && !still()) for (const [l, tp, at] of [["calc(100% - 18px)", "-12px", 0.3], ["-14px", "14px", 0.8], ["calc(100% - 18px)", "14px", 1.3]]) { const g = h(`<i class="cf-glint"></i>`); g.style.cssText = `left:${l};top:${tp};--at:${at}s`; line.append(g); }
    move(line, [{ transform: "translateY(12px)", opacity: 0 }, { transform: "none", opacity: 1 }], 180, 5);
    return line;
  }
  /** The words smaller until all of them are in the strip: never cut. */
  function fit(el, x) {
    const line = el.firstChild, w = line.querySelector(".cf-words");
    if (!w || x.n) { // (beside a task's tablet a long word for XP has no room: smaller, then left out; the number of the find stays)
      const xp = line.querySelector(".cf-xp"), wide = () => line.scrollWidth > line.clientWidth + 1 || line.scrollWidth > el.clientWidth;
      for (let s = 11; xp && wide() && s >= 9; s--) xp.style.fontSize = `${s}px`;
      if (xp && wide()) xp.remove();
      return;
    }
    const over = () => line.scrollWidth > line.clientWidth + 1 || w.scrollWidth > w.clientWidth + 1 || line.offsetWidth > el.clientWidth;
    for (let s = 13; over() && s >= 7; s--) { w.style.fontSize = `${s}px`; if (s < 11) w.style.fontFamily = "var(--ui-font)"; for (const b of w.querySelectorAll("b")) b.style.fontSize = "1em"; }
  }
  function next() {
    if (now || !queue.length) return;
    const x = queue.shift(), at = home();
    if (!at) { queue = []; return; }
    const el = h(`<div class="cf${stone ? "" : " plain"}${x.plate ? " big" : ""}" aria-hidden="true" translate="no"></div>`);
    el.append(x.plate ? plate(x) : small(x));
    at.append(el);
    if (!stone) at.classList.add("cf-in");
    if (stone && x.plate) wrap.classList.add("cf-up"); // (the task's tablet makes room meanwhile: railtask.js)
    fit(el, x);
    if (x.plate) spoken.textContent = [x.text, x.note ? x.sub : t(TIERS[x.tier].name)].filter(Boolean).join(". ");
    const mine = now = { x, end: 0, gone() { clearTimeout(mine.end); el.remove(); at.classList.remove("cf-in"); wrap.classList.remove("cf-up"); if (now === mine) now = null; next(); } };
    mine.end = setTimeout(mine.gone, x.ms || showFor(x.tier));
  }
  function show(x) {
    queue = lined(queue, x);
    if (now && !now.x.plate && !(x.after && now.x.after === x.after)) now.gone(); else next();
  }
  let turn = 0;
  return {
    /** An answer: what `lucky` (loot.js rollAnswer) found, its XP, and `notes` [{art, text, sub, plate, list}] about it. */
    find(lucky, xp, notes = []) {
      const rolled = lucky && lucky.rolled, v = rolled ? rewardView(lucky.reward) : null, tier = rolled ? lucky.tier : 0, after = ++turn;
      if (rolled) keep(place, { tier, grants: ((lucky.reward && lucky.reward.grants) || []).map((g) => ({ ...g })) });
      for (const n of notes) if (n.list) keep(place, { note: true, art: n.art, text: n.text, sub: n.sub || "" });
      const g = rolled && lucky.reward && lucky.reward.grants[0];
      if (rolled || (xp && !notes.length)) show({ tier, after, plate: tier >= RARE, art: (v && v.art) || "icon/xp", text: v ? v.lines.join(" · ") : "", n: g ? `+${(g.n || 1).toLocaleString()}` : "", xp: xp ? t("+{0} XP", xp) : "" });
      for (const n of notes) show({ note: true, tier: 0, after, ms: n.plate ? PLATE_MS : SMALL_MS, ...n });
    },
    /** A catch or a crop: `make()` gives its picture, 32 x 32; `sub` a line for the list, `news` a word or two of it for now. */
    got({ tier, name, sub = "", news = "", make }) {
      keep(place, { tier, name, sub, make });
      show({ tier, after: ++turn, plate: true, ms: showFor(Math.max(RARE, tier)), text: name, sub: news, make });
    },
    place,
  };
}
