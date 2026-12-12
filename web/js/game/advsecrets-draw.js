// Adventure mode: drawing the secrets of the places after Willow falls (advsecrets.js) on the battle screen's canvas.
// The areas team's file; adventure-draw.js calls DRAW[t.kind] for each secret thing it has no code of its own for:
//   DRAW[kind].layer   "under" (with the ground) or "things" (sorted by y with the creatures)
//   DRAW[kind].draw(g, t, now, want)   g the canvas in world pixels, t the thing (from view.adv.things), want(file)
// A chain's markers are the area's own props (advareas.js AREA_PROPS: beacon_cairn, tower_bell, singing_crystal,
// standing_stone), drawn from their picture (the lit look is the prop's second picture) once it exists
// (web/game-art/battle/terrain/prop_<id>.png); the others (wheel, flag, arrow) and every found place are a small
// stand-in until the asset chat draws them (game/adventure-areas-art-brief.md). Nothing is drawn once a secret is open
// except its lit markers; what it held (a satchel) is the engine's own.
import { AREA_PROPS } from "./advareas.js";
import { CHEST_DRAW } from "./advchests-draw.js";

// Resurrect 64
const C = { ink: "#2e222f", stone: "#9babb2", dark: "#625565", gold: "#f9c22b", teal: "#30e1b9", violet: "#a884f3", wood: "#9e4539", white: "#ffffff", chalk: "#c7dcd0" };
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;

/** A marker of a chain at (x, y) (its feet): the prop's picture, or a stand-in shape for its kind. */
function marker(g, mark, m, now, want) {
  const info = AREA_PROPS[mark];
  const img = info ? want(`battle/terrain/prop_${mark}.png`) : null;
  if (img && info) {
    const [w, h] = info.size, frames = info.frames || 1;
    const look = m.lit && (info.alt || (info.variants || 1) > 1) ? 1 : 0;
    const cell = look * frames + (frames > 1 ? Math.floor(now / 200) % frames : 0);
    g.drawImage(img, cell * w, 0, w, h, Math.round(m.x - w / 2), Math.round(m.y - h), w, h);
  } else {
    const x = Math.round(m.x), y = Math.round(m.y);
    g.fillStyle = mark === "wheel" ? C.wood : mark === "arrow" ? C.chalk : mark === "flag" ? C.dark : C.stone;
    if (mark === "wheel") { g.beginPath(); g.arc(x, y - 7, 6, 0, Math.PI * 2); g.fill(); g.fillStyle = C.ink; g.fillRect(x - 1, y - 13, 2, 12); g.fillRect(x - 6, y - 8, 12, 2); }
    else if (mark === "arrow") { g.fillRect(x - 6, y - 4, 9, 3); g.beginPath(); g.moveTo(x + 3, y - 7); g.lineTo(x + 7, y - 2.5); g.lineTo(x + 3, y + 2); g.fill(); }
    else if (mark === "flag") { g.fillRect(x - 1, y - 18, 2, 18); g.fillStyle = m.lit ? C.gold : C.wood; g.fillRect(x + 1, y - 18, 8, 6); }
    else { g.fillRect(x - 4, y - 16, 8, 16); g.fillStyle = C.dark; g.fillRect(x - 4, y - 2, 8, 2); }
    if (m.lit) { g.fillStyle = rgba(C.gold, 0.5 + 0.3 * Math.sin(now / 240)); g.beginPath(); g.arc(x, y - 18, 3, 0, Math.PI * 2); g.fill(); }
  }
}
/** The order a marker shows (the slate's carved marks, the flags' numbers, the arrows' chalk): one pip per step. */
function pips(g, m, lit) {
  const n = m.n, w = n * 4 - 1, x0 = Math.round(m.x - w / 2), y = Math.round(m.y) + 3;
  for (let k = 0; k < n; k++) { g.fillStyle = C.ink; g.fillRect(x0 + k * 4 - 1, y - 1, 5, 5); g.fillStyle = lit ? C.gold : C.chalk; g.fillRect(x0 + k * 4, y, 3, 3); }
}

const chain = {
  layer: "things",
  draw(g, t, now, want) {
    for (const m of t.marks || []) {
      marker(g, t.mark, m, now, want);
      if (t.ordered) pips(g, m, m.lit);
    }
  },
};
/** A place found by walking or kept by guards: a faint glint where it is, until it opens. */
const glint = {
  layer: "under",
  draw(g, t, now) {
    if (t.open) return;
    const k = 0.35 + 0.35 * Math.abs(Math.sin(now / 520 + t.id));
    g.fillStyle = rgba(t.mark === "tube" ? "#fb6b1d" : t.mark === "shaft" || t.mark === "grate" ? C.violet : C.teal, k);
    const x = Math.round(t.x), y = Math.round(t.y);
    g.fillRect(x - 1, y - 4, 2, 8); g.fillRect(x - 4, y - 1, 8, 2);
  },
};

/** A picture from adventure/things/ in square cells side by side, its feet at (x, y); or null if it hasn't loaded. */
function cell(g, want, file, size, i, x, y) {
  const img = want(`adventure/things/${file}.png`);
  if (!img) return false;
  const n = Math.max(1, Math.round(img.width / size));
  g.drawImage(img, Math.min(n - 1, i) * size, 0, size, size, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
  return true;
}
/** The sunken stair: under the water (1), wet steps while the tide's ebb shows them (2), open on the cellar's lamp (3). */
const stair = {
  layer: "under",
  draw(g, t, now, want) {
    if (cell(g, want, "sunken_stair", 32, t.open ? 2 : t.dry ? 1 : 0, t.x, t.y)) return;
    const x = Math.round(t.x), y = Math.round(t.y);
    g.fillStyle = t.open ? C.gold : t.dry ? C.dark : rgba(C.ink, 0.45);
    for (let k = 0; k < 3; k++) g.fillRect(x - 10 + k * 2, y - 8 + k * 5, 20 - k * 4, 4);
  },
};
/** A Lampshell's sand mound: whole (1), dug open with a glint (2). */
const mound = {
  layer: "under",
  draw(g, t, now, want) {
    if (cell(g, want, "dug_mound", 16, t.open ? 1 : 0, t.x, t.y)) return;
    g.fillStyle = t.open ? C.dark : C.chalk;
    g.beginPath(); g.ellipse(Math.round(t.x), Math.round(t.y), 6, 3, 0, 0, Math.PI * 2); g.fill();
  },
};

export const DRAW = {
  ...CHEST_DRAW, // (the chests beside the satchel: big, vault, cart, cloaked; advchests-draw.js)
  stair, mound,
  beacon: chain, bells: chain, echo: chain, ring: chain, sluice: chain, map_room: chain, chalk: chain,
  wreck: glint, kiln: glint, ink_shaft: glint, half_jar: glint, grate: glint, desk: glint, wash: glint,
  lava_tube: glint, cairn: glint, postern: glint, shaft: glint,
};
