// What the ways in, the entrances and the ways out look like for every boss but the Geode warden (bossplaces.js, prototype
// adv_boss_places; bossplace-draw.js asks for them). Only the drawing.
//
// The lamp, the bell and the arch have their pictures (PixelLab, 2026-12-28). PLACEHOLDERS, drawn here by code in the 64
// colours: everything marked STAND-IN. LOOK_ART lists the pictures to come: the file, its name here in DRAWN and in
// artgate.js, and it takes over.
//
// No flash and nothing that blinks fast: the bolt that lights the lamp fades in and out, thin; smoke, fog and spray close and
// open once. With less motion asked for the screen only fades (bossplace-draw.js).
import { SOFT } from "./softground.js";
import { coverOf, seaStands } from "./bossplace-tide-draw.js"; // (prototype tide_walk)
import { calm } from "./daylight-ui.js";
import { pieceOf } from "./newprops.js";
import { GRAB_FILES, grabCarries } from "./bossplace-grab.js";
import { CLIMB, ENTER, RISE, SLIDE } from "./bossplaces.js";
import { ARCH } from "./bossplace-ways.js";
import { drawGrand, drawVolcano, upInto } from "./bossplace-grand-draw.js"; // (prototype grand_ways)
import { feature } from "../prototype.js";
import { STRIPS, WATER_FX, fxFile, stripFile } from "./bossstrips.js";
import { KINDS as MUFFLES } from "./advcrew.js";

const INK = "#2e222f", BRASS = "#f79617", BRASSHI = "#f9c22b", SLATE = "#625565", SLATEHI = "#7f708a", SLATELO = "#3e3546", WOOD = "#966c6c", WOODHI = "#ab947a", ROPE = "#fdcbb0", FOAM = "#ffffff", FOG = "#c7dcd0", FOGLO = "#9babb2", SMOKE = "#7f708a", SMOKEHI = "#9babb2", FIRE = "#fb6b1d", GLOWC = "#fbb954", TEAL = "#0eaf9b", SEA = "#4d65b4", VIOLET = "#a884f3";
const R = Math.round, TURN = Math.PI * 2, clamp = (v) => Math.max(0, Math.min(1, v));
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;
const still = calm; // (asked many times a frame: daylight-ui.js keeps the answer)
const glow = (g, x, y, r, col, a) => { const h = g.createRadialGradient(x, y, 2, x, y, r); h.addColorStop(0, rgba(col, a)); h.addColorStop(1, rgba(col, 0)); g.fillStyle = h; g.fillRect(x - r, y - r, r * 2, r * 2); };
const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(R(x), R(y), R(w), R(h)); };
const near = (more, t) => more && more.adv && more.adv.near && more.adv.near.thing === t.id && !(t.way && more.adv.place && more.adv.place.ready); // (an open way in: its own line says where)
const ring = (g, x, y, now, w) => { g.strokeStyle = rgba(BRASSHI, 0.6 + 0.3 * Math.sin(now / 140)); g.lineWidth = 1; g.beginPath(); g.ellipse(x, y + 1, w, w * 0.32, 0, 0, TURN); g.stroke(); };
/** A soft round of smoke or fog in whole-pixel rows, so that it sits with the pixel art. */
export function puff(g, x, y, r, col, a) {
  if (r < 1 || a <= 0) return;
  g.fillStyle = rgba(col, Math.min(1, a));
  for (let dy = -Math.floor(r); dy <= r; dy += 2) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy))); if (w > 0) g.fillRect(R(x) - w, R(y) + dy, w * 2, 2); }
}
/** Fog with no edge to it. */
function soft(g, x, y, r, col, a) {
  if (r < 2 || a <= 0) return;
  const h = g.createRadialGradient(x, y, r * 0.15, x, y, r); h.addColorStop(0, rgba(col, Math.min(1, a))); h.addColorStop(0.55, rgba(col, Math.min(1, a) * 0.7)); h.addColorStop(1, rgba(col, 0)); g.fillStyle = h; g.fillRect(x - r, y - r, r * 2, r * 2);
}
/** The pictures, in and to come: `file` under game-art/, its frame in px, how many frames, `foot`: the pixel of it that stands on
 * the spot (without it: the middle, 6 px over its lower edge), `ms`: how long a frame stays. */
export const LOOK_ART = {
  lamp: { file: "adventure/things/great_lamp.png", w: 96, h: 80, n: 4, foot: [46, 79] }, // (unlit; a small flame, larger, small)
  bell: { file: "adventure/things/tide_bell.png", w: 96, h: 112, n: 4, foot: [48, 108], ms: 220 }, // (middle, left, middle, right)
  half: { file: "adventure/things/marsh_arch_half.png", w: 128, h: 112, n: 1, foot: [64, 107] },
  arch: { file: "adventure/things/marsh_arch.png", w: 128, h: 112, n: 1, foot: [64, 107] }, // (the same place as the half)
  hill: { file: "adventure/things/geode_hill.png", w: 256, h: 176, n: 1, foot: [116, 124] }, // (prototype geode_hall: out of the hillside)
  ruin: { file: "adventure/things/yard_ruin.png", w: 256, h: 176, n: 1, foot: [126, 105] }, // (prototype static_hall)
  outcrop: { file: "adventure/things/court_outcrop.png", w: 256, h: 176, n: 1, foot: [111, 115] }, // (prototype testigo_hall)
  river_drain: { file: "adventure/things/river_drain.png", w: 256, h: 176, n: 1, foot: [108, 104] }, // (prototype mumbler_hall)
  river_drain_water: { file: "adventure/things/river_drain_water.png", w: 256, h: 176, n: 1, foot: [108, 104] },
  willow_gate: { file: "adventure/things/willow_gate.png", w: 256, h: 176, n: 1, foot: [126, 112] }, // (prototype silat_hall)
  ice_cleft: { file: "adventure/things/pass_cleft.png", w: 256, h: 176, n: 1, foot: [107, 143] }, // (prototype ice_stairs)
  water_gate: { file: "adventure/things/marsh_gate.png", w: 160, h: 128, n: 1, foot: [81, 120] }, // (prototype nasnas_hall: the same arch from its other side, planks through it)
  crater: { file: "adventure/things/crater.png", w: 128, h: 96, n: 1, foot: [64, 95] },
  stair: { file: "adventure/things/whisper_stair.png", w: 128, h: 96, n: 1, foot: [64, 95] },
  gate: { file: "adventure/things/yard_gate.png", w: 128, h: 96, n: 1, foot: [64, 95] }, // (its opening 72 by 41, empty: the bars hang in it)
  gatebars: { file: "adventure/things/yard_gate_bars.png", w: 128, h: 96, n: 1, foot: [64, 95] },
  drainbank: { file: "adventure/things/drain_bank.png", w: 96, h: 64, n: 1, foot: [48, 57] }, // (the drain set in a bank of earth: its wall broken off on both sides, two bars gone)
  breach: { file: "adventure/things/wall_breach.png", w: 96, h: 64, n: 1, foot: [48, 57] },
  raft: { file: "adventure/things/tide_raft.png", w: 64, h: 48, n: 1, foot: [32, 42] },
  spout: { file: "adventure/things/lamp_spout.png", w: 48, h: 64, n: 1, foot: [24, 56] },
  tunnel: { file: "adventure/things/mine_tunnel.png", w: 96, h: 80, n: 1, foot: [48, 79] }, // (its mouth black, no cart in it)
  cart: { file: "adventure/things/ride_cart.png", w: 48, h: 40, n: 1, foot: [24, 38] }, // (empty, seen from behind)
  cartside: { file: "adventure/things/ride_cart_side.png", w: 48, h: 32, n: 1, foot: [23, 30] },
  wagon: { file: "battle/terrain/prop_hollin_wagon.png", w: 64, h: 64, n: 4, ms: 240, foot: [32, 57] },
  view: { file: "battle/terrain/prop_fog_view.png", w: 96, h: 96, n: 1, foot: [48, 92] },
  portalwall: { file: "adventure/things/portal_wall_left.png", w: 45, h: 64, n: 1, foot: [93, 66] }, // (the Lost Steps' portal, in parts: all from its foot, the middle of the lowest step)
  portalwall2: { file: "adventure/things/portal_wall_right.png", w: 64, h: 84, n: 1, foot: [-42, 83] },
  portalarch: { file: "adventure/things/portal_arch.png", w: 90, h: 89, n: 1, foot: [48, 112] },
  portalsteps: { file: "adventure/things/portal_steps.png", w: 90, h: 24, n: 1, foot: [48, 23] },
  portalmist: { file: "adventure/things/portal_mist.png", w: 48, h: 60, n: 4, foot: [25, 81] },
  portalshut: { file: "adventure/things/portal_shut.png", w: 48, h: 60, n: 1, foot: [25, 81] },
  icefall: { file: "adventure/things/ice_fall.png", w: 112, h: 112, n: 6, foot: [56, 106] }, // (whole, three of cracking, broken, open)
  roofhole: { file: "adventure/things/ice_roof_hole.png", w: 64, h: 96, n: 1, foot: [32, 90] },
  shelf: { file: "adventure/things/jar_shelf.png", w: 160, h: 104, n: 7, foot: [80, 100] }, // (shut and dark, shut and lit, three of sliding, two of standing open)
};
const DRAWN = new Set(Object.keys(LOOK_ART));
/** `frame`: that one of its frames, not the one whose time it is. */
function pic(g, name, x, y, now, want, frame = null) {
  const a = LOOK_ART[name], img = DRAWN.has(name) ? want(a.file) : null;
  if (!img) return false;
  g.drawImage(img, (frame != null ? frame : still() ? 0 : Math.floor(now / (a.ms || 160)) % a.n) * a.w, 0, a.w, a.h, x - (a.foot ? a.foot[0] : a.w / 2), a.foot ? y - a.foot[1] : y + 6 - a.h, a.w, a.h);
  return true;
}

/** Where the lamp's spout ends, from its foot. */
export const SPOUT = { x: 45, y: -49 };
const wisps = (g, x, y, now, n, w, h, a) => { for (let i = 0; i < n; i++) { const t = still() ? i * 1.7 : now / 2600 + i * 1.7; puff(g, x + Math.sin(t) * w, y - (i / n) * h - 4 + Math.cos(t * 0.8) * 5, 9 + (i % 3) * 5, i % 2 ? FOG : FOGLO, a); } };

/** The ways in, by PLACES way.look. */
export const WAYS = {
  lamp(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y) + 4, p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need)), gone = p && p.crossed;
    if (!gone) { // seen from far off: a thread of warm light standing over it
      const b = still() ? 0.8 : 0.7 + 0.3 * Math.sin(now / 1100), sh = g.createLinearGradient(0, y - 46, 0, y - 190);
      sh.addColorStop(0, rgba(GLOWC, 0.3 * b + 0.15 * k)); sh.addColorStop(1, rgba(GLOWC, 0)); g.fillStyle = sh; g.beginPath(); g.moveTo(x - 12, y - 44); g.lineTo(x - 30, y - 190); g.lineTo(x + 30, y - 190); g.lineTo(x + 12, y - 44); g.closePath(); g.fill();
      if (k > 0) glow(g, x + SPOUT.x, y + SPOUT.y, 14 + 26 * k, GLOWC, 0.55); // (the mouth of the spout warms with every card)
    }
    if (!gone && feature("adv_boss_art")) for (const f of GRAB_FILES) want(f); // (he comes up out of it: bossplace-grab.js)
    const lit = p && p.state === "enter" && (p.grab != null ? p.grab > 0.05 && p.grab < 0.45 : p.t > 0.22); // (the bolt lights it: a small flame first, then the full one)
    pic(g, "lamp", x, y, now, want, lit ? (p.t < 0.45 || still() ? 1 : 1 + (Math.floor(now / 260) % 3)) : 0);
  },
  half_arch(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need)), gone = p && p.crossed;
    if (!gone) { const sh = g.createLinearGradient(0, y - 60, 0, y - 230); sh.addColorStop(0, rgba(FOG, 0.34)); sh.addColorStop(1, rgba(FOG, 0)); g.fillStyle = sh; g.beginPath(); g.moveTo(x - 26, y - 60); g.lineTo(x - 44, y - 230); g.lineTo(x + 44, y - 230); g.lineTo(x + 26, y - 60); g.closePath(); g.fill(); }
    if (k > 0 && !gone) { g.save(); g.globalAlpha *= 0.42 * k; pic(g, "arch", x, y, now, want); g.restore(); } // the other half, no more than fog as yet
    pic(g, "half", x, y, now, want);
    if (!gone) wisps(g, x, y + 2, now, 7, 46, 26, 0.16 + 0.16 * k);
  },
  tide_bell(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need)), on = !(p && p.crossed), rings = on && !still() && (k > 0 || now % 5200 < 880);
    if (on) glow(g, x, y - 48, 78, TEAL, 0.22 + 0.2 * k);
    pic(g, "bell", x, y, now, want, rings ? null : 0); // (the wind moves it now and then; with the first card it rings)
  },
  /** The crater itself lies on the ground beyond the lava (lookGround): here only where one stands. */
  crater() {},
  /** The stair lies in the ground too: here its breath. */
  stair(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need));
    if (!(p && p.crossed)) for (let i = 0; i < 6; i++) { const q = still() ? (i + 0.5) / 6 : (now / 3200 + i / 6) % 1; soft(g, x + Math.sin(i * 2.2 + q * 4) * 22, y - 46 - q * (50 + 40 * k), 8 + q * 14, i % 2 ? VIOLET : SMOKEHI, (0.3 + 0.35 * k) * (1 - q) * Math.min(1, q * 5)); }
  },
  /** Two willows with the dark between them. The voice goes out from there in rings; thorns come up on the way in, one with every
   * card: they are hers. */
  big_willow(g, t, now, want, more) { drawGrand(g, "big_willow", t, now, want, more && more.adv && more.adv.place, still()); },
  big_keep(g, t, now, want, more) { drawGrand(g, "big_keep", t, now, want, more && more.adv && more.adv.place, still()); },
  big_gate(g, t, now, want, more) { drawGrand(g, "big_gate", t, now, want, more && more.adv && more.adv.place, still()); },
  big_arch(g, t, now, want, more) { drawGrand(g, "big_arch", t, now, want, more && more.adv && more.adv.place, still()); },
  calling_trees(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need)), gone = p && p.crossed, sp = want("boss/silat/sprout.png");
    if (!gone) { const sh = g.createLinearGradient(0, y - 40, 0, y - 210); sh.addColorStop(0, rgba("#91db69", 0.3)); sh.addColorStop(1, rgba("#91db69", 0)); g.fillStyle = sh; g.beginPath(); g.moveTo(x - 14, y - 34); g.lineTo(x - 34, y - 210); g.lineTo(x + 34, y - 210); g.lineTo(x + 14, y - 34); g.closePath(); g.fill(); }
    soft(g, x, y - 24, 40, "#165a4c", 0.95); soft(g, x, y - 16, 28, INK, 0.95);
    if (!gone) for (let i = 0; i < 3; i++) { const q = still() ? (i + 1) / 4 : (now / 2600 + i / 3) % 1, r = 8 + q * (46 + 30 * k); g.strokeStyle = rgba(FOG, 0.75 * (1 - q)); g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - 18, r, r * 0.6, 0, 0, TURN); g.stroke(); }
    willow(g, x - 40, y + 4, want, false); willow(g, x + 40, y + 4, want, true);
    if (sp && !(p && (p.ready || p.state === "enter"))) for (let i = 0; i < R(k * 8 * (p && p.open ? clamp(1 - p.o / 0.6) : 1)); i++) g.drawImage(sp, 48, 0, 24, 16, R(x + (i % 2 ? 9 : -9)) - 12, R(y + 22 - i * 5) - 14, 24, 16);
  },
  mine_tunnel(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need)), gone = p && p.crossed, off = gone || (p && p.state === "enter" && p.t > 0.4);
    if (!gone) glow(g, x, y - 26, 80, GLOWC, 0.3 + 0.15 * k);
    if (!(p && p.state === "enter")) { tunnel(g, x, y - 12, now, want); track(g, x, y - 14, 34, want); } // (then it lies under whoever rides in: lookGround)
    if (!off) rideCart(g, x + (still() || !k ? 0 : R(Math.sin(now / 45) * k * 1.2)), y + 4, now, want); // (it shakes harder with every card)
  },
  /** The figure itself is drawn as the monument it is (advboss-draw.js stone_guide): here its eyes, one opening with every card. */
  stone_eyes(g, t, now, want, more) {
    const p = more && more.adv && more.adv.place; if (!p || p.crossed || !p.guide) return;
  },
  /** Hollin's wagon: a lantern lights with every card. Open it lies under whoever climbs on (lookGround). */
  hollin_wagon(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place;
    if (!(p && (p.open || p.state === "enter"))) wagon(g, x, y, clamp(t.got / Math.max(1, t.need)), now, want, more);
  },
  /** The last steps, in fog: it thins with every card. Open they lie under whoever climbs them (lookGround). */
  last_steps(g, t, now, want, more) {
    const x = R(t.x) - 8, y = R(t.y), p = more && more.adv && more.adv.place, on = p && (p.open || p.state === "enter"), k = clamp(t.got / Math.max(1, t.need));
    { const m = p && p.march, o = p && p.open ? clamp(p.o / 1.1) : on ? 1 : 0; lastSteps(g, x, y, now, want, on ? 1 - clamp(o * 1.6) : 1, m ? Math.max(0.55 * m.k, m.light) : o > 0 && o < 1 ? 0.85 * Math.sin(Math.PI * o) : 0); } // (shut to the last card; it wakes with light)
    const left = on ? (p.state === "enter" ? 0 : 0.35 * (1 - clamp(p.o / 1.1))) : 0.5 - 0.4 * k, up = on ? 46 * clamp(p.o / 1.1) : 0;
    if (left > 0) for (let i = 0; i < 22; i++) { const w = still() ? i * 1.7 : now / 2400 + i * 1.7; soft(g, x - 44 + ((i * 37) % 89) + Math.sin(w) * 6, y - 4 - ((i * 23) % 84) - up + Math.cos(w * 0.8) * 3, 20 + (i % 4) * 5, i % 3 ? "#ffffff" : FOG, left * 0.95); }
  },
  /** The frozen waterfall: cracked further with every third card. Open it lies under whoever walks in (lookGround). */
  ice_fall(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need)), gone = p && p.crossed;
    if (!(p && (p.open || p.state === "enter")) || gone) iceFall(g, x, y, gone ? 5 : Math.ceil(k * 3), now, want);
  },
  /** The great shelf: a jar lights with every card. Sliding and open it lies under whoever walks in (lookGround). */
  jar_shelf(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need)), gone = p && p.crossed;
    if (!(p && (p.open || p.state === "enter")) || gone) jarShelf(g, x, y, gone ? 1 : k, now, want);
  },
  fort_gate(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need)), gone = p && p.crossed, on = p && (p.state === "enter" || p.open);
    gate(g, x, y, gone ? 0 : p && p.open ? 0.8 + 0.2 * clamp(p.o / 0.6) : on ? 1 : k * 0.8, now, want, !gone && !on, !on); // (whoever runs in is seen against the dark behind it, which is on the ground then: lookGround) (up a little with every card; somebody small behind it, frightened of everything)
    for (const [id, dx, dy] of [["barrel", -52, 8], ["signal_horn", 40, 10]]) { const img = want((pieceOf(id) || { file: `battle/terrain/prop_${id}.png` }).file), sh = still() || gone ? 0 : R(Math.sin(now / 60) * Math.max(0, Math.sin(now / 900 + dx)) ** 4); if (img) g.drawImage(img, x + dx - img.width / 2 + sh, y + dy - img.height); }
  },
};
/** The shelf's ten small jars as [x, y] in a frame of its picture (each with its light 13 by 13), in the order they light: the
 * lowest first, left and right by turns; the great one in the middle lights with the last card. */
const JARS = [[41, 81], [112, 80], [46, 65], [117, 65], [30, 49], [103, 50], [44, 33], [118, 36], [41, 10], [109, 9]], GREAT = [66, 50, 28, 30];
/** The shelf shut, `k` of its jars lit; with `o` (s since it began to open) sliding apart to the lit doorway. */
function jarShelf(g, x, y, k, now, want, o = null) {
  const a = LOOK_ART.shelf, img = want(a.file), n = R(k * JARS.length), x0 = x - a.foot[0], y0 = y - a.foot[1];
  if (!pic(g, "shelf", x, y, now, want, o == null ? 0 : o < 0.3 ? 1 : o < 1.5 ? 2 + Math.min(2, Math.floor((o - 0.3) / 0.4)) : 5 + (still() ? 0 : Math.floor(now / 520) % 2)) || o != null) return;
  const light = ([jx, jy, w = 13, h = 13], i) => { glow(g, x0 + jx + w / 2, y0 + jy + h / 2, w + 2, GLOWC, 0.3 + (still() ? 0 : 0.1 * Math.sin(now / 420 + i * 1.7))); g.drawImage(img, a.w + jx, jy, w, h, x0 + jx, y0 + jy, w, h); };
  JARS.slice(0, n).forEach(light); if (k >= 1) light(GREAT, 0);
}
/** The ten lanterns on Hollin's wagon as [x, y, w, h] in a frame of its picture, in the order they light. */
const LANTERNS = [[0, 25, 7, 8], [57, 25, 7, 8], [9, 26, 9, 7], [50, 27, 4, 5], [17, 24, 6, 7], [42, 24, 6, 7], [23, 27, 4, 5], [36, 26, 6, 8], [29, 24, 6, 7], [0, 5, 10, 9]];
const unlit = new WeakMap(), DARKER = { "255,255,255": [171, 148, 122], "251,255,134": [150, 108, 108], "249,194,43": [98, 85, 101], "247,150,23": [76, 62, 36], "251,185,84": [98, 85, 101], "230,144,78": [76, 62, 36] };
function unlitOf(img) {
  let c = unlit.get(img); if (c || typeof document === "undefined") return c;
  c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const d = c.getContext("2d", { willReadFrequently: true }); d.drawImage(img, 0, 0);
  for (let f = 0; f * 64 < img.width; f++) for (const [x, y, w, h] of LANTERNS) { const q = d.getImageData(f * 64 + x, y, w, h), D = q.data; for (let i = 0; i < D.length; i += 4) { const to = D[i + 3] && DARKER[`${D[i]},${D[i + 1]},${D[i + 2]}`]; if (to) [D[i], D[i + 1], D[i + 2]] = to; } d.putImageData(q, f * 64 + x, y); }
  unlit.set(img, c); return c;
}
function wagon(g, x, y, k, now, want, more = null) {
  const a = LOOK_ART.wagon, img = want(a.file); if (!img) return; const f = still() ? 0 : Math.floor(now / a.ms) % a.n, x0 = x - a.foot[0], y0 = y - a.foot[1], n = R(k * LANTERNS.length);
  g.drawImage(n < LANTERNS.length ? unlitOf(img) || img : img, f * 64, 0, 64, 64, x0, y0, 64, 64);
  LANTERNS.slice(0, n).forEach(([lx, ly, w, h], i) => { if (n < LANTERNS.length) g.drawImage(img, f * 64 + lx, ly, w, h, x0 + lx, y0 + ly, w, h); glow(g, x0 + lx + w / 2, y0 + ly + h / 2, 13, GLOWC, 0.32 + (still() ? 0 : 0.1 * Math.sin(now / 420 + i * 1.7))); });
  if (n && more && more.adv && more.adv.shine) more.adv.shine.push({ x, y: y - 26, r: 30 + n * 6, k: 0.2 + 0.05 * n });
}
/** The portal's opening as a path; its measures: bossplace-ways.js ARCH. */
function opening(g, x, y) {
  const O = ARCH.open; g.beginPath(); g.moveTo(x + O.x0, y + O.y1); g.lineTo(x + O.x0, y + O.y0 + O.round); g.ellipse(x + (O.x0 + O.x1) / 2, y + O.y0 + O.round, (O.x1 - O.x0) / 2, O.round, 0, Math.PI, 2 * Math.PI); g.lineTo(x + O.x1, y + O.y1); g.closePath();
}
/** The portal of the last steps, its foot at (x, y): the wall's stumps, the mist (`shut`: how much of it is still the dull one), the arch, the
 * steps. `glow`: the light in it as it wakes and as one goes in. The mist breathes: each picture fades over into the next. */
function lastSteps(g, x, y, now, want, shut = 0, glow = 0) {
  pic(g, "portalwall", x, y, now, want); pic(g, "portalwall2", x, y, now, want);
  const a0 = g.globalAlpha;
  if (shut < 1) { const q = still() ? 0 : now / ARCH.breath, i = Math.floor(q) % 4, u = q % 1; pic(g, "portalmist", x, y, now, want, i); if (u > 0) { g.globalAlpha = a0 * u; pic(g, "portalmist", x, y, now, want, (i + 1) % 4); } g.globalAlpha = a0; g.save(); opening(g, x, y); g.fillStyle = "rgba(168, 132, 243, 0.24)"; g.fill(); g.restore(); } // (a soft violet over it: by its own few colours alone it looks a little pale green)
  if (shut > 0) { g.globalAlpha = a0 * shut; pic(g, "portalshut", x, y, now, want); }
  g.globalAlpha = a0;
  if (glow > 0) { g.save(); opening(g, x, y); g.fillStyle = `rgba(255, 255, 255, ${Math.min(1, glow)})`; g.fill(); g.restore(); }
  pic(g, "portalarch", x, y, now, want); pic(g, "portalsteps", x, y, now, want);
}
/** The arch before whoever is in it. */
export const archFront = (g, x, y, now, want) => pic(g, "portalarch", x, y, now, want);
/** The frozen waterfall's picture `i`; with `o` (s since it began to break) its pieces come down. */
function iceFall(g, x, y, i, now, want, o = null) {
  pic(g, "icefall", x, y, now, want, i);
  if (o != null && o < 1.3 && !still()) for (let k = 0; k < 14; k++) { const u = clamp((o - 0.25 - (k % 4) * 0.06) / 0.6); if (u > 0 && u < 1) { const s = 2 + (k % 3); box(g, x - 20 + ((k * 13) % 41) + (k % 2 ? 9 : -9) * u, y - 46 + ((k * 17) % 30) * (1 - u) + 46 * u * u, s, s, k % 3 ? "#8fd3ff" : "#ffffff"); } }
}
/** The light that falls out of the open door onto the boards. */
function doorLight(g, x, y, u) { if (u <= 0) return; const sh = g.createLinearGradient(0, y - 4, 0, y + 78); sh.addColorStop(0, rgba("#fbb954", 0.4 * u)); sh.addColorStop(1, rgba("#fbb954", 0)); g.fillStyle = sh; g.beginPath(); g.moveTo(x - 24, y - 2); g.lineTo(x - 52, y + 78); g.lineTo(x + 52, y + 78); g.lineTo(x + 24, y - 2); g.closePath(); g.fill(); }
const willowArt = () => (pieceOf("tree_willow") || { file: "battle/terrain/prop_tree_willow.png" }).file; // (prototype new_ground)
const willow = (g, x, y, want, flip) => { const img = want(willowArt()); if (!img) { box(g, x - 5, y - 30, 10, 30, INK); return; } g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(img, -24, -64); g.restore(); };
/** STAND-IN: a tunnel's mouth in a mound of rock, two pit props and a beam; its foot at (x, y). */
function tunnel(g, x, y, now, want) {
  if (pic(g, "tunnel", x, y, now, want)) return;
  for (let q = 0; q < 66; q++) { const w = R(46 * Math.sqrt(1 - (q / 68) ** 2) + Math.sin(q * 0.7) * 2 + Math.sin(q * 0.23) * 2); box(g, x - w - 1, y - q, w * 2 + 2, 1, INK); box(g, x - w, y - q, w * 2, 1, SLATELO); box(g, x - w, y - q, w * 1.1, 1, SLATE); if (q % 11 < 1) box(g, x - w + 3, y - q, w * 0.7, 1, SLATEHI); }
  box(g, x - 20, y - 46, 40, 48, INK);
  const post = want("battle/terrain/prop_timber_prop.png"); for (const dx of [-24, 24]) if (post) g.drawImage(post, x + dx - 8, y - 46); else box(g, x + dx - 4, y - 46, 8, 48, WOOD);
  box(g, x - 34, y - 54, 68, 10, INK); box(g, x - 33, y - 53, 66, 8, "#cd683d"); box(g, x - 33, y - 53, 66, 2, "#e6904e"); box(g, x - 33, y - 47, 66, 2, "#9e4539");
}
/** STAND-IN: rails running toward whoever looks, `h` long. */
function track(g, x, y, h, want = () => null) { const img = want("adventure/things/rails_down.png"); if (img) { for (let q = 0; q < h; q += 32) g.drawImage(img, 0, 0, 32, Math.min(32, h - q), x - 16, y + q, 32, Math.min(32, h - q)); return; } for (let q = 2; q < h; q += 8) { box(g, x - 13, y + q, 26, 4, INK); box(g, x - 12, y + q, 24, 3, "#694f62"); } for (const dx of [-9, 7]) { box(g, x + dx - 1, y, 4, h, INK); box(g, x + dx, y, 2, h, FOGLO); } }
/** STAND-IN: the cart one rides, larger than the mines' own; its wheels at (x, y). */
function rideCart(g, x, y, now, want, side = false) {
  if (pic(g, side ? "cartside" : "cart", x, y, now, want)) return;
  for (const dx of [-14, 8]) { box(g, x + dx, y - 6, 7, 8, INK); box(g, x + dx + 1, y - 5, 5, 6, SLATEHI); }
  for (let q = 0; q < 18; q++) { const w = 15 + R(q * 0.32); box(g, x - w - 1, y - 6 - q, w * 2 + 2, 1, INK); box(g, x - w, y - 6 - q, w * 2, 1, q % 6 === 0 ? "#9e4539" : "#cd683d"); }
  box(g, x - 22, y - 27, 44, 5, INK); box(g, x - 21, y - 26, 42, 3, FOGLO); box(g, x - 21, y - 26, 42, 1, FOG);
}
/** The near side of a cart, from its row `from` down: over whoever sits in it. */
function front(g, name, from, x, y, now, want) { const a = LOOK_ART[name]; g.save(); g.beginPath(); g.rect(x - a.foot[0], y - a.foot[1] + from, a.w, a.h - from); g.clip(); pic(g, name, x, y, now, want); g.restore(); }
/** The gap Static leaves in the yard's wall. Its hole is narrower than a creature: one shrinks into its dark (carried). */
function wallGap(g, x, y, now, want) { return pic(g, "breach", x, y - 10, now, want); }
/** Something low on the clearing's floor, toward its rim: mushrooms, a ring of them, roots, a fallen leaf. All of it lies flat. */
function lowThing(g, q, want) {
  const x = R(q.x), y = R(q.y);
  if (q.id === "roots") { const img = want("battle/terrain/prop_cave_roots.png"); if (!img) return; g.save(); g.translate(x, y); g.rotate(q.v % 2 ? Math.PI / 2 : -Math.PI / 2); g.drawImage(img, (q.v % 2) * 16, 0, 16, 28, -8, -14, 16, 28); g.restore(); return; }
  if (q.id.startsWith("flat:")) { const img = want(`battle/terrain/decal_${q.id.slice(5)}.png`); if (img) g.drawImage(img, q.v * 16, 0, 16, 16, x - 8, y - 8, 16, 16); return; } // (shells and such on the leviathan's island)
  if (q.id === "leaf") { const img = want(`adventure/things/leaf_${1 + (q.v % 3)}.png`); if (img) g.drawImage(img, x - 12, y - 7); return; }
  if (q.id === "fern") { // leaves of the same kind, spread low from one foot
    const a = want("adventure/things/leaf_1.png"), b = want("adventure/things/leaf_2.png"); if (!a || !b) return;
    for (const [img, dx, dy, s] of [[a, 9, -5, 1], [a, -9, -5, -1], [b, 10, 1, 1], [b, -10, 1, -1], [a, 3, -9, q.v % 2 ? 1 : -1]]) { g.save(); g.translate(x + dx, y + dy); g.scale(s, 1); g.drawImage(img, -12, -7); g.restore(); }
    return;
  }
  if (q.id === "mushrooms") { const img = want("battle/terrain/decal_mushroom_cluster.png"); if (img) for (const [i, dx, dy] of [[0, -9, 2], [1, 7, -4], [2, 6, 6]]) g.drawImage(img, ((q.v + i) % 4) * 16, 0, 16, 16, x + dx - 8, y + dy - 8, 16, 16); return; }
  const ringed = q.id === "ring", img = want(`battle/terrain/decal_${ringed ? "fairy_ring" : "mushroom_cluster"}.png`), w = ringed ? 48 : 16, h = ringed ? 32 : 16;
  if (img) g.drawImage(img, ringed ? 0 : (q.v % 4) * 16, 0, w, h, x - w / 2, y - h / 2, w, h);
}
/** STAND-IN: the great gate of the yard, its bars `open` (0 to 1) of the way up. */
function gate(g, x, y, open, now, want, eyes = false, back = true) {
  const LO = "#966c6c", HI = "#fdcbb0", MID = "#ab947a";
  const own = !!want(LOOK_ART.gate.file), half = own ? 36 : 28, tall = own ? 41 : 58;
  if (back || !own) { g.fillStyle = INK; g.fillRect(x - half, y - tall, half * 2, tall + (own ? 0 : 2)); }
  if (eyes) { const q = still() ? 1 : clamp(Math.sin(now / 1300) * 4), ex = x + (still() ? 0 : Math.sin(now / 2100) * 9); if (q > 0) { glow(g, ex, y - 14, 20, "#8fd3ff", 0.4 * q); g.fillStyle = rgba("#f04f78", q); g.fillRect(R(ex) - 5, y - 16, 3, 4); g.fillRect(R(ex) + 3, y - 16, 3, 4); } }
  if (!pic(g, "gate", x, y, now, want)) {
    const wall = (bx, w, top) => { box(g, bx - 1, y - top - 1, w + 2, top + 5, INK); for (let r = 0; r * 9 < top + 3; r++) { const h = Math.min(8, top + 3 - r * 9); box(g, bx, y - top + r * 9, w, h, MID); box(g, bx, y - top + r * 9, w, 1, HI); box(g, bx, y - top + r * 9 + h, w, 1, LO); for (let c = (r % 2) * 7 + 5; c < w; c += 14) box(g, bx + c, y - top + r * 9, 1, h, LO); } };
    wall(x - 58, 30, 74); wall(x + 28, 30, 74);
    for (const s of [-58, -46, -34, 28, 40, 52]) { box(g, x + s - 1, y - 83, 8, 10, INK); box(g, x + s, y - 82, 6, 8, MID); box(g, x + s, y - 82, 6, 2, HI); }
    box(g, x - 30, y - 73, 60, 16, INK); box(g, x - 29, y - 72, 58, 14, MID); box(g, x - 29, y - 72, 58, 2, HI); box(g, x - 29, y - 60, 58, 2, LO); for (const c of [-18, -6, 6, 18]) box(g, x + c, y - 72, 1, 14, LO);
    box(g, x - 9, y - 78, 18, 14, INK); box(g, x - 8, y - 77, 16, 12, SLATE); box(g, x - 8, y - 77, 16, 2, FOGLO); box(g, x - 3, y - 73, 6, 5, INK); // the winch
  }
  if (own) { g.save(); g.beginPath(); g.rect(x - half, y - tall, half * 2, tall + 2); g.clip(); pic(g, "gatebars", x, y - R(open * 38), now, want); g.restore(); return; } // (they go up behind the beam)
  g.save(); g.beginPath(); g.rect(x - 28, y - 57, 56, 60); g.clip();
  const up = R(open * 50);
  for (let c = -24; c <= 24; c += 8) { box(g, x + c - 2, y - 58 - up, 5, 61, INK); box(g, x + c - 1, y - 58 - up, 3, 59, SLATE); box(g, x + c - 1, y - 58 - up, 1, 59, FOGLO); box(g, x + c - 1, y + 1 - up, 3, 2, FOGLO); }
  for (const r of [-48, -30, -12]) { box(g, x - 28, y + r - up - 1, 56, 5, INK); box(g, x - 28, y + r - up, 56, 3, SLATEHI); }
  g.restore();
}
/** STAND-IN: a hill of black rock with fire in its mouth; its foot at (x, y). `hot`: whether it burns. */
function cone(g, x, y, hot) {
  const rough = (q, k) => Math.sin(q * 0.9 + k) * 1.6 + Math.sin(q * 0.31 + k * 2) * 2.4;
  for (let q = 62; q >= -9; q--) { // from its mouth down, in whole rows: steep above, wide and ragged at the foot, which is round
    const w = q >= 0 ? 23 + 38 * (1 - q / 62) ** 1.6 : 61 * Math.sqrt(1 - (q / 10) ** 2), l = x - w - rough(q, 1), r = x + w + rough(q, 4), yy = y - q, u = r - l;
    box(g, l - 1, yy, u + 2, 1, INK); if (q < -7) continue;
    box(g, l, yy, u, 1, "#45293f"); box(g, l, yy, u * (0.62 + Math.sin(q * 0.7) * 0.05), 1, SLATELO); box(g, l + 1, yy, u * (0.3 + Math.sin(q * 0.5) * 0.07), 1, SLATE);
    for (let i = 0; i < 4; i++) if ((q + i * 5) % 13 === 0) { const a = l + 4 + ((q * 17 + i * 31) % Math.max(8, u * 0.85)); box(g, a, yy, 9 + (i * 3) % 7, 1, a < x - u * 0.12 ? SLATEHI : SLATELO); } // (ledges)
  }
  const oval = (dy, rx, ry, c, dx = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x + dx, y - dy, rx, ry, 0, 0, TURN); g.fill(); };
  oval(62, 26, 9, INK); oval(62, 24, 8, SLATE);
  if (!hot) { oval(61, 20, 6, INK); return; }
  oval(61, 21, 6, "#ae2334"); oval(60, 18, 5, FIRE); oval(60, 10, 3, BRASSHI, 2);
  for (const [dx, len, k] of [[-10, 34, -0.3], [9, 62, 0.42]]) for (let q = 0; q < len; q++) { const a = x + dx + q * k + Math.sin(q * 0.28) * 3; box(g, a - 1, y - 56 + q, 5, 1, "#ae2334"); box(g, a, y - 56 + q, 3, 1, q % 12 < 4 ? BRASSHI : FIRE); }
}
function crater(g, l, now, want) {
  const x = R(l.x), y = R(l.foot), b = still() ? 0.8 : 0.75 + 0.25 * Math.sin(now / 1000), sh = g.createLinearGradient(0, y - 60, 0, y - 230);
  sh.addColorStop(0, rgba(FIRE, 0.42 * b)); sh.addColorStop(1, rgba(FIRE, 0)); g.fillStyle = sh; g.beginPath(); g.moveTo(x - 20, y - 60); g.lineTo(x - 46, y - 230); g.lineTo(x + 46, y - 230); g.lineTo(x + 20, y - 60); g.closePath(); g.fill();
  if (!pic(g, "crater", x, y, now, want)) cone(g, x, y, true);
  glow(g, x, y - 60, 66, FIRE, 0.4 * b);
  for (let i = 0; i < 5; i++) { const q = still() ? (i + 0.5) / 5 : (now / 4200 + i / 5) % 1; soft(g, x + Math.sin(i * 2 + q * 3) * 10 + q * 16, y - 66 - q * 74, 9 + q * 20, i % 2 ? SLATE : SLATEHI, 0.5 * (1 - q) * Math.min(1, q * 6)); }
}
/** The crater once its fire is out: the same picture with every fire colour turned to one of its own greys. */
const cold = new WeakMap(), HOT = { "#f9c22b": SLATEHI, "#f79617": SLATEHI, "#fb6b1d": SLATE, "#e83b3b": SLATE, "#cd683d": SLATE, "#ae2334": SLATELO, "#b33831": SLATELO, "#ea4f36": SLATE, "#6e2727": INK, "#9e4539": SLATELO, "#fbb954": SLATEHI, "#e6904e": SLATEHI, "#f57d4a": SLATEHI, "#7a3045": SLATELO };
function cooled(img) {
  let c = cold.get(img); if (c) return c;
  c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const d = c.getContext("2d", { willReadFrequently: true }); d.drawImage(img, 0, 0);
  const px = d.getImageData(0, 0, c.width, c.height), q = px.data; for (let i = 0; i < q.length; i += 4) if (q[i + 3]) { const to = HOT[`#${((1 << 24) | (q[i] << 16) | (q[i + 1] << 8) | q[i + 2]).toString(16).slice(1)}`]; if (to) { const n = parseInt(to.slice(1), 16); q[i] = n >> 16; q[i + 1] = (n >> 8) & 255; q[i + 2] = n & 255; } }
  d.putImageData(px, 0, 0); cold.set(img, c); return c;
}
/** STAND-IN: a stair going down into the ground, away from who looks: narrower and darker with every step, a wall each side. */
function stair(g, x, y, k, now, want) {
  if (!pic(g, "stair", x, y, now, want)) {
    const top = y - 50;
    box(g, x - 41, top - 2, 82, 58, INK); box(g, x - 40, top - 1, 80, 56, SLATE); box(g, x - 40, top - 1, 80, 2, SLATEHI); box(g, x - 40, top - 1, 2, 56, SLATEHI); // the rim of stones
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { box(g, x + (s < 0 ? -40 : 32), top + 7 + i * 9, 8, 1, SLATELO); }
    for (let i = 0; i < 6; i++) box(g, x - 34 + i * 13, top - 1, 1, 7, SLATELO);
    box(g, x - 32, top + 6, 64, 49, "#1b1420");
    const STEP = [[SLATEHI, FOG], [SLATE, FOGLO], [SLATE, SLATEHI], [SLATELO, SLATEHI], [SLATELO, SLATE], [INK, SLATELO]];
    STEP.forEach(([c, h], i) => { const w = 32 - i * 3, yy = y - 2 - i * 8; box(g, x - w, yy, w * 2, 7, c); box(g, x - w, yy, w * 2, 2, h); box(g, x - w, yy + 6, w * 2, 1, INK); });
    for (const s of [-1, 1]) { box(g, x + s * 36 - 4, y - 8, 8, 14, INK); box(g, x + s * 36 - 3, y - 7, 6, 12, SLATEHI); box(g, x + s * 36 - 3, y - 7, 6, 2, FOG); } // a post at each side
  }
  glow(g, x, y - 52, 40, VIOLET, 0.1 + 0.25 * k);
}
/** The sluice in the hall's back wall: its bars, up in the wall once he is beaten. */
function bars(g, b, want) {
  const img = want("adventure/things/water_gate.png"); if (!img) return;
  if (b.open) g.drawImage(img, 0, 22, 80, 10, b.x - 40, b.y - 62, 80, 10); else g.drawImage(img, b.x - 40, b.y - 26);
}
/** The same in its new pictures (bossstrips.js): rings, its shape and its lantern under the water, then it is there, foam round it, and under again. */
function riseEel(g, r, now, want) {
  const x = R(r.x), y = R(r.y), t = r.t, B = STRIPS.tide_leviathan, calmly = still();
  const cell = (file, i, w, h, at, px = x) => { const img = want(file); if (img) g.drawImage(img, i * w, 0, w, h, px - at[0], y - at[1], w, h); };
  const body = (strip, i) => { cell(fxFile(`${strip}_wake`, "back"), i, 128, 128, B.at); const img = want(stripFile("tide_leviathan", strip)); if (img) g.drawImage(img, i * 128, 0, 128, 85, x - B.at[0], y - B.at[1], 128, 85); cell(fxFile(`${strip}_wake`, "front"), i, 128, 128, B.at); };
  if (calmly) { g.save(); g.globalAlpha *= clamp((t - RISE.stirs) / 0.5) * clamp((RISE.gone - t) / 0.4); body("swim", 0); g.restore(); return; }
  const U = WATER_FX.under;
  if (t > RISE.crosses && t < RISE.up) { const c = clamp((t - RISE.crosses) / (RISE.up - RISE.crosses)); g.save(); g.globalAlpha *= Math.min(1, c * 5); cell(fxFile("under"), Math.floor(now / 130) % 4, U.w, U.h, U.at, x + 16 + R(150 * (1 - c * (2 - c)))); g.restore(); }
  if (t >= RISE.up && t < RISE.gone) {
    const d = (t - RISE.dives) / (RISE.gone - RISE.dives), sp = Math.floor((t - RISE.up) * 10), b = WATER_FX.burst;
    if (sp < 6) cell(fxFile("burst", "back"), sp, b.w, b.h, b.at);
    if (d >= 0) body("dive", Math.min(7, Math.floor(d * 8))); else if (sp >= 1) body("swim", Math.floor(now / 150) % 8);
    if (sp < 6) cell(fxFile("burst", "front"), sp, b.w, b.h, b.at);
  }
  const q = WATER_FX.rings, ring = t < RISE.crosses ? Math.floor(((t - RISE.stirs) / 0.4) * 6) : Math.floor((t - RISE.gone) * 1000 / 110); if (ring >= 0 && ring < 6) cell(fxFile("rings"), ring, q.w, q.h, q.at);
}
/** The Tide leviathan shows itself at the shut shore: the water trembles, a fin crosses toward you, the head comes up. */
function rise(g, r, now, want) {
  if (feature("adv_boss_art")) { riseEel(g, r, now, want); return; }
  const x = R(r.x), y = R(r.y), t = r.t, L = "boss/tide_leviathan/", wake = want(`${L}wake.png`);
  const cut = (file, i, w = 128, h = 96) => { const img = want(`${L}${file}.png`); if (img) g.drawImage(img, i * w, 0, w, h, x - w / 2, y + 2 - h, w, h); };
  if (still()) { g.save(); g.globalAlpha *= clamp((t - RISE.stirs) / 0.5) * clamp((RISE.gone - t) / 0.4); cut("swim", 0); g.restore(); return; }
  const stir = clamp((t - RISE.stirs) / 0.25) * clamp((RISE.gone + 0.3 - t) / 0.3);
  if (stir > 0) {
    for (let i = 0; i < 3; i++) { const q = (now / 700 + i / 3) % 1, w = 16 + q * 62; g.strokeStyle = rgba(FOAM, 0.75 * stir * (1 - q)); g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - 4 + Math.sin(now / 45 + i) * 1.2, w, w * 0.22, 0, 0, TURN); g.stroke(); }
    if (wake) { g.save(); g.globalAlpha *= stir * 0.8; g.drawImage(wake, (Math.floor(now / 90) % 4) * 128, 0, 128, 32, x - 64, y - 22, 128, 32); g.restore(); }
  }
  if (t > RISE.crosses && t < RISE.up + 0.06) { // the shadow, and the fin over it (STAND-IN): from far off along the shore to here
    const c = clamp((t - RISE.crosses) / (RISE.up - RISE.crosses)), fx = x + 150 * (1 - c * (2 - c)), a = Math.min(1, c * 5);
    g.fillStyle = rgba("#0b2a4a", 0.6 * a); g.beginPath(); g.ellipse(fx + 14, y - 3, 46, 11, 0, 0, TURN); g.fill();
    for (const [col, e] of [[INK, 0], [VIOLET, 3]]) { g.fillStyle = rgba(col, a); g.beginPath(); g.moveTo(fx - 13 + e, y - 2); g.quadraticCurveTo(fx - 2 + e / 2, y - 28 + e, fx + 15 - e, y - 27 + e); g.quadraticCurveTo(fx + 7 - e, y - 14, fx + 13 - e, y - 2); g.closePath(); g.fill(); }
    g.fillStyle = rgba(FOAM, 0.9 * a); g.fillRect(R(fx) - 17, y - 3, 34, 2); g.fillRect(R(fx) + 14, y - 1, 26, 1);
  }
  if (t >= RISE.up && t < RISE.gone) {
    const u = (t - RISE.up) / 0.24, d = (t - RISE.dives) / (RISE.gone - RISE.dives), sp = t - RISE.up;
    if (d >= 0) cut("dive", Math.min(4, Math.floor(d * 5))); else if (u < 1) cut("dive", 2 - Math.floor(u * 3)); else cut("swim", Math.floor(now / 180) % 4);
    if (sp < 0.5) { const img = want(`${L}splash.png`); if (img) g.drawImage(img, Math.min(3, Math.floor(sp / 0.125)) * 144, 0, 144, 64, x - 72, y - 56, 144, 64); }
  }
}
/** Light from outside, falling in on (x, y); `up`: how far it has come. */
const day = (g, x, y, up, col) => { const sh = g.createLinearGradient(0, y - 74, 0, y + 12); sh.addColorStop(0, rgba(col, 0)); sh.addColorStop(0.4, rgba(col, 0.55 * up)); sh.addColorStop(1, rgba(col, 0.08 * up)); g.fillStyle = sh; g.beginPath(); g.moveTo(x - 16, y - 74); g.lineTo(x + 16, y - 74); g.lineTo(x + 32, y + 10); g.lineTo(x - 32, y + 10); g.closePath(); g.fill(); glow(g, x, y - 12, 54, col, 0.45 * up); };
const came = (t, more, s = 1.2) => (still() ? 1 : more && more.adv ? clamp((more.adv.time - t.at) / s) : 1);
/** The ways out, by PLACES out.look. */
/** Cíbola's old door (things/sealed_door.png: 48 by 48 a look, shut, sockets lighting, open). */
const oldDoor = (g, x, y, open, want) => { const img = want("adventure/things/sealed_door.png"); if (img) g.drawImage(img, open ? 240 : 0, 0, 48, 48, R(x) - 24, R(y) - 44, 48, 48); };
export const OUTS = {
  /** The roof of ice has come down: snow in a heap, and daylight on it. */
  roof_hole(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), up = came(t, more, 0.9), a = LOOK_ART.roofhole, img = want(a.file); if (!img) { day(g, x, y, up, "#c7dcd0"); return; }
    if (more && more.adv && more.adv.shine) more.adv.shine.push({ x, y: y - 20, r: 96, k: 0.9 * up }); glow(g, x, y - 10, 60, "#ffffff", 0.45 * up); const q = clamp((up - 0.25) / 0.45), h = R(q * 38); // (the shaft of light first, then the snow under it)
    g.save(); g.globalAlpha *= 0.8 * up; g.drawImage(img, 0, 0, 64, 56, x - 32, y - 90, 64, 56); g.restore();
    if (h) g.drawImage(img, 0, 94 - h, 64, h, x - 32, y + 4 - h, 64, h);
    if (!still()) for (let i = 0; i < 7; i++) { const u = (now / 2600 + i / 7) % 1; box(g, x - 12 + ((i * 11) % 25), y - 84 + u * 60, 1, 1, rgba("#ffffff", up)); }
  },
  court_door(g, t, now, want, more) { const x = R(t.x), y = R(t.y) + 8; if (more && more.adv && more.adv.place && more.adv.place.climb) return; oldDoor(g, x, y, true, want); glow(g, x, y - 16, 40, GLOWC, 0.5); if (near(more, t)) ring(g, x, y + 6, now, 26); },
  /** The wood has opened: daylight at the end of a real path. */
  true_path(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y); day(g, x, y, came(t, more), "#fbff86");
    if (!still()) for (let i = 0; i < 7; i++) { const q = (now / 3000 + i / 7) % 1; box(g, x - 40 + ((i * 29) % 80) + Math.sin(q * 6 + i) * 8, y - 70 + q * 74, 4, 2, rgba(i % 2 ? "#91db69" : "#1ebc73", Math.sin(q * Math.PI))); }
  },
  /** The line goes on, and a cart waits on it. */
  cart_out(g, t, now, want, more) {
    const u = still() || !(more && more.adv) ? 1 : clamp((more.adv.time - t.at) / 1.6);
    rideCart(g, R(t.x + 26 * (1 - u) ** 2), R(t.y) + 7, now, want, true); // (it rolls up to the platform and stops; its wheels on the near rail, so whoever gets in stands behind its side)
  },
  /** Over the hard lava, out of the crater: evening air, a last bit of steam. */
  cooled_way(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y);
    day(g, x, y, came(t, more, 1.6), "#fdcbb0");
    for (let i = 0; i < 5; i++) { const q = still() ? (i + 0.5) / 5 : (now / 2400 + i / 5) % 1; soft(g, x - 20 - i * 34 + Math.sin(q * 5 + i) * 5, y - 4 - q * 34, 6 + q * 13, FOG, 0.5 * (1 - q) * Math.min(1, q * 5)); } // (along the way there)
  },
  /** Up the empty channel, past the sluice. */
  drain(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), up = came(t, more, 1.4);
    day(g, x, y, up, "#fbff86");
    if (!still()) for (let i = 0; i < 6; i++) { const q = (now / 1100 + i / 6) % 1; box(g, x - 26 + i * 10, y + 58 - q * 60, 5, 2, rgba("#8fd3ff", 0.8 * (1 - q) * up)); } // (the last of the water)
  },
  breach(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), up = came(t, more, 1);
    if (more && more.adv && more.adv.place && more.adv.place.climb) return; // (under whoever goes in: lookGround)
    if (!wallGap(g, x, y, now, want)) day(g, x, y, up, "#8fd3ff");
    if (up < 1) for (let i = 0; i < 9; i++) soft(g, x - 60 + ((i * 41) % 110), y - 8 - up * 26 + ((i * 17) % 30), 10 + up * 22, i % 2 ? FOGLO : ROPE, 0.6 * (1 - up)); // (the dust of it)
    if (!want(LOOK_ART.breach.file)) for (const [dx, dy, w] of [[-30, -28, 11], [24, -30, 9], [-34, 14, 9], [27, 15, 12], [-16, 19, 7]]) { box(g, x + dx - 1, y + dy - 1, w + 2, 9, INK); box(g, x + dx, y + dy, w, 7, WOODHI); box(g, x + dx, y + dy, w, 2, ROPE); } // STAND-IN: stones of the wall
  },
  /** Up the spout: evening light falls in at its end. */
  spout_light(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), up = still() ? 1 : more && more.adv ? clamp((more.adv.time - t.at) / 1.2) : 1;
    if (more && more.adv && more.adv.place && more.adv.place.climb) return; // (under whoever goes in: lookGround)
    if (want(LOOK_ART.spout.file)) { glow(g, x, y - 18, 52, GLOWC, 0.55 * up); pic(g, "spout", x, y - 2, now, want); } else { glow(g, x + 6, y - 14, 62, GLOWC, 0.6 * up); g.fillStyle = INK; g.beginPath(); g.ellipse(x + 8, y - 16, 17, 24, 0, 0, TURN); g.fill(); g.fillStyle = BRASS; g.beginPath(); g.ellipse(x + 8, y - 16, 15, 22, 0, 0, TURN); g.fill(); g.fillStyle = rgba("#fdcbb0", 0.35 + 0.65 * up); g.beginPath(); g.ellipse(x + 9, y - 16, 11, 18, 0, 0, TURN); g.fill(); g.fillStyle = rgba("#ffffff", 0.7 * up); g.beginPath(); g.ellipse(x + 10, y - 17, 6, 12, 0, 0, TURN); g.fill(); }
  },
  whole_arch(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), up = came(t, more, 1.4), a = clamp((up - 0.5) / 0.5);
    if (a) for (const [w, h, c, q] of [[37, 88, "#fdcbb0", 0.6], [26, 78, FOAM, 0.4]]) { g.fillStyle = rgba(c, q * a); g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w, y - h + w); g.arc(x, y - h + w, w, Math.PI, 0); g.lineTo(x + w, y); g.closePath(); g.fill(); } // (light in its opening)
    pic(g, "half", x, y, now, want); g.save(); g.globalAlpha *= up; pic(g, "arch", x, y, now, want); g.restore(); // (its other half comes out of the fog)
    wisps(g, x, y + 3, now, 5, 50, 8, 0.2 + 0.3 * (1 - up));
  },
  /** One steps onto it, so it lies on the ground under whoever is there, in the shallow water it came in on (lookGround). */
  raft() {},
};
function raftOut(g, t, now, time, want) {
  const u = still() ? 1 : clamp((time - t.at) / 2.2), y = R(t.y + 54 * (1 - u) ** 2 + (still() ? 0 : Math.sin(now / 700))); // (it drifts in from the sea and rocks there)
  raft(g, R(t.x), y + 13, now, want, clamp(u * 4));
}
function raft(g, x, y, now, want, a = 1) {
  g.save(); g.globalAlpha *= a;
  if (!pic(g, "raft", x, y, now, want)) {
    for (let i = 0; i < 5; i++) { const w = 52 - (i % 2) * 5; box(g, x - w / 2 - 1, y - 14 + i * 5, w + 2, 6, INK); box(g, x - w / 2, y - 13 + i * 5, w, 4, WOOD); box(g, x - w / 2, y - 13 + i * 5, w, 1, WOODHI); box(g, x + w / 2 - 3, y - 13 + i * 5, 3, 4, ROPE); }
    for (const dx of [-15, 13]) box(g, x + dx, y - 14, 3, 25, ROPE);
    box(g, x - 2, y - 46, 4, 40, INK); box(g, x - 1, y - 45, 2, 38, WOODHI);
    for (let i = 0; i < 24; i++) { const w = 4 + i * 0.75; box(g, x + 2, y - 44 + i, w + 1, 1, INK); box(g, x + 2, y - 44 + i, w, 1, i % 8 > 5 ? FOGLO : FOG); }
  }
  g.restore();
}
/** What one came out of, on the road, by PLACES road.from. */
/** The trickle's way out of the drain, from its foot: [x, y, how far along]. */
const TRICKLE = [[2, -6, 0], [-3, -1, 0.15], [-3, 10, 0.3], [-10, 20, 0.6], [-15, 38, 1.01]];
/** An outside drawn whole, and the light deep in its mouth (`at`: its middle from the foot, half its width and height; `hot`, `cool`: r, g, b), which
 * comes and goes slowly. Light only. */
function whole(name, [dx, dy, rx, ry], hot, cool) {
  return (g, t, now, want) => {
    const x = R(t.x) + dx, y = R(t.y) + dy; if (!pic(g, name, R(t.x), R(t.y), now, want)) return;
    const k = still() ? 0.5 : 0.5 + 0.3 * Math.sin(now / 900) + 0.2 * Math.sin(now / 370);
    g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TURN); g.clip();
    const h = g.createRadialGradient(x, y, 1, x, y, Math.max(rx, ry)); h.addColorStop(0, `rgba(${hot}, .5)`); h.addColorStop(0.5, `rgba(${cool}, .22)`); h.addColorStop(1, `rgba(${cool}, 0)`);
    g.globalAlpha *= 0.25 + 0.75 * k; g.fillStyle = h; g.fillRect(x - rx, y - ry, rx * 2, ry * 2); g.restore();
  };
}
export const FROMS = {
  /** The hole in the ice, from above. */
  snow_hole(g, t) { const x = R(t.x), y = R(t.y); for (const [rx, ry, dy, c] of [[31, 13, 0, "#9babb2"], [30, 12, -1, "#ffffff"], [26, 9, 0, "#8fd3ff"], [25, 8, 1, "#323353"], [20, 5, 2, INK]]) { g.fillStyle = c; for (let q = -ry; q <= ry; q++) { const w = R(rx * Math.sqrt(1 - (q / (ry + 0.5)) ** 2) + Math.sin(q * 1.9 + rx) * 1.5); g.fillRect(x - w, y + q + dy, w * 2, 1); } } },
  court_door(g, t, now, want) { oldDoor(g, t.x, R(t.y) + 8, true, want); },
  lamp(g, t, now, want) { const x = R(t.x), y = R(t.y) + 8; pic(g, "lamp", x, y, now, want, 0); if (!still()) for (let i = 0; i < 3; i++) { const k = (now / 2600 + i / 3) % 1; puff(g, x + SPOUT.x + Math.sin(k * 5 + i) * 5, y + SPOUT.y - 6 - k * 34, 3 + k * 6, SMOKEHI, 0.4 * (1 - k)); } },
  arch(g, t, now, want) { const x = R(t.x), y = R(t.y); pic(g, "arch", x, y, now, want); wisps(g, x, y + 3, now, 3, 40, 8, 0.2); },
  /** One drawing each: the crystal hillside, the wall behind Static's yard, the carved door in the red rock, the cleft in the ice, the willows' ring of roots. */
  hill: whole("hill", [0, -17, 18, 20], "234, 173, 237", "77, 155, 230"),
  ruin: whole("ruin", [6, -19, 18, 26], "251, 185, 84", "230, 144, 78"),
  outcrop: whole("outcrop", [4, -12, 9, 30], "251, 185, 84", "205, 104, 61"),
  ice_cleft: whole("ice_cleft", [5, -34, 15, 40], "143, 211, 255", "77, 155, 230"),
  willow_gate: whole("willow_gate", [-3, -38, 32, 34], "251, 185, 84", "212, 172, 106"),
  /** The drain over the river: what still trickles out of it is clear, a few lights run down it. */
  river_drain(g, t, now, want) {
    const x = R(t.x), y = R(t.y); if (!pic(g, "river_drain", x, y, now, want)) return; pic(g, "river_drain_water", x, y, now, want);
    if (still()) return; g.save(); g.fillStyle = "#ffffff";
    for (let i = 0; i < 7; i++) { const k = (now / 2600 + i / 7) % 1, at = TRICKLE.findLastIndex((q) => q[2] <= k), [ax, ay, ak] = TRICKLE[at], [bx, by, bk] = TRICKLE[at + 1], u = (k - ak) / (bk - ak); g.globalAlpha = 0.75 * (1 - k); g.fillRect(x + R(ax + (bx - ax) * u + ((i * 5) % 7) - 3), y + R(ay + (by - ay) * u), at === 1 ? 1 : 2, at === 1 ? 3 : 1); }
    g.restore();
  },
  /** The arch out on the causeway: morning light and the marsh's fog in its opening, so that one doesn't look through at more marsh. */
  gate_arch(g, t, now, want) {
    const x = R(t.x), y = R(t.y), fog = want("adventure/fx/mist.png"), s = still() ? 0 : now / 3200;
    g.save(); g.beginPath(); g.arc(x, y - 70, 25, Math.PI, 0); g.lineTo(x + 25, y - 21); g.lineTo(x - 25, y - 21); g.closePath(); g.clip();
    const h = g.createLinearGradient(0, y - 96, 0, y - 20); h.addColorStop(0, "rgba(253, 203, 176, .95)"); h.addColorStop(0.6, "rgba(255, 244, 210, .95)"); h.addColorStop(1, "rgba(199, 220, 208, .8)"); g.fillStyle = h; g.fillRect(x - 26, y - 97, 52, 78);
    if (fog) for (let i = 0; i < 6; i++) { g.globalAlpha = 0.75; g.drawImage(fog, x - 32 + R(16 * Math.sin(s + i * 1.9)), y - 100 + i * 13); }
    g.restore();
    if (!pic(g, "water_gate", x, y, now, want)) FROMS.arch(g, t, now, want);
  },
  crater(g, t, now, want) { const x = R(t.x), y = R(t.y) + 10; const own = want(LOOK_ART.crater.file); if (own) g.drawImage(cooled(own), x - 64, y - 95); else cone(g, x, y, false); if (!still()) for (let i = 0; i < 3; i++) { const q = (now / 3600 + i / 3) % 1; soft(g, x + Math.sin(q * 4 + i) * 8, y - 66 - q * 40, 7 + q * 12, FOGLO, 0.4 * (1 - q) * Math.min(1, q * 6)); } },
  /** STAND-IN: the drain's mouth in its stone front, the sluice's bars half up. */
  drain(g, t, now, want) {
    const x = R(t.x), y = R(t.y) + 6; if (pic(g, "drainbank", x, y, now, want)) return;
    box(g, x - 41, y - 53, 82, 56, INK); for (let r = 0; r < 6; r++) { box(g, x - 40, y - 52 + r * 9, 80, 8, r % 2 ? SLATE : SLATEHI); box(g, x - 40, y - 52 + r * 9, 80, 1, FOGLO); for (let c = (r % 2) * 9 + 8; c < 78; c += 18) box(g, x - 40 + c, y - 52 + r * 9, 1, 8, SLATELO); }
    g.fillStyle = INK; g.beginPath(); g.ellipse(x, y - 14, 27, 25, 0, 0, TURN); g.fill(); box(g, x - 27, y - 14, 54, 17, "#1b1420");
    for (let c = -20; c <= 20; c += 10) { box(g, x + c - 1, y - 37, 4, 18, INK); box(g, x + c, y - 37, 2, 17, FOGLO); }
    const f = still() ? 0 : Math.floor(now / 200) % 3; box(g, x - 15, y - 3, 30, 9, "#4d9be6"); box(g, x - 11, y + 1 + f, 9, 1, FOAM); box(g, x + 3, y - 1 + f, 8, 1, FOAM);
  },
  /** STAND-IN: the gap in the fort's wall. */
  breach(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y) + 6; if (more && more.adv && more.adv.place && more.adv.place.climb) return; if (pic(g, "breach", x, y, now, want)) return;
    box(g, x - 22, y - 40, 44, 42, INK);
    const post = (bx, w, top) => { box(g, bx - 1, y - top - 1, w + 2, top + 5, INK); for (let r = 0; r * 9 < top + 3; r++) { const h = Math.min(8, top + 3 - r * 9); box(g, bx, y - top + r * 9, w, h, WOODHI); box(g, bx, y - top + r * 9, w, 1, ROPE); for (let c = (r % 2) * 7 + 4; c < w; c += 13) box(g, bx + c, y - top + r * 9, 1, h, WOOD); } };
    post(x - 40, 18, 52); post(x + 20, 20, 44); post(x - 24, 8, 30); post(x + 14, 7, 20);
    for (const [dx, dy, w] of [[-18, 0, 12], [-3, 4, 14], [13, 1, 10], [-28, 7, 8], [22, 9, 9]]) { box(g, x + dx - 1, y + dy - 1, w + 2, 9, INK); box(g, x + dx, y + dy, w, 7, WOODHI); box(g, x + dx, y + dy, w, 2, ROPE); }
  },
  raft(g, t, now, want) { raft(g, R(t.x), R(t.y) + 4, 0, want); },
  willows(g, t, now, want) { const x = R(t.x), y = R(t.y) - 26; soft(g, x, y - 22, 26, INK, 0.8); willow(g, x - 24, y, want, false); willow(g, x + 24, y, want, true); },
  adit(g, t, now, want) { tunnel(g, R(t.x) - 6, R(t.y) - 14, now, want); track(g, R(t.x) - 6, R(t.y) - 16, 22, want); rideCart(g, R(t.x) - 6, R(t.y) + 6, now, want); },
};

/** On the ground, under everybody: the smoke that stops the spout; the tide going out and coming in. */
export function lookGround(g, p, now, want, me) {
  if (p.paper) rubbed(g, p.paper, want);
  if (p.room && p.room.id === "crater_heart") cracks(g, p.room, now, p.state !== "arena" && p.state !== "enter");
  if (p.enter === "cart" && p.down && p.state === "enter" && !still()) { g.save(); g.globalAlpha *= clamp((ENTER.end - p.t) / 0.3); rideCart(g, ...ridden(p), now, want, true); g.restore(); } // (it goes with the drawing)
  if (p.room && p.room.gate && (p.enter === "voice" || p.enter === "willow")) { const img = want("battle/terrain/prop_bramble_hedge.png"); p.room.gate.forEach((q, i) => { if (img && i % 2 === 0) g.drawImage(img, (i % 3) * 32, 0, 32, 16, R(q.x) - 16, R(q.y) - 8, 32, 16); }); }
  else if (p.room && p.room.courtDoor) { if (p.state !== "won" || p.climb) oldDoor(g, p.room.courtDoor.x, p.room.courtDoor.y, !!p.climb, want); }
  else if (p.room && p.room.gate) for (const [i, q] of p.room.gate.entries()) { const w = still() ? 0 : now / 900 + i * 2.1; if (i % 2 === 0) puff(g, q.x + Math.sin(w) * 4, q.y - 4 + Math.cos(w * 0.7) * 3, 13 + (i % 3) * 2, i % 3 ? SMOKE : SLATE, 0.8); }
  const soft = p.veil && SOFT.get(p.veil.map), m = soft && soft.sea && g.getTransform && g.getTransform(), edge = m && m.a ? soft.sea(g, p.veil, now, { x0: -m.e / m.a, y0: -m.f / m.d, x1: (g.canvas.width - m.e) / m.a, y1: (g.canvas.height - m.f) / m.d }) : null; // (prototype tide_walk: the sea's own water, seacover.js)
  if (edge) { if (p.walk && !p.down && p.bare) seaStands(g, { ...p, walk: { ...p.walk, edge } }, now, want, p.eye || me); }
  else if (p.enter === "ebb" && p.bare && !(p.veil && soft && soft.sea)) { tide(g, p, now, want, p.eye || me); if (p.walk && !p.down) seaStands(g, p, now, want, p.eye || me); }
  if (p.room && p.room.plinth && !feature("adv_boss_art")) { const img = want("boss/lamp_words/lamp_plinth.png"); if (img) g.drawImage(img, R(p.room.plinth.x) - 32, R(p.room.plinth.y) - 16); } // (his small lamp stands on it, with his drawn pictures)
  if (p.rise) rise(g, p.rise, now, want);
  if (p.lake && p.lake.big) drawVolcano(g, p.lake, now, want, still(), p.state === "enter" ? p.t : 0); else if (p.lake) crater(g, p.lake, now, want);
  if (p.enter === "gate" && (p.state === "enter" || p.open) && !p.crossed && want(LOOK_ART.gate.file)) box(g, R(p.way.x) - 36, R(p.way.y) - 41, 72, 41, INK);
  if (p.enter === "ride" && (p.open || p.state === "enter")) { // (whoever climbs on goes in at its door; then it rolls off into the fog)
    const u = p.state === "enter" ? clamp((p.t - 1.05) / 1.6) : 0, dx = 210 * u * u; if (u && !still()) for (let i = 0; i < 6; i++) puff(g, p.way.x + dx - 26 - i * 9, p.way.y - 2 - (i % 3) * 2, 4 + i, FOG, 0.35 * (1 - i / 7));
    wagon(g, R(p.way.x + dx), R(p.way.y) - (u && !still() ? Math.floor(now / 130) % 2 : 0), 1, now, want);
  }
  if (p.enter === "icefall" && (p.open || p.state === "enter") && !p.crossed) { const o = p.open && p.state !== "enter" ? p.o : 9; iceFall(g, R(p.way.x), R(p.way.y), o < 0.3 ? 3 : o < 0.85 ? 4 : 5, now, want, o); }
  if (p.enter === "shelf" && (p.open || p.state === "enter") && !p.crossed) { const o = p.open && p.state !== "enter" ? p.o : 9; doorLight(g, R(p.way.x), R(p.way.y), clamp((o - 0.5) / 1)); jarShelf(g, R(p.way.x), R(p.way.y), 1, now, want, o); }
  if (p.enter === "cart" && p.state === "enter" && !p.crossed) { tunnel(g, R(p.way.x), R(p.way.y) - 12, now, want); track(g, R(p.way.x), R(p.way.y) - 14, 34, want); if (p.t > 0.4 && me) rideCart(g, R(me.x), R(me.y) + 6, now, want); }
  if (p.afloat) raftOut(g, p.afloat, now, p.afloat.time, want);
  if (p.climb && !p.down && p.climb.into) { const { x, y } = p.climb.at; if (p.climb.look === "breach") wallGap(g, R(x), R(y), now, want); else pic(g, "spout", R(x), R(y) - 2, now, want); }
  if (p.climb && p.down && p.climb.look === "breach") pic(g, "breach", R(p.climb.hole.x), R(p.climb.hole.y) + 6, now, want);
  if (p.room && p.room.litter) for (const q of p.room.litter) lowThing(g, q, want);
  if (p.enter === "stair" && !p.crossed) stair(g, R(p.way.x), R(p.way.y), clamp(p.got / Math.max(1, p.need)), now, want);
  if (p.room && p.room.bars) bars(g, p.room.bars, want);
  if (p.room && p.room.door) { // the gate, from inside: it drops as one lands
    const d = p.room.door, k = p.state === "enter" ? 1 - clamp((p.t - ENTER.drop - 0.25) / 0.14) : 0, dust = p.state === "enter" ? clamp((p.t - ENTER.drop - 0.36) / 0.7) : 0;
    gate(g, R(d.x), R(d.y), k, now, want);
    if (dust > 0 && dust < 1) for (let i = 0; i < 8; i++) soft(g, d.x - 34 + i * 10, d.y + 2 - dust * 8, 6 + dust * 14, FOGLO, 0.55 * (1 - dust));
  }
}
/** The crater's rim: old lava split by thin cracks with a low glow in them. They lie on the crust only and do nothing. */
function cracks(g, r, now, cold) {
  const b = still() ? 0.75 : 0.65 + 0.2 * Math.sin(now / 1400);
  for (let i = 0; i < 13; i++) {
    const th = i * 0.483 + 0.2, a = th + (i % 2 ? 1.2 : 1.9); let x = r.x + Math.cos(th) * r.half.x * 0.82, y = r.y + Math.sin(th) * r.half.y * 0.82;
    for (let s = 0; s < 9; s++) {
      const q = a + Math.sin(s * 1.7 + i) * 0.7, w = s < 6 ? 3 : 2; x += Math.cos(q) * 4; y += Math.sin(q) * 2.6;
      box(g, x - 1, y - 1, w + 2, w + 1, INK); if (!cold) { if (s % 4 === 1) glow(g, x, y, 13, FIRE, 0.34 * b); box(g, x, y, w, 2, "#e83b3b"); if (s < 7) box(g, x, y, w, 1, rgba(BRASSHI, b)); }
    }
  }
}
// ---------- the Blank Page's room ----------
const SHEET = "#c7dcd0", DIM = 0.17, PENCIL = "#7f708a", sheets = new WeakMap(), outlines = new WeakMap();
/** The floor as bare paper, `n` rings of it, painted once. Its rim lies on the cells beside it (paper_edge.png: a straight piece in
 * two kinds, an outer and an inner corner; a row for each side the paper lies on), never over the wall. */
function sheetOf(room, n, want) {
  const fill = want("adventure/things/paper_floor.png"), rim = want("adventure/things/paper_edge.png"), key = fill && rim ? n : `plain${n}`;
  let all = sheets.get(room); if (!all) sheets.set(room, all = {});
  if (all[key]) return all[key];
  const tiles = room.rubs.slice(0, n).flat(), on = new Set(tiles.map(([x, y]) => `${x},${y}`)), x0 = Math.min(...tiles.map((t) => t[0])) - 1, y0 = Math.min(...tiles.map((t) => t[1])) - 1, c = document.createElement("canvas");
  c.width = (Math.max(...tiles.map((t) => t[0])) - x0 + 2) * 16; c.height = (Math.max(...tiles.map((t) => t[1])) - y0 + 2) * 16;
  const d = c.getContext("2d"), wall = (x, y) => room.p.at(x, y) === room.p.fill, has = (x, y) => on.has(`${x},${y}`);
  d.fillStyle = SHEET;
  for (const [x, y] of tiles) { const u = (x - x0) * 16, v = (y - y0) * 16; if (fill) d.drawImage(fill, (x % 4) * 16, (y % 4) * 16, 16, 16, u, v, 16, 16); else d.fillRect(u, v, 16, 16); }
  if (rim) {
    const seen = new Set(), put = (x, y, col, row) => d.drawImage(rim, col * 16, row * 16, 16, 16, (x - x0) * 16, (y - y0) * 16, 16, 16);
    for (const [tx, ty] of tiles) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = tx + dx, y = ty + dy, k = `${x},${y}`; if (on.has(k) || seen.has(k) || wall(x, y)) continue; seen.add(k);
      const side = [has(x, y + 1), has(x - 1, y), has(x, y - 1), has(x + 1, y)], turns = [[0, 3], [0, 1], [2, 1], [2, 3]], inner = turns.map(([p, q]) => side[p] && side[q]); // (below, left, above, right)
      inner.forEach((yes, i) => { if (yes) put(x, y, 3, i); });
      side.forEach((yes, i) => { if (yes && !inner.some((q, j) => q && turns[j].includes(i))) put(x, y, (x + y) % 2, i); });
      [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([p, q], i) => { if (has(x + p, y + q) && !has(x + p, y) && !has(x, y + q)) put(x, y, 2, i); });
    }
  }
  d.globalCompositeOperation = "source-atop"; d.fillStyle = rgba(INK, DIM); d.fillRect(0, 0, c.width, c.height); // (a dark mine: the paper takes its light, and doesn't glare)
  return (all[key] = { c, x: x0 * 16, y: y0 * 16 });
}
/** A picture's pencil line: its outline and nothing in it. */
function pencil(img) {
  let c = outlines.get(img); if (c) return c;
  c = document.createElement("canvas"); c.width = img.width + 2; c.height = img.height + 2; const d = c.getContext("2d");
  for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) d.drawImage(img, dx, dy);
  d.globalCompositeOperation = "source-in"; d.fillStyle = PENCIL; d.fillRect(0, 0, c.width, c.height); d.globalCompositeOperation = "destination-out"; d.drawImage(img, 1, 1); outlines.set(img, c); return c;
}
function rubbed(g, q, want) {
  if (typeof document === "undefined" || q.back >= 1) return;
  const lay = (n) => { const s = sheetOf(q.room, n, want); g.drawImage(s.c, s.x, s.y + q.y0 * 16); }, calm = still(), edge = (r) => { for (let i = 0; i <= 40; i++) { const a = (i / 40) * TURN, w = r * (1 + 0.05 * Math.sin(a * 7) + (i % 2 ? 0.03 : -0.03)); if (i) g.lineTo(q.from.x + Math.cos(a) * w, q.from.y + Math.sin(a) * w * 0.8); else g.moveTo(q.from.x + w, q.from.y); } g.closePath(); };
  g.save();
  if (q.back > 0) { if (calm) g.globalAlpha *= 1 - q.back; else { g.beginPath(); g.rect(q.from.x - 900, q.from.y - 900, 1800, 1800); edge(8 + 620 * q.back); g.clip("evenodd"); } }
  if (q.n > 1) lay(q.n - 1);
  g.save(); if (q.k < 1) { if (calm) g.globalAlpha *= q.k; else { g.beginPath(); edge(8 + 460 * q.k); g.clip(); } }
  lay(q.n);
  for (const o of q.lost) { const img = want(`battle/terrain/prop_${o.adv || o.id}.png`); if (!img) continue; const c = pencil(img), x = (o.x + o.w / 2) * 16; g.save(); g.translate(R(x), (o.y + 1) * 16); if (o.flip) g.scale(-1, 1); g.globalAlpha *= 0.75; g.drawImage(c, -R(c.width / 2), -c.height); g.restore(); }
  g.restore(); g.restore();
}
/** Where the cart rolls to a stop, from the room's side: [x, y]. */
const RIDE = 0.55;
function ridden(p) { const l = p.landed, u = clamp((p.t - ENTER.drop) / RIDE); return [l.x - 150 * (1 - u) ** 2 - 4, l.y + 8]; }
/** Of a bare way (its tiles stay the same list all through): their numbers, and the uneven edges of its water, tile by tile. */
const SETS = new WeakMap(), EDGES = new WeakMap(), setOf = (path) => { let s = SETS.get(path); if (!s) SETS.set(path, (s = new Set(path.map(([i]) => i)))); return s; }, edgesOf = (path) => { let m = EDGES.get(path); if (!m) EDGES.set(path, (m = new Map())); return m; };
/** The sea over the ground that is bare by now: it runs back from the beach, and later in again behind the runner. */
function tide(g, p, now, want, me) {
  const { path, y0, floor, cols } = p.bare, end = ENTER.drop + SLIDE.more, inn = !p.open && p.run && (p.run.joined || p.run.cut) ? clamp((p.t - end + 0.15) / 0.5) : 0, T = 16;
  const walk = p.walk ? coverOf(p.walk) : null, front = 1080 * clamp((p.o - 0.05) / 2.3) ** 1.7, { x: wx, y: wy } = p.way, deep = want("battle/terrain/deep_water_fill.png"), low = want("battle/terrain/shallows_fill.png"); let img = deep;
  const bit = (x, y, u, w, s, a) => { g.globalAlpha = a; if (img && !fresh) g.drawImage(img, ((x * 7 + y * 3) % 4) * T + u, w, s, s, x * T + u, y * T + w, s, s); else box(g, x * T + u, y * T + w, s, s, fresh ? (img === low ? "#0b8a8f" : "#4d65b4") : SEA); g.globalAlpha = 1; };
  const fresh = feature("new_ground"), set = fresh && setOf(path), room = fresh && p.run && p.run.joined && !(inn > 0) ? (x, y) => y >= y0 && (floor.adv[(y - y0) * cols + x] || floor.fill) !== floor.fill : () => false; // (prototype new_ground: in the new water's own colours, its edge uneven where sand lies beside it)
  const edges = edgesOf(path), sea = (x, y, a) => {
    const on = (i, j) => set.has((y + j) * cols + x + i) || room(x + i, y + j), L = !on(-1, 0), R = !on(1, 0), U = !on(0, -1), D = !on(0, 1), wave = (k, n) => 4 + 3 * Math.sin(k * 0.31 + n) + 2 * Math.sin(k * 0.83 + n * 2); g.globalAlpha = a; g.fillStyle = img === low ? "#0b8a8f" : "#4d65b4";
    if (!(L || R || U || D)) g.fillRect(x * T, y * T, T, T);
    else {
      const key = (y * cols + x) * 16 + (L ? 8 : 0) + (R ? 4 : 0) + (U ? 2 : 0) + (D ? 1 : 0); let runs = edges.get(key); // (worked out once a tile: every frame anew it was among the dearest things of the way in)
      if (!runs) { runs = []; for (let w = 0; w < T; w++) { const Y = y * T + w; let from = -1; for (let u = 0; u <= T; u++) { const X = x * T + u, wet = u < T && !((L && u < wave(Y, x)) || (R && T - 1 - u < wave(Y, x + 2)) || (U && w < wave(X, y)) || (D && T - 1 - w < wave(X, y + 2))); if (wet && from < 0) from = u; else if (!wet && from >= 0) { runs.push(from, w, u - from); from = -1; } } } edges.set(key, runs); }
      for (let k = 0; k < runs.length; k += 3) g.fillRect(x * T + runs[k], y * T + runs[k + 1], runs[k + 2], 1);
    }
    g.globalAlpha = 1;
  };
  const draw = (x, y, isPath) => {
    if (me && (Math.abs(x * T - me.x) > 420 || Math.abs(y * T - me.y) > 320)) return;
    if (walk) { // (prototype tide_walk: along the way, not round the bell)
      if (walk.idle) return;
      const d = walk.at(x, y, x * T + 8, y * T + 8, isPath); if (d < -20) return; const left = walk.left(x * T + 8, y * T + 8); if (left < 0.04) return;
      if (d > 28) { if (fresh) sea(x, y, left); else bit(x, y, 0, 0, T, left); return; }
      const dry = /sand|shingle/.test(p.walk.tiles[y * cols + x] || ""); // (foam only where the water runs over sand)
      for (let u = 0; u < T; u += 2) for (let w = 0; w < T; w += 2) { const e = walk.at(x, y, x * T + u + 1, y * T + w + 1, isPath); if (e <= 0) continue; bit(x, y, u, w, 2, left * clamp(0.55 + e / 40)); if (dry && e < 3 && left > 0.8) box(g, x * T + u, y * T + w, 2, 2, FOAM); }
      return;
    }
    if (inn > 0 && isPath) { if (fresh) sea(x, y, inn); else bit(x, y, 0, 0, T, inn); return; }
    if (p.run && p.run.cut) return;
    const far = (px, py) => Math.hypot(px - wx, py - wy) + Math.sin(px * 0.09) * 6 + Math.sin(px * 0.037 + 2) * 7 - front, d = far(x * T + 8, y * T + 8);
    if (d < -24) return;
    if (d > 40) { if (fresh) sea(x, y, 1); else bit(x, y, 0, 0, T, 1); return; }
    for (let u = 0; u < T; u += 4) for (let w = 0; w < T; w += 4) { // the water's edge, in small steps: thin over the sand, a line of foam at its lip
      const e = far(x * T + u + 2, y * T + w + 2); if (e <= 0) continue;
      bit(x, y, u, w, 4, clamp(0.45 + e / 40)); if (e < 5) box(g, x * T + u, y * T + w, 4, 2, FOAM);
    }
  };
  for (const [i, id] of path) { img = id === "deep_water" ? deep : low; draw(i % cols, Math.floor(i / cols), true); }
  img = deep;
  if (p.run && p.run.joined) floor.adv.forEach((id, i) => { if (id !== floor.fill) draw(i % cols, y0 + Math.floor(i / cols), false); });
}

/** Over the world while it stands still, by PLACES enter. `all(a, col)`: the whole picture that colour; `open()`: the dark
 * opening from the boss (bossplace-draw.js). */
export const OVERS = {
  crater(g, v, p, now, all, open) {
    const m = v.me;
    if (p.down) { open(INK); if (p.foe) for (let i = 0; i < 7; i++) { const q = (now / 1500 + i / 7) % 1; soft(g, p.foe.x + Math.sin(i * 2.4) * 30, p.foe.y - 10 - q * 60, 8 + q * 16, i % 2 ? SMOKE : SMOKEHI, 0.4 * (1 - q) * clamp((ENTER.end - p.t) / 0.5)); } return; }
    for (let i = 0; i < 14; i++) { const q = (now / 1300 + i / 14) % 1; box(g, m.x - 60 + ((i * 47) % 120), m.y + 14 - q * 90, 2, 2, rgba(i % 3 ? GLOWC : FIRE, clamp(p.t / 0.5) * (1 - q))); } // (sparks going up)
    all(clamp((p.t - 1.2) / 0.36), "#45293f");
  },
  /** The dark closes round whoever goes down, and the hall's names in it: the Muffles' own, more and larger with every step.
   * Below they stop. The dark draws back from the player, a ring goes out over the floor, and it hears. */
  stair(g, v, p, now, all, open, lamp, want) {
    const m = v.me;
    if (p.down) {
      lamp("#1b1420", m.x, m.y - 12, 34 + 620 * clamp((p.t - ENTER.drop - 0.1) / (ENTER.end - ENTER.drop - 0.1)) ** 2.1);
      for (let i = 0; i < 3; i++) { const q = clamp((p.t - 1.85 - i * 0.2) / 0.9); if (q > 0 && q < 1) { g.strokeStyle = rgba(FOAM, 0.7 * (1 - q)); g.lineWidth = 2; g.beginPath(); g.ellipse(m.x, m.y + 2, 10 + 120 * q, (10 + 120 * q) * 0.6, 0, 0, TURN); g.stroke(); } }
      return;
    }
    const x0 = R(p.way.x), y0 = R(p.way.y), sink = R(30 * clamp((y0 - 6 - m.y) / 50)); // the nearer steps hide more of whoever goes down: the picture's own steps over the legs
    if (sink > 0) { g.save(); g.beginPath(); g.rect(x0 - 64, R(m.y) - sink, 128, y0 - R(m.y) + sink + 1); g.clip(); pic(g, "stair", x0, y0, now, want); g.restore(); }
    OVERS.names(g, v, p, now, all, open, lamp);
  },
  /** The dark closing in, and the names in it. */
  names(g, v, p, now, all, open, lamp) {
    const m = v.me;
    lamp("#1b1420", m.x, m.y - 12, 300 - 262 * clamp((p.t - 0.1) / 1.4));
    const names = Object.values(MUFFLES).map((q) => q.name).filter(Boolean);
    g.textAlign = "center"; g.lineJoin = "round";
    for (let i = 0; i < 13; i++) {
      const from = 0.12 + i * 0.09, u = clamp((p.t - from) / 0.3) * clamp((1.62 - p.t) / 0.12), a = i * 2.4, r = 92 - i * 3; if (u <= 0) continue;
      const x = R(m.x + Math.cos(a) * r), y = R(m.y - 14 + Math.sin(a) * r * 0.72 - (p.t - from) * 6), n = names[i % names.length];
      g.font = `${R(10 + i * 0.75)}px Pixelify Sans, monospace`; g.lineWidth = 3; g.strokeStyle = rgba(INK, 0.8 * u); g.fillStyle = rgba(i % 3 ? FOG : VIOLET, 0.9 * u); g.strokeText(n, x, y); g.fillText(n, x, y);
    }
  },
  /** The boughs close behind whoever goes in; when they open one stands in a clearing one knows. */
  voice(g, v, p, now, all, open, lamp, want) {
    const m = v.me;
    if (p.down) { lamp("#165a4c", m.x, m.y - 12, 30 + 620 * clamp((p.t - ENTER.drop - 0.05) / 1.1) ** 1.8); return; }
    const k = clamp((p.t - 0.35) / 1.1), LEAF = ["#165a4c", "#239063", "#1ebc73", "#91db69"];
    lamp("#165a4c", m.x, m.y - 12, 330 - 310 * k);
    for (let i = 0; i < 170; i++) { const a = i * 2.399, far = 22 + ((i * 53) % 190), r = far + (1 - k) * 250, x = R(m.x + Math.cos(a) * r), y = R(m.y - 12 + Math.sin(a) * r); const img = want(`adventure/things/leaf_${1 + (i % 3)}.png`); if (!img) { g.fillStyle = LEAF[i % 4]; g.fillRect(x - 10, y - 2, 20, 4); continue; } g.save(); g.translate(x, y); if (i % 2) g.scale(-1, 1); g.drawImage(img, -12, -7); g.restore(); }
    all(clamp((p.t - 1.35) / 0.22), "#165a4c");
  },
  /** Into the tunnel, the pit props going by in the cart's own light, and out into the room. */
  cart(g, v, p, now, all, open, lamp, want) {
    const m = v.me;
    if (p.down) { g.save(); g.globalAlpha *= clamp((ENTER.end - p.t) / 0.3); front(g, "cartside", 8, ...ridden(p), now, want); g.restore(); const k = clamp((p.t - ENTER.drop) / 0.9); lamp("#1b1420", m.x, m.y - 14, 60 + 560 * k * k); return; }
    const k = clamp((p.t - 0.95) / 0.35);
    if (p.t > 0.4) front(g, "cart", 16, R(m.x), R(m.y) + 6, now, want); // (whoever rides sits in it)
    if (k > 0) { lamp("#1b1420", m.x, m.y - 14, 300 - 236 * k); for (let i = 0; i < 2; i++) { const u = clamp((p.t - 1.1 - i * 0.24) / 0.3); if (u > 0 && u < 1) for (const s of [-1, 1]) box(g, m.x + s * (18 + 70 * u) - 4, m.y - 40 - 50 * u, 6 + 5 * u, 60 + 90 * u, rgba("#694f62", 0.55 * k * (1 - u))); } }
  },
  /** Into the study: a quick fade through a dark warm brown (never a bright screen). */
  shelf(g, v, p, now, all) {
    all(p.down ? 1 - clamp((p.t - ENTER.drop) / 0.35) : clamp((p.t - 1.25) / 0.3), "#4c3e24");
  },
  /** Up and through the arch, into the light. */
  upsteps(g, v, p, now, all) { if (p.march) all(clamp((p.march.light - 0.35) / 0.65), "#ffffff"); },
  /** Hollin's wagon goes, and the fog closes behind it. */
  ride(g, v, p, now, all) {
    const k = clamp((p.t - 1.3) / 1.2); for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 190 - 120 * k + (i % 5) * 16; soft(g, p.way.x + Math.cos(a) * r, p.way.y - 20 + Math.sin(a) * r * 0.8, 60 + (i % 3) * 20, FOG, 0.5 * k); }
    all(clamp((p.t - 1.9) / 0.7), FOG);
  },
  /** Into the dark behind the ice; blue as one comes out at the lake. */
  icefall(g, v, p, now, all) { all(p.down ? 1 - clamp((p.t - ENTER.drop) / 0.5) : clamp((p.t - 1.05) / 0.45), "#323353"); },
  /** After it, round the temple: its dust, and the dark between the rocks. */
  follow(g, v, p, now, all) {
    const m = v.me; if (!p.down) for (let i = 0; i < 16; i++) { const a = i * 2.4, q = clamp((p.t - 0.35) / 1.1); soft(g, m.x + Math.cos(a) * (70 - 30 * q), m.y - 10 + Math.sin(a) * 40, 16 + (i % 4) * 7, i % 2 ? "#b33831" : "#cd683d", 0.4 * q); }
    all(p.down ? 1 - clamp((p.t - ENTER.drop) / 0.5) : clamp((p.t - 1.05) / 0.45), "#45293f");
  },
  gate(g, v, p, now, all) { all(p.down ? 1 - clamp((p.t - ENTER.drop) / 0.3) : clamp((p.t - 1.2) / 0.36), INK); },
  lamp(g, v, p, now, all, open) {
    const m = v.me, sx = p.way.x + SPOUT.x, sy = p.way.y + 4 + SPOUT.y - 4;
    if (p.down) { open("#4c3e24"); return; }
    const b = Math.min(clamp(p.t / 0.2), clamp((0.62 - p.t) / 0.3)); // the bolt: thin, in and out softly; it lights the flame
    if (b > 0) { g.lineCap = "round"; for (const [w, c, a] of [[5, "#8fd3ff", 0.35], [2, "#ffffff", 0.8]]) { g.strokeStyle = rgba(c, a * b); g.lineWidth = w; g.beginPath(); g.moveTo(sx, sy); for (let i = 1; i <= 9; i++) g.lineTo(sx + ((i * 37) % 23) - 11, sy - i * 34); g.stroke(); } }
    const k = clamp((p.t - 0.6) / (ENTER.drop - 0.6)); // then smoke out of the spout, round the creature, and back in with it
    for (let i = 0; i < 16; i++) { const q = i / 15, w = now / 240 + i, reach = clamp(k * 2.4 - q * 0.6); puff(g, sx + (m.x - sx) * q * reach + Math.sin(w) * 5, sy + (m.y - 10 - sy) * q * reach + Math.cos(w) * 4, (9 + q * 24) * clamp(k * 3), i % 3 ? SMOKE : SMOKEHI, 0.75); }
    all(clamp((p.t - 1.15) / (ENTER.drop - 1.2)), "#4c3e24");
  },
  fog(g, v, p, now, all) {
    const m = v.me, k = p.down ? 1 - clamp((p.t - ENTER.drop) / 1.25) : clamp(p.t / (ENTER.drop - 0.1));
    for (let i = 0; i < 46; i++) { const a = i * 2.399, far = 60 + ((i * 53) % 250), r = far + (1 - k) * 330; soft(g, m.x + Math.cos(a) * r * 1.15 + Math.sin(now / 900 + i) * 6, m.y - 10 + Math.sin(a) * r, 84 + (i % 5) * 16, i % 3 ? FOG : FOGLO, 0.62 * clamp(k * 1.7)); }
    all(clamp((k - 0.62) / 0.36), FOG);
  },
  ebb(g, v, p, now, all) {
    if (!p.run || p.run.joined) return;
    const k = p.t < SLIDE.cut ? clamp((p.t - SLIDE.cut + 0.45) / 0.4) : 1 - clamp((p.t - SLIDE.cut) / 0.6), m = v.me; // the spray, once
    if (!k) return;
    for (let i = 0; i < 40; i++) { const a = i * 2.399, r = 30 + ((i * 47) % 260); soft(g, m.x + Math.cos(a) * r, m.y + Math.sin(a) * r + (1 - k) * 50, 70 * k + (i % 4) * 12, i % 2 ? FOG : "#8fd3ff", 0.5 * k); }
    all(clamp((k - 0.4) / 0.55), FOG);
  },
};
/** The great ways in: first one is seen going up the steps, then the leaves or the fog close as ever. */
OVERS.keep = (...q) => OVERS.gate(...q);
OVERS.volcano = (g, v, p, now, all) => { all(p.down ? 1 - clamp((p.t - ENTER.drop) / 0.6) : clamp((p.t - 1) / 0.45), "#fb6b1d"); }; // (into the glow at its mouth)
const later = (p, to) => (p.down ? p : { ...p, t: p.t < 0.95 ? 0 : clamp((p.t - 0.95) / 0.65) * to });
OVERS.willow = (g, v, p, ...rest) => { const q = later(p, 1.6); if (q.t) OVERS.voice(g, v, q, ...rest); };
OVERS.sunken = (g, v, p, ...rest) => { const q = later(p, 1.6); if (p.down) return OVERS.stair(g, v, p, ...rest); if (q.t) OVERS.names(g, v, q, ...rest); };
OVERS.archway = (g, v, p, ...rest) => { const q = later(p, 1.5); if (q.t) OVERS.fog(g, v, q, ...rest); };
/** The creature as the entrance carries it: drawn into the spout with the smoke. */
export function carried(p, me) {
  const up = upInto(p, me); if (up) return { ...up, moving: true, speed: 60 };
  if (p.march) { const k = p.march.k; return { x: me.x, y: me.y, sortY: p.way.y, moving: k < 0.6, speed: 60, ...(k ? { shrink: { k: 1 - 0.12 * k, a: 1 - k } } : {}) }; } // (up the steps before the arch; then the mist takes it)
  if (p.enter === "ride" && p.state === "enter") { const k = clamp((p.t - 0.7) / 0.3); return k ? { x: me.x, y: me.y, shrink: { k: 1 - 0.3 * k, a: 1 - k } } : null; } // (in at the wagon's door)
  if (p.climb && p.climb.into && !still()) { // (a hole narrower than a creature: it gets smaller and fades into it, and out of it on the other side)
    const [dx, dy] = p.climb.into, go = (from, to, k) => ({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, shrink: { k: 1 - 0.6 * k, a: clamp(1 - (k - 0.45) / 0.45) } });
    if (!p.down) return go(me, { x: p.climb.at.x + dx, y: p.climb.at.y + dy }, clamp(p.t / (CLIMB.mid * 0.9)));
    if (p.climb.look === "breach") return go(me, { x: p.climb.hole.x, y: p.climb.hole.y - 6 }, 1 - clamp((p.t - CLIMB.mid - 0.08) / (CLIMB.end - CLIMB.mid - 0.1)));
    return null;
  }
  if (p.enter === "cart" && p.state === "enter" && p.down && p.t < ENTER.drop + RIDE && p.landed) { const [x] = ridden(p); return { x: x + 4, y: me.y }; } // (rolling in along the rails)
  if (p.enter === "fall" && p.state === "enter" && !p.down && p.t > ENTER.fall && !still()) { const k = clamp((p.t - ENTER.fall) / 0.36); return { x: me.x, y: me.y + 10 * k, shrink: { k: 1 - 0.55 * k, a: clamp(1.4 - 1.4 * k) } }; } // (into the hole)
  if (p.enter !== "lamp" || p.down || p.state !== "enter") return null;
  if (p.grab != null) return grabCarries(p, me); // (his hand has it: bossplace-grab.js)
  const k = clamp((p.t - 0.8) / (ENTER.drop - 0.85)) ** 1.6;
  return k ? { x: me.x + (p.way.x + SPOUT.x - me.x) * k, y: me.y + (p.way.y + SPOUT.y + 16 - me.y) * k } : null;
}
