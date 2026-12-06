// The village's day, night and weather, in one place, so the village (habitat.js), the full-screen farm (farmpage.js)
// and the fishing pond (fishing-ui.js) always agree. The owner, 2026-11-28: "The farming and the fishing mini game
// windows should follow the day night cycle." Rules only, no page code (the tests run it without a browser);
// daylight-ui.js does the drawing.
//
// The village's art is drawn by day, and the night is a shade laid over it, with the lights glowing on top. The pond's
// backdrops (game-art/habitat/<scene>/) are mostly drawn by night instead, so for them the day is made the other way
// round: each colour is "relit" from the dim violet night it was painted under to plain daylight (`relightPixel`), lit
// windows and lamps go dark glass, and the sky is the village's daytime blue. Dusk is in between: a warm light, the
// windows already lit. A layer painted in the village's day colours (Lantern bay's quay props: DAY_PAINTED) is treated
// as the village is: as drawn by day with its lamps off, under the night's shade after dark with its lamps bright.

/** The hour of the day as a number (9.5 is half past nine), on this device's clock: the village's clock. */
export const hourOf = (d = new Date()) => d.getHours() + d.getMinutes() / 60;
/** Night: 8 in the evening to 6 in the morning (the creature sleeps, the lamps are lit). */
export const isNight = (hour) => hour < 6 || hour >= 20;
/** How dark it is at night: the strength of the night's shade over the village. */
export const NIGHT_DARK = 0.55;
/** The night's shade at `hour`, 0 by day to NIGHT_DARK at night, with a dusk (from 6 in the evening) and a dawn (to
 * half past seven) in between. */
export function darkAt(hour) {
  return isNight(hour) ? NIGHT_DARK : hour > 18 ? (hour - 18) * 0.22 : hour < 7.5 ? (7.5 - hour) * 0.3 : 0;
}
/** The same as a share, 0 (day) to 1 (night): how far the lights are up. */
export const nightShare = (hour) => darkAt(hour) / NIGHT_DARK;
// Rain comes as showers (the owner, 2026-11-30: "It also seems like it rains far too much in the game"). It used to rain
// all day long on one day in four. Now most days are dry; on about one day in four a single shower of an hour and a half
// to three hours passes, and on about one day in fourteen a longer storm of four to six hours; never more than one
// spell a day. Seeded by the date and the hour, so everyone sees the same weather at the same time (weather, not a
// glitch). Rain is only seen: no catch, crop or reward depends on it.
export const SHOWER_DAYS = 0.24, STORM_DAYS = 0.07;
const dayHash = (key, n) => { const x = Math.sin(key * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
/** The day's spell of rain, or null on a dry day: { start, end (hours, 0-24), storm }. `salt`: another place's own
 * extra weather (a stormy tarn), drawn apart from the village's. */
export function rainSpell(d = new Date(), salt = 0) {
  const key = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate(), r = dayHash(key, 1 + salt * 11);
  if (r < STORM_DAYS) { const start = 6 + dayHash(key, 2 + salt * 11) * 13; return { start, end: Math.min(24, start + 4 + dayHash(key, 3 + salt * 11) * 2), storm: true }; }
  if (r < STORM_DAYS + SHOWER_DAYS) { const start = 7 + dayHash(key, 4 + salt * 11) * 14; return { start, end: Math.min(24, start + 1.5 + dayHash(key, 5 + salt * 11) * 1.5), storm: false }; }
  return null;
}
/** Is it raining at `d` (the village's weather; `salt`: a place's own extra spell)? */
export function rainyOn(d = new Date(), salt = 0) {
  const s = rainSpell(d, salt), h = d.getHours() + d.getMinutes() / 60;
  return !!s && h >= s.start && h < s.end;
}

/** The night's shade (laid over the whole scene at `darkAt`), and the grey of a rainy sky over it. */
export const NIGHT_RGB = [20, 12, 48];
export const RAIN_SHADE = "rgba(44, 54, 74, 0.12)"; // (a thin veil over the cool tint, daylight-ui.js RAIN_TINT)
/** The sky by day and at dusk, top to bottom (the room's window has the same). */
export const SKY = { day: ["#6fb4e8", "#cfeaff"], dusk: ["#5a4a8a", "#f0a070"] };

/** The three looks of a backdrop drawn by night, and between which two of them (and how far) a moment falls:
 * share 0 is the day, 0.5 the dusk, 1 the night as drawn. */
export const LOOKS = ["day", "dusk", "night"];
export function lookMix(share) {
  const s = Math.max(0, Math.min(1, share));
  return s <= 0.5 ? { from: "day", to: "dusk", t: s / 0.5 } : { from: "dusk", to: "night", t: (s - 0.5) / 0.5 };
}

// ---- relighting a picture drawn by night ----
/** The light the night backdrops were painted under (dim, blue-violet), per channel. */
export const NIGHT_LIGHT = [0.42, 0.40, 0.70];
/** A lit window or lamp by day: dark glass. */
export const GLASS = [70, 86, 112];
const DUSK_LIGHT = [1, 0.78, 0.7]; // (a warmer, dimmer light than the day's)
/** A lit window, a lamp, a lantern: a warm, bright colour (hue orange to yellow; fairly strong, or a pale glow at full
 * brightness). `minV`: how bright it must be (a layer in day colours asks more, so sunlit wood isn't taken for a lamp). */
export function litPixel(r, g, b, minV = 0.72) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (mx < minV * 255 || !d || d / mx < (mx >= 0.95 * 255 ? 0.15 : 0.35)) return false;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h /= 6;
  if (h < 0) h += 1;
  return h >= 0.05 && h <= 0.17;
}
/** One colour of a night backdrop as it looks by `look` ("day" or "dusk"): [r, g, b]. Never more saturated than it was
 * drawn (so warm browns don't turn yellow): the relit colour keeps its hue and brightness, with the old saturation. */
export function relightPixel(r, g, b, look) {
  if (litPixel(r, g, b)) return look === "dusk" ? [r, g, b] : GLASS.slice();
  const out = [r, g, b].map((v, i) => Math.min(255, (v / NIGHT_LIGHT[i]) * 0.92 * (look === "dusk" ? DUSK_LIGHT[i] : 1)));
  const s0 = sat(r, g, b), s1 = sat(...out), v1 = Math.max(...out);
  return out.map((v) => Math.round(s1 > s0 ? v1 - (v1 - v) * (s0 / s1) : v));
}
const sat = (r, g, b) => { const mx = Math.max(r, g, b); return mx ? (mx - Math.min(r, g, b)) / mx : 0; };
/** One colour of a backdrop layer in a look (LOOKS), by how it was painted (`painted`: "night", or "day" for a layer in
 * the village's day colours: as drawn by day, its lamps off; the night's shade after dark, half of it at dusk, its lamps
 * left bright). */
export function lookPixel(r, g, b, look, painted = "night") {
  if (painted !== "day") return look === "night" ? [r, g, b] : relightPixel(r, g, b, look);
  if (litPixel(r, g, b, 0.9)) return look === "day" ? GLASS.slice() : [r, g, b];
  const a = look === "day" ? 0 : look === "dusk" ? NIGHT_DARK / 2 : NIGHT_DARK;
  return [r, g, b].map((v, i) => Math.round(v + (NIGHT_RGB[i] - v) * a));
}
/** A whole picture's pixels (RGBA, as canvas getImageData gives them) in a look, in place; see-through pixels
 * untouched. */
export function relightPixels(data, look, painted = "night") {
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const [r, g, b] = lookPixel(data[i], data[i + 1], data[i + 2], look, painted);
    data[i] = r; data[i + 1] = g; data[i + 2] = b;
  }
  return data;
}
/** The backdrop layers painted in the village's day colours (the rest of every backdrop is painted by night). */
export const DAY_PAINTED = { harbour: ["mid"] };
export const paintedAs = (scene, layer) => ((DAY_PAINTED[scene] || []).includes(layer) ? "day" : "night");
/** A "#rrggbb" colour relit for `look` ("night" leaves it as it is). */
export function relightHex(hex, look) {
  if (look === "night") return hex;
  const n = parseInt(hex.slice(1, 7), 16);
  const [r, g, b] = relightPixel((n >> 16) & 255, (n >> 8) & 255, n & 255, look);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** The lights in each pond backdrop that glow after dark, in the backdrop's own pixels: [x, y, radius, strength]
 * (found from the art: Lantern bay's lighthouse, clock face and quay lamps, the shore's lighthouse, the city park's
 * street lamps, the night woods' glowing mushrooms). A backdrop not listed has only its painted lights. */
export const SCENE_LIGHTS = {
  harbour: [[20, 58, 22, 0.55], [140, 61, 12, 0.3], [98, 86, 22, 0.55], [278, 86, 22, 0.55]],
  shore: [[57, 68, 20, 0.5]],
  meadow: [[94, 90, 16, 0.45], [226, 90, 16, 0.45]],
  forest: [[43, 110, 10, 0.3], [96, 114, 9, 0.25], [232, 114, 9, 0.25], [281, 110, 10, 0.3]],
};
