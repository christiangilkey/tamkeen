// The Wellspring Glyph's chapter rewards (glyph.js CHAPTERS; the owner, 2026-11-28: "The Glyph Cave's chapter rewards,
// get those built", and his picks from the plan sent through the Main Chat). Pure: where each reward stands and what a
// tap on it means; glyphrewards-ui.js draws them, habitat.js puts them in the village, on the trail and in the cave.
//
//   500   Songs Return: songbirds come back to the village (on the roofs, the stalls, the well; now and then a pair flies
//         over), and the Muffles' musician and dancers, who aren't in the square before this chapter (the owner: "the bard
//         and the people dancing shouldn't be there until that chapter happens"), are back. Tap the musician: a tune.
//   1,000 The North Road: old stone steps between the trail's ruined pillars, up the hill to the Overlook: one window,
//         a grassy hilltop above the sea, with a telescope, a bench, the elder's hut and a waystone at the top of the path.
//         (At 2,000 until 2026-12-13, when it swapped places with the Lantern Tower: glyph.js CHAPTERS.)
//   1,500 The Story Circle: a campfire with log seats by the cottage, under the path. The village elder sits by it; in the
//         evening the fire is lit and the grocer and the tailor leave their stalls to listen. Tap the fire or the elder:
//         a story, a line at a time in his speech bubble, every word you know written out, the rest in the Muffles' script
//         (muffle-stories.js, in every language Tamkeen teaches).
//   2,000 The Lantern Tower: the lighthouse in Lantern Cove is lit (glyphcove.js).
//   3,000 The Glyph Awakens: the glyph's ring rises from the stone and turns in the air above it; the cave shines.
// Each reward is only to see and enjoy: never coins, never battle strength.

import { TILE } from "./battlemap.js";
import { HABITAT } from "./data.js";
import { STORIES } from "./muffle-stories.js";

const [W, H] = HABITAT.size;

// ---------- 500: Songs Return ----------
/** The Muffles who aren't in the village until Songs Return (muffles.js FOLK ids). */
export const SONG_FOLK = new Set(["musician", "dancer1", "dancer2"]);
/** Where the songbirds perch in the village (world px: the bird's feet): the cottage's roof, the round tree, the stalls'
 * awnings, the well, the tavern's roof and the hall's. `flip`: it faces left. */
export const PERCHES = [
  { x: 44, y: 9 }, { x: 92, y: 12, flip: true }, { x: 350, y: 10 }, { x: 378, y: 22, flip: true }, { x: 474, y: 22 },
  { x: 436, y: 77, flip: true }, { x: 560, y: 6 }, { x: 604, y: 9, flip: true }, { x: 690, y: 6 }, { x: 742, y: 12, flip: true },
];
/** A bird's frame: 0 sitting, 1 singing (its beak open, a while now and then), 2-3 flying. */
export function perchFrame(k, now) {
  const t = (now / 1000 + k * 1.7) % 9; // (each sings for a moment every 9 s or so, not all at once)
  return t < 1.2 ? (Math.floor(now / 160) % 2 ? 1 : 0) : 0;
}
/** The pair of birds flying over the village now (one crossing every 14 s, left to right or back): [{x, y, frame, flip}]
 * in world px, or [] between crossings. `width`: the field's. */
export function flyers(now, width) {
  const T = 14000, cross = 4200;
  const n = Math.floor(now / T), t = now % T;
  if (t > cross) return [];
  const k = t / cross, ltr = n % 2 === 0;
  const x = ltr ? -20 + k * (width + 40) : width + 20 - k * (width + 40);
  const y = 22 + (n % 3) * 9 + Math.sin(k * 9) * 3;
  const frame = 2 + (Math.floor(now / 120) % 2);
  return [{ x, y, frame, flip: !ltr }, { x: x - (ltr ? 14 : -14), y: y + 6, frame: 5 - frame, flip: !ltr }];
}
/** Where the birds are on the first visit after the chapter (`k` 0..1 through the flight in): flying in from the west
 * to their perches. */
export function arriving(p, i, k) {
  const e = Math.min(1, Math.max(0, k * 1.25 - i * 0.04));
  const sx = p.x - 220 - i * 18, sy = -12 - (i % 3) * 8;
  return { x: sx + (p.x - sx) * e, y: sy + (p.y - sy) * e - Math.sin(e * Math.PI) * 14, landed: e >= 1 };
}
// (Tap the musician: game.js sfx "lute" plays his tune.)

// ---------- 1,500: The Story Circle ----------
/** The campfire (its foot's middle; game-art/glyph/campfire.png, 4 frames of 16 x 16: out, then 3 of flames) and its
 * three log seats (game-art/glyph/log.png, 16 x 8): in the yard under the path, east of the garden. */
export const FIRE = { x: 248, y: 122 };
// (the left log and its listener 8 px nearer the fire since the path south to Lantern Cove runs past it, column 13: glyphcove.js)
export const LOGS = [{ x: 232, y: 120 }, { x: 272, y: 120, flip: true }, { x: 248, y: 135 }];
/** Where the grocer and the tailor sit to listen in the evening (the elder's seat, behind the fire: muffles.js FOLK). */
export const LISTENERS = { grocer: { x: 230, y: 116, dir: 1 }, tailor: { x: 274, y: 116, dir: -1 } };
/** Evening: the fire is lit and the listeners come (from 6 in the evening to 6 in the morning). */
export const evening = (hour) => hour >= 18 || hour < 6;
/** Where the creature stands to hear a story: in front of the fire. */
export const FIRE_FRONT = { x: 248, y: 142 };
/** Whether a tap in the yard is on the story circle (the fire, its logs or the elder). */
export const onCircle = (x, y) => x >= FIRE.x - 24 && x <= FIRE.x + 34 && y >= FIRE.y - 26 && y <= FIRE.y + 16; // (west: up to the path south)
/** A story for this language (`n`: how many have been told; they take turns), or null when there are none in it. */
export function storyFor(lang, n = 0) {
  const list = STORIES[lang];
  if (!list || !list.length) return null;
  return list[((n % list.length) + list.length) % list.length];
}

// ---------- 1,000: The North Road ----------
/** The steps up the hill between the trail's two ruined pillars (game-art/glyph/steps.png, 32 x 32: its foot's middle,
 * on the grass under the hill's face), where the creature stands to climb them, and what a tap finds them by. */
export const STEPS = { x: 456, y: 34 };
export const STEPS_FOOT = { x: 456, y: 42 };
export const onSteps = (x, y) => x >= STEPS.x - 18 && x <= STEPS.x + 18 && y >= STEPS.y - 32 && y <= STEPS.y + 12;

// The Overlook: one window (20 x 9). h the rocky crest at the cliff's edge, w the sea far below, s its shallows by the
// rocks, g grass, f flowers, t tall grass, d the path (down to the trail).
const OVERLOOK = [
  "hhhhhhwwwwwwwwwwwwww",
  "hhhhhhhswwwwwwwwwwww",
  "hhhhhhhhhhhhhhhhhhhh",
  "ggggggfggggggggfgggg",
  "ggggggggggffggggggtg",
  "tgggggggggddgggggttt",
  "ttgggggggddggggggttt",
  "ggggggfggddgggfggggg",
  "gggggggggddggggggggg",
];
const OVERLOOK_LETTERS = { h: "high", w: "deep_water", s: "shallows", g: "grass", f: "flowers", t: "tall_grass", d: "dirt" };
const OVERLOOK_PROPS = [
  { id: "pine", x: 6, y: 3, w: 2 }, { id: "bush_flower", x: 8, y: 3 }, { id: "tree_birch", x: 18, y: 6, w: 2 },
  { id: "rock_big", x: 0, y: 7, w: 2 }, { id: "bench", x: 15, y: 4, w: 2 }, { id: "bush", x: 13, y: 8 },
];
const OVERLOOK_DECALS = [
  { id: "flowers", v: 2, x: 60, y: 120 }, { id: "tuft", v: 1, x: 120, y: 66 }, { id: "pebbles", v: 0, x: 196, y: 104 },
  { id: "flowers", v: 4, x: 232, y: 126 }, { id: "tuft", v: 0, x: 286, y: 72 },
];
/** The hand-drawn pieces on the Overlook (feet, px): the elder's hut (game-art/glyph/hut.png, 48 x 48), the telescope
 * (game-art/glyph/telescope.png, 16 x 24) by the crest, and the waystone at the top of the path (always lit). */
export const HUT = { x: 40, y: 72, w: 48 };
export const TELESCOPE = { x: 200, y: 62 };
export const OVERLOOK_WAYSTONE = { x: 186, y: 96 };
/** Where its feet may be; where it comes in (up the path from the trail) and walks to. */
export const OVERLOOK_WALK = { x0: 8, x1: W - 8, y0: 3 * TILE + 4, y1: H - 4 };
export const OVERLOOK_IN = { x: 10 * TILE, y: H - 5 };
export const OVERLOOK_UP = { x: 10 * TILE, y: 6 * TILE + 4 };
export const TELESCOPE_FRONT = { x: TELESCOPE.x - 2, y: TELESCOPE.y + 10 };

const made = {};
/** The Overlook as a battle map (battlemap.drawCorners draws its ground, as glyphcave.js trailMap). */
export function overlookMap() {
  if (made.map) return made.map;
  const cols = OVERLOOK[0].length;
  const tiles = [];
  for (const row of OVERLOOK) for (const ch of row) tiles.push(OVERLOOK_LETTERS[ch] || "grass");
  const propTiles = tiles.map(() => null);
  const props = OVERLOOK_PROPS.map((p) => ({ ...p, w: p.w || 1 }));
  for (const p of props) for (let k = 0; k < p.w; k++) propTiles[p.y * cols + p.x + k] = p.id;
  made.map = {
    seed: "overlook", seedNum: 20261129, theme: "village", cols, rows: OVERLOOK.length, width: cols * TILE, height: H, base: "grass",
    light: "day", tiles, propTiles, under: tiles.map(() => null), props: props.sort((a, b) => a.y - b.y || a.x - b.x),
    decals: OVERLOOK_DECALS, ornaments: [], hazards: [], secrets: [], roofs: [],
  };
  return made.map;
}
const WALKABLE = new Set(["grass", "dirt", "flowers", "tall_grass"]);
/** The Overlook's squares the creature can't walk on: the crest and the sea, the props' feet, the hut, the telescope,
 * the waystone. */
export function overlookBlocked(cellKeyOf) {
  const out = new Set();
  const m = overlookMap();
  const inBox = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  for (let y = OVERLOOK_WALK.y0; y <= OVERLOOK_WALK.y1; y += 2) {
    for (let x = OVERLOOK_WALK.x0; x <= OVERLOOK_WALK.x1; x += 2) {
      const i = Math.floor(y / TILE) * m.cols + Math.floor(x / TILE);
      const piece = inBox(x, y, HUT.x - 22, HUT.y - 14, HUT.x + 22, HUT.y + 2)
        || inBox(x, y, TELESCOPE.x - 5, TELESCOPE.y - 6, TELESCOPE.x + 5, TELESCOPE.y + 2)
        || inBox(x, y, OVERLOOK_WAYSTONE.x - 6, OVERLOOK_WAYSTONE.y - 6, OVERLOOK_WAYSTONE.x + 6, OVERLOOK_WAYSTONE.y + 2);
      if (!WALKABLE.has(m.tiles[i]) || m.propTiles[i] || piece) out.add(cellKeyOf({ x, y }));
    }
  }
  return out;
}
/** What a tap on the Overlook means: "down" (back to the trail: the path at the bottom), "telescope", "hut",
 * "waystone", or "ground". */
export function tapOverlook(x, y) {
  if (y >= H - 20 && Math.abs(x - OVERLOOK_IN.x) <= 22) return { kind: "down" };
  if (Math.abs(x - TELESCOPE.x) <= 9 && y <= TELESCOPE.y + 3 && y >= TELESCOPE.y - 26) return { kind: "telescope" };
  if (Math.abs(x - HUT.x) <= 24 && y <= HUT.y + 3 && y >= HUT.y - 46) return { kind: "hut" };
  if (Math.abs(x - OVERLOOK_WAYSTONE.x) <= 7 && y <= OVERLOOK_WAYSTONE.y + 2 && y >= OVERLOOK_WAYSTONE.y - 30) return { kind: "waystone" };
  return { kind: "ground" };
}

// ---------- 3,000: The Glyph Awakens ----------
/** The ring that rises from the glyph stone (game-art/glyph/ring.png, 4 frames of 24 x 24, turning): its middle when
 * risen (in the cave's px), and where it starts (the stone's carved ring, glyphcave.js GLYPH_SIGN). */
export const RING = { x: 158, y: 24, from: { x: 157, y: 56 }, size: 24 };
/** The ring's middle `k` (0..1) through its first rise, then a slow bob. */
export function ringAt(now, k = 1) {
  const e = 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
  const bob = Math.sin(now / 700) * 1.5 * e;
  return { x: RING.from.x + (RING.x - RING.from.x) * e, y: RING.from.y + (RING.y - RING.from.y) * e + bob };
}

// ---------- the moments (a reward's first showing, once per device) ----------
/** How long each chapter's moment lasts (ms): the birds flying in, the fire catching, the steps uncovered, the ring
 * rising. */
export const MOMENT_MS = { songs: 4200, stories: 2600, north: 2600, awaken: 4000, lighthouse: 4200 };
