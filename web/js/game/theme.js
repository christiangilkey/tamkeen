// The time of year's theme over the game's outdoor places (prototype "winter_theme"; the owner, 2026-12-23: "We should
// also add weather to our game ... you have it themes, so like maybe there's a fall one, there's a winter one. Right now,
// let's just get the winter one done"). Pure: which theme is on for a date and what it brings (theme-ui.js draws it,
// snowmap.js lays the snow, habitat.js asks). Looks only: no reward, crop, order, save or sync depends on it, and the farm's own weekly
// seasons (farm.js seasonOf) are another thing and stay as they are.
//
// Another theme is one more row in THEMES. What a row says:
//   from, to   its first and last day, [month, day], the same every year (a theme may run over New Year)
//   snow       snow falls (in place of the village's rain) and lies on the ground, the trees and the roofs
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
export const DECOR_EVENT = "tamkeen:theme";
export function decorationsOn() { try { return localStorage.getItem(DECOR_KEY) !== "1"; } catch { return true; } }
export function setDecorations(on) {
  try { if (on) localStorage.removeItem(DECOR_KEY); else localStorage.setItem(DECOR_KEY, "1"); } catch { /* private window */ }
  asked = -1e9; // (seen at once)
  if (typeof window !== "undefined") window.dispatchEvent(new Event(DECOR_EVENT)); // (the top bar's logo: components/brandhat.js)
}

/** The theme's own pictures that are drawn (paths under web/game-art/). What isn't listed isn't asked for and doesn't show:
 * the snowball fight, the tree and the hats each wait for theirs (tests/js/theme.test.mjs checks the files). */
export const PIECES = new Set([
  "festival/xmas_tree.png",
  "festival/snowball.png",
  "festival/muffle_santa_hat.png",
  "festival/santa_hat_icon_64.png", "festival/santa_hat_icon_128.png", "festival/santa_hat_icon_256.png",
]);

/** Whether there is a theme these days at all, switched on or not (and so whether Settings shows its switch). */
export const themeDue = (d = new Date()) => feature("winter_theme") && !!themeOn(d);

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
