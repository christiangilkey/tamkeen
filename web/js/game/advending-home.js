// The run's ending, second part (prototype last_ending): the way home, after the Archive. The rules:
//   zones   three of the areas walked on this run, by day: the fog draws off, a Muffle wakes, and a word flies to it that the
//           player answered in that very place; it says it
//   home    the creature walks into the village in the evening light, the Muffles turn round, and all of them are glad
// The ground: advending-land.js, made of the areas' own maps. It plays on the battle screen as the fork in the road does
// (advbattle.js `home`), with nothing on it to fight. Drawing: advending-draw.js; presses: advending-ui.js.
import { AREAS } from "./advareas.js";

export const HOME_S = { zone: 3.3, home: 7.2, fog: 1.1, wakes: 0.9, flies: 1.3, says: 2.05, walk: 2.6, fades: 0.9 };
export const ZONES = 3;
const FOLK = ["villager1", "child1", "baker", "gardener", "musician", "villager2", "child2", "fisher", "florist"];
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Which areas are shown: those whose boss was beaten and where the player spent the longest, in the order they were walked;
 * each with a word answered there (one word is never given twice), or one from elsewhere on the run, or none. */
export function zonesOf(run) {
  const seen = new Set(), l = (run.walked || []).map((w, i) => ({ ...w, i })).filter((w) => w.a !== "archive" && AREAS[w.a]).sort((p, q) => q.b - p.b || q.m - p.m || p.i - q.i).filter((w) => !seen.has(w.a) && seen.add(w.a)).slice(0, ZONES).sort((p, q) => p.i - q.i);
  const words = [...(run.words || [])].reverse(), used = new Set(), take = (ok) => { const w = words.find((q) => !used.has(q.t) && Array.from(q.t).length <= 18 && ok(q)); if (w) used.add(w.t); return w || null; };
  const own = l.map((w) => take((q) => q.a === w.a)); return l.map((w, i) => ({ area: w.a, seed: w.s, word: own[i] || take(() => true) }));
}
/** Begins it on area `a`, made for it alone. `views`: the middle of each piece of its map and where one can stand there, the
 * village's the last; `zones`: zonesOf. */
export function beginHome(a, { zones = [], still = false }) {
  const views = a.map.views, v = views[views.length - 1], m = a.inst.mine[a.inst.me], stand = (x, y) => a.ground.canStand(a.map, x, y, { type: "stone" });
  a.things = []; a.foes = []; a.drops = []; a.zones = []; a.hazard = null; a.world = null; a.calm = true; a.points = -1e9; a.phase = "home"; a.place = null;
  const to = v.stand || v; let from = to; for (let y = to.y; y < to.y + 92 && stand(to.x, y); y += 4) from = { x: to.x, y };
  const folk = []; for (let k = 0; k < 16 && folk.length < 5; k++) { const g = 3.5 + k * 0.785, r = k < 8 ? 44 : 64, x = to.x + Math.cos(g) * r, y = to.y + Math.sin(g) * r * 0.75; if (Math.abs(x - to.x) > 14 && stand(x, y) && folk.every((q) => Math.hypot(q.x - x, q.y - y) > 26)) folk.push({ id: FOLK[(folk.length + 4) % FOLK.length], x, y, born: folk.length * 0.13 }); }
  a.home = { part: 0, t: 0, still, zones: zones.map((z, i) => ({ ...z, at: views[i].stand || views[i], view: views[i], who: FOLK[i % 4] })), view: v, from, to, folk };
  Object.assign(m, { x: from.x, y: from.y, vx: 0, vy: 0, face: 1 });
}
export const lasts = (h) => (h.part < h.zones.length ? HOME_S.zone : HOME_S.home);
/** One step. true: it is over. */
export function homeTick(a, s, events) {
  const h = a.home, m = a.inst.mine[a.inst.me], was = h.t; h.t += s;
  const at = (t) => was < t && h.t >= t;
  if (h.part < h.zones.length) { if (at(HOME_S.says)) events.push({ kind: "home-word", part: h.part }); }
  else {
    const k = h.still ? 1 : clamp01((h.t - 0.5) / HOME_S.walk), y = h.from.y + (h.to.y - h.from.y) * k; Object.assign(m, { x: h.to.x, y, vx: 0, vy: k > 0 && k < 1 ? (h.to.y - h.from.y) / HOME_S.walk : 0 });
    if (at(0.5 + HOME_S.walk)) events.push({ kind: "home-glad" });
  }
  return h.t >= lasts(h) && homeNext(a, events);
}
/** On to the next view. true: that was the last. */
export function homeNext(a, events) {
  const h = a.home; if (h.part >= h.zones.length) return true;
  h.part++; h.t = 0; if (h.part === h.zones.length) events.push({ kind: "home-near" }); return false;
}
/** How high the glad ones jump now, px; `born`: s each begins after the first. */
export const gladAt = (h, born = 0) => { const t = h.t - 0.5 - HOME_S.walk - born; return h.still || h.part < h.zones.length || t < 0 || t > 2.4 ? 0 : Math.abs(Math.sin((t / 0.4) * Math.PI)) * 7; };
/** The hour of the day in it. */
export const hourAt = (h) => (h && h.part >= h.zones.length ? 17.4 : 10);
export const homeView = (a) => { const h = a.home, zone = h.part < h.zones.length, v = zone ? h.zones[h.part].view : h.view; return { ...h, zone, of: lasts(h), eye: zone ? { x: v.x, y: v.y - 6 } : { x: h.to.x, y: h.to.y - 14 } }; };
