// STAND-IN pictures for a jointed boss's parts and for the red rock golems (prototypes adv_bosses_new, adv_foes_new),
// painted by code, pixel by pixel, until the art chat's drawings are in (the art brief: adventure-big-art-brief.md,
// "Foes and bosses"). No screen code: a picture here is { w, h, px, py, data } with `data` RGBA bytes and (px, py) the
// pixel that goes on the joint. A turning part is painted fresh at each angle (never turned as a picture), lit from the
// top left each time, as an artist would draw it at that angle.
//
//   stone(spec, angleDeg, state) -> picture         a limb piece: `spec.shape` its half widths along its length
//   block(spec, state, opts) -> picture             a block seen from three quarters above: a top face and a front face

/** Red canyon rock on Resurrect 64, darkest first; the outline; the fog's violet in the seams and eyes. */
export const ROCK = ["#6e2727", "#7a3045", "#9e4539", "#cd683d", "#e6904e", "#fbb954"];
/** The temple's paler, yellower stone, step for step (adventure-canyon-art-brief.md): it stands out from the red ground. */
export const TEMPLE = ["#45293f", "#966c6c", "#ab947a", "#fdcbb0", "#fdcbb0", "#ffffff"];
export const LINE = "#2e222f";
export const FOG = ["#6b3e75", "#905ea9", "#a884f3", "#eaaded"];
const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const CACHE = new Map();
const col = (hex) => CACHE.get(hex) || (CACHE.set(hex, rgb(hex)), CACHE.get(hex));
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export function picture(w, h, px = 0, py = 0) { return { w, h, px, py, data: new Uint8ClampedArray(w * h * 4) }; }
export const put = (p, x, y, hex, a = 255) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= p.w || y >= p.h) return; const i = (y * p.w + x) * 4, c = col(hex); p.data[i] = c[0]; p.data[i + 1] = c[1]; p.data[i + 2] = c[2]; p.data[i + 3] = a; };
/** A finished picture's red rock turned to temple stone (in place). */
export const temple = (p) => recolour(p, TEMPLE);
/** The same with any six colours, darkest first: hide, cloth, wood. */
export function recolour(p, ramp) {
  const to = new Map(ROCK.map((h, i) => [col(h).join(), col(ramp[i])])), d = p.data;
  for (let i = 0; i < d.length; i += 4) { const c = d[i + 3] && to.get(`${d[i]},${d[i + 1]},${d[i + 2]}`); if (c) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } }
  return p;
}
const solid = (p, x, y) => x >= 0 && y >= 0 && x < p.w && y < p.h && p.data[(y * p.w + x) * 4 + 3] > 0;

/** Paint a mask with rock: lit on its upper-left rim, dark on its lower-right, flecked, then one outline outside. */
function rock(p, inside, { base = 2, seed = 0, tone = 0, extra = null } = {}) {
  const at = (x, y) => inside(x, y);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    if (!at(x, y)) continue;
    let k = base + tone;
    if (!at(x - 1, y - 1) || !at(x, y - 1)) k += 2; else if (!at(x - 2, y - 2) || !at(x - 1, y)) k += 1;
    else if (!at(x + 1, y + 1) || !at(x, y + 1)) k -= 2; else if (!at(x + 2, y + 2) || !at(x + 1, y)) k -= 1;
    const r = hash(x, y, seed);
    if (r < 0.16) k -= 1; else if (r > 0.86) k += 1;
    const e = extra ? extra(x, y, k) : null;
    put(p, x, y, e || ROCK[Math.max(0, Math.min(ROCK.length - 1, k))]);
  }
  outline(p);
}
/** One dark pixel all round the outside, corners left open (no doubled pixels where the line steps). */
export function outline(p, hex = LINE) {
  const add = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!solid(p, x, y) && (solid(p, x - 1, y) || solid(p, x + 1, y) || solid(p, x, y - 1) || solid(p, x, y + 1))) add.push([x, y]);
  for (const [x, y] of add) put(p, x, y, hex);
}

/** The half width of a shape `[[u, half], ...]` at `u` along it, or -1 past its ends. */
function halfAt(shape, u) {
  if (u < shape[0][0] || u > shape[shape.length - 1][0]) return -1;
  for (let i = 1; i < shape.length; i++) if (u <= shape[i][0]) { const [u0, a] = shape[i - 1], [u1, b] = shape[i]; return a + (b - a) * ((u - u0) / Math.max(0.001, u1 - u0)); }
  return -1;
}
/**
 * A limb piece at `ang` degrees (0: it points right from its joint, 90: down). spec: { len, shape, marks, seed }.
 * `shape` runs from behind the joint (u < 0) to its far end. marks: [[u, v, "cut"|"lit"], ...] carved in its own frame.
 * state: "whole", "cracked", "loose" (the cracks open and the fog shows through).
 */
export function stone(spec, ang = 0, state = "whole", { flip = false, tone = 0 } = {}) {
  const R = Math.ceil(Math.max(...spec.shape.map(([u, v]) => Math.hypot(u, v)))) + 3, p = picture(R * 2 + 1, R * 2 + 1, R, R);
  const a = (ang * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), m = flip ? -1 : 1;
  const uv = (x, y) => { const dx = x - R, dy = y - R; return [dx * c + dy * s, (-dx * s + dy * c) * m]; };
  const inside = (x, y) => {
    const [u, v] = uv(x, y), h = halfAt(spec.shape, u);
    if (h < 0) return false;
    const chip = hash(Math.round(u / 3), v < 0 ? 1 : 2, spec.seed || 0); // (an edge knocked about: a pixel off here and there)
    return Math.abs(v) <= h - (chip > 0.78 ? 1 : 0);
  };
  const crack = (u, v) => { // a zigzag across the piece's middle, wider when it is loose
    const mid = spec.len * 0.52 + 3 * Math.sin(v * 0.9) + (Math.round(v) % 4 === 0 ? 2 : 0), d = Math.abs(u - mid), side = Math.abs(v - 1.5 - Math.sin(u * 0.7) * 1.5);
    if (state === "cracked") return d < 0.8 || (side < 0.6 && u < mid && u > mid - 9);
    if (state === "loose") return d < 1.7 || (side < 0.9 && u > mid - 12 && u < mid + 10);
    return false;
  };
  rock(p, inside, { seed: spec.seed || 0, tone, extra(x, y, k) {
    const [u, v] = uv(x, y);
    if (crack(u, v)) return state === "loose" ? FOG[2] : LINE;
    for (const [mu, mv, kind, len = 0] of spec.marks || []) if (Math.abs(v - mv) < 0.6 && u >= mu && u <= mu + len) return ROCK[kind === "lit" ? Math.min(5, k + 1) : 0];
    for (const j of spec.bands || []) if (Math.abs(u - j) < 0.6) return ROCK[Math.max(0, k - 2)];
    return null;
  } });
  return p;
}
/**
 * A block from three quarters above: its top face (`top` px tall, lit) over its front face, `steps` its stepped upper
 * edge ([[inset, height], ...], from the top). `draw(p, X, Y, state)` carves its face. The picture's joint is the
 * middle of its underside.
 */
export function block(spec, state = "whole", opts = {}) {
  const { w, h, top = 5, seed = 0, steps = [[0, h]], draw = null } = spec;
  const W = w + 4, H = h + 4, p = picture(W, H, W >> 1, H - 3), x0 = 2, y0 = 2;
  const insetAt = (yy) => { let y = 0; for (const [ins, hh] of steps) { if (yy < y + hh) return [ins, yy - y]; y += hh; } return [steps[steps.length - 1][0], h]; };
  const inside = (x, y) => {
    const yy = y - y0;
    if (yy < 0 || yy >= h) return false;
    const [ins] = insetAt(yy), l = x0 + ins, r = x0 + w - 1 - ins;
    if (x < l || x > r) return false;
    const corner = (yy === 0 || yy === h - 1) && (x === l || x === r);
    return !corner && !(hash(x === l || x === r ? 1 : 0, Math.round(yy / 3), seed + (x === l ? 1 : 2)) > 0.8 && (x === l || x === r));
  };
  rock(p, inside, { seed, extra(x, y, k) {
    const [, into] = insetAt(y - y0);
    if (into < top) return ROCK[Math.max(3, Math.min(5, k + 1))]; // (a ledge's top face, in the light)
    if (into === top) return ROCK[1]; // (the shade under its lip)
    return null;
  } });
  if (draw) draw(p, x0, y0, state, opts);
  return p;
}
/** A short carved stroke: dark, with its lower-right lip lit. */
export function carve(p, x, y, dx, dy, n, lit = true) {
  for (let i = 0; i < n; i++) { const X = Math.round(x + dx * i), Y = Math.round(y + dy * i); put(p, X, Y, ROCK[0]); if (lit && solid(p, X + (dy ? 1 : 0), Y + (dx ? 1 : 0))) put(p, X + (dy ? 1 : 0), Y + (dx ? 1 : 0), ROCK[4]); }
}
export const box = (p, x, y, w, h, hex) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(p, x + i, y + j, hex); };
/** One picture over another (no blending: a pixel is there or not), its joint at (x, y); `flip` left to right. */
export function stamp(to, pic, x, y, { flip = false, alpha = 1 } = {}) {
  for (let j = 0; j < pic.h; j++) for (let i = 0; i < pic.w; i++) {
    const s = (j * pic.w + (flip ? pic.w - 1 - i : i)) * 4;
    if (!pic.data[s + 3]) continue;
    const X = x + i - (flip ? pic.w - 1 - pic.px : pic.px), Y = y + j - pic.py;
    if (X < 0 || Y < 0 || X >= to.w || Y >= to.h) continue;
    const d = (Y * to.w + X) * 4, a = (pic.data[s + 3] / 255) * alpha;
    for (let k = 0; k < 3; k++) to.data[d + k] = Math.round(to.data[d + k] * (1 - a) + pic.data[s + k] * a);
    to.data[d + 3] = Math.max(to.data[d + 3], Math.round(255 * a));
  }
}
/** "Walk into this": a bright broken ring on the ground round (x, y), and an arrow bobbing over it (a boss's hat, a fish to kick). */
export function goRing(ctx, x, y, now, calm, { r = 16, up = 24 } = {}) {
  const R = Math.round, turn = calm ? 0 : now / 700, b = calm ? 0 : R(Math.abs(Math.sin(now / 220)) * 4);
  for (let i = 0; i < 24; i++) if (i % 6 < 4) { const a = (i / 24) * Math.PI * 2 + turn, px = R(x + Math.cos(a) * r), py = R(y + Math.sin(a) * r * 0.62); ctx.fillStyle = LINE; ctx.fillRect(px - 2, py - 2, 6, 5); ctx.fillStyle = i % 6 === 1 ? "#ffffff" : "#fbff86"; ctx.fillRect(px - 1, py - 1, 4, 3); }
  for (const [c, o] of [[LINE, 1], ["#fbff86", 0]]) for (let j = 0; j < 5; j++) { ctx.fillStyle = c; ctx.fillRect(R(x) - 5 + j - o, R(y) - up - b + j - o, 11 - j * 2 + o * 2, 1 + o * 2); }
}
