// The Dahu's body (prototype "adv_minibosses") on the shared parts-and-joints system (bossrig.js), with STAND-IN parts
// painted by code until the art chat's are in (adventure-big-art-brief.md, M2). Its fight is in advmini-dahu-fight.js.
//
// A stout woolly goat seen from the front: the legs on the left of the screen are plainly the shorter, so its whole back slopes.
import { stone, box, put, recolour, LINE } from "./advboss-paint.js";
import { lump } from "./advfoes2-golem.js";

const WOOL = ["#625565", "#7f708a", "#9babb2", "#c7dcd0", "#ffffff", "#ffffff"], SHIN = ["#3e3546", "#3e3546", "#625565", "#7f708a", "#9babb2", "#c7dcd0"], HORN = ["#4c3e24", "#4c3e24", "#966c6c", "#ab947a", "#ab947a", "#fdcbb0"];
const leg = (side, back) => { const l = side < 0 ? 7 : 11; return { side, back, pair: (side < 0) === back ? "a" : "b", block: "body", hip: [side * (back ? 9 : 13), 4], home: [side * (back ? 11 : 16), back ? -3 : 3], upper: side < 0 ? "thigh_s" : "thigh", lower: side < 0 ? "shank_s" : "shank", foot: "hoof", l1: l, l2: l, ankle: 3 }; };
const at = (rig, x, y, z) => [rig.x + x, rig.y + y, z];
export const DAHU_RIG = {
  id: "dahu",
  stack: [{ id: "body", part: "body", h: 26, lag: 0.02, sway: 1.6 }],
  limbs: { bl: leg(-1, true), br: leg(1, true), l: leg(-1, false), r: leg(1, false) },
  plates: { head: { part: "head", on: "body", at: [0, 10], open: [0, 12] } },
  lift: 17, stride: 8, swing: 0.1, step: 7, pace: 0.2, leap: 200,
  poses: {
    stand: (rig, { calm }) => ({ lift: 17 + (calm ? 0 : Math.sin(rig.clock * 3)), lean: [-2, 0] }),
    rest: (rig, { calm }) => ({ lift: 15 + (calm ? 0 : Math.sin(rig.clock * 1.6)), lean: [-2, 0], open: { head: calm ? -0.4 : -0.5 + 0.2 * Math.sin(rig.clock * 2) }, rate: 6 }), // (grazing)
    run: (rig, { calm }) => ({ lift: 18 + (calm ? 0 : Math.abs(Math.sin(rig.clock * 9)) * 4), lean: [-3, 0], rate: 16, open: { head: 0.15 } }),
    charge: (rig, { t = 0, at: hit = 0.8, dir = 1 }) => (t < hit ? { lift: 13, lean: [-dir * 5, 0], rate: 9, open: { head: -0.7 }, feet: { r: at(rig, 16, 3 + 3 * Math.sin(rig.clock * 14), 2) } } : { lift: 17, lean: [dir * 8, 1], rate: 30, open: { head: -0.6 } }),
    kick: (rig, { t = 0, at: hit = 0.8 }) => ({ lift: t < hit ? 20 : 14, rate: 14, open: { head: 0.4 } }),
    /** Over on its short side, all four in the air. */
    down: (rig, { calm }) => { const k = (n) => (calm ? 0 : Math.sin(rig.clock * 12 + n * 1.7) * 5); return { lift: 1, lean: [-7, 0], rate: 14, footRate: 20, open: { head: -0.35 }, feet: { l: at(rig, -27, 2, 11 + k(0)), bl: at(rig, -19, -4, 23 + k(1)), r: at(rig, 23, 2, 30 + k(2)), br: at(rig, 12, -4, 36 + k(3)) } }; },
    fall: (rig) => ({ lift: 3, lean: [-6, 0], rate: 8, open: { head: -0.5 } }),
  },
};
const LIMB = { thigh: { len: 11, seed: 81, shape: [[-4, 4], [1, 6], [7, 5], [13, 3]], marks: [] }, shank: { len: 11, seed: 83, shape: [[-3, 3], [2, 4], [9, 3], [13, 3]], marks: [] } };
const short = (s) => ({ ...s, len: 7, shape: s.shape.map(([u, v]) => [u > 0 ? u * 0.65 : u, v]) });
const oval = (w, h, k = 2.4) => Array.from({ length: h }, (_, y) => { const n = ((y + 0.5) / h) * 2 - 1, q = Math.round(w * Math.max(0.34, 1 - Math.abs(n) ** k)); return [Math.round((w - q) / 2), q]; });
/** Its back slopes: every column a little lower toward the short side. */
export function slope(p, k) {
  const more = Math.ceil(Math.abs(k) * p.w), out = new Uint8ClampedArray(p.w * (p.h + more) * 4);
  for (let x = 0; x < p.w; x++) { const d = Math.round((p.w - 1 - x) * k); for (let y = 0; y < p.h; y++) { const i = (y * p.w + x) * 4; if (p.data[i + 3]) out.set(p.data.subarray(i, i + 4), ((y + d) * p.w + x) * 4); } }
  return Object.assign(p, { h: p.h + more, data: out, py: p.py + Math.round((p.w / 2) * k) });
}
const MADE = new Map();
export function dahuPicture(it, o = {}) {
  const kind = it.part.replace("_s", ""), key = `${it.part}|${it.ang}|${it.flip}|${it.part === "head" ? `${o.turn || 0}${o.dizzy ? 1 : 0}` : ""}`;
  let p = MADE.get(key);
  if (p) return p;
  if (LIMB[kind]) p = recolour(stone(kind === it.part ? LIMB[kind] : short(LIMB[kind]), it.ang, "whole", { flip: it.flip }), kind === "thigh" ? WOOL : SHIN);
  else if (it.part === "body") {
    p = recolour(lump(oval(48, 34), { seed: 87, joint: 26 }), WOOL);
    for (let i = 0; i < 46; i++) { const x = 5 + ((i * 19) % 40), y = 6 + ((i * 13) % 24); box(p, x, y, 3, 1, i % 3 ? WOOL[2] : WOOL[1]); put(p, x + 3, y + 1, WOOL[1]); } // (curls)
    slope(p, 0.2);
  } else if (it.part === "head") {
    p = recolour(lump([[14, 14], [12, 18], [11, 20], [6, 30], [4, 34], [9, 24], [11, 20], [12, 18], [13, 16], [13, 16], [14, 14], [14, 14], [14, 14], [15, 12], [16, 10], [17, 8], [18, 6], [19, 4]], { seed: 89, joint: 14 /* (to one side of its neck: it looks along its slope) */ }), WOOL);
    const X = 22, look = (o.turn || 0) * 2, big = horns(p);
    p = big.p; const D = big.dy;
    for (const s of [-1, 1]) { box(p, X + s * 6 - 2, D + 6, 5, 4, LINE); box(p, X + s * 6 - 1, D + 7, 3, 2, "#f9c22b"); if (o.dizzy) { box(p, X + s * 6 - 1, D + 7, 3, 2, "#ffffff"); put(p, X + s * 6, D + 7, LINE); } else box(p, X + s * 6 - 1 + (look > 0 ? 1 : 0), D + 8, 2, 1, LINE); }
    box(p, X - 3, D + 11, 7, 3, "#7f708a"); box(p, X - 2, D + 12, 2, 1, LINE); box(p, X + 2, D + 12, 2, 1, LINE);
    for (let i = 0; i < 5; i++) box(p, X - 2 + i, D + 16, 1, 5 - Math.abs(i - 2), i % 2 ? "#8fd3ff" : "#ffffff"); // (frost in its beard)
  } else p = recolour(lump([[1, 10], [0, 12], [0, 12]], { seed: 91, joint: 7 }), ["#2e222f", "#2e222f", "#3e3546", "#3e3546", "#625565", "#7f708a"]);
  MADE.set(key, p);
  return p;
}
/** Ridged horns, up and swept back, on a taller copy of the head. */
function horns(p) {
  const dy = 15, q = { ...p, h: p.h + dy + 3, py: p.py + dy, data: new Uint8ClampedArray(p.w * (p.h + dy + 3) * 4) };
  q.data.set(p.data, p.w * dy * 4);
  for (const s of [-1, 1]) for (let i = 0; i < 17; i++) { const x = 22 + s * (5 + Math.round(Math.sin(i / 8) * 8)), y = dy + 2 - i, w = i > 12 ? 2 : i > 7 ? 3 : 4; box(q, x - (w >> 1) - 1, y, w + 2, 1, LINE); box(q, x - (w >> 1), y, w, 1, i % 3 === 0 ? HORN[1] : s < 0 ? HORN[4] : HORN[3]); }
  box(q, 22 - 9, 0, 1, 1, LINE);
  return { p: q, dy };
}

function fx(ctx, z, k, left, calm) {
  const R = Math.round;
  if (left > 0 || k >= 1) return;
  ctx.globalAlpha = 1 - k;
  if (z.move === "dahu_charge") for (let i = 0; i < 16; i++) { const d = (i / 15) * z.len; ctx.fillStyle = i % 3 ? "#ffffff" : "#c7dcd0"; ctx.fillRect(R(z.x + z.dx * d + ((i * 5) % 9) - 4), R(z.y + 6 + z.dy * d - (calm ? 2 : k * (8 + (i % 4) * 5))), i % 3 ? 2 : 4, i % 3 ? 2 : 3); }
  else { const up = calm ? 0 : Math.sin(Math.PI * k) * 14; for (const [dx, h, w] of [[-6, 0.6, 5], [1, 1, 7], [7, 0.4, 4]]) { const x = R(z.x + dx * (1 + k)), y = R(z.y + 4 - up * h); ctx.fillStyle = LINE; ctx.fillRect(x - (w >> 1) - 1, y - w - 1, w + 2, w + 2); ctx.fillStyle = "#7f708a"; ctx.fillRect(x - (w >> 1), y - w, w, w); ctx.fillStyle = "#c7dcd0"; ctx.fillRect(x - (w >> 1), y - w, w - 1, 1); } }
  ctx.globalAlpha = 1;
}
/** The ring it runs, pressed into the snow: a deep print and a light one by turns. Under everything. */
function under(ctx, S, calm, img = null) { // (`img`: its drawn prints, 8 x 16 each, the deep one and the light)
  for (const p of S.prints || []) { const age = S.now - p.at; if (age > 2.6) continue; ctx.globalAlpha = Math.min(0.9, 2.6 - age); const x = Math.round(p.x), y = Math.round(p.y); ctx.fillStyle = "#4d65b4"; if (img) ctx.drawImage(img, p.short ? 8 : 0, 0, 8, 16, x - 4, y - 8, 8, 16); else if (p.short) ctx.fillRect(x - 2, y, 4, 2); else { ctx.fillRect(x - 4, y - 1, 3, 4); ctx.fillRect(x + 1, y - 1, 3, 4); } }
  ctx.globalAlpha = 1;
}
/** Its sign: hoof prints, one side deep, one light, always curving the same way. */
function track(ctx, t) { const x = Math.round(t.x), y = Math.round(t.y); for (let i = 0; i < 4; i++) { const a = i * 0.45 - 0.7, px = x + Math.round(Math.sin(a) * 16), py = y - 9 + i * 6; ctx.fillStyle = "#4d65b4"; ctx.fillRect(px - 5, py, 3, 3); ctx.fillRect(px - 1, py, 2, 3); ctx.fillStyle = "#8fd3ff"; ctx.fillRect(px + 6, py + 2, 3, 1); } }

export default { id: "dahu", def: DAHU_RIG, pic: dahuPicture, tall: 62, pose: { dahu_charge: "charge", dahu_stones: "kick" }, fx, under, things: { lopsided_track: { layer: "under", draw: track } } };
