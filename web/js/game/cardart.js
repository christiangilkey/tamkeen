// The battle cards' pictures (prototypes papyrus_cards, cards_hand, cards_seals, cards_join, cards_foe, cards_backs; the
// owner's pick B, 2026-12-28: magic papyrus, a dark rim and a border glowing in the attack's element). One sheet of neutral
// pictures (cardsheet.js, made by tools/game_art/pack_cards.py); each element's colours are put in here, once.
//
//   loadCards(loadImage)   fetch the sheet (render.js loadImage); drawing before it is there gives null
//   part(name, element)    one picture in an element's colours, a canvas ("" for none: the neutral greys)
//   paper(w, h, element)   a big card's sheet of any size, its frame built from the nine tiles, never squeezed
//   urlOf(canvas)          the same for a stylesheet

import { ART_PX, SHEET } from "./cardsheet.js";
import { FINE } from "./stonesheet.js";

// How large the art is drawn. ART_PX (cardsheet.js) is the only number to change when the artist changes the size of a pixel:
// the word card, the hand and the morph between them all take it from here.
export { ART_PX };
/** How many px on a phone one pixel of the picture `name` is. */
export const pxOf = (name) => (SHEET[name] && SHEET[name][4]) || ART_PX;
/** A card of the hand in its own pixels, and where on it things lie: the dark window its picture stands in the middle of (the art
 *  team's layout of 2026-12-28: 80 x 56 px at 9, 10 for a picture of 76 x 52), its seal, a sign. */
export const HAND_ART = { w: 33, h: 46, pic: { x: 3, y: 10 / 3, w: 80 / 3, h: 56 / 3 }, seal: 11, sign: 5 };
/** How large a picture `w` x `h` whose pixels are `px` each stands in that window, in the card's own pixels: at its own size, whole px. */
export const picIn = ({ width: w, height: h }, px = ART_PX) => ({ w: (w * px) / ART_PX, h: (h * px) / ART_PX });

/** Each element's [dark, middle, light], in place of the sheet's own three greys. */
export const GLOW = {
  ember: ["#b33831", "#ea4f36", "#fb6b1d"], tide: ["#4d65b4", "#4d9be6", "#8fd3ff"], grove: ["#165a4c", "#239063", "#91db69"],
  spark: ["#f79617", "#f9c22b", "#fbff86"], stone: ["#694f62", "#966c6c", "#c7dcd0"], dusk: ["#6b3e75", "#905ea9", "#eaaded"],
};
export const PLAIN = ["#7f708a", "#9babb2", "#c7dcd0"];
/** The other half of a card of two elements has greys of its own (reds). */
const SECOND = ["#6e2727", "#ae2334", "#e83b3b"];
/** A reading check's card (prototype reading_in_games): asked for as the element CHECK, a sheet of dark copper instead of
 *  straw, its border in bright copper, so it is never taken for a normal card. All of the game's 68 colours. */
export const CHECK = "check", COPPER = ["#cd683d", "#e6904e", "#fbb954"];
const SHEET_TO = [["#d4ac6a", "#6e2727"], ["#ab947a", "#9e4539"], ["#855341", "#45293f"], ["#694f62", "#9e4539"]];
/** The ground of each element's back (card_back_<element>), and the straw of the joined cards it takes the place of; how wide a frame of those is (half as fine again on the stone screen). */
export const GROUND = { ember: "#6e2727", tide: "#484a77", grove: "#2a6a3c", spark: "#cd683d", stone: "#966c6c", dusk: "#6b3e75", plain: "#7f708a" };
const STRAW = new Set([0xd4ac6a, 0xab947a]), JOINED_W = { joined_join: 24, joined_burn: 22 };
const rgb = (hex) => parseInt(hex.slice(1), 16);
/** What becomes what for an element, and for a second one: Map of colour -> colour, as numbers. */
export function swapOf(element, second = "") {
  const m = new Map();
  if (element === CHECK) { PLAIN.forEach((c, i) => m.set(rgb(c), rgb(COPPER[i]))); for (const [a, b] of SHEET_TO) m.set(rgb(a), rgb(b)); }
  if (GLOW[element]) PLAIN.forEach((c, i) => m.set(rgb(c), rgb(GLOW[element][i])));
  const two = GLOW[second] || (second ? PLAIN : null);
  if (two) SECOND.forEach((c, i) => m.set(rgb(c), rgb(two[i])));
  return m;
}

let sheet = null, asked = null, made = new Map(), urls = new Map();
// ----- on the stone battle screen (prototype battle_stone) everything has pixels of 2 px (stonelayout.js ART): the pieces drawn for it, from its own sheet -----
export const cardSet = { fine: false };
let fine = null, fineAsked = null;
/** Draw the cards with the finer pieces, or not: said as a battle begins. A lifted card is the finer blank with its glow a step lighter. */
export function fineCards(on) { if (cardSet.fine !== !!on) { cardSet.fine = !!on; made = new Map(); urls = new Map(); } }
/** How many of the finer pixels are one of the older ones. */
export const FINE_BY = 1.5;
const FINE_LIT = new Set(["card_blank_lifted", "card_blank_charging50"]);
const fineName = (name) => (cardSet.fine && fine ? (FINE_LIT.has(name) ? "card_blank_ready" : FINE[name] ? name : "") : "");
const loadFine = (loadImage) => (fineAsked = fineAsked || Promise.resolve(loadImage("battle/ui/cards.png")).then((img) => { fine = img || null; if (!fine) fineAsked = null; return !!fine; }, () => { fineAsked = null; return false; }));
/** The word card's sheet of the finer pieces: nine parts with corners of 10, the band 9 in from its edge. */
function finePaper(w, h, element, { band, seal, rtl }) {
  const f = part("frame_front", element), b = part("name_band", element), C = 10, M = 28, B = 9;
  if (!f || w < 40 || h < 40) return null;
  const c = canvasOf(w, h), g = c.getContext("2d");
  const cuts = (all) => { const out = [[0, 0, C]]; for (let d = C; d < all - C; d += M) out.push([C, d, Math.min(M, all - C - d)]); return [...out, [C + M, all - C, C]]; };
  for (const [sy, y, th] of cuts(h)) for (const [sx, x, tw] of cuts(w)) g.drawImage(f, sx, sy, tw, th, x, y, tw, th);
  if (band) {
    const bw = w - 2 * B, wax = seal && part(`seal_${seal}`);
    g.drawImage(b, 0, 0, 4, 19, B, B, 4, 19);
    for (let x = 4; x < bw - 4; x += 22) { const n = Math.min(22, bw - 4 - x); g.drawImage(b, 4, 0, n, 19, B + x, B, n, 19); }
    g.drawImage(b, 26, 0, 4, 19, B + bw - 4, B, 4, 19);
    if (wax) g.drawImage(wax, rtl ? w - 7 - 19 : 7, B);
  }
  return c;
}
// -----
export const cardsLoaded = () => !!sheet && (!cardSet.fine || !!fine);
/** Fetch the sheet; true when it is there. A failure is asked for again at the next call. */
export function loadCards(loadImage) {
  if (!asked) asked = Promise.resolve(loadImage("cards/sheet.png")).then((img) => { sheet = img || null; if (!sheet) asked = null; return !!sheet; }, () => { asked = null; return false; });
  return cardSet.fine ? Promise.all([asked, loadFine(loadImage)]).then((ok) => ok.every(Boolean)) : asked;
}
const canvasOf = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/** `coarse`: the older pixels though the stone screen has finer ones (cardtop.js); `dark`: solid as a card's back, its papyrus in the back's ground of `element`, on the right of a joined card of `second`. */
export function part(name, element = "", second = "", { coarse = false, dark = false } = {}) {
  const own = coarse ? "" : fineName(name), at = own ? FINE[own] : SHEET[name];
  if (!sheet || !at) return null;
  const key = `${name}/${element}/${second}${coarse ? "/coarse" : ""}${dark ? "/dark" : ""}`;
  if (made.has(key)) return made.get(key);
  const [x, y, w, h] = at, c = canvasOf(w, h), g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(own ? fine : sheet, x, y, w, h, 0, 0, w, h);
  const swap = swapOf(element, second);
  if (own && FINE_LIT.has(name)) { const s = GLOW[element] || PLAIN; PLAIN.forEach((p, i) => swap.set(rgb(p), rgb(s[Math.min(2, i + 1)]))); }
  if (swap.size || dark) {
    const d = g.getImageData(0, 0, w, h), p = d.data, cell = (JOINED_W[name] || 0) * (own ? FINE_BY : 1);
    for (let i = 0; i < p.length; i += 4) {
      if (dark && p[i + 3] && STRAW.has((p[i] << 16) | (p[i + 1] << 8) | p[i + 2])) {
        const right = cell ? ((i / 4) % w) % cell >= cell / 2 : name.endsWith("_right"), to = rgb(GROUND[right ? second : element] || GROUND.plain);
        p[i] = to >> 16; p[i + 1] = (to >> 8) & 255; p[i + 2] = to & 255;
        continue;
      }
      const to = p[i + 3] ? swap.get((p[i] << 16) | (p[i + 1] << 8) | p[i + 2]) : undefined;
      if (to !== undefined) { p[i] = to >> 16; p[i + 1] = (to >> 8) & 255; p[i + 2] = to & 255; }
    }
    g.putImageData(d, 0, 0);
  }
  made.set(key, c);
  return c;
}
/** Frame `i` of a strip `name` whose frames are `w` wide, onto `ctx` at (x, y) in whole pixels. False: not there yet. */
export function frame(ctx, name, element, i, w, x, y, second = "", look = undefined) {
  const c = part(name, element, second, look);
  if (!c) return false;
  if (fineName(name)) { // (drawn one and a half times as fine: the same place and size, its own pixels whole)
    const F = FINE_BY, W = w * F, n = Math.max(0, Math.min(Math.floor(c.width / W) - 1, i));
    ctx.drawImage(c, n * W, 0, W, c.height, Math.round(x * F) / F, Math.round(y * F) / F, w, c.height / F);
    return true;
  }
  const n = Math.max(0, Math.min(Math.floor(c.width / w) - 1, i));
  ctx.drawImage(c, n * w, 0, w, c.height, Math.round(x), Math.round(y), w, c.height);
  return true;
}
export function urlOf(c, key = "") {
  if (!c) return "none";
  if (key && urls.has(key)) return urls.get(key);
  const u = `url("${c.toDataURL()}")`;
  if (key) { if (urls.size > 200) urls.clear(); urls.set(key, u); }
  return u;
}
/** A single picture for a stylesheet. */
export const partUrl = (name, element = "", second = "") => (sheet ? urlOf(part(name, element, second), `${name}/${element}/${second}`) : "none");

/** The picture on a hand card for move `m` of `element` ("" none): its own (`move_<id>`) where the artist has drawn one; else one
 *  for each kind of move, two for each element's attacks (`wide_` for a burst or a column). */
export function pictureFor(m, element = "", sheet = SHEET) {
  if (sheet[`move_${m.id}`]) return `move_${m.id}`;
  if (m.style === "strike") return m.aim === "homing" ? "picture_homing" : GLOW[element] ? `picture_${m.aim === "burst" || m.aim === "column" ? "wide" : "strike"}_${element}` : "picture_tackle";
  return `picture_${{ power: "boost" }[m.style] || m.style}`;
}

const T = 16;
/** Where along a side of `n` tiles its torn one stands: never beside a corner; -1 for a side too short to have one. */
export const tornAt = (n, k) => (n < 5 ? -1 : Math.min(n - 3, Math.max(2, Math.round((n - 1) * k))));
/** The card's sheet, `w` x `h` game pixels (34 at the least): the nine tiles, three torn edges, the name's band (`band`), and
 *  the seal of element `seal` over the band's start (`rtl`: its other end). */
export function paper(w, h, element = "", { band = true, seal = element, rtl = false } = {}) {
  if (cardSet.fine) return finePaper(w, h, element, { band, seal, rtl });
  const f = part("frame_front", element);
  if (!f || w < 34 || h < 34) return null;
  const c = canvasOf(w, h), g = c.getContext("2d"), nx = Math.ceil(w / T), ny = Math.ceil(h / T);
  const tx = tornAt(nx, 0.68), ry = tornAt(ny, 0.5), bx = tornAt(nx, 0.25);
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) g.drawImage(f, T, T, T, T, i * T, j * T, T, T);
  const edge = (torn, sx, sy, x, y) => { const p = torn && part(torn, element); g.clearRect(x, y, T, T); if (p) g.drawImage(p, x, y); else g.drawImage(f, sx, sy, T, T, x, y, T, T); };
  for (let i = 1; i < nx - 1; i++) { edge(i === tx && "frame_front_tear_t", T, 0, i * T, 0); edge(i === bx && "frame_front_tear_b", T, 2 * T, i * T, h - T); }
  for (let j = 1; j < ny - 1; j++) { edge("", 0, T, 0, j * T); edge(j === ry && "frame_front_tear_r", 2 * T, T, w - T, j * T); }
  for (const [sx, x] of [[0, 0], [2 * T, w - T]]) for (const [sy, y] of [[0, 0], [2 * T, h - T]]) { g.clearRect(x, y, T, T); g.drawImage(f, sx, sy, T, T, x, y, T, T); }
  if (band) {
    const b = part("name_band", element), bw = w - 18, wax = seal && part(`seal_${seal}`);
    g.drawImage(b, 0, 0, 6, 14, 9, 9, 6, 14);
    g.drawImage(b, 6, 0, 36, 14, 15, 9, bw - 12, 14);
    g.drawImage(b, 42, 0, 6, 14, 9 + bw - 6, 9, 6, 14);
    if (wax) g.drawImage(wax, rtl ? w - 7 - 16 : 7, 8);
  }
  return c;
}
/** For the tests. */
export const forgetCards = () => { sheet = null; asked = null; fine = null; fineAsked = null; made = new Map(); urls = new Map(); };
