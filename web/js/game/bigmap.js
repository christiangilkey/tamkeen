// The map in the corner of a fight, tapped (prototype map_tap; the owner, 2026-12-29: "You should also be able to tap the
// map on the top right to minimize it or make it bigger"). A tap on it lays it big over the fight, in whole pixels: the
// very same picture (livebattle-ui.js paintMini), so it shows nothing the small one doesn't. It is no window: the world
// goes on under it and a tap goes through it to what lies there, putting it back on its way (Chris's freeze in El Testigo's
// fight, 2026-12-30: the small map lay over the stone, and every tap on it opened or shut the big one, a second's wait each
// time). In a boss's room there is none, and it gives way, see-through, where the creature, a foe
// or a thing to use stands under it (mapUnder), and while a card is up. In any other fight it can be tapped (Chris, 2026-12-30: "the map I can't
// click on"). "Tap to close" puts the big one back too; "Hide map" under it leaves only an icon in the corner, remembered on this device. Nothing lies on
// the small map itself (the owner, the same day: "the mini map shouldn't have a minus button on it").
// While a card is up and the fight's picture is low, the small map steps aside by itself: it stood over the boss there.

import { h } from "../app.js";
import { t } from "../i18n.js";
import { sfx } from "./game.js";
import { askLess } from "./askless.js";

const KEY = "tamkeenMapFolded";
/** ms after opening or closing in which a second tap does nothing: a double tap opens it once. */
export const TWICE = 300;
/** Lower than this (screen px), a card open: no room for the map beside a boss and its warnings. */
export const LOW = 300;
/** The largest whole number of device pixels to one of the picture's that fits the room, given back in screen px. */
export function mapScale(w, h, roomW, roomH, dpr = 1) { return Math.max(1, Math.floor(Math.min((roomW * dpr) / w, (roomH * dpr) / h))) / dpr; }

/** Whether something at {x, y} (its feet, world px) is under the small map: `box` its place in the picture, in shares of it
 *  {x0, y0, x1, y1}; `view` {x, y, w, h}; `more` px of slack, so that it doesn't flicker as one walks along its edge. */
export const mapUnder = (q, box, view, more = 0) => { const l = view.x + box.x0 * view.w, r = view.x + box.x1 * view.w, top = view.y + box.y0 * view.h, foot = view.y + box.y1 * view.h; return q.x + 16 + more > l && q.x - 16 - more < r && q.y + 4 + more > top && q.y - 34 - more < foot; };

// The hidden map's sign, a small tile of the battle's stone: bronze edge, dark face, the folded map.
const COLOURS = { o: "#2e222f", e: "#cd683d", f: "#3e3546", a: "#fbb954", b: "#e6904e", x: "#b33831" };
const MAP = ["aaa.......aaa", "aaaaabbbaaaaa", "aaaaabbbbaxaa", "aaaaabbbbaaaa", "aaaaabbbbaaaa", "aaxaabbxbaaaa", "aaaaabbbbaaaa", "aaaaabbbbaaaa", "aaaaabbbaaaaa", ".aaa.....aaa."];
/** `rows` on a tile, in whole pixels, two screen px each. */
function tile(rows) {
  const w = rows[0].length + 4, h = rows.length + 4, c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = w; c.height = h;
  const put = (k, x, y, a, b) => { g.fillStyle = COLOURS[k]; g.fillRect(x, y, a, b); };
  put("o", 0, 0, w, h); put("e", 1, 1, w - 2, h - 2); put("f", 2, 2, w - 4, h - 4);
  rows.forEach((row, y) => [...row].forEach((k, x) => { if (k !== ".") put(k, x + 2, y + 2, 1, 1); }));
  c.style.width = `${w * 2}px`;
  c.setAttribute("aria-hidden", "true");
  return c;
}

/**
 * `arena`: the fight's picture's box, `mini`: the small map's canvas; `card()`: a card is up. Returns {frame(shown, {
 * gives}): each time the map is painted, `shown` whether this place has one now, `gives`: something lies under it; box(): where it lies (mapUnder), or null; key(e): a key of the battle's, true when it was the map's; close}.
 */
export function mapTap({ arena, mini, picture = arena, card = () => false }) {
  let folded = false, big = null, last = "", box = null, turned = -1e9;
  const now = () => performance.now(), twice = () => now() - turned < TWICE;
  try { folded = localStorage.getItem(KEY) === "1"; } catch { /* (a browser that keeps nothing) */ }
  const over = h(`<button type="button" class="lb-map-tap" hidden></button>`), icon = h(`<button type="button" class="lb-map-icon" hidden></button>`);
  for (const [b, words, pic] of [[over, t("Open the map")], [icon, t("Show the map"), MAP]]) { b.title = words; b.setAttribute("aria-label", words); if (pic) b.append(tile(pic)); }
  arena.append(over, icon);
  const keep = (on) => { folded = on; last = ""; sfx("tick"); try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* for this fight only, then */ } };
  over.onclick = () => { if (!twice()) open(); };
  icon.onclick = () => keep(false);

  function open() {
    if (big) return; turned = now();
    const c = document.createElement("canvas");
    big = { c, el: h(`<div class="lb-map"><div class="lb-map-foot"><button type="button" class="lb-map-x" data-close></button><button type="button" class="lb-map-x lb-map-hide"></button></div></div>`) };
    big.el.setAttribute("aria-label", t("Map"));
    const x = big.el.querySelector(".lb-map-x");
    x.textContent = t("Tap to close");
    const hide = big.el.querySelector(".lb-map-hide");
    hide.textContent = t("Hide map");
    hide.onclick = () => keep(true); // (and the tap closes the big one, as anywhere on it)
    big.el.append(c);
    big.el.addEventListener("click", close); // (its two buttons: the rest of it lets taps through, app.css)
    arena.append(big.el);
    arena.addEventListener("pointerdown", through, true);
    sfx("tick");
    draw();
    x.focus({ preventScroll: true });
  }
  const through = (e) => { if (twice()) { e.stopPropagation(); return; } if (!(e.target.closest && e.target.closest(".lb-map-foot"))) close(); }; // (and the tap goes on to the fight)
  function close() { if (!big) return; turned = now(); arena.removeEventListener("pointerdown", through, true); big.el.remove(); big = null; sfx("tick"); }
  let painted = false;
  function draw(over = null, name = "") {
    const { c, el } = big;
    if (c.width !== mini.width || c.height !== mini.height) { c.width = mini.width; c.height = mini.height; }
    const g = c.getContext("2d");
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(mini, 0, 0);
    const k = mapScale(c.width, c.height, el.clientWidth - 24, el.clientHeight - 72, window.devicePixelRatio || 1);
    const at = over && over(g, k);
    c.style.width = `${c.width * k}px`;
    c.style.height = `${c.height * k}px`;
    if (!at || !name) { if (big.name) big.name.hidden = true; return; }
    if (!big.name) { big.name = h(`<span class="lb-map-name"></span>`); el.append(big.name); }
    const n = big.name; n.hidden = false; if (n.textContent !== name) n.textContent = name;
    const wide = n.offsetWidth / 2 + 4, x = c.offsetLeft + at.x * k, y = c.offsetTop + at.y * k, half = Math.max(9 * k, 11), low = y + half + 24 < c.offsetTop + c.offsetHeight; // (under its mark; over it at the map's lower edge)
    n.style.left = `${Math.round(Math.max(wide, Math.min(el.clientWidth - wide, x)))}px`; n.style.top = `${Math.round(low ? y + half : y - half - 22)}px`;
  }
  const again = askLess(), low = askLess(); let small = false;
  return {
    box: () => box,
    isOpen: () => !!big,
    /** The open one, now: `over(g)` draws its mark and says where, {x, y}; `name` stands beside it. */
    paint(from, over, name) { if (big) { draw(over, name); painted = true; } },
    frame(shown, { gives = false } = {}) {
      if (low(card())) small = arena.clientHeight < LOW;
      const aside = card() && small;
      const at = !shown || aside ? "none" : folded ? "icon" : "map";
      const busy = !!card(); if (big && ((at === "none" && !shown) || busy)) close();
      mini.hidden = at !== "map";
      if (big && !painted) draw(); painted = false; // (with a mark of its own it is painted by paint())
      if (!again(`${at}|${mini.width}|${mini.height}|${mini.style.cssText}|${busy}|${gives}`)) return; // (its size laid the page out every frame)
      const key = at + mini.offsetWidth + mini.offsetHeight + arena.clientWidth + "|" + busy + gives;
      if (key === last) return;
      last = key;
      over.hidden = at !== "map" || busy || gives;
      icon.hidden = at !== "icon";
      for (const e of [mini, icon]) e.classList.toggle("gives", gives);
      icon.style.pointerEvents = busy || gives ? "none" : "";
      if (at === "none") { box = null; return; }
      const m = (at === "map" ? mini : icon).getBoundingClientRect(), a = arena.getBoundingClientRect(), p = picture.getBoundingClientRect();
      box = p.width && p.height ? { x0: (m.left - p.left) / p.width, x1: (m.right - p.left) / p.width, y0: (m.top - p.top) / p.height, y1: (m.bottom - p.top) / p.height } : null;
      Object.assign(over.style, { left: `${m.left - a.left}px`, top: `${m.top - a.top}px`, width: `${m.width}px`, height: `${m.height}px` });
    },
    key(e) {
      if (big && (e.key === "Escape" || e.key.toLowerCase() === "m")) { close(); return true; }
      if (e.key.toLowerCase() !== "m" || card() || (mini.hidden && !folded)) return false;
      open();
      return true;
    },
    close,
  };
}
