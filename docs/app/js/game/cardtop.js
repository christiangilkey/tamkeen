// The card over a creature's head is the hand's own card turned over (prototype "papyrus_cards"; the owner, 2026-12-29: "we have
// these weird, like, hollow versions of the cards in the top screen ... I want the designs for the cards to be a little bit more
// consistent. So that way the ones that you put on the deck on the bottom go to the top ... we could just have the card flip
// around, so it just shows the back of the card. So we only have one sprite per type").
//
// overcard.js says which stage it is in and where it stands; here is what is painted:
//   up     the hand's card on its way, turning over once: its face, its edge, its back
//   hover  the back
//   burn   the back burning from its foot, in the artist's own flames (the strips over_burn_<element>)
//   back   turned to its face again, on its way home
//
// Backs: `card_back_<element>` (ember ... dusk, plain) by the artist, 33 x 46 in game-art/cards (here) and
// 50 x 69 in game-art/battle/ui (the hand on the stone screen), in its own colours (tools/game_art/pack_cards.py --backs). A player's own back (cards_backs) goes before both.

import { part } from "./cardart.js";
import { SHEET } from "./cardsheet.js";
import { OUT_S, drawBorder, lookOf } from "./cardstrong.js";

/** The card in the creature's own pixels, and its picture's window. */
export const TOP = { w: 33, h: 46, pic: { x: 3, y: 3, w: 27, h: 15 }, low: 9 };
const OF = ["ember", "tide", "grove", "stone", "spark", "dusk"];
/** The back of a card: [name, the element its border is tinted in]. `element`: its move's ("" none: the plain one); `own`: the
 *  player's (cardbacks.js `art`), its border in `glow`. */
export function backName(element, own = "", glow = element, sheet = SHEET) {
  if (own) return [`card_back_${own}`, glow];
  const drawn = `card_back_${OF.includes(element) ? element : "plain"}`;
  return sheet[drawn] ? [drawn, ""] : ["card_blank_resting", glow];
}
/** How a card that turns over once stands at `p` (0 its face, 1 its back): {wide: px of its width, face}. */
export function turnOver(p) {
  const k = Math.max(0, Math.min(1, p)), c = Math.cos(k * Math.PI);
  return { wide: Math.max(1, Math.round(TOP.w * Math.abs(c))), face: c > 0 };
}
/** The straw of the artist's burning card: above the lowest of it in a column the card is whole. */
const STRAW = new Set([0xd4ac6a, 0xfdcbb0, 0xab947a]);
/** Where the fire is in one frame: for each column of the card the lowest row that is still card (-1 none). `px` RGBA. */
export function wholeTo(px, wide, frameX, cardX, cardW, high) {
  const at = [];
  for (let x = 0; x < cardW; x++) {
    let low = -1;
    for (let y = 0; y < high; y++) { const i = (y * wide + frameX + cardX + x) * 4; if (px[i + 3] && STRAW.has((px[i] << 16) | (px[i + 1] << 8) | px[i + 2])) low = y; }
    at.push(low);
  }
  // (a column with its dark edge or the artist's own sign over the fire says nothing true: its nearest neighbour does)
  const seen = at.filter((v) => v >= 0).sort((a, b) => a - b), least = seen.length ? seen[Math.floor(seen.length * 0.7)] - 3 : 0, ok = at.map((v) => v >= 0 && v >= least);
  return at.map((v, x) => { for (let d = 0; d < cardW; d++) for (const n of [x + d, x - d]) if (ok[n]) return at[n]; return -1; });
}

const made = new Map();
const canvasOf = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const keep = (key, make) => { let c = made.get(key); if (!c && (c = make())) { if (made.size > 60) made.clear(); made.set(key, c); } return c; };
const backOf = (kind, own, glow) => { const [name, tint] = backName(kind, own, glow); return part(name, tint, "", { coarse: true }); };
const faceOf = (element, pic) => keep(`face/${element}/${pic}`, () => {
  const blank = part("card_blank_ready", element, "", { coarse: true }), p = pic && part(pic);
  if (!blank) return null;
  const c = canvasOf(TOP.w, TOP.h), g = c.getContext("2d"), { x, y, w, h } = TOP.pic;
  g.imageSmoothingEnabled = false;
  g.drawImage(blank, 0, 0);
  if (p) { const high = Math.min(p.height, (p.width * h) / w); g.drawImage(p, 0, (p.height - high) / 2, p.width, high, x, y, w, h); }
  return c;
});
/** The burning strip with this back in place of the artist's sheet of papyrus. */
const burningOf = (name, element, own, frames, kind) => keep(`burn/${name}/${element}/${own}/${kind}`, () => {
  const fire = part(name), back = backOf(kind, own, element);
  if (!fire || !back) return null;
  const c = canvasOf(fire.width, fire.height), g = c.getContext("2d", { willReadFrequently: true }), w = fire.width / frames, cardX = Math.floor((w - TOP.w) / 2), cardY = fire.height - TOP.low - TOP.h;
  g.drawImage(fire, 0, 0);
  const px = g.getImageData(0, 0, c.width, c.height).data;
  for (let f = 0; f < frames; f++) wholeTo(px, c.width, f * w, cardX, TOP.w, c.height).forEach((low, x) => { const h = Math.min(TOP.h, low + 1 - cardY); if (h > 0) g.drawImage(back, x, 0, 1, h, f * w + cardX + x, cardY, 1, h); });
  return c;
});

/** overcard.js's way to paint: frame `i` of the strip `name`, `w` wide, at (x, y); `card` {stage, p: how far on its way 0..1,
 *  frames, element (the colour it shines in), kind: its move's own element ("" none), pic: its move's picture, own: the player's back}. False: not there yet. */
export function paintTop(ctx, name, _, i, w, x, y, _two, card) {
  const { stage, p = 1, frames, element = "", kind = element, pic = "", own = "", bright = "" } = card;
  if (stage === "burn") {
    const c = burningOf(name, element, own, frames, kind);
    if (!c) return false;
    ctx.drawImage(c, i * w, 0, w, c.height, x, y, w, c.height);
    return true;
  }
  const t = turnOver(stage === "up" ? p : stage === "back" ? 1 - p : 1), c = t.face ? faceOf(element, pic) : backOf(kind, own, element);
  if (!c) return false;
  ctx.drawImage(c, 0, 0, TOP.w, TOP.h, -Math.ceil(t.wide / 2), -TOP.h, t.wide, TOP.h); // (its foot is where the strip's is)
  if (bright && stage === "hover") drawBorder(ctx, -Math.floor(TOP.w / 2), -TOP.h, TOP.w - 1, TOP.h - 1, lookOf(bright), OUT_S + (card.calm ? 1 : (card.now || 0) / 1000), { small: true }); // (a strong attack's, as on the big card)
  return true;
}
