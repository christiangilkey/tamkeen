// The Bluecap's body (prototype "adv_minibosses") on the shared parts-and-joints system (bossrig.js), with STAND-IN parts
// painted by code until the art chat's are in (adventure-big-art-brief.md, M6). Its fight is in advmini-bluecap-fight.js.
//
// A small blue flame with the hint of a face, and round it a workman made of what lay about: a cap, two gloves, a pick.
// Nothing joins them.
import { stone, picture, box, put, recolour, LINE } from "./advboss-paint.js";
import { lump } from "./advfoes2-golem.js";

const at = (rig, x, y, z) => [rig.x + x, rig.y + y, z];
const bob = (rig, n, calm, by = 2) => (calm ? 0 : Math.sin(rig.clock * 3 + n * 1.9) * by);
/** Cap, gloves and pick at these places (px from its lamp). */
const about = (rig, inp, l, r, pick, more = {}) => ({ lift: 27 + bob(rig, 0, inp.calm, 1), free: { cap: { to: at(rig, 0, -1, 56 + bob(rig, 1, inp.calm)), rate: 14 }, gl: { to: at(rig, l[0], 4, l[1] + bob(rig, 2, inp.calm)), rate: more.rate || 12 }, gr: { to: at(rig, r[0], 4, r[1] + bob(rig, 3, inp.calm)), rate: more.rate || 12 }, pick: { to: at(rig, pick[0], 5, pick[1]), ang: pick[2], rate: more.rate || 12 } }, ...more });
export const BLUECAP_RIG = {
  id: "bluecap",
  stack: [{ id: "body", part: "flame", h: 24, lag: 0.02, sway: 0 }],
  limbs: {},
  free: { cap: { part: "cap", home: [0, 0, 56], rate: 14, front: true }, gl: { part: "glove", home: [-19, 4, 36], rate: 12, front: true }, gr: { part: "glove", home: [19, 4, 36], rate: 12, front: true, flip: true }, pick: { part: "pick", home: [22, 5, 34], rate: 12, front: true } },
  lift: 27, stride: 9, swing: 0.1, step: 1, pace: 0.4, leap: 30,
  poses: {
    stand: (rig, inp) => about(rig, inp, [-19, 34], [19, 36], [20, 34, -70]),
    rest: (rig, inp) => about(rig, inp, [-13, 22], [13, 22], [24, 6, -15]),
    /** Both gloves behind the tub, then the shove. */
    push: (rig, inp) => { const d = inp.dir || 1, go = (inp.t || 0) >= (inp.at || 0.8); return about(rig, inp, go ? [d * 26, 22] : [-d * 15, 20], go ? [d * 22, 30] : [-d * 19, 29], [-d * 21, 40, d > 0 ? -120 : -60], { rate: go ? 30 : 10 }); },
    throw: (rig, inp) => { const d = inp.dir || 1, go = (inp.t || 0) >= (inp.at || 0.8); return about(rig, inp, [-19, 34], go ? [d * 25, 34] : [-d * 14, 58], go ? [d * 27, 36, d > 0 ? 20 : 160] : [-d * 14, 60, d > 0 ? -140 : -40], { rate: go ? 34 : 10 }); },
    /** It knocks on the rock: three knocks, always. */
    knock: (rig, inp) => { const b = Math.abs(Math.sin((inp.t || 0) * 12)) * 9; return about(rig, inp, [-17, 50 + b], [17, 50 - b], [22, 30, -80], { rate: 24 }); },
    /** Nowhere to go: the gloves shake, the cap jumps. */
    caught: (rig, inp) => { const w = inp.calm ? 0 : Math.sin(rig.clock * 19) * 3; return about(rig, inp, [-12 + w, 42], [12 + w, 42], [25, 5, 10], { rate: 26 }); },
    /** Paid: the cap comes off. */
    fall: (rig, inp) => ({ lift: 27, free: { cap: { to: at(rig, 21, 4, 42), rate: 9 }, gl: { to: at(rig, -16, 4, 30), rate: 9 }, gr: { to: at(rig, 19, 5, 36), rate: 9 }, pick: { to: at(rig, -26, 5, 5), ang: 170, rate: 9 } } }),
  },
};
const BLUE = ["#4d65b4", "#4d65b4", "#4d9be6", "#8fd3ff", "#ffffff", "#ffffff"], LEATHER = ["#4c3e24", "#6e2727", "#9e4539", "#cd683d", "#e6904e", "#fbb954"], IRON = ["#313638", "#374e4a", "#625565", "#7f708a", "#9babb2", "#c7dcd0"];
const FLAME = [[9, 2], [8, 4], [8, 5], [7, 7], [6, 9], [6, 10], [5, 12], [4, 14], [3, 16], [2, 18], [1, 20], [0, 22], [0, 22], [0, 22], [0, 22], [0, 22], [1, 20], [1, 20], [2, 18], [3, 16], [5, 12], [7, 8]];
const MADE = new Map();
/** The flame itself, painted: white at its heart, blue at its edge, two eyes and no mouth. `lean`: which way it licks. */
function flame(frame, dizzy, look) {
  const p = picture(26, 28, 12, 25);
  FLAME.forEach(([l, w], y) => { const s = Math.round(Math.sin(y * 0.5 + frame * 1.6) * Math.max(0, 9 - y) * 0.3); for (let i = -1; i <= w; i++) { const e = Math.min(i, w - 1 - i), x = l + i + s + 2; put(p, x, y + 2, e < 0 ? "#323353" : e < 1 ? BLUE[0] : e < 3 ? BLUE[2] : e < 5 || y < 9 ? BLUE[3] : BLUE[4]); } });
  for (const s of [-1, 1]) { box(p, 13 + s * 4 - 1 + look, 14, 2, dizzy ? 1 : 4, "#323353"); if (dizzy) box(p, 13 + s * 4 - 1 + look, 16, 2, 1, "#323353"); }
  return p;
}
export function bluecapPicture(it, o = {}) {
  const fr = Math.floor(((o.show && o.show.now) || 0) * 7) % 4, key = `${it.part}|${it.ang}|${it.flip}|${it.part === "flame" ? `${fr}${!!o.dizzy}${o.turn || 0}` : ""}`;
  let p = MADE.get(key);
  if (p) return p;
  if (it.part === "flame") p = flame(fr, !!o.dizzy, o.turn || 0);
  else if (it.part === "pick") { // a haft, and an iron head across its far end
    p = recolour(stone({ len: 24, seed: 131, shape: [[-4, 1.6], [24, 1.6], [26, 1]], marks: [] }, it.ang), LEATHER);
    const a = ((it.ang + 90) * Math.PI) / 180, h = (it.ang * Math.PI) / 180, R = p.px;
    for (const big of [1, 0]) for (let i = -11; i <= 11; i++) { const bend = -(i * i) / 34, x = R + Math.cos(h) * (22 + bend) + Math.cos(a) * i, y = R + Math.sin(h) * (22 + bend) + Math.sin(a) * i, w = Math.abs(i) > 8 ? 1 : 2; box(p, Math.round(x) - big, Math.round(y) - big, w + big * 2, w + big * 2, big ? LINE : i < 0 ? IRON[4] : IRON[3]); }
  } else if (it.part === "cap") { p = recolour(lump([[7, 12], [5, 16], [4, 18], [4, 18], [3, 20], [3, 20], [0, 26], [1, 24]], { seed: 137, joint: 14 }), LEATHER); box(p, 12, 5, 6, 4, LINE); box(p, 13, 6, 4, 2, "#f9c22b"); }
  else { p = recolour(lump([[2, 7], [1, 10], [0, 12], [0, 12], [0, 12], [1, 11], [2, 9], [1, 10], [1, 10]], { seed: 139, joint: 7 }), LEATHER); box(p, it.flip ? 0 : 12, 5, 3, 4, LINE); box(p, it.flip ? 1 : 11, 6, 3, 2, "#e6904e"); }
  MADE.set(key, p);
  return p;
}

function fx(ctx, z, k, left, calm) {
  const R = Math.round;
  if (z.move === "bluecap_tub") { // the tub itself, all the way down the line, then dust
    const run = 0.24, t = left > 0 ? 0 : Math.min(1, (k * 0.5) / run);
    if (left > 0.5) return;
    const d = left > 0 ? 14 - left * 12 : 14 + (z.len - 18) * t, x = R(z.x + z.dx * d), y = R(z.y + 4 + z.dy * d);
    if (k < 1) { ctx.globalAlpha = t >= 1 ? 1 - k : 1; for (const [dx, dy, w, h, c] of [[-13, -15, 26, 14, LINE], [-12, -14, 24, 11, "#625565"], [-12, -14, 24, 3, "#7f708a"], [-10, -18, 20, 5, LINE], [-9, -17, 18, 3, "#2e222f"], [-9, -3, 6, 6, LINE], [4, -3, 6, 6, LINE], [-8, -2, 3, 3, "#9babb2"], [5, -2, 3, 3, "#9babb2"]]) { ctx.fillStyle = c; ctx.fillRect(x + dx, y + dy, w, h); } if (left <= 0 && !calm) for (let i = 0; i < 9; i++) { ctx.fillStyle = "#ab947a"; const q = d - i * 9; if (q > 0) ctx.fillRect(R(z.x + z.dx * q + ((i * 5) % 9) - 4), R(z.y + 7 + z.dy * q - i), 3, 2); } ctx.globalAlpha = 1; }
    return;
  }
  if (z.move === "bluecap_picks" ? left > 0.35 : left > 0.25) return;
  if (k >= 1) return;
  const y0 = left > 0 ? left * 230 : 0; ctx.globalAlpha = left > 0 ? 1 : 1 - k;
  if (z.move === "bluecap_picks") { const a = (left > 0 ? left : 0) * 20; for (let i = -9; i <= 9; i++) { ctx.fillStyle = Math.abs(i) > 6 ? "#9babb2" : "#7f708a"; ctx.fillRect(R(z.x + Math.cos(a) * i) - 1, R(z.y + 2 - y0 + Math.sin(a) * i * 0.8) - 1, 3, 3); ctx.fillStyle = "#cd683d"; if (i > 0) ctx.fillRect(R(z.x - Math.sin(a) * i * 1.5), R(z.y + 2 - y0 + Math.cos(a) * i * 1.3), 2, 2); } }
  else for (const [dx, dy, w] of [[-7, 0, 8], [3, 3, 9], [-1, -7, 6]]) { const s = left > 0 ? 0 : k * 9; ctx.fillStyle = LINE; ctx.fillRect(R(z.x + dx * (1 + s * 0.1)) - 1, R(z.y + dy - y0) - 1, w + 2, w + 1); ctx.fillStyle = "#3e3546"; ctx.fillRect(R(z.x + dx * (1 + s * 0.1)), R(z.y + dy - y0), w, w - 1); ctx.fillStyle = "#7f708a"; ctx.fillRect(R(z.x + dx * (1 + s * 0.1)), R(z.y + dy - y0), w - 2, 2); }
  ctx.globalAlpha = 1;
}
/** Between two lamps: a blue streak along the ground, so the eye can follow it. */
function hidden(ctx, S, calm) {
  if (!S.from || !S.to) return;
  const n = calm ? 1 : 9;
  for (let i = 0; i < n; i++) { const k = Math.max(0, Math.min(1, S.k - i * 0.045)), x = S.from.x + (S.to.x - S.from.x) * k, y = S.from.y + (S.to.y - S.from.y) * k - 16 - Math.sin(Math.PI * k) * 22, r = Math.max(1, 6 - Math.floor(i * 0.6)); ctx.globalAlpha = 1 - i / 10; ctx.fillStyle = i < 2 ? "#ffffff" : i < 5 ? "#8fd3ff" : "#4d9be6"; ctx.fillRect(Math.round(x) - (r >> 1), Math.round(y) - (r >> 1), r, r); }
  ctx.globalAlpha = 1;
}
/** A miner's lamp on its hook: yellow, blue when the flame is in it, dark once it is put out. */
function lamp(ctx, t) {
  const x = Math.round(t.x), y = Math.round(t.y), c = !t.lit ? ["#313638", "#374e4a"] : t.blue ? ["#4d9be6", "#ffffff"] : ["#fb6b1d", "#fbff86"];
  if (t.lit) { ctx.fillStyle = t.blue ? "rgba(77, 155, 230, .16)" : "rgba(249, 194, 43, .12)"; for (const r of [26, 16]) { ctx.beginPath(); ctx.ellipse(x, y + 1, r, r * 0.45, 0, 0, Math.PI * 2); ctx.fill(); } }
  ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.fillRect(x - 7, y, 15, 3);
  ctx.fillStyle = LINE; ctx.fillRect(x - 6, y - 17, 13, 19); ctx.fillRect(x - 4, y - 20, 9, 3); ctx.fillRect(x - 1, y - 25, 3, 5);
  ctx.fillStyle = "#7f708a"; ctx.fillRect(x - 5, y - 2, 11, 3); ctx.fillRect(x - 5, y - 16, 11, 2); ctx.fillStyle = "#9babb2"; ctx.fillRect(x - 3, y - 19, 7, 2); ctx.fillRect(x, y - 24, 1, 4);
  ctx.fillStyle = c[0]; ctx.fillRect(x - 4, y - 13, 9, 10); ctx.fillStyle = c[1]; ctx.fillRect(x - 1, y - 11, 3, 7);
  ctx.fillStyle = LINE; ctx.fillRect(x - 3, y - 13, 1, 10); ctx.fillRect(x + 3, y - 13, 1, 10);
}
/** Its sign: a few old coins in a neat row, one pushed aside. */
function wages(ctx, t) { const x = Math.round(t.x), y = Math.round(t.y); for (let i = 0; i < 4; i++) { const cx = x - 11 + i * 7 + (t.look && i === 3 ? 4 : 0), cy = y - 3 + (t.look && i === 3 ? 4 : 0); ctx.fillStyle = LINE; ctx.fillRect(cx - 3, cy - 2, 6, 5); ctx.fillStyle = "#f79617"; ctx.fillRect(cx - 2, cy - 1, 4, 3); ctx.fillStyle = "#fbff86"; ctx.fillRect(cx - 2, cy - 1, 2, 1); } }

export default { id: "bluecap", def: BLUECAP_RIG, pic: bluecapPicture, tall: 58, light: "77, 155, 230", pose: { bluecap_tub: "push", bluecap_picks: "throw", bluecap_fall: "knock" }, fx, hidden, things: { wages: { layer: "things", draw: wages }, miner_lamp: { layer: "things", draw: lamp } } };
