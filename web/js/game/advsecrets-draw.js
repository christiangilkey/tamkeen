// Adventure mode: drawing the secrets of the places after Willow falls (advsecrets.js) on the battle screen's canvas.
// The areas team's file; adventure-draw.js calls DRAW[t.kind] for each secret thing it has no code of its own for:
//   DRAW[kind].layer   "under" (with the ground) or "things" (sorted by y with the creatures)
//   DRAW[kind].draw(g, t, now, want)   g the canvas in world pixels, t the thing (from view.adv.things), want(file)
// A chain's markers are the area's own props (advareas.js AREA_PROPS: beacon_cairn, tower_bell, singing_crystal,
// standing_stone), drawn from their picture (the lit look is the prop's second picture) once it exists
// (web/game-art/battle/terrain/prop_<id>.png); the others (wheel, flag, arrow) and every found place are a small
// stand-in until the asset chat draws them (game/adventure-areas-art-brief.md). Nothing is drawn once a secret is open
// except its lit markers; what it held (a satchel) is the engine's own.
import { calm } from "./daylight-ui.js";
import { AREA_PROPS } from "./advareas.js";
import { CHEST_DRAW } from "./advchests-draw.js";
import { RUNES, drawRune } from "./newprops.js";
import { MOMENT_IDS, signOf } from "./advmoments.js";
import { t as tr } from "../i18n.js";

// Resurrect 64
const C = { ink: "#2e222f", stone: "#9babb2", dark: "#625565", gold: "#f9c22b", teal: "#30e1b9", violet: "#a884f3", wood: "#9e4539", white: "#ffffff", chalk: "#c7dcd0" };
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;

/** A marker of a chain at (x, y) (its feet): the prop's picture, or a stand-in shape for its kind. */
function marker(g, mark, m, now, want) {
  if (mark === "standing_stone" && drawRune(g, want, (m.x >> 4) & 1 ? RUNES.stone2 : RUNES.stone, { key: `s${Math.round(m.x)},${Math.round(m.y)}`, lit: !!m.lit, cell: m.lit ? 1 : 0, x: m.x, foot: m.y, now, still: calm() })) return; // (prototype new_ground)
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

/** The searcher's cold camp (Cíbola's west cave): the old map lying there (old_map.png, two looks of 32 x 32: rolled,
 * then read once the camp is searched) under a shaft of daylight from a crack in the roof (fx/roof_light.png, four
 * looks of 32 x 48, its foot on the spot). The glint until both pictures are in. */
const camp = {
  layer: "things",
  draw(g, t, now, want) {
    const map = want("adventure/things/old_map.png"), light = want("adventure/fx/roof_light.png");
    if (!map) { glint.draw(g, t, now); return; }
    const x = Math.round(t.x), y = Math.round(t.y);
    g.drawImage(map, t.open ? 32 : 0, 0, 32, 32, x - 16, y - 22, 32, 32);
    if (light) g.drawImage(light, (Math.floor(now / 220) % 4) * 32, 0, 32, 48, x - 16, y - 44, 32, 48);
    if (!t.open) glint.draw(g, t, now);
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
/** The dungeon's loose grate: set, rattling once you've come near, lifted aside (the glint until its picture is in). */
const grate = {
  layer: "under",
  draw(g, t, now, want) {
    if (!t.pic || !cell(g, want, "loose_grate", 16, t.open ? 2 : t.told && Math.floor(now / 140) % 6 < 2 ? 1 : 0, t.x, t.y)) glint.draw(g, t, now);
  },
};
/** A place on the ground that opens (`states` pictures side by side): found, half way as its guards fall, open. */
const hole = (file, states) => ({
  layer: "under",
  draw(g, t, now, want) {
    const fallen = t.guards ? (t.guards - (t.left ?? t.guards)) / t.guards : 0;
    if (!cell(g, want, file, 32, t.open ? states - 1 : states > 2 && fallen > 0 ? 1 : 0, t.x, t.y)) glint.draw(g, t, now);
  },
});
/** The fort's postern: a crack in the wall, its outline once you've come near, open (16 x 32, its foot at the thing). */
const postern = {
  layer: "things",
  draw(g, t, now, want) {
    const img = want("adventure/things/postern.png");
    if (!img) { glint.draw(g, t, now); return; }
    g.drawImage(img, (t.open ? 2 : t.told || (t.guards && t.left < t.guards) ? 1 : 0) * 16, 0, 16, 32, Math.round(t.x) - 8, Math.round(t.y) - 28, 16, 32);
  },
};
/** Ember springs' secret entrances (things/, the helper art chat's 672ef8321), drawn upright with their feet at the
 * thing: the jar kiln (shut, its door glowing once you've come near, open) and the bathhouse door (shut, the carving
 * glowing, open); and the lava tube, a hole in the crust: hot, cooling as its guards fall, open. */
const upright = (file, size, frame) => ({
  layer: "things",
  draw(g, t, now, want) {
    if (!cell(g, want, file, size, frame(t), t.x, t.y - size / 2 + 4)) glint.draw(g, t, now);
  },
});
const lavaTube = {
  layer: "under",
  draw(g, t, now, want) {
    const fallen = t.guards ? (t.guards - (t.left ?? t.guards)) / t.guards : 0;
    if (!cell(g, want, "lava_tube", 32, t.open ? 3 : fallen >= 1 ? 2 : fallen > 0 ? 1 : 0, t.x, t.y)) glint.draw(g, t, now);
  },
};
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
/** A picture's shape in one colour (its pixels' own transparency kept), made once per picture: an outline is it
 * drawn a pixel out each way under the picture. null where there is no canvas to make it on. */
const silhouettes = new WeakMap();
function silhouette(img, color) {
  if (silhouettes.has(img)) return silhouettes.get(img);
  let c = null;
  try {
    c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
    const x = c.getContext("2d");
    x.drawImage(img, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  } catch { c = null; }
  silhouettes.set(img, c);
  return c;
}
/** A Lampshell's sand mound: whole (1), dug open with a glint (2). A dark outline and a soft shadow set it off from the
 * sand (the owner's 8 A: it was hard to see). */
const mound = {
  layer: "under",
  draw(g, t, now, want) {
    const img = want("adventure/things/dug_mound.png");
    if (img) {
      const x = Math.round(t.x), y = Math.round(t.y), i = t.open ? 1 : 0, sx = Math.min(Math.max(1, Math.round(img.width / 16)) - 1, i) * 16;
      g.fillStyle = rgba(C.ink, 0.35);
      g.beginPath(); g.ellipse(x, y + 5, 8, 3, 0, 0, Math.PI * 2); g.fill();
      const sil = silhouette(img, C.ink);
      if (sil) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(sil, sx, 0, 16, 16, x - 8 + dx, y - 8 + dy, 16, 16);
      g.drawImage(img, sx, 0, 16, 16, x - 8, y - 8, 16, 16);
      return;
    }
    g.fillStyle = t.open ? C.dark : C.chalk;
    g.beginPath(); g.ellipse(Math.round(t.x), Math.round(t.y), 6, 3, 0, 0, Math.PI * 2); g.fill();
  },
};
/** A strip from adventure/things/ (frames of w x h side by side), frame i drawn with its bottom edge's middle at (x, y). */
function strip(g, want, file, w, h, i, x, y) {
  const img = want(`adventure/things/${file}.png`);
  if (!img) return false;
  const n = Math.max(1, Math.round(img.width / w));
  g.drawImage(img, Math.min(n - 1, i) * w, 0, w, h, Math.round(x - w / 2), Math.round(y - h), w, h);
  return true;
}
/** Lantern bay's tide gates: the cellar's gate (tide_gate.png 16x32: shut, a trickle once a wheel turns, open) and its
 * sluice wheels (sluice_wheel.png 32x32, 4 frames: still until turned, then turning). */
const tideGates = {
  layer: "things",
  draw(g, t, now, want) {
    for (const m of t.marks || []) {
      if (!strip(g, want, "sluice_wheel", 32, 32, m.lit ? Math.floor(now / 150) % 4 : 0, m.x, m.y + 4)) marker(g, "wheel", m, now, want);
    }
    const i = t.open || t.done ? 2 : (t.marks || []).some((m) => m.lit) ? 1 : 0;
    if (!strip(g, want, "tide_gate", 16, 32, i, t.x, t.y + 2)) { g.fillStyle = i === 2 ? C.dark : C.wood; g.fillRect(Math.round(t.x) - 7, Math.round(t.y) - 28, 14, 28); }
  },
};
/** Plates and crates: the stone plate (plate.png 16x16: up, pressed) and the crate on it or on its way (crate.png).
 * `look: "temple"` (Cíbola's plate room): its own stone plate (floor_plate.png, the same two looks) and the block
 * that is pushed (push_block.png, 16 x 24). */
const plates = {
  layer: "things",
  draw(g, t, now, want) {
    const temple = t.look === "temple";
    if (!strip(g, want, temple ? "floor_plate" : "plate", 16, 16, t.done || t.open ? 1 : 0, t.x, t.y + 8)) { g.fillStyle = C.stone; g.fillRect(Math.round(t.x) - 6, Math.round(t.y) - 3, 12, 6); }
    const c = t.crate;
    if (c && !(temple ? strip(g, want, "push_block", 16, 24, 0, c.x, c.y + 6) : strip(g, want, "crate", 16, 16, 0, c.x, c.y + 6))) { g.fillStyle = C.wood; g.fillRect(Math.round(c.x) - 7, Math.round(c.y) - 9, 14, 14); }
  },
};
/** A fog portal: portal.png, 32x48, a loop of 6, standing on its feet; dim and slow until walked into, then bright. */
function portal(g, t, now, want) {
  const img = want("adventure/things/portal.png");
  const x = Math.round(t.x), y = Math.round(t.y);
  const fi = Math.floor(now / (t.open ? 110 : 220)) % 6;
  g.save();
  g.globalAlpha = t.open ? 1 : 0.6;
  if (img) g.drawImage(img, fi * 32, 0, 32, 48, x - 16, y - 46, 32, 48);
  else { g.fillStyle = C.dark; g.beginPath(); g.ellipse(x, y - 20, 13, 20, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = rgba(C.chalk, 0.5); g.beginPath(); g.ellipse(x, y - 20, 8, 14, 0, 0, Math.PI * 2); g.fill(); }
  g.restore();
}

/** The word stones' hollow, where their satchel shows once all four shine (the stones themselves: advchests-draw.js). */
const hollow = { layer: "under", draw(g, t) {
  g.fillStyle = rgba(C.dark, t.done ? 0.25 : 0.4);
  g.beginPath(); g.ellipse(Math.round(t.x), Math.round(t.y) + 4, 14, 6, 0, 0, Math.PI * 2); g.fill();
} };
/** A puzzle's middle that shows nothing of its own (the lantern chain: its lanterns are the chain). */
const none = { layer: "under", draw() {} };

/** The sealed door in the world (advsealed.js; the door screen's art, things/door_sealed.png, 48 x 64): its seals
 * break one by one as the cards are answered (frames 0-3), then it swings open (4, then 5). Drawn upright, its feet
 * at the door's tile, a soft violet glow behind it while it stands shut. */
const opened = new Map(); // (when each door was first seen open, for its opening frames: drawing only)
const sealedDoor = {
  layer: "things",
  draw(g, t, now, want) {
    const key = `${t.id}:${t.x}:${t.y}`;
    if (t.open && !opened.has(key)) opened.set(key, now);
    const since = t.open ? now - opened.get(key) : 0;
    const fr = t.open ? (since < 500 ? 4 : 5) : Math.min(3, Math.round(((t.got || 0) / Math.max(1, t.need || 3)) * 3));
    if (!t.open) {
      const k = 0.75 + 0.25 * Math.sin(now / 420), halo = g.createRadialGradient(t.x, t.y - 26, 2, t.x, t.y - 26, 34);
      halo.addColorStop(0, `rgba(168, 132, 243, ${0.35 * k})`); halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      g.fillStyle = halo; g.fillRect(t.x - 34, t.y - 60, 68, 68);
    }
    const img = want("adventure/things/door_sealed.png");
    if (img) g.drawImage(img, fr * 48, 0, 48, 64, Math.round(t.x - 24), Math.round(t.y + 8 - 64), 48, 64);
    else {
      g.fillStyle = "#625565"; g.fillRect(Math.round(t.x - 16), Math.round(t.y - 40), 32, 48); // (stand-in: a stone door, its seals)
      for (let i = 0; i < 3; i++) if (i >= fr) { g.fillStyle = "#e83b3b"; g.fillRect(Math.round(t.x - 10 + i * 8), Math.round(t.y - 20), 4, 4); }
    }
    if (t.label && !t.open) doorLabel(g, t, want);
  },
};

/** A road on, standing in the world where the guardian fell (the owner's decision 15 B, 2026-12-12; advbattle.js
 * roadsRise): the door screen's arch (things/door_arch.png: rises once 0-2, its idle loop 3-5, swallowing the player
 * 6-7), a road under fog (door_fog.png: 0-3 a loop, 4-5), or a fog portal's road (portal.png, 32 x 48, a loop), with a
 * soft glow in the road's light behind it and its label over it. Less motion asked for: one still frame each. */
const LIGHT = { tide: "#4d9be6", grove: "#1ebc73", ember: "#fb6b1d", spark: "#f9c22b", stone: "#8fd3ff", dusk: "#a884f3" };
const born = new Map(), entered = new Map(); // (when each road was first seen, and first seen taken: drawing only)
const still = calm; // (asked many times a frame: daylight-ui.js keeps the answer)
const road = {
  layer: "things",
  draw(g, t, now, want) {
    if (t.wagon) { // (prototype road_fork: one wagon waits, its lantern lit)
      const img = want("adventure/things/wagon_roll.png"), x = Math.round(t.x), y = Math.round(t.y) + 8, k = still() ? 1 : 0.8 + 0.2 * Math.sin(now / 420), glow = g.createRadialGradient(x + 23, y - 43, 2, x + 23, y - 43, 40);
      glow.addColorStop(0, rgba(C.gold, 0.4 * k)); glow.addColorStop(1, "rgba(0, 0, 0, 0)"); g.fillStyle = glow; g.fillRect(x - 17, y - 83, 80, 80);
      if (img) g.drawImage(img, 0, 0, 72, 64, x - 34, y - 60, 72, 64);
      return;
    }
    const key = `${t.id}:${t.x}:${t.y}`, d = t.door || {};
    if (!born.has(key)) born.set(key, now);
    if (t.open && !entered.has(key)) entered.set(key, now);
    const age = now - born.get(key), gone = t.open ? now - entered.get(key) : 0, calm = still();
    const kind = d.portal ? "portal" : d.fogged ? "fog" : "arch";
    const light = kind === "arch" ? LIGHT[d.element] || C.chalk : C.violet;
    const k = calm ? 1 : 0.75 + 0.25 * Math.sin(now / 420), halo = g.createRadialGradient(t.x, t.y - 26, 2, t.x, t.y - 26, 34);
    halo.addColorStop(0, rgba(light, 0.35 * k)); halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = halo; g.fillRect(t.x - 34, t.y - 60, 68, 68);
    const x = Math.round(t.x), y = Math.round(t.y);
    if (kind === "portal") {
      const img = want("adventure/things/portal.png");
      const fr = calm ? 0 : Math.floor(now / 160) % 6;
      g.save(); if (t.open) g.globalAlpha = Math.max(0, 1 - gone / 700);
      if (img) g.drawImage(img, fr * 32, 0, 32, 48, x - 16, y + 8 - 48, 32, 48);
      else { g.fillStyle = rgba(C.violet, 0.7); g.beginPath(); g.ellipse(x, y - 16, 12, 20, 0, 0, Math.PI * 2); g.fill(); }
      g.restore();
    } else {
      const img = want(`adventure/things/${kind === "fog" ? "door_fog" : "door_arch"}.png`);
      const step = Math.floor(age / 160);
      const fr = t.open ? (kind === "fog" ? 4 : 6) + (gone < 350 ? 0 : 1)
        : kind === "fog" ? (calm ? 0 : step % 4) : calm ? 3 : step < 3 ? step : 3 + ((step - 3) % 3);
      if (img) g.drawImage(img, fr * 48, 0, 48, 64, x - 24, y + 8 - 64, 48, 64);
      else { // (stand-in: a stone arch with the road's light)
        g.fillStyle = C.dark; g.fillRect(x - 18, y - 48, 36, 56);
        g.fillStyle = kind === "fog" ? rgba(C.chalk, 0.7) : light; g.fillRect(x - 11, y - 40, 22, 48);
      }
    }
    if (t.label && !t.open) doorLabel(g, t, want);
  },
};
/** A door's label over it, so each road reads on a 390 px phone: its word (else the place's name), a small line under
 * it (the meaning, "Fog portal", the sealed door's cards), then its sign and its chests; on a plain dark plate. */
let arFont = null;
const LABEL_W = 128; // (px of world: within advsealed.js DOOR_GAP, so two labels side by side never touch)
export function doorLabel(g, t, want) {
  const L = t.label, top = Math.round(t.y) + 8 - 66;
  let x = Math.round(t.x);
  if (arFont === null) {
    try { arFont = getComputedStyle(document.documentElement).getPropertyValue("--ar-font").trim() || "serif"; } catch { arFont = "serif"; }
  }
  const lines = [];
  // (sizes in world px: the arena shows the world at about 3/4 on a 390 px phone, so 16 here reads as 12 there)
  lines.push({ text: L.title, font: L.ar ? `20px ${arFont}` : L.word ? "17px Pixelify Sans, monospace" : "14px Pixelify Sans, monospace", h: L.ar ? 22 : L.word ? 18 : 15, color: C.white });
  if (L.sub) lines.push({ text: L.sub, font: "12px Pixelify Sans, monospace", h: 13, color: C.chalk });
  const chests = L.chests ? tr("{0} chests", L.chests) : null;
  const icon = L.element ? want(`icon/type_${L.element}.png`) : null;
  if (chests || icon) lines.push({ text: chests || "", font: "12px Pixelify Sans, monospace", h: 14, color: C.gold, icon });
  g.save();
  g.textAlign = "center"; g.textBaseline = "middle";
  let w = 0;
  for (const l of lines) { g.font = l.font; l.w = Math.min(LABEL_W, g.measureText(l.text).width + (l.icon ? 14 : 0)); w = Math.max(w, l.w); }
  const H = lines.reduce((n, l) => n + l.h, 0) + 6, W = Math.ceil(w) + 10;
  let y = top - H;
  // kept inside the part of the world on screen, so a door near the view's edge still shows its whole label
  const view = g.getTransform && g.canvas ? g.getTransform() : null;
  if (view && view.a > 0 && view.d > 0) {
    const left = -view.e / view.a, right = (g.canvas.width - view.e) / view.a, upper = -view.f / view.d;
    x = Math.round(Math.max(left + W / 2 + 4, Math.min(right - W / 2 - 4, x)));
    y = Math.max(upper + 4, y);
  }
  g.fillStyle = rgba(C.ink, 0.82);
  g.beginPath(); if (g.roundRect) g.roundRect(x - W / 2, y, W, H, 3); else g.rect(x - W / 2, y, W, H); g.fill();
  y += 3;
  for (const l of lines) {
    g.font = l.font; g.fillStyle = l.color;
    const cy = y + l.h / 2;
    if (l.icon) {
      const left = x - l.w / 2;
      g.drawImage(l.icon, Math.round(left), Math.round(cy - 6), 12, 12);
      if (l.text) { g.textAlign = "left"; g.fillText(l.text, Math.round(left + 14), Math.round(cy), LABEL_W - 14); g.textAlign = "center"; }
    } else g.fillText(l.text, x, Math.round(cy), LABEL_W);
    y += l.h;
  }
  g.restore();
}
/** Cíbola's seal room (advcanyon.js): four standing stones, each with its own sign (seal_stone.png: four stones 16 x 32
 * side by side, dull in the top row, lit in the bottom one; the sign 8 x 8 at 4, 8 in each), and the slab against the
 * wall (order_slab.png, 48 x 32) whose four squares, 10 px apart from 5, 7, carry those signs in the order to touch
 * them. Until both pictures are in: the stand-ins (pips on the stones, the slab one stone's pips after another). */
const seals = {
  layer: "things",
  draw(g, t, now, want) {
    const marks = t.marks || [], stones = want("adventure/things/seal_stone.png"), slab = want("adventure/things/order_slab.png");
    if (stones && slab && marks.length === 4) {
      marks.forEach((m, k) => g.drawImage(stones, k * 16, m.lit ? 32 : 0, 16, 32, Math.round(m.x) - 8, Math.round(m.y) - 26, 16, 32));
      const x0 = Math.round(t.x) - 24, y0 = Math.round(t.y) - 35; // (leaning on the north wall: its foot 15 px onto the floor, as it was drawn to stand)
      g.drawImage(slab, x0, y0);
      for (let j = 0; j < 4; j++) { // (the j-th stone to touch: its sign, lit once it is touched)
        const k = marks.findIndex((m) => m.n === j + 1);
        if (k >= 0) g.drawImage(stones, k * 16 + 4, (marks[k].lit || t.open ? 32 : 0) + 8, 8, 8, x0 + 5 + j * 10, y0 + 7, 8, 8);
      }
      return;
    }
    chain.draw(g, t, now, want);
    const n = (t.marks || []).length, x0 = Math.round(t.x) - n * 8, y = Math.round(t.y) - 22;
    g.fillStyle = C.ink; g.fillRect(x0 - 3, y - 3, n * 16 + 6, 13);
    g.fillStyle = "#ab947a"; g.fillRect(x0 - 2, y - 2, n * 16 + 4, 11);
    for (let k = 0; k < n; k++) { // (the k-th stone to touch: as many pips as that stone shows)
      const lit = k + 1 < t.next || t.open;
      for (let i = 0; i <= k; i++) { g.fillStyle = C.ink; g.fillRect(x0 + k * 16 + 1 + i * 3, y + 1, 3, 5); g.fillStyle = lit ? C.gold : C.dark; g.fillRect(x0 + k * 16 + 2 + i * 3, y + 2, 1, 3); }
    }
  },
};
/** The locked room's door (advcanyon.js keyDoor; the thing stands on the tile before its middle, the door's slab
 * a tile and a half above): in the slab, a hollow the shape of a feather, edged in dull gold that brightens as the
 * creature comes near. Drawn by code over the door's picture (advcanyon-draw.js `canyon_door`), which has no feather. */
const featherDoor = {
  layer: "things",
  draw(g, t, now) {
    if (t.open) return;
    const x = Math.round(t.x) + (t.side || 0), y = Math.round(t.y) - 21, k = t.told ? 0.9 : 0.55 + 0.2 * Math.sin(now / 700);
    g.fillStyle = C.ink; g.beginPath(); g.ellipse(x, y, 3, 7, 0.35, 0, Math.PI * 2); g.fill();
    g.strokeStyle = rgba(C.gold, k); g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, 3.5, 7.5, 0.35, 0, Math.PI * 2); g.stroke();
    g.fillStyle = rgba(C.gold, k); g.fillRect(x - 2, y + 7, 1, 3);
  },
};

/** A first area's moment (advmoments.js), at its spot while it is going on: a small moving sign, a stand-in drawn by
 * code until its art lands (notes: adventure-canyon-art-brief.md, "moments"). Nothing before it begins or once found. */
const momentSign = {
  layer: "things",
  draw(g, t, now) {
    if (!t.on || t.open) return;
    const x = Math.round(t.x), y = Math.round(t.y), k = now / 1000, sign = signOf(t.kind);
    const pool = (c, a, rx = 14, ry = 6) => { g.fillStyle = rgba(c, a); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
    if (sign === "lamp") { // a lit lamp on a short post, and its light on the ground
      pool(C.gold, 0.2 + 0.05 * Math.sin(k * 3));
      g.fillStyle = C.ink; g.fillRect(x - 1, y - 22, 2, 22); g.fillRect(x - 4, y - 29, 8, 8);
      g.fillStyle = C.gold; g.fillRect(x - 3, y - 28, 6, 6);
      g.fillStyle = C.white; g.fillRect(x - 1, y - 26, 2, 2);
      g.fillStyle = rgba(C.gold, 0.16 + 0.05 * Math.sin(k * 3)); g.beginPath(); g.arc(x, y - 25, 15, 0, Math.PI * 2); g.fill();
    } else if (sign === "circling") { // three birds' shadows going round the spot
      for (let i = 0; i < 3; i++) {
        const ang = k * 1.3 + (i * Math.PI * 2) / 3, px = Math.round(x + Math.cos(ang) * 22), py = Math.round(y + Math.sin(ang) * 10), flap = Math.sin(k * 7 + i) > 0 ? 1 : 0;
        g.fillStyle = rgba(C.ink, 0.42); g.fillRect(px - 1, py, 3, 2); g.fillRect(px - 5, py - flap, 4, 1); g.fillRect(px + 2, py - flap, 4, 1);
      }
      pool(C.ink, 0.1, 9, 4);
    } else if (sign === "ring") { // petals coming down in a ring
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4, fall = (k * 0.5 + i * 0.37) % 1, px = Math.round(x + Math.cos(ang) * 16 + Math.sin(k * 2 + i) * 2), py = Math.round(y + Math.sin(ang) * 7 - (1 - fall) * 26);
        g.fillStyle = rgba(i % 2 ? "#f68181" : "#fdcbb0", fall < 0.85 ? 0.95 : 0.5); g.fillRect(px, py, 2, 2);
      }
      g.strokeStyle = rgba("#f68181", 0.35); g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, 16, 7, 0, 0, Math.PI * 2); g.stroke();
    } else if (sign === "ripples") { // rings widening on the ground, as a sound drawn
      for (let i = 0; i < 3; i++) {
        const r = ((k * 9 + i * 7) % 21) + 3;
        g.strokeStyle = rgba(C.teal, 0.6 * (1 - r / 24)); g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, r, r * 0.45, 0, 0, Math.PI * 2); g.stroke();
      }
      g.fillStyle = "#1ebc73"; g.fillRect(x - 2, y - 3 - (Math.sin(k * 6) > 0.6 ? 2 : 0), 4, 3); // one frog, hopping now and then
    } else if (sign === "stir") { // a mound of snow that shifts
      const dx = Math.sin(k * 9) > 0.5 ? 1 : 0;
      g.fillStyle = rgba(C.ink, 0.2); g.beginPath(); g.ellipse(x, y + 1, 11, 4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = C.chalk; g.beginPath(); g.ellipse(x + dx, y - 3, 9, 6, 0, Math.PI, 0); g.fill();
      g.fillStyle = C.white; g.fillRect(x - 4 + dx, y - 8, 6, 2);
      if (dx) { g.fillStyle = C.white; g.fillRect(x - 9, y - 9, 1, 1); g.fillRect(x + 8, y - 11, 1, 1); g.fillRect(x + 2, y - 13, 1, 1); }
    } else if (sign === "beam") { // a shaft of gold light from above, and its patch on the ground
      const a = 0.16 + 0.05 * Math.sin(k * 2.4);
      g.fillStyle = rgba(C.gold, a); g.beginPath(); g.moveTo(x - 4, y - 70); g.lineTo(x + 4, y - 70); g.lineTo(x + 13, y); g.lineTo(x - 13, y); g.fill();
      pool(C.gold, a + 0.16);
      for (let i = 0; i < 3; i++) { const sy = ((k * 14 + i * 23) % 60); g.fillStyle = rgba(C.white, 0.8); g.fillRect(Math.round(x - 6 + i * 6 + Math.sin(k + i) * 2), Math.round(y - 62 + sy), 1, 1); }
    }
  },
};

export const DRAW = {
  ...Object.fromEntries(MOMENT_IDS.map((id) => [id, momentSign])),
  sealed_door: sealedDoor, road,
  ...CHEST_DRAW,
  word_stones: hollow, lantern_chain: none, // (the chests beside the satchel, the word shrine, the brazier, the Fog altar; advchests-draw.js)
  portal: { layer: "things", draw: portal },
  tide_gates: tideGates, plates, // (a fog portal: dim until walked into, then turning bright)
  stair, mound,
  beacon: chain, bells: chain, echo: chain, ring: chain, sluice: chain, map_room: chain, chalk: chain,
  kiln: upright("jar_kiln", 48, (t) => (t.open ? 2 : t.told ? 1 : 0)),
  bathhouse: upright("bathhouse_door", 32, (t) => (t.open ? 2 : t.told ? 1 : 0)),
  lava_tube: lavaTube,
  wreck: glint, ink_shaft: hole("ink_shaft", 2), half_jar: glint, grate, desk: glint, wash: glint,
  cairn: glint, postern, shaft: hole("collapsed_shaft", 3),
  seals, camp, feather_door: featherDoor,
};
