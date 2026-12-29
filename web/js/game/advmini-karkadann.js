// The Karkadann's body (prototype "adv_minibosses") on the shared parts-and-joints system (bossrig.js), with STAND-IN
// parts painted by code until the art chat's are in (adventure-big-art-brief.md, M4). Its fight: advmini-karkadann-fight.js.
//
// Heavy plates of black hide with ember light in the folds, a dewlap, one curved horn on the nose. An animal out of an old
// book: no white unicorn, no dinosaur.
import { stone, box, recolour, goRing, LINE } from "./advboss-paint.js";
import { lump } from "./advfoes2-golem.js";

const HIDE = ["#2e222f", "#3e3546", "#3e3546", "#625565", "#7f708a", "#9babb2"];
const leg = (side, back) => ({ side, back, pair: (side < 0) === back ? "a" : "b", block: "body", hip: [side * (back ? 13 : 19), 5], home: [side * (back ? 15 : 22), back ? -4 : 3], upper: "thigh", lower: "shank", foot: "hoof", l1: 8, l2: 8, ankle: 4 });
const at = (rig, x, y, z) => [rig.x + x, rig.y + y, z];
export const KARKADANN_RIG = {
  id: "karkadann",
  stack: [{ id: "body", part: "body", h: 32, lag: 0.03, sway: 1 }],
  limbs: { bl: leg(-1, true), br: leg(1, true), l: leg(-1, false), r: leg(1, false) },
  plates: { head: { part: "head", on: "body", at: [0, 2], open: [0, 14] } },
  lift: 14, stride: 8, swing: 0.12, step: 5, pace: 0.34, leap: 260,
  poses: {
    stand: (rig, { calm }) => ({ lift: 14 + (calm ? 0 : Math.sin(rig.clock * 2.4) * 0.8) }),
    rest: (rig, { calm }) => ({ lift: 11, rate: 5, open: { head: calm ? -0.2 : -0.25 + 0.12 * Math.sin(rig.clock * 1.4) } }),
    charge: (rig, { t = 0, at: hit = 0.8, dir = 1 }) => (t < hit ? { lift: 10, lean: [-dir * 7, -2], rate: 8, open: { head: -0.35 }, feet: { [dir > 0 ? "r" : "l"]: at(rig, dir * 20, 3, 3 + 3 * Math.sin(rig.clock * 16)) } } : { lift: 13, lean: [dir * 11, 2], rate: 34, open: { head: -0.3 } }),
    stamp: (rig, { t = 0, at: hit = 0.8 }) => (t < hit ? { lift: 24, rate: 9, open: { head: 0.6 }, feet: { l: at(rig, -17, 5, 17), r: at(rig, 17, 5, 17) } } : { lift: 8, rate: 36, open: { head: -0.4 } }),
    rake: (rig, { t = 0, at: hit = 0.8, dir = 1 }) => (t < hit ? { lift: 11, lean: [-dir * 8, 0], rate: 9, open: { head: -0.5 } } : { lift: 15, lean: [dir * 9, 1], rate: 30, open: { head: 0.8 } }),
    /** A stone's top has come down on its back: it shakes itself. */
    shake: (rig, { calm }) => { const w = calm ? 0 : Math.sin(rig.clock * 13); return { lift: 9, lean: [w * 4, 3], rate: 16, open: { head: 0.1 + w * 0.3 } }; },
    fall: () => ({ lift: 3, rate: 6, open: { head: -0.4 } }),
  },
};
const LIMB = { thigh: { len: 9, seed: 101, shape: [[-6, 6], [0, 9], [6, 8], [11, 6]], marks: [] }, shank: { len: 9, seed: 103, shape: [[-4, 6], [2, 7], [9, 6], [11, 5]], bands: [4], marks: [] } };
const wide = (w, h, k, flat = 0.16) => Array.from({ length: h }, (_, y) => { const n = ((y + 0.5) / h) * 2 - 1, q = Math.round(w * Math.max(flat, 1 - Math.abs(n) ** k)); return [Math.round((w - q) / 2), q]; });
const MADE = new Map();
export function karkadannPicture(it, o = {}) {
  const key = `${it.part}|${it.ang}|${it.flip}|${it.part === "head" ? o.turn || 0 : ""}`;
  let p = MADE.get(key);
  if (p) return p;
  if (LIMB[it.part]) p = recolour(stone(LIMB[it.part], it.ang, "whole", { flip: it.flip }), HIDE);
  else if (it.part === "body") {
    p = recolour(lump(wide(62, 38, 2.5), { seed: 107, joint: 30 }), HIDE);
    const X = 32;
    for (let j = 0; j < 4; j++) for (let i = -28; i <= 28; i++) { const y = 7 + j * 8 + Math.round((i * i) / 90), q = (y * p.w + X + i) * 4; if (p.data[q + 3]) { box(p, X + i, y, 1, 1, (i * 7 + j * 3) % 5 ? "#9e4539" : "#f57d4a"); if ((i & 7) === 0) box(p, X + i, y - 2, 1, 2, LINE); } } // (the folds between its plates, warm)
  } else if (it.part === "head") {
    const dy = 14; p = recolour(lump([[20, 1], ...Array.from({ length: dy - 1 }, () => [20, 1]), [8, 24], [3, 34], [2, 36], [4, 32], [6, 28], [7, 26], [7, 26], [6, 28], [5, 30], [5, 30], [5, 30], [6, 28], [7, 26], [9, 22], [12, 16], [14, 12], [15, 10], [17, 6]], { seed: 113, joint: 21 }), HIDE);
    const X = 22, look = (o.turn || 0) * 2;
    for (let y = 0; y < dy; y++) for (let x = 0; x < p.w; x++) p.data[(y * p.w + x) * 4 + 3] = 0;
    for (const s of [-1, 1]) { box(p, X + s * 8 - 2, dy + 7, 5, 3, LINE); box(p, X + s * 8 - 1, dy + 7, 3, 2, "#f57d4a"); box(p, X + s * 8 + (look > 0 ? 1 : look < 0 ? -1 : 0), dy + 7, 1, 2, "#ffffff"); }
    box(p, X - 8, dy + 13, 4, 2, LINE); box(p, X + 5, dy + 13, 4, 2, LINE);
    for (let i = 0; i < 24; i++) { const w = Math.max(1, Math.round(9 - i * 0.36)), x = X + Math.round((i * i) / 90), y = dy + 13 - i; if (y < 0) break; box(p, x - (w >> 1) - 1, y, w + 2, 1, LINE); box(p, x - (w >> 1), y, w, 1, i % 4 === 0 ? "#966c6c" : "#ab947a"); box(p, x - (w >> 1), y, Math.max(1, w >> 1), 1, i % 4 === 0 ? "#ab947a" : "#fbb954"); } // (its horn, curved, on the nose)
  } else p = recolour(lump([[2, 12], [0, 16], [0, 16], [0, 16], [0, 16]], { seed: 127, joint: 9 }), ["#4c3e24", "#4c3e24", "#966c6c", "#ab947a", "#fbb954", "#fbb954"]);
  MADE.set(key, p);
  return p;
}

function fx(ctx, z, k, left, calm) {
  const R = Math.round;
  if (left > 0 || k >= 1) return;
  ctx.globalAlpha = 1 - k;
  if (z.move === "karkadann_charge") for (let i = 0; i < 24; i++) { const d = (i / 23) * z.len; ctx.fillStyle = i % 4 ? "#ab947a" : "#f57d4a"; ctx.fillRect(R(z.x + z.dx * d + ((i * 7) % 15) - 7), R(z.y + 7 + z.dy * d - (calm ? 2 : k * (8 + (i % 5) * 5))), i % 3 ? 3 : 5, i % 3 ? 2 : 4); }
  else if (z.move === "karkadann_rake") { const a0 = Math.atan2(z.dy, z.dx); for (let i = 0; i < 22; i++) { const a = a0 + ((((i * 13) % 21) / 10) - 1) * z.half, d = z.r * (calm ? 0.7 : 0.25 + 0.75 * Math.min(1, k * 1.6)) * (0.5 + ((i * 7) % 11) / 22), up = calm ? 0 : Math.sin(Math.PI * k) * 14; ctx.fillStyle = LINE; ctx.fillRect(R(z.x + Math.cos(a) * d) - 1, R(z.y + Math.sin(a) * d - up) - 1, 5, 5); ctx.fillStyle = i % 2 ? "#f57d4a" : "#fbb954"; ctx.fillRect(R(z.x + Math.cos(a) * d), R(z.y + Math.sin(a) * d - up), 3, 3); } }
  else for (let i = 0; i < 18; i++) { const a = i * 0.349, d = z.r * (0.5 + 0.5 * k); ctx.fillStyle = i % 3 ? "#ab947a" : "#625565"; ctx.fillRect(R(z.x + Math.cos(a) * d), R(z.y + 5 + Math.sin(a) * d * 0.55 - (calm ? 0 : Math.sin(Math.PI * k) * (6 + (i % 4) * 4))), 3, i % 3 ? 2 : 4); }
  ctx.globalAlpha = 1;
}
/** A standing stone (STAND-IN: a plain block with a pale edge), or its stump. */
function hornStone(ctx, t) {
  const x = Math.round(t.x), y = Math.round(t.y), down = t.hits >= 2;
  ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.fillRect(x - 12, y - 1, 26, 5);
  slabOf(ctx, x, y, down ? 9 : 34, down);
  if (!down) { ctx.fillStyle = "#fbb954"; for (let i = 0; i < 3; i++) ctx.fillRect(x - 5 + i * 2, y - 24 + i * 5, 7 - i * 2, 2); } // (old marks cut in it, warm)
}
/** Over the night and the attack's own colour: while it is awake, a ring round each stone still standing (stand here); and as one breaks, its top going over onto the Karkadann's back, and the pieces. */
function stoneOver(ctx, t, now, calm, time, show) {
  const R = Math.round, x = R(t.x), y = R(t.y), k = t.fell ? (time - t.fell.at) / 0.4 : 9;
  if (t.hits < 2) { if (show && show.up) { hornStone(ctx, t); goRing(ctx, x, y - 1, now, calm, { r: 21, up: 44 }); } return; }
  if (k < 0) return;
  const px = t.fell ? t.fell.x : x, py = t.fell ? t.fell.y - 30 : y; // (its back)
  if (k < 1) { const u = calm ? 1 : k * k; ctx.save(); ctx.translate(R(x + (px - x) * u), R(y - 9 + (py - y + 9) * u - Math.sin(Math.PI * k) * 18)); ctx.rotate((px < x ? -1 : 1) * u * 1.5); slabRows(ctx, 0, 12, 25, false); ctx.restore(); return; }
  const g = (k - 1) / 2; if (g >= 1) return;
  ctx.globalAlpha = 1 - g * g;
  for (let i = 0; i < 12; i++) { const a = i * 0.524 + 0.2, s = 9 - (i % 3) * 2, d = 6 + (calm ? 0.7 : g) * (28 + (i % 4) * 7), up = calm ? 0 : Math.sin(Math.PI * g) * (12 + (i % 3) * 8), X = R(px + Math.cos(a) * d), Y = R(py + Math.sin(a) * d * 0.6 + g * 26 - up); ctx.fillStyle = LINE; ctx.fillRect(X - 1, Y - 1, s + 2, s + 2); ctx.fillStyle = "#9babb2"; ctx.fillRect(X, Y, s, s); ctx.fillStyle = "#ffffff"; ctx.fillRect(X, Y, s - 2, 2); }
  ctx.globalAlpha = 1;
}
/** Each kind of stone's block is drawn once and kept (row by row, five rows of paint each: there are up to four in sight). */
const slabs = new Map();
function slabOf(ctx, x, y, h, jag) {
  if (typeof document === "undefined") { slabRows(ctx, x, y, h, jag); return; }
  const key = `${h}|${jag}`; let c = slabs.get(key);
  if (!c) { c = document.createElement("canvas"); c.width = 32; c.height = h; slabRows(c.getContext("2d"), 16, h - 1, h, jag); slabs.set(key, c); }
  ctx.drawImage(c, x - 16, y - h + 1);
}
function slabRows(ctx, x, y, h, jag) {
  for (let i = 0; i < h; i++) { const w = i < 4 ? 20 : 17 - Math.floor(i / 7) * 2, off = Math.round(Math.sin(i / 9) * 2), l = x - (w >> 1) + off, cut = jag && i > h - 4 ? (i % 2) * 6 : 0; ctx.fillStyle = LINE; ctx.fillRect(l - 2, y - i, w + 4, 1); ctx.fillStyle = "#c7dcd0"; ctx.fillRect(l - 1, y - i, w + 2, 1); if (i >= h - 2) continue; ctx.fillStyle = "#7f708a"; ctx.fillRect(l, y - i, w - cut, 1); ctx.fillStyle = "#9babb2"; ctx.fillRect(l, y - i, Math.max(2, (w >> 1) - 2), 1); }
}
/** Its sign: a stone with one long fresh groove. */
function scored(ctx, t) { const x = Math.round(t.x), y = Math.round(t.y); ctx.fillStyle = LINE; ctx.fillRect(x - 11, y - 9, 22, 12); ctx.fillRect(x - 8, y - 12, 15, 3); ctx.fillStyle = "#625565"; ctx.fillRect(x - 10, y - 8, 20, 10); ctx.fillStyle = "#7f708a"; ctx.fillRect(x - 7, y - 11, 13, 5); ctx.fillStyle = "#fdcbb0"; for (let i = 0; i < 14; i++) ctx.fillRect(x - 8 + i, y - 2 - Math.round(i * 0.5), 2, 1); ctx.fillStyle = LINE; for (let i = 0; i < 14; i++) ctx.fillRect(x - 8 + i, y - 1 - Math.round(i * 0.5), 2, 1); }

export default { id: "karkadann", def: KARKADANN_RIG, pic: karkadannPicture, tall: 58, pose: { karkadann_charge: "charge", karkadann_stamp: "stamp", karkadann_rake: "rake" }, fx, things: { scored_rock: { layer: "things", draw: scored }, horn_stone: { layer: "things", draw: hornStone, over: stoneOver } } };
