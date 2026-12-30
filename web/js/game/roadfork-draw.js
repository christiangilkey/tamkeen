// The fork in the road, drawn (prototype road_fork; its ground: roadfork.js): what each zone breathes over its own road, and
// the wagon the creature rides. Built from the zones' own pictures; the light is code.
import { calm as still } from "./daylight-ui.js";
import { covered } from "./roadfork-run.js";

const R = Math.round, roll = (a, b) => { let h = Math.imul(a * 374761393 + b * 668265263 + 7, 1274126177); h ^= h >>> 13; return ((Math.imul(h, 1103515245) >>> 8) & 1023) / 1023; };
/** A soft round of light or fog (made once for each colour, then only drawn). */
const ROUNDS = new Map();
function round(rgb) {
  if (ROUNDS.has(rgb)) return ROUNDS.get(rgb);
  const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = c.height = 64; const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, `rgba(${rgb}, 1)`); q.addColorStop(0.55, `rgba(${rgb}, 0.55)`); q.addColorStop(1, `rgba(${rgb}, 0)`); g.fillStyle = q; g.fillRect(0, 0, 64, 64); ROUNDS.set(rgb, c); return c;
}
const puff = (g, x, y, r, rgb, a, flat = 0.6) => { if (a <= 0) return; g.save(); g.globalAlpha *= Math.min(1, a); g.imageSmoothingEnabled = true; g.drawImage(round(rgb), x - r, y - r * flat, 2 * r, 2 * r * flat); g.restore(); };
const at = (way, k) => { // (a point along a way, 0 at the parting .. 1 at the top)
  const seg = way.slice(1).map((p, i) => Math.hypot(p.x - way[i].x, p.y - way[i].y)), all = seg.reduce((a, b) => a + b, 0); let d = k * all;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const u = d / seg[i]; return { x: way[i].x + (way[i + 1].x - way[i].x) * u, y: way[i].y + (way[i + 1].y - way[i].y) * u }; } d -= seg[i]; }
  return way[way.length - 1];
};
/** Each side's own colour of the hour, deeper the farther up, the colours running into one another between the roads: worked out once
 * for a fork, a point for every 8 px, and laid over the picture softly. */
const HOURS = new WeakMap(), HW = 60, HH = 46;
function hour(g, f) {
  let c = HOURS.get(f);
  if (!c) {
    c = document.createElement("canvas"); c.width = HW; c.height = HH; const q = c.getContext("2d");
    for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
      const X = f.part.x + (x - HW / 2) * 8 + 4, Y = f.y0 * 16 - 64 + y * 8 + 4, up = Math.max(0, Math.min(1, (f.part.y + 8 - Y) / 130)); let sum = 0; const rgb = [0, 0, 0];
      f.ways.forEach((w, i) => { const [tone, most] = TONES[f.sides[i]] || TONES.willow, k = Math.exp(-Math.abs(X - acrossAt(w, Y)) / (f.ways.length > 2 ? 12 : 20)) + 1e-6; sum += k; tone.forEach((v, n) => { rgb[n] += k * (255 - (255 - v) * most * up); }); });
      q.fillStyle = `rgb(${rgb.map((v) => R(v / sum)).join(", ")})`; q.fillRect(x, y, 1, 1);
    }
    HOURS.set(f, c);
  }
  g.save(); g.globalCompositeOperation = "multiply"; g.imageSmoothingEnabled = true; g.drawImage(c, f.part.x - HW * 4, f.y0 * 16 - 64, HW * 8, HH * 8); g.restore();
}
/** A way's middle at height `y`. */
const acrossAt = (way, y) => { for (let i = 1; i < way.length; i++) if (y >= way[i].y) { const a = way[i - 1], b = way[i]; return a.x + (b.x - a.x) * Math.max(0, Math.min(1, (a.y - y) / (a.y - b.y || 1))); } return way[way.length - 1].x; };
const TONES = { fog: [[104, 72, 150], 0.85], mistmere: [[84, 116, 220], 0.85], ember: [[255, 176, 132], 0.45], pass: [[206, 224, 255], 0.5], willow: [[214, 255, 206], 0.35], shore: [[255, 236, 190], 0.4], wells: [[255, 190, 140], 0.5], storm: [[126, 146, 190], 0.75], grotto: [[126, 132, 224], 0.8],
  dungeon: [[96, 130, 150], 0.85], fort: [[220, 150, 120], 0.6], mines: [[150, 110, 90], 0.85], archive: [[150, 120, 170], 0.75], market: [[255, 196, 120], 0.55], steps: [[210, 222, 255], 0.45], sealed: [[140, 130, 170], 0.7] };
/** What drifts in each zone's air: [how many, colours, px it moves up (minus: falls), size]. */
const MOTES = { willow: [16, ["#fbff86", "#cddf6c"], 30, 1], shore: [12, ["#ffffff", "#8fd3ff"], 14, 1], wells: [16, ["#fbb954", "#e6904e"], 12, 1], storm: [70, ["#8fd3ff", "#c7dcd0"], -190, 1], grotto: [20, ["#8ff8e2", "#a884f3"], 26, 2],
  dungeon: [22, ["#8fd3ff", "#4d9be6"], -90, 1], fort: [20, ["#fb6b1d", "#f9c22b"], 70, 1], mines: [16, ["#f9c22b", "#fbb954"], 24, 1], archive: [18, ["#ffffff", "#ead4aa"], -36, 2], market: [16, ["#f9c22b", "#fbff86"], 22, 2], steps: [60, ["#ffffff"], -170, 1], sealed: [10, ["#fbff86"], 18, 1] };
/** Light standing in a zone's distance, over its road: [colour, reach, strength]. */
const GLOWS = { grotto: ["143, 248, 226", 90, 0.4], fort: ["251, 107, 29", 80, 0.35], mines: ["249, 194, 43", 60, 0.4], market: ["251, 185, 84", 95, 0.5], archive: ["168, 132, 243", 80, 0.35], shore: ["251, 255, 134", 80, 0.35], portal: ["168, 132, 243", 80, 0.75] };
/** On the ground: the moon lying in the black water, the glow of the lava. */
export function forkGround(g, adv, now, want) {
  const f = adv.fork, t = still() ? 0 : now; wagon(g, f, t, want, false);
  f.ways.forEach((way, i) => { const left = way[way.length - 1].x < f.part.x, o = left ? -1 : 1;
    if (f.sides[i] === "ember") { const p = poolOf(f, i, o); puff(g, p.x, p.y, 86, "251, 107, 29", 0.45 + 0.06 * Math.sin(t / 700), 0.8); if (adv.glows) adv.glows.push({ x: p.x, y: p.y, r: 110, k: 0.8 }); }
  });
}
const poolOf = (f, i, o) => { const [, , dx, cy] = f.pools[i]; const p = f.ways[i], y = (f.y0 + cy) * 16; let x = p[p.length - 1].x; for (let k = 1; k < p.length; k++) if (y <= p[k - 1].y && y >= p[k].y) x = p[k - 1].x + ((p[k].x - p[k - 1].x) * (p[k - 1].y - y)) / (p[k - 1].y - p[k].y || 1); return { x: x + o * dx * 16, y }; };
export function forkOver(g, adv, v, now, want) {
  const f = adv.fork, t = still() ? 0 : now;
  hour(g, f);
  f.ways.forEach((way, i) => {
    const kind = f.sides[i], o = way[way.length - 1].x < f.part.x ? -1 : 1; 
    const mo = MOTES[kind], gl = GLOWS[f.roads && f.roads[i] && f.roads[i].portal ? "portal" : kind];
    if (gl) { const p = at(way, 0.86); puff(g, p.x, p.y, gl[1] + 5 * Math.sin(t / 800 + i), gl[0], gl[2], 0.9); }
    if (mo) { const [n, cs, up, z] = mo; for (let k = 0; k < n; k++) { const u = (roll(k, 1) + (t / 5200) * (0.7 + 0.6 * roll(k, 2)) * (Math.abs(up) > 100 ? 3 : 1)) % 1, p = at(way, 0.3 + 0.7 * roll(k, 3)); g.globalAlpha = Math.min(1, u * 5, (1 - u) * 4) * 0.9; g.fillStyle = cs[k % cs.length]; const w = k % 3 ? 1 : z; g.fillRect(R(p.x + (roll(k, 4) - 0.5) * (f.sides.length > 2 ? 90 : 150) + Math.sin(t / 700 + k) * 5), R(p.y + (up > 0 ? 14 : -90) - u * up), w, up < -100 ? 4 : w); } g.globalAlpha = 1; }
    if (kind === "fog") {
      const x0 = f.ways.length > 2 ? way[way.length - 1].x : f.part.x + o * 74, half = f.ways.length > 2 ? 26 : 62; // a wall of fog that rolls over the road: nothing behind it to be seen, its edge loose
      for (let r = 0; r < 8; r++) for (let k = 0; k < 6; k++) { const q = roll(k, r), y = (f.y0 - 0.6 + r * 0.82) * 16 + Math.sin(t / 1900 + k + r) * 4, x = x0 + ((k + 0.5) / 3 - 1) * half + (q - 0.5) * 16 + Math.sin(t / 3100 + r * 2 + k) * 7, low = r > 5; puff(g, x, y, (f.ways.length > 2 ? 26 : 38) + q * 12, low ? (k % 2 ? "107, 62, 117" : "144, 94, 169") : (k + r) % 3 ? "62, 53, 70" : "107, 62, 117", low ? 0.75 : 1, 0.85); }
      for (let k = 0; k < 16; k++) { const u = (roll(k, 1) + t / 21000) % 1, p = at(way, 0.55 - u * 0.45); puff(g, p.x + (roll(k, 2) - 0.5) * 70 * (1 - u * 0.5), p.y + 8, 30 - 12 * u, k % 3 ? "107, 62, 117" : "144, 94, 169", Math.min(1, u * 5) * 0.62 * (1 - u), 0.55); } // (tongues of it down the road)
      const e = at(way, 0.6); if (Math.floor(t / 2600) % 4 !== 3) for (const dx of [-8, 6]) { g.fillStyle = "#fbff86"; g.fillRect(R(e.x + dx), R(e.y), 3, 2); }
    } else if (kind === "mistmere") {
      if (f.ways.length < 3) moon(g, poolOf(f, i, o), t);
      for (let k = 0; k < 11; k++) { const p = at(way, 0.24 + 0.07 * k); puff(g, p.x + (roll(k, 4) - 0.5) * 110 + Math.sin(t / 2600 + k) * 10, p.y + 6, 44 + roll(k, 5) * 22, k % 2 ? "143, 211, 255" : "155, 171, 178", 0.3, 0.26); } // (mist lying along the ground)
      const w = want("adventure/fx/wisps.png"); if (w) for (let k = 0; k < 7; k++) { const u = (roll(k, 6) + t / 22000) % 1, p = at(way, 0.15 + 0.8 * u), fr = (Math.floor(t / 180) + k) % 4; g.globalAlpha = Math.min(1, u * 5, (1 - u) * 5) || 0; const x = R(p.x - 8 + (roll(k, 7) - 0.5) * 74), y = R(p.y - 18 + Math.sin(t / 900 + k * 2) * 4); puff(g, x + 8, y + 8, 14, "190, 214, 255", 0.4, 1); g.drawImage(w, fr * 16, 0, 16, 16, x, y, 16, 16); g.globalAlpha = 1; } // (they drift up the road, as if to show it)
    } else if (kind === "ember") {
      for (let k = 0; k < 26; k++) { const u = (roll(k, 1) + t / (4200 + 900 * roll(k, 2))) % 1, p = at(way, 0.25 + 0.75 * roll(k, 3)); g.globalAlpha = Math.min(1, u * 6, (1 - u) * 3); g.fillStyle = k % 3 ? "#fb6b1d" : "#f9c22b"; const z = k % 4 ? 1 : 2; g.fillRect(R(p.x + (roll(k, 4) - 0.5) * 170 + Math.sin(t / 500 + k) * 5), R(p.y + 20 - u * 80), z, z); } g.globalAlpha = 1;
    } else if (kind === "pass") {
      for (let k = 0; k < 90; k++) { const u = (roll(k, 1) + t / (5200 + 2400 * roll(k, 2))) % 1, far = roll(k, 3), y = f.y0 * 16 - 20 + u * 190, x = f.part.x + o * (24 + far * 150) + Math.sin(t / 900 + k) * 6 - u * 22; if ((o > 0 ? x - f.part.x : f.part.x - x) < 14 + u * 40) continue; g.globalAlpha = 0.9 * (1 - u * 0.7); g.fillStyle = "#ffffff"; const z = k % 3 ? 1 : 2; g.fillRect(R(x), R(y), z, z); } g.globalAlpha = 1;
    }
  });
  f.ways.forEach((way, i) => post(g, f, way, i, want));
  wagon(g, f, t, want, true);
  const c = coveredBy(f); // (the chosen place's own light or fog closes over the picture)
  if (c > 0) { const k = f.sides[f.pick], [rgb] = TONES[k] || TONES.willow, e = f.eye; g.globalAlpha = c; g.fillStyle = `rgb(${(k === "fog" ? [98, 74, 142] : rgb).join(", ")})`; g.fillRect(R(e.x - 400), R(e.y - 400), 800, 800); g.globalAlpha = 1; }
}
const coveredBy = (f) => (f.pick == null || f.roads == null ? 0 : covered(f));
/** The moon, big and low, lying on the black water, its light broken below it. */
function moon(g, p, t) {
  puff(g, p.x, p.y, 74, "143, 211, 255", 0.5, 0.9); const r = 21, y0 = p.y - 8;
  for (let y = -r; y <= r; y++) { const w = Math.sqrt(r * r - y * y), s = y > 8 ? Math.round(Math.sin(y * 0.9 + t / 420) * 2) : 0; if (y > 10 && (y + Math.floor(t / 300)) % 4 === 0) continue; g.fillStyle = "#c7dcd0"; g.fillRect(R(p.x - w + s), R(y0 + y), R(2 * w), 1); g.fillStyle = "#ffffff"; const v = Math.sqrt(Math.max(0, r * r - (y + 1) ** 2)) - 3; if (v > 0 && y < 12) g.fillRect(R(p.x - v + s - 1), R(y0 + y), R(2 * v - 3), 1); }
  g.fillStyle = "#9babb2"; for (const [x, y, w, h] of [[-11, -9, 7, 4], [-9, -10, 3, 6], [4, -3, 8, 5], [6, -4, 4, 7], [-6, 4, 5, 3], [8, -13, 4, 3]]) g.fillRect(R(p.x + x), R(y0 + y), w, h);
  for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(199, 220, 208, ${0.85 - k * 0.11})`; const w = 13 - k * 1.8; g.fillRect(R(p.x - w + Math.sin(t / 500 + k * 2) * 3), R(y0 + r + 3 + k * 4), R(2 * w), k < 3 ? 2 : 1); }
}
/** A signpost beside the road, its word on a board (the rest stands on the button below). */
function post(g, f, way, i, want) {
  const im = want("adventure/things/signpost.png"), L = f.labels && f.labels[i], n = f.ways.length, end = way[way.length - 1].x, left = end < f.part.x - 8, midst = n > 2 && Math.abs(end - f.part.x) < 60, p = at(way, midst ? (n > 3 ? 0.5 : 0.62) : 0.3); // (each beside its own road, never over another's board)
  const x = R(Math.max(f.part.x - 91, Math.min(f.part.x + 91, p.x + (left ? -50 : midst ? 40 : 50)))), y = R(p.y + (midst ? 26 : 40));
  if (im) { g.save(); g.translate(x, 0); if (left) g.scale(-1, 1); g.drawImage(im, -16, y - 48); g.restore(); }
  if (!L) return;
  g.font = L.ar ? "700 15px 'Noto Naskh Arabic', serif" : "11px 'Pixelify Sans', sans-serif"; if (L.font) g.font = L.font;
  const board = want("adventure/things/word_board_wood.png"), bx = x - 32, by = y - 70; // (the word in dark ink, made smaller until it fits the board's face)
  if (board) g.drawImage(board, bx, by);
  let px = L.ar || L.kind === "fog" ? 17 : 13; const face = (n) => { g.font = L.ar ? `700 ${n}px 'Noto Naskh Arabic', serif` : `${n}px 'Pixelify Sans', sans-serif`; }; face(px); while (px > 6 && g.measureText(L.title).width > 54) face(--px);
  g.fillStyle = "#2e222f"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(L.kind === "fog" ? "?" : L.title, x, by + 14, 56); g.textAlign = "start"; g.textBaseline = "alphabetic";
}
// The wagon (PixelLab, 2026-12-29): the creature stands in it, so its back board and lower wheels are drawn once more over the
// creature. While it turns, the board lies aslant: cut here along its upper rim, a line for each picture [x, y, x, y].
const RIM = { left: [[27, 43, 60, 40], [32, 46, 66, 36], [33, 48, 67, 35], [37, 45, 68, 34]], right: [[24, 39, 60, 43], [23, 36, 60, 48], [20, 32, 57, 45], [18, 29, 54, 44]] };
function wagon(g, f, t, want, front) {
  const w = f.wagon; if (!w) return;
  const x = R(w.x), y = R(w.y), step = Math.floor((f.went || 0) / 5), way = f.way || (f.pick != null ? f.ways[f.pick] : null), aside = way && f.st !== "asks" && f.st !== "rolls" && f.st !== "back" ? Math.sign(way[way.length - 1].x - f.part.x) * (Math.abs(way[way.length - 1].x - f.part.x) > 24 ? 1 : 0) : 0;
  if (!front && f.moves && !still()) for (const s of [-24, 24]) for (let k = 0; k < 5; k++) { const u = ((t / 420 + k / 5 + (s > 0 ? 0.1 : 0)) % 1); g.globalAlpha = 0.6 * (1 - u); g.fillStyle = k % 2 ? "#ab947a" : "#c7b08b"; const z = 2 + R(u * 3); g.fillRect(R(x + s + Math.sin(k * 2.3) * 5 * (0.4 + u) - z / 2), R(y + 2 + u * 12 - z / 2), z, z); g.globalAlpha = 1; } // (dust behind the wheels)
  if (aside) {
    const side = aside < 0 ? "left" : "right", im = want(`adventure/things/wagon_turn_${side}.png`); if (!im) return;
    const start = f.way && f.st === "takes" ? Math.min(3, Math.floor(f.t / 0.16)) : f.st === "door" ? Math.min(2, Math.floor(f.t / 0.2)) : 2, [ax, ay, bx, by] = RIM[side][start], X = x - 42, Y = y - 64; g.save();
    if (front) { const m = (by - ay) / (bx - ax); g.beginPath(); g.moveTo(X, Y + ay - m * ax); g.lineTo(X + 88, Y + ay + m * (88 - ax)); g.lineTo(X + 88, Y + 68); g.lineTo(X, Y + 68); g.closePath(); g.clip(); }
    g.drawImage(im, start * 88, 0, 88, 68, X, Y, 88, 68); g.restore();
  } else {
    const n = f.moves ? step % 4 : 0, im = want(`adventure/things/wagon_roll${front ? "_front" : ""}.png`); if (!im) return;
    g.drawImage(im, n * 72, 0, 72, 64, x - 34, y - 60, 72, 64);
    if (front) puff(g, x + 23, y - 43, 26, "251, 185, 84", 0.35 + 0.04 * Math.sin(t / 260), 1); // (its lantern)
  }
}
