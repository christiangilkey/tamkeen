// The signs over the ways out of an area (roads, a road under fog, a fog portal, the sealed door). The owner, 2026-12-29, of three
// at once over the whole window: "This isn't entirely clear." The full sign stands only by the way the creature is nearest to; the
// others have a small one, their first line. None lies over the creature, over another or over a way itself, as far as there is
// room; where there is none, a small one is left out and the full one lies where it covers least.
//
//   drawSigns(g, v, now, want, map)   all of them, over the picture (adventure-draw.js over); `map` the little map's box, or null
//   placeSigns(...)                   where each stands (pure: tests/js/advsigns.test.mjs)
//   sealFrame(since)                  the sealed door's picture, `since` ms after its flashcard was answered
import { t as tr } from "../i18n.js";

const C = { ink: "#2e222f", rim: "#625565", gold: "#f9c22b", white: "#ffffff", chalk: "#c7dcd0" };
const FACE = "Pixelify Sans, monospace";
const ARABIC = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/; // (its own font: the pixel one has none of its letters)
/** World px: how wide a line may be before it goes on in the next one; the gap to what it stands by. */
const LINE_W = 118, GAP = 4;
/** World px another way must be nearer by before the full sign goes over to it. */
export const SWITCH = 14;

/** Its three seals break one after the other, then it swings open: door_sealed.png's frames 1-3, 4, 5. */
export const SEAL_STEP = 130;
export const sealFrame = (since) => (since < 3 * SEAL_STEP ? 1 + Math.floor(Math.max(0, since) / SEAL_STEP) : since < 3 * SEAL_STEP + 260 ? 4 : 5);

const over = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
/** The way the creature is nearest to: the one it was (`last`, an id) unless another is nearer by SWITCH. */
export function nearestWay(ways, me, last = null) {
  const far = (w) => Math.hypot(w.x - me.x, w.y - me.y);
  let best = null;
  for (const w of ways) if (!best || far(w) < far(best)) best = w;
  const was = ways.find((w) => w.id === last);
  return was && best && far(was) < far(best) + SWITCH ? was : best;
}
/**
 * `ways` [{id, x, y (its feet), full: {w, h}, small: {w, h}}], `nearest` one of them, `me` {x, y}, `view` {x, y, w, h}, `keep` more boxes
 * to stay clear of, `last` Map id -> the place it had. Returns [{id, full, x, y, w, h, at}], the nearest first.
 */
export function placeSigns({ ways, nearest, me, view, keep = [], last = new Map() }) {
  const taken = [{ x: me.x - 20, y: me.y - 40, w: 40, h: 44, k: 8 }, ...keep.map((o) => ({ ...o, k: 12 }))], out = []; // (`k`: how much it matters; the little map lies over the picture)
  const body = (w) => ({ x: w.x - 20, y: w.y - 54, w: 40, h: 60 });
  for (const w of [...ways].sort((a, b) => (b === nearest) - (a === nearest))) {
    const full = w === nearest, { w: W, h: H } = full ? w.full : w.small, b = body(w);
    const up = b.y - H - GAP, down = b.y + b.h + GAP, mid = w.x - W / 2, side = W / 2 - 14;
    const spots = [["over", mid, up], ["under", mid, down], ["left", b.x - W - GAP, w.y - 30 - H / 2], ["right", b.x + b.w + GAP, w.y - 30 - H / 2],
      ["over-left", mid - side, up], ["over-right", mid + side, up], ["under-left", mid - side, down], ["under-right", mid + side, down]];
    const was = last.get(w.id);
    if (was) spots.sort((p, q) => (q[0] === was) - (p[0] === was)); // (it stays where it was while there is room)
    let best = null;
    for (const [at, x0, y0] of spots) {
      const x = Math.round(Math.max(view.x + 3, Math.min(view.x + view.w - W - 3, x0))), y = Math.round(Math.max(view.y + 3, Math.min(view.y + view.h - H - 3, y0)));
      const box = { x, y, w: W, h: H }, hit = [...taken, ...ways.map(body)].reduce((n, o) => n + over(box, o) * (o.k || 1), 0);
      if (!best || hit < best.hit) best = { ...box, at, hit };
      if (!hit) break;
    }
    if (best.hit && !full) continue;
    taken.push({ ...best, k: 3 });
    out.push({ id: w.id, full, x: best.x, y: best.y, w: W, h: H, at: best.at });
  }
  return out;
}

/** `text` in lines no wider than `wide` (g's font is set), broken at its " · " first; one word too long stays whole on its line. */
export function wrap(g, text, wide) {
  const parts = String(text).split(" · ");
  if (parts.length > 1 && g.measureText(text).width > wide) return parts.flatMap((x) => wrap(g, x, wide));
  const out = [];
  for (const word of String(text).split(" ")) {
    const line = out.length ? `${out[out.length - 1]} ${word}` : word;
    if (out.length && g.measureText(line).width <= wide) out[out.length - 1] = line;
    else out.push(word);
  }
  return out;
}

let arFont = null;
const cut = new Map(); // (a sign's lines, measured once: `label` is the same object as long as the way stands)
/** The lines of label `L`: its word or name; its meaning or what it is; the place's name; its sign and its chests. */
function linesOf(g, L, icon) {
  if (arFont === null) { try { arFont = getComputedStyle(document.documentElement).getPropertyValue("--ar-font").trim() || "serif"; } catch { arFont = "serif"; } }
  const made = cut.get(L);
  if (made && made.icon === !!icon) return made;
  const first = { text: L.title, font: L.ar ? `20px ${arFont}` : L.word ? `17px ${FACE}` : `14px ${FACE}`, h: L.ar ? 22 : L.word ? 18 : 15, color: C.white };
  const full = [first], small = { ...first, ...(L.ar ? { font: `16px ${arFont}`, h: 18 } : { font: `12px ${FACE}`, h: 13 }) };
  const plain = (text) => (ARABIC.test(text) ? { font: `14px ${arFont}`, h: 17 } : { font: `12px ${FACE}`, h: 13 });
  const add = (text, color) => { const p = plain(text); g.font = p.font; for (const line of wrap(g, text, LINE_W)) full.push({ text: line, ...p, color }); };
  if (L.sub && L.sub !== L.title) add(L.sub, C.chalk);
  if (L.name) add(L.name, C.white);
  const chests = L.chests ? (L.chests === 1 ? tr("1 chest") : tr("{0} chests", L.chests)) : "";
  if (chests || L.element) { const p = plain(chests); full.push({ text: chests, ...p, h: Math.max(14, p.h), color: C.gold, icon: L.element || null }); }
  const size = (list) => { let w = 0, h = 4; for (const l of list) { g.font = l.font; l.w = g.measureText(l.text).width + (l.icon ? 14 : 0); w = Math.max(w, l.w); h += l.h; } return { w: Math.ceil(w) + 10, h }; };
  const m = { icon: !!icon, full, small: [small], fullSize: size(full), smallSize: size([small]) };
  if (typeof document === "undefined" || !document.fonts || document.fonts.check(`12px ${FACE.split(",")[0]}`)) { if (cut.size > 40) cut.clear(); cut.set(L, m); }
  return m;
}

const lastAt = new Map();
let lastNear = null;
export function drawSigns(g, v, now, want, map = null) {
  const adv = v.adv;
  if (!adv || !v.me || adv.seal || v.quiz || !g.getTransform) return;
  const T = g.getTransform();
  if (!(T.a > 0 && T.d > 0)) return;
  const view = { x: -T.e / T.a, y: -T.f / T.d, w: g.canvas.width / T.a, h: g.canvas.height / T.d };
  const seen = (t) => t.x > view.x - 10 && t.x < view.x + view.w + 10 && t.y > view.y && t.y < view.y + view.h + 40;
  const things = adv.things.filter((t) => t.label && !t.open && !t.hidden && seen(t));
  if (!things.length || adv.things.some((t) => t.label && t.open)) return; // (one is walked into, or its seals break: no more to choose)
  g.save();
  const ways = things.map((t) => { const L = linesOf(g, t.label, t.label.element); return { id: `${t.id}:${Math.round(t.x)}`, x: t.x, y: t.y, L, full: L.fullSize, small: L.smallSize }; });
  const nearest = nearestWay(ways, v.me, lastNear);
  lastNear = nearest.id;
  g.textBaseline = "middle";
  for (const s of placeSigns({ ways, nearest, me: v.me, view, keep: map ? [{ x: view.x + map.x * view.w, y: view.y + map.y * view.h, w: map.w * view.w, h: map.h * view.h }] : [], last: lastAt })) {
    lastAt.set(s.id, s.at);
    const L = ways.find((w) => w.id === s.id).L;
    g.globalAlpha = 0.9;
    g.fillStyle = C.rim; g.fillRect(s.x + 1, s.y, s.w - 2, s.h); g.fillRect(s.x, s.y + 1, s.w, s.h - 2); // (its corners cut by a pixel)
    g.fillStyle = C.ink; g.fillRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
    g.globalAlpha = 1;
    let y = s.y + 2;
    for (const l of s.full ? L.full : L.small) {
      const mid = s.x + s.w / 2, img = l.icon ? want(`icon/type_${l.icon}.png`) : null;
      g.font = l.font; g.fillStyle = l.color; g.textAlign = l.icon ? "left" : "center";
      if (img) g.drawImage(img, Math.round(mid - l.w / 2), Math.round(y + l.h / 2 - 6), 12, 12);
      g.fillText(l.text, Math.round(l.icon ? mid - l.w / 2 + 14 : mid), Math.round(y + l.h / 2));
      y += l.h;
    }
  }
  g.restore();
}
