// What the ways in, the entrances and the ways out look like for every boss but the Geode warden (bossplaces.js, prototype
// adv_boss_places; bossplace-draw.js asks for them). Only the drawing.
//
// The lamp, the bell and the arch have their pictures (PixelLab, 2026-12-28). PLACEHOLDERS, drawn here by code in the 64
// colours: everything marked STAND-IN. LOOK_ART lists the pictures to come: the file, its name here in DRAWN and in
// artgate.js, and it takes over.
//
// No flash and nothing that blinks fast: the bolt that lights the lamp fades in and out, thin; smoke, fog and spray close and
// open once. With less motion asked for the screen only fades (bossplace-draw.js).
import { ENTER, RISE, SLIDE } from "./bossplaces.js";
import { KINDS as MUFFLES } from "./advcrew.js";

const INK = "#2e222f", BRASS = "#f79617", BRASSHI = "#f9c22b", SLATE = "#625565", SLATEHI = "#7f708a", SLATELO = "#3e3546", WOOD = "#966c6c", WOODHI = "#ab947a", ROPE = "#fdcbb0", FOAM = "#ffffff", FOG = "#c7dcd0", FOGLO = "#9babb2", SMOKE = "#7f708a", SMOKEHI = "#9babb2", FIRE = "#fb6b1d", GLOWC = "#fbb954", TEAL = "#0eaf9b", SEA = "#4d65b4", VIOLET = "#a884f3";
const R = Math.round, TURN = Math.PI * 2, clamp = (v) => Math.max(0, Math.min(1, v));
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;
const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const glow = (g, x, y, r, col, a) => { const h = g.createRadialGradient(x, y, 2, x, y, r); h.addColorStop(0, rgba(col, a)); h.addColorStop(1, rgba(col, 0)); g.fillStyle = h; g.fillRect(x - r, y - r, r * 2, r * 2); };
const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(R(x), R(y), R(w), R(h)); };
const near = (more, t) => more && more.adv && more.adv.near && more.adv.near.thing === t.id;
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
  crater: { file: "adventure/things/crater.png", w: 128, h: 96, n: 1 },
  stair: { file: "adventure/things/whisper_stair.png", w: 96, h: 64, n: 1 },
  gate: { file: "adventure/things/yard_gate.png", w: 128, h: 96, n: 1 }, // (without its bars: they move, and are drawn over it)
  drain: { file: "adventure/things/drain_mouth.png", w: 96, h: 64, n: 1 },
  breach: { file: "adventure/things/wall_breach.png", w: 96, h: 64, n: 1 },
  raft: { file: "adventure/things/tide_raft.png", w: 64, h: 48, n: 1 },
  spout: { file: "adventure/things/lamp_spout.png", w: 48, h: 64, n: 1 },
};
const DRAWN = new Set(["lamp", "bell", "half", "arch"]);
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
    const lit = p && p.state === "enter" && p.t > 0.22; // (the bolt lights it: a small flame first, then the full one)
    pic(g, "lamp", x, y, now, want, lit ? (p.t < 0.45 || still() ? 1 : 1 + (Math.floor(now / 260) % 3)) : 0);
    if (near(more, t)) ring(g, x, y + 4, now, 38);
  },
  half_arch(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need)), gone = p && p.crossed;
    if (!gone) { const sh = g.createLinearGradient(0, y - 60, 0, y - 230); sh.addColorStop(0, rgba(FOG, 0.34)); sh.addColorStop(1, rgba(FOG, 0)); g.fillStyle = sh; g.beginPath(); g.moveTo(x - 26, y - 60); g.lineTo(x - 44, y - 230); g.lineTo(x + 44, y - 230); g.lineTo(x + 26, y - 60); g.closePath(); g.fill(); }
    if (k > 0 && !gone) { g.save(); g.globalAlpha *= 0.42 * k; pic(g, "arch", x, y, now, want); g.restore(); } // the other half, no more than fog as yet
    pic(g, "half", x, y, now, want);
    if (!gone) wisps(g, x, y + 2, now, 7, 46, 26, 0.16 + 0.16 * k);
    if (near(more, t)) ring(g, x, y + 3, now, 34);
  },
  tide_bell(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need)), on = !(p && p.crossed), rings = on && !still() && (k > 0 || now % 5200 < 880);
    if (on) glow(g, x, y - 48, 78, TEAL, 0.22 + 0.2 * k);
    pic(g, "bell", x, y, now, want, rings ? null : 0); // (the wind moves it now and then; with the first card it rings)
    if (near(more, t)) ring(g, x, y + 3, now, 44);
  },
  /** The crater itself lies on the ground beyond the lava (lookGround): here only where one stands. */
  crater(g, t, now, want, more) { if (near(more, t)) ring(g, R(t.x), R(t.y) + 6, now, 30); },
  /** The stair lies in the ground too: here its breath. */
  stair(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need));
    if (!(p && p.crossed)) for (let i = 0; i < 6; i++) { const q = still() ? (i + 0.5) / 6 : (now / 3200 + i / 6) % 1; soft(g, x + Math.sin(i * 2.2 + q * 4) * 22, y - 22 - q * (50 + 40 * k), 8 + q * 14, i % 2 ? VIOLET : SMOKEHI, (0.3 + 0.35 * k) * (1 - q) * Math.min(1, q * 5)); }
    if (near(more, t)) ring(g, x, y + 5, now, 34);
  },
  fort_gate(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need)), gone = p && p.crossed, on = p && p.state === "enter";
    gate(g, x, y, gone ? 0 : on ? 1 : k * 0.8, now, want, !gone && !on); // (up a little with every card; somebody small behind it, frightened of everything)
    for (const [id, dx, dy] of [["barrel", -52, 8], ["signal_horn", 40, 10]]) { const img = want(`battle/terrain/prop_${id}.png`), sh = still() || gone ? 0 : R(Math.sin(now / 60) * Math.max(0, Math.sin(now / 900 + dx)) ** 4); if (img) g.drawImage(img, x + dx - img.width / 2 + sh, y + dy - 32); }
    if (near(more, t)) ring(g, x, y + 5, now, 40);
  },
};
/** STAND-IN: the great gate of the yard, its bars `open` (0 to 1) of the way up. */
function gate(g, x, y, open, now, want, eyes = false) {
  const LO = "#966c6c", HI = "#fdcbb0", MID = "#ab947a";
  g.fillStyle = INK; g.fillRect(x - 28, y - 58, 56, 60);
  if (eyes) { const q = still() ? 1 : clamp(Math.sin(now / 1300) * 4), ex = x + (still() ? 0 : Math.sin(now / 2100) * 9); if (q > 0) { glow(g, ex, y - 14, 20, "#8fd3ff", 0.4 * q); g.fillStyle = rgba("#f04f78", q); g.fillRect(R(ex) - 5, y - 16, 3, 4); g.fillRect(R(ex) + 3, y - 16, 3, 4); } }
  if (!pic(g, "gate", x, y, now, want)) {
    const wall = (bx, w, top) => { box(g, bx - 1, y - top - 1, w + 2, top + 5, INK); for (let r = 0; r * 9 < top + 3; r++) { const h = Math.min(8, top + 3 - r * 9); box(g, bx, y - top + r * 9, w, h, MID); box(g, bx, y - top + r * 9, w, 1, HI); box(g, bx, y - top + r * 9 + h, w, 1, LO); for (let c = (r % 2) * 7 + 5; c < w; c += 14) box(g, bx + c, y - top + r * 9, 1, h, LO); } };
    wall(x - 58, 30, 74); wall(x + 28, 30, 74);
    for (const s of [-58, -46, -34, 28, 40, 52]) { box(g, x + s - 1, y - 83, 8, 10, INK); box(g, x + s, y - 82, 6, 8, MID); box(g, x + s, y - 82, 6, 2, HI); }
    box(g, x - 30, y - 73, 60, 16, INK); box(g, x - 29, y - 72, 58, 14, MID); box(g, x - 29, y - 72, 58, 2, HI); box(g, x - 29, y - 60, 58, 2, LO); for (const c of [-18, -6, 6, 18]) box(g, x + c, y - 72, 1, 14, LO);
    box(g, x - 9, y - 78, 18, 14, INK); box(g, x - 8, y - 77, 16, 12, SLATE); box(g, x - 8, y - 77, 16, 2, FOGLO); box(g, x - 3, y - 73, 6, 5, INK); // the winch
  }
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
  glow(g, x, y - 38, 40, VIOLET, 0.1 + 0.25 * k);
}
/** The sluice in the hall's back wall: its bars, up in the wall once he is beaten. */
function bars(g, b, want) {
  const img = want("adventure/things/water_gate.png"); if (!img) return;
  if (b.open) g.drawImage(img, 0, 22, 80, 10, b.x - 40, b.y - 62, 80, 10); else g.drawImage(img, b.x - 40, b.y - 26);
}
/** The Tide leviathan shows itself at the shut shore: the water trembles, a fin crosses toward you, the head comes up. */
function rise(g, r, now, want) {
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
export const OUTS = {
  /** Over the hard lava, out of the crater: evening air, a last bit of steam. */
  cooled_way(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y);
    day(g, x, y, came(t, more, 1.6), "#fdcbb0");
    for (let i = 0; i < 5; i++) { const q = still() ? (i + 0.5) / 5 : (now / 2400 + i / 5) % 1; soft(g, x - 20 - i * 34 + Math.sin(q * 5 + i) * 5, y - 4 - q * 34, 6 + q * 13, FOG, 0.5 * (1 - q) * Math.min(1, q * 5)); } // (along the way there)
    if (near(more, t)) ring(g, x, y + 4, now, 26);
  },
  /** Up the empty channel, past the sluice. */
  drain(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), up = came(t, more, 1.4);
    day(g, x, y, up, "#fbff86");
    if (!still()) for (let i = 0; i < 6; i++) { const q = (now / 1100 + i / 6) % 1; box(g, x - 26 + i * 10, y + 58 - q * 60, 5, 2, rgba("#8fd3ff", 0.8 * (1 - q) * up)); } // (the last of the water)
    if (near(more, t)) ring(g, x, y + 4, now, 26);
  },
  breach(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), up = came(t, more, 1);
    day(g, x, y, up, "#8fd3ff");
    if (up < 1) for (let i = 0; i < 9; i++) soft(g, x - 60 + ((i * 41) % 110), y - 8 - up * 26 + ((i * 17) % 30), 10 + up * 22, i % 2 ? FOGLO : ROPE, 0.6 * (1 - up)); // (the dust of it)
    for (const [dx, dy, w] of [[-30, -28, 11], [24, -30, 9], [-34, 14, 9], [27, 15, 12], [-16, 19, 7]]) { box(g, x + dx - 1, y + dy - 1, w + 2, 9, INK); box(g, x + dx, y + dy, w, 7, WOODHI); box(g, x + dx, y + dy, w, 2, ROPE); } // STAND-IN: stones of the wall
    if (near(more, t)) ring(g, x, y + 4, now, 26);
  },
  /** Up the spout: evening light falls in at its end. */
  spout_light(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), up = still() ? 1 : more && more.adv ? clamp((more.adv.time - t.at) / 1.2) : 1;
    if (!pic(g, "spout", x, y, now, want)) { glow(g, x + 6, y - 14, 62, GLOWC, 0.6 * up); g.fillStyle = INK; g.beginPath(); g.ellipse(x + 8, y - 16, 17, 24, 0, 0, TURN); g.fill(); g.fillStyle = BRASS; g.beginPath(); g.ellipse(x + 8, y - 16, 15, 22, 0, 0, TURN); g.fill(); g.fillStyle = rgba("#fdcbb0", 0.35 + 0.65 * up); g.beginPath(); g.ellipse(x + 9, y - 16, 11, 18, 0, 0, TURN); g.fill(); g.fillStyle = rgba("#ffffff", 0.7 * up); g.beginPath(); g.ellipse(x + 10, y - 17, 6, 12, 0, 0, TURN); g.fill(); }
    if (near(more, t)) ring(g, x, y + 4, now, 26);
  },
  whole_arch(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), up = came(t, more, 1.4), a = clamp((up - 0.5) / 0.5);
    if (a) for (const [w, h, c, q] of [[37, 88, "#fdcbb0", 0.6], [26, 78, FOAM, 0.4]]) { g.fillStyle = rgba(c, q * a); g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w, y - h + w); g.arc(x, y - h + w, w, Math.PI, 0); g.lineTo(x + w, y); g.closePath(); g.fill(); } // (light in its opening)
    pic(g, "half", x, y, now, want); g.save(); g.globalAlpha *= up; pic(g, "arch", x, y, now, want); g.restore(); // (its other half comes out of the fog)
    wisps(g, x, y + 3, now, 5, 50, 8, 0.2 + 0.3 * (1 - up));
    if (near(more, t)) ring(g, x, y + 4, now, 34);
  },
  raft(g, t, now, want, more) {
    const x = R(t.x), up = still() ? 1 : more && more.adv ? clamp((more.adv.time - t.at) / 1.2) : 1, y = R(t.y + (still() ? 0 : Math.sin(now / 700)));
    g.fillStyle = rgba(SEA, 0.75 * up); g.beginPath(); g.ellipse(x, y + 2, 44 * up, 17 * up, 0, 0, TURN); g.fill(); g.strokeStyle = rgba(FOAM, 0.8 * up); g.lineWidth = 1; g.beginPath(); g.ellipse(x, y + 2, 42 * up, 16 * up, 0, 0, TURN); g.stroke();
    raft(g, x, y, now, want, up);
    if (near(more, t)) ring(g, x, y + 6, now, 34);
  },
};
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
export const FROMS = {
  lamp(g, t, now, want) { const x = R(t.x), y = R(t.y) + 8; pic(g, "lamp", x, y, now, want, 0); if (!still()) for (let i = 0; i < 3; i++) { const k = (now / 2600 + i / 3) % 1; puff(g, x + SPOUT.x + Math.sin(k * 5 + i) * 5, y + SPOUT.y - 6 - k * 34, 3 + k * 6, SMOKEHI, 0.4 * (1 - k)); } },
  arch(g, t, now, want) { const x = R(t.x), y = R(t.y); pic(g, "arch", x, y, now, want); wisps(g, x, y + 3, now, 3, 40, 8, 0.2); },
  crater(g, t, now, want) { const x = R(t.x), y = R(t.y) + 10; if (!pic(g, "crater", x, y, now, want)) cone(g, x, y, false); if (!still()) for (let i = 0; i < 3; i++) { const q = (now / 3600 + i / 3) % 1; soft(g, x + Math.sin(q * 4 + i) * 8, y - 66 - q * 40, 7 + q * 12, FOGLO, 0.4 * (1 - q) * Math.min(1, q * 6)); } },
  /** STAND-IN: the drain's mouth in its stone front, the sluice's bars half up. */
  drain(g, t, now, want) {
    const x = R(t.x), y = R(t.y) + 6; if (pic(g, "drain", x, y, now, want)) return;
    box(g, x - 41, y - 53, 82, 56, INK); for (let r = 0; r < 6; r++) { box(g, x - 40, y - 52 + r * 9, 80, 8, r % 2 ? SLATE : SLATEHI); box(g, x - 40, y - 52 + r * 9, 80, 1, FOGLO); for (let c = (r % 2) * 9 + 8; c < 78; c += 18) box(g, x - 40 + c, y - 52 + r * 9, 1, 8, SLATELO); }
    g.fillStyle = INK; g.beginPath(); g.ellipse(x, y - 14, 27, 25, 0, 0, TURN); g.fill(); box(g, x - 27, y - 14, 54, 17, "#1b1420");
    for (let c = -20; c <= 20; c += 10) { box(g, x + c - 1, y - 37, 4, 18, INK); box(g, x + c, y - 37, 2, 17, FOGLO); }
    const f = still() ? 0 : Math.floor(now / 200) % 3; box(g, x - 15, y - 3, 30, 9, "#4d9be6"); box(g, x - 11, y + 1 + f, 9, 1, FOAM); box(g, x + 3, y - 1 + f, 8, 1, FOAM);
  },
  /** STAND-IN: the gap in the fort's wall. */
  breach(g, t, now, want) {
    const x = R(t.x), y = R(t.y) + 6; if (pic(g, "breach", x, y, now, want)) return;
    box(g, x - 22, y - 40, 44, 42, INK);
    const post = (bx, w, top) => { box(g, bx - 1, y - top - 1, w + 2, top + 5, INK); for (let r = 0; r * 9 < top + 3; r++) { const h = Math.min(8, top + 3 - r * 9); box(g, bx, y - top + r * 9, w, h, WOODHI); box(g, bx, y - top + r * 9, w, 1, ROPE); for (let c = (r % 2) * 7 + 4; c < w; c += 13) box(g, bx + c, y - top + r * 9, 1, h, WOOD); } };
    post(x - 40, 18, 52); post(x + 20, 20, 44); post(x - 24, 8, 30); post(x + 14, 7, 20);
    for (const [dx, dy, w] of [[-18, 0, 12], [-3, 4, 14], [13, 1, 10], [-28, 7, 8], [22, 9, 9]]) { box(g, x + dx - 1, y + dy - 1, w + 2, 9, INK); box(g, x + dx, y + dy, w, 7, WOODHI); box(g, x + dx, y + dy, w, 2, ROPE); }
  },
  raft(g, t, now, want) { raft(g, R(t.x), R(t.y) + 4, 0, want); },
};

/** On the ground, under everybody: the smoke that stops the spout; the tide going out and coming in. */
export function lookGround(g, p, now, want, me) {
  if (p.room && p.room.gate) for (const [i, q] of p.room.gate.entries()) { const w = still() ? 0 : now / 900 + i * 2.1; if (i % 2 === 0) puff(g, q.x + Math.sin(w) * 4, q.y - 4 + Math.cos(w * 0.7) * 3, 13 + (i % 3) * 2, i % 3 ? SMOKE : SLATE, 0.8); }
  if (p.enter === "ebb" && p.bare) tide(g, p, now, want, me);
  if (p.rise) rise(g, p.rise, now, want);
  if (p.lake) crater(g, p.lake, now, want);
  if (p.enter === "stair" && !p.crossed) stair(g, R(p.way.x), R(p.way.y), clamp(p.got / Math.max(1, p.need)), now, want);
  if (p.room && p.room.bars) bars(g, p.room.bars, want);
  if (p.room && p.room.door) { // the gate, from inside: it drops as one lands
    const d = p.room.door, k = p.state === "enter" ? 1 - clamp((p.t - ENTER.drop - 0.25) / 0.14) : 0, dust = p.state === "enter" ? clamp((p.t - ENTER.drop - 0.36) / 0.7) : 0;
    gate(g, R(d.x), R(d.y), k, now, want);
    if (dust > 0 && dust < 1) for (let i = 0; i < 8; i++) soft(g, d.x - 34 + i * 10, d.y + 2 - dust * 8, 6 + dust * 14, FOGLO, 0.55 * (1 - dust));
  }
}
/** The sea over the ground that is bare by now: it runs back from the beach, and later in again behind the runner. */
function tide(g, p, now, want, me) {
  const { path, y0, floor, cols } = p.bare, end = ENTER.drop + SLIDE.more, inn = p.run && (p.run.joined || p.run.cut) ? clamp((p.t - end + 0.15) / 0.5) : 0, T = 16;
  const front = 1080 * clamp((p.t - 0.05) / 2.3) ** 1.7, { x: wx, y: wy } = p.way, deep = want("battle/terrain/deep_water_fill.png"), low = want("battle/terrain/shallows_fill.png"); let img = deep;
  const bit = (x, y, u, w, s, a) => { g.globalAlpha = a; if (img) g.drawImage(img, ((x * 7 + y * 3) % 4) * T + u, w, s, s, x * T + u, y * T + w, s, s); else box(g, x * T + u, y * T + w, s, s, SEA); g.globalAlpha = 1; };
  const draw = (x, y, isPath) => {
    if (me && (Math.abs(x * T - me.x) > 420 || Math.abs(y * T - me.y) > 320)) return;
    if (inn > 0 && isPath) { bit(x, y, 0, 0, T, inn); return; }
    if (p.run && p.run.cut) return;
    const far = (px, py) => Math.hypot(px - wx, py - wy) + Math.sin(px * 0.09) * 6 + Math.sin(px * 0.037 + 2) * 7 - front, d = far(x * T + 8, y * T + 8);
    if (d < -24) return;
    if (d > 40) { bit(x, y, 0, 0, T, 1); return; }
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
  stair(g, v, p, now, all, open, lamp) {
    const m = v.me;
    if (p.down) {
      lamp("#1b1420", m.x, m.y - 12, 34 + 620 * clamp((p.t - ENTER.drop - 0.1) / (ENTER.end - ENTER.drop - 0.1)) ** 2.1);
      for (let i = 0; i < 3; i++) { const q = clamp((p.t - 1.85 - i * 0.2) / 0.9); if (q > 0 && q < 1) { g.strokeStyle = rgba(FOAM, 0.7 * (1 - q)); g.lineWidth = 2; g.beginPath(); g.ellipse(m.x, m.y + 2, 10 + 120 * q, (10 + 120 * q) * 0.6, 0, 0, TURN); g.stroke(); } }
      return;
    }
    lamp("#1b1420", m.x, m.y - 12, 300 - 262 * clamp((p.t - 0.1) / 1.4));
    const names = Object.values(MUFFLES).map((q) => q.name).filter(Boolean);
    g.textAlign = "center"; g.lineJoin = "round";
    for (let i = 0; i < 13; i++) {
      const from = 0.12 + i * 0.09, u = clamp((p.t - from) / 0.3) * clamp((1.62 - p.t) / 0.12), a = i * 2.4, r = 92 - i * 3; if (u <= 0) continue;
      const x = R(m.x + Math.cos(a) * r), y = R(m.y - 14 + Math.sin(a) * r * 0.72 - (p.t - from) * 6), n = names[i % names.length];
      g.font = `${R(10 + i * 0.75)}px Pixelify Sans, monospace`; g.lineWidth = 3; g.strokeStyle = rgba(INK, 0.8 * u); g.fillStyle = rgba(i % 3 ? FOG : VIOLET, 0.9 * u); g.strokeText(n, x, y); g.fillText(n, x, y);
    }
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
/** The creature as the entrance carries it: drawn into the spout with the smoke. */
export function carried(p, me) {
  if (p.enter !== "lamp" || p.down || p.state !== "enter") return null;
  const k = clamp((p.t - 0.8) / (ENTER.drop - 0.85)) ** 1.6;
  return k ? { x: me.x + (p.way.x + SPOUT.x - me.x) * k, y: me.y + (p.way.y + SPOUT.y + 16 - me.y) * k } : null;
}
