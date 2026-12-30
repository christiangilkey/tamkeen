// The run's ending in the Archive, drawn (prototype last_ending; its parts: advending.js; the room: advending-room.js). It adds to the
// room of the fight and never covers it with another. The pictures are PixelLab's (adventure/ending/). Light and dark are code.
import { BLOW, FLEE, JARS, manAt } from "./advending.js";
import { HOME_S, gladAt } from "./advending-home.js";
import { STUDY_ART } from "./advending-room.js";
import { drawPiece, rainAt, trailAt } from "./advstorm-draw.js";

/** The small old man, frames of 48 x 48 in a row, his place on the ground at (24, 40): kneeling, taking the jar, looking back at the creature with it, going. */
const MAN = { size: 48, x: 24, y: 40, kneels: ["old_man_kneel", 2, 420], takes: ["old_man_take", 4, 170], looks: ["old_man_look", 2, 520], goes: ["collector_flee", 8, 115] };
const manFile = (n) => `adventure/ending/${n}.png`;
export const ENDING_ART = [...["kneels", "takes", "looks", "goes"].map((k) => manFile(MAN[k][0])), ...STUDY_ART, "adventure/ending/fog_bank.png"];
const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (k) => k * k * (3 - 2 * k), DARK = "46, 34, 47", PALE = "#ffffff", INK = "#2e222f", TEAL = "#30e1b9", MINT = "#8ff8e2"; // (teal: what is free, violet: what is trapped)
const HUE = { teal: "48, 225, 185", violet: "168, 132, 243", gold: "251, 185, 84" }, rounds = {};
/** A soft round of light. */
function round(hue) { if (rounds[hue]) return rounds[hue]; const c = (rounds[hue] = document.createElement("canvas")); c.width = c.height = 64; const g = c.getContext("2d"), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); if (q) { q.addColorStop(0, `rgba(${HUE[hue]}, 1)`); q.addColorStop(0.5, `rgba(${HUE[hue]}, .4)`); q.addColorStop(1, `rgba(${HUE[hue]}, 0)`); g.fillStyle = q; g.fillRect(0, 0, 64, 64); } return c; }
const glow = (g, x, y, r, a, hue = "teal") => { if (a <= 0) return; g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha *= Math.min(1, a); g.drawImage(round(hue), x - r, y - r, 2 * r, 2 * r); g.restore(); };
/** The jars' violet light, all through the fight (laid over them, not added: added to it the glass turned white). */
export function studyGlow(g, v, now) {
  const S = v.adv.study, e = v.adv.ending; S.jars.forEach((j, i) => { const q = e && e.jars.find((o) => o.x === j.x && o.y === j.y); if (q && q.since != null) return; const r = j.big ? 19 : 14; g.save(); g.globalAlpha *= 0.42 + 0.1 * Math.sin(now / 700 + i * 1.7); g.drawImage(round("violet"), j.x - r, j.y - (j.big ? 8 : 5) - r, 2 * r, 2 * r); g.restore(); });
}
/** Where word `w` (the `i`th) is, `t` s into its part, from the middle (`mid`) of the picture: null while it isn't there. Out of its
 * jar, to one of two columns, up and away, so that two words never lie over each other; with less movement they stand still. */
export function wordAt(w, i, t, mid, still = false) {
  const side = i % 2 ? 56 : -56;
  if (still) { const k = (t - 0.3 - i * 0.7) / 2; return k < 0 || k >= 1 ? null : { x: side, y: -46 + (Math.floor(i / 2) % 3) * 40, a: Math.min(1, k * 6, (1 - k) * 6), out: 1 }; }
  const s = t - w.at; if (s < 0 || s >= JARS.lasts) return null;
  const u = ease(clamp(s / JARS.out)), k = s / JARS.lasts, x0 = w.x - mid.x, y0 = w.y - 8 - mid.y, x1 = side + Math.sin(i * 2.4) * 5, y1 = 58 - 128 * k;
  return { x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u, a: Math.min(1, (1 - k) * 4), out: u };
}
/** After the dark and every light, over everything in the window. `ink`: the word writer (advboss-dress.js); `view`: {x, y, w, h},
 * the window on the world. */
export function drawEnding(g, v, now, { want, ink, view }) {
  const e = v.adv && v.adv.ending; if (!e) return;
  const mid = { x: view.x + view.w / 2, y: view.y + view.h / 2 }, fill = (style) => { g.fillStyle = style; g.fillRect(view.x - 4, view.y - 4, view.w + 8, view.h + 8); }, falls = e.part === "falls";
  for (const f of ENDING_ART) want(f); // (asked for as he falls, so that they are in)
  g.save(); g.imageSmoothingEnabled = false;
  // pages torn off him on his way across the room, and those that rain down as he comes apart: they lie there to the end
  const all = falls ? e.t : 99; if (e.fly && !e.still) for (const q of trailAt(all - BLOW.holds, e.from, e, e.fly)) drawPiece(g, want, q.p, now, q.x, q.y, q.lies);
  if (all > e.apart) for (const q of rainAt(all - e.apart, e.still)) drawPiece(g, want, q.p, now, e.x + q.x, e.y + q.y, q.lies);
  if (falls) {
    const quiet = ease(clamp((e.t - BLOW.holds) / 0.5)) * (1 - 0.6 * ease(clamp((e.t - e.apart) / BLOW.over))) * 0.5, q = g.createRadialGradient(e.x, e.y - 50, 50, e.x, e.y - 50, 190); if (q && !e.still) { q.addColorStop(0, `rgba(${DARK}, 0)`); q.addColorStop(1, `rgba(${DARK}, ${quiet})`); fill(q); } // (the picture closes round him)
    const most = e.still ? 0.3 : 0.75, white = e.t < BLOW.holds ? most : most * (1 - (e.t - BLOW.holds) / (e.still ? 0.6 : 0.22)); // (one only, and soft with less movement)
    const lamp = clamp((e.t - e.apart) / 0.3) * clamp((2.75 - (e.t - e.apart)) / 0.7); if (lamp > 0) glow(g, e.x, e.y - 30 + 12 * clamp((e.t - e.apart - 1.2) / 0.6), 34, 0.8 * lamp, "violet"); // (the light in his throat is the last of him to go out)
     if (white > 0) fill(`rgba(255, 255, 255, ${white})`); // (the blow)
  }
  if (e.sun > 0) { // the daylight: through the window, then further and further over the floor of the room
    const wx = e.x, foot = e.y - 58, far = foot + 6 + 150 * e.sun, a = 0.24 * e.sun; g.save(); g.globalCompositeOperation = "lighter";
    const q = g.createRadialGradient(wx, foot - 50, 8, wx, foot - 50, 40 + 300 * e.sun); if (q) { q.addColorStop(0, `rgba(251, 185, 84, ${0.2 * e.sun})`); q.addColorStop(0.55, `rgba(205, 104, 61, ${0.09 * e.sun})`); q.addColorStop(1, "rgba(158, 69, 57, 0)"); fill(q); }
    for (const [l, r] of [[-13, -1], [1, 13]]) { g.fillStyle = `rgba(251, 185, 84, ${a})`; g.beginPath(); g.moveTo(wx + l, foot - 66); g.lineTo(wx + r, foot - 66); g.lineTo(wx + r * 2.6 + 34 * e.sun, far); g.lineTo(wx + l * 2.6 + 34 * e.sun, far); g.closePath(); g.fill(); } // (two shafts, one for each half of the window)
    g.restore();
  }
  for (const j of e.jars) if (j.since != null && j.since < 0.9) glow(g, j.x, j.y - 7, 14 + 30 * Math.min(1, j.since * 3), 0.9 * (1 - j.since / 0.9)); // (free: from violet to teal)
  if (e.part === "bursts") e.words.forEach((w, i) => {
    const p = wordAt(w, i, e.t, mid, e.still); if (!p) return; const x = R(mid.x + p.x), y = R(mid.y + p.y);
    if (!e.still) for (let k = 5; k > 0; k--) { const q = wordAt(w, i, e.t - k * 0.07, mid); if (q) { g.globalAlpha = p.a * (1 - k / 7); g.fillStyle = k % 2 ? TEAL : MINT; g.fillRect(R(mid.x + q.x) + (k % 3) * 3 - 3, R(mid.y + q.y) + 6, 2, 2); } } // (its trail)
    if (p.out < 1) { g.globalAlpha = 1; glow(g, x, y + 7, 15, 0.9); g.fillStyle = MINT; g.fillRect(x - 2, y + 5, 5, 5); g.fillStyle = PALE; g.fillRect(x - 1, y + 6, 3, 3); return; } // (out of its jar it flies as a light; where it can be read, it opens)
    g.save(); g.globalAlpha = p.a; glow(g, x, y + 2, 40, 0.3);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) ink(w.t, x - 56 + dx, y - 12 + dy, 112, 20, { mid: true, colour: INK });
    ink(w.t, x - 56, y - 12, 112, 20, { mid: true, colour: e.t - w.at < JARS.out + 0.15 ? MINT : TEAL });
    if (w.m) { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1]]) ink(w.m, x - 56 + dx, y + 11 + dy, 112, 10, { mid: true, colour: INK }); ink(w.m, x - 56, y + 11, 112, 10, { mid: true, colour: PALE }); }
    g.restore();
  });
  if (e.part === "flees") {
    const m = manAt(e.t), [name, n, ms] = MAN[m.does], img = want(manFile(name)), since = (e.t - { kneels: 0, takes: FLEE.takes, looks: FLEE.looks, goes: FLEE.goes }[m.does]) * 1000, i = e.still ? (m.does === "takes" ? n - 1 : 0) : m.does === "takes" ? Math.min(n - 1, Math.floor(since / ms)) : Math.floor(since / ms) % n;
    const x = e.x + (e.still ? 0 : m.x), a = Math.min(1, e.t / 0.35, e.still ? (FLEE.goes + 1 - e.t) * 2 : 1); if (img && a > 0) { g.globalAlpha = a; g.fillStyle = `rgba(${DARK}, .4)`; g.beginPath(); g.ellipse(R(x), R(e.y) + 1, 11, 3, 0, 0, Math.PI * 2); g.fill(); g.drawImage(img, i * MAN.size, 0, MAN.size, MAN.size, R(x) - MAN.x, R(e.y) - MAN.y, MAN.size, MAN.size); if (m.does === "looks" || m.does === "goes") glow(g, x + 4, e.y - 16, 10, 0.4, "violet"); g.globalAlpha = 1; }
  }
  g.restore();
}

// ---------- the way home ----------
/** The colour the last picture ends in, and the clear screen opens from. */
export const LAST_COLOUR = "#fbb954";
const SIZE = 40, FOOT = 38, SITS = 9, FRONT = 0, SIDE = 3;
/** The Muffles of it, on the ground, under the light. */
export function homeGround(g, h, now, want) {
  const one = (id, frame, x, y, dir = 1) => {
    const img = want(`muffle/${id}.png`); if (!img) return; g.fillStyle = "rgba(20, 10, 38, .35)"; g.beginPath(); g.ellipse(R(x) + 1, R(y) + 1, 9, 3, 0, 0, Math.PI * 2); g.fill();
    g.save(); g.translate(R(x), R(y)); if (dir < 0) g.scale(-1, 1); g.drawImage(img, Math.min(frame, Math.floor(img.width / SIZE) - 1) * SIZE, 0, SIZE, SIZE, -SIZE / 2, -FOOT, SIZE, SIZE); g.restore();
  };
  if (h.zone) { const z = h.zones[h.part], up = h.still ? 0 : h.t > HOME_S.says ? Math.abs(Math.sin((h.t - HOME_S.says) * 6.5)) * 6 * clamp(1 - (h.t - HOME_S.says) / 0.95) : 0; one(z.who, h.t < HOME_S.wakes && !h.still ? SITS : FRONT, z.at.x, z.at.y - up); return; }
  for (const q of [...h.folk].sort((p, o) => p.y - o.y)) { const near = h.still || h.t > 0.5 + HOME_S.walk * 0.55 + q.born; one(q.id, near ? SIDE : FRONT, q.x, q.y - gladAt(h, q.born), near ? (q.x < h.to.x ? 1 : -1) : 1); }
}
/** The fog over a view, drawing off as it begins, and the word. */
export function homeOver(g, h, now, { want, ink, view }) {
  const fill = (style, a) => { if (a <= 0) return; g.save(); g.globalAlpha = Math.min(1, a); g.fillStyle = style; g.fillRect(view.x - 4, view.y - 4, view.w + 8, view.h + 8); g.restore(); };
  g.save(); g.imageSmoothingEnabled = false;
  if (h.zone || h.t < HOME_S.fog) {
    const k = ease(clamp(h.t / HOME_S.fog)), fog = want("adventure/ending/fog_bank.png"); fill("#6b3e75", (1 - k) * (h.part === 0 || h.zone ? 1 : 0.9));
    if (fog && !h.still) for (const [row, dir, y0] of [[0, 1, 0.42], [1, -1, 0.68], [2, 1, 0.95]]) { // (low banks, one over the other, each going its own way and sinking out of the picture)
      const y = view.y + view.h * (y0 + k * 0.75), slide = ((now / (46 + row * 14)) * dir + k * dir * 90) % 256; if (y - 34 > view.y + view.h) continue; g.globalAlpha = 1 - k * 0.55;
      for (let x = view.x - 512 + slide; x < view.x + view.w; x += 256) { if (x > view.x - 256) g.drawImage(fog, R(x), R(y) - 34); }
    }
    g.globalAlpha = 1;
  }
  if (h.zone) {
    const z = h.zones[h.part], w = z.word, end = { x: z.at.x, y: z.at.y - 46 }, u = h.still ? 1 : clamp((h.t - (HOME_S.says - HOME_S.flies)) / HOME_S.flies);
    if (w && u > 0) { const e = ease(u), from = { x: view.x + view.w * (h.part % 2 ? 0.86 : 0.14), y: view.y + 24 }, x = from.x + (end.x - from.x) * e, y = from.y + (end.y - from.y) * e - Math.sin(e * Math.PI) * 14, say = u >= 1;
      glow(g, x, y, say ? 44 : 30, 0.4); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1]]) ink(w.t, R(x) - 64 + dx, R(y) - 12 + dy, 128, 22, { mid: true, colour: INK }); ink(w.t, R(x) - 64, R(y) - 12, 128, 22, { mid: true, colour: TEAL });
      if (say && w.m) { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ink(w.m, R(x) - 64 + dx, R(y) - 24 + dy, 128, 10, { mid: true, colour: INK }); ink(w.m, R(x) - 64, R(y) - 24, 128, 10, { mid: true, colour: PALE }); } }
    fill("#6b3e75", clamp((h.t - (h.of - 0.35)) / 0.35));
  } else fill(LAST_COLOUR, ease(clamp((h.t - (h.of - HOME_S.fades)) / (HOME_S.fades - 0.15))));
  g.restore();
}
