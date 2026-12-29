// The map in the corner of a fight, tapped (prototype map_tap; the owner, 2026-12-29: "You should also be able to tap the
// map on the top right to minimize it or make it bigger"). A tap on it lays it big over the fight, in whole pixels: the
// very same picture (livebattle-ui.js paintMini), so it shows nothing the small one doesn't. That is a window like any
// other: alone the world waits, in a raid the shield is up, between two people the battle goes on (safewindow.js). A tap
// anywhere puts it back. The small button at its corner folds it to an icon in the same corner, remembered on this device.
// While a card is up and the fight's picture is low, the small map steps aside by itself: it stood over the boss there.

import { h } from "../app.js";
import { t } from "../i18n.js";
import { sfx } from "./game.js";

const KEY = "tamkeenMapFolded";
/** Lower than this (screen px), a card open: no room for the map beside a boss and its warnings. */
export const LOW = 300;
/** The largest whole number of device pixels to one of the picture's that fits the room, given back in screen px. */
export function mapScale(w, h, roomW, roomH, dpr = 1) { return Math.max(1, Math.floor(Math.min((roomW * dpr) / w, (roomH * dpr) / h))) / dpr; }

// The two signs as small tiles of the battle's stone: bronze edge, dark face; a minus, and the folded map.
const COLOURS = { o: "#2e222f", e: "#cd683d", f: "#3e3546", w: "#ffffff", a: "#fbb954", b: "#e6904e", x: "#b33831" };
const MINUS = [".........", ".........", ".........", ".wwwwwww.", ".wwwwwww.", ".wwwwwww.", ".........", ".........", "........."];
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
 * `arena`: the fight's picture's box, `mini`: the small map's canvas; `card()`: a card is up. Returns {frame(shown): each
 * time the map is painted, `shown` whether this place has one now; key(e): a key of the battle's, true when it was the map's; close}.
 */
export function mapTap({ arena, mini, card = () => false }) {
  let folded = false, big = null, last = "";
  try { folded = localStorage.getItem(KEY) === "1"; } catch { /* (a browser that keeps nothing) */ }
  const over = h(`<button type="button" class="lb-map-tap" hidden></button>`), fold = h(`<button type="button" class="lb-map-fold" hidden></button>`), icon = h(`<button type="button" class="lb-map-icon" hidden></button>`);
  for (const [b, words, pic] of [[over, t("Open the map")], [fold, t("Fold the map away"), MINUS], [icon, t("Show the map"), MAP]]) { b.title = words; b.setAttribute("aria-label", words); if (pic) b.append(tile(pic)); }
  arena.append(over, fold, icon);
  const keep = (on) => { folded = on; last = ""; sfx("tick"); try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* for this fight only, then */ } };
  over.onclick = () => open();
  fold.onclick = () => keep(true);
  icon.onclick = () => keep(false);

  function open() {
    if (big) return;
    const c = document.createElement("canvas");
    big = { c, el: h(`<div class="lb-map" role="dialog"><button type="button" class="lb-map-x" data-close></button></div>`) };
    big.el.setAttribute("aria-label", t("Map"));
    const x = big.el.querySelector(".lb-map-x");
    x.textContent = t("Tap to close");
    big.el.append(c);
    big.el.addEventListener("click", close);
    arena.append(big.el);
    sfx("tick");
    draw();
    x.focus({ preventScroll: true });
  }
  function close() { if (!big) return; big.el.remove(); big = null; sfx("tick"); }
  function draw() {
    const { c, el } = big;
    if (c.width !== mini.width || c.height !== mini.height) { c.width = mini.width; c.height = mini.height; }
    const g = c.getContext("2d");
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(mini, 0, 0);
    const k = mapScale(c.width, c.height, el.clientWidth - 24, el.clientHeight - 56, window.devicePixelRatio || 1);
    c.style.width = `${c.width * k}px`;
    c.style.height = `${c.height * k}px`;
  }
  return {
    frame(shown) {
      const aside = card() && arena.clientHeight < LOW;
      const at = !shown || aside ? "none" : folded ? "icon" : "map";
      if (at === "none" && !shown && big) close();
      mini.hidden = at !== "map";
      if (big) draw();
      const key = at + mini.offsetWidth + mini.offsetHeight + arena.clientWidth;
      if (key === last) return;
      last = key;
      over.hidden = fold.hidden = at !== "map";
      icon.hidden = at !== "icon";
      if (at !== "map") return;
      const m = mini.getBoundingClientRect(), a = arena.getBoundingClientRect(), rtl = getComputedStyle(arena).direction === "rtl";
      Object.assign(over.style, { left: `${m.left - a.left}px`, top: `${m.top - a.top}px`, width: `${m.width}px`, height: `${m.height}px` });
      Object.assign(fold.style, { left: `${(rtl ? m.right : m.left) - a.left - 22}px`, top: `${m.bottom - a.top - 22}px` });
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
