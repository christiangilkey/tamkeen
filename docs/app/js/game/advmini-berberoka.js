// The Berberoka's body (prototype "adv_minibosses") on the shared parts-and-joints system (bossrig.js), with STAND-IN
// parts painted by code until the art chat's are in (adventure-big-art-brief.md, M7). Its fight: advmini-berberoka-fight.js.
//
// A sagging bog body of mud and waterweed, a huge lipless mouth, small patient eyes: thin when empty, round as a jar when
// full (`show.full` 0 to 4).
import { stone, box, put, recolour, goRing, LINE } from "./advboss-paint.js";
import { lump } from "./advfoes2-golem.js";

const MUD = ["#4c3e24", "#4c3e24", "#676633", "#547e64", "#92a984", "#b2ba90"], WET = ["#0b5e65", "#0b5e65", "#547e64", "#0b8a8f", "#30e1b9", "#8ff8e2"], WEED = ["#165a4c", "#165a4c", "#239063", "#1ebc73", "#91db69", "#cddf6c"];
const arm = (side) => ({ side, back: false, pair: side < 0 ? "a" : "b", block: "body", hip: [side * 17, 23], home: [side * 28, 5], upper: "arm", lower: "forearm", foot: "hand", l1: 15, l2: 15, ankle: 2 });
const weed = (x, z, n) => ({ on: "body", at: [x, z], n, part: "weed", len: 7, hang: true, rate: 9, wave: { deg: 7, every: 2.6 + (x & 3) * 0.3, lag: 0.12 }, front: true });
const at = (rig, x, y, z) => [rig.x + x, rig.y + y, z];
export const BERBEROKA_RIG = {
  id: "berberoka",
  stack: [{ id: "body", part: "body", h: 36, lag: 0.04, sway: 1 }],
  limbs: { l: arm(-1), r: arm(1) },
  plates: { head: { part: "head", on: "body", at: [0, 20], open: [0, 12] } },
  chains: { w1: weed(-23, 20, 3), w2: weed(-26, 14, 2), w3: weed(26, 14, 2), w4: weed(23, 20, 3) },
  lift: 3, stride: 9, swing: 0.2, step: 7, pace: 0.5, leap: 120,
  poses: {
    stand: (rig, { calm }) => ({ lift: 3 + (calm ? 0 : Math.sin(rig.clock * 1.7) * 0.8) }), // (still as a heron)
    rest: (rig, { calm }) => ({ lift: 1, rate: 4, open: { head: calm ? -0.6 : -0.6 + Math.sin(rig.clock * 1.2) * 0.08 } }),
    slap: (rig, inp) => { const { t = 0, at: hit = 0.8, dir = 1, target } = inp, id = dir < 0 ? "l" : "r", x = target ? target.x - rig.x : dir * 26, y = target ? target.y - rig.y : 8; return t < hit ? { lift: 5, lean: [-dir * 4, 0], rate: 9, feet: { [id]: at(rig, dir * 22, 2, 58) }, footRate: 10 } : { lift: 1, lean: [dir * 6, 2], rate: 30, feet: { [id]: at(rig, x, y, 1) }, footRate: 34 }; },
    sling: (rig, inp) => { const { t = 0, at: hit = 0.8, dir = 1 } = inp, id = dir < 0 ? "l" : "r"; return t < hit ? { lift: 2, rate: 9, feet: { [id]: at(rig, -dir * 10, 8, 4) }, footRate: 10 } : { lift: 6, lean: [dir * 4, 0], rate: 28, feet: { [id]: at(rig, dir * 33, 2, 44) }, footRate: 32 }; },
    /** Face down to the pool, both hands in it. */
    drink: (rig, { calm }) => ({ lift: 2, lean: [0, 4], rate: 8, open: { head: calm ? -0.9 : -0.95 + Math.abs(Math.sin(rig.clock * 5)) * 0.25 }, feet: { l: at(rig, -22, 15, 1), r: at(rig, 22, 15, 1) } }),
    pour: (rig, { t = 0, at: hit = 0.8, calm }) => (t < hit ? { lift: 6, rate: 7, open: { head: 0.7 + (calm ? 0 : Math.sin(rig.clock * 22) * 0.06) }, feet: { l: at(rig, -30, 3, 26), r: at(rig, 30, 3, 26) } } : { lift: 1, lean: [0, 5], rate: 30, open: { head: -0.5 }, feet: { l: at(rig, -30, 12, 2), r: at(rig, 30, 12, 2) } }),
    empty: (rig, { calm }) => ({ lift: 0, lean: [calm ? 0 : Math.sin(rig.clock * 3) * 2, 0], rate: 8, open: { head: -0.8 }, feet: { l: at(rig, -20, 9, 0), r: at(rig, 20, 9, 0) } }),
    fall: () => ({ lift: 0, rate: 5, open: { head: -1.1 } }),
  },
};
const LIMB = { arm: { len: 15, seed: 151, shape: [[-5, 4], [0, 6], [8, 5], [15, 4], [18, 3]], marks: [] }, forearm: { len: 15, seed: 153, shape: [[-4, 4], [4, 5], [12, 5], [17, 3]], bands: [4, 9], marks: [] }, weed: { len: 7, seed: 157, shape: [[-2, 1.5], [3, 2.5], [8, 1.5], [10, 1]], marks: [] } };
const jar = (w, h) => Array.from({ length: h }, (_, y) => { const n = (y + 0.5) / h, q = Math.round(w * Math.min(1, 0.42 + 1.15 * Math.sin(Math.PI * Math.min(1, n * 0.82 + 0.02)) * 0.62)); return [Math.round((w - q) / 2), q]; });
const SIZES = [[38, 36], [44, 40], [50, 43], [57, 46], [64, 48]];
const MADE = new Map();
export function berberokaPicture(it, o = {}) {
  const S = o.show || {}, full = Math.max(0, Math.min(4, S.full | 0)), gulp = it.part === "head" && S.drink ? Math.floor((S.now || 0) * 6) % 2 : 0, key = `${it.part}|${it.ang}|${it.flip}|${it.part === "body" ? full : it.part === "head" ? `${!!S.drink}${gulp}${full > 3}${o.turn || 0}` : ""}`;
  let p = MADE.get(key);
  if (p) return p;
  if (LIMB[it.part]) p = recolour(stone(LIMB[it.part], it.ang, "whole", { flip: it.flip }), it.part === "weed" ? WEED : MUD);
  else if (it.part === "body") {
    const [w, h] = SIZES[full]; p = recolour(lump(jar(w, h), { seed: 163, joint: (w >> 1) + 1 }), full > 1 ? WET : MUD);
    for (let i = 0; i < 16; i++) { const x = 6 + ((i * 23) % (w - 12)), y = 8 + ((i * 17) % (h - 16)); box(p, x, y, 1, 5, WEED[i % 3 ? 2 : 4]); put(p, x + 1, y + 5, WEED[2]); }
    if (full > 1) for (let i = 0; i < full * 7; i++) put(p, 8 + ((i * 29) % (w - 14)), h - 8 - ((i * 7) % (full * 7)), "#8ff8e2"); // (the water in it)
  } else if (it.part === "head") {
    p = recolour(lump([[14, 14], [9, 24], [5, 32], [3, 36], [1, 40], [0, 42], [0, 42], [0, 42], [0, 42], [0, 42], [0, 42], [1, 40], [1, 40], [2, 38], [3, 36], [5, 32], [8, 26], [13, 16]], { seed: 167, joint: 22 }), MUD);
    const X = 22, wide = S.drink ? 9 : full > 3 ? 8 : 4, y = S.drink ? 9 : 10;
    for (const s of [-1, 1]) { box(p, X + s * 11 - 3, 3, 7, 5, LINE); box(p, X + s * 11 - 2, 4, 5, 3, "#cddf6c"); box(p, X + s * 11 - 1 + (o.turn || 0), 4, 2, 3, LINE); }
    box(p, X - 16 + gulp, y, 33 - gulp * 2, wide, LINE); box(p, X - 15 + gulp, y + 1, 31 - gulp * 2, wide - 2, S.drink || full > 3 ? "#0b8a8f" : "#45293f"); if (S.drink || full > 3) box(p, X - 11, y + 2, 22, 1, "#8ff8e2");
    for (let i = 0; i < 6; i++) box(p, X - 6 + i * 2 + (i > 2 ? 1 : 0), i % 2, 2, 3 + (i % 3), WEED[i % 2 ? 2 : 4]); // (weed for hair)
  } else p = recolour(lump([[3, 8], [1, 13], [0, 15], [0, 15], [0, 15], [1, 13], [2, 11]], { seed: 173, joint: 8 }), MUD);
  if (it.part === "hand") p.py -= 1;
  MADE.set(key, p);
  return p;
}

function fx(ctx, z, k, left, calm) {
  const R = Math.round;
  if (z.move === "berberoka_flood") { // the water running out over the bed, a white crest at its edge
    if (left > 0) return;
    const go = Math.min(1, (k * 0.5) / 0.3), r = z.r * (calm ? 1 : go); if (k >= 1) return;
    ctx.globalAlpha = 0.6 * (1 - k * k); ctx.fillStyle = "#0b8a8f"; ctx.beginPath(); ctx.ellipse(R(z.x), R(z.y + 4), r, r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1 - k; const n = Math.max(24, R(r * 0.8)); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, u = calm ? 3 : 3 + ((i * 7) % 7); ctx.fillStyle = i % 3 ? "#ffffff" : "#8ff8e2"; ctx.fillRect(R(z.x + Math.cos(a) * r), R(z.y + 4 + Math.sin(a) * r) - u, 3, u); }
    ctx.globalAlpha = 1; return;
  }
  if (z.move === "berberoka_mud" && left > 0 && left < 0.3) { ctx.fillStyle = LINE; ctx.fillRect(R(z.x) - 6, R(z.y - left * 200) - 6, 12, 11); ctx.fillStyle = "#676633"; ctx.fillRect(R(z.x) - 5, R(z.y - left * 200) - 5, 10, 9); return; }
  if (left > 0 || k >= 1) return;
  ctx.globalAlpha = 1 - k;
  for (let i = 0; i < 14; i++) { const a = i * 0.449 + z.id, d = z.r * (0.25 + 0.75 * k) * (0.6 + (i % 4) * 0.13); ctx.fillStyle = i % 3 ? "#676633" : "#92a984"; ctx.fillRect(R(z.x + Math.cos(a) * d), R(z.y + 4 + Math.sin(a) * d * 0.6 - (calm ? 0 : Math.sin(Math.PI * k) * (8 + (i % 3) * 6))), i % 2 ? 3 : 5, i % 2 ? 3 : 4); }
  ctx.globalAlpha = 1;
}
/** Water drawn in along the ground, from all round, into its mouth. */
function under(ctx, S, calm) {
  if (!S.drink || !S.at) return;
  for (let i = 0; i < 26; i++) { const a = i * 0.2417 * Math.PI, k = calm ? (i % 5) / 5 : ((S.now * 0.8 + (i * 7 % 26) / 26) % 1), r = 140 * (1 - k) + 14, x = S.at.x + Math.cos(a) * r, y = S.at.y + 6 + Math.sin(a) * r * 0.8; ctx.globalAlpha = 0.25 + 0.6 * k; ctx.fillStyle = i % 3 ? "#30e1b9" : "#ffffff"; for (let j = 0; j < 5; j++) ctx.fillRect(Math.round(x + Math.cos(a) * j * 2), Math.round(y + Math.sin(a) * j * 1.6), 2, 1); }
  ctx.globalAlpha = 1;
}
/** Its pool's bed: water to `level` (0 to 1), then cracked mud and stranded fish. */
function bed(ctx, t, now, calm) {
  const x = Math.round(t.x), y = Math.round(t.y) + 4, L = t.level ?? 1, el = (rx, ry, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
  el(94, 92, "rgba(46, 34, 47, .35)"); el(90, 88, "#4c3e24"); el(82, 80, "#5b5230");
  ctx.fillStyle = "#3e3546"; for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 10 + (i * 1.7) % 66; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 5 + (i % 3) * 2, 1); ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 3 + (i % 3)); }
  if (L < 0.8 && t.fish) for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.4, r = 38 + (i % 3) * 14, fx = Math.round(x + Math.cos(a) * r), fy = Math.round(y + Math.sin(a) * r) - (calm ? 0 : Math.max(0, Math.round(Math.sin(now / 130 + i * 2) * 3))); ctx.fillStyle = LINE; ctx.fillRect(fx - 5, fy - 2, 10, 4); ctx.fillRect(fx + 5, fy - 3, 3, 6); ctx.fillStyle = "#9babb2"; ctx.fillRect(fx - 4, fy - 1, 9, 2); ctx.fillStyle = "#ffffff"; ctx.fillRect(fx - 4, fy - 1, 2, 1); }
  if (L > 0.03) { ctx.globalAlpha = 0.82; el(82 * Math.sqrt(L), 80 * Math.sqrt(L), "#0b5e65"); el(74 * Math.sqrt(L), 71 * Math.sqrt(L), "#0b8a8f"); ctx.globalAlpha = 0.6; ctx.fillStyle = "#30e1b9"; for (let i = 0; i < 12; i++) { const a = i * 2.1, r = ((i * 13) % 60) * Math.sqrt(L); ctx.fillRect(Math.round(x + Math.cos(a) * r) + (calm ? 0 : Math.round(Math.sin(now / 500 + i) * 2)), Math.round(y + Math.sin(a) * r), 8, 1); } ctx.globalAlpha = 1; }
}
/** A fish it left lying as bait (STAND-IN), with a ring round it to run into; kicked, it flies into its mouth. */
function bait(ctx, t, now, calm, time) {
  const R = Math.round, k = t.fed ? Math.max(0, Math.min(1, (time - t.fed.at) / 0.35)) : 0, x = R(t.x + (t.fed ? (t.fed.x - t.x) * k : 0)), y = R(t.y + (t.fed ? (t.fed.y - t.y) * k : 0) - Math.sin(Math.PI * k) * 22), flap = calm ? 0 : Math.max(0, R(Math.sin(now / 110 + t.n * 2) * 4));
  if (!t.fed) goRing(ctx, x, y, now, calm, { r: 15, up: 20 });
  const Y = y - flap;
  ctx.fillStyle = LINE; ctx.fillRect(x - 9, Y - 5, 15, 9); ctx.fillRect(x - 10, Y - 3, 17, 5); ctx.fillRect(x + 6, Y - 6, 5, 11);
  ctx.fillStyle = "#c7dcd0"; ctx.fillRect(x - 9, Y - 3, 15, 5); ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 8, Y - 4, 12, 3); ctx.fillStyle = "#f68181"; ctx.fillRect(x + 7, Y - 5, 3, 9); ctx.fillRect(x - 2, Y, 4, 2); ctx.fillStyle = LINE; ctx.fillRect(x - 7, Y - 2, 2, 2);
}
/** Its sign: a small pool gone dry, a fish or two in it. */
function dry(ctx, t) { const x = Math.round(t.x), y = Math.round(t.y); for (const [rx, ry, c] of [[15, 9, "#4c3e24"], [12, 7, "#676633"]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = "#4c3e24"; ctx.fillRect(x - 8, y + 2, 6, 1); ctx.fillRect(x + 2, y - 3, 5, 1); for (const [dx, dy] of t.look ? [[-4, -1], [5, 2]] : [[0, 0]]) { ctx.fillStyle = LINE; ctx.fillRect(x + dx - 4, y + dy - 2, 8, 4); ctx.fillRect(x + dx + 4, y + dy - 2, 2, 4); ctx.fillStyle = "#9babb2"; ctx.fillRect(x + dx - 3, y + dy - 1, 7, 2); } }

export default { id: "berberoka", def: BERBEROKA_RIG, pic: berberokaPicture, tall: 62, pose: { berberoka_slap: "slap", berberoka_mud: "sling", berberoka_flood: "pour" }, fx, under, things: { dry_pool: { layer: "under", draw: dry }, pool_bed: { layer: "under", draw: bed }, bait_fish: { layer: "things", draw: bait } } };
