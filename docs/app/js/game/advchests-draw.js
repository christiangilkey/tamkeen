// Adventure mode: drawing the chests beside the satchel (advchests.js) on the battle screen's canvas. The areas team's
// file; advsecrets-draw.js hands these to adventure-draw.js in its DRAW table (drawn for any thing of these kinds).
// The art (web/game-art/adventure/things/, horizontal strips, frames left to right, each on its frame's bottom edge):
//   big_chest.png      5 frames of 32x24: closed, lid lifting, half open, up with glow, open
//   sealed_vault.png   6 frames of 32x32: closed, crack, cracks with light, seal split, open and glowing, empty
//   muffle_cart.png    5 frames of 48x32: covered, three cloths coming off, glints (room above for the three items)
//   cloaked_chest.png  5 frames of 24x16: fog only, found, lid lifting, lid up, open
//   word_shrine.png    4 frames of 32x32: idle, glowing (its three on show), used, spent
//   brazier.png        4 frames of 16x32: cold, then lit (a loop of 3); lit once the engine marks it `used`
//   fog_altar.png      4 frames of 32x32: idle, pulse, pulse (its idle breathes), spent
// Until a picture loads, a small stand-in shape.
import { iconOf } from "./advitems.js";
import { RUNES, drawRune } from "./newprops.js";
import { calm } from "./daylight-ui.js";

const ART = {
  big: { file: "big_chest", w: 32, h: 24, n: 5 },
  vault: { file: "sealed_vault", w: 32, h: 32, n: 6 },
  cart: { file: "muffle_cart", w: 48, h: 32, n: 5 },
  cloaked: { file: "cloaked_chest", w: 24, h: 16, n: 5 },
  shrine: { file: "word_shrine", w: 32, h: 32, n: 4 },
  brazier: { file: "brazier", w: 16, h: 32, n: 4 },
  fog_altar: { file: "fog_altar", w: 32, h: 32, n: 4 },
  altar: { file: "fog_altar", w: 32, h: 32, n: 4 }, // (the usable Fog altar, prototype adv_finds: the same art)
  cracked_jar: { file: "cracked_jar", w: 16, h: 32, n: 2 }, // (the Collector's cracked jar, prototype adv_finds: whole, then burst)
  stone: { file: "word_stone", w: 16, h: 32, n: 3 }, // (dark, lit, spent: the word stones, advsecrets.js)
  lantern: { file: "chain_lantern", w: 16, h: 32, n: 3 }, // (dark, flicker, lit: the lantern chain)
};
const doneAt = new Map(); // thing id -> when this screen first drew a shrine chosen from
const STEP = 120; // ms a frame while opening
const openedAt = new Map(); // thing id -> when this screen first drew it open

/** Which frame of `kind` to draw for thing `t` now. */
export function frameOf(t, now) {
  const art = ART[t.kind];
  const loop = (n, ms = 200) => Math.floor(now / ms) % n;
  if (t.kind === "brazier") return t.used ? 1 + loop(3, 140) : 0;
  if (t.kind === "fog_altar") return t.used ? 3 : [0, 1, 2, 1][loop(4, 320)];
  if (t.kind === "altar") return t.open ? 3 : [0, 1, 2, 1][loop(4, 320)];
  if (t.kind === "cracked_jar") return t.open ? 1 : 0;
  if (t.kind === "stone") return !t.lit ? 0 : t.spent ? 2 : 1;
  if (t.kind === "lantern") {
    if (!t.lit) { openedAt.delete(t.id); return 0; }
    if (!openedAt.has(t.id)) openedAt.set(t.id, now);
    return now - openedAt.get(t.id) < 400 || loop(23, 180) === 0 ? 1 : 2; // (it catches with a flicker, and now and then flickers again)
  }
  if (t.kind === "shrine") {
    if (!t.open) return 0;
    if (!t.picked) return 1;
    if (!doneAt.has(t.id)) doneAt.set(t.id, now);
    return now - doneAt.get(t.id) < 600 ? 2 : 3;
  }
  if (!t.open) { openedAt.delete(t.id); return t.kind === "cloaked" ? (t.found ? 1 : 0) : 0; }
  if (!openedAt.has(t.id)) openedAt.set(t.id, now);
  const k = Math.floor((now - openedAt.get(t.id)) / STEP);
  if (t.kind === "vault") return k < 4 ? 1 + k : k < 14 ? 4 : 5; // (open and glowing a moment, then empty)
  if (t.kind === "cloaked") return Math.min(4, 2 + k);
  return Math.min(art.n - 1, 1 + k);
}

function chest(g, t, now, want) {
  const a = ART[t.kind], x = Math.round(t.x), y = Math.round(t.y);
  const fi = frameOf(t, now), rune = t.kind === "stone" && drawRune(g, want, RUNES.word, { key: `w${t.id}`, lit: !!t.lit, cell: fi, x, foot: y, now, still: calm() }); // (prototype new_ground)
  const img = !rune && want(`adventure/things/${a.file}.png`);
  if (rune) { /* drawn */ } else if (img) g.drawImage(img, fi * a.w, 0, a.w, a.h, x - a.w / 2, y - a.h + 2, a.w, a.h);
  else if (t.kind !== "cloaked" || t.found) {
    g.fillStyle = "#2e222f"; g.fillRect(x - a.w / 2 + 2, y - a.h + 4, a.w - 4, a.h - 4);
    g.fillStyle = t.open ? "#694f62" : t.kind === "vault" ? "#9babb2" : t.kind === "cart" ? "#9e4539" : "#966c6c";
    g.fillRect(x - a.w / 2 + 3, y - a.h + 5, a.w - 6, a.h - 6);
    if (!t.open) { g.fillStyle = "#f9c22b"; g.fillRect(x - 1, y - a.h / 2, 2, 3); }
  }
  // a lit word stone or lantern glows, so it reads in a dusk or a dark mine (a word stone goes quiet once all are lit)
  if (t.lit && (t.kind === "lantern" || (t.kind === "stone" && !t.spent))) {
    const cy = y - (t.kind === "lantern" ? 22 : 15), r = t.kind === "lantern" ? 24 : 20, k = 0.75 + 0.25 * Math.sin(now / 300 + t.id);
    const halo = g.createRadialGradient(x, cy, 1, x, cy, r);
    halo.addColorStop(0, t.kind === "lantern" ? `rgba(249, 194, 43, ${0.55 * k})` : `rgba(48, 225, 185, ${0.55 * k})`);
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = halo; g.fillRect(x - r, cy - r, r * 2, r * 2); g.restore();
  }
  // a cart's or shrine's three items, above it, until one is taken
  if ((t.kind === "cart" || t.kind === "shrine") && t.open && !t.picked && Array.isArray(t.choices)) {
    t.choices.forEach((id, i) => {
      const icon = want(`adventure/items/${iconOf(id)}.png`); // (its own picture, or the one standing in until it is drawn)
      const ix = x - 24 + i * 16, iy = y - a.h - 6 - Math.round(Math.abs(Math.sin(now / 260 + i)) * 2);
      if (icon) g.drawImage(icon, ix, iy, 16, 16);
      else { g.fillStyle = "#2e222f"; g.fillRect(ix + 3, iy + 3, 10, 10); g.fillStyle = "#e4d2aa"; g.fillRect(ix + 4, iy + 4, 8, 8); }
    });
  }
}

/** A letter capsule (advcapsule.js, the items team), adventure/things/capsule.png: 7 frames of 16x20, foot on row 18.
 *  Frames 0-3 idle (a loop, 200 ms each); 4-6 opening (the cap pops, letters leap out, sparks fade; 105 ms each, once),
 *  then nothing: the engine clears it away. Until the picture loads, a small violet stand-in. */
const capOpenAt = new Map(); // thing id -> when this screen first drew it open
function capsule(g, t, now, want) {
  if (t.gone) { capOpenAt.delete(t.id); return; }
  const x = Math.round(t.x), y = Math.round(t.y);
  let fi;
  if (t.open) {
    if (!capOpenAt.has(t.id)) capOpenAt.set(t.id, now);
    fi = 4 + Math.floor((now - capOpenAt.get(t.id)) / 105);
    if (fi > 6) return;
  } else fi = Math.floor((now + t.id * 170) / 200) % 4;
  g.fillStyle = "rgba(0, 0, 0, .28)";
  g.beginPath(); g.ellipse(x, y, 6, 2.5, 0, 0, Math.PI * 2); g.fill();
  const img = want("adventure/things/capsule.png");
  if (img) g.drawImage(img, fi * 16, 0, 16, 20, x - 8, y - 18, 16, 20);
  else if (!t.open) { g.fillStyle = "#2e222f"; g.fillRect(x - 5, y - 14, 10, 13); g.fillStyle = "#a884f3"; g.fillRect(x - 4, y - 13, 8, 11); }
}

export const CHEST_DRAW = { ...Object.fromEntries(Object.keys(ART).map((k) => [k, { layer: "things", draw: chest }])),
  capsule: { layer: "things", draw: capsule } };
