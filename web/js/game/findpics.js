// The pictures of what a card finds (prototype calm_finds): one table, so new art changes files and this table only.
//   big    game-art/finds/<name>.png, 32 x 32: the list at the end, the big moment, and the plain reviewer
//   small  game-art/finds/<name>_16.png, for the strip under a battle's picture (36 px high there: a 32 at two px a pixel
//          would lie over the fight)
// Everything else in the app keeps its own icons.

const DIR = new URL("../../game-art/", import.meta.url).href;
const BIG = {
  "icon/glow": "find_glow", "icon/gem": "find_gem", "icon/coin": "find_coin", "icon/xp": "find_xp", "icon/egg_mystery": "find_egg",
  "icon/gift": "find_gift", "icon/food_berry": "find_berry", "icon/food_fish": "find_fish", "icon/food_leaf": "find_leaf",
  "icon/food_spark": "find_spark", "icon/food_crystal": "find_crystal", "icon/food_cake": "find_cake",
  "icon/streak_shield": "find_shield", "icon/xp_boost": "find_boost", "icon/luck": "find_clover", "icon/freeze": "find_freeze",
  "icon/ticket": "find_ticket", "icon/clock": "find_clock", "icon/combo": "find_combo",
};

/** What a picture's name (lootview.js) shows here: a thing to wear is the gift, its name says which. */
const known = (art) => (String(art).startsWith("item/") ? "icon/gift" : String(art));
/** The address of `art` at `size` 32 or 16. */
export function findPic(art, size = 32) {
  const a = known(art), name = BIG[a];
  return `${DIR}${name ? `finds/${name}${size === 16 ? "_16" : ""}` : a}.png`;
}
export const findArt = (name) => `${DIR}finds/${name}.png`;
/** The plate's rim for a tier (loot.js TIERS): Rare and Epic their own, Legendary gold, above it the bright one. `low`: 18 rows for the
 * strip, else 24 for the list. Their middles repeat. */
export const plateOf = (tier, low = true) => findArt(`plate_${tier < 2 ? "plain" : tier === 2 ? "rare" : tier === 3 ? "epic" : tier === 4 ? "legendary" : "bright"}${low ? "_low" : ""}`);
