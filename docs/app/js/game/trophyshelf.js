// The trophy cabinet in the cottage (prototype "trophy_shelf"; the owner, 2026-11-29: "I think there should be a trophy
// shelf in the cottage that fills up as you get trophies/achievements", and of the mock-ups: "All the sprites you redrew
// are good"). Pure: no screen code (habitat.js draws it, from these numbers).
//
// It stands against the back wall between the hearth and the window, under the hanging herbs. Each badge earned puts its
// own small trophy on a shelf, in the order earned, from the bottom shelf, left to right, four to a shelf; the cabinet
// grows a shelf taller every four badges, from one shelf up to five (20 trophies). It is drawn from `game.badges` only,
// so badges from other devices (merge.js) stand on it as soon as they arrive. A trophy earned since the badge case was
// last opened twinkles (`game.trophySeen`: the badges seen in the case, rules.js and creatures.js badgesPanel).
//
// The art (hand-planned, drawn in Aseprite): web/game-art/room/trophy_case.png, the full five-shelf cabinet, 31 x 66
// (rows 0-3 the cornice, five tiers of 11 rows, the plinth, feet and ground shadow below); and room/trophies.png, 17
// frames of 6 x 8 (the trophy in columns 0-4, its cast shade in column 5). Plans: game/art-src/room/plans/.

/** Which trophy each badge gets: frame k of room/trophies.png. A badge not listed (one added later) gets the plain cup. */
export const TROPHY_FRAMES = ["first_word", "first_hatch", "goal_10", "streak_7", "streak_30", "streak_100", "words_100",
  "words_1000", "listener", "reader", "collector", "grown", "friend_battle", "raid_win", "legend_feast", "five_star"];
export const TROPHY = { w: 6, h: 8, cup: 16 };

/**
 * The cabinet as the art has it, and where it stands in the room. `x0`: its left edge; `foot`: the room's y of its
 * feet's bottom row (the ground shadow is one row lower).
 */
export const SHELF = {
  x0: 82, foot: 91, w: 31,
  cornice: 4,   // the cornice's rows at the top of the art, put on top of however many shelves are shown
  tier: 11,     // rows per shelf: 1 of deep shade, 8 of back boards, the board's lit top and its front
  base: 7,      // the plinth, feet and shadow, below the last shelf
  tiers: 5, perTier: 4,
  spot0: 3, spotStep: 6, // a trophy's left edge in the cabinet: 3 + 6 * its place on the shelf (0-3)
};
export const SHELF_MAX = SHELF.tiers * SHELF.perTier;

/** How many shelves the cabinet has for `n` badges: one, and one more every four, up to five. */
export const shelfTiers = (n) => Math.max(1, Math.min(SHELF.tiers, Math.ceil(Math.max(0, Number(n) || 0) / SHELF.perTier)));
/** How tall the cabinet is drawn with `tiers` shelves. */
export const shelfHeight = (tiers) => SHELF.cornice + SHELF.tier * tiers + SHELF.base;
/** The frame of room/trophies.png a badge's trophy is. */
export const trophyFrame = (id) => { const k = TROPHY_FRAMES.indexOf(id); return k < 0 ? TROPHY.cup : k; };

/**
 * The cabinet and its trophies for a game: {tiers, x, y, h, src, trophies}. The cabinet is drawn as the cornice
 * (art rows 0..cornice-1) at (x, y), then art rows `src`..65 (the bottom `tiers` shelves and the base) under it.
 * `trophies`: [{id, frame, x, y, fresh}], each a 6 x 8 frame drawn at (x, y) in the room; `fresh` when it was earned
 * after the badge case was last opened. Badges past the 20th are not shown.
 */
export function shelfOf(game) {
  const badges = (Array.isArray(game && game.badges) ? game.badges : []).filter((id) => typeof id === "string");
  const seen = new Set(Array.isArray(game && game.trophySeen) ? game.trophySeen : badges);
  const tiers = shelfTiers(badges.length);
  const h = shelfHeight(tiers);
  const x = SHELF.x0, y = SHELF.foot + 2 - h; // (the art's last row, the shadow, is one below the feet)
  const src = SHELF.cornice + SHELF.tier * (SHELF.tiers - tiers);
  const trophies = badges.slice(0, SHELF_MAX).map((id, k) => {
    const shelf = Math.floor(k / SHELF.perTier), place = k % SHELF.perTier; // (shelf 0 is the bottom one)
    const top = y + SHELF.cornice + SHELF.tier * (tiers - 1 - shelf);
    return { id, frame: trophyFrame(id), x: x + SHELF.spot0 + SHELF.spotStep * place, y: top + 1, fresh: !seen.has(id) };
  });
  return { tiers, x, y, h, src, trophies };
}

/** Whether a tap at (x, y) in the room is on the cabinet. */
export function onShelf(game, x, y) {
  const s = shelfOf(game);
  return x >= s.x && x < s.x + SHELF.w - 2 && y >= s.y && y <= SHELF.foot + 2;
}
