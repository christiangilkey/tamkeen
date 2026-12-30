// The run's ending in the Archive, drawn (prototype last_ending; its parts: advending.js). The pictures are PixelLab's: the lit
// hall and the small old man (adventure/ending/), the great jar bursting (boss/collector_room/). Light and dark are code.
import { FLEE, WORDS } from "./advending.js";
import { HOME_S, gladAt } from "./advending-home.js";
import { ROOM_ART, ROOM_DIR } from "./collectorart.js";

export const ENDING_ART = ["adventure/ending/hall_lit.png", "adventure/ending/collector_flee.png", "adventure/ending/fog_bank.png"];
const HALL = { w: 224, h: 178, floor: 157, me: 150 }, MAN = { size: 48, x: 24, y: 40, n: 8, ms: 115 };
const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (k) => k * k * (3 - 2 * k), DARK = "46, 34, 47", GOLD = "#f9c22b", PALE = "#ffffff", INK = "#2e222f";
let rounds = null;
/** A soft round of warm light. */
function round() { if (rounds) return rounds; rounds = document.createElement("canvas"); rounds.width = rounds.height = 64; const g = rounds.getContext("2d"), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "rgba(251, 185, 84, 1)"); q.addColorStop(0.5, "rgba(251, 185, 84, .4)"); q.addColorStop(1, "rgba(251, 185, 84, 0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return rounds; }
const glow = (g, x, y, r, a) => { if (a <= 0) return; g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha *= Math.min(1, a); g.drawImage(round(), x - r, y - r, 2 * r, 2 * r); g.restore(); };
/** Where word `i` is, `t` s into its part, from the middle of the window: null while it isn't there. Two columns, so that two
 * words never lie over each other; with less movement they stand still, one after another. */
export function wordAt(i, t, still = false) {
  const k = (t - WORDS.from - i * WORDS.gap) / WORDS.lasts; if (k < 0 || k >= 1) return null;
  if (still) return { x: i % 2 ? 58 : -58, y: -62 + (Math.floor(i / 2) % 3) * 40, a: Math.min(1, k * 6, (1 - k) * 6) };
  return { x: (i % 2 ? 58 : -58) + Math.sin(i * 2.4) * 5, y: 40 - 122 * k, a: Math.min(1, k * 7, (1 - k) * 4) };
}
/** After the dark and every light, over everything in the window. `ink`: the word writer (advboss-dress.js); `twin`: the
 * player's creature's picture now; `view`: {x, y, w, h}, the window on the world. */
export function drawEnding(g, v, now, { want, ink, twin = null, view }) {
  const e = v.adv && v.adv.ending; if (!e) return;
  const mx = view.x + view.w / 2, my = view.y + view.h / 2, fill = (style) => { g.fillStyle = style; g.fillRect(view.x - 4, view.y - 4, view.w + 8, view.h + 8); };
  for (const f of ENDING_ART) want(f); // (asked for as he falls, so that they are in)
  g.save(); g.imageSmoothingEnabled = false;
  if (e.part === "falls") { // (the picture closes round him)
    const k = ease(clamp(e.t / 1.2)) * 0.62, q = g.createRadialGradient(e.x, e.y - 34, 40, e.x, e.y - 34, 170); q.addColorStop(0, `rgba(${DARK}, 0)`); q.addColorStop(1, `rgba(${DARK}, ${k})`); fill(q);
  }
  if (e.part === "bursts" || (e.part === "flees" && e.t < FLEE.wakes + FLEE.light)) {
    const all = Math.max(1, e.jars.length), open = e.part === "flees" ? all : e.jars.filter((j) => j.since != null).length;
    g.save(); g.globalCompositeOperation = "lighter"; fill(`rgba(158, 69, 57, ${(0.26 * open) / all})`); g.restore(); // (the hall grows light, jar by jar)
    const jar = want(`${ROOM_DIR}great_jar.png`), A = ROOM_ART.great_jar;
    for (const j of e.jars) { const s = e.part === "flees" ? 9 : j.since; if (s == null) continue; glow(g, j.x, j.y - 24, 46, 0.5 * Math.max(0.35, 1 - s)); if (!j.own && jar && s < 0.32 && !e.still) g.drawImage(jar, 3 * A.w, 0, A.w, A.h, R(j.x) - A.at[0], R(j.y) - A.at[1] + 10, A.w, A.h); }
  }
  if (e.part === "bursts") {
    e.words.forEach((w, i) => {
      const p = wordAt(i, e.t, e.still); if (!p) return; const x = R(mx + p.x), y = R(my + p.y); g.save(); g.globalAlpha = p.a; glow(g, x, y + 4, 40, 0.35);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1]]) ink(w.t, x - 56 + dx, y - 12 + dy, 112, 20, { mid: true, colour: INK });
      ink(w.t, x - 56, y - 12, 112, 20, { mid: true, colour: GOLD });
      if (w.m) { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ink(w.m, x - 56 + dx, y + 11 + dy, 112, 10, { mid: true, colour: INK }); ink(w.m, x - 56, y + 11, 112, 10, { mid: true, colour: PALE }); }
      g.restore();
    });
  }
  if (e.part === "flees") {
    const man = want("adventure/ending/collector_flee.png"), hall = want("adventure/ending/hall_lit.png"), lit = ease(clamp((e.t - FLEE.wakes) / FLEE.light));
    const walk = (x, y, step, a = 1) => { if (!man || a <= 0) return; g.save(); g.globalAlpha *= a; g.drawImage(man, (e.still ? 0 : Math.floor(step) % MAN.n) * MAN.size, 0, MAN.size, MAN.size, R(x) - MAN.x, R(y) - MAN.y, MAN.size, MAN.size); g.restore(); };
    if (lit < 1) walk(e.x + (e.still ? 0 : Math.max(0, e.t - 0.5) * 22), e.y + 4, Math.max(0, e.t - 0.5) * 1000 / MAN.ms, clamp(e.t / 0.4)); // (out of the cloak that lies there)
    if (lit > 0) {
      g.globalAlpha = lit; fill(INK);
      if (hall) {
        const x0 = R(mx - HALL.w / 2), y0 = R(my - HALL.h / 2); g.drawImage(hall, x0, y0);
        const mine = twin && twin(now, false, e.still); if (mine && mine.img) { g.fillStyle = "rgba(46, 34, 47, .4)"; g.beginPath(); g.ellipse(x0 + 52, y0 + HALL.me + 1, 15, 4, 0, 0, Math.PI * 2); g.fill(); g.drawImage(mine.img, x0 + 52 - (mine.img.width >> 1), y0 + HALL.me - mine.tall); }
        const s = e.t - FLEE.wakes; g.save(); g.beginPath(); g.rect(x0, y0, HALL.w, HALL.h); g.clip(); walk(x0 + (e.still ? 150 : FLEE.from + Math.max(0, s) * FLEE.speed), y0 + HALL.floor, (s * 1000) / MAN.ms, e.still ? clamp((3.2 - s) * 1.5) : 1); g.restore();
      }
    }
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
      glow(g, x, y, say ? 44 : 30, 0.4); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1]]) ink(w.t, R(x) - 64 + dx, R(y) - 12 + dy, 128, 22, { mid: true, colour: INK }); ink(w.t, R(x) - 64, R(y) - 12, 128, 22, { mid: true, colour: say ? GOLD : PALE });
      if (say && w.m) { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ink(w.m, R(x) - 64 + dx, R(y) - 24 + dy, 128, 10, { mid: true, colour: INK }); ink(w.m, R(x) - 64, R(y) - 24, 128, 10, { mid: true, colour: PALE }); } }
    fill("#6b3e75", clamp((h.t - (h.of - 0.35)) / 0.35));
  } else fill(LAST_COLOUR, ease(clamp((h.t - (h.of - HOME_S.fades)) / (HOME_S.fades - 0.15))));
  g.restore();
}
