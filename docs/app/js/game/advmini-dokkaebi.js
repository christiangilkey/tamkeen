// The Dokkaebi's body (prototype "adv_minibosses") on the shared parts-and-joints system (bossrig.js), with STAND-IN
// parts painted by code until the art chat's are in (adventure-big-art-brief.md, M3). No screen code but what is given
// a canvas to draw on. Its fight is in advmini2.js.
//
// A broad, bandy-legged wrestler. It has a front and a back: `side` is where its RIGHT side is on the screen (-1 left,
// as it faces you; 1 right, its back turned). That side's leg is thin and bandaged; the club is in the other hand.
import { stone, picture, put, box, recolour, goRing, ROCK, LINE } from "./advboss-paint.js";
import { lump } from "./advfoes2-golem.js";

/** Its skin is the grey of an old roof tile, where its face comes from; its clothes a farmer's plain white ones. */
const SKIN = ["#313638", "#374e4a", "#547e64", "#7f708a", "#9babb2", "#c7dcd0"], CLOTH = ["#625565", "#7f708a", "#9babb2", "#c7dcd0", "#ffffff", "#ffffff"], WOOD = ["#4c3e24", "#4c3e24", "#6e2727", "#9e4539", "#cd683d", "#e6904e"], BAND = ["#6e2727", "#9e4539", "#cd683d", "#e6904e", "#fbb954", "#fbb954"];
const arm = (side) => ({ side, back: false, pair: side < 0 ? "a" : "b", block: "body", hip: [side * 15, 21], home: [side * 21, 4], upper: "arm", lower: "forearm", foot: "hand", l1: 12, l2: 12, ankle: 2 });
const leg = (side) => ({ side, back: true, pair: side < 0 ? "b" : "a", block: "body", hip: [side * 8, 3], home: [side * 11, 1], upper: "leg", lower: "shin", foot: "shoe", l1: 8, l2: 8, ankle: 2 });
const sw = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Both hands where they are wanted, and the club in the strong one. `S`: the strong hand's side. */
function hold(rig, S, strong, weak, ang, more = {}) {
  const at = (p) => [rig.x + p[0], rig.y + p[1], p[2]], [s, w] = S > 0 ? ["r", "l"] : ["l", "r"];
  return { feet: { [s]: at(strong), [w]: at(weak) }, free: { club: { to: at([strong[0], strong[1] + 0.5, strong[2] + 3]), ang, rate: more.rate ? more.rate * 1.2 : 16 } }, footRate: more.rate || 14, ...more };
}
const strongOf = (inp) => -(inp.side || -1);
export const DOKKAEBI_RIG = {
  id: "dokkaebi",
  stack: [{ id: "body", part: "body", h: 27, lag: 0.02, sway: 1.4 }, { id: "head", part: "head", h: 22, lag: 0.04, sway: 1.6 }],
  limbs: { ll: leg(-1), lr: leg(1), l: arm(-1), r: arm(1) },
  free: { club: { part: "club", home: [22, 4, 16], rate: 16 } },
  lift: 13, stride: 9, swing: 0.16, step: 6, pace: 0.42, leap: 80,
  poses: {
    stand: (rig, inp) => { const S = strongOf(inp), b = inp.calm ? 0 : Math.sin(rig.clock * 4) * 1.5; return hold(rig, S, [S * 23, 3, 17 + b], [-S * 20, 4, 15 - b], S > 0 ? -60 : -120); },
    /** Squatting over its bowl: a hand to its mouth and down again. */
    rest: (rig, inp) => { const S = strongOf(inp), k = inp.calm ? 0.5 : Math.max(0, Math.sin(rig.clock * 2.6)); return hold(rig, S, [S * 22, 5, 5], [-S * (17 - 9 * k), 7, 6 + 27 * k], S > 0 ? -12 : -168, { lift: 6, rate: 8 }); },
    /** The turn: a hop round on its good leg. */
    turn: (rig, inp) => { const S = strongOf(inp), up = Math.sin(Math.PI * Math.min(1, inp.t || 0)); return hold(rig, S, [S * 19, 2, 24], [-S * 19, 2, 24], -90, { lift: 13 + 9 * up, rate: 16 }); },
    slam: (rig, inp) => {
      const S = strongOf(inp), { t = 0, at = 0.8, target } = inp, up = t < at, dx = target ? Math.max(-30, Math.min(30, target.x - rig.x)) : S * 14, dy = target ? Math.max(-14, Math.min(24, target.y - rig.y)) : 12;
      return up ? hold(rig, S, [S * 13, -1, 34 + 24 * sw(t, 0, at * 0.6)], [S * 5, 1, 32 + 22 * sw(t, 0, at * 0.6)], S > 0 ? -115 : -65, { lift: 16, lean: [-dx * 0.18, -1], rate: 10 })
        : hold(rig, S, [dx * 0.75, dy * 0.8, 7], [dx * 0.55, dy * 0.6, 10], Math.atan2(dy + 6, dx) * 57.3, { lift: 7, lean: [dx * 0.25, 2], rate: 30 });
    },
    /** The club's foot knocked on the ground: the stones jump. */
    stones: (rig, inp) => { const S = strongOf(inp), { t = 0, at = 1 } = inp, up = t < at, b = up ? Math.abs(Math.sin(t * 9)) * 9 : 0; return hold(rig, S, [S * 17, 8, 21 + b + (up ? 14 * sw(t, at * 0.6, at * 0.95) : 0)], [-S * 22, 0, up ? 40 : 18], 90, { lift: up ? 15 : 8, rate: up ? 12 : 30 }); },
    /** Both arms closing on where you were. */
    grab: (rig, inp) => { const S = strongOf(inp), shut = (inp.t || 0) >= (inp.at || 0.8); return hold(rig, S, shut ? [S * 6, 14, 14] : [S * 30, 6, 26], shut ? [-S * 6, 14, 12] : [-S * 30, 6, 26], S > 0 ? -30 : -150, { lift: shut ? 7 : 12, rate: shut ? 32 : 12 }); },
    /** Tumbled over its own bad leg. */
    down: (rig, inp) => { const S = strongOf(inp), k = inp.calm ? 0 : Math.sin(rig.clock * 9) * 3; return hold(rig, S, [S * 30, 9, 2], [-S * 24, 7, 7 + k], S > 0 ? 15 : 165, { lift: 2, lean: [-S * 7, 0], blocks: { head: [-S * 13, -9 + k * 0.3] }, rate: 14 }); },
    /** Beaten: it laughs, slaps its belly and goes. */
    fall: (rig, inp) => { const S = strongOf(inp), k = Math.abs(Math.sin(rig.clock * 8)); return hold(rig, S, [S * 24, 3, 34], [-S * (8 + 9 * k), 9, 17], -90, { lift: 13, blocks: { head: [0, 1.5 * k] }, rate: 12 }); },
  },
};
export const DOKKAEBI_POSE = { dokkaebi_slam: "slam", dokkaebi_stones: "stones", dokkaebi_grab: "grab" };

const LIMB = {
  arm: { len: 12, seed: 31, shape: [[-5, 4], [-1, 6], [5, 6], [12, 5], [15, 3]], bands: [9], marks: [] },
  forearm: { len: 12, seed: 33, shape: [[-4, 4], [2, 5], [8, 5], [13, 4], [15, 2]], marks: [] },
  leg: { len: 8, seed: 35, shape: [[-4, 4], [0, 6], [5, 6], [9, 5], [11, 3]], marks: [] },
  shin: { len: 8, seed: 37, shape: [[-3, 4], [2, 5], [8, 4], [10, 2]], bands: [2, 6], marks: [] },
};
const thin = (s) => ({ ...s, shape: s.shape.map(([u, v]) => [u, Math.max(2, v * 0.55)]), bands: [1, 4, 7] });
/** Hair standing up all round, and a topknot tied with a red cord. */
function hairUp(p, X) { for (let i = -11; i <= 11; i++) box(p, X + i, 7 - ((i * 5 + 44) % 4) + Math.max(0, Math.abs(i) - 7), 1, 4, i % 3 ? "#2e222f" : "#45293f"); box(p, X - 2, 0, 5, 5, "#2e222f"); box(p, X - 3, 1, 7, 2, "#45293f"); box(p, X - 2, 4, 5, 1, "#e83b3b"); }
/** The face of an old roof tile: bulging brows, round eyes, a wide laughing mouth. No horns. */
function face(p, o) {
  const X = 15, look = (o.turn || 0) * 2;
  for (let i = -14; i <= 14; i++) { const d = Math.abs(i); box(p, X + i, 8 + (d > 9 ? d - 9 : 0), 1, d > 10 ? 15 : 2 + ((i * 7) & 1), i % 3 ? "#2e222f" : "#45293f"); } // (wild hair, down both cheeks)
  hairUp(p, X); box(p, X - 3, 23, 7, 1, "#ffffff");
  for (const s of [-1, 1]) {
    box(p, X + s * 6 - 4, 9, 9, 2, SKIN[5]); put(p, X + s * 10, 8, SKIN[5]); put(p, X + s * 11, 7, SKIN[5]); box(p, X + s * 6 - 4, 11, 9, 1, SKIN[0]);
    box(p, X + s * 6 - 3, 12, 6, 4, LINE); box(p, X + s * 6 - 2, 12, 4, 3, "#f9c22b"); box(p, X + s * 6 - 1 + look, 13, 2, 2, LINE);
  }
  box(p, X - 3, 14, 7, 3, SKIN[5]); box(p, X - 3, 17, 7, 1, SKIN[0]);
  const open = o.laugh ? 6 : 4;
  box(p, X - 8, 18, 17, open, LINE); box(p, X - 7, 18, 15, 1, "#ffffff"); for (const s of [-1, 1]) box(p, X + s * 6 - (s > 0 ? 1 : 0), 17, 2, 4, "#ffffff"); if (open > 4) box(p, X - 5, 21, 11, 2, "#ae2334"); // (two broad tusks in a grin)
}
const HEAD = [[13, 5], [13, 5], [13, 5], [13, 5], [10, 11], [6, 19], [4, 23], [3, 25], [2, 27], [2, 27], [1, 29], [1, 29], [1, 29], [1, 29], [1, 29], [1, 29], [2, 27], [2, 27], [2, 27], [2, 27], [2, 27], [2, 27], [3, 25], [3, 25], [4, 23], [5, 21], [7, 17], [9, 13]];
const BODY = [[9, 21], [6, 27], [4, 31], [3, 33], [2, 35], [2, 35], [2, 35], [1, 37], [1, 37], [1, 37], [1, 37], [1, 37], [1, 37], [1, 37], [2, 35], [2, 35], [2, 35], [2, 35], [2, 35], [3, 33], [3, 33], [3, 33], [4, 31], [4, 31], [5, 29], [6, 27], [7, 25], [9, 21]];
const MADE = new Map();
/** The picture for one item of solveRig. `o`: { turn, side, laugh }. */
export function dokkaebiPicture(it, o = {}) {
  const side = o.side || -1, back = side > 0, limb = LIMB[it.part], own = it.limb ? (it.flip ? -1 : 1) : 0, bad = !!limb && own === side && (it.part === "leg" || it.part === "shin");
  const key = limb ? `${it.part}|${it.ang}|${it.flip}|${bad}` : it.part === "club" ? `club|${it.ang}` : `${it.part}|${back}|${o.turn || 0}|${o.laugh ? 1 : 0}|${own === side}`;
  let p = MADE.get(key);
  if (p) return p;
  if (limb) p = recolour(stone(bad ? thin(limb) : limb, it.ang, "whole", { flip: it.flip }), bad ? BAND : it.part === "leg" || it.part === "shin" ? CLOTH : SKIN);
  else if (it.part === "club") p = recolour(stone({ len: 30, seed: 41, shape: [[-6, 2], [6, 2], [12, 4], [20, 6], [29, 7], [33, 5], [35, 2]], bands: [14], marks: [[18, -3, "cut", 1], [23, 2, "cut", 1], [27, -2, "cut", 1]] }, it.ang), WOOD);
  else if (it.part === "head") p = recolour(lump(HEAD, { seed: 43, joint: 16 }), SKIN);
  else if (it.part === "body") p = recolour(lump(BODY, { seed: 47, joint: 20 }), CLOTH);
  else p = recolour(lump(it.part === "hand" ? [[2, 7], [0, 11], [0, 11], [0, 11], [0, 11], [1, 9], [2, 7]] : [[2, 8], [0, 13], [0, 13], [0, 13]], { seed: 53, joint: it.part === "hand" ? 6 : 7 }), it.part === "hand" ? SKIN : own === side ? BAND : WOOD);
  if (it.part === "hand") p.py -= 4;
  if (it.part === "head") { if (back) { for (let i = 0; i < 27; i++) { const n = 14 + ((i * 5) % 6); box(p, 2 + i, 7 + Math.max(0, Math.abs(i - 13) - 9), 1, n, i % 3 ? "#2e222f" : "#45293f"); } hairUp(p, 15); } else face(p, o); }
  if (it.part === "body") {
    box(p, 4, 19, 33, 4, "#ae2334"); box(p, 4, 19, 33, 1, "#e83b3b"); box(p, back ? 26 : 10, 22, 4, 6, "#ae2334"); // (the wrestler's sash)
    if (!back) { for (let j = 0; j < 9; j++) { put(p, 20 - 9 + j, 2 + j, CLOTH[0]); put(p, 20 + 9 - j, 2 + j, CLOTH[0]); } box(p, 24, 11, 7, 5, CLOTH[1]); box(p, 25, 12, 5, 3, "#ab947a"); }
  }
  MADE.set(key, p);
  return p;
}

/** Its attacks' landings (stand-ins): earth broken by the club; stones jumping up out of the ground; a hug that shuts on air. */
export function dokkaebiFx(ctx, z, k, left) {
  const R = Math.round;
  if (z.move === "dokkaebi_stones") {
    if (left > 0 && left < 0.3) { ctx.fillStyle = "#4c3e24"; for (let i = 0; i < 5; i++) ctx.fillRect(R(z.x - 8 + i * 4), R(z.y + 3 - (i % 2) * 2), 3, 1); return; }
    if (left > 0 || k >= 1) return;
    const up = Math.sin(Math.PI * Math.min(1, k * 1.15)) * 26;
    for (const [dx, h, w] of [[-7, 0.7, 7], [2, 1, 9], [9, 0.55, 6]]) { const y = z.y + 5 - up * h; ctx.fillStyle = LINE; ctx.fillRect(R(z.x + dx - w / 2) - 1, R(y - w) - 1, w + 2, w + 2); ctx.fillStyle = "#7f708a"; ctx.fillRect(R(z.x + dx - w / 2), R(y - w), w, w); ctx.fillStyle = "#9babb2"; ctx.fillRect(R(z.x + dx - w / 2), R(y - w), w - 2, 2); }
    return;
  }
  if (left > 0 || k >= 1) return;
  ctx.globalAlpha = 1 - k;
  if (z.move === "dokkaebi_slam") {
    ctx.fillStyle = LINE;
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + z.id; let x = z.x, y = z.y + 4; for (let s = 0; s < z.r; s += 3) { const w = a + Math.sin(s * 0.8 + i) * 0.6; x += Math.cos(w) * 3; y += Math.sin(w) * 2; ctx.fillRect(R(x), R(y), 2, 1); } }
    ctx.fillStyle = "#91db69"; for (let i = 0; i < 8; i++) ctx.fillRect(R(z.x + Math.cos(i * 0.8) * z.r * (0.4 + k)), R(z.y + Math.sin(i * 0.8) * z.r * 0.5 - Math.sin(Math.PI * k) * 20), 2, 2); // (leaves thrown up)
  } else { ctx.fillStyle = "#ffffff"; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) ctx.fillRect(R(z.x + s * (4 + 16 * k)), R(z.y - 8 + i * 3), 1, 2); }
  ctx.globalAlpha = 1;
}
/** With its hat on: only its prints, one deep, one light, coming at you; dust round the newest of each row, the one to
 * tread on. (A pale edge two px wide round a dark hollow: it has to show on grass, mud and water, and at night.) */
export function hatPrints(ctx, show, time, calm = false, art = null) { // (`art(newest)`: the drawn prints, 28 x 20 each, toes to the right: the bare foot, the bandaged one)
  const R = Math.round, before = {};
  for (const p of show.prints || []) {
    const from = before[p.row], way = !from ? null : Math.abs(p.x - from.x) >= Math.abs(p.y - from.y) ? (p.x < from.x ? 2 : 0) : p.y < from.y ? 3 : 1; before[p.row] = { x: p.x, y: p.y, way: way ?? (from && from.way) ?? 0 };
    const age = time - p.at; if (age > 1.8 && !p.last) continue;
    const x = R(p.x), y = R(p.y), w = p.limp ? 8 : 14, h = p.limp ? 5 : 8, l = x - (w >> 1), t = y - (h >> 1);
    ctx.globalAlpha = p.last ? 1 : Math.max(0.25, Math.min(1, 1.9 - age));
    const img = art && art(p.last);
    if (img) { ctx.save(); ctx.translate(x, y); ctx.rotate((before[p.row].way * Math.PI) / 2); ctx.translate(0, p.left ? -5 : 5); ctx.drawImage(img, p.limp ? 28 : 0, 0, 28, 20, -14, -10, 28, 20); ctx.restore(); } else {
    ctx.fillStyle = LINE; ctx.fillRect(l - 3, t - 1, w + 6, h + 2); ctx.fillRect(l - 1, t - 3, w + 2, h + 6);
    ctx.fillStyle = p.last ? "#ffffff" : "#fbff86"; ctx.fillRect(l - 2, t, w + 4, h); ctx.fillRect(l, t - 2, w, h + 4);
    ctx.fillStyle = "#2e222f"; ctx.fillRect(l, t, w, h); }
    if (!p.last) continue;
    for (let i = 0; i < 6; i++) { const k = calm ? 0.5 : (time * 1.5 + i / 6) % 1, g = i * 1.047 + 0.4, d = w * 0.7 + 5 + k * 7, s = k < 0.35 ? 4 : k < 0.7 ? 3 : 2; ctx.globalAlpha = 1 - k * 0.8; ctx.fillStyle = "#c7dcd0"; ctx.fillRect(R(x + Math.cos(g) * d - s / 2), R(y + Math.sin(g) * d * 0.55 - k * 8 - s / 2), s, s); } // (a puff)
  }
  ctx.globalAlpha = 1;
}
/** One of its hats (STAND-IN: a plain dark cap; its picture is the art chat's), `n` 0 the biggest: rolling off it, then lying there with a ring round it to walk into. */
export function magicHat(ctx, t, time, now, calm) {
  const R = Math.round, k = t.from ? Math.max(0, Math.min(1, (time - t.from.at) / 0.4)) : 1, x = R(t.from ? t.from.x + (t.x - t.from.x) * k : t.x), y = R(t.from ? t.from.y + (t.y - t.from.y) * k : t.y), up = R(Math.sin(Math.PI * k) * 24);
  if (k >= 1) goRing(ctx, x, y, now, calm);
  hatShape(ctx, x, y - up - (k >= 1 && !calm ? R(Math.abs(Math.sin(now / 240)) * 3) : 0), t.n);
}
export function hatShape(ctx, x, y, n = 0) {
  const w = [18, 14, 10][Math.min(2, n | 0)], h = [11, 9, 7][Math.min(2, n | 0)], l = x - (w >> 1);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(l - 1, y - h - 1, w + 2, h + 2); ctx.fillStyle = LINE; ctx.fillRect(l, y - h, w, h);
  ctx.fillStyle = "#694f62"; ctx.fillRect(l + 1, y - h + 1, w - 2, 2); ctx.fillStyle = "#ae2334"; ctx.fillRect(l + 1, y - 3, w - 2, 2);
}
/** Its sign: a bowl of buckwheat jelly set down on the grass. `look` 0: full, 1: a bite gone, 2: licked clean. */
export function jellyBowl(ctx, t, steam) {
  const x = Math.round(t.x), y = Math.round(t.y);
  ctx.fillStyle = "rgba(20, 10, 38, .35)"; ctx.fillRect(x - 7, y + 1, 15, 3);
  ctx.fillStyle = LINE; ctx.fillRect(x - 7, y - 5, 15, 6); ctx.fillRect(x - 5, y + 1, 11, 1);
  ctx.fillStyle = "#9e4539"; ctx.fillRect(x - 6, y - 3, 13, 3); ctx.fillStyle = "#cd683d"; ctx.fillRect(x - 6, y - 4, 13, 1); ctx.fillRect(x - 5, y - 3, 3, 2);
  if (t.look !== 2) { ctx.fillStyle = LINE; ctx.fillRect(x - 5, y - 8, t.look ? 7 : 11, 4); ctx.fillStyle = "#ab947a"; ctx.fillRect(x - 4, y - 7, t.look ? 5 : 9, 3); ctx.fillStyle = "#fdcbb0"; ctx.fillRect(x - 4, y - 7, t.look ? 5 : 9, 1); }
  if (steam >= 0 && t.look !== 2) { ctx.fillStyle = "rgba(255, 255, 255, .5)"; ctx.fillRect(x - 1 + (steam % 2), y - 11 - (steam % 4), 1, 2); }
}
