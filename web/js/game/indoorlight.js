// Light inside buildings (prototype "indoor_lighting"; the owner, 2026-11-30: "I feel like there should be lighting
// effects inside as well, in the tavern, in the battle building, maybe we need a system for how light works inside
// buildings"). The rules only, no page code (the tests run it without a browser); indoor-ui.js draws them with the
// outdoor lighting's light map (lighting-ui.js), so every art pixel inside is lit as one sharp block too.
//
// How light works inside: every building lists its lights (PLACES: fires, candles, lamps, the windows the sun comes in by
// that let the day in); the room's own light is the dimness of an interior plus whatever daylight its openings let in at
// this hour (the same clock and colours as outside: lighting.js gradeAt); fires flicker; a window lays a patch of sun on
// the floor that moves with the hour. The owner's choices are STYLE's letters (decision pictures indoor-decision-1..5).

import { gradeAt } from "./lighting.js";

/** The owner's picks (decision pictures indoor-decision-1..4, 2026-11-30, through the main chat: "build with your
 * recommended picks"): 1B cosy by day, 2B a gentle flicker, 3B a patch of sun on the floor, 4B a blue dark with warm
 * pools of firelight. The other letters stay, so a changed pick is one letter here. */
export const STYLE = { dim: "B", fire: "B", window: "B", night: "B" };

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (p, q, t) => p.map((v, i) => lerp(v, q[i], t));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** The colours of each kind of light: [rgb, how far it reaches (art px), how strong]. */
export const KINDS = {
  fire: { rgb: [255, 168, 88], r: 64, a: 0.85 },    // a hearth, a brazier: warm orange
  candle: { rgb: [255, 206, 140], r: 26, a: 0.6 },  // a candle, a sconce: softer, yellower
  lamp: { rgb: [255, 214, 150], r: 40, a: 0.7 },    // an oil lamp, a lantern
  crystal: { rgb: [150, 200, 255], r: 34, a: 0.6 }, // a glowing stone
};

// The buildings (in their own art's pixels). `open`: how much daylight comes in (0 none .. 1 as outside: the window and
// door area); `windows`: where the sun comes in, and `floor`, the row its patch falls on. No doors: the cottage's is
// in its back wall and shut but for the moment the creature goes out, the hall's is in the front wall below the view,
// so a patch of sun from either made no sense (the owner, 2026-11-30: "The light being let in from the door in the
// cottage doesn't make any sense"). What a door lets in is in the room's own light (`open`).
const WARM = { rgb: [255, 160, 88], soft: 0.62, wide: 1.25 }; // (the burrow's small lights: on its dark wood a paler one left a grey rim)
// (its mushrooms: a weak, paler shine, so that the red of their caps stays red)
const SHINE = { rgb: [255, 196, 150], soft: 0.36, wide: 1.1 };
export const PLACES = {
  // the cottage (room.js: 320 x 144; the hearth's fire is room.py FIRE_BOX, 36 x 32 at 28, 52)
  room: {
    open: 0.55,
    lights: [
      { kind: "fire", x: 46, y: 70, gy: 92 },
      { kind: "candle", x: 17, y: 35 }, { kind: "candle", x: 76, y: 35 },
    ],
    // (its glass: four panes between the thick bars, room.png; the floor meets the back wall at row 84)
    windows: [{ x0: 119, y0: 22, x1: 195, y1: 57, floorLine: 84, panes: [[119, 22, 154, 36], [158, 22, 195, 36], [119, 40, 154, 57], [158, 40, 195, 57]] }],
  },
  // the cottage as a burrow (burrow.js): the stove, the hanging lamps, a faint shine from the mushrooms, the round window's four panes
  burrow: {
    open: 0.5,
    air: [1.06, 0.9, 0.86], pane: { x: 152.5, y: 51, r: 27 }, // (the room's air a touch warmer, so that its dark brown never looks green; not what is seen through the glass)
    lights: [
      { kind: "fire", x: 201, y: 85, gy: 106, rgb: [255, 154, 86] },
      { kind: "lamp", x: 101, y: 37, ...WARM }, { kind: "lamp", x: 227, y: 44, ...WARM },
      ...[[58, 37], [27, 81], [63, 84], [121, 85], [252, 36], [268, 57], [262, 97], [302, 89]].map(([x, y]) => ({ kind: "candle", x, y, ...SHINE })),
    ],
    windows: [], // (its patch of sun is a drawn one: habitat.js, sunColour)
  },
  // the championship hall (hall.js: 20 x 9 tiles of 16; braziers 16 x 32 standing on their foot tile, the fire at the top)
  hall: {
    open: 0.12, // (no windows: only the open door at the bottom)
    lights: [{ kind: "fire", x: 56, y: 84, gy: 110 }, { kind: "fire", x: 264, y: 84, gy: 110 }],
    championLights: [{ kind: "fire", x: 56, y: 84, gy: 110 }, { kind: "fire", x: 296, y: 52, gy: 78 }],
    windows: [], // (only the door in the front wall, below the view: no patch of sun)
  },
  // the guild tavern (tavernrules.js: 400 x 200; FIRE 32 x 26 at 42, 89; FLAMES 5 x 7, the candles on the walls)
  tavern: {
    open: 0.3,
    lights: [
      { kind: "fire", x: 58, y: 100, gy: 122 },
      ...[[29, 61], [83, 61], [122, 49], [251, 49], [319, 87]].map(([x, y]) => ({ kind: "candle", x: x + 2, y: y + 3 })),
    ],
    // (its four panes, the art chat's window_*.png; the floor meets the wainscot at row 118)
    windows: [{ x0: 139, y0: 35, x1: 177, y1: 77, floorLine: 118, panes: [[139, 35, 156, 54], [160, 35, 177, 54], [139, 58, 156, 77], [160, 58, 177, 77]] }],
  },
};

// The dimness of an interior by day (decision 1): A as bright as outside, B cosy (a little dimmer, warmer), C moody.
const DIM = { A: { tint: [255, 255, 255], k: 0 }, B: { tint: [214, 186, 160], k: 0.55 }, C: { tint: [150, 122, 108], k: 0.85 } };
// Inside at night (decision 4): A as by day, B a blue dark (the village's night, a touch warmer), C nearly dark.
const NIGHTS = { A: null, B: [92, 96, 138], C: [44, 44, 66] };

/** The room's own light at `hour` (0-24): the light map's base colour [r, g, b]. `share`: daylight.js nightShare (0 day,
 * 1 night); `open`: how much daylight its openings let in. */
export function indoorAmbient(hour, share, open, style = STYLE) {
  const out = gradeAt(hour).amb; // (outside's light this hour)
  const d = DIM[style.dim] || DIM.B;
  // by day: outside's light, held back by the walls (less the more open the room), tinted warm by the room
  const held = d.k * (1 - open * 0.6);
  const day = mix(out, out.map((v, i) => (v * d.tint[i]) / 255), held);
  const nightRgb = NIGHTS[style.night];
  if (!nightRgb) return day.map(Math.round);
  return mix(day, nightRgb, clamp(share)).map((v) => Math.round(clamp(v, 0, 255)));
}

/** A fire's breath at `now` (ms): 1 steady, around it when it flickers (decision 2: A steady, B gentle, C lively).
 * Each light its own pace (`seed`). Still (1) with reduce motion. */
export function flicker(now, seed, style = STYLE, calm = false) {
  if (calm || style.fire === "A") return 1;
  const t = now / 1000, amt = style.fire === "C" ? 0.2 : 0.09;
  return 1 + amt * (0.6 * Math.sin(t * 7.3 + seed * 2.1) + 0.4 * Math.sin(t * 12.9 + seed * 5.3) * Math.sin(t * 1.7 + seed));
}

/** The lights of a place at this moment, as the light map wants them: [x, y, r, a, groundY?, rgb]. `k`: how far up the
 * lights are (they are lit all day indoors, brighter as the room darkens). */
export function placeLights(place, { now = 0, share = 0, style = STYLE, calm = false, champion = false } = {}) {
  const P = PLACES[place];
  if (!P) return [];
  const list = champion && P.championLights ? P.championLights : P.lights;
  const k = 0.55 + 0.45 * clamp(share); // (a fire by day still glows, but the room's own light outshines it)
  return list.map((l, i) => {
    const K = KINDS[l.kind], f = l.kind === "fire" || l.kind === "candle" ? flicker(now, i + 1, style, calm) : 1;
    return [l.x, l.y, Math.round(K.r * (l.wide || 1) * (0.97 + 0.03 * f) * 10) / 10, K.a * (l.soft || 1) * k * f, l.gy, l.rgb || K.rgb];
  });
}

/** The day's light through a window onto the floor (decision 3: A none, B a patch of sun, C a patch and a beam). The
 * owner, 2026-11-30: "the creature is walking in front of the light while the light is coming from the window but the
 * light is shown in front of the creature", and the patch should follow from the window: each pane of the glass is
 * cast onto the floor from the foot of the back wall (`floorLine`): a point `up` pixels above the floor line lands
 * `up * deep` rows into the room (the sun high: close to the wall; low: far out) and `up * slant` to the side (away from
 * the sun: one way in the morning, the other in the evening), so the window's light lies on the floor in front of it,
 * its panes and bars and all, longer and golden late in the day. At night a faint patch of moonlight, straight out.
 * Returns [{ quad: [[x, y] x 4], rgb, a, beam, from: the window }], one to each pane. indoor-ui.js draws them on the
 * floor, under whatever stands on it. */
export function windowLight(place, hour, share, style = STYLE) {
  const P = PLACES[place];
  if (!P || style.window === "A") return [];
  const h = ((hour % 24) + 24) % 24;
  const day = 1 - clamp(share), g = gradeAt(h);
  const lean = clamp((h - 12.5) / 5.5, -1, 1); // (-1 morning .. 1 evening)
  const golden = clamp(1 - Math.abs(h - 17.4) / 1.6);
  const rgb = day > 0.5 ? mix([255, 240, 210], [255, 188, 120], golden).map(Math.round) : [150, 170, 230];
  const a = day > 0.02 ? 0.42 * day * (0.6 + 0.4 * g.sun) + 0.14 * golden : 0.1 * clamp(share);
  if (!(a > 0.02)) return [];
  const sunny = day > 0.5;
  const deep = sunny ? lerp(0.95, 0.4, clamp(g.sun)) : 0.6, slant = sunny ? -lean * 0.55 : 0;
  const out = [];
  for (const w of P.windows) for (const [x0, y0, x1, y1] of w.panes) {
    const cast = ([x, y]) => { const up = w.floorLine - y; return [Math.round(x + up * slant), Math.round(w.floorLine + up * deep)]; };
    out.push({ quad: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(cast), rgb, a, beam: style.window === "C" && day > 0.3, from: w });
  }
  return out;
}

/** The sun through a window at `hour`, for a patch that is drawn (the burrow's): { rgb, a } as windowLight's, or null. */
export function sunColour(hour, share, style = STYLE) { const p = windowLight("room", hour, share, style)[0]; return p ? { rgb: p.rgb, a: p.a } : null; }

/** The tavern's window by the time of day (the art chat's panes, 39 x 43 laid at 139, 35 over room.png, whose own panes
 * show the night): which look shows at `hour` and how much, [{ look, a }], the next one fading in over the last. */
export const TAVERN_WINDOW = { x: 139, y: 35, looks: ["dawn", "day", "dusk", "night"] };
const WINDOW_KEYS = [[0, "night"], [5, "night"], [6, "dawn"], [7.2, "dawn"], [8, "day"], [16.8, "day"], [17.8, "dusk"], [19.4, "dusk"], [20.4, "night"], [24, "night"]];
export function windowLooks(hour) {
  const h = ((Number(hour) % 24) + 24) % 24;
  let i = 0;
  while (i < WINDOW_KEYS.length - 2 && h >= WINDOW_KEYS[i + 1][0]) i++;
  const [h0, a] = WINDOW_KEYS[i], [h1, b] = WINDOW_KEYS[i + 1];
  const t = a === b ? 0 : Math.max(0, Math.min(1, (h - h0) / (h1 - h0)));
  return t <= 0 ? [{ look: a, a: 1 }] : t >= 1 ? [{ look: b, a: 1 }] : [{ look: a, a: 1 }, { look: b, a: t }];
}
