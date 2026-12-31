// The Kui's body (prototype "adv_minibosses") on the shared parts-and-joints system (bossrig.js), with STAND-IN parts
// painted by code until the art chat's are in (adventure-big-art-brief.md, M5). Its fight is in advmini2.js.
//
// A round ox without horns, balanced on one thick leg. Its hide has a slow light under it, brighter as the beat goes on
// (`glow` 0 to 3).
import { RING_EXTRA } from "./hurtshape.js";
import { stone, box, recolour, LINE } from "./advboss-paint.js";
import { lump } from "./advfoes2-golem.js";
import { gapHalf } from "./ringshape.js";
import { OWN_FX } from "./ownfx.js";

const HIDE = [
  ["#323353", "#323353", "#484a77", "#4d65b4", "#4d9be6", "#8fd3ff"], ["#323353", "#484a77", "#4d65b4", "#4d65b4", "#8fd3ff", "#c7dcd0"],
  ["#323353", "#484a77", "#4d65b4", "#4d9be6", "#8fd3ff", "#c7dcd0"], ["#484a77", "#4d65b4", "#4d9be6", "#8fd3ff", "#c7dcd0", "#ffffff"]];
const foot = (rig, z = 0, dx = 0, dy = 1) => ({ leg: [rig.x + dx, rig.y + dy, z] });
export const KUI_RIG = {
  id: "kui",
  stack: [{ id: "body", part: "body", h: 34, lag: 0.02, sway: 1 }],
  limbs: { leg: { side: 1, back: true, pair: "a", block: "body", hip: [0, 4], home: [0, 1], upper: "thigh", lower: "shank", foot: "hoof", l1: 12, l2: 13, ankle: 6 } },
  plates: { head: { part: "head", on: "body", at: [-3, 1], open: [0, 13] } },
  chains: { tail: { on: "body", at: [13, 20], n: 4, part: "tail", tip: "tail_tip", len: 6, ang: 20, curl: 22, rate: 9, wave: { deg: 16, every: 1.7, lag: 0.14 }, front: false } },
  lift: 21, leap: 200,
  poses: {
    /** It is never quite still: one leg. */
    stand: (rig, { calm }) => { const b = calm ? 0 : Math.sin(rig.clock * 5.2); return { lift: 21 + b, lean: [Math.sin(rig.clock * 2.6) * (calm ? 0 : 1.5), 0], feet: foot(rig) }; },
    rest: (rig, { calm }) => ({ lift: 15 + (calm ? 0 : Math.sin(rig.clock * 1.6)), rate: 5, feet: foot(rig), chains: { tail: { ang: 70, curl: 8, wave: 0.4 } } }),
    /** Down on its haunch, then up: `air` is how far through the leap it is (the ground stays put, the body goes). */
    hop: (rig, { t = 0, at = 0.8, air = -1 }) => (air >= 0 ? { lift: 25, rate: 30, feet: foot(rig, 9), footRate: 40, chains: { tail: { ang: -50, curl: -8, rate: 18 } } } : { lift: 21 - 11 * Math.min(1, t / at), rate: 14, feet: foot(rig), open: { head: -0.25 } }),
    /** Landed: squashed, and the ring goes out. */
    land: (rig) => ({ lift: 9, rate: 34, feet: foot(rig), open: { head: -0.4 }, chains: { tail: { ang: -30, rate: 20 } } }),
    bellow: (rig, { t = 0, at = 0.8, dir = 1 }) => (t < at ? { lift: 25, lean: [-dir * 6, -1], rate: 9, feet: foot(rig), open: { head: 0.5 } } : { lift: 17, lean: [dir * 9, 2], rate: 30, feet: foot(rig), open: { head: -0.1 } }),
    call: (rig, { t = 0, at = 1 }) => ({ lift: t < at ? 27 : 18, rate: 9, feet: foot(rig), open: { head: t < at ? 0.95 : 0.2 }, chains: { tail: { ang: -80, curl: 0 } } }),
    /** Off its beat: it tips one way, then the other, trying to stay up. */
    wobble: (rig, { calm }) => { const w = Math.sin(rig.clock * 6.5) * (calm ? 5 : 11); return { lift: 17, lean: [w, 0], rate: 13, feet: foot(rig, 0, -w * 0.25), open: { head: -0.3 }, chains: { tail: { ang: w > 0 ? 170 : 10, curl: 0, rate: 12 } } }; },
    fall: (rig) => ({ lift: 3, lean: [6, 0], rate: 8, feet: foot(rig, 0, -10), open: { head: -0.4 } }),
  },
};
export const KUI_POSE = { kui_hop: "hop", kui_ring: "land", kui_bellow: "bellow", kui_rain: "call" };

const LIMB = {
  thigh: { len: 13, seed: 61, shape: [[-6, 7], [0, 10], [7, 9], [13, 8], [16, 5]], marks: [] },
  shank: { len: 13, seed: 63, shape: [[-5, 6], [1, 8], [8, 6], [13, 6]], marks: [] },
  tail: { len: 6, seed: 65, shape: [[-2, 1.5], [3, 2], [7, 1.5]], marks: [] },
  tail_tip: { len: 6, seed: 67, shape: [[-2, 2], [3, 4], [8, 4], [12, 1]], marks: [] },
};
const BODY = Array.from({ length: 36 }, (_, y) => { const n = ((y + 0.5) / 36) * 2 - 1, w = Math.round(52 * Math.sqrt(Math.max(0.12, 1 - Math.abs(n) ** 2.6))); return [Math.round((52 - w) / 2), w]; });
const HEAD = [[14, 14], [11, 20], [2, 38], [0, 42], [0, 42], [2, 38], [6, 30], [10, 22], [10, 22], [11, 20], [11, 20], [11, 20], [11, 20], [10, 22], [9, 24], [8, 26], [8, 26], [8, 26], [8, 26], [9, 24], [11, 20], [14, 14]]; // (ears out to the sides, a long face, a broad muzzle)
const MADE = new Map();
/** The picture for one item of solveRig. `o`: { turn, glow, shout, dizzy }. */
export function kuiPicture(it, o = {}) {
  const g = Math.max(0, Math.min(3, o.glow | 0)), key = `${it.part}|${it.ang}|${it.part === "head" ? `${o.turn || 0}${o.shout ? 1 : 0}${o.dizzy ? 1 : 0}` : ""}|${g}`;
  let p = MADE.get(key);
  if (p) return p;
  if (LIMB[it.part]) p = stone(LIMB[it.part], it.ang);
  else if (it.part === "body") p = lump(BODY, { seed: 71, joint: 27 });
  else if (it.part === "head") p = lump(HEAD, { seed: 73, joint: 22 });
  else p = lump([[5, 14], [3, 18], [2, 20], [1, 22], [0, 24], [0, 24], [0, 24], [0, 24], [1, 22]], { seed: 79, joint: 13 });
  recolour(p, HIDE[g]);
  if (it.part === "body" && g) for (let i = 0; i < 9 * g; i++) { const x = 8 + ((i * 17) % 38), y = 7 + ((i * 11) % 22); box(p, x, y, 1 + (i % 2), 1, HIDE[3][4]); } // (the light under its hide)
  if (it.part === "head") { // ears out to the sides, no horns; a kind, tired face
    const X = 22, look = (o.turn || 0) * 2;
    for (const s of [-1, 1]) box(p, X + s * 16 - 3, 5, 7, 2, "#966c6c"); // (inside its ears)
    for (const s of [-1, 1]) {
      box(p, X + s * 7 - 3, 7, 6, 4, LINE); box(p, X + s * 7 - 2, 8, 4, 2, "#ffffff"); box(p, X + s * 7 - 1 + Math.sign(look), 8, 2, 2, LINE);
      if (!o.shout) box(p, X + s * 7 - 3, 7, 6, 1, HIDE[g][1]); // (a heavy lid)
    }
    box(p, X - 11, 15, 23, 5, "#966c6c"); box(p, X - 10, 14, 21, 1, "#ab947a"); box(p, X - 11, 15, 23, 1, "#ab947a"); box(p, X - 7, 16, 3, 2, LINE); box(p, X + 5, 16, 3, 2, LINE);
    if (o.shout) { box(p, X - 7, 19, 15, 4, LINE); box(p, X - 6, 20, 13, 2, "#ae2334"); } else box(p, X - 6, 20, 13, 1, LINE);
  }
  if (it.part === "hoof") { p.py -= 6; box(p, 13, 4, 1, 6, LINE); for (const x of [2, 15]) box(p, x, 6, 10, 4, "#45293f"); box(p, 3, 6, 4, 1, "#7f708a"); box(p, 16, 6, 4, 1, "#7f708a"); } // (cloven, dark)
  if (it.part === "body") for (let i = -15; i <= 15; i++) box(p, 27 + i, 2 + Math.floor((i * i) / 60) - ((i * 7 + 70) % 3), 1, 5, i % 3 ? "#2e222f" : "#323353"); // (the mane along its back)
  MADE.set(key, p);
  return p;
}

/** (own_effects) Three thin rings of dots running out the way its thunder will go, `u` 0 to 1 of the way. */
function runners(ctx, z, r0, r1, u) {
  for (const back of [0, 14, 28]) {
    const r = r0 + (r1 - r0) * u - back, n = Math.round(r * 0.8), gap = z.gap ? gapHalf(z.gap, r) : 0; if (r < r0) continue;
    ctx.fillStyle = back ? "#4d9be6" : "#ffffff";
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; if (gap && Math.abs(Math.atan2(Math.sin(a - z.gapAt), Math.cos(a - z.gapAt))) < gap) continue; ctx.fillRect(Math.round(z.x + Math.cos(a) * r) - 1, Math.round(z.y + Math.sin(a) * r) - 1, 3, 2); }
  }
}
/** How long before its leap lands the ring that follows is shown (s), and the time from there till the ring's own warning (advmini2.js KUI.slide). */
export const RING_EARLY = 0.6, RING_SLIDE = 0.25;
/** Its attacks' landings (stand-ins): thunder running out along the ground, rain driven slantwise, a bolt. */
export function kuiFx(ctx, z, k, left, calm) {
  const R = Math.round;
  if (z.move === "kui_rain") {
    if (left > 0 || k >= 1) return;
    ctx.globalAlpha = 1 - k; let x = z.x + 9, y = z.y - 96;
    for (let i = 0; i < 12; i++) { const nx = i === 11 ? z.x : z.x + (((i * 7 + z.id) % 5) - 2) * 4, ny = y + 8; for (let j = 0; j < 8; j++) { ctx.fillStyle = "#8fd3ff"; ctx.fillRect(R(x + ((nx - x) * j) / 8) - 1, R(y + j), 4, 1); ctx.fillStyle = "#ffffff"; ctx.fillRect(R(x + ((nx - x) * j) / 8), R(y + j), 2, 1); } x = nx; y = ny; }
    for (let i = 0; i < 9; i++) { const a = i * 0.7; ctx.fillStyle = i % 2 ? "#8fd3ff" : "#ffffff"; ctx.fillRect(R(z.x + Math.cos(a) * z.r * (0.3 + k)), R(z.y + Math.sin(a) * z.r * 0.5 - Math.sin(Math.PI * k) * 10), 2, 2); }
    ctx.globalAlpha = 1;
    return;
  }
  if (OWN_FX && z.move === "kui_hop" && left < RING_EARLY && left > -RING_SLIDE) { // the ring its landing sends out, shown while it leaps: how far it reaches, and the way it runs
    const reach = 140 + RING_EXTRA;
    ctx.fillStyle = "#8fd3ff"; for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; ctx.fillRect(R(z.x + Math.cos(a) * reach) - 1, R(z.y + Math.sin(a) * reach), 3, 2); }
    if (!calm) runners(ctx, z, 11, 140, (RING_EARLY - left) / (RING_EARLY + RING_SLIDE));
  }
  if (z.move === "kui_ring" && left > 0) { // its warning: how far it will roll, in dots, and the ground jumping at its foot
    for (const [r, n, c] of [[z.r1 + RING_EXTRA, 64, "#8fd3ff"], [z.r0 + 6, 18, "#ffffff"]]) for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2; if (z.gap && Math.abs(Math.atan2(Math.sin(a - z.gapAt), Math.cos(a - z.gapAt))) < gapHalf(z.gap, r)) continue;
      ctx.fillStyle = c; ctx.fillRect(R(z.x + Math.cos(a) * r) - 1, R(z.y + Math.sin(a) * r) - (calm || r > z.r1 ? 0 : i % 3), 3, 2);
    }
    if (OWN_FX && !calm) runners(ctx, z, z.r0, z.r1, Math.min(1, z.t / z.warn));
    return;
  }
  if (left > 0) return;
  if (z.move === "kui_ring") { // the whole wave, all the way round but for its gap, as it rolls (in the ring's own time)
    const w = Math.min(1, -left / (z.roll || 0.8)), r = z.r0 + (z.r1 - z.r0) * w, gap = gapHalf(z.gap, r), n = Math.max(20, R(r / 3));
    if (w >= 1) return;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, off = Math.abs(Math.atan2(Math.sin(a - z.gapAt), Math.cos(a - z.gapAt))); if (off < gap) continue; const h = (calm ? 5 : 4 + ((i * 5 + R(w * 30)) % 9)) + (z.near ? 3 : 0); ctx.fillStyle = i % 3 && !z.near ? "#8fd3ff" : "#ffffff"; // (nearly at you: it flashes white)
      ctx.fillRect(R(z.x + Math.cos(a) * r), R(z.y + Math.sin(a) * r) - h, 2, h); }
    return;
  }
  if (k >= 1) return;
  ctx.globalAlpha = 1 - k;
  if (z.move === "kui_bellow") { const a0 = Math.atan2(z.dy, z.dx); for (let i = 0; i < 46; i++) { const a = a0 + ((((i * 13) % 23) / 11) - 1) * z.half, d = z.r * (0.2 + 0.8 * ((((i * 29) % 31) / 31 + k) % 1)); ctx.fillStyle = i % 4 ? "#8fd3ff" : "#ffffff"; for (let j = 0; j < 4; j++) ctx.fillRect(R(z.x + Math.cos(a) * d + j * z.dx), R(z.y + Math.sin(a) * d + j * 1.4), 1, 1); } }
  else { ctx.fillStyle = "#8fd3ff"; for (let i = 0; i < 12; i++) { const a = i * 0.524; ctx.fillRect(R(z.x + Math.cos(a) * z.r * (0.5 + 0.6 * k)), R(z.y + 5 + Math.sin(a) * z.r * 0.4 * (0.5 + 0.6 * k) - Math.sin(Math.PI * k) * 14), 2, 3); } }
  ctx.globalAlpha = 1;
}
/** A ring that went by you and never touched you: its thunder rolls back in under its foot (arrows pointing home, so it shows without the colour). `HOME_S`: how long it takes, advmini2.js KUI.homeS. */
const HOME_S = 0.5;
export function thunderHome(ctx, S, calm) {
  const b = S.back; if (!b || !S.at) return;
  const k = (S.now - b.at) / HOME_S, R = Math.round; if (k < 0 || k > 1.8) return;
  if (k < 1) {
    const r = Math.max(14, b.r * (1 - k)), n = Math.max(24, R(r * 1.3)), to = Math.atan2(b.y - S.at.y, b.x - S.at.x);
    for (let i = 0; i < n; i++) { const a = to + ((i / n) * 2 - 1) * Math.PI, x = R(S.at.x + Math.cos(a) * r), y = R(S.at.y + Math.sin(a) * r); const h = 8 + ((i * 5) % 4); ctx.fillStyle = "#f79617"; ctx.fillRect(x - 3, y, 7, 3); ctx.fillStyle = i % 3 ? "#fbff86" : "#ffffff"; ctx.fillRect(x - 2, y - h, 5, h); }
    for (let i = 0; i < 6; i++) { const a = to + i * 1.047, ux = Math.cos(a), uy = Math.sin(a), q = r + 8; for (const [c, w] of [[LINE, 5], ["#fbff86", 3]]) for (let j = 0; j < 7; j++) for (const s of [-1, 1]) { ctx.fillStyle = c; ctx.fillRect(R(S.at.x + ux * (q + j) - uy * s * j - w / 2), R(S.at.y - 4 + uy * (q + j) + ux * s * j - w / 2), w, w); } }
  } else if (!calm) { const q = (k - 1) / 0.8; ctx.globalAlpha = 1 - q; for (let i = 0; i < 16; i++) { const a = i * 0.393, d = 26 + 20 * q; ctx.fillStyle = i % 2 ? "#fbff86" : "#ffffff"; ctx.fillRect(R(S.at.x + Math.cos(a) * d), R(S.at.y - 21 + Math.sin(a) * d), 4, 4); } ctx.globalAlpha = 1; }
}
/** Its sign: one round, deep print with rain standing in it, and another far off. */
export function onePrint(ctx, t, ripple) {
  const x = Math.round(t.x), y = Math.round(t.y), oval = (w, h, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2); ctx.fill(); };
  oval(11, 6, "rgba(46, 34, 47, .8)"); oval(9, 4.4, "#323353"); oval(8, 3.4, "#4d65b4");
  ctx.fillStyle = "#8fd3ff"; ctx.fillRect(x - 4, y - 1, 4, 1); if (ripple >= 0) { const r = 1 + (ripple % 4); ctx.fillStyle = "#c7dcd0"; ctx.fillRect(x + 2 - r, y + 1, 1, 1); ctx.fillRect(x + 2 + r, y + 1, 1, 1); }
}
