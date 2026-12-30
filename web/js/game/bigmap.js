// The map in the corner of a fight, tapped (prototype map_tap; the owner, 2026-12-29: "You should also be able to tap the
// map on the top right to minimize it or make it bigger"). A tap on it lays it big over the fight, in whole pixels: the
// very same picture (livebattle-ui.js paintMini), so it shows nothing the small one doesn't. That is a window like any
// other: alone the world waits, in a raid the shield is up, between two people the battle goes on (safewindow.js). A tap
// anywhere puts it back; "Hide map" under it leaves only an icon in the corner, remembered on this device. Nothing lies on
// the small map itself (the owner, the same day: "the mini map shouldn't have a minus button on it").
// While a card is up and the fight's picture is low, the small map steps aside by itself: it stood over the boss there.

import { h } from "../app.js";
import { t } from "../i18n.js";
import { sfx } from "./game.js";
import { askLess } from "./askless.js";

const KEY = "tamkeenMapFolded";
/** Lower than this (screen px), a card open: no room for the map beside a boss and its warnings. */
export const LOW = 300;
/** The largest whole number of device pixels to one of the picture's that fits the room, given back in screen px. */
export function mapScale(w, h, roomW, roomH, dpr = 1) { return Math.max(1, Math.floor(Math.min((roomW * dpr) / w, (roomH * dpr) / h))) / dpr; }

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
 * `arena`: the fight's picture's box, `mini`: the small map's canvas; `card()`: a card is up. Returns {frame(shown): each
 * time the map is painted, `shown` whether this place has one now; key(e): a key of the battle's, true when it was the map's; close}.
 */
export function mapTap({ arena, mini, card = () => false }) {
  let folded = false, big = null, last = "";
  try { folded = localStorage.getItem(KEY) === "1"; } catch { /* (a browser that keeps nothing) */ }
  const over = h(`<button type="button" class="lb-map-tap" hidden></button>`), icon = h(`<button type="button" class="lb-map-icon" hidden></button>`);
  for (const [b, words, pic] of [[over, t("Open the map")], [icon, t("Show the map"), MAP]]) { b.title = words; b.setAttribute("aria-label", words); if (pic) b.append(tile(pic)); }
  arena.append(over, icon);
  const keep = (on) => { folded = on; last = ""; sfx("tick"); try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* for this fight only, then */ } };
  over.onclick = () => open();
  icon.onclick = () => keep(false);

  function open() {
    if (big) return;
    const c = document.createElement("canvas");
    big = { c, el: h(`<div class="lb-map" role="dialog"><div class="lb-map-foot"><button type="button" class="lb-map-x" data-close></button><button type="button" class="lb-map-x lb-map-hide"></button></div></div>`) };
    big.el.setAttribute("aria-label", t("Map"));
    const x = big.el.querySelector(".lb-map-x");
    x.textContent = t("Tap to close");
    const hide = big.el.querySelector(".lb-map-hide");
    hide.textContent = t("Hide map");
    hide.onclick = () => keep(true); // (and the tap closes the big one, as anywhere on it)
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
    const k = mapScale(c.width, c.height, el.clientWidth - 24, el.clientHeight - 72, window.devicePixelRatio || 1);
    c.style.width = `${c.width * k}px`;
    c.style.height = `${c.height * k}px`;
  }
  const again = askLess(), low = askLess(); let small = false;
  return {
    frame(shown) {
      if (low(card())) small = arena.clientHeight < LOW;
      const aside = card() && small;
      const at = !shown || aside ? "none" : folded ? "icon" : "map";
      if (at === "none" && !shown && big) close();
      mini.hidden = at !== "map";
      if (big) draw();
      if (!again(`${at}|${mini.width}|${mini.height}|${mini.style.cssText}|${card()}`)) return; // (its size laid the page out every frame)
      const key = at + mini.offsetWidth + mini.offsetHeight + arena.clientWidth;
      if (key === last) return;
      last = key;
      over.hidden = at !== "map";
      icon.hidden = at !== "icon";
      if (at !== "map") return;
      const m = mini.getBoundingClientRect(), a = arena.getBoundingClientRect();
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
