// Choosing the next road as a scene (prototype road_fork): the rules. The ground and its zones: roadfork.js; the drawing:
// roadfork-draw.js; the stone buttons: roadfork-ui.js.
//
// In plain words. After an area the creature rides a wagon up a road (`rolls`, about two seconds; any press ends it). The road
// parts, each branch turning step by step into the place it leads to, and the player picks one (`asks`): with its button, or by
// tapping the road itself. The wagon turns in (`takes`), the place's own light or fog closes over it, and that area begins.
// A sealed road stands behind its door: the wagon rolls up to it (`door`), its cards open as at any sealed door, and once they
// are answered it goes through; closed before that, the wagon rolls back (`back`) and the choice stands as it was.
import { FORK, layFork } from "./roadfork.js";

export const FORK_S = { rolls: 2.1, takes: 1.9, dark: 0.75, door: 1.3, back: 0.7 };
const clamp01 = (v) => Math.max(0, Math.min(1, v)), ease = (k) => k * k * (3 - 2 * k);
/** A point `k` (0 .. 1) of the way along `way`, by its length. */
export function along(way, k) {
  const L = way.slice(1).map((p, i) => Math.hypot(p.x - way[i].x, p.y - way[i].y)); let d = clamp01(k) * L.reduce((a, b) => a + b, 0);
  for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const u = Math.min(1, d / (L[i] || 1)); return { x: way[i].x + (way[i + 1].x - way[i].x) * u, y: way[i].y + (way[i + 1].y - way[i].y) * u }; } d -= L[i]; }
  return way[0];
}
/** Which picture of a place a road shows (roadfork.js SIDES). */
export const sideOf = (r) => (r.sealed ? "sealed" : r.portal ? "portal" : r.fogged ? "fog" : r.area);
/** The fork in an area made for it alone (`a`: advbattle.js newArea on a plain map). `roads`: [{area, fogged, portal, sealed, cards,
 * chests}] from left to right, the sealed one or the portal in the middle; `labels`: their words, in the same order. */
export function beginFork(a, { roads, labels = [], still = false }) {
  const f = layFork(a.map, a.ground.TERRAIN, 12, 8, roads.map(sideOf));
  a.things = []; a.foes = []; a.drops = []; a.zones = []; a.hazard = null; a.world = null; a.calm = true; a.points = -1e9; a.phase = "fork";
  Object.assign(f, { roads, labels, still, st: "rolls", t: still ? FORK_S.rolls : 0, pick: null, stop: { ...f.wagon } });
  const s = roads.findIndex((r) => r.sealed);
  if (s >= 0) { f.sealAt = along(f.ways[s], 0.42); a.things.push({ id: ++a.seq, kind: "sealed_door", x: f.sealAt.x, y: f.sealAt.y - 26, need: Math.max(1, roads[s].cards || 3), got: 0, open: false, road: roads[s].area }); }
  a.fork = f; carry(a);
  return f;
}
/** Where the wagon is now. */
function carry(a) {
  const f = a.fork, m = a.inst.mine[a.inst.me], from = { x: f.stop.x, y: f.stop.y + 128 };
  let p = f.stop;
  if (f.st === "rolls") { const u = clamp01(f.t / FORK_S.rolls), k = 1 - (1 - u) ** 2; p = { x: from.x, y: from.y + (f.stop.y - from.y) * k }; }
  else if (f.st === "takes") { const start = f.way[0]; p = along(f.way, ease(clamp01(f.t / FORK_S.takes)) * 0.98 + 0.02 * (start ? 1 : 0)); }
  else if (f.st === "door" || f.st === "seal") p = along([f.stop, f.ways[f.pick][0], f.sealAt], f.st === "seal" ? 1 : ease(clamp01(f.t / FORK_S.door)));
  else if (f.st === "back") p = along([f.sealAt, f.ways[f.pick][0], f.stop], ease(clamp01(f.t / FORK_S.back)));
  f.turn = Math.abs(p.x - f.wagon.x) > 0.15 ? Math.sign(p.x - f.wagon.x) : f.st === "asks" ? 0 : f.turn || 0;
  const base = (f.y0 + FORK.eye) * 16, near = f.st === "seal" ? 1 : f.st === "door" ? ease(clamp01(f.t / FORK_S.door)) : f.st === "back" ? 1 - ease(clamp01(f.t / FORK_S.back)) : 0; // (at the sealed door the cards take half the picture: it keeps to the wagon)
  f.eye = { x: f.part.x, y: base + (p.y - 22 - base) * near + Math.max(0, p.y - f.stop.y) * 0.9 }; // (the picture rides along, so the ground goes by)
  f.went = (f.went || 0) + Math.hypot(p.x - f.wagon.x, p.y - f.wagon.y);
  f.moves = Math.hypot(p.x - f.wagon.x, p.y - f.wagon.y) > 0.05;
  f.wagon = { x: p.x, y: p.y }; if (m) Object.assign(m, { x: p.x, y: p.y - 13, vx: 0, vy: 0, face: f.turn < 0 ? -1 : 1 });
}
/** A road is picked (its number from the left). */
export function pickRoad(a, i) {
  const f = a.fork; if (!f || !f.roads[i]) return false;
  if (f.st === "rolls") { f.t = FORK_S.rolls; f.st = "asks"; }
  if (f.st !== "asks") return false;
  f.pick = i; f.t = 0;
  if (f.roads[i].sealed) { f.st = "door"; return true; }
  leaveBy(f, i); return true;
}
function leaveBy(f, i) { f.pick = i; f.st = "takes"; f.t = f.still ? FORK_S.takes - 0.3 : 0; f.way = [{ ...f.wagon }, ...f.ways[i].filter((p) => p.y < f.wagon.y - 6)]; }
/** Any press while it still rolls: it is there. */
export function hurry(a) { const f = a.fork; if (f && f.st === "rolls") f.t = FORK_S.rolls; }
/** A tap on the picture: the road it lies on or nearest to, or -1 (below the parting). */
export function roadAt(f, p) {
  if (!f || p.y > f.part.y + 8) return -1;
  let best = -1, d = 56; f.ways.forEach((w, i) => { for (let k = 0.1; k <= 1; k += 0.05) { const q = along(w, k), e = Math.hypot(q.x - p.x, q.y - p.y); if (e < d) { d = e; best = i; } } });
  return best;
}
/** One step. Gives the road once the wagon is in it and all is covered, else null. */
export function forkTick(a, h, events) {
  const f = a.fork, was = f.st;
  if (f.st === "seal") { // (its cards are open, or have just been shut)
    const door = a.things[0];
    if (door.open) { leaveBy(f, f.pick); f.way = [{ ...f.wagon }, ...f.ways[f.pick].filter((p) => p.y < f.wagon.y - 6)]; }
    else if (!a.seal && (f.t += h) > 0.6) { f.st = "back"; f.t = 0; events.push({ kind: "fork-shut" }); }
    else if (a.seal) f.t = 0;
    carry(a); return null;
  }
  f.t += h;
  if (f.st === "rolls" && f.t >= FORK_S.rolls) { f.st = "asks"; f.t = 0; }
  if (f.st === "door" && f.t >= FORK_S.door) { f.st = "seal"; f.t = 0; events.push({ kind: "fork-seal", thing: a.things[0].id }); }
  if (f.st === "back" && f.t >= FORK_S.back) { f.st = "asks"; f.t = 0; f.pick = null; }
  if (was !== f.st && f.st === "asks") events.push({ kind: "fork-asks" });
  carry(a);
  return f.st === "takes" && f.t >= FORK_S.takes ? f.roads[f.pick] : null;
}
/** How far the place's own light or fog has closed over the picture, 0 .. 1. */
export const covered = (f) => (f.st === "takes" ? ease(clamp01((f.t - (FORK_S.takes - FORK_S.dark)) / (FORK_S.dark - 0.1))) : 0);
