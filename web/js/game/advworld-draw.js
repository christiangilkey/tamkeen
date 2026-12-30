// Adventure's bigger world on the battle screen's canvas: what points to the Waystone (advworld.js), the second set of
// secrets (advsecrets2.js) and the shuttered stall (advshop.js); prototypes "adv_big_areas", "adv_secrets_new",
// "adv_shops". adventure-draw.js calls it in four places: ground (under everything that stands), extras (what stands,
// sorted with the creatures; each drawn by DRAW2[kind]), over (the guiding light and the tells) and dots (the mini-map).
//
// EVERY PICTURE HERE IS A STAND-IN from the game's own art, or a few palette pixels, until the art chat draws its own
// (adventure-big-art-brief.md in the notes, "World"). With reduced motion asked for nothing blinks, drifts or runs: each
// thing has one still look.
import { calm } from "./daylight-ui.js";
import { nowFor, pieceOf, rockOf } from "./newprops.js";
import { feature } from "../prototype.js";
import { drawTell, drawTells, wobbleOf, FAR } from "./advworldtells.js";
import { NEED } from "./advsecrets2.js";
import { onlyThere } from "./advboss-moves.js";
import { HUM } from "./advworld.js";
import { farSight } from "./advitems.js";
import { zoneThing, zoneFiles, faceSize, FACE } from "./zonethings.js";
import { worldWord } from "./advworldwords.js";
import { studyLanguage } from "../languages.js";

// Resurrect 64
const C = { ink: "#2e222f", stone: "#9babb2", stoneLo: "#7f708a", stoneDark: "#625565", tan: "#ab947a", soil: "#966c6c", soilDark: "#694f62", teal: "#30e1b9", tealPale: "#8ff8e2", gold: "#f9c22b", glow: "#fbb954", white: "#ffffff", chalk: "#c7dcd0", wood: "#9e4539", woodDark: "#6e2727", leaf: "#91db69", leafLo: "#1ebc73", leafDark: "#165a4c", pink: "#f68181", pinkLo: "#c32454", violet: "#a884f3", blue: "#4d9be6" };
const still = calm; // (asked many times a frame: daylight-ui.js keeps the answer)
const near = (p, m, x = 260, y = 340) => Math.abs(p.x - m.x) < x && Math.abs(p.y - m.y) < y; // (what can be on screen at all)
const shadow = (g, x, y, rx, ry = 3) => { g.fillStyle = "rgba(20, 10, 38, .25)"; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
/** A Muffle standing (muffle/<id>.png, 40 px frames: 0 front, 3 side, 13 and 14 pointing or waving). */
function muffle(g, want, id, frame, x, y, flip = false) {
  const img = want(`muffle/${id}.png`);
  shadow(g, x, y - 1, 9);
  if (!img) { g.fillStyle = C.violet; g.fillRect(x - 6, y - 22, 12, 22); return; }
  g.save(); g.translate(x, 0); if (flip) g.scale(-1, 1);
  g.drawImage(img, frame * 40, 0, 40, 40, -20, y - 37, 40, 40);
  g.restore();
}

// ---------- under everything that stands ----------
export function ground(g, adv, me, now, want = null) {
  const w = adv.world, calm = still();
  if (w) {
    for (const s of w.stones) { // the old road's worn stones: dull, then lit from inside for a moment as the light runs on
      if (!near(s, me)) continue;
      const x = Math.round(s.x), y = Math.round(s.y), age = s.lit >= 0 ? w.time - s.lit : -1;
      const k = age < 0 ? 0 : calm ? (age < 6 ? 0.7 : 0) : age < 0.2 ? age / 0.2 : Math.max(0, 1 - (age - 0.2) / 2.6);
      const a = s.v % 2 ? 7 : 6;
      g.fillStyle = "rgba(46, 34, 47, .3)"; g.fillRect(x - a, y - 2, a * 2, 7);
      g.fillStyle = C.stoneDark; g.fillRect(x - a, y - 3, a * 2, 6); g.fillRect(x - a + 1, y - 4, a * 2 - 2, 8);
      g.fillStyle = C.stone; g.fillRect(x - a + 1, y - 3, a * 2 - 2, 5);
      g.fillStyle = C.stoneLo; g.fillRect(x - a + 2 + (s.v % 3), y - 1, 4, 1); g.fillRect(x + 1, y - 3, 1, 3);
      if (k > 0) { g.fillStyle = C.tealPale; g.globalAlpha = k * 0.85; g.fillRect(x - 3, y - 2, 6, 3); g.globalAlpha = k * 0.25; g.fillRect(x - a - 2, y - 5, a * 2 + 4, 10); g.globalAlpha = 1; }
    }
    if (w.hum) { // the hum: a thin ring running out over the ground from the sleeping stone, wherever that is
      // (still: a short arc on the ground, two steps from the creature, on the side it comes from, while the ring would pass)
      const dx = w.way.x - me.x, dy = w.way.y - me.y, d = Math.hypot(dx, dy) || 1;
      g.strokeStyle = C.tealPale;
      if (!calm) {
        const ang = Math.atan2(-dy, -dx), half = Math.min(Math.PI, 330 / Math.max(60, w.hum.r));
        if (Math.abs(w.hum.r - d) < 420) {
          g.lineWidth = 2; g.globalAlpha = 0.14 + 0.3 * w.hum.k; g.beginPath(); g.ellipse(w.way.x, w.way.y, w.hum.r, w.hum.r, 0, ang - half, ang + half); g.stroke();
          g.lineWidth = 1; g.globalAlpha *= 0.55; g.beginPath(); g.ellipse(w.way.x, w.way.y, Math.max(1, w.hum.r - 9), Math.max(1, w.hum.r - 9), 0, ang - half, ang + half); g.stroke();
        }
      } else if (d < (w.stage >= 1 ? HUM.wide : HUM.r)) { const ang = Math.atan2(dy, dx); g.lineWidth = 2; g.globalAlpha = 0.45; g.beginPath(); g.arc(me.x, me.y - 6, 44, ang - 0.45, ang + 0.45); g.stroke(); }
      g.globalAlpha = 1;
    }
  }
  for (const t of adv.things) {
    if (t.hidden) continue;
    if (t.kind === "dig_sign") for (const p of t.patches) if (near(p, me)) patch(g, p, t.open, want);
    if (t.kind === "worn_ring" && near(t, me)) footprints(g, t, now, calm);
    if (t.kind === "gazer" && !t.open && t.turn >= 1 && near(t, me)) gaze(g, t, now, calm);
  }
}
/** A patch of loose earth: a low oval with crumbs; dug, a hole with its earth thrown out. */
const POPPIES = ["battle/things/small_poppy_13.png", "battle/things/small_poppy_48.png"]; // (the dig sign's flowers)
const HEAP = [6, 9, 11, 13, 13, 14, 14, 13, 12, 10, 7]; // (half its width, row by row)
function patch(g, p, open, want) {
  const x = Math.round(p.x), y = Math.round(p.y), jig = p.t > 0 && !p.dug ? (Math.floor(p.t * 12) % 2 ? 1 : 0) : 0;
  if (p.dug) {
    if (zoneThing(g, want, "dug_patch", x, y)) return;
    g.fillStyle = C.soilDark; g.beginPath(); g.ellipse(x, y, 9, 5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.ink; g.beginPath(); g.ellipse(x, y + 1, 6, 3, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.soil; g.fillRect(x + 8, y - 3, 5, 3); g.fillRect(x - 12, y + 1, 4, 2);
    return;
  }
  if (open) return;
  if (zoneThing(g, want, "dig_mound", x + jig, y)) return;
  // (turned earth with a dark rim all round, so it doesn't get lost on sand; Chris, 2026-12-30)
  HEAP.forEach((r, i) => { g.fillStyle = C.ink; g.fillRect(x - r, y - 6 + i, r * 2, 1); });
  HEAP.forEach((r, i) => { if (i && i < HEAP.length - 1) { g.fillStyle = i < 7 ? C.soil : C.soilDark; g.fillRect(x - r + 1 + (i < 7 ? jig : 0), y - 6 + i, r * 2 - 2 - (i < 7 ? jig : 0), 1); } });
  g.fillStyle = C.soilDark; for (const [dx, dy, w] of [[-9, -1, 4], [3, -3, 5], [-2, 1, 6], [6, 0, 3]]) g.fillRect(x + dx, y + dy, w, 1);
  g.fillStyle = C.tan; for (const [dx, dy, w] of [[-6, -4, 5], [2, -4, 3], [-8, -2, 3], [4, -1, 3]]) g.fillRect(x + dx + jig, y + dy, w, 1);
}
/** The ring of prints round the stone: they light one after another as the player walks it. */
function footprints(g, t, now, calm) {
  const n = 18, lit = Math.min(1, Math.abs(t.walked || 0) / (NEED.laps * Math.PI * 2)), way = (t.walked || 0) < 0 ? -1 : 1;
  for (let k = 0; k < n; k++) {
    const ang = (k / n) * Math.PI * 2, r = 33 + (k % 2 ? 3 : -3);
    const x = Math.round(t.x + Math.cos(ang) * r), y = Math.round(t.y + Math.sin(ang) * r);
    const turn = ((ang * way) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const on = t.open || turn / (Math.PI * 2) < lit;
    g.fillStyle = on ? C.tealPale : "rgba(46, 34, 47, .42)";
    g.globalAlpha = on ? (calm ? 0.8 : 0.6 + 0.25 * Math.sin(now / 260 + k)) : 1;
    g.fillRect(x - 1, y - 2, 3, 4); g.fillRect(x, y + 3, 2, 1);
  }
  g.globalAlpha = 1;
}
/** Where the statue looks: three specks of its eyes' light drifting out that way and fading. */
function gaze(g, t, now, calm) {
  for (let k = 0; k < 3; k++) {
    const p = calm ? (k + 1) / 4 : ((now / 2600 + k / 3) % 1), d = 16 + p * 52;
    g.globalAlpha = calm ? 0.6 : Math.sin(Math.PI * p) * 0.7; g.fillStyle = C.tealPale;
    g.fillRect(Math.round(t.x + Math.cos(t.look) * d) - 1, Math.round(t.y - 8 + Math.sin(t.look) * d) - 1, 2, 2);
  }
  g.globalAlpha = 1;
}

// ---------- what stands, sorted with the creatures ----------
/** The things to sort in beside the area's own: the wayfarer, the birds on the ground, what each patch of earth lies by. */
export function extras(adv, me, now) {
  const out = [], w = adv.world;
  if (w) {
    if (w.folk && near(w.folk, me)) out.push({ kind: "wayfarer", x: w.folk.x, y: w.folk.y, folk: w.folk, time: w.time, flip: w.way.x < w.folk.x, me });
    for (const b of w.birds) if ((b.up === null || w.time - b.up < 2.4) && near(b, me, 320, 400)) out.push({ kind: "flock", x: b.x, y: b.up === null ? b.y : b.y + 200, b, time: w.time });
  }
  for (const t of adv.things) if (t.kind === "dig_sign" && !t.hidden) t.patches.forEach((p, i) => { if (near(p, me)) out.push({ kind: "dig_by", x: p.x, y: p.y - 9, by: p.by, id: t.id * 5 + i }); });
  return out;
}
const words = new Map();
/** The sign's word, in the language being learned (kept: asked every frame). */
function signWord(id) { const lang = studyLanguage(), key = `${lang}|${id}`; if (!words.has(key)) { const w = worldWord(id, lang); words.set(key, w ? w.word : ""); } return words.get(key); }

/** Dust falling from a rock door as it opens. */
function dustDown(g, x, y, H, now) {
  if (still()) return;
  g.fillStyle = C.tan;
  for (let i = 0; i < 6; i++) { const p = (now / 420 + i * 0.37) % 1; g.globalAlpha = 0.75 * (1 - p); g.fillRect(x - 12 + i * 5, y - H + Math.round(p * H), 1, 2); }
  g.globalAlpha = 1;
}

export const DRAW2 = {
  wayfarer: { layer: "extra", draw(g, t, now, want) { // (points while you are by it, sits looking about the rest of the time)
    const by = Math.hypot(t.me.x - t.x, t.me.y - t.y) < 60, x = Math.round(t.x), y = Math.round(t.y);
    muffle(g, want, "shorefisher", by ? 3 : still() ? 0 : [0, 0, 1, 0, 2][Math.floor(now / 700) % 5], x, y, by ? t.flip : false);
  } },
  flock: { layer: "extra", draw(g, t, now, want) {
    const { b } = t, up = b.up === null ? 0 : t.time - b.up, img = want("cove/gull.png"); // (12 x 8 frames, facing right: two flying, two standing)
    if (up && still()) return; // (less motion: they are simply gone)
    for (const o of b.each) {
      const x = Math.round(b.x + o.dx + b.dir * up * (70 + (o.v % 30))), y = Math.round(b.y + o.dy - up * (60 + (o.v % 25)) * (0.4 + up * 0.5));
      const flap = Math.floor((now + o.v) / 110) % 2;
      if (!up) {
        const peck = !still() && Math.floor((now + o.v * 3) / 400) % 6 === 0 ? 1 : 0;
        shadow(g, x, y, 4, 1.5);
        if (img) { g.save(); g.translate(x, 0); if (o.v % 2) g.scale(-1, 1); g.drawImage(img, 24 + peck * 12, 0, 12, 8, -6, y - 8, 12, 8); g.restore(); }
        else { g.fillStyle = C.white; g.fillRect(x - 3, y - 5 + peck, 6, 3); g.fillStyle = C.stone; g.fillRect(x - 1, y - 6 + peck, 4, 2); }
      } else {
        g.globalAlpha = Math.max(0, 1 - up / 2.4);
        if (img) { g.save(); g.translate(x, 0); if (b.dir < 0) g.scale(-1, 1); g.drawImage(img, flap * 12, 0, 12, 8, -6, y - 8, 12, 8); g.restore(); }
        else { g.fillStyle = C.white; g.fillRect(x - 5, y - (flap ? 2 : 0), 11, 1); }
        g.globalAlpha = 1;
      }
    }
  } },
  dig_by: { layer: "extra", draw(g, t, now, want) {
    const x = Math.round(t.x), y = Math.round(t.y);
    if (t.by === "tree" && pieceOf("tree_round")) { const i = want(pieceOf("tree_round").file); if (i) g.drawImage(i, x - (i.width >> 1), y - i.height + 2); } // (prototype new_ground; its shadow is in it)
    else if (t.by === "tree") { const i = want("battle/terrain/prop_tree_round.png"); shadow(g, x, y - 2, 14, 4); if (i) g.drawImage(i, 0, 0, 48, 64, x - 24, y - 62, 48, 64); else { g.fillStyle = C.leafLo; g.fillRect(x - 14, y - 44, 28, 26); g.fillStyle = C.woodDark; g.fillRect(x - 3, y - 18, 6, 18); } }
    else if (t.by === "stone" && rockOf("rock_big")) { const i = want(rockOf("rock_big").file); shadow(g, x, y - 1, 13); if (i) g.drawImage(i, x - (i.width >> 1), y + 1 - i.height); }
    else if (t.by === "stone") { const i = want("battle/terrain/prop_boulder.png"); shadow(g, x, y - 1, 8); if (i) g.drawImage(i, 0, 0, 16, 16, x - 12, y - 22, 24, 24); else { g.fillStyle = C.stone; g.fillRect(x - 9, y - 14, 18, 14); } }
    else if (zoneThing(g, want, "flower_clump", x, y)) return;
    else if (feature("new_ground") && POPPIES.every((f) => want(f))) { shadow(g, x, y - 1, 15); g.drawImage(want(POPPIES[1]), x - 7, y - 26); g.drawImage(want(POPPIES[0]), x - 19, y - 25); } // (a clump as big as the stone: the specks that lie about everywhere told nobody anything)
    else { const i = want("battle/terrain/decal_flowers.png"); for (let k = 0; k < 3; k++) { if (i) g.drawImage(i, k * 16, 0, 16, 16, x - 22 + k * 14, y - 12 - (k % 2) * 5, 16, 16); else { g.fillStyle = C.pink; g.fillRect(x - 14 + k * 12, y - 8, 4, 4); } } }
  } },
  dig_sign: { layer: "things", draw(g, t, now, want) { // a post, a board with a spade scratched on it, and the word (in the language being learned)
    const x = Math.round(t.x), y = Math.round(t.y), word = signWord(t.word);
    g.save();
    shadow(g, x, y - 1, 7);
    if (zoneThing(g, want, "dig_sign", x, y)) {
      const font = (px) => { g.font = `600 ${px}px system-ui, sans-serif`; };
      g.textAlign = "center"; g.textBaseline = "middle"; font(FACE.most); font(faceSize(g.measureText(word).width));
      g.fillStyle = C.ink; g.fillText(word, x + FACE.x, y + FACE.y); g.restore();
      return;
    }
    g.font = `600 ${word.length > 9 ? 9 : 11}px system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    const w = Math.max(30, Math.ceil(g.measureText(word).width) + 12);
    g.fillStyle = C.ink; g.fillRect(x - 2, y - 12, 5, 13); g.fillRect(x - w / 2 - 1, y - 39, w + 2, 29);
    g.fillStyle = C.woodDark; g.fillRect(x - 1, y - 12, 3, 12); g.fillStyle = C.tan; g.fillRect(x - w / 2, y - 38, w, 27); g.fillStyle = C.soil; g.fillRect(x - w / 2, y - 13, w, 2); g.fillRect(x - w / 2 + 3, y - 36, 1, 1); g.fillRect(x + w / 2 - 4, y - 36, 1, 1);
    g.fillStyle = C.ink; g.fillRect(x, y - 36, 1, 5); g.fillRect(x - 1, y - 37, 3, 1); g.fillRect(x - 1, y - 31, 3, 2); g.fillRect(x, y - 29, 1, 1); // (the spade)
    g.fillText(word, x, y - 19);
    g.restore();
  } },
  rock_door: { layer: "under", draw(g, t, now, want) { // shut: a hair-thin line in the rock; open: the stone slid to one side, a dark room behind
    const x = Math.round(t.x), y = Math.round(t.y), W = 26, H = 27, k = t.open ? t.slide || 0 : 0;
    g.save();
    if (!t.open) g.globalAlpha = 0.5; // (it stays a secret: only a careful eye finds it)
    const jog = t.open && k < 0.5 && !still() ? Math.floor(now / 60) % 2 : 0, own = zoneThing(g, want, t.open && k >= 0.5 ? "rock_door_open" : "rock_door_shut", x + jog, y);
    g.restore();
    if (own) {
      if (t.what === "writing" && k >= 1) { g.fillStyle = C.chalk; g.globalAlpha = 0.7; g.fillRect(x - 5, y - 16, 2, 1); g.fillRect(x - 2, y - 15, 3, 1); g.fillRect(x - 5, y - 12, 5, 1); g.globalAlpha = 1; }
      if (t.open && k < 1) dustDown(g, x, y, H, now);
      return;
    }
    if (!t.open) {
      // (a line a careful eye finds: darker than pale rock, paler than the dungeon's near-black stone, worn through in places)
      const line = (dx, dy, c, k) => { g.fillStyle = c; g.globalAlpha = k;
        g.fillRect(x - W / 2 + dx, y - H + 4 + dy, 1, 9); g.fillRect(x - W / 2 + dx, y - H + 15 + dy, 1, H - 15); g.fillRect(x + W / 2 - 1 + dx, y - H + 4 + dy, 1, 14); g.fillRect(x + W / 2 - 1 + dx, y - H + 20 + dy, 1, H - 20);
        g.fillRect(x - W / 2 + 4 + dx, y - H + dy, 8, 1); g.fillRect(x - W / 2 + 14 + dx, y - H + dy, W - 18, 1);
        for (const s of [-1, 1]) { g.fillRect(x + (s < 0 ? -W / 2 + 1 : W / 2 - 2) + dx, y - H + 2 + dy, 1, 2); g.fillRect(x + (s < 0 ? -W / 2 + 2 : W / 2 - 4) + dx, y - H + 1 + dy, 2, 1); } };
      if (t.dark) line(0, 0, C.stone, 0.42); else { line(1, 1, C.white, 0.14); line(0, 0, C.ink, 0.4); }
      g.globalAlpha = 1;
      return;
    }
    g.fillStyle = C.ink; g.fillRect(x - W / 2, y - H + 3, W, H - 3); g.fillRect(x - W / 2 + 3, y - H, W - 6, 3); // (the room's dark)
    g.fillStyle = "#1b1420"; g.fillRect(x - W / 2 + 3, y - H + 4, W - 6, H - 12);
    g.fillStyle = C.stoneDark; g.fillRect(x - W / 2 + 2, y - 4, W - 4, 3); // (its floor, where the light reaches)
    if (t.what === "writing" && k >= 1) { g.fillStyle = C.chalk; g.globalAlpha = 0.7; for (let i = 0; i < 4; i++) g.fillRect(x - 8 + i * 4, y - 22 + (i % 2), 3, 1); g.fillRect(x - 6, y - 19, 9, 1); g.globalAlpha = 1; }
    const w = Math.round((W - 2) * (1 - k)); // (the stone, sliding into the rock on the right)
    if (w > 0) { g.fillStyle = C.stoneLo; g.fillRect(x + W / 2 - 1 - w, y - H + 2, w, H - 2); g.fillStyle = C.stoneDark; g.fillRect(x + W / 2 - 1 - w, y - H + 2, 1, H - 2); }
    if (k < 1) dustDown(g, x, y, H, now);
  } },
  gazer: { layer: "things", draw(g, t, now, want) {
    const x = Math.round(t.x), y = Math.round(t.y), img = want("adventure/things/echo_statue.png"), lit = t.turn > 0 && !t.open;
    shadow(g, x, y - 1, 8);
    if (img) { g.save(); g.translate(x, 0); if (Math.cos(t.look) < 0 && t.turn >= 0.5) g.scale(-1, 1); g.drawImage(img, (lit ? 1 : 0) * 16, 0, 16, 32, -8, y - 31, 16, 32); g.restore(); }
    else { g.fillStyle = C.stone; g.fillRect(x - 6, y - 26, 12, 26); }
  } },
  worn_ring: { layer: "things", draw(g, t, now, want) {
    const x = Math.round(t.x), y = Math.round(t.y), rock = rockOf("rock_big"), img = want(rock ? rock.file : "battle/terrain/prop_boulder_mossy.png");
    shadow(g, x, y, 11);
    if (rock) { if (img) g.drawImage(img, x - (img.width >> 1), y + 2 - img.height); return; } // (prototype new_ground: the approved rock, at its own size)
    if (img) g.drawImage(img, 0, 0, 16, 16, x - 14, y - 25, 28, 28); else { g.fillStyle = C.stoneDark; g.fillRect(x - 9, y - 20, 18, 20); }
  } },
  bud: { layer: "things", draw(g, t) { // shut; its petals a step wider at each of four stages; open, they lie flat round the satchel
    const x = Math.round(t.x), y = Math.round(t.y), s = t.open ? 5 : t.stage;
    shadow(g, x, y, 8 + s);
    g.fillStyle = C.leafDark; g.fillRect(x - 9 - s, y - 4, 7 + s, 3); g.fillRect(x + 3, y - 4, 7 + s, 3); g.fillStyle = C.leafLo; g.fillRect(x - 8 - s, y - 5, 6 + s, 2); g.fillRect(x + 3, y - 5, 6 + s, 2);
    if (s >= 5) { g.fillStyle = C.pinkLo; g.fillRect(x - 14, y - 3, 28, 4); g.fillStyle = C.pink; g.fillRect(x - 13, y - 4, 8, 3); g.fillRect(x + 5, y - 4, 8, 3); return; }
    const h = 17, w = 4 + s;
    g.fillStyle = C.ink; g.fillRect(x - w - 1, y - h + 1, w * 2 + 2, h - 3); g.fillRect(x - w + 1, y - h - 2, w * 2 - 2, h);
    g.fillStyle = C.pinkLo; g.fillRect(x - w, y - h + 1, w * 2, h - 4); g.fillRect(x - w + 2, y - h - 1, w * 2 - 4, 3);
    g.fillStyle = C.pink; g.fillRect(x - w + 1, y - h + 2, Math.max(2, w - 1), h - 7);
    if (s) { g.fillStyle = C.gold; g.fillRect(x - s + 1, y - h - 1, Math.max(1, s * 2 - 2), 2 + s); }
  } },
  lamp_door: { layer: "things", draw(g, t, now, want) { // the door, a blue lamp burning on the post at its left, the post at its right bare; opened, both burn
    const x = Math.round(t.x), y = Math.round(t.y), img = want("adventure/things/door_sealed.png"), lamp = want("adventure/things/chain_lantern.png");
    shadow(g, x, y, 24, 5);
    if (img) g.drawImage(img, (t.open ? 5 : 3) * 48, 0, 48, 64, x - 24, y - 60, 48, 64); // (its fourth picture: shut, no seals; its last: open)
    else { g.fillStyle = C.stoneDark; g.fillRect(x - 20, y - 56, 40, 56); g.fillStyle = t.open ? C.ink : C.stoneLo; g.fillRect(x - 13, y - 44, 26, 44); }
    for (const side of [-1, 1]) {
      const lx = x + side * 33, ly = y + 3, burning = side < 0 || t.open;
      if (burning) { g.fillStyle = C.blue; g.globalAlpha = still() ? 0.28 : 0.22 + 0.07 * Math.sin(now / 260 + side); g.beginPath(); g.arc(lx, ly - 25, 13, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
      if (lamp) { if (burning) { g.drawImage(lamp, 32, 0, 16, 32, lx - 8, ly - 31, 16, 32); g.fillStyle = C.blue; g.fillRect(lx - 2, ly - 27, 4, 7); g.fillStyle = C.white; g.fillRect(lx - 1, ly - 25, 2, 3); } else g.drawImage(lamp, 0, 13, 16, 19, lx - 8, ly - 18, 16, 19); }
      else { g.fillStyle = C.wood; g.fillRect(lx - 1, ly - 18, 3, 18); if (burning) { g.fillStyle = C.blue; g.fillRect(lx - 4, ly - 30, 8, 12); } }
    }
  } },
  bell_post: { layer: "things", draw(g, t, now) { // a post and its empty hook; the bell hung, the snow is off a little door in the bank beside it
    const x = Math.round(t.x) - 10, y = Math.round(t.y), dx = x + 32;
    shadow(g, x, y, 6); shadow(g, dx, y + 2, 17, 4);
    g.fillStyle = C.ink; g.fillRect(x - 2, y - 38, 5, 38); g.fillRect(x - 2, y - 38, 15, 4); g.fillStyle = C.wood; g.fillRect(x - 1, y - 37, 3, 36); g.fillRect(x + 2, y - 37, 10, 2);
    g.fillStyle = C.stone; g.fillRect(x + 10, y - 34, 1, 3); if (!t.open) g.fillRect(x + 9, y - 31, 3, 1);
    if (t.open) { const s = still() ? 0 : Math.round(Math.sin(now / 220)); g.fillStyle = C.ink; g.fillRect(x + 6 + s, y - 31, 9, 9); g.fillStyle = C.gold; g.fillRect(x + 7 + s, y - 30, 7, 6); g.fillRect(x + 6 + s, y - 25, 9, 2); g.fillStyle = C.white; g.fillRect(x + 8 + s, y - 29, 1, 3); }
    g.fillStyle = C.stoneLo; g.beginPath(); g.ellipse(dx, y, 17, 25, 0, Math.PI, 0); g.fill(); // (the bank)
    if (t.open) { g.fillStyle = C.ink; g.fillRect(dx - 8, y - 17, 16, 17); g.fillRect(dx - 6, y - 19, 12, 2); g.fillStyle = C.glow; g.globalAlpha = 0.5; g.fillRect(dx - 5, y - 13, 10, 13); g.globalAlpha = 1; }
    g.fillStyle = C.white; g.beginPath(); g.ellipse(dx, y - (t.open ? 15 : 7), t.open ? 13 : 17, t.open ? 10 : 18, 0, Math.PI, 0); g.fill();
    if (t.open) { g.fillStyle = C.white; g.fillRect(dx - 17, y - 3, 8, 3); g.fillRect(dx + 9, y - 3, 8, 3); }
    else { g.fillStyle = C.stone; for (const [a, b] of [[-9, -5], [-4, -10], [2, -14], [7, -19]]) { g.fillRect(dx + a, y + b, 1, 2); g.fillRect(dx + a + 2, y + b, 1, 2); } } // (hoof marks, going up one way)
  } },
  bowl_mat: { layer: "under", draw(g, t, now, want) { // bowls in a ring and nobody there; with the hat, who is sitting round them
    const x = Math.round(t.x), y = Math.round(t.y);
    g.fillStyle = C.soilDark; g.fillRect(x - 19, y - 9, 38, 20); g.fillStyle = "#ab947a"; g.fillRect(x - 18, y - 8, 36, 18);
    g.fillStyle = C.soil; for (let k = 0; k < 6; k++) g.fillRect(x - 15 + k * 6, y - 8, 1, 18);
    for (const [a, b] of [[-11, -3], [0, -6], [11, -3], [7, 5], [-7, 5]]) {
      g.fillStyle = C.ink; g.fillRect(x + a - 3, y + b - 1, 7, 4); g.fillStyle = C.white; g.fillRect(x + a - 2, y + b - 1, 5, 1); g.fillStyle = C.stone; g.fillRect(x + a - 2, y + b + 1, 5, 1);
      if (!still()) { g.fillStyle = C.white; g.globalAlpha = 0.35; const r = ((now / 900 + a * 0.13) % 1); g.fillRect(x + a + Math.round(Math.sin(r * 6)), y + b - 3 - Math.round(r * 7), 1, 2); g.globalAlpha = 1; }
    }
    if (!t.open) return;
    muffle(g, want, "tailor", 0, x - 26, y + 4); muffle(g, want, "shorefisher", 0, x + 26, y + 4, true);
    for (const s of [-26, 26]) { g.fillStyle = C.ink; g.fillRect(x + s - 8, y - 27, 16, 3); g.fillRect(x + s - 5, y - 34, 10, 7); g.fillStyle = C.violet; g.fillRect(x + s - 4, y - 28, 8, 1); }
  } },
  foul_spring: { layer: "under", draw(g, t, now) { // a stone basin: dark water and a curved hole in its rim; the horn in it, clear water that glitters
    const x = Math.round(t.x), y = Math.round(t.y);
    const oval = (rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
    oval(25, 14, C.ink); oval(24, 13, C.stone); oval(20, 10, C.stoneDark); oval(19, 9, t.open ? "#0b8a8f" : "#313638");
    if (t.open) { oval(16, 7, C.teal); g.fillStyle = C.white; for (let k = 0; k < 4; k++) { if (!still() && Math.floor(now / 300 + k) % 3 === 0) continue; g.fillRect(x - 10 + k * 6, y - 2 + (k % 2) * 4, 3, 1); } }
    else { g.fillStyle = "#4c3e24"; g.fillRect(x - 9, y - 2, 8, 1); g.fillRect(x + 2, y + 3, 7, 1); }
    g.fillStyle = C.ink; g.beginPath(); g.arc(x + 17, y - 9, 4, 0, Math.PI * 2); g.fill();
    if (t.open) { g.strokeStyle = C.ink; g.lineWidth = 5; g.beginPath(); g.arc(x + 8, y - 11, 11, -1.7, 0.2); g.stroke(); g.strokeStyle = C.chalk; g.lineWidth = 3; g.beginPath(); g.arc(x + 8, y - 11, 11, -1.7, 0.2); g.stroke(); }
  } },
  drum_frame: { layer: "things", draw(g, t, now) { // scorched stones in a ring and a great drum on its stand: its front empty, then covered
    const x = Math.round(t.x), y = Math.round(t.y);
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, sx = x + Math.round(Math.cos(a) * 46), sy = y + 20 + Math.round(Math.sin(a) * 24); g.fillStyle = C.ink; g.fillRect(sx - 4, sy - 5, 9, 7); g.fillStyle = C.stoneDark; g.fillRect(sx - 3, sy - 4, 7, 4); g.fillStyle = C.stoneLo; g.fillRect(sx - 3, sy - 4, 4, 1); }
    shadow(g, x, y, 18, 4);
    g.fillStyle = C.ink; g.fillRect(x - 17, y - 6, 5, 7); g.fillRect(x + 12, y - 6, 5, 7);
    const ring = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y - 21, r, 0, Math.PI * 2); g.fill(); };
    ring(19, C.ink); ring(18, C.wood); ring(15, C.ink);
    if (t.open) { ring(14, C.chalk); g.fillStyle = C.tan; g.fillRect(x - 5, y - 22, 10, 1); g.fillRect(x - 1, y - 27, 2, 11); }
    else { ring(14, "#1b1420"); g.fillStyle = C.stoneDark; g.fillRect(x - 14, y - 22, 28, 1); }
    g.fillStyle = C.gold; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.fillRect(x + Math.round(Math.cos(a) * 16.5) - 1, y - 21 + Math.round(Math.sin(a) * 16.5) - 1, 2, 2); }
  } },
  filling_pool: { layer: "under", draw(g, t, now) { // a round pool, water pouring in at its side; stopped, low water and a wet floor
    const x = Math.round(t.x), y = Math.round(t.y) + 4;
    const oval = (rx, ry, c, dy = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y + dy, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
    oval(37, 22, C.ink); oval(36, 21, C.stoneDark); oval(33, 18, t.open ? C.soilDark : "#0b5e65");
    if (t.open) { oval(28, 14, C.soil, 1); oval(9, 4, "#0b8a8f", 2); }
    else { oval(29, 14, "#0b8a8f"); g.strokeStyle = C.tealPale; g.lineWidth = 1; for (let k = 0; k < 2; k++) { const r = still() ? 0.35 + k * 0.4 : (now / 1400 + k / 2) % 1; g.globalAlpha = 0.6 * (1 - r); g.beginPath(); g.ellipse(x - 14 + r * 14, y - 4 + r * 4, 5 + r * 20, 2 + r * 9, 0, 0, Math.PI * 2); g.stroke(); } g.globalAlpha = 1; }
    g.fillStyle = C.ink; g.beginPath(); g.arc(x - 25, y - 14, 5, 0, Math.PI * 2); g.fill();
    if (t.open) { g.fillStyle = C.tan; g.beginPath(); g.arc(x - 25, y - 14, 4, 0, Math.PI * 2); g.fill(); g.fillStyle = C.soil; g.fillRect(x - 28, y - 15, 7, 1); g.fillRect(x - 28, y - 13, 7, 1); }
    else { g.fillStyle = C.tealPale; g.fillRect(x - 25, y - 13, 3, 8); g.fillStyle = C.white; g.fillRect(x - 24, y - 12, 1, 6); }
  } },
  two_lock_door: { layer: "things", draw(g, t, now, want) { // a low iron door, a keyhole at each end; open, a road's light or a dark store behind it
    const x = Math.round(t.x), y = Math.round(t.y);
    if (zoneThing(g, want, t.open ? "double_door_open" : "double_door_shut", x, y)) return; // (two iron leaves in a stone frame; open, steps going down)
    shadow(g, x, y, 26, 4);
    g.fillStyle = C.ink; g.fillRect(x - 26, y - 34, 52, 35); g.fillStyle = C.stoneDark; g.fillRect(x - 25, y - 33, 50, 33); g.fillStyle = C.stoneLo; g.fillRect(x - 25, y - 33, 50, 2);
    g.fillStyle = C.ink; g.fillRect(x - 21, y - 28, 42, 28);
    if (t.open) { g.fillStyle = t.road ? C.violet : "#1b1420"; g.globalAlpha = t.road ? 0.8 : 1; g.fillRect(x - 19, y - 26, 38, 26); g.globalAlpha = 1; if (t.road) { g.fillStyle = C.white; g.globalAlpha = 0.5; g.fillRect(x - 7, y - 20, 14, 20); g.globalAlpha = 1; } g.fillStyle = "#4c3e24"; g.fillRect(x - 21, y - 28, 42, 3); return; }
    g.fillStyle = C.stoneDark; g.fillRect(x - 20, y - 27, 40, 27); g.fillStyle = C.stoneLo; g.fillRect(x - 20, y - 20, 40, 1); g.fillRect(x - 20, y - 8, 40, 1);
    for (const s of [-13, 13]) { g.fillStyle = C.gold; g.fillRect(x + s - 4, y - 18, 8, 9); g.fillStyle = C.ink; g.fillRect(x + s - 1, y - 16, 2, 2); g.fillRect(x + s - 1, y - 14, 1, 3); }
  } },
  stall: { layer: "things", draw(g, t, now, want, o = {}) {
    if (t.mat) return; // (the bowls are drawn already, bowl_mat)
    const x = Math.round(t.x), y = Math.round(t.y), up = t.up, left = t.wares.filter((w) => !w.sold).length;
    if (up) muffle(g, want, "tailor", still() || Math.floor(now / 900) % 4 ? 0 : 1, x, y - 7); // (the shopkeeper, behind the counter: drawn first, the stall over it)
    const fresh = pieceOf("stall_cloth"), img = want(fresh ? fresh.file : "battle/terrain/prop_stall_cloth.png"), sh = up ? 0 : wobbleOf(now, { id: t.id, d: o.d == null ? 1e9 : o.d, still: still() });
    if (fresh && img) { // (prototype new_ground: 41 x 51, its foot on row 48, its shadow in it)
      if (!up) g.drawImage(img, x - 19 + sh, y - 47);
      else { g.drawImage(img, 0, 0, 41, 17, x - 19, y - 47, 41, 17); g.drawImage(img, 0, 34, 41, 17, x - 19, y - 13, 41, 17); for (const [sx, w] of [[1, 3], [34, 3]]) g.drawImage(img, sx, 17, w, 17, x - 19 + sx, y - 30, w, 17); } // (roof, counter and posts: the keeper stands between)
    } else shadow(g, x, y, 17, 4);
    if (fresh && img) { /* drawn */ } else if (img && !up) g.drawImage(img, 0, 0, 32, 48, x - 16 + sh, y - 46, 32, 48);
    if (img && up) { g.drawImage(img, 0, 0, 32, 17, x - 16, y - 46, 32, 17); g.drawImage(img, 0, 33, 32, 15, x - 16, y - 13, 32, 15); } // (roof and counter: the keeper stands between)
    if (!img) { g.fillStyle = C.woodDark; g.fillRect(x - 16, y - 40, 32, 40); }
    if (!up) { // the shutter down over the front, a warm line of light at its foot
      g.fillStyle = C.ink; g.fillRect(x - 14 + sh, y - 30, 28, 19); g.fillStyle = C.soilDark; g.fillRect(x - 13 + sh, y - 29, 26, 17);
      g.fillStyle = C.soil; for (let k = 0; k < 4; k++) g.fillRect(x - 13 + sh, y - 28 + k * 4, 26, 1);
      g.fillStyle = C.gold; g.globalAlpha = still() ? 0.75 : 0.6 + 0.25 * Math.sin(now / 310) * Math.sin(now / 173); g.fillRect(x - 12 + sh, y - 13, 24, 1); g.globalAlpha = 1;
    } else if (left) { g.fillStyle = C.glow; g.globalAlpha = 0.16; g.beginPath(); g.ellipse(x, y + 3, 26, 9, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
  } },
};

// ---------- over the world ----------
/** What the new things' own tells are: a dig patch and a buried prize puff dust, the statue's eyes come on... */
const TELL2 = { rock_door: ["dust", 8], lamp_door: ["lamp", 60], bell_post: ["glint", 40], bowl_mat: ["glint", 12], foul_spring: ["glint", 12], drum_frame: ["glint", 40], filling_pool: ["glint", 22], two_lock_door: ["glint", 26], dig_sign: ["wobble", 36], gazer: ["eyes", 31], worn_ring: ["eyes", 18], bud: ["leaf", 16], stall: ["lamp", 26] };
export function over(g, adv, me, now) {
  const calm = still(), w = adv.world, k = farSight(adv.items) ? 2 : 1;
  if (w && w.light) { // the guiding light: a small warm flame with a soft round of light, bobbing
    const x = Math.round(w.light.x), y = Math.round(w.light.y - 10 + (calm ? 0 : Math.sin(now / 330) * 3));
    g.globalAlpha = 0.18 * w.light.k; g.fillStyle = C.gold; g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 0.35 * w.light.k; g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill();
    g.globalAlpha = w.light.k; g.fillRect(x - 2, y - 2, 4, 4); g.fillStyle = C.white; g.fillRect(x - 1, y - 1, 2, 2); g.globalAlpha = 1;
  }
  drawTells(g, adv.things, me, now, calm, k);
  const d = (p) => Math.hypot(p.x - me.x, p.y - me.y) / k;
  for (const t of adv.things) {
    if (t.hidden || t.open || (t.kind === "stall" && t.up)) continue;
    if (t.kind === "dig_sign") t.patches.forEach((p, i) => { if (!p.dug && d(p) <= FAR) drawTell(g, "dust", p.x, p.y, now, { id: t.id * 5 + i, d: d(p), still: calm }); });
    if (t.kind === "gazer" && t.turn >= 1 && d(t.spot) <= FAR) drawTell(g, "dust", t.spot.x, t.spot.y, now, { id: t.id + 40, d: d(t.spot), still: calm });
    const own = TELL2[t.kind];
    if (own && d(t) <= FAR) drawTell(g, own[0], t.x, t.y, now, { id: t.id, d: d(t), still: calm, h: own[1] });
  }
}
/** The mini-map: the open stall, the guiding light, and with Jamshid's cup the secrets near by. */
export function dots(adv, me) {
  const out = [];
  for (const t of adv.things) {
    if (t.kind === "stall" && t.up && t.wares.some((w) => !w.sold)) out.push({ x: t.x, y: t.y, c: C.glow });
    else if (t.secret && t.kind !== "rock_door" && !t.open && !t.hidden && !onlyThere(t) && me && farSight(adv.items) && Math.hypot(t.x - me.x, t.y - me.y) < 340) out.push({ x: t.x, y: t.y, c: C.tealPale });
  }
  return out;
}
/** The pictures these ask for, so the arena waits for them with the rest (adventure-draw.js). */
export const FILES = ["muffle/shorefisher.png", "muffle/tailor.png", "cove/gull.png", "battle/terrain/prop_tree_round.png", "battle/terrain/prop_boulder.png", "battle/terrain/prop_boulder_mossy.png", "battle/terrain/decal_flowers.png", "battle/terrain/prop_stall_cloth.png", "adventure/things/echo_statue.png", "adventure/things/door_sealed.png", "adventure/things/chain_lantern.png"];
/** Those asked for now: with prototype new_ground the new tree and stall in place of today's. */
export const filesNow = () => zoneFiles().concat(feature("new_ground") ? POPPIES : []).concat(FILES.flatMap(nowFor), rockOf("rock_big") ? rockOf("rock_big").file : []);
