// The fork in the road, drawn (prototype road_fork; its ground: roadfork.js): what each zone breathes over its own road, and
// the wagon the creature rides. Built from the zones' own pictures; the light is code.
import { calm as still } from "./daylight-ui.js";
import { covered } from "./roadfork-run.js";

const R = Math.round, roll = (a, b) => { let h = Math.imul(a * 374761393 + b * 668265263 + 7, 1274126177); h ^= h >>> 13; return ((Math.imul(h, 1103515245) >>> 8) & 1023) / 1023; };
/** A soft round of light or fog. */
const puff = (g, x, y, r, rgb, a, flat = 0.6) => { g.save(); g.translate(x, y); g.scale(1, flat); const c = g.createRadialGradient(0, 0, 0, 0, 0, r); c.addColorStop(0, `rgba(${rgb}, ${a})`); c.addColorStop(0.55, `rgba(${rgb}, ${a * 0.55})`); c.addColorStop(1, `rgba(${rgb}, 0)`); g.fillStyle = c; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); };
const at = (way, k) => { // (a point along a way, 0 at the parting .. 1 at the top)
  const seg = way.slice(1).map((p, i) => Math.hypot(p.x - way[i].x, p.y - way[i].y)), all = seg.reduce((a, b) => a + b, 0); let d = k * all;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const u = d / seg[i]; return { x: way[i].x + (way[i + 1].x - way[i].x) * u, y: way[i].y + (way[i + 1].y - way[i].y) * u }; } d -= seg[i]; }
  return way[way.length - 1];
};
/** The side's own colour of the hour, deeper the farther up. */
function hour(g, f, i, rgb, most) {
  const x0 = f.x0 * 16 - 64, w = 30 * 16 + 128, mid = f.part.x, left = f.ways[i][f.ways[i].length - 1].x < mid, y0 = f.y0 * 16 - 64;
  const c = g.createLinearGradient(mid, f.part.y + 24, left ? mid - 100 : mid + 100, f.part.y - 90);
  c.addColorStop(0, "rgba(255, 255, 255, 1)"); c.addColorStop(0.3, `rgba(${rgb.map((v) => R(255 - (255 - v) * most * 0.5)).join(", ")}, 1)`); c.addColorStop(1, `rgba(${rgb.map((v) => R(255 - (255 - v) * most)).join(", ")}, 1)`);
  g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = c; g.beginPath(); g.rect(left ? x0 : mid, y0, left ? mid - x0 : w / 2, 26 * 16 + 128); g.fill(); g.restore();
}
const TONES = { fog: [[132, 96, 196], 0.7], mistmere: [[70, 104, 216], 0.95], ember: [[255, 168, 120], 0.55], pass: [[206, 224, 255], 0.5], willow: [[214, 255, 206], 0.35], shore: [[255, 236, 190], 0.4], wells: [[255, 190, 140], 0.5], storm: [[126, 146, 190], 0.75], grotto: [[126, 132, 224], 0.8],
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
    if (f.sides[i] === "mistmere") {
      const p = poolOf(f, i, o); puff(g, p.x, p.y, 70, "143, 211, 255", 0.4, 0.8);
      for (let y = -20; y <= 20; y++) { const w = Math.sqrt(400 - y * y), cut = y > 3 && (y + Math.floor(t / 260)) % 6 === 0; if (cut) continue; const s = y > 3 ? Math.sin(y * 0.9 + t / 420) * 2.4 : 0; g.fillStyle = y < -9 ? "#ffffff" : "#c7dcd0"; g.fillRect(R(p.x - w + s), R(p.y + y * 0.8), R(2 * w), 1); }
      g.fillStyle = "#9babb2"; for (const [x, y, w, h] of [[-9, -8, 5, 3], [4, -3, 7, 4], [-5, 2, 4, 2], [8, -10, 3, 2]]) g.fillRect(R(p.x + x), R(p.y + y), w, h);
      for (let k = 0; k < 5; k++) { g.fillStyle = "rgba(199, 220, 208, 0.75)"; const w = 10 - k * 1.5; g.fillRect(R(p.x - w + Math.sin(t / 500 + k * 2) * 4), R(p.y + 20 + k * 4), R(2 * w), 1); } // (its light, broken on the water below it)
    } else if (f.sides[i] === "ember") { const p = poolOf(f, i, o); puff(g, p.x, p.y, 86, "251, 107, 29", 0.45 + 0.06 * Math.sin(t / 700), 0.8); if (adv.glows) adv.glows.push({ x: p.x, y: p.y, r: 110, k: 0.8 }); }
  });
}
const poolOf = (f, i, o) => { const [, , dx, cy] = f.pools[i]; const p = f.ways[i], y = (f.y0 + cy) * 16; let x = p[p.length - 1].x; for (let k = 1; k < p.length; k++) if (y <= p[k - 1].y && y >= p[k].y) x = p[k - 1].x + ((p[k].x - p[k - 1].x) * (p[k - 1].y - y)) / (p[k - 1].y - p[k].y || 1); return { x: x + o * dx * 16, y }; };
export function forkOver(g, adv, v, now, want) {
  const f = adv.fork, t = still() ? 0 : now;
  f.ways.forEach((way, i) => {
    const kind = f.sides[i], tone = TONES[kind], o = way[way.length - 1].x < f.part.x ? -1 : 1; if (f.sides.length < 3) hour(g, f, i, ...tone); else wash(g, way, ...tone);
    const mo = MOTES[kind], gl = GLOWS[f.roads && f.roads[i] && f.roads[i].portal ? "portal" : kind];
    if (gl) { const p = at(way, 0.86); puff(g, p.x, p.y, gl[1] + 5 * Math.sin(t / 800 + i), gl[0], gl[2], 0.9); }
    if (mo) { const [n, cs, up, z] = mo; for (let k = 0; k < n; k++) { const u = (roll(k, 1) + (t / 5200) * (0.7 + 0.6 * roll(k, 2)) * (Math.abs(up) > 100 ? 3 : 1)) % 1, p = at(way, 0.3 + 0.7 * roll(k, 3)); g.globalAlpha = Math.min(1, u * 5, (1 - u) * 4) * 0.9; g.fillStyle = cs[k % cs.length]; const w = k % 3 ? 1 : z; g.fillRect(R(p.x + (roll(k, 4) - 0.5) * (f.sides.length > 2 ? 90 : 150) + Math.sin(t / 700 + k) * 5), R(p.y + (up > 0 ? 14 : -90) - u * up), w, up < -100 ? 4 : w); } g.globalAlpha = 1; }
    if (kind === "fog") {
      const x0 = o < 0 ? f.x0 * 16 - 16 : f.part.x + 10, w = f.part.x - f.x0 * 16 + 6; // a wall of fog that rolls over the road: nothing behind it to be seen
      for (let r = 0; r < 6; r++) for (let k = 0; k < 9; k++) { const q = roll(k, r), y = (f.y0 - 1 + r * 1.15) * 16 + Math.sin(t / 1900 + k + r) * 4, x = x0 + ((k + q * 0.8) / 8.4) * w + Math.sin(t / 3100 + r * 2 + k) * 8, inner = o < 0 ? (f.part.x - x) / 110 : (x - f.part.x) / 110; puff(g, x, y, 40 + q * 14, r % 3 === 0 ? "144, 94, 169" : k % 3 ? "107, 62, 117" : "168, 132, 243", Math.min(0.95, Math.max(0, inner + 0.25 - r * 0.02)), 0.85); }
      for (let k = 0; k < 16; k++) { const u = (roll(k, 1) + t / 21000) % 1, p = at(way, 0.62 - u * 0.52); puff(g, p.x + (roll(k, 2) - 0.5) * 70 * (1 - u * 0.5), p.y + 8, 30 - 12 * u, k % 3 ? "144, 94, 169" : "168, 132, 243", Math.min(1, u * 5) * 0.62 * (1 - u), 0.55); } // (tongues of it down the road)
      const e = at(way, 0.66); if (Math.floor(t / 2600) % 4 !== 3) for (const dx of [-8, 6]) { g.fillStyle = "#fbff86"; g.fillRect(R(e.x + dx), R(e.y), 3, 2); }
    } else if (kind === "mistmere") {
      const im = want("adventure/fx/mist.png"); if (im) for (let k = 0; k < 9; k++) { const p = at(way, 0.46 + 0.065 * k); g.globalAlpha = 0.42; g.drawImage(im, R(p.x - 32 + (roll(k, 4) - 0.5) * 130 + Math.sin(t / 2600 + k) * 8), R(p.y - 8)); g.globalAlpha = 1; }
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
/** Three roads or more: each one's colour along it alone. */
function wash(g, way, rgb, most) { g.save(); g.globalCompositeOperation = "multiply"; for (let k = 3; k <= 10; k++) { const p = at(way, k / 10), a = most * 0.5 * Math.min(1, (k - 2) / 4); puff(g, p.x, p.y, 62, rgb.join(", "), a, 0.9); } g.restore(); }
/** A signpost beside the road, its word on a board (the rest stands on the button below). */
function post(g, f, way, i, want) {
  const im = want("adventure/things/signpost.png"), L = f.labels && f.labels[i], n = f.ways.length, end = way[way.length - 1].x, left = end < f.part.x - 8, midst = n > 2 && Math.abs(end - f.part.x) < 60, p = at(way, midst ? (n > 3 ? 0.5 : 0.62) : 0.3); // (each beside its own road, never over another's board)
  const x = R(Math.max(f.part.x - 116, Math.min(f.part.x + 116, p.x + (left ? -50 : midst ? 40 : 50)))), y = R(p.y + (midst ? 26 : 40));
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
