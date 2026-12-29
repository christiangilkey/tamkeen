// What an answer found, said quietly (prototype calm_finds; the owner, 2026-12-29: the pop-ups while answering cards "don't
// really fit our new style at all" and are "kind of intrusive and they block things ... They should be smaller, maybe
// somewhere else"). Nothing here is ever over the card, a button, the fight or a warning; nothing takes a tap or holds up
// the next card. The rolls and what they pay are loot.js, unchanged.
//
//   Common, Uncommon  the thing drops into a pouch, with its number and the XP beside it; no box, no words: about a second
//   Rare, Epic        a small plate: the thing, its rarity in words and colour, its name: about two seconds
//   Legendary up      the same plate with a gold edge and a few sparks
// One at a time, the next one after it; a small one that comes while another small one shows adds itself to it.
//
// Where: in a battle on the lower rail of the picture's frame and the bare stone under it, a band that is there with a card
// open and without one (placeOf). In the plain reviewer in the line over the card, where "Best today" stands (its words come
// back after). A first working sketch for the owner's pick: fishing, the farm and the list at the end are not done.

import { h } from "../app.js";
import { t } from "../i18n.js";
import { LEGENDARY, RARE, TIERS } from "./loot.js";
import { rewardView } from "./lootview.js";

const ART = new URL("../../game-art/", import.meta.url).href;
export const SMALL_MS = 1200, PLATE_MS = 2000, GOLD_MS = 2600;
/** How long a find of this tier shows. */
export const showFor = (tier) => (tier >= LEGENDARY ? GOLD_MS : tier >= RARE ? PLATE_MS : SMALL_MS);
/** `plates` false: the owner's choice B, never a plate: everything drops into the pouch and is told at the end. */
export const LOOK = { plates: true };
/** The tiers' colours, from the game's 68. */
export const INK = ["#c7dcd0", "#91db69", "#4d9be6", "#a884f3", "#f9c22b", "#f68181", "#30e1b9", "#8fd3ff", "#eaaded", "#ffffff"];

// the pouch, a letter a pixel: its open mouth behind the thing, its front before it (drawn for this; not yet by the artist)
const COLOURS = { o: "#2e222f", d: "#45293f", l: "#e6904e", m: "#cd683d", s: "#9e4539", y: "#f9c22b", g: "#fbb954" };
const BACK = ["....oooooooooo....", "...oddddddddddo...", "..oddddddddddddo.."];
const FRONT = ["..olllllllllmmso..", "...ommmmmmmmsso...", "...ogyyyyyyyygo...", "...ollmmmmmmsso...", "..ollmmmmmmmmsso..", ".ollmmmmmmmmmmsso.", ".olmmmmmmmmmmssso.", ".olmmmmmmmmmmssso.", ".ommmmmmmmmmsssso.", "..osmmmmmmssssso..", "...osssssssssso...", "....oooooooooo...."];
const SPARK = ["..w..", "..y..", "wywyw", "..y..", "..w.."];
const GOLD = ["...ooooooo...", "..owwwwwwyo..", ".owyyyyyyygo.", "owyeeeeeeeygo", "owyeffffffego", "owyeffffffego", "owyeffffffego", "owyeffffffego", "owyeffffffego", "oyyeeeeeeeego", ".oygggggggno.", "..ognnnnnno..", "...ooooooo..."];
const made = new Map();
function pic(rows, colours = COLOURS) {
  if (!made.has(rows)) {
    const c = Object.assign(document.createElement("canvas"), { width: rows[0].length, height: rows.length }), g = c.getContext("2d");
    rows.forEach((r, y) => [...r].forEach((q, x) => { if (colours[q]) { g.fillStyle = colours[q]; g.fillRect(x, y, 1, 1); } }));
    made.set(rows, c.toDataURL());
  }
  return made.get(rows);
}

const STYLE = `
.cf { clip-path: inset(-24px -8px 0 -8px); position: absolute; z-index: 8; pointer-events: none; display: grid; place-items: center; font-family: var(--fun-font); color: #fff; image-rendering: pixelated; line-height: 1.1; }
.cf * { pointer-events: none; }
.cf-line { display: flex; align-items: center; gap: 6px; max-width: 100%; box-sizing: border-box; white-space: nowrap; }
.cf-pouch { position: relative; width: 36px; height: 30px; flex: none; }
.cf-pouch > * { position: absolute; left: 0; width: 36px; background-size: 100% 100%; }
.cf-back { top: 0; height: 6px; } .cf-front { top: 6px; height: 24px; }
.cf-pouch > img { left: 2px; top: -8px; width: 32px; height: 32px; }
.cf-n { font-size: 16px; font-weight: 700; } .cf-xp { font-size: 12px; font-weight: 600; color: #c7dcd0; }
.cf-n, .cf-xp { text-shadow: 2px 0 #2e222f, -2px 0 #2e222f, 0 2px #2e222f, 0 -2px #2e222f, 2px 2px #2e222f, -2px 2px #2e222f, 2px -2px #2e222f, -2px -2px #2e222f; }
.cf-plate { position: relative; gap: 8px; height: 36px; padding-inline: 2px 6px; border: 4px solid transparent; border-image: var(--sp-tablet-raised-near) 4 fill / 8px stretch; }
.cf-plate > img { flex: none; width: 32px; height: 32px; }
.cf-words { min-width: 0; display: grid; } .cf-words b { font-size: 12px; font-weight: 700; } .cf-words span { font-size: 14px; font-weight: 600; }
.cf-words.tight span { font-size: 12px; } .cf-words.tighter span { font-size: 12px; font-family: var(--ui-font); white-space: normal; line-height: 1; }
.cf-plate.gold { border-image-source: var(--cf-gold); }
.cf-spark { position: absolute; width: 10px; height: 10px; background-size: 100% 100%; opacity: 0; animation: cf-spark .7s steps(1) var(--at) 2; }
@keyframes cf-spark { 0% { opacity: 1; } 45% { opacity: 0; } }
.cf.plain { font-family: var(--ui-font); }
.cf.plain :is(.cf-n, .cf-xp) { text-shadow: none; } .cf.plain .cf-n { font-size: 14px; } .cf.plain .cf-line > img.cf-tiny { width: 16px; height: 16px; }
.cf.plain .cf-plate { height: 32px; border: 0; border-image: none; padding: 0; }
.cf.plain .cf-plate.gold { padding-inline: 2px 10px; background: #2a1d00; box-shadow: inset 0 0 0 1px var(--gold); border-radius: 10px; }
.cf.plain .cf-spark { display: none; }
.rv-speedline.cf-says .rv-mid > * { visibility: hidden !important; }
`;
function addStyle() {
  if (document.getElementById("cf-style")) return;
  document.head.append(Object.assign(document.createElement("style"), { id: "cf-style", textContent: STYLE }));
}
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The band of `wrap` (.live-wrap.stone) nothing lies on: from the picture's lower edge to the first row under it. */
function placeOf(wrap) {
  const arena = wrap.querySelector(".lb-arena"), w = wrap.getBoundingClientRect();
  if (!arena) return null;
  const a = arena.getBoundingClientRect();
  const tops = [...wrap.querySelectorAll(".rp-dock .rv-top, .lb-side .adv-jump.bar, .lb-aimtog, .lbq-turn")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.top >= a.bottom && r.left < a.right).map((r) => r.top);
  const top = a.bottom - w.top, foot = (tops.length ? Math.min(...tops) : a.bottom + 36) - w.top;
  return { left: a.left - w.left, width: a.width, top, height: foot - top };
}

/** For the reviewer `rv` (.rv, docked or not). */
export function calmFinds(rv) {
  addStyle();
  const wrap = rv.closest(".live-wrap.stone"), host = wrap || rv;
  let queue = [], now = null;

  /** `el` in its place, for as long as it shows (a card opening or closing moves the picture's edge). */
  function lay(el) {
    let p = null;
    if (wrap) p = placeOf(wrap);
    else {
      const line = rv.querySelector(".rv-speedline"), mid = line && line.querySelector(".rv-mid"), all = rv.getBoundingClientRect();
      if (mid && !line.hidden) { const r = mid.getBoundingClientRect(), l = line.getBoundingClientRect(); p = { left: r.left - all.left, width: r.width, top: l.top - all.top, height: l.height }; line.classList.add("cf-says"); }
    }
    if (!p) { el.hidden = true; return; }
    el.hidden = false;
    for (const [k, v] of Object.entries(p)) el.style[k] = `${Math.round(v)}px`;
  }
  const image = (art, cls = "") => { const i = h(`<img alt="">`); i.src = `${ART}${art}.png`; if (cls) i.className = cls; return i; };
  // (begun once it is on the page: Chrome keeps the first frame for good when an animation starts on an element not yet in it)
  const move = (el, frames, ms, steps, more = {}) => { if (!still() && el.animate) queueMicrotask(() => el.animate(frames, { duration: ms, easing: `steps(${steps})`, fill: "backwards", ...more })); };

  function small(x) {
    const line = h(`<div class="cf-line"></div>`);
    if (wrap) {
      const pouch = h(`<div class="cf-pouch"><i class="cf-back"></i><i class="cf-front"></i></div>`), img = image(x.art);
      pouch.querySelector(".cf-back").style.backgroundImage = `url("${pic(BACK)}")`;
      pouch.querySelector(".cf-front").style.backgroundImage = `url("${pic(FRONT)}")`;
      pouch.querySelector(".cf-front").before(img);
      line.append(pouch);
      move(pouch, [{ transform: "translateY(16px)", opacity: 0 }, { transform: "none", opacity: 1 }], 140, 4);
      // from the card's upper edge up into the pouch: up, over and in, in whole pixels (seen only from the row above the card on: .cf is cut off there)
      if (!still()) img.style.opacity = "0"; // (gone into the pouch when it has landed)
      move(img, [{ transform: "translateY(44px)", opacity: 1 }, { transform: "translateY(-6px)", opacity: 1, offset: 0.55 }, { transform: "translateY(-6px)", opacity: 1, offset: 0.7 }, { transform: "translateY(12px)", opacity: 1 }], 480, 14, { delay: 60 });
    } else line.append(image(x.art, "cf-tiny"));
    const n = h(`<span class="cf-n" dir="ltr" translate="no"></span>`), xp = h(`<span class="cf-xp" translate="no"></span>`);
    n.textContent = x.n; xp.textContent = x.xp;
    n.style.color = INK[x.tier];
    line.append(...(x.n ? [n] : []), ...(x.xp ? [xp] : []));
    for (const e of [n, xp]) move(e, [{ transform: "translateY(6px)", opacity: 0 }, { transform: "none", opacity: 1 }], 120, 3, { delay: wrap ? 420 : 0 });
    return line;
  }
  function plate(x) {
    const line = h(`<div class="cf-line cf-plate"><div class="cf-words" dir="auto"><b></b><span></span></div></div>`);
    line.prepend(image(x.art));
    const b = line.querySelector("b"), s = line.querySelector("span");
    b.textContent = t(TIERS[x.tier].name); b.style.color = INK[x.tier];
    s.textContent = x.text;
    if (x.tier >= LEGENDARY) {
      line.classList.add("gold");
      line.style.setProperty("--cf-gold", `url("${pic(GOLD, { o: "#2e222f", w: "#fbff86", y: "#f9c22b", g: "#f79617", n: "#cd683d", e: "#2e222f", f: "#3e3546" })}")`);
      if (!still()) for (const [l, tp, at] of [["6%", "-6px", 0.1], ["94%", "2px", 0.3], ["70%", "-6px", 0.5], ["28%", "32px", 0.6]]) { const k = h(`<i class="cf-spark"></i>`); k.style.cssText = `left:${l};top:${tp};--at:${at}s;background-image:url("${pic(SPARK, { w: "#fbff86", y: "#ffffff" })}")`; line.append(k); }
    }
    move(line, [{ transform: "translateY(12px)", opacity: 0 }, { transform: "none", opacity: 1 }], 180, 5);
    return line;
  }
  function next() {
    if (now || !queue.length) return;
    const x = queue.shift(), big = LOOK.plates && x.tier >= RARE;
    const el = h(`<div class="cf${wrap ? "" : " plain"}"></div>`);
    if (big) { el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); } else el.setAttribute("aria-hidden", "true"); // (read out from Rare up: one after every card would talk over the words)
    host.append(el);
    lay(el);
    el.append(big ? plate(x) : small(x));
    if (big) { const w = el.querySelector(".cf-words"), line = el.firstChild; for (const c of ["tight", "tighter"]) if (line.scrollWidth > el.clientWidth) w.classList.add(c); }
    const keep = setInterval(() => (el.isConnected ? lay(el) : clearInterval(keep)), 50);
    now = { x, el, end: 0 };
    const mine = now;
    now.gone = () => { clearInterval(keep); el.remove(); const l = rv.querySelector(".cf-says"); if (l) l.classList.remove("cf-says"); if (now === mine) now = null; next(); };
    now.end = setTimeout(mine.gone, showFor(x.tier));
  }
  return {
    /** What `lucky` (loot.js rollAnswer) found, and the XP of the answer. */
    find(lucky, xp) {
      const rolled = lucky && lucky.rolled, v = rolled ? rewardView(lucky.reward) : null, tier = rolled ? lucky.tier : 0;
      if (!rolled && !xp) return;
      const g = rolled && lucky.reward && lucky.reward.grants[0];
      const x = { tier, art: v && v.art ? v.art : "icon/xp", text: v ? v.text : "", n: g ? `+${(g.n || 1).toLocaleString()}` : "", xp: xp ? t("+{0} XP", xp) : "" };
      queue = queue.filter((q) => q.tier >= RARE); // (small ones never pile up: the newest is the one shown)
      queue.push(x);
      if (now && now.x.tier < RARE) { clearTimeout(now.end); now.gone(); } else next();
    },
    stop() { queue = []; if (now) { clearTimeout(now.end); now.gone(); } },
  };
}
