// The time of year's theme over the game's outdoor places (prototype "winter_theme"; the owner, 2026-12-23: "We should
// also add weather to our game ... you have it themes, so like maybe there's a fall one, there's a winter one. Right now,
// let's just get the winter one done"). Pure: which theme is on for a date and what it brings (theme-ui.js draws it,
// habitat.js asks for it). Looks only: no reward, crop, order, save or sync depends on it, and the farm's own weekly
// seasons (farm.js seasonOf) are another thing and stay as they are.
//
// Another theme is one more row in THEMES. What a row says:
//   from, to   its first and last day, [month, day], the same every year (a theme may run over New Year)
//   snow       snow falls (in place of the village's rain) and lies on the ground, icicles and snow on the roofs
//   parts      things that are there for only some of its days: { id: { from, to } }

import { feature } from "../prototype.js";

export const THEMES = [
  { id: "winter", from: [12, 1], to: [2, 29], snow: true,
    parts: { christmas: { from: [12, 1], to: [1, 6] } } }, // (the tree, the Santa hats)
];

/** Is `d` one of the days `from` to `to` (both counted; [month, day], over New Year when `to` comes before `from`)? */
export function within(d, { from, to }) {
  const day = (d.getMonth() + 1) * 100 + d.getDate(), a = from[0] * 100 + from[1], b = to[0] * 100 + to[1];
  return a <= b ? day >= a && day <= b : day >= a || day <= b;
}
/** The theme for the day `d` by the calendar alone, with its parts for that day: { id, snow, christmas: true/false },
 * or null on an ordinary day. */
export function themeOn(d = new Date()) {
  const row = THEMES.find((x) => within(d, x));
  if (!row) return null;
  const parts = Object.fromEntries(Object.entries(row.parts || {}).map(([id, p]) => [id, within(d, p)]));
  return { id: row.id, snow: !!row.snow, ...parts };
}

/** The Settings switch "Winter decorations": on unless switched off, kept on this device (as the lighting's is). */
export const DECOR_KEY = "tamkeen.themeOff";
export function decorationsOn() { try { return localStorage.getItem(DECOR_KEY) !== "1"; } catch { return true; } }
export function setDecorations(on) {
  try { if (on) localStorage.removeItem(DECOR_KEY); else localStorage.setItem(DECOR_KEY, "1"); } catch { /* private window */ }
  asked = -1e9; // (seen at once)
}

let asked = -1e9, answer = null;
/** The theme to show now, or null: the calendar's, with the prototype and the Settings switch on. Asked on every frame:
 * looked up again once a second. */
export function themeNow(ms = Date.now()) {
  if (Math.abs(ms - asked) < 1000) return answer;
  asked = ms;
  return (answer = feature("winter_theme") && decorationsOn() ? themeOn(new Date(ms)) : null);
}

const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** How hard it snows at `d`, SNOW_LIGHT (a few flakes) to 1: some hours light, others heavy, gliding from one hour to
 * the next. By the date and the hour, so everyone sees the same (as the rain: daylight.js). */
export const SNOW_LIGHT = 0.35;
export function snowfall(d = new Date()) {
  const hours = Math.floor(d.getTime() / 36e5 - d.getTimezoneOffset() / 60), k = d.getMinutes() / 60, s = k * k * (3 - 2 * k);
  const at = (n) => hash(n % 9973, 3);
  return SNOW_LIGHT + (1 - SNOW_LIGHT) * (at(hours) * (1 - s) + at(hours + 1) * s);
}

// ---------- snow on the ground ----------
/** What each ground becomes under snow. Paths, cobbles and sand stay swept clear, so the way round is as plain as ever. */
export const SNOWED = { grass: "snow", flowers: "snow", tall_grass: "snow" };
/** The still water that freezes over: the pond by the cottage (tiles, both ends counted), by its map's seed. The sea and
 * the trail's stream keep moving. */
export const FROZEN = { yard: { x0: 13, y0: 0, x1: 19, y1: 4 } };
const WET = new Set(["shallows", "deep_water"]);
/** The trees and small things drawn as their winter kind (battlemap.js PROPS), on the same foot. (The bare snowy tree
 * isn't among them: along the top of a scene, where these trees stand, only its trunk would show.) */
export const SNOWY = { tree_fruit: "pine_snowy", tree_round: "pine_snowy", tree_poplar: "pine_snowy", tree: "pine_snowy", tree_tall: "pine_snowy",
  tree_birch: "pine_snowy", tree_willow: "pine_snowy", pine: "pine_snowy", pine_tall: "pine_snowy", bush_flower: "bush", boulder_mossy: "boulder" };
const GREEN_DECALS = new Set(["tuft", "flowers"]);
/** Which of the snow's middle tiles to draw for tile `fill` (battlemap.js fillIndex): two of them have a twig or a stone
 * in them, which over a whole village read as dirt, so their plain neighbours stand in. */
export const cleanSnow = (fill) => (fill === 1 || fill === 3 ? fill - 1 : fill);
const DRIFT_EVERY = 0.16; // (the share of the open snow's squares with a drift lying on them)

const snowed = new WeakMap(); // map -> it under snow
/** A place's map (yard.js yardMap) as it is drawn under snow: its grass is snow, its trees snowy, drifts here and there.
 * For drawing only: where the creature walks is worked out from the map itself, and nothing here changes that one. */
export function snowMap(map) {
  let out = snowed.get(map);
  if (out) return out;
  const ground = (id) => SNOWED[id] || id;
  const pond = FROZEN[map.seed];
  const tiles = map.tiles.map((id, i) => {
    const x = i % map.cols, y = Math.floor(i / map.cols);
    return pond && WET.has(id) && x >= pond.x0 && x <= pond.x1 && y >= pond.y0 && y <= pond.y1 ? "ice" : ground(id);
  });
  const drifts = [];
  for (let y = 0; y < map.rows; y++) for (let x = 0; x < map.cols; x++) {
    const i = y * map.cols + x;
    if (tiles[i] !== "snow" || (map.propTiles && map.propTiles[i]) || hash(x + 1, y + 40) >= DRIFT_EVERY) continue;
    drifts.push({ id: "snowdrift", v: Math.floor(hash(x, y + 7) * 4), x: x * 16, y: y * 16 });
  }
  const at = (d) => tiles[Math.floor((d.y + 8) / 16) * map.cols + Math.floor((d.x + 8) / 16)];
  out = {
    ...map, base: ground(map.base), tiles,
    under: map.under && map.under.map((u) => u && u.map(ground)),
    props: map.props.map((p) => (SNOWY[p.id] ? { ...p, id: SNOWY[p.id] } : p)),
    decals: [...map.decals.filter((d) => at(d) !== "snow" && !GREEN_DECALS.has(d.id)), ...drifts], // (what grew in the grass is under the snow)
  };
  snowed.set(map, out);
  return out;
}
