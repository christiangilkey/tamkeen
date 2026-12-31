// The great ways in (prototype grand_ways; Chris, 2026-12-30, of the old ones: "It just looks like 2 normal trees. There's no way
// anyone's gonna find that", and of the new: "Yes, those new entrances look amazing"): the Silat's willow, a dark door between its
// roots, and the Nasnas' stone arch, shut by thorns; the Static's keep, a double door in the front of a building, and the Mumbler's sunken gate in the back wall of a hall, water running down
// beside its steps. One thing each, solid, with steps up its middle; the flashcards open it, one
// walks up, a little smaller with every step (way-depth.js), and in. Rules and measures only; bossplace-grand-draw.js draws them.
// Laid over a boss's row in bossplaces.js PLACES; every px from the way in's own spot, tiles as [dx, dy] from its own.
const rows = (half, ...dys) => dys.flatMap((dy) => Array.from({ length: half * 2 + 1 }, (_, k) => [k - half, dy]));
export const GRAND = {
  silat: { enter: "willow", tall: 150, way: { look: "big_willow", room: [6, 4], solid: rows(4, 0, -1, -2) } },
  nasnas: { enter: "archway", tall: 136, stones: true, way: { look: "big_arch", wide: 0, room: [6, 3], solid: rows(5, 0, -1), ready: "Walk in when you're ready.", go: "Walk in" } },
  static: { enter: "keep", tall: 130, way: { look: "big_keep", room: [4, 5], solid: rows(4, 0, -1, -2, -3, -4, -5), find: "Find the keep", away: "The keep is on the floor above.",
    title: "Pulling the doors open", wake: "Pull the doors open · {0} cards", wake1: "Pull the doors open · 1 card", shield: "The shield is up: answer {0} flashcards to pull the doors open.", shield1: "The shield is up: answer a flashcard to pull the doors open.",
    open: "The doors are open.", woke: "The doors are closing. Run!", tell: "These doors fall shut behind whoever goes in, and nobody opens them from inside.", tellChests: "These doors fall shut behind whoever goes in, and nobody opens them from inside: open your chests first." } },
  mumbler: { enter: "sunken", tall: 200, inWall: true, way: { look: "big_gate", room: [5, 4], solid: rows(5, 0, -1, -2, -3, -4), light: 120, find: "Find the sunken gate", away: "The sunken gate is on the floor above.", line: "The gate {0}/{1}", count: "The gate: {0} of {1} flashcards", woke: "Up the steps. Quietly!", ready: "Walk in when you're ready.", go: "Walk in" } }, // (a map with no wall for it keeps the old stair, and the stair's words)
  ifrit: { enter: "volcano", tall: 250, big: true, way: {} },
};
/** The volcano (Chris, 2026-12-30: "It should be more epic looking, and you should be able to walk up a path to get to it"): its picture's
 * foot, the middle of the stair's lowest edge, lies `foot` px above the way in's own row, behind the lava one cools. solid: how far it
 * reaches left and right in each row of tiles, from the foot up; lane: the stair, really walked, its tiles and its px. */
export const VOLCANO = {
  solid: [[-5, 7], [-6, 8], [-6, 8], [-6, 8], [-6, 7], [-6, 7], [-5, 6], [-4, 5], [-3, 4], [-3, 3], [-2, 2]],
  lane: { half: 1, rows: 9 }, up: 139, wide: 54, narrow: 42, n: 9, bridge: 4, pool: 8,
};
/** Its stair, from the foot at (x, foot). */
export const stairUp = (l) => ({ x: l.x, foot: l.foot, top: l.foot - VOLCANO.up, wide: VOLCANO.wide, narrow: VOLCANO.narrow, n: VOLCANO.n });
/** The steps up into each, by `enter`: from the foot to the threshold (px up), as wide as the lane there. */
export const LANES = { willow: { up: 30, wide: 56, narrow: 40, n: 4 }, archway: { up: 54, wide: 56, narrow: 42, n: 8 }, keep: { up: 16, wide: 40, narrow: 36, n: 2 },
  sunken: { from: 47, up: 117, wide: 48, narrow: 32, n: 7 } }; // (from: its steps begin this far up, behind the basin one wades through)
/** The sunken gate: `wall` rows of the hall's rock behind it, `deep` rows of its basin, in a niche of its own; `front`: rows of free floor before it. */
export const SUNKEN = { half: 5, deep: 5, wall: 8, narrow: 4, front: 6 };
/** The lane as way-depth.js wants it; `way`: the way in's own spot. */
export const laneOf = (enter, way) => { const l = LANES[enter]; return l ? { x: way.x, foot: way.y - (l.from || 0), top: way.y - l.up, wide: l.wide, narrow: l.narrow, n: l.n } : null; };
/** The row with its great way in, or as it was. */
export const grand = (row, boss) => (row && Object.hasOwn(GRAND, boss) ? { ...row, ...GRAND[boss], way: { ...row.way, ...GRAND[boss].way } } : row);
