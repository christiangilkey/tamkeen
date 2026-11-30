// How rare each thing you can own is (prototype "daily_stamps"; the owner, 2026-11-29: "the items that the creature gets
// or that are in the cottage can have rarities. The rare ones are the cooler ones", and his pick of "6 tiers").
// Pure: no screen code. Worked out from what a thing already is (its price, a prize, a badge it needs), never stored.
//
// Six rarities, the first six of the answer rolls' tiers (loot.js TIERS) with the same names and colours, so one colour
// means one rarity everywhere. Things to wear, decorations and cottage pieces have one; creatures and colourings never
// do (the owner removed talent stars so that no pet looks second-rate).

import { DECOR, ITEMS } from "./data.js";
import { PIECES, STYLES } from "./cottage.js";
import { TIERS } from "./loot.js";

export const RARITIES = TIERS.slice(0, 6).map((t) => ({ id: t.id, name: t.name, colour: t.colour }));
export const COMMON = 0, UNCOMMON = 1, RARE = 2, EPIC = 3, LEGENDARY = 4, MYTHIC = 5;
export const rarityOf = (n) => RARITIES[Math.max(0, Math.min(RARITIES.length - 1, Math.floor(Number(n) || 0)))];

// Price steps (coins) per kind of thing: below the first, Common; below the second, Uncommon; and so on. Things to wear
// at 65 coins and more are Legendary; decorations at 80 and more; cottage pieces stop at Epic.
const STEPS = { wear: [20, 35, 50, 65], decor: [15, 30, 50, 80], cottage: [40, 70, 100] };
const byPrice = (price, steps) => { let n = 0; for (const s of steps) if ((Number(price) || 0) >= s) n++; return n; };

/** The cottage's things, as "cottage/<id>" entries with a price (a style or a piece; chapter gifts have none). */
export const COTTAGE_THINGS = [
  ...Object.values(STYLES).flat().filter((s) => s.price || s.chapter).map((s) => ({ id: `cottage/${s.id}`, name: s.name, price: s.price || 0, chapter: s.chapter || null, slot: "cottage" })),
  ...PIECES.map((p) => ({ id: `cottage/${p.id}`, name: p.name, price: p.price || 0, chapter: p.chapter || null, slot: "cottage" })),
];

/** A colouring's prize (data.prizeOf) is as rare as its colouring is hard to earn: a book, 10 episodes or 10 podcasts
 * Rare; 200 words or 10 hours of listening Epic; 1,000 cards or a raid boss with a guild Legendary. (Never in a chest:
 * each comes only with its colouring, so the chest odds don't change.) */
export const PRIZE_TIER = { papercut: RARE, broadcast: RARE, chorus: RARE, glyph: EPIC, synth: EPIC, holo: LEGENDARY, molten: LEGENDARY };

/** The new pieces only a chest gives (game art still to be drawn): id -> rarity. None yet, so a Mythic roll gives the
 * best rarity that has pieces (chests.js). */
export const CHEST_ONLY = {};

/** How rare thing `it` is (0 Common .. 5 Mythic): a data.ITEMS or data.DECOR entry, a COTTAGE_THINGS entry, or an id. */
export function itemTier(it) {
  if (typeof it === "string") it = thingById(it);
  if (!it) return COMMON;
  if (CHEST_ONLY[it.id] != null) return CHEST_ONLY[it.id];
  if (it.slot === "cottage") return it.chapter ? EPIC : byPrice(it.price, STEPS.cottage);
  if (it.slot === "decor") return it.prize ? EPIC : Math.max(byPrice(it.price, STEPS.decor), it.requires ? RARE : 0);
  if (it.prize) return PRIZE_TIER[it.prize] ?? LEGENDARY; // a colouring's prize (data.prizeOf)
  return Math.max(byPrice(it.price, STEPS.wear), it.requires ? RARE : 0);
}

/** Any thing that can have a rarity, by id: something to wear, a decoration, a cottage piece ("cottage/<id>", "#2" copies too). */
export function thingById(id) {
  const s = String(id || "").replace(/#\d+$/, "");
  return ITEMS.find((x) => x.id === s) || DECOR.find((x) => x.id === s) || COTTAGE_THINGS.find((x) => x.id === s) || null;
}
