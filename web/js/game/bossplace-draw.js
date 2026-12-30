// The drawing of a boss's own place (bossplaces.js, prototype adv_boss_places): his way in, the entrance, the way out, and
// what stands on the road. Only the drawing.
//
// The Geode warden's pieces have their pictures (PixelLab, 2026-12-28; PLACE_ART). STAND-IN below: the shafts of light, and
// what is drawn by code while a picture is still loading, or on a road whose ground the picture doesn't match (the shop's
// place has grass round it).
//
// No flash and nothing that blinks fast: the dark closes in and opens again. With less motion asked for, it only fades.
import { cleft } from "./bossplace-breach-draw.js";
import { calm } from "./daylight-ui.js";
import { ENTER, CLIMB } from "./bossplaces.js";
import { doorLabel } from "./advsecrets-draw.js";
import { grabbed } from "./bossplace-grab.js";
import { iceFiles, iceStairs } from "./bossplace-stair-draw.js"; // (prototype ice_stairs)
import { FROMS, OUTS, OVERS, WAYS, lookGround } from "./bossplace-looks.js"; // (the Marid's, the Nasnas's and the Tide leviathan's)

const INK = "#2e222f", DARK = "#3e3546", STONE = "#625565", LIT = "#7f708a", PALE = "#9babb2", SKY = "#8fd3ff", BLUE = "#4d9be6", ROSE = "#f68181", VIOLET = "#a884f3", GOLD = "#f9c22b", WOOD = "#966c6c", WOODHI = "#ab947a", WOODLO = "#694f62", SAND = "#fdcbb0", TEAL = "#30e1b9";
const R = Math.round, TURN = Math.PI * 2, clamp = (v) => Math.max(0, Math.min(1, v));
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;
const still = calm; // (asked many times a frame: daylight-ui.js keeps the answer)
/** The pictures it asks for: `file` under game-art/, its frame in px, how many frames and how long
 * each stays (ms); `mid`: drawn round its middle, not on its foot. The geode itself is the grotto's own landmark. */
export const PLACE_ART = {
  steps: { file: "adventure/things/crystal_steps.png", w: 48, h: 64, n: 4, ms: 240 },
  hole: { file: "adventure/things/hill_hole.png", w: 48, h: 32, n: 1, mid: true },
  sign: { file: "adventure/things/signpost.png", w: 32, h: 48, n: 1 },
  shop: { file: "adventure/things/shop_place.png", w: 64, h: 48, n: 1 },
  fire: { file: "adventure/things/rest_fire.png", w: 64, h: 32, n: 4, ms: 140 },
};
function pic(g, name, x, y, now, want) {
  const a = PLACE_ART[name], img = want(a.file);
  if (!img) return false;
  g.drawImage(img, (still() ? 0 : Math.floor(now / (a.ms || 160)) % a.n) * a.w, 0, a.w, a.h, x - a.w / 2, a.mid ? y - a.h / 2 : y + 6 - a.h, a.w, a.h);
  return true;
}
const glow = (g, x, y, r, col, a) => { const h = g.createRadialGradient(x, y, 2, x, y, r); h.addColorStop(0, rgba(col, a)); h.addColorStop(1, rgba(col, 0)); g.fillStyle = h; g.fillRect(x - r, y - r, r * 2, r * 2); };
const ring = (g, x, y, now, w = 18) => { g.strokeStyle = rgba(GOLD, 0.6 + 0.3 * Math.sin(now / 140)); g.lineWidth = 1; g.beginPath(); g.ellipse(x, y + 1, w, w * 0.32, 0, 0, TURN); g.stroke(); };
/** One jagged crack from (x, y) along `ang`, `len` long, in whole pixels; `lit`: light comes up through it. */
function crack(g, x, y, ang, len, k, lit) {
  let px = x, py = y, a = ang;
  for (let s = 0; s < len; s += 4) {
    a = ang + Math.sin(s * 0.37 + k * 2.3) * 0.7;
    px += Math.cos(a) * 4; py += Math.sin(a) * 2.6;
    const w = s < len * 0.4 ? 3 : 2;
    g.fillStyle = INK; g.fillRect(R(px) - 1, R(py) - 1, w + 1, w);
    if (lit && s < len * 0.8) { g.fillStyle = lit; g.fillRect(R(px), R(py), w - 1, 1); }
  }
}

const near = (more, t) => more && more.adv && more.adv.near && more.adv.near.thing === t.id && !(t.way && more.adv.place && more.adv.place.ready); // (an open way in: its own line says where)
/** The ways in, by PLACES way.look. */
const WAY = {
  /** The great geode: the grotto's own picture, breathing with light; a shaft of its light stands over it, so it is seen from
   * across the level. Something with two dull eyes looks out of it now and then, more often the more it is cracked. */
  geode(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y) + 4, calm = still(), k = clamp(t.got / Math.max(1, t.need)), fell = more && more.adv && more.adv.place && more.adv.place.crossed, breath = calm ? 0.7 : 0.6 + 0.4 * Math.sin(now / 900);
    if (!fell) { // STAND-IN: the shaft of light
      const sh = g.createLinearGradient(0, y - 40, 0, y - 190);
      sh.addColorStop(0, rgba(SKY, 0.34 * breath + 0.12 * k)); sh.addColorStop(1, rgba(SKY, 0));
      g.fillStyle = sh; g.beginPath(); g.moveTo(x - 20, y - 36); g.lineTo(x - 40, y - 190); g.lineTo(x + 40, y - 190); g.lineTo(x + 20, y - 36); g.closePath(); g.fill();
      glow(g, x, y - 28, 74, k > 0.6 ? ROSE : BLUE, 0.4 * breath);
    }
    const img = want("battle/terrain/prop_geode_chamber.png");
    if (img) g.drawImage(img, 0, 0, 96, 80, x - 48, y - 76, 96, 80);
    else { g.fillStyle = INK; g.beginPath(); g.ellipse(x, y - 24, 44, 34, 0, 0, TURN); g.fill(); g.fillStyle = STONE; g.beginPath(); g.ellipse(x, y - 25, 41, 31, 0, 0, TURN); g.fill(); g.fillStyle = BLUE; g.beginPath(); g.ellipse(x, y - 20, 24, 18, 0, 0, TURN); g.fill(); }
    const every = 5200 - 3000 * k, at = now % every, open = calm ? true : at < 1500; // STAND-IN: the eyes (they open and shut slowly, never a flicker)
    if (open && !fell) {
      const a = calm ? 0.8 : Math.min(1, at / 350, (1500 - at) / 350);
      const eyes = want("adventure/things/geode_eyes.png"), i = calm ? 0 : at < 120 || at > 1380 ? 2 : at > 700 && at < 1100 ? 1 : 0; // (half shut as they open and close; a look aside)
      g.fillStyle = rgba(INK, 0.75 * a); g.beginPath(); g.ellipse(x + 2, y - 47, 15, 8, 0, 0, TURN); g.fill();
      if (eyes) g.drawImage(eyes, i * 16, 0, 16, 8, x - 6, y - 51, 16, 8);
      else { g.fillStyle = rgba(VIOLET, a); g.fillRect(x - 6, y - 49, 5, 3); g.fillRect(x + 5, y - 49, 5, 3); }
    }
    if (near(more, t)) ring(g, x, y + 4, now, 40);
  },
};
/** The ways out, by PLACES out.look. */
const OUT = {
  /** STAND-IN: broken crystal piled against the wall into steps, daylight falling down on them. */
  crystal_steps(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), since = more && more.adv ? clamp((more.adv.time - t.at) / 0.9) : 1, calm = still(), up = calm ? 1 : since;
    const sh = g.createLinearGradient(0, y - 90, 0, y + 10); // the daylight
    sh.addColorStop(0, rgba("#fbff86", 0.5 * up)); sh.addColorStop(1, rgba("#fbff86", 0.06 * up));
    g.fillStyle = sh; g.beginPath(); g.moveTo(x - 14, y - 92); g.lineTo(x + 14, y - 92); g.lineTo(x + 30, y + 8); g.lineTo(x - 30, y + 8); g.closePath(); g.fill();
    if (!pic(g, "steps", x, y, now, want)) for (let i = 4; i >= 0; i--) { // five steps, the top one furthest off
      const show = clamp(up * 5 - i), w = 34 - i * 4, top = y - i * 8;
      if (!show) continue;
      const h = R(9 * show);
      g.fillStyle = INK; g.fillRect(x - w / 2 - 1, top - h, w + 2, h + 2);
      g.fillStyle = i % 2 ? BLUE : "#4d65b4"; g.fillRect(x - w / 2, top - h + 1, w, h);
      g.fillStyle = SKY; g.fillRect(x - w / 2, top - h + 1, w, 2);
      g.fillStyle = "#ffffff"; g.fillRect(x - w / 2 + 3 + i * 2, top - h + 1, 4, 1);
      g.fillStyle = ROSE; g.fillRect(x + w / 2 - 6, top - h + 3, 3, Math.max(0, h - 3));
    }
    if (near(more, t)) ring(g, x, y + 3, now, 24);
  },
};
const THINGS = {
  way_out: (g, t, now, want, more) => t.look !== "ice_stairs" && (OUT[t.look] || OUTS[t.look] || OUT.crystal_steps)(g, t, now, want, more),
  rest_fire(g, t, now, want, more) {
    const x = R(t.x), y = R(t.y), img = want("adventure/things/camp_fire.png"), rested = more && more.adv && more.adv.place && more.adv.place.rested;
    glow(g, x, y - 6, 46, "#fb6b1d", still() ? 0.3 : 0.28 + 0.05 * Math.sin(now / 300));
    if (pic(g, "fire", x, y, now, want)) { if (!rested && near(more, t)) ring(g, x, y + 3, now, 30); return; }
    g.fillStyle = INK; g.fillRect(x - 31, y - 3, 19, 7); g.fillStyle = WOODLO; g.fillRect(x - 30, y - 2, 17, 5); g.fillStyle = WOOD; g.fillRect(x - 30, y - 2, 17, 2); // STAND-IN: a log to sit on, each side
    g.fillStyle = INK; g.fillRect(x + 13, y - 3, 19, 7); g.fillStyle = WOODLO; g.fillRect(x + 14, y - 2, 17, 5); g.fillStyle = WOOD; g.fillRect(x + 14, y - 2, 17, 2);
    if (img) g.drawImage(img, (still() ? 0 : Math.floor(now / 140) % 4) * 16, 0, 16, 16, x - 12, y - 18, 24, 24); else { g.fillStyle = "#fb6b1d"; g.fillRect(x - 4, y - 10, 8, 10); }
    if (!rested && near(more, t)) ring(g, x, y + 3, now, 22);
  },
  /** STAND-IN: the hole one has climbed out of, a bit of his crystal round it. */
  road_hole(g, t, now, want) {
    if (FROMS[t.look]) { FROMS[t.look](g, t, now, want); return; }
    const x = R(t.x), y = R(t.y);
    if (pic(g, "hole", x, y, now, want)) return;
    g.fillStyle = STONE; g.beginPath(); g.ellipse(x, y, 25, 13, 0, 0, TURN); g.fill();
    g.fillStyle = LIT; g.beginPath(); g.ellipse(x, y - 1, 24, 11, 0, 0, TURN); g.fill();
    g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, 19, 9, 0, 0, TURN); g.fill();
    for (const [dx, dy, h, c] of [[-23, 0, 12, BLUE], [-16, -7, 9, SKY], [18, -5, 13, BLUE], [23, 3, 8, ROSE]]) { g.fillStyle = INK; g.fillRect(x + dx - 3, y + dy - h - 1, 6, h + 2); g.fillStyle = c; g.fillRect(x + dx - 2, y + dy - h, 4, h); g.fillStyle = "#ffffff"; g.fillRect(x + dx - 2, y + dy - h, 1, h - 3); }
  },
  /** STAND-IN: where the small shop will stand: four pegs and a string round a bare piece of ground. */
  shop_place(g, t, now, want) {
    const x = R(t.x), y = R(t.y);
    if (t.look === "hole" && pic(g, "shop", x, y, now, want)) return;
    g.fillStyle = rgba(WOOD, 0.5); g.fillRect(x - 28, y - 18, 56, 26);
    g.fillStyle = PALE; g.fillRect(x - 28, y - 22, 56, 1); g.fillRect(x - 28, y + 3, 56, 1); g.fillRect(x - 28, y - 22, 1, 26); g.fillRect(x + 27, y - 22, 1, 26);
    for (const [dx, dy] of [[-28, -18], [28, -18], [-28, 8], [28, 8]]) { g.fillStyle = INK; g.fillRect(x + dx - 2, y + dy - 9, 4, 10); g.fillStyle = WOODHI; g.fillRect(x + dx - 1, y + dy - 8, 2, 8); }
  },
};
/** STAND-IN: a road's signpost, the arrow the way the road goes, with today's label (word, meaning, element, chests). */
function sign(g, t, now, want, more) {
  const x = R(t.x), y = R(t.y);
  if (near(more, t)) ring(g, x, y + 2, now, 20);
  if (!pic(g, "sign", x, y, now, want)) {
    g.fillStyle = rgba(INK, 0.35); g.beginPath(); g.ellipse(x, y + 3, 11, 3, 0, 0, TURN); g.fill();
    g.fillStyle = INK; g.fillRect(x - 3, y - 38, 6, 42); g.fillStyle = WOOD; g.fillRect(x - 2, y - 37, 4, 40); g.fillStyle = WOODHI; g.fillRect(x - 2, y - 37, 1, 40);
    g.fillStyle = INK; g.beginPath(); g.moveTo(x - 20, y - 35); g.lineTo(x + 15, y - 35); g.lineTo(x + 25, y - 26); g.lineTo(x + 15, y - 17); g.lineTo(x - 20, y - 17); g.closePath(); g.fill();
    g.fillStyle = WOODHI; g.beginPath(); g.moveTo(x - 18, y - 33); g.lineTo(x + 14, y - 33); g.lineTo(x + 22, y - 26); g.lineTo(x + 14, y - 19); g.lineTo(x - 18, y - 19); g.closePath(); g.fill();
    g.fillStyle = SAND; g.fillRect(x - 18, y - 33, 32, 2); g.fillStyle = WOODLO; g.fillRect(x - 12, y - 28, 20, 1); g.fillRect(x - 12, y - 24, 14, 1);
  }
  if (t.label && !t.open) doorLabel(g, t, want);
}
const memo = {};
/** How a thing of a boss's place is drawn ({layer, draw}, as advsecrets-draw.js), or null when it is none of its things. */
export function placeDraw(t) {
  if (t.way) return memo[`way-${t.way}`] || (memo[`way-${t.way}`] = { layer: "things", draw: WAY[t.way] || WAYS[t.way] || WAY.geode });
  if (t.sign && t.door && !t.door.portal && !t.door.fogged) return memo.sign || (memo.sign = { layer: "things", draw: sign }); // (a road under fog and a fog portal keep their own pictures)
  return THINGS[t.kind] ? memo[t.kind] || (memo[t.kind] = { layer: "things", draw: THINGS[t.kind] }) : null;
}

const rims = new WeakMap();
function rimOf(img) {
  if (typeof document === "undefined") return null;
  let c = rims.get(img);
  if (!c) { c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const d = c.getContext("2d"); d.drawImage(img, 0, 0); d.globalCompositeOperation = "source-in"; d.fillStyle = PALE; d.fillRect(0, 0, c.width, c.height); rims.set(img, c); }
  return c;
}
/** On the ground, under everything: the cracks round the way in, one more with every card (STAND-IN), and the floor going. */
export function placeGround(g, p, now, want, me, adv = null) {
  if (p) lookGround(g, p, now, want, me);
  if (p && p.stair) iceStairs(g, p.stair, now, want, adv); else if (p && p.stairSoon) iceFiles().forEach(want); // (its pictures are ready before the roof breaks)
  if (p && p.breach) cleft(g, p, now, want); else if (p && p.ready && (p.enter !== "fall" || p.lit) && p.mouth) { if (p.lit) callsIn(g, p.mouth, now); if (p.enter !== "fall") mouthLight(g, p.mouth, now); }
  if (!p || p.enter !== "fall" || p.crossed || !p.got) return;
  const { x, y } = p.way, open = p.state === "open", on = p.state === "enter" || p.broke ? 1 : 0, n = R((p.got / p.need) * 11), calm = still(), img = want && want("adventure/things/floor_break.png");
  if (img) { // the floor, one stage worse for about every three cards; the last two as it goes
    const i = on ? 5 : open ? 3 : Math.min(3, Math.floor((p.got / p.need) * 3.4));
    const rim = i < 4 && rimOf(img); // (dark on a dark floor: a thin lighter edge under each crack)
    if (rim) g.drawImage(rim, i * 96, 0, 96, 96, R(x) - 48, R(y) + 34 - 47, 96, 96);
    g.drawImage(img, i * 96, 0, 96, 96, R(x) - 48, R(y) + 34 - 48, 96, 96);
  } else for (let i = 0; i < n; i++) crack(g, x + Math.cos(i * 2.4) * 30, y + 2 + Math.sin(i * 2.4) * 9, i * 2.4, 26 + (i % 3) * 14 + (calm ? 30 : on * 90), i, p.got >= p.need ? SKY : i % 2 ? null : BLUE);
  if (on === 1 && p.mouth && !p.down) mouthLight(g, p.mouth, now);
  if (open && !p.broke && !calm) for (let i = 0; i < 9; i++) { // bits of floor jumping
    const a = i * 0.7, r = 34 + ((i * 29) % 50), up = Math.abs(Math.sin(now / 130 + i)) * 5;
    g.fillStyle = INK; g.fillRect(R(x + Math.cos(a) * r) - 3, R(y + Math.sin(a) * r * 0.6 - up) - 3, 6, 5); g.fillStyle = i % 3 ? LIT : SKY; g.fillRect(R(x + Math.cos(a) * r) - 2, R(y + Math.sin(a) * r * 0.6 - up) - 2, 4, 3);
  }
}

/** An opening one can go into: light comes up out of it, and a thin line lies where it takes you, no wider and no narrower. */
/** (prototype walk_in_ways) No sign, no button: the opening itself calls. Light lies out of it over the ground, and sparks drift in. */
function callsIn(g, z, now) {
  const b = still() ? 0.85 : 0.75 + 0.25 * Math.sin(now / 600), w = z.r || z.hw, x = R(z.x), y = R(z.y), c = g.createRadialGradient(x, y, 3, x, y, w + 34);
  c.addColorStop(0, rgba(GOLD, 0.55 * b)); c.addColorStop(0.5, rgba(GOLD, 0.24 * b)); c.addColorStop(1, rgba(GOLD, 0));
  g.save(); g.translate(0, y * 0.35); g.scale(1, 0.65); g.fillStyle = c; g.fillRect(x - w - 34, y - w - 34, 2 * w + 68, 2 * w + 68); g.restore();
  if (still()) return;
  for (let k = 0; k < 12; k++) { const u = (now / 2100 + k / 12) % 1, a = k * 2.4, d = (1 - u) * (w + 40); g.fillStyle = rgba(k % 3 ? GOLD : SKY, Math.min(1, u * 3, (1 - u) * 5) * 0.95); const n = k % 4 ? 1 : 2; g.fillRect(R(x + Math.cos(a) * d), R(y + Math.sin(a) * d * 0.62), n, n); }
}
function mouthLight(g, z, now) {
  const x = R(z.x), y = R(z.y), b = still() ? 0.8 : 0.7 + 0.3 * Math.sin(now / 700), w = z.r || z.hw, h = z.r ? z.r : 9;
  if (z.r) { // a round hole: the light in it in three steps, strongest at the bottom, a beam that thins out over it, a rim of whole pixels
    const wide = (dy, r) => Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
    for (let dy = -w + 1; dy < w; dy++) { const q = wide(dy, w - 1), k = dy < w * 0.1 ? 0 : dy < w * 0.45 ? 0.2 : dy < w * 0.75 ? 0.42 : 0.65; if (!k) continue; g.fillStyle = rgba(BLUE, k * b); g.fillRect(x - q, y + dy, q * 2 + 1, 1); }
    for (let up = 0; up < 72; up += 4) { const q = w - 7 + Math.floor(up / 14); g.fillStyle = rgba(SKY, 0.15 * b * (1 - up / 72)); g.fillRect(x - q, y - up - 4, q * 2 + 1, 4); }
    g.fillStyle = rgba(SKY, 0.45 + 0.4 * b);
    for (let k = 0, last = ""; k < 200; k++) { const c = (k / 200) * TURN, px = R(x + Math.cos(c) * w), py = R(y + Math.sin(c) * w), at = `${px},${py}`; if (at !== last && k % 25 < 21) g.fillRect(px, py, 1, 1); last = at; }
    if (!still()) for (let k = 0; k < 6; k++) { const u = (now / 1900 + k / 6) % 1; g.fillStyle = rgba(SKY, 0.8 * (1 - u)); g.fillRect(x + ((k * 11) % (w * 2 - 8)) - w + 4, R(y + 6 - u * 60), 2, 2); } // (dust going up in it)
    return;
  }
  g.strokeStyle = rgba(GOLD, 0.5 + 0.4 * b); g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TURN); g.stroke();
}
let veil = null;
/** Over the world while it stands still: the floor gives and the dark closes over the creature; below, the dark opens again
 * from the boss outwards. `v`: the battle's picture. */
export function placeOver(g, v, now, calm, want = () => null, twin = null) {
  const p = v.adv && v.adv.place, m = v.me;
  if (!p || !m || (p.state !== "enter" && p.state !== "climb")) return;
  const all = (a, col = p.dark || "#1b1420") => { if (a > 0) { g.fillStyle = rgba(col, Math.min(1, a)); g.fillRect(m.x - 700, m.y - 700, 1400, 1400); } };
  if (p.state === "climb" && p.mid && p.stair && !p.down && !calm) { // (prototype ice_stairs: the light at the top of the stair grows until it fills the picture)
    const k = Math.min(1, p.t / (p.mid.mid * 0.92)), r = 40 + 620 * k * k, lg = g.createRadialGradient(p.stair.x, p.stair.top, 0, p.stair.x, p.stair.top, r);
    lg.addColorStop(0, "#ffffff"); lg.addColorStop(0.35 + 0.4 * k, `rgba(255, 255, 255, ${0.35 + 0.65 * k})`); lg.addColorStop(1, "rgba(255, 236, 179, 0)");
    g.fillStyle = lg; g.fillRect(m.x - 700, m.y - 700, 1400, 1400); all((k - 0.72) / 0.28); return;
  }
  if (p.state === "climb" && p.mid) { all(p.t < p.mid.mid ? (p.t - p.mid.mid * 0.4) / (p.mid.mid * 0.55) : 1 - (p.t - p.mid.mid) / (p.mid.end - p.mid.mid)); return; } // (prototype ice_stairs: into the light)
  if (p.state === "climb") { all(p.t < CLIMB.mid ? (p.climb && p.climb.into && !calm ? (p.t - CLIMB.mid * 0.6) / (CLIMB.mid * 0.4) : p.t / CLIMB.mid) : 1 - (p.t - CLIMB.mid) / (CLIMB.end - CLIMB.mid)); return; }
  if (calm || typeof document === "undefined") { all(p.t < ENTER.drop ? (p.t - 0.7) / (ENTER.drop - 0.8) : 1 - (p.t - ENTER.drop) / 1.1); return; }
  if (p.grab != null && !p.down) { grabbed(g, v, p, now, want, twin, (a) => all(a, "#4c3e24")); return; }
  if (OVERS[p.enter]) { OVERS[p.enter](g, v, p, now, all, (col) => opens(g, p, m, col), (col, x, y, r) => dark(g, col, (hole) => hole(x, y, r)), want); return; }
  if (!p.down) { // over the hole now: down it goes, and the dark closes over it
    const k = clamp((p.t - ENTER.fall) / (ENTER.drop - ENTER.fall));
    if (!k) return;
    const r = 6 + 250 * k * k;
    g.fillStyle = rgba(SKY, 0.5 * (1 - k)); g.beginPath(); jag(g, m.x, m.y - 6, r + 4, 5); g.fill();
    g.fillStyle = "#1b1420"; g.beginPath(); jag(g, m.x, m.y - 6, r, 5); g.fill();
    all(k * k * k);
    return;
  }
  opens(g, p, m, "#1b1420");
}
function opens(g, p, m, col) { // below: dark, but for a small light where one lands; then the light comes from him
  dark(g, col, (hole) => {
    hole(m.x, m.y - 12, 44 * clamp((p.t - ENTER.drop) / 0.3));
    if (p.foe) { const k = clamp((p.t - ENTER.land) / (ENTER.end - ENTER.land)); hole(p.foe.x, p.foe.y - 24, 70 * clamp(k * 3) + 520 * Math.max(0, k - 0.3) ** 1.5); }
  });
}
/** Dark all over, but for the soft round holes `cut` makes in it. */
function dark(g, col, cut) {
  const c = g.canvas;
  if (!veil) veil = document.createElement("canvas");
  if (veil.width !== c.width || veil.height !== c.height) { veil.width = c.width; veil.height = c.height; }
  const d = veil.getContext("2d");
  d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = "source-over"; d.clearRect(0, 0, c.width, c.height); d.fillStyle = col; d.fillRect(0, 0, c.width, c.height);
  d.setTransform(g.getTransform()); d.globalCompositeOperation = "destination-out";
  const hole = (x, y, r) => { if (r < 2) return; const h = d.createRadialGradient(x, y, r * 0.6, x, y, r); h.addColorStop(0, "#000"); h.addColorStop(1, "rgba(0, 0, 0, 0)"); d.fillStyle = h; d.beginPath(); d.arc(x, y, r, 0, TURN); d.fill(); };
  cut(hole);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(veil, 0, 0); g.restore();
}
function jag(g, x, y, r, rough) {
  for (let i = 0; i <= 18; i++) { const a = (i / 18) * TURN, q = r * (1 + (i % 2 ? 0.12 : -0.06)) + (i % 3) * rough, px = R(x + Math.cos(a) * q), py = R(y + Math.sin(a) * q * 0.7); if (i) g.lineTo(px, py); else g.moveTo(px, py); }
  g.closePath();
}
/** The small map: the way out, and on the road the fire and the roads. */
export const placeDots = (adv) => (adv.place && adv.place.ready && adv.place.mouth ? [{ x: adv.place.mouth.x, y: adv.place.mouth.y, c: GOLD }] : adv.place && adv.place.crossed ? adv.things.filter((t) => t.kind === "way_out" || t.kind === "road" || t.kind === "sealed_door" || t.kind === "rest_fire").map((t) => ({ x: t.x, y: t.y, c: t.kind === "rest_fire" ? "#fb6b1d" : t.kind === "road" ? TEAL : t.kind === "sealed_door" ? VIOLET : "#ffffff" })) : []);
