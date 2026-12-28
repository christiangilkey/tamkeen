// The Forgetting in a raid, in his drawn pictures (prototype raid_boss_art). livebattle-ui.js calls it at five moments of a
// picture: update, under (the ground), body (among the creatures), over (last), lights (a dark arena).
//
// In plain words. He takes words away; hit him and they come back. A creature he hurts loses a written page, which goes
// blank on its way into the dark of his cloak; a blow on him sends one back, written again. How many he still holds is his
// health. While the word stones are dark he is only fog, and grows solid again with each one lit. After that his cloak is
// torn and his eyes stay narrow. Beaten, the cloak falls empty, every page flies free and the fog rolls away.
//
// Only pictures: where, when and how hard he strikes is raid.js's and crowdbattle.js's. How he holds himself is
// raidbody.js's, made taller here. Everything a warning shows is worked out from the rule that hurts (groundwarn.js strikes).
import { RAID_TIME_S } from "./raid.js";
import { bodyOf, clockOf, forgetting } from "./raidbody.js";
import { solveRig } from "./bossrig.js";
import { HIT_GAP, lighten, lightAt, litOf } from "./bossart.js";
import { groundFile, strikes } from "./groundwarn.js";
import { attackPath } from "./hurtshape.js";
import { raidArtFiles } from "./raidbossart.js";

const DIR = "boss/forgetting_cloak/", R = Math.round, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const LIT = { "45293f": "6b3e75", "6b3e75": "905ea9", "905ea9": "a884f3", a884f3: "eaaded", "9babb2": "c7dcd0", c7dcd0: "ffffff" };

/** The raid's three versions of him (raidvariants.js): the cloak stays violet; his eyes, and the light edge of the fog round him, take the version's colour. */
export const VERSIONS = {
  whiteout: { eyes: { "8ff8e2": "ffffff", "30e1b9": "8fd3ff", "0eaf9b": "4d9be6" }, fog: { a884f3: "8fd3ff" } }, // ice
  burningpages: { eyes: { "8ff8e2": "fbb954", "30e1b9": "fb6b1d", "0eaf9b": "e83b3b" }, fog: { a884f3: "fb6b1d" } }, // embers
  stolengold: { eyes: { "8ff8e2": "ffffff", "30e1b9": "fbff86", "0eaf9b": "f9c22b" }, fog: { a884f3: "f9c22b" } }, // gold
};
/** Babble Wave rolling: its dark edge, its bright middle, and the faint band of all it strikes. */
export const RING = { edge: "#6b3e75", core: "#eaaded", band: "#a884f3" };

// ---------- his attacks' warnings ----------
/** The two with a picture of their own: the ground loses its colour and cracks. */
export const DRAINED = new Set(["word_lattice", "fog_bank"]);
/** The others warn as Adventure's attacks do: the ground reacts, in his element. */
export const REACTS = new Set(["babble_wave", "garble_rain", "oblivion", "lost_word", "forgotten_mandala", "echo_fog", "closing_fog"]);
export const takes = (z) => DRAINED.has(z.move) || REACTS.has(z.move);
/** Whether the screen's own shape is left out for this zone: his Closing Fog, too, stands as fog on the ground, not as a wash over the whole view. */
export const ownsZone = takes;
/** How much of a fog that stays is there, `since` s after it landed: all of it for as long as it hurts, then it thins. */
export const standing = (since, stay) => (since < 0 || !(stay > 0) ? 0 : clamp(1 - (since - stay) / 0.5, 0, 1));

export const CELL = 48, STEPS = 10, FADES = 4, BRIGHT_S = 0.3, BANK_BRIGHT_S = 0.9;
/** How late a square of the lattice lights up after the hit: a slanting ripple, never all at once. */
export const rippleAt = (i, j) => Math.min(0.45, Math.abs(i + j + 1) * 0.035);
/** A square's or a circle's look at `t` of its warning `warn`: {grey: 0 to STEPS (all of it), or past that thinning; row: of
 * tears.png, or null; bright: 0 to 1, how far out from the middle}. `far`: 0 to 1, how much later it starts. */
export function drainedAt({ t, warn, bank = false, far = 0, late = 0, calm = false }) {
  const since = t - warn;
  if (since < 0) {
    const p = calm ? Math.floor((t / warn) * 4 + 1) / 4 : t / warn, g = clamp(bank ? p * 1.25 : (p - far * 0.55) / 0.4, 0, 1);
    return { grey: Math.max(1, Math.ceil(g * STEPS)), row: g > 0.5 ? Math.min(4, Math.floor((g - 0.5) * 10)) : null, bright: 0 };
  }
  const q = calm ? since : since - late, on = bank ? BANK_BRIGHT_S : BRIGHT_S, keep = bank ? 1.1 : 0.3, gone = bank ? 0.4 : 0.25;
  const fade = q < keep ? 0 : Math.ceil(((q - keep) / gone) * FADES);
  if (fade > FADES) return q < on + 0.3 ? { grey: null, row: closing(q, on), bright: 0 } : null;
  return { grey: STEPS + fade, row: q < 0 ? 4 : q < on ? 4 : closing(q, on), bright: q < 0 || q >= on ? 0 : bank && !calm ? Math.min(1, q / 0.15 + 0.2) : 1 };
}
const closing = (q, on) => { const n = Math.floor((q - on) / 0.06); return n < 5 ? 6 + n : null; };

// ---------- his tall body ----------
const OLD = { handL: 28, handR: 34 }, HOME = { handL: [-78, 6, 62], handR: [84, 6, 128] };
export const TALL = {
  lift: 0,
  free: {
    cloak: { part: "cloak", home: [0, 0, 0], front: false, rate: 8 }, hem: { part: "hem", home: [0, 0, 0], front: false, rate: 2.5 },
    hood: { part: "hood", home: [-3, 0, 98], rate: 6, bob: { by: 1.5, every: 3.1, at: 0.15 } },
    handL: { part: "handL", home: HOME.handL, rate: 7, bob: { by: 2.5, every: 2.3 } }, handR: { part: "handR", home: HOME.handR, rate: 7, bob: { by: 2.5, every: 2.7, at: 0.4 } },
  },
  poses: { stand: tall },
};
/** raidbody.js's poses are written for the small body: hands and hood reach further here, and a hand lowered to the ground still ends on it. */
function tall(rig, inp) {
  const p = forgetting(rig, inp), f = p.free, out = {};
  for (const id of ["handL", "handR"]) {
    const o = f[id]; if (o.to) { out[id] = o; continue; }
    const [x, y, z] = o.by, up = z < 0 ? (HOME[id][2] * Math.max(0, OLD[id] + z)) / OLD[id] : HOME[id][2] + z * 1.3;
    out[id] = { ...o, by: [x * ((id === "handL" ? x > 0 : x < 0) ? 2 : 1), y, up - HOME[id][2]] };
  }
  const [hx, hy, hz] = f.hood.by, down = inp.down ? -93 : inp.stunned ? -13 : hz * (hz > 0 ? 1 : 1.5);
  out.hood = { ...f.hood, by: [hx * 1.5, hy, down] };
  out.cloak = { ...f.cloak, by: inp.down ? [0, 0, -104] : inp.stunned ? [0, 0, -10] : f.cloak.by };
  out.hem = { by: [(inp.calm ? 0 : Math.sin((inp.t || 0) * 0.8) * 3) + out.hood.by[0], 0, 0], rate: 2.5 };
  return { free: out, rate: p.rate };
}
const CH = 120, FALLS = [120, 110, 98, 84, 66, 48];
/** Where the pages he holds hang in the dark of his cloak: px right of his middle, px up. */
export const HELD = [[0, 17], [13, 19], [6, 30], [14, 37], [1, 43], [8, 50], [4, 64], [6, 79]];
export const heldAt = (hp, max) => (hp <= 0 ? 0 : clamp(Math.ceil((HELD.length * hp) / Math.max(1, max)), 1, HELD.length));
/** He is there before his first attack (crowdbattle.js: at 3 s). */
export const COME = { fog: [0, 0.8], rise: [0.6, 1.9], hands: [1.6, 2.6], eyes: 2, all: 2.7 };
const during = ([a, b], t) => smooth((t - a) / (b - a));
/** How far he sinks into his fog, px, so that his face stays in a window whose top is at `top` (a low, wide screen shows little above a creature). */
export const sunk = (y, top) => clamp(R(top + 4 - (y - 158)), 0, 84);
/** How there he is, `t` s into the raid, or `down` s after his fall: fog 0 to 1, risen 0 to 1, hands 0 to 1, eyes. */
export function presence(t, down = null, calm = false) {
  if (down != null) return { fog: 1 - during([1, 2.4], down), risen: 1, hands: 1, eyes: false };
  if (t >= COME.all) return { fog: 1, risen: 1, hands: 1, eyes: true };
  const k = calm ? (x) => (x > 0.5 ? 1 : 0) : (x) => x; // (less movement: he is simply there, a part at a time)
  return { fog: k(during(COME.fog, t)), risen: k(during(COME.rise, t)), hands: k(during(COME.hands, t)), eyes: t >= COME.eyes };
}
/** How solid he is: fog while the stones are dark, more with each one lit; and thin where he would hide my creature. */
export const solid = ({ shield, stones = [], hides }) => Math.min(hides ? 0.5 : 1, shield ? 0.4 + (0.4 * stones.filter((s) => s.lit).length) / Math.max(1, stones.length) : 1);
/** Would his cloak, his foot at (x, y), hide a creature here? */
export const hides = (x, y, me) => !!me && me.y < y - 2 && me.y > y - 165 && Math.abs(me.x - x) < 62;

const PAGE_S = 0.75;
/** A page on its way at `k` 0 to 1: {x, y, row: 0 written, 1 blank}. `back`: to a creature, written again half way. */
export function pageAt(p, k) {
  const e = smooth(k), arc = Math.sin(Math.PI * k) * (p.high || 26);
  return { x: p.x0 + (p.x1 - p.x0) * e, y: p.y0 + (p.y1 - p.y0) * e - arc, row: (k > 0.45) === !!p.back ? 0 : 1 };
}

export function forgettingDrawer({ ctx, want, calm = () => false, ground, seed = 0, canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }) }) {
  const get = (n) => want(`${DIR}${n}.png`), body = bodyOf("forgetting", { seed, calm, def: TALL });
  const dyed = new Map(); let look = null;
  /** His hood ("eyes") or his fog in this raid's version, made once. */
  const his = (n, part) => {
    const img = get(n), map = VERSIONS[look] && VERSIONS[look][part]; if (!img || !map) return img;
    const key = `${n}/${look}`; if (dyed.has(key)) return dyed.get(key);
    let c = canvas(img.width, img.height); try { const g = c.getContext("2d"); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); lighten(d.data, map); g.putImageData(d, 0, 0); } catch { c = img; } // (no reading a canvas here: as it is)
    dyed.set(key, c); return c;
  };
  let asked = false, now = 0, was = new Map(), pages = [], hurt = false, outAt = -1e9, litAt = -1e9, down = null, held = HELD.length, came = false, seq = 0, top = -1e9;
  const cell = (n, w, h, i, j, x, y, { lit = false, flip = false } = {}) => {
    const raw = get(n); if (!raw) return; const img = lit ? litOf(raw, LIT) : raw;
    if (flip) { ctx.save(); ctx.translate(R(x), 0); ctx.scale(-1, 1); ctx.drawImage(img, i * w, j * h, w, h, -Math.floor(w / 2), R(y), w, h); ctx.restore(); }
    else ctx.drawImage(img, i * w, j * h, w, h, R(x) - Math.floor(w / 2), R(y), w, h);
  };
  const share = (k, f) => { const a = ctx.globalAlpha; ctx.globalAlpha = a * k; try { f(); } finally { ctx.globalAlpha = a; } };

  /** Once a picture, first: the pages on their way, from what every player's picture says (health, a blow on him). */
  function update(v, dt, ms) {
    now = ms; look = v.raid && v.raid.look;
    if (!asked) { asked = true; for (const f of raidArtFiles("forgetting")) want(f); }
    const f = v.foe, who = [v.me, ...(v.allies || []).filter((a) => !a.out)].filter(Boolean);
    down = f.fainted ? (down == null ? 0 : down + dt) : null;
    const t = RAID_TIME_S - (v.raid ? v.raid.timeLeft : 0), chest = [f.x + 6, f.y - 44];
    if (!came) { came = true; if (t < 1 && !f.fainted) for (let i = 0; i < HELD.length; i++) { const a = (i / HELD.length) * TAU + 0.4; pages.push({ id: seq++, x0: f.x + Math.cos(a) * 120, y0: f.y + Math.sin(a) * 70, x1: chest[0], y1: chest[1], at: ms + 700 + i * 170, high: 30 }); } } // (the words he has already taken come in with him)
    if (!f.fainted) for (const c of who) {
      const key = c === v.me ? "me" : c.id, old = was.get(key);
      if (old && old.max === c.max && c.hp < old.hp && pages.length < 12) for (const i of [0, 1]) pages.push({ id: seq++, x0: c.x + i * 9 - 4, y0: c.y - 22 - i * 6, x1: chest[0], y1: chest[1], at: ms + i * 140, high: 34 + i * 10 });
      was.set(key, { hp: c.hp, max: c.max });
    }
    if (f.hurt && !hurt && !f.shield && !f.fainted) {
      if (ms - litAt >= HIT_GAP) litAt = ms;
      const near = who.filter((c) => !c.fainted).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
      if (near && ms - outAt >= 700) { outAt = ms; for (const i of [0, 1]) pages.push({ id: seq++, back: true, x0: chest[0], y0: chest[1], to: near === v.me ? "me" : near.id, off: i * 14 - 7, x1: near.x, y1: near.y - 24, at: ms + i * 140, high: 40 + i * 10 }); }
    }
    hurt = !!f.hurt;
    for (const p of pages) if (p.to) { const c = p.to === "me" ? v.me : (v.allies || []).find((a) => a.id === p.to); if (c) { p.x1 = c.x + p.off; p.y1 = c.y - 24; } }
    if (f.fainted && down === 0) for (let i = 0; i < HELD.length; i++) { const a = Math.PI * (1.08 + (0.84 * i) / (HELD.length - 1)), r = 96 + (i % 3) * 22; pages.push({ id: seq++, back: true, free: true, x0: f.x + HELD[i][0], y0: f.y - 30, x1: f.x + Math.cos(a) * r, y1: f.y - 24 + Math.sin(a) * r, at: ms + 150 + i * 90, high: 12 }); }
    held = heldAt(f.hp, f.max);
    pages = pages.filter((p) => ms - p.at < (PAGE_S + (p.free ? 0.7 : p.back ? 0.35 : 0)) * 1000);
  }

  // ----- the ground drained of its colour -----
  const masks = new Map(), greys = new Map();
  const ofZone = (z) => (z.kind === "checker" ? { kind: "checker", x: 0, y: 0, angle: 0, cell: z.cell, par: 0, warn: 1 } : { kind: "circle", x: 0, y: 0, r: z.r, warn: 1 });
  /** A square's (or circle's) shapes, side by side: the grey growing from its middle, whole, thinning; then its edge, dotted; its edge white. Below: 5 kinds. */
  function maskOf(z) {
    const key = `${z.kind}${z.kind === "checker" ? z.cell : z.r}`; if (masks.has(key)) return masks.get(key);
    const sq = z.kind === "checker", hit = strikes(ofZone(z)), S = sq ? z.cell + 16 : 2 * z.r + 16, mid = S / 2, n = STEPS + FADES + 3, c = canvas(S * n, S * 5), g = c.getContext("2d"), d = g.createImageData(S * n, S * 5), px = new Uint32Array(d.data.buffer);
    const on = (x, y) => hit(x - 8 + 0.5 - (sq ? 0 : z.r), y - 8 + 0.5 - (sq ? 0 : z.r)) && (!sq || Math.max(Math.abs(x + 0.5 - mid), Math.abs(y + 0.5 - mid)) <= z.cell / 2 + 6), full = Math.hypot(mid, mid);
    for (let k = 0; k < 5; k++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      if (!on(x, y)) continue;
      const nz = (x * 31 + y * 17 + k * 7 + ((x / 3) | 0) * ((y / 4) | 0)) % 5, far = Math.hypot(x + 0.5 - mid, y + 0.5 - mid), at = (i) => (y + k * S) * S * n + i * S + x;
      for (let i = 1; i <= STEPS; i++) if (i === STEPS || far <= (i / STEPS) * (sq ? full * 0.85 : z.r + 5) + nz * 1.5) px[at(i - 1)] = 0xffffffff;
      for (let i = 1; i <= FADES; i++) if ((x * 3 + y * 5 + nz) % 7 < (1 - i / (FADES + 1)) * 7) px[at(STEPS - 1 + i)] = 0xffffffff;
      if (!(on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1))) { px[at(STEPS + FADES)] = (x + y) & 2 ? 0xfff384a8 : 0xff2f222e; px[at(STEPS + FADES + 1)] = 0xffffffff; }
    }
    g.putImageData(d, 0, 0);
    const m = { c, S, n }; masks.set(key, m); return m;
  }
  /** The ground there in three greys by its own light and dark; lighter ones where it is dark already. */
  function greyOf(key, box, night) {
    const old = greys.get(key); if (old && box.x0 >= old.x0 && box.y0 >= old.y0 && box.x1 <= old.x1 && box.y1 <= old.y1) { old.seen = now; return old; }
    const src = ground(), x0 = Math.max(0, Math.floor(box.x0) - 40), y0 = Math.max(0, Math.floor(box.y0) - 40), x1 = Math.min(src.width, Math.ceil(box.x1) + 40), y1 = Math.min(src.height, Math.ceil(box.y1) + 40), w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
    const c = canvas(w, h), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(src, x0, y0, w, h, 0, 0, w, h);
    try {
      const d = g.getImageData(0, 0, w, h), a = d.data, lum = new Float32Array(w * h); let sum = 0;
      for (let i = 0; i < lum.length; i++) sum += lum[i] = a[i * 4] * 0.3 + a[i * 4 + 1] * 0.6 + a[i * 4 + 2] * 0.1;
      const m = sum / lum.length, [lo, md, hi] = drainedGreys(m, night), out = new Uint32Array(a.buffer);
      for (let i = 0; i < lum.length; i++) out[i] = lum[i] < m - 15 ? lo : lum[i] > m + 17 ? hi : md;
      g.putImageData(d, 0, 0);
    } catch { g.fillStyle = "#625565"; g.fillRect(0, 0, w, h); }
    const o = { c, x0: x0 === 0 ? -1e9 : x0, y0: y0 === 0 ? -1e9 : y0, x1: x1 === src.width ? 1e9 : x1, y1: y1 === src.height ? 1e9 : y1, x: x0, y: y0, seen: now };
    greys.set(key, o); return o;
  }
  let layer = null, small = null;
  const spotsOf = (z, view) => {
    if (z.kind !== "checker") return [{ x: z.x, y: z.y, far: 0, late: 0, kind: Math.abs(z.id * 3) }];
    const n = z.cell, out = [], i0 = Math.floor((view.x0 - 8 - z.x) / n), i1 = Math.floor((view.x1 + 8 - z.x) / n), j0 = Math.floor((view.y0 - 8 - z.y) / n), j1 = Math.floor((view.y1 + 8 - z.y) / n);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if ((((i + j + (z.par || 0)) % 2) + 2) % 2 === 0) { const x = z.x + (i + 0.5) * n, y = z.y + (j + 0.5) * n; out.push({ x, y, far: Math.min(1, Math.hypot(x - z.x, y - z.y) / 300), late: rippleAt(i, j), kind: Math.abs(i * 7 + j * 13) }); }
    return out;
  };
  /** On the ground, under everyone: where he has drained it. */
  function under(v, view, night) {
    const still = calm(), tears = get("tears"), land = ground(); top = view.y0 + 16; // (the window's own top: zoneView's edge is 16 outside it)
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, land.width, land.height); ctx.clip(); // (never past the arena's own edge)
    for (const z of v.zones || []) { // the fog that stays, over all that it hurts
      const k = z.landed ? standing(z.t - z.warn, z.stay) : 0, img = k && want(groundFile("dusk", "ground")); if (!k) continue;
      ctx.save(); ctx.beginPath(); attackPath(ctx, z, view); ctx.clip("nonzero");
      share(k * 0.85, () => { if (img) for (let y = Math.floor(view.y0 / 64) * 64; y < view.y1; y += 64) for (let x = Math.floor(view.x0 / 64) * 64; x < view.x1; x += 64) ctx.drawImage(img, x, y); else { ctx.fillStyle = "#45293f"; ctx.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0); } });
      ctx.restore();
    }
    for (const z of v.zones || []) {
      if (!DRAINED.has(z.move) || z.waiting || z.t > z.warn + 1.7) continue;
      const bank = z.kind === "circle", m = maskOf(z), S = m.S, spots = spotsOf(z, view), look = spots.map((s) => drainedAt({ t: z.t, warn: z.warn, bank, far: s.far, late: s.late, calm: still }));
      const box = bank ? { x0: z.x - S / 2, y0: z.y - S / 2, x1: z.x + S / 2, y1: z.y + S / 2 } : view, g = greyOf(z.id, box, night), X = R(box.x0), Y = R(box.y0), w = Math.ceil(box.x1 - X) + 1, h = Math.ceil(box.y1 - Y) + 1;
      if (!layer || layer.width < w || layer.height < h) layer = canvas(Math.max(w, layer ? layer.width : 0), Math.max(h, layer ? layer.height : 0));
      const q = layer.getContext("2d"); q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, layer.width, layer.height);
      spots.forEach((s, k) => { const o = look[k]; if (o && o.grey) q.drawImage(m.c, (o.grey - 1) * S, (s.kind % 5) * S, S, S, R(s.x - S / 2) - X, R(s.y - S / 2) - Y, S, S); });
      q.globalCompositeOperation = "source-in"; q.drawImage(g.c, g.x - X, g.y - Y);
      ctx.drawImage(layer, 0, 0, w, h, X, Y, w, h);
      if (z.t < z.warn) { const e = STEPS + FADES + (bank && z.t / z.warn > 0.8 ? 1 : 0); for (const s of spots) ctx.drawImage(m.c, e * S, (s.kind % 5) * S, S, S, R(s.x - S / 2), R(s.y - S / 2), S, S); }
      if (tears) spots.forEach((s, k) => { const o = look[k]; if (o && o.row != null) (bank ? bankTears : squareTear)(tears, m, z, s, o); });
      if (!still && z.t >= z.warn) spots.forEach((s, k) => puffs(z.id * 31 + k * 17, s, bank ? 5 : 1 + (s.kind % 2), bank ? z.r - 16 : 11, z.t - z.warn - s.late));
    }
    ctx.restore();
    for (const [id, g] of greys) if (now - g.seen > 4000) greys.delete(id);
  }
  function squareTear(img, m, z, s, o) { ctx.drawImage(img, (s.kind % 15) * 48, (o.bright ? 5 : o.row) * 48, 48, 48, R(s.x) - 24, R(s.y) - 24, 48, 48); }
  /** Two tears in a circle, never past its edge; the brightness runs out from the middle. */
  function bankTears(img, m, z, s, o) {
    const S = m.S; if (!small || small.width !== S) small = canvas(S, S);
    const q = small.getContext("2d"), put = (row, step) => {
      q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, S, S);
      [[-12, -10], [10, 8]].forEach(([x, y], j) => q.drawImage(img, ((s.kind + j * 4) % 15) * 48, row * 48, 48, 48, S / 2 + x - 24, S / 2 + y - 24, 48, 48));
      q.globalCompositeOperation = "destination-in"; q.drawImage(m.c, (step - 1) * S, 0, S, S, 0, 0, S, S); ctx.drawImage(small, R(s.x - S / 2), R(s.y - S / 2));
    };
    put(o.row, STEPS); if (o.bright) put(5, clamp(Math.ceil(o.bright * STEPS), 1, STEPS));
  }
  /** Loose wisps that rise a little from the cracks. */
  function puffs(seed0, s, n, spread, since) {
    const rnd = (i) => { const q = Math.sin(seed0 * 12.9898 + i * 78.233) * 43758.5453; return q - Math.floor(q); };
    for (let j = 0; j < n; j++) { const q = since - rnd(j) * 0.45; if (q < 0 || q > 0.6) continue; cell("wisp", 24, 12, Math.floor(rnd(j + 9) * 4), q > 0.45 ? 1 : 0, s.x + (rnd(j + 20) * 2 - 1) * spread, s.y + (rnd(j + 40) * 2 - 1) * spread - 6 - q * 9); }
  }

  // ----- himself -----
  const fogAt = (row, i, x, y, k, lit) => { // (its two halves come together, or roll apart)
    const img0 = his("fog", "fog"); if (!img0 || k <= 0.02) return; const img = lit ? litOf(img0, LIT) : img0, thin = k >= 1 ? 0 : Math.min(4, Math.floor((1 - k) * 5)), off = R((1 - k) * 150);
    if (!off) { ctx.drawImage(img, i * 170, (row + thin) * 24, 170, 24, R(x) - 85, R(y), 170, 24); return; }
    ctx.drawImage(img, i * 170, (row + thin) * 24, 85, 24, R(x) - 85 - off, R(y), 85, 24); ctx.drawImage(img, i * 170 + 85, (row + thin) * 24, 85, 24, R(x) + off, R(y), 85, 24);
  };
  function cloak(i, x, foot, sway, risen, lit) {
    const raw = get("cloak"); if (!raw) return; const img = lit ? litOf(raw, LIT) : raw, cut = R((1 - risen) * CH), dx = (y) => R(sway * Math.max(0, (y - 40) / 80) ** 1.4);
    for (let y = 0; y < CH - cut;) { let e = y + 1; while (e < CH - cut && dx(e) === dx(y)) e++; ctx.drawImage(img, i * 88, y, 88, e - y, R(x) - 44 + dx(y), foot - CH + cut + y, 88, e - y); y = e; } // (coming up out of the fog: his foot is still under the ground)
  }
  /** True once he is drawn (false: his pictures aren't in yet). */
  function draw(v) {
    if (!get("cloak") || !get("hood") || !get("hand") || !get("fog")) return false;
    const f = v.foe, still = calm(), t = RAID_TIME_S - v.raid.timeLeft, P = presence(t, down, still), lit = lightAt(now - litAt) && !f.fainted, sink = f.fainted ? 0 : sunk(f.y, top);
    if (sink) P.risen = Math.min(P.risen, 1 - sink / CH);
    const rig = body.update(down == null ? v : { ...v, raid: { ...v.raid, timeLeft: v.raid.timeLeft - down }, zones: [] }), it = Object.fromEntries(solveRig(rig).map((o) => [o.id, sink && o.id.startsWith("hand") ? { ...o, y: o.gy - (o.gy - o.y) * (1 - sink / 158) } : o])); // (a hand on the ground stays on it)
    const zs = (v.zones || []).filter((z) => takes(z) && !z.waiting), next = zs.find((z) => !z.landed), last = zs.find((z) => z.landed && z.t - z.warn < 0.7 + (z.stay || 0)), act = next || last, k = next ? next.t / next.warn : 0, mv = act && act.move;
    const x = R(f.x), y = R(f.y), flip = f.face > 0, X = (px) => (flip ? 2 * f.x - px : px), shield = !!f.shield && !f.fainted, worn = f.fainted || (!!v.raid.rage && !shield), ff = still ? 0 : Math.floor(clockOf(v) * 5 + (down || 0) * 5) % 6;
    const vast = mv === "oblivion" && (!next || k > 0.45), empty = f.fainted || f.stunned || !P.eyes || vast;
    ctx.fillStyle = "rgba(20, 10, 38, .3)";
    if (P.fog > 0.05) { ctx.beginPath(); ctx.ellipse(x, y, 82 * Math.max(0.2, P.fog), 17 * Math.max(0.2, P.fog), 0, 0, TAU); ctx.fill(); }
    if (P.hands >= 1) for (const id of ["handL", "handR"]) { const o = it[id]; ctx.beginPath(); ctx.ellipse(X(o.gx), o.gy, 10, 3, 0, 0, TAU); ctx.fill(); }
    share(solid({ shield, stones: v.stones, hides: hides(x, y, v.me) }), () => {
      ctx.save(); if (flip) { ctx.translate(2 * f.x, 0); ctx.scale(-1, 1); }
      const at = R(f.x);
      if (mv === "oblivion" && get("wall")) wall(act, k, f, y, still);
      fogAt(5, (ff + 3) % 6, at + 6, y - 31, P.fog, lit);
      const c = it.cloak, cz = y - c.y, tallNow = CH + Math.min(0, cz), heap = f.fainted && tallNow < 46;
      const hoodI = empty ? 3 : mv === "lost_word" ? 2 : next || worn ? 1 : 0;
      if (P.risen > 0.02) {
        const cut = R((1 - P.risen) * CH), foot = y + 2 - Math.max(0, cz);
        if (heap) cell("hood", 76, 76, 3, 0, at + 4, y - 9 - 76, {});
        if (heap) { const img = get("heap"); if (img) ctx.drawImage(img, at - 39, y + 4 - 28); }
        else {
          if (tallNow < 118) { const raw = get("fall"), i = Math.max(0, FALLS.findLastIndex((h) => h >= tallNow)); if (raw) ctx.drawImage(lit ? litOf(raw, LIT) : raw, i * 88, 0, 88, CH - cut, at - 44, y + 2 - CH + cut, 88, CH - cut); }
          else cloak(vast ? 3 : mv === "oblivion" ? 2 : worn ? 1 : 0, c.x, foot, it.hem.x - c.x, P.risen, lit);
          if (!f.fainted) for (let i = 0; i < held; i++) { const [px, up] = HELD[i]; if (up > cut + 8) cell("page", 18, 18, (i * 5) % 12, 2, c.x + px, foot - up + cut - 9 + (still ? 0 : R(Math.sin(now / 700 + i * 1.7) * 1.5))); }
          const hy = f.fainted ? Math.min(Math.max(it.hood.y, y + 24 - Math.max(18, tallNow)), y - 4) : it.hood.y + cut;
          if (hy - 58 < y) hoodAt(hoodI, it.hood, hy, y, lit);
        }
      }
      fogAt(0, ff, at, y - 20, P.fog, lit);
      if (shield) [[26, 2, -7], [50, 4, 8]].forEach(([up, i, o]) => fogAt(1, (ff + i) % 6, at + o, y - 20 - up, 1, false)); // (untouchable: more fog than cloak)
      if (P.hands > 0.02) hands(it, act, mv, f, P);
      ctx.restore();
    });
    if (f.stunned) for (let i = 0; i < 3; i++) { const a = (still ? 0 : now / 300) + (i * TAU) / 3; ctx.fillStyle = i ? "#fbb954" : "#fbff86"; ctx.fillRect(R(x + Math.cos(a) * 16) - 1, R(y - 158 + sink + Math.sin(a) * 4) - 1, 3, 3); }
    return true;
  }
  function hoodAt(i, o, hy, ground0, lit) { // (cut at the ground while he comes up through it)
    const over = Math.max(0, R(hy) - ground0), raw = his("hood", "eyes"), img = lit ? litOf(raw, LIT) : raw, j = clamp(R(Math.abs(o.ang) / 15), 0, 2);
    if (over < 76) ctx.drawImage(img, i * 76, j * 76, 76, 76 - over, R(o.x) - 38, R(hy) - 76, 76, 76 - over);
  }
  /** Oblivion: the fog stands up behind him; thin where it would hide a creature or the one clear spot. */
  function wall(z, k, f, y, still) {
    const since = z.t - z.warn, up = z.landed ? 1 - smooth((since - 0.45) / 0.6) : smooth(k * 1.25), h = R(192 * (still ? (up > 0.5 ? 1 : 0) : up)); if (h < 4) return;
    const clear = z.y > y || Math.abs(z.x - f.x) > 100 + z.r || z.y + z.r < y - 192;
    share(clear ? 1 : 0.4, () => { ctx.drawImage(get("wall"), (still ? 0 : Math.floor(now / 260) % 4) * 200, 0, 200, h, R(f.x) - 102, y + 2 - h, 200, h); });
  }
  function hands(it, act, mv, f, P) {
    const limp = f.stunned || f.fainted;
    for (const id of ["handL", "handR"]) {
      const o = it[id], left = id === "handL", x = o.x + (1 - P.hands) * (left ? -230 : 230), y = o.y;
      if (mv === "lost_word" && !left) { const img = get("point"); if (img) ctx.drawImage(img, R(x) - 9, R(y) - 33); continue; }
      const rest = left && !act && !limp, a = o.ang, turn = left ? (rest ? 180 - a : -a) : a, dir = ((a + (rest ? 180 : 0)) * Math.PI) / 180;
      cell("hand", 60, 60, (((R(turn / 15) % 24) + 24) % 24), rest || limp ? 1 : 0, x, y - 30, { flip: left });
      if (!limp) for (let j = 0; j < 2; j++) cell("wisp", 24, 12, (left ? 0 : 2) + j, 0, x - Math.sin(dir) * (24 + 7 * j) + (j ? 4 : -4), y + Math.cos(dir) * (24 + 7 * j) - 6);
    }
  }
  /** Over everyone: the pages on their way. */
  function over(v, view) {
    const still = calm();
    for (const z of v.zones || []) { // (the edge of a fog that stays, over everyone, while it hurts)
      if (!z.landed || standing(z.t - z.warn, z.stay) < 1) continue;
      ctx.save(); ctx.beginPath(); attackPath(ctx, z, view); ctx.lineWidth = 3; ctx.strokeStyle = "#2e222f"; ctx.stroke(); ctx.lineWidth = 1; ctx.strokeStyle = "#eaaded"; ctx.stroke(); ctx.restore();
    }
    for (const p of pages) {
      const s = (now - p.at) / 1000; if (s < 0) continue;
      const k = Math.min(1, s / PAGE_S), q = still ? pageAt(p, p.back ? 1 : 0) : pageAt(p, k), stay = s - PAGE_S; if (still) q.row = k > 0.45 === !!p.back ? 0 : 1;
      const i = still || k >= 1 ? (p.id * 4) % 12 : ((p.id * 4) % 12) + (Math.floor(s * 9) % 4);
      share(stay > 0.2 ? 0.5 : 1, () => cell("page", 18, 18, i, q.row, q.x, q.y - 9 - (p.free && stay > 0 && !still ? stay * 14 : 0)));
    }
  }
  /** His light in a dark arena, and what the drained ground throws: [{x, y, r, k}]. */
  function lights(v) {
    const f = v.foe, out = [{ x: f.x, y: f.y - 70, r: 96, k: f.fainted ? 0.4 : 0.7 }];
    for (const z of v.zones || []) if (DRAINED.has(z.move) && !z.waiting && z.t < z.warn + 0.6) {
      if (z.kind === "circle") out.push({ x: z.x, y: z.y, r: z.r * 1.7, k: Math.min(1, z.t / 0.25) }); else for (const [a, b] of [[0, 0], [-120, 0], [120, 0], [0, -120], [0, 120]]) out.push({ x: z.x + a, y: z.y + b, r: 110, k: 0.8 * Math.min(1, z.t / 0.25) });
    }
    return out;
  }
  /** The raid's picture without the zones drawn here, for the screen's other attack pictures (raid_fx). */
  const rest = (v) => ((v.zones || []).some((z) => DRAINED.has(z.move)) ? { ...v, zones: v.zones.filter((z) => !DRAINED.has(z.move)) } : v);
  return { update, under, body: draw, over, lights, rest, get pages() { return pages; }, get held() { return held; } };
}
/** The three greys a drained ground turns to, dark to light, as a canvas keeps a dot. `m`: how light the ground is (0 to 255). */
export function drainedGreys(m, night = false) {
  const G = [0xff46353e, 0xff655562, 0xff8a707f, 0xffb2ab9b]; // 3e3546 625565 7f708a 9babb2
  return night || m < 72 ? G.slice(1) : G.slice(0, 3);
}
