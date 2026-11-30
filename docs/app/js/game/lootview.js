// What a roll's reward is called and looks like, and the order a reveal plays in: the parts of the reveal
// (reveal.js) with no screen code, so they can be tested and used where there is no page.

import { t } from "../i18n.js";
import { FOODS, SUPPLIES, itemById } from "./data.js";
import { EPIC, LEGENDARY, MYTHIC, RARE } from "./loot.js";

// ---------- what a reward is called and looks like ----------
const SUPPLY_ART = { shield: "icon/streak_shield", xp_boost: "icon/xp_boost" };
const SUPPLY_NAME = { shield: "Streak shield" };

/** One grant as {art, text}: a picture from game-art/ (no extension) and a few words, already translated. */
export function grantView(g) {
  const n = Math.max(1, Math.floor(Number(g && g.n) || 1));
  const times = (name) => (n > 1 ? `${name} ×${n}` : name);
  switch (g && g.kind) {
    case "glow": return { art: "icon/glow", text: t("+{0} glow", n.toLocaleString()) };
    case "gems": return { art: "icon/gem", text: n === 1 ? t("+1 gem") : t("+{0} gems", n.toLocaleString()) };
    case "coins": return { art: "icon/coin", text: n === 1 ? t("+1 coin") : t("+{0} coins", n.toLocaleString()) };
    case "food": { const f = FOODS.find((x) => x.id === g.id); return { art: `icon/${f ? f.id : "food_berry"}`, text: times(t(f ? f.name : "Food")) }; }
    case "supply": {
      const s = SUPPLIES.find((x) => x.id === g.id);
      return { art: SUPPLY_ART[g.id] || `icon/${(s && s.icon) || g.id}`, text: times(t(SUPPLY_NAME[g.id] || (s ? s.name : "Supply"))) };
    }
    case "egg": return { art: "icon/egg_mystery", text: t("Mystery egg") };
    case "wearable": { const it = itemById(g.id); return { art: it ? `item/${it.id}` : "icon/gift", text: t(it ? it.name : "Something to wear") }; }
    default: return { art: "icon/gift", text: "" };
  }
}

/** A whole reward as {art, text, lines}: the first grant's picture, and every grant's words. */
export function rewardView(reward) {
  const grants = reward && Array.isArray(reward.grants) ? reward.grants.map(grantView) : [];
  if (!grants.length) return { art: "", text: "", lines: [] };
  return { art: grants[0].art, text: grants.map((g) => g.text).filter(Boolean).join(" + "), lines: grants.map((g) => g.text).filter(Boolean) };
}

/** What made the luck, in words: "Due ×2 · Streak ×3". */
export function luckText(parts) {
  const NAME = { due: "Due", extra: "Extra", streak: "Streak", golden: "Luck charm", bonus: "Bonus" };
  return (parts || []).map((p) => `${t(NAME[p.id] || "Bonus")} ×${Math.round(p.x * 100) / 100}`).join(" · ");
}

// ---------- the order of things ----------
/**
 * The colours the tile passes through before it lands on `tier`: [{tier, ms, breakout}]. Each is shown
 * for `ms`; `breakout` marks the last small step of a big reveal, after which the tile comes to the middle.
 */
export function climb(tier, big = tier >= EPIC) {
  const steps = [];
  for (let i = 0; i < tier; i++) {
    const small = i <= RARE;
    steps.push({ tier: i, ms: small ? 110 + i * 35 + (big && i === RARE ? 150 : 0) : 420 + (i - EPIC) * 110, breakout: big && i === RARE });
  }
  // A big reveal that stops below Rare (a mini-game asking for one) still comes to the middle.
  if (big && tier <= RARE && steps.length) steps[steps.length - 1].breakout = true;
  return steps;
}
// ---------- a chip on a card, where it covers nothing ----------
// A flashcard's front has one place that is always empty: its top corner on the far side from the status badge
// ("New word", "Review"), level with the badge and under the card's timer bar. Numbers in CSS pixels.
export const CHIP = { top: 16, height: 60, inset: 16, gap: 8, smallTop: 14, smallHeight: 30, badgeInset: 20, minWidth: 96 };

/**
 * Where a chip goes on a card: reveal()'s and notice()'s {top, left | right, maxWidth, room, small}.
 *   card   {left, top, width}: the card's box within the host the chip is drawn in
 *   host   {width}: that host
 *   badge  the status badge's width (0 when the card shows none)
 *   free   how far under the card's top its first line of content begins (Infinity when nothing is there)
 *   rtl    the page reads right to left: the badge is on the right, so the empty corner is the left one
 * `small` asks for the one-line chip: when the content starts too high for the usual one, the chip keeps to the
 * badge's own band, which the card's padding always leaves free. `room` is how tall a chip may be there before it
 * would reach the content (a chip whose words need more lines than usual turns into the one-line chip: reveal.js fit).
 * `card` must be the card itself, never a box round it: whatever is drawn above the card is not part of it.
 */
export function cornerSlot({ card, host, badge = 0, free = Infinity, rtl = false }) {
  const room = free - CHIP.top - CHIP.gap;
  const small = room < CHIP.height;
  const top = Math.round(card.top + (small ? CHIP.smallTop : CHIP.top));
  const taken = badge > 0 ? CHIP.badgeInset + badge + CHIP.gap : CHIP.inset;
  const maxWidth = Math.max(CHIP.minWidth, Math.floor(card.width - CHIP.inset - taken));
  return rtl ? { top, left: Math.round(card.left + CHIP.inset), maxWidth, room, small }
    : { top, right: Math.round(host.width - card.left - card.width + CHIP.inset), maxWidth, room, small };
}

// ---------- a big find, in a card's place ----------
/**
 * Where a big reveal plays when a card's place is empty for it (the reviewer, between two cards): reveal()'s
 * {top, box}. It starts at the top centre of the card's box, as far down as a chip would be, and plays inside that
 * box, so nothing above the card (the speed streak's line) or under it (the answer buttons) is covered. The owner,
 * 2026-11-30: "it should come from the center top, like right below where 23 is in the picture but centered".
 *   card   {left, top, width, height}: the card's own box within the host (see cornerSlot)
 */
export function centreSlot({ card }) {
  const box = { left: Math.round(card.left), top: Math.round(card.top), width: Math.round(card.width), height: Math.round(card.height) };
  return { top: box.top + CHIP.top, box };
}

// At size 1 a big reveal is as it has always been: the tile twice as big, the tier's name large under it. In a box too
// short for that (a card beside a game on a phone is some 270 px tall) the tile and the words shrink together toward
// size 0, and the lines least needed go, in `drop`'s order. In a box too short even for that (the same card on a small
// phone: 130 px) the tile goes to one side and the words beside it. Numbers in CSS pixels; `pill` is the chip before it
// grows, `side` and `rowGap` what is left free before the tile and between it and its words when they are side by side.
export const BIG = { pill: CHIP.height, scale: [1.1, 2], gap: [4, 14], pad: 6, rest: 0.34, keepHint: 0.6, drop: ["hint", "why", "odds"], side: 10, rowGap: 10 };
const between = ([low, high], size) => low + (high - low) * size;
/** How many times its chip's size the tile is at `size` (0 smallest … 1 full). */
export const bigScale = (size) => between(BIG.scale, size);
/** Side by side: how far from the box's starting edge the words begin at `size` (the tile is before them). */
export const bigWordsX = (size, rim = 0) => Math.round(rim + BIG.pad + BIG.side + BIG.pill * bigScale(size) + BIG.rowGap);

/**
 * Fit a big reveal into its box: how big it can be, and where it rests.
 *   height  the box's height; rim: the width of a frame round its inside that nothing may lie on
 *   top     where the chip starts, from the box's top
 *   words   (size, left, row) => {height, wide}: how tall the words are at `size`, with the lines named in `left`
 *           left out, under the tile or (`row`) beside it, and whether any of them is too wide for the room they have
 *           (measured on the page: reveal.js)
 * It keeps full size where that fits; then a smaller one that still has room for "Tap to continue"; then leaves
 * that line out, as big as fits. Where the tile and the rest of its words cannot stand one over the other even at
 * the smallest size, they go side by side (`row`), as big as fits there, leaving out what made the luck and then the
 * odds only if they must.
 * Returns {size, left, row, scale, restY: the tile's centre at rest, wordsY: the words' top (under the tile), fits}.
 * In a tall box the tile rests a little above the middle; in a short one, as high as it must for the words to end
 * inside the box; side by side, in the middle of the box's height.
 */
export function bigFit({ height, rim = 0, top = 8, words }) {
  const room = height - 2 * rim - 2 * BIG.pad;
  const ok = (size, left, row) => {
    const w = words(size, left, row);
    const tile = BIG.pill * bigScale(size);
    return !w.wide && (row ? Math.max(tile, w.height) : tile + between(BIG.gap, size) + w.height) <= room;
  };
  /** The largest size from `low` up that fits with `left` left out, or -1 when none does. */
  const largest = (low, left, row) => {
    if (ok(1, left, row)) return 1;
    if (!ok(low, left, row)) return -1;
    let fitting = low, over = 1;
    for (let i = 0; i < 6; i++) { const mid = (fitting + over) / 2; if (ok(mid, left, row)) fitting = mid; else over = mid; }
    return fitting;
  };
  let row = false;
  let left = [];
  let size = largest(BIG.keepHint, left, row);
  if (size < 0) { left = BIG.drop.slice(0, 1); size = largest(0, left, row); }
  // Too short for one over the other: side by side (never with "Tap to continue"), with as many lines as fit.
  for (let i = 1; size < 0 && i <= BIG.drop.length; i++) { row = true; left = BIG.drop.slice(0, i); size = largest(0, left, row); }
  const fits = size >= 0;
  if (!fits) size = 0;
  const w = words(size, left, row);  // (and the page is left at the size chosen)
  const scale = bigScale(size), gap = between(BIG.gap, size), half = (BIG.pill * scale) / 2;
  if (row) return { size, left, row, scale, restY: Math.round(height / 2), wordsY: Math.round(rim + BIG.pad), fits };
  const highest = rim + BIG.pad + half;
  const lowest = height - rim - BIG.pad - w.height - gap - half;
  const restY = Math.round(Math.max(highest, Math.min(Math.max(top + BIG.pill / 2, height * BIG.rest), lowest)));
  return { size, left, row, scale, restY, wordsY: Math.round(restY + half + gap), fits };
}

/** How long a big reveal stays up by itself once it has landed (a tap ends it sooner). */
export const holdFor = (tier) => (tier >= MYTHIC ? 9000 : tier >= LEGENDARY ? 6000 : 3800);
