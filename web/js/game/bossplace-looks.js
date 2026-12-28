// What the Marid's lamp, the Nasnas's half arch and the Tide leviathan's bell look like, their entrances and ways out
// (bossplaces.js, prototype adv_boss_places; bossplace-draw.js asks for them). Only the drawing.
//
// PLACEHOLDERS: all of it is drawn here by code in the 64 colours, but for the arch (the marsh's own broken arch, one half of
// it) and what a picture is named for. LOOK_ART lists the pictures to come: a name put into DRAWN takes over with no code.
//
// No flash and nothing that blinks fast: the bolt that lights the lamp fades in and out, thin; smoke, fog and spray close and
// open once. With less motion asked for the screen only fades (bossplace-draw.js).
import { ENTER, SLIDE } from "./bossplaces.js";

const INK = "#2e222f", BRASS = "#f79617", BRASSHI = "#f9c22b", BRASSLO = "#cd683d", BRASSDK = "#9e4539", SLATE = "#625565", SLATEHI = "#7f708a", SLATELO = "#3e3546", WOOD = "#966c6c", WOODHI = "#ab947a", WOODLO = "#694f62", ROPE = "#fdcbb0", FOAM = "#ffffff", FOG = "#c7dcd0", FOGLO = "#9babb2", SMOKE = "#7f708a", SMOKEHI = "#9babb2", FIRE = "#fb6b1d", GLOWC = "#fbb954", TEAL = "#0eaf9b", SEA = "#4d65b4";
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
/** The pictures to come: `file` under game-art/, its frame in px, how many frames; its foot is 6 px over its lower edge. */
export const LOOK_ART = {
  lamp: { file: "adventure/things/great_lamp.png", w: 96, h: 80, n: 4 },
  bell: { file: "adventure/things/tide_bell.png", w: 64, h: 80, n: 4 },
  arch: { file: "adventure/things/whole_arch.png", w: 80, h: 64, n: 1 },
  raft: { file: "adventure/things/tide_raft.png", w: 64, h: 48, n: 1 },
  spout: { file: "adventure/things/lamp_spout.png", w: 48, h: 64, n: 1 },
};
const DRAWN = new Set();
function pic(g, name, x, y, now, want) {
  const a = LOOK_ART[name], img = DRAWN.has(name) ? want(a.file) : null;
  if (!img) return false;
  g.drawImage(img, (still() ? 0 : Math.floor(now / 160) % a.n) * a.w, 0, a.w, a.h, x - a.w / 2, y + 6 - a.h, a.w, a.h);
  return true;
}

/** Where the lamp's spout ends, from its foot. */
export const SPOUT = { x: 41, y: -39 };
/** STAND-IN: a brass oil lamp, long and low, its spout to the right; `k`: its flame, 0 none. */
function lamp(g, x, y, k, now) {
  const row = (dy, x0, x1) => { box(g, x + x0 - 1, y + dy, x1 - x0 + 2, 1, INK); const c = dy < -33 ? BRASSHI : dy < -26 ? BRASS : dy < -18 ? BRASSLO : BRASSDK; box(g, x + x0, y + dy, x1 - x0, 1, c); if (dy < -26 && dy > -36) box(g, x + x0 + 5, y + dy, 6, 1, "#fbff86"); };
  for (let dy = -38; dy <= -14; dy++) { const f = Math.sqrt(1 - ((dy + 27) / 13) ** 2 || 0); row(dy, R(-27 * f), R(25 * f)); } // the belly
  for (let s = 0; s <= 22; s++) { const h = R(9 - s * 0.24), cy = y - 27 - R(Math.pow(s / 22, 1.5) * 13); box(g, x + 19 + s, cy - h / 2 - 1, 1, h + 2, INK); box(g, x + 19 + s, cy - h / 2, 1, h, BRASSLO); box(g, x + 19 + s, cy - h / 2, 1, 3, BRASSHI); } // the spout
  g.lineWidth = 6; g.strokeStyle = INK; g.beginPath(); g.ellipse(x - 30, y - 29, 9, 8, 0, 0.6, 5.7); g.stroke(); g.lineWidth = 3; g.strokeStyle = BRASS; g.beginPath(); g.ellipse(x - 30, y - 29, 9, 8, 0, 0.6, 5.7); g.stroke(); // the handle
  box(g, x - 13, y - 43, 26, 6, INK); box(g, x - 12, y - 42, 24, 4, BRASS); box(g, x - 12, y - 42, 24, 1, BRASSHI); box(g, x - 4, y - 49, 8, 7, INK); box(g, x - 3, y - 48, 6, 5, BRASSHI); // the lid
  box(g, x - 12, y - 15, 24, 5, INK); box(g, x - 11, y - 14, 22, 3, BRASSLO); // the foot
  for (const dx of [-14, -4, 6]) { box(g, x + dx, y - 24, 5, 2, BRASSDK); box(g, x + dx + 2, y - 26, 1, 6, BRASSDK); }
  if (k > 0) { const fx = x + SPOUT.x, fy = y + SPOUT.y - 3, h = 5 + 11 * k + (still() ? 0 : Math.sin(now / 170) * 1.5); glow(g, fx, fy - h / 2, 22 + 40 * k, GLOWC, 0.45); for (const [w, q, c] of [[4, 1, FIRE], [3, 0.72, BRASSHI], [1.5, 0.42, "#ffffff"]]) { g.fillStyle = c; g.beginPath(); g.moveTo(fx - w, fy); g.quadraticCurveTo(fx - w, fy - h * q * 0.6, fx, fy - h * q); g.quadraticCurveTo(fx + w, fy - h * q * 0.6, fx + w, fy); g.closePath(); g.fill(); } }
}
/** One half of the marsh's broken arch (its own picture's left side); `flip`: the other half. */
function halfArch(g, x, y, want, flip, a = 1) {
  const img = want("battle/terrain/prop_broken_arch.png"), w = 32;
  g.save(); g.globalAlpha *= a; g.translate(R(x), R(y)); if (flip) g.scale(-1, 1);
  if (img) { g.drawImage(img, 0, 0, 15, 48, -w, -44, 15, 48); g.drawImage(img, 15, 0, w - 15, 22, -w + 15, -44, w - 15, 22); } // (its pillar and its bow, without the stones that have come down)
  else { box(g, -w, -34, 9, 38, INK); box(g, -w + 1, -33, 7, 36, SLATEHI); box(g, -w, -42, w, 9, INK); box(g, -w + 1, -41, w - 1, 7, SLATEHI); }
  g.restore();
}
const wisps = (g, x, y, now, n, w, h, a) => { for (let i = 0; i < n; i++) { const t = still() ? i * 1.7 : now / 2600 + i * 1.7; puff(g, x + Math.sin(t) * w, y - (i / n) * h - 4 + Math.cos(t * 0.8) * 5, 9 + (i % 3) * 5, i % 2 ? FOG : FOGLO, a); } };

/** The ways in, by PLACES way.look. */
export const WAYS = {
  lamp(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y) + 4, p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need)), gone = p && p.crossed;
    if (!gone) { // seen from far off: a thread of warm light standing over it
      const b = still() ? 0.8 : 0.7 + 0.3 * Math.sin(now / 1100), sh = g.createLinearGradient(0, y - 46, 0, y - 190);
      sh.addColorStop(0, rgba(GLOWC, 0.3 * b + 0.15 * k)); sh.addColorStop(1, rgba(GLOWC, 0)); g.fillStyle = sh; g.beginPath(); g.moveTo(x - 12, y - 44); g.lineTo(x - 30, y - 190); g.lineTo(x + 30, y - 190); g.lineTo(x + 12, y - 44); g.closePath(); g.fill();
    }
    if (!pic(g, "lamp", x, y, now, want)) {
      box(g, x - 31, y - 12, 62, 17, INK); box(g, x - 30, y - 11, 60, 15, SLATE); box(g, x - 30, y - 11, 60, 4, SLATEHI); box(g, x - 30, y + 1, 60, 3, SLATELO); box(g, x - 12, y - 6, 1, 8, SLATELO); box(g, x + 14, y - 6, 1, 8, SLATELO); // the plinth
      lamp(g, x, y, gone ? 0 : k, now);
    }
    if (near(more, t)) ring(g, x, y + 4, now, 38);
  },
  half_arch(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need));
    if (!(p && p.crossed)) { wisps(g, x, y + 2, now, 5, 26, 20, 0.16 + 0.16 * k); const sh = g.createLinearGradient(0, y - 30, 0, y - 180); sh.addColorStop(0, rgba(FOG, 0.3)); sh.addColorStop(1, rgba(FOG, 0)); g.fillStyle = sh; g.fillRect(x - 13, y - 180, 26, 150); }
    halfArch(g, x + 14, y, want, false);
    if (k > 0) halfArch(g, x + 14, y, want, true, 0.42 * k); // the other half, no more than fog as yet
    if (near(more, t)) ring(g, x, y + 3, now, 26);
  },
  tide_bell(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), p = more && more.adv && more.adv.place, k = clamp(t.got / Math.max(1, t.need)), on = !(p && p.crossed), sw = still() || !on ? 0 : Math.sin(now / (900 - 420 * k)) * (1 + 5 * k);
    if (on) glow(g, x, y - 34, 60, TEAL, 0.22 + 0.2 * k);
    if (!pic(g, "bell", x, y, now, want)) {
      for (const s of [-1, 1]) { box(g, x + s * 21 - 4, y - 58, 8, 62, INK); box(g, x + s * 21 - 3, y - 57, 6, 60, WOOD); box(g, x + s * 21 - 3, y - 57, 2, 60, WOODHI); box(g, x + s * 21 - 3, y - 9, 6, 12, "#547e64"); box(g, x + s * 21 - 4, y - 14, 3, 3, FOGLO); box(g, x + s * 21 + 1, y - 20, 3, 3, FOGLO); }
      box(g, x - 30, y - 64, 60, 9, INK); box(g, x - 29, y - 63, 58, 7, WOOD); box(g, x - 29, y - 63, 58, 2, WOODHI);
      const bx = x + sw; box(g, x - 1, y - 56, 2, 6, ROPE);
      for (let i = 0; i < 24; i++) { const w = i < 4 ? 5 + i * 2 : i < 18 ? 11 + i * 0.25 : 15 + (i - 18) * 0.8; box(g, bx + (sw * i) / 40 - w - 1, y - 51 + i, w * 2 + 2, 1, INK); box(g, bx + (sw * i) / 40 - w, y - 51 + i, w * 2, 1, i === 0 ? INK : i > 19 ? BRASSDK : i % 7 === 6 ? "#0b8a8f" : BRASSLO); box(g, bx + (sw * i) / 40 - w + 2, y - 51 + i, 4, 1, i > 19 ? BRASSLO : BRASSHI); }
      box(g, bx + sw * 0.9 - 3, y - 28, 6, 6, INK); box(g, bx + sw * 0.9 - 2, y - 27, 4, 4, SLATEHI); // the clapper
    }
    if (near(more, t)) ring(g, x, y + 3, now, 30);
  },
};
/** The ways out, by PLACES out.look. */
export const OUTS = {
  /** Up the spout: evening light falls in at its end. */
  spout_light(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), up = still() ? 1 : more && more.adv ? clamp((more.adv.time - t.at) / 1.2) : 1;
    if (!pic(g, "spout", x, y, now, want)) { glow(g, x + 6, y - 14, 62, GLOWC, 0.6 * up); g.fillStyle = INK; g.beginPath(); g.ellipse(x + 8, y - 16, 17, 24, 0, 0, TURN); g.fill(); g.fillStyle = BRASS; g.beginPath(); g.ellipse(x + 8, y - 16, 15, 22, 0, 0, TURN); g.fill(); g.fillStyle = rgba("#fdcbb0", 0.35 + 0.65 * up); g.beginPath(); g.ellipse(x + 9, y - 16, 11, 18, 0, 0, TURN); g.fill(); g.fillStyle = rgba("#ffffff", 0.7 * up); g.beginPath(); g.ellipse(x + 10, y - 17, 6, 12, 0, 0, TURN); g.fill(); }
    if (near(more, t)) ring(g, x, y + 4, now, 26);
  },
  whole_arch(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), up = still() ? 1 : more && more.adv ? clamp((more.adv.time - t.at) / 1.4) : 1, gap = R(20 * (1 - up) ** 2);
    if (up > 0.6) { const a = (up - 0.6) / 0.4; g.fillStyle = rgba("#fdcbb0", 0.75 * a); g.fillRect(x - 21, y - 32, 42, 34); g.fillStyle = rgba("#ffffff", 0.5 * a); g.fillRect(x - 13, y - 28, 26, 30); }
    if (!pic(g, "arch", x, y, now, want)) { halfArch(g, x - gap, y, want, false); halfArch(g, x + gap, y, want, true); } // (the two halves slide together)
    wisps(g, x, y + 3, now, 4, 34, 8, 0.2);
    if (near(more, t)) ring(g, x, y + 4, now, 30);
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
  lamp(g, t, now) { const x = R(t.x), y = R(t.y) + 8; g.fillStyle = rgba(INK, 0.35); g.beginPath(); g.ellipse(x, y - 11, 34, 6, 0, 0, TURN); g.fill(); lamp(g, x, y, 0, now); if (!still()) for (let i = 0; i < 3; i++) { const k = (now / 2600 + i / 3) % 1; puff(g, x + SPOUT.x + Math.sin(k * 5 + i) * 5, y + SPOUT.y - 6 - k * 34, 3 + k * 6, SMOKEHI, 0.4 * (1 - k)); } },
  arch(g, t, now, want) { const x = R(t.x), y = R(t.y); if (!pic(g, "arch", x, y, now, want)) { halfArch(g, x, y, want, false); halfArch(g, x, y, want, true); } wisps(g, x, y + 3, now, 3, 30, 8, 0.2); },
  raft(g, t, now, want) { raft(g, R(t.x), R(t.y) + 4, 0, want); },
};

/** On the ground, under everybody: the smoke that stops the spout; the tide going out and coming in. */
export function lookGround(g, p, now, want, me) {
  if (p.room && p.room.gate) for (const [i, q] of p.room.gate.entries()) { const w = still() ? 0 : now / 900 + i * 2.1; if (i % 2 === 0) puff(g, q.x + Math.sin(w) * 4, q.y - 4 + Math.cos(w * 0.7) * 3, 13 + (i % 3) * 2, i % 3 ? SMOKE : SLATE, 0.8); }
  if (p.enter === "ebb" && p.bare) tide(g, p, now, want, me);
}
/** The sea over the ground that is bare by now: it runs back from the beach, and later in again behind the runner. */
function tide(g, p, now, want, me) {
  const { path, y0, floor, cols } = p.bare, end = ENTER.drop + SLIDE.more, inn = p.run && (p.run.joined || p.run.cut) ? clamp((p.t - end + 0.15) / 0.5) : 0, T = 16;
  const front = 1080 * clamp((p.t - 0.05) / 2.3) ** 1.7, { x: wx, y: wy } = p.way, img = want("battle/terrain/deep_water_fill.png");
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
  for (const i of path) draw(i % cols, Math.floor(i / cols), true);
  if (p.run && p.run.joined) floor.adv.forEach((id, i) => { if (id !== floor.fill) draw(i % cols, y0 + Math.floor(i / cols), false); });
}

/** Over the world while it stands still, by PLACES enter. `all(a, col)`: the whole picture that colour; `open()`: the dark
 * opening from the boss (bossplace-draw.js). */
export const OVERS = {
  lamp(g, v, p, now, all, open) {
    const m = v.me, sx = p.way.x + SPOUT.x, sy = p.way.y + 4 + SPOUT.y - 4;
    if (p.down) { open("#4c3e24"); return; }
    const b = Math.min(clamp((p.t - 0.05) / 0.25), clamp((0.75 - p.t) / 0.3)); // the bolt: thin, in and out softly
    if (b > 0) { g.lineCap = "round"; for (const [w, c, a] of [[5, "#8fd3ff", 0.35], [2, "#ffffff", 0.8]]) { g.strokeStyle = rgba(c, a * b); g.lineWidth = w; g.beginPath(); g.moveTo(sx, sy); for (let i = 1; i <= 9; i++) g.lineTo(sx + ((i * 37) % 23) - 11, sy - i * 34); g.stroke(); } }
    const k = clamp((p.t - 0.45) / (ENTER.drop - 0.45)); // smoke out of the spout, round the creature, and back in with it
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
