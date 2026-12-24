// Adventure mode: an area's own look decides its light (prototype adv_light; the owner's pick B, 2026-12-23).
//
// How it was (and is, with the switch off): Adventure plugs into the battle screen as a battle between two people
// does, so it took that battle's rule by accident: the hour and the rain come from the arena's seed (lighting.js
// battleSky `shared`). So about one outdoor area in eight was drawn as night and one in eight half dark, whatever its
// look was called, and a cave whose look is "dark" was lit as if outdoors.
//
// With the switch on, the look the area wears this visit (advareas.js `variants`, pickVariant) decides, the same at
// any hour on any device: a day look by day (the hour picked from the day's hours by the area's seed, so runs still
// differ), a dusk look at dusk, a night look at night (night looks come on later loops, as the plan says), a warm
// look by day under its warm glow, and a dark, dim or purple look indoors, lit by its own lamps. It rains only where
// the look says rain or storm. The air that is weather (snowfall, blown dust, slanting rain, mist, steam, ash) is drawn
// only in a look with that weather, and the air that belongs to daylight (a rainbow, the shimmer of heat, birds'
// shadows on the ground) or to the dark (fireflies) only then. The first area of a player's first run is always by day.
//
// Only the drawing: the battle is the same at any setting. Pure rules, no page code (the tests run it without a browser).
import { AREAS, pickVariant } from "./advareas.js";

/** The hours a day look may fall at, picked by the area's seed: morning to mid afternoon, never dark. */
export const DAY_HOURS = [9, 11, 13, 13, 15];
/** Dusk: the sun low and warm, the lamps just lit, the ground still plain to read (daylight.js darkAt: about a third of night). */
export const DUSK_HOUR = 18.8;
export const NIGHT_HOUR = 22;
const INDOOR = { dim: 1, dark: 1, purple: 1 };
const AMBIENT = { cave: [92, 104, 150], purple: [104, 88, 140], other: [96, 84, 92], inside: [184, 162, 146] }; // (inside: an outdoor area's rooms and caves, dim and warm, never dungeon-dark: there are things to find in them)
const seedHash = (n, k) => { const x = Math.sin((Number(n) || 0) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

/** The look an area wears this visit: { id, light, weather }. `first`: the first area of a player's first run, always
 * by day (its weather kept). `mixed`: prototype adv_looks, as the map was dressed (advareas.js pickVariant). */
export function lookOf(area, seed = 0, loop = 0, { first = false, mixed = false } = {}) {
  const row = AREAS[area];
  if (!row) return null;
  const v = pickVariant(area, seed, loop, mixed) || {};
  const light = v.light || row.light || "day", weather = v.weather || row.weather || "none";
  const look = { id: v.id || null, light: first && !INDOOR[light] ? "day" : light, weather };
  if (v.glow >= 0 && look.light === "warm") look.glow = v.glow; // (a warm look's orange glow, as a share of the usual: the battle screen's)
  return look;
}

/** The sky over an area in that look, as lighting.js battleSky gives it: { indoor, hour, rain, ambient? }. `inside`:
 * the creature is in one of an outdoor area's insides (Cíbola's temple and caves): no sun, no sunbeams, no rain, its
 * lamps lit, whatever the look outside. */
export function lookSky(map, look, { inside = false } = {}) {
  const light = look && look.light, theme = map && map.theme;
  if (inside) return { indoor: true, hour: 22.5, rain: false, ambient: AMBIENT.inside };
  if (INDOOR[light]) return { indoor: true, hour: 22.5, rain: false, ambient: light === "purple" ? AMBIENT.purple : theme === "cave" ? AMBIENT.cave : AMBIENT.other };
  const hour = light === "night" ? NIGHT_HOUR : light === "dusk" ? DUSK_HOUR : light === "warm" ? 13
    : DAY_HOURS[Math.floor(seedHash(map && map.seedNum, 1) * DAY_HOURS.length)];
  return { indoor: false, hour, rain: !!look && (look.weather === "rain" || look.weather === "storm") };
}

/** The air that is weather, and the weather each one is. */
export const WEATHER_AIR = { snowfall: ["snow"], slanting_rain: ["rain", "storm"], mist: ["fog"], steam_column: ["steam"], ash: ["ash"], dust: ["dust"], flash: ["storm"] };
/** The air that is seen only by daylight (not in a night look), and the air of the dark (not in a day or warm look). */
export const DAY_AIR = { rainbow: 1, heat_shimmer: 1, gull_shadow: 1 };
export const DARK_AIR = { firefly: 1 };
/** Whether an area's air `id` is drawn in `look`. An air is weather in an area only if one of the area's looks has
 * that weather (the dungeon's dust is its own air, in every look); then it shows only in such a look. Daylight's air
 * is left out at night, the dark's by day. */
export function airOn(area, id, look) {
  const row = AREAS[area], is = WEATHER_AIR[id];
  if (!row || !look) return true;
  if (DAY_AIR[id] && look.light === "night") return false;
  if (DARK_AIR[id] && (look.light === "day" || look.light === "warm")) return false;
  if (!is) return true;
  if (!row.variants.some((v) => is.includes(v.weather))) return true;
  return is.includes(look.weather);
}
