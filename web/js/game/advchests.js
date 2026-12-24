// Adventure mode's chests beside the satchel (ADVENTURE-PLAN 6.4; prototype "adventure"). Owned by the areas team;
// the engine (advbattle.js) places them with the satchels (chestsFor), prices them when the creature stands at one
// (priceOf), opens them when the real cards are answered (roll), and a cart's or shrine's pick goes through pickOffer there.
//
//   satchel   25 letters × fog^1.25 + 1 real card      79% Common, 20% Uncommon, 1% Legendary (the engine's own)
//   big       50 letters × fog^1.25 + 2 real cards     80% Uncommon, 20% Legendary
//   vault     8 real cards, no letters                 1 Legendary; only in areas of tier 2 and later
//   cart      25 letters (a satchel's odds) or 50 (a big chest's) × fog^1.25 + 1 real card: three of one tier shown,
//             you take one (advitems rollOffer "cart" / "cart_big"); the shield stays up while you choose
//   cloaked   a satchel nearly invisible in the fog until the creature comes close; then it opens like a satchel
//   shrine    a word shrine: 3 real cards, no letters: three Uncommons shown, you take one (rollOffer "shrine")
//   any chest a secret or puzzle hid (`free`): 1 real card and no letters, the puzzle was the price
// The cart and the shrine are "offers": opened, they show three and wait for the pick (the shield held meanwhile).
//
// Places that are used rather than opened (PLACES, placed here too; drawn by advchests-draw.js): the brazier of
// challenge and the Fog altar. Their effects are the engine's (ADVENTURE-PLAN 6.4); until it fills `use`, they stand
// in the area and do nothing (nearThing skips them while `ready` is false).
//
// The owner's reward rules hold: every price is the run's own letters and real cards, every reward is a run item;
// nothing gives coins, gems or strength outside the run; every chest always gives something (no Shrine of Chance).
import * as IT from "./advitems.js";
import { AREAS } from "./advareas.js";
import { SATCHEL_LETTERS, SATCHEL_CARDS } from "./adventure.js";

/** Each kind: its letters as a multiple of a satchel's, its real cards, the items team's odds (advitems CHESTS). */
export const CHEST_KINDS = {
  satchel: { letters: 1, cards: SATCHEL_CARDS, odds: "satchel" },
  cloaked: { letters: 1, cards: SATCHEL_CARDS, odds: "satchel" },
  big: { letters: 2, cards: SATCHEL_CARDS, odds: "big" }, // (as every lettered chest: the owner, 2026-12-13; was 2)
  vault: { letters: 0, cards: 15, odds: "vault", tier: 2 }, // (still the dearest; was 8)
  cart: { letters: 1, cards: SATCHEL_CARDS, choices: 3, offer: (t) => (t.cart === "big" ? "cart_big" : "cart") }, // (letters × 2 for a big cart)
  shrine: { letters: 0, cards: 3, choices: 3, offer: () => "shrine" },
  // (`loot: false`: a puzzle's stone or lantern, lit by 1 real card: no letters, no item; its puzzle (advsecrets.js,
  // word_stones and lantern_chain) opens once every one in its `group` is lit)
  stone: { letters: 0, cards: 1, loot: false },
  // (`loot: "letters"`: a letter capsule, dropped during an area by advcapsule.js (the items team; none placed here):
  // 1 real card, and it gives loose letters, not an item (the owner, 2026-12-13: capsules instead of hint cards))
  capsule: { letters: 0, cards: 1, loot: "letters" },
  lantern: { letters: 0, cards: 1, loot: false },
  // (prototype adv_finds, the items team's, 2026-12-13: the Fog altar made usable, 1 real card for a Fog-touched item,
  // from tier 2; and the Collector's cracked jar, tier 3 and later, 1 real card for an Echo; placed only with a.finds)
  altar: { letters: 0, cards: 1, loot: "fog", tier: 2 },
  cracked_jar: { letters: 0, cards: 1, loot: "echo", tier: 3 },
};
/** Places used rather than opened. use(a, t) -> events: the engine's to fill in; `ready` false keeps them inert. */
export const PLACES = {
  brazier: { tier: 1, ready: false, use: () => [] }, // the next guardian twice as strong, dropping twice as much (in the run)
  fog_altar: { tier: 3, ready: false, use: () => [] }, // one of your hardest words, answered for real: a Fog-touched item
};
/** How likely each new chest is in an area (one at most of each): the satchels stay the engine's SATCHELS. */
// (the chests 1.5 times as often as first set: the owner's decision 10 C, 2026-12-13, about 3 extra chests an area besides
// the satchels; the brazier and the Fog altar as they were)
export const CHEST_CHANCE = { big: 0.9, cart: 0.75, vault: 0.6, cloaked: 0.53, shrine: 0.6, brazier: 0.4, fog_altar: 0.3,
  altar: 0.3, cracked_jar: 0.4 }; // (altar, cracked_jar: prototype adv_finds)
/** The kinds an area may place, in order: with prototype adv_finds the usable Fog altar takes the inert one's place,
 * and the cracked jar joins. */
const PLACED = ["big", "cart", "vault", "cloaked", "shrine", "brazier", "fog_altar"];
const PLACED_FINDS = ["big", "cart", "vault", "cloaked", "shrine", "brazier", "altar", "cracked_jar"];
/** A big cart (50 letters, a big chest's odds) rather than a small one (25, a satchel's), this share of the time. */
export const CART_BIG = 0.3;
/** How close (px) the creature must come for a cloaked chest to show itself. */
export const FIND_R = 56;

export const isChest = (t) => !!t && !!CHEST_KINDS[t.kind];
/** A place (brazier, Fog altar) and whether the engine has made it usable yet. */
export const isPlace = (t) => !!t && !!PLACES[t.kind];
export const placeReady = (t) => isPlace(t) && !!PLACES[t.kind].ready && !t.used;
/** A puzzle's stone or lantern: sealed like a chest, but it lights instead of giving anything (`loot: false`). */
export const lights = (t) => isChest(t) && CHEST_KINDS[t.kind].loot === false;
/** A letter capsule: opened, it gives loose letters (advcapsule.js lettersFor), never an item. */
export const givesLetters = (t) => isChest(t) && (CHEST_KINDS[t.kind].loot === "letters"
  || (CHEST_KINDS[t.kind].loot === "fog" && !IT.rollFogTouched) || (CHEST_KINDS[t.kind].loot === "echo" && !IT.rollEcho)); // (the altar and the jar give letters if their roll is ever missing)
/** A kind that shows three and waits for a pick (the cart, the word shrine). */
export const isOffer = (t) => !!t && (!!(CHEST_KINDS[t.kind] || {}).offer || !!t.swap); // (t.swap: a relic found while one is held, prototype adv_finds: keep one)
/** A chest the player can see: a cloaked one only once found. */
export const seen = (t) => isChest(t) && (t.kind !== "cloaked" || !!t.found);
/** A cart or shrine opened but not yet chosen from: the player may still pick (walk back to it any time). */
export const choosing = (t) => isOffer(t) && !!t.open && !t.picked && Array.isArray(t.choices);

/** The new chests an area places (besides its satchels): [{kind, cart?}]. None in a hidden place (`calm`). */
export function chestsFor(a) {
  const row = AREAS[a.area] || {};
  if (a.calm) return [];
  const out = [];
  for (const kind of a.finds ? PLACED_FINDS : PLACED) {
    const k = CHEST_KINDS[kind] || PLACES[kind];
    if (k.tier && !((row.tier || 1) >= k.tier)) continue;
    if (a.rand() >= CHEST_CHANCE[kind]) continue;
    out.push(kind === "cart" ? { kind, cart: a.rand() < CART_BIG ? "big" : "small" } : kind === "cloaked" ? { kind, found: false } : { kind });
  }
  return out;
}

/** What chest `t` costs at fog `fog` with the run's price multiplier `mult` (advitems costMult): {letters, cards}. `more`:
 * the numbers a run with the finishing moves asks instead (prototype adv_finishers, advcombat.js FIN), null without. */
export function priceOf(t, fog, mult = 1, more = null) {
  const k = CHEST_KINDS[t.kind] || CHEST_KINDS.satchel;
  if (t.free) return { letters: 0, cards: 1 };
  const times = k.letters * (t.kind === "cart" && t.cart === "big" ? 2 : 1);
  const base = times ? Math.round(SATCHEL_LETTERS * times * Math.max(1, fog) ** 1.25) : 0;
  return { letters: Math.round(base * mult), cards: more && k.letters ? more.chestCards : more && t.kind === "vault" ? more.vaultCards : k.cards };
}

/** What chest `t` holds: item ids (a cart: three different ones of one tier, one to take; the items team's rollOffer). */
export function roll(t, rand = Math.random, items = {}) {
  const k = CHEST_KINDS[t.kind];
  if (k && k.loot === false) return []; // (a stone or lantern holds nothing)
  if (k && k.loot === "letters") return []; // (a letter capsule holds letters, no item)
  if (k && k.loot === "fog" && IT.rollFogTouched) return [IT.rollFogTouched(rand)]; // (the Fog altar: a Fog-touched item, prototype adv_finds)
  if (k && k.loot === "echo" && IT.rollEcho) return [IT.rollEcho(rand, items)]; // (a cracked jar: an Echo, one whose partner is held first)
  if (k && k.offer) return IT.rollOffer(k.offer(t), rand, k.choices);
  return IT.rollChest((CHEST_KINDS[t.kind] || CHEST_KINDS.satchel).odds, rand, items);
}

/** Every step: a cloaked chest shows itself once the creature `m` comes within FIND_R. Returns the events. */
export function reveal(things, m) {
  const out = [];
  if (!m || m.fainted) return out;
  for (const t of things) {
    if (t.kind !== "cloaked" || t.found || t.hidden) continue;
    if (Math.hypot(t.x - m.x, t.y - m.y) < FIND_R) { t.found = true; out.push({ kind: "chest-found", thing: t.id, x: t.x, y: t.y }); }
  }
  return out;
}
