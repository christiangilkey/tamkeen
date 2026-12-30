// The fork in the road, drawn (prototype road_fork; its ground: roadfork.js): what each zone breathes over its own road, and
// the wagon the creature rides. Built from the zones' own pictures; the light is code.
import { calm as still } from "./daylight-ui.js";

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
export function forkGround(g, adv, now, want) {
  const f = adv.fork;
  f.ways.forEach((way, i) => { if (f.sides[i] === "mistmere") for (const k of [0.5, 0.72, 0.95]) { const p = at(way, k); puff(g, p.x, p.y, 46, "160, 196, 255", 0.34); } }); // (moonlight lying on the road)
}
export function forkOver(g, adv, v, now, want) {
  const f = adv.fork, t = still() ? 0 : now;
  f.ways.forEach((way, i) => {
    const left = way[way.length - 1].x < f.part.x;
    if (f.sides[i] === "fog") {
      hour(g, f, i, [132, 88, 190], 0.95);
      for (let k = 0; k < 26; k++) { // it rolls down the road toward the parting, thinner as it comes
        const u = (roll(k, 1) + t / 26000) % 1, p = at(way, 1 - u * 0.92), wide = (12 + 44 * (1 - u)) * (roll(k, 2) - 0.5) * 2, a = Math.min(1, u * 6) * (0.5 - 0.34 * u);
        puff(g, p.x + wide, p.y + (roll(k, 3) - 0.5) * 26 + Math.sin(t / 1700 + k) * 3, 22 + 24 * (1 - u), k % 4 === 0 ? "234, 173, 237" : k % 4 === 1 ? "199, 220, 208" : "168, 132, 243", a);
      }
      for (const [dx, k, r] of [[0, 0.62, 58], [-34, 0.6, 46], [30, 0.6, 40], [0, 0.72, 70]]) { const p = at(way, k); puff(g, p.x + dx, p.y + 6, r, "168, 132, 243", 0.75, 0.8); } // (where it goes can't be seen)
      const top = at(way, 0.5); for (const [dx, s] of [[-7, 0], [6, 0]]) { g.fillStyle = Math.floor(t / 2600) % 4 === 3 ? "rgba(255,255,255,0)" : "#fbff86"; g.fillRect(R(top.x + dx), R(top.y - 6), 2, 2); }
    } else if (f.sides[i] === "mistmere") {
      hour(g, f, i, [60, 92, 200], 0.95);
      const m = { x: way[way.length - 1].x + (left ? -20 : 20), y: f.eye.y - 100 };
      g.save(); g.globalCompositeOperation = "screen"; puff(g, m.x, m.y, 150, "143, 180, 255", 0.6, 1);
      for (const [a, b] of [[-46, 24], [-8, 30], [34, 22]]) { const c = g.createLinearGradient(m.x, m.y - 40, m.x - 60, m.y + 170); c.addColorStop(0, "rgba(190, 214, 255, 0.34)"); c.addColorStop(1, "rgba(190, 214, 255, 0)"); g.fillStyle = c; g.beginPath(); g.moveTo(m.x + a, m.y - 60); g.lineTo(m.x + a + b, m.y - 60); g.lineTo(m.x + a + b - 74, m.y + 170); g.lineTo(m.x + a - 100, m.y + 170); g.closePath(); g.fill(); }
      g.restore();
      const im = want("adventure/fx/mist.png"); if (im) for (let k = 0; k < 5; k++) { const p = at(way, 0.35 + 0.16 * k); g.globalAlpha = 0.5; g.drawImage(im, R(p.x - 32 + (roll(k, 4) - 0.5) * 90 + Math.sin(t / 2600 + k) * 6), R(p.y - 8)); g.globalAlpha = 1; }
      const w = want("adventure/fx/wisps.png"); if (w) for (let k = 0; k < 7; k++) { const u = (roll(k, 6) + t / 22000) % 1, p = at(way, 0.15 + 0.8 * u), fr = (Math.floor(t / 180) + k) % 4; g.globalAlpha = Math.min(1, u * 5, (1 - u) * 5) || 0; const x = R(p.x - 8 + (roll(k, 7) - 0.5) * 74), y = R(p.y - 18 + Math.sin(t / 900 + k * 2) * 4); puff(g, x + 8, y + 8, 14, "190, 214, 255", 0.4, 1); g.drawImage(w, fr * 16, 0, 16, 16, x, y, 16, 16); g.globalAlpha = 1; } // (they drift up the road, as if to show it)
    }
  });
  f.ways.forEach((way, i) => post(g, f, way, i, want));
  if (f.wagon) wagon(g, f, v, want);
}
/** A signpost beside the road, its word on a board (the rest stands on the button below). */
function post(g, f, way, i, want) {
  const im = want("adventure/things/signpost.png"), L = f.labels && f.labels[i], left = way[way.length - 1].x < f.part.x, p = at(way, 0.16), x = R(p.x + (left ? -46 : 46)), y = R(p.y + 20);
  if (im) { g.save(); g.translate(x, 0); if (left) g.scale(-1, 1); g.drawImage(im, -16, y - 48); g.restore(); }
  if (!L) return;
  g.font = L.ar ? "700 15px 'Noto Naskh Arabic', serif" : "11px 'Pixelify Sans', sans-serif"; if (L.font) g.font = L.font;
  const w = Math.ceil(g.measureText(L.title).width) + 14, by = y - 66;
  g.fillStyle = "#2e222f"; g.fillRect(x - R(w / 2) - 1, by - 1, w + 2, 22); g.fillStyle = "#966c6c"; g.fillRect(x - R(w / 2), by, w, 20); g.fillStyle = "#ab947a"; g.fillRect(x - R(w / 2), by, w, 2); g.fillStyle = "#694f62"; g.fillRect(x - R(w / 2), by + 18, w, 2);
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(L.title, x, by + 10); g.textAlign = "start"; g.textBaseline = "alphabetic";
}
/** STAND-IN until PixelLab has drawn one from behind: the ride's cart, with the creature standing in it. */
function wagon(g, f, v, want) {
  const im = want("adventure/things/ride_cart.png"); if (!im || !v.me) return;
  g.drawImage(im, 0, 16, 48, 24, R(f.wagon.x - 24), R(f.wagon.y - 8), 48, 24);
}
