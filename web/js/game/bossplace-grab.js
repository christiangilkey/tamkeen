// The Marid's way in, with his drawn pictures (prototypes adv_boss_places and adv_boss_art; side-session-notes
// MARID-HANDOVER.md part 2): he rises out of the great lamp the cards have lit, reaches for the creature with a hand of
// smoke, closes it round it and draws it down the spout with him. It is not hurt: no flash, no hurt picture. Only the
// drawing; the times are bossplaces.js GRAB. His strips were drawn with a small lamp of their own under him: here he comes
// out of the great one, so that small lamp is taken off them.
import { GRAB } from "./bossplaces.js";
import { SPOUT } from "./bossplace-looks.js";
import { drawLiving } from "./render.js";

const DIR = "boss/marid_grab/", RISE = "boss/marid_lamp/rise.png", R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
/** His cell, the end of the spout in it, where the hand's own cell goes on it, and where the creature lies in the hand. */
const C = { w: 142, h: 127, spout: [72, 90], hand: [22, 51] }, H = { w: 72, h: 64, at: [74, 33], holds: [30, 32] };
const spoutOf = (p) => ({ x: p.way.x + SPOUT.x, y: p.way.y + 4 + SPOUT.y });
/** Which way he reaches: -1 to the left, as he is drawn. */
const wayOf = (p, me) => (me.x > spoutOf(p).x ? 1 : -1);
const inHand = (p, d) => { const s = spoutOf(p); return { x: s.x + d * -(C.hand[0] - C.spout[0] - H.at[0] + H.holds[0]), y: s.y + C.hand[1] - C.spout[1] - H.at[1] + H.holds[1] }; };
const SMOKE = ["#2e222f", "#0b8a8f", "#0eaf9b", "#30e1b9"]; // (his smoke's own colours: edge, shade, body, light)
const BACK = [8, 6, 5, 4, 3]; // (his arrival, backwards: he turns to smoke first)
let side = -1; // (kept from the first moment: once lifted, the creature is on his side of the spout)
/** Where the creature is: its foot. `hold`: how far its middle is over that (px). */
export function grabCarries(p, me) {
  const g = p.grab, s = spoutOf(p), d = g < GRAB.reaches ? (side = wayOf(p, me)) : side, h = inHand(p, d), foot = 15;
  if (g < GRAB.lifts) return null; // (it stands where it stood: the hand comes to it)
  const mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
  const inn = { x: h.x, y: h.y + foot }, off = { shrink: { k: 1, a: 0 } }; // (from here the hand's own two halves hold it: grabbed draws it between them)
  if (g < GRAB.pulls) return { ...mix(me, inn, smooth((g - GRAB.held) / (GRAB.pulls - 0.06 - GRAB.held))), ...off };
  return { ...mix(inn, { x: s.x, y: s.y + foot }, smooth((g - GRAB.pulls) / (GRAB.gone - GRAB.pulls))), ...off };
}
/** Where the view looks meanwhile: at the lamp, him and his hand together. */
export function grabEye(p, me) { const s = spoutOf(p), d = p.grab < GRAB.reaches ? wayOf(p, me) : side; return { x: s.x + d * 24, y: s.y + 16 }; }
const bare = new WeakMap();
/** A strip of his without the small lamp under him (`first`: rise.png, whose first picture is that lamp alone). */
function withoutLamp(img, first) {
  let c = bare.get(img); if (c) return c;
  c = document.createElement("canvas"); c.width = img.width; c.height = C.h; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(first, 0, 0, C.w, C.h, 0, 0, C.w, C.h);
  try {
    const L = g.getImageData(0, 0, C.w, C.h).data; g.clearRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, C.h);
    for (let y = 0; y < C.h; y++) for (let x = 0; x < c.width; x++) { const o = (y * c.width + x) * 4, q = (y * C.w + (x % C.w)) * 4; if (L[q + 3] && (x % C.w) < C.spout[0] + 6 && y > C.spout[1] - 8) d.data[o + 3] = d.data[o] === L[q] && d.data[o + 1] === L[q + 1] && d.data[o + 2] === L[q + 2] ? 0 : d.data[o + 3]; }
    g.putImageData(d, 0, 0);
  } catch { g.clearRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0); }
  bare.set(img, c); return c;
}
/** Over the world, while it stands still. */
export function grabbed(g, v, p, now, want, twin, all) {
  const t = p.grab, m = v.me, s = spoutOf(p), d = side, first = want(RISE), grab = want(`${DIR}grab.png`);
  if (p.t >= GRAB.on) { all((p.t - GRAB.on) / 0.38); return; } // (gone: the dark, then the inside)
  const strip = (img, i, w, h, x, y, flip = d) => { if (!img) return; g.save(); g.translate(R(x), R(y)); if (flip > 0) g.scale(-1, 1); g.drawImage(img, i * w, 0, w, h, 0, 0, w, h); g.restore(); };
  const him = (img, i) => { if (img && first) strip(withoutLamp(img, first), i, C.w, C.h, s.x + d * C.spout[0], s.y - C.spout[1]); };
  const body = () => {
    const q = twin && twin(now, false, true); if (!q || !q.img) return;
    g.save(); g.translate(R(m.x), R(m.y)); if (q.k !== 1) g.scale(q.k, q.k); if (m.face < 0) g.scale(-1, 1); drawLiving(g, q.img, q.look, now); g.restore();
  };
  if (t < GRAB.reaches) { if (t >= GRAB.rises) him(first, Math.min(11, Math.floor((t - GRAB.rises) / 0.095))); return; }
  if (t < GRAB.lifts) { him(grab, Math.min(2, Math.floor((t - GRAB.reaches) / 0.11))); return; }
  if (t < GRAB.pulls) {
    const k = t < GRAB.closes ? 0 : t < GRAB.held ? 1 : 2, x = s.x + d * -(C.hand[0] - C.spout[0] - H.at[0]), y = s.y + C.hand[1] - C.spout[1] - H.at[1];
    // (his hand goes out on its smoke to where the creature stands, shuts round it there, and comes back with it)
    const inn = inHand(p, d), out = smooth((t - GRAB.lifts) / (GRAB.closes - GRAB.lifts)), ox = R((m.x - inn.x) * out), oy = R((m.y - 15 - inn.y) * out);
    const away = Math.hypot(ox, oy) > 6, cut = s.x + d * (C.spout[0] - 24); // (its picture ends where his hand's begins: away from it, the smoke goes on from a little before that)
    g.save(); if (away) { g.beginPath(); g.rect(d < 0 ? R(cut) : R(cut) - 400, s.y - 200, 400, 400); g.clip(); } him(grab, 3 + k); g.restore();
    if (away) { // (the smoke between his arm and his hand: from the arm's end, out to his side and round to the wrist)
      const w0 = { x: x - d * 60, y: y + 36 }, w1 = { x: w0.x + ox, y: w0.y + oy }, from = { x: cut - d * 3, y: w0.y }, by = { x: d < 0 ? Math.max(from.x, w1.x) + 16 : Math.min(from.x, w1.x) - 16, y: (from.y + w1.y) / 2 };
      const n = Math.max(2, Math.ceil((Math.hypot(by.x - from.x, by.y - from.y) + Math.hypot(w1.x - by.x, w1.y - by.y)) / 8)), blobs = [];
      for (let i = 0; i <= n; i++) { const u = i / n, o = 1 - u, e = i % 2 ? 1 : -1; blobs.push({ x: o * o * from.x + 2 * o * u * by.x + u * u * w1.x + e * 2, y: o * o * from.y + 2 * o * u * by.y + u * u * w1.y + ((i * 7) % 5) - 2, r: 8 + ((i * 5) % 4) }); }
      const disc = (q, r, dx, dy, col) => { g.fillStyle = col; for (let k = -r; k <= r; k++) { const h = Math.round(Math.sqrt(r * r - k * k)); g.fillRect(R(q.x) + dx - h, R(q.y) + dy + k, h * 2 + 1, 1); } };
      for (const q of blobs) disc(q, q.r + 1, 0, 0, SMOKE[0]);
      for (const q of blobs) disc(q, q.r, 0, 0, SMOKE[1]);
      for (const q of blobs) disc(q, q.r - 2, -1, -2, SMOKE[2]);
      blobs.forEach((q, i) => { if (i % 2) disc(q, 3, -3, -q.r + 5, SMOKE[3]); });
    }
    g.translate(ox, oy); strip(want(`${DIR}hand_back.png`), k, H.w, H.h, x, y); g.translate(-ox, -oy); body(); g.translate(ox, oy); strip(want(`${DIR}hand_front.png`), k, H.w, H.h, x, y); g.translate(-ox, -oy); return;
  }
  if (t < GRAB.gone) {
    // (from the leaning reach to the upright smoke by way of his arm drawn in and his body straight: no jump)
    const s0 = t - GRAB.pulls, k = Math.floor((s0 - 0.14) / 0.128), i = Math.max(0, Math.min(4, k)), smoke = want(`${DIR}smoke.png`);
    if (s0 < 0.07) him(grab, 2); else him(first, s0 < 0.14 ? 10 : BACK[i]); if (i < 3) body(); if (smoke) g.drawImage(smoke, i * 64, 0, 64, 64, R(m.x) - 32, R(m.y) - 15 - 34, 64, 64); return;
  }
  const k = Math.floor((t - GRAB.gone) * 10), puff = want(`${DIR}puff.png`);
  if (k < 2) him(first, 2 - k); if (puff && k < 5) g.drawImage(puff, k * 48, 0, 48, 48, R(s.x) - 24, R(s.y) - 40, 48, 48); // (the last of the smoke, into the spout)
}
/** What it draws, asked for as soon as the lamp is on the screen. */
export const GRAB_FILES = [RISE, ...["grab", "hand_back", "hand_front", "smoke", "puff"].map((n) => `${DIR}${n}.png`)];
