// Leaving an Adventure run in the middle of an area and carrying on later (prototype "adv_resume"; the owner, 2026-12-25:
// "I want you to be able to leave a run and resume it later"). No screen code; adventure-ui.js calls these.
//
// How it works, in plain words. An area is made from numbers: its seed, the switches it was made with, and what the run
// held as it began. Make it again from the same numbers and the same area comes out (seededBuild below: while an area is
// being made its dice are the seed's own, afterwards they are ordinary dice again). So the save holds those numbers, and
// only WHAT HAS CHANGED since: this chest open, that rock broken, the creature here with this much health.
//
// What has changed is found by comparing, never from a list of things to save. Everything the area holds is walked
// through (advbattle.js's `a`, and all it points to); whatever isn't as it was when the area was made goes into the save.
// So a new kind of thing, foe, boss or secret is kept the day it is written, as long as it is plain data (numbers, text,
// lists, plain objects, Maps, Sets). What can't be kept is left out by itself: functions, and a passing object that carries
// one (a hazard on its way, advhazards.js cues). SKIP names the few parts that are never state: tools, caches, controls.
//
//   const dice = seededBuild(seed);  const a = AB.newArea({..., rand: dice.rand});  dice.free();
//   const base = remember(a);            // straight after it is made
//   const mid = snapshot(a, base, {...}) // now and then: a small plain object, for the run's `mid` field
//   restore(a, base, mid)                // on an area made again: puts it all back, or throws (then: the area's start)
//
// The save's own version is FORMAT: raise it only when an older app could no longer read a save rightly.

import * as AB from "./advbattle.js";
import * as A from "./adventure.js";
import { FOES, GUARDIANS } from "./advfoes.js";

export const FORMAT = 1;
/** Seconds after coming back before anything attacks (over at once when the player attacks first). */
export const QUIET_S = 3;
/** Seconds between two automatic saves. */
export const EVERY_S = 15;

// ---------- the same area again ----------
const dice32 = (seed) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
/** The dice of an area being made: its seed's own until free() is called, then ordinary ones (`after`). */
export function seededBuild(seed, after = Math.random) {
  let own = dice32(Math.imul((seed ^ 0x2e5a4d) >>> 0, 2654435761) >>> 0);
  for (let k = 0; k < 4; k++) own(); // (close seeds start alike)
  return { rand: () => (own ? own() : after()), free() { own = null; } };
}

// ---------- what is never state ----------
/** By where they are: the area's tools, what is worked out again (caches, the creatures' numbers), the player's hands on
 * the controls, the shots in the air, and the footsteps the Muffles follow (laid again as it walks). */
const SKIP = {
  "": ["rand", "ground", "areaApi", "crewApi", "roadsFn", "hasKey", "events", "fired", "base", "stats", "fallsAt", "glowAt", "foePool", "sealedRoad", "name", "h",
    "routes", "hop", "hopWait", "hopBar"], // (a tapped walk that jumps: the map's links, worked out again, and the walk itself, which leaving ends)
  trail: ["list"],
  inst: ["rand", "hintRand", "ground", "ask", "sight", "ctl", "ai", "brain", "theirs", "fx", "quiz", "aiming", "aimS", "aimMoment", "aimCan", "harm"],
  "inst/mine/*": ["name", "look", "type", "species", "moves", "max", "atk", "def", "spd", "charging", "dash", "act", "air", "under", "thrown", "hold", "vx", "vy"],
  "foes/*": ["path", "row"],
};
const skipAt = Object.fromEntries(Object.entries(SKIP).map(([k, v]) => [k, new Set(v)]));
const NONE = new Set();
const skipOf = (path) => skipAt[path] || (path.startsWith("inst/mine/") && path.split("/").length === 3 ? skipAt["inst/mine/*"] : path.startsWith("foes/") && path.split("/").length === 2 ? skipAt["foes/*"] : NONE);

const isTyped = (v) => ArrayBuffer.isView(v) && !(v instanceof DataView);
/** What can be kept: lists, plain objects, Maps, Sets, lists of numbers. (Not a module, a class's object, a page part.) */
function kindOf(v) {
  if (v === null || typeof v !== "object") return null;
  if (Array.isArray(v)) return "list";
  if (v instanceof Map) return "map";
  if (v instanceof Set) return "set";
  if (isTyped(v)) return "typed";
  const p = Object.getPrototypeOf(v);
  return (p === Object.prototype || p === null) && !v[Symbol.toStringTag] ? "object" : null;
}
const isObj = (v) => v !== null && typeof v === "object";
/** An element's name in its list: "#id" when its id is its own there, else its place. */
function namesIn(list) {
  const n = new Map();
  for (const v of list) if (isObj(v) && (typeof v.id === "number" || typeof v.id === "string")) n.set(v.id, (n.get(v.id) || 0) + 1);
  return (v, i) => (isObj(v) && n.get(v.id) === 1 && !String(v.id).includes("/") ? `#${v.id}` : String(i));
}

/** Everything the area holds as it was made: each object with a copy of what it held then, under the first name (its way
 * from the top, "things/#12") it is found by. */
export function remember(a) {
  const base = new Map(); // object -> { path, was }
  const walk = (o, path) => {
    const kind = kindOf(o);
    if (!kind || base.has(o)) return;
    if (kind === "typed" || kind === "map" || kind === "set") { base.set(o, { path, was: kind === "map" ? new Map(o) : kind === "set" ? new Set(o) : o.slice() }); return; }
    if (kind === "list") {
      base.set(o, { path, was: o.slice() });
      const nameOf = namesIn(o);
      for (let i = 0; i < o.length; i++) if (isObj(o[i])) walk(o[i], `${path}/${nameOf(o[i], i)}`);
      return;
    }
    base.set(o, { path, was: { ...o } });
    const skip = skipOf(path);
    for (const k of Object.keys(o)) if (!skip.has(k) && isObj(o[k])) walk(o[k], path ? `${path}/${k}` : k);
  };
  walk(a, "");
  return { base, print: printOf(a) };
}
/** The object at `path` in the area `a` (as made again), or undefined. */
function at(a, path) {
  let o = a;
  if (path === "") return o;
  for (const k of path.split("/")) {
    if (!isObj(o)) return undefined;
    if (Array.isArray(o)) o = k[0] === "#" ? o.find((v) => isObj(v) && String(v.id) === k.slice(1)) : o[Number(k)];
    else if (Object.prototype.hasOwnProperty.call(o, k)) o = o[k];
    else return undefined;
  }
  return isObj(o) ? o : undefined;
}

// ---------- the area's fingerprint ----------
/** A short number for the ground and what was placed on it, as the area was made: every tile, prop and level of the map,
 * each thing with its place, each foe's kind. The same area on any device has the same; if the app's maps have changed,
 * it differs, and the area begins anew (places to a quarter of a pixel: two devices' last decimals may differ). */
export function printOf(a) {
  let h1 = 0x811c9dc5, h2 = 0x1b873593;
  const put = (n) => { h1 = Math.imul(h1 ^ n, 16777619); h2 = Math.imul(h2 ^ n, 0x5bd1e995); h2 ^= h2 >>> 13; };
  const text = (s) => { for (let i = 0; i < s.length; i++) put(s.charCodeAt(i)); put(31); };
  const seen = new Set();
  const walk = (v) => {
    if (typeof v === "string") text(v);
    else if (typeof v === "number") put(Number.isFinite(v) ? Math.round(v * 4) | 0 : 77);
    else if (typeof v === "boolean") put(v ? 3 : 5);
    else if (v == null) put(7);
    else {
      const kind = kindOf(v);
      if (!kind || seen.has(v)) { put(11); return; }
      seen.add(v);
      if (kind === "object") for (const k of Object.keys(v)) { if (typeof v[k] === "function") continue; text(k); walk(v[k]); }
      else if (kind === "map") for (const [k, x] of v) { walk(k); walk(x); }
      else { put(v.length || v.size || 0); for (const x of v) walk(x); }
    }
  };
  walk(a.map);
  for (const t of a.things) { text(String(t.kind)); put(t.id); put(Math.round(t.x * 4)); put(Math.round(t.y * 4)); }
  for (const f of a.foes) { text(String(f.kind)); put(f.id); }
  return `${(h1 >>> 0).toString(36)}.${(h2 >>> 0).toString(36)}`;
}

// ---------- writing down what has changed ----------
// A value in the save: a number, a text, true, false or null as it is; anything else is a short list whose first number says
// what it is. (Objects made since are written as their values only; the names of their fields are written once.)
const LIST = 0, OBJ = 1, KNOWN = 2, AGAIN = 3, ODD = 4, MAP = 5, SET = 6, SAME = 7, CUT = 8, NAMED = 9;
const round = (n) => (Number.isInteger(n) ? n : Number(Math.abs(n) >= 1 ? n.toFixed(3) : n.toPrecision(4))); // (a thousandth of a pixel or a second)

function writer(base) {
  const shapes = [], shapeAt = new Map(), made = new Map(), named = [], todo = []; // (made: an object new since -> its {out, n}; n once it is met a second time)
  const refTo = (o) => { todo.push(o); return [KNOWN, base.get(o).path]; };
  const hasFn = (o) => Object.values(o).some((x) => typeof x === "function");
  /** `drop`: what can't be kept (undefined: the caller leaves it out). */
  const value = (v, path = null) => {
    if (typeof v === "number") return Number.isFinite(v) ? round(v) : [ODD, v > 0 ? 1 : v < 0 ? 2 : 3];
    if (v === null || typeof v === "string" || typeof v === "boolean") return v;
    if (!isObj(v)) return undefined;
    if (base.has(v)) return refTo(v);
    if (made.has(v)) { const m = made.get(v); if (m.n == null) { m.n = named.length; named.push(m); } return [AGAIN, m.n]; }
    const kind = kindOf(v);
    if (!kind || (kind === "object" && hasFn(v))) return undefined;
    const out = [], mark = { out, n: null };
    made.set(v, mark);
    if (kind === "object") {
      const skip = path === null ? NONE : skipOf(path), names = [], vals = [];
      for (const k of Object.keys(v)) {
        if (skip.has(k) || k === "__proto__") continue;
        const x = value(v[k]);
        if (x !== undefined) { names.push(k); vals.push(x); }
      }
      const key = names.join("\n");
      if (!shapeAt.has(key)) { shapeAt.set(key, shapes.length); shapes.push(names); }
      out.push(OBJ, shapeAt.get(key));
      for (const x of vals) out.push(x);
      return out;
    }
    if (kind === "map") { out.push(MAP); for (const [k, x] of v) { const kk = value(k), xx = value(x); if (kk !== undefined && xx !== undefined) out.push(kk, xx); } return out; }
    out.push(kind === "set" ? SET : LIST);
    for (const x of v) { const y = value(x, path === null ? null : `${path}/0`); if (y !== undefined) out.push(y); else if (kind !== "set" && !isObj(x)) out.push(null); }
    return out;
  };
  /** A list against what it was: undefined when nothing changed; else the shortest way to say it. (Runs of places are
   * written as text, "3 2 5 1": three on, two of them, five on, one.) */
  const list = (now, was, path) => {
    if (now.length === was.length) {
      const diff = [];
      for (let i = 0; i < now.length; i++) if (now[i] !== was[i] && !(now[i] !== now[i] && was[i] !== was[i])) diff.push(i);
      if (!diff.length) return undefined;
      if (diff.length <= now.length / 2) { // (a few places: each new value once, with the runs of places it fills)
        const by = new Map();
        for (const i of diff) { const v = value(now[i]); const k = isObj(now[i]) && !base.has(now[i]) ? now[i] : JSON.stringify(v === undefined ? null : v); if (!by.has(k)) by.set(k, { v: v === undefined ? null : v, at: [] }); by.get(k).at.push(i); }
        const out = [SAME];
        for (const { v, at: places } of by.values()) {
          const runs = [];
          let last = 0;
          for (let i = 0; i < places.length;) { let n = 1; while (places[i + n] === places[i] + n) n++; runs.push(places[i] - last, n); last = places[i] + n; i += n; }
          out.push(v, runs.join(" "));
        }
        return out;
      }
    }
    if (isTyped(now)) return [LIST, ...Array.from(now, (x) => value(x))];
    // what was there, in its order, less some; then what came since
    const gone = [];
    let j = 0, i = 0;
    for (; i < now.length; i++) {
      let k = j;
      while (k < was.length && was[k] !== now[i]) k++;
      if (k >= was.length) break;
      for (; j < k; j++) gone.push(j);
      j = k + 1;
    }
    for (; j < was.length; j++) gone.push(j);
    if (was.length && gone.length < was.length) {
      const add = value(now.slice(i), path);
      const runs = [];
      let last = 0;
      for (let q = 0; q < gone.length;) { let n = 1; while (gone[q + n] === gone[q] + n) n++; runs.push(gone[q] - last, n); last = gone[q] + n; q += n; }
      return [CUT, runs.join(" "), ...add.slice(1)];
    }
    return value(now.slice(), path);
  };
  /** An object met twice gets its name where it was written down. */
  const nameThem = () => { for (const { out, n } of named) { const inner = out.slice(); out.length = 0; out.push(NAMED, n, inner); } };
  return { shapes, todo, value, list, nameThem };
}

/** What has changed in the area since it was made: { path: { field: value } } with what fields are gone, as text. */
function changes(a, { base }) {
  const w = writer(base);
  const out = {}, done = new Set();
  const visit = (o) => {
    if (done.has(o)) return;
    done.add(o);
    const { path, was } = base.get(o), kind = kindOf(o);
    if (kind === "map" || kind === "set") {
      let same = o.size === was.size;
      if (same) for (const e of o) { if (kind === "map" ? was.get(e[0]) !== e[1] : !was.has(e)) { same = false; break; } }
      if (!same) out[path] = { $: w.value(kind === "map" ? new Map(o) : new Set(o)) };
      return;
    }
    if (kind === "typed" || kind === "list") {
      const d = w.list(o, was, path);
      if (d !== undefined) out[path] = { $: d };
      if (kind === "list") for (const v of o) if (isObj(v) && base.has(v)) visit(v);
      return;
    }
    const skip = skipOf(path), diff = {}, gone = [];
    let any = false;
    for (const k of Object.keys(o)) {
      if (skip.has(k)) continue;
      const v = o[k], old = was[k];
      if (typeof v === "function") continue;
      if (v !== old && !(v !== v && old !== old)) {
        const sub = path ? `${path}/${k}` : k, lists = (Array.isArray(v) || isTyped(v)) && !base.has(v) && (Array.isArray(old) || isTyped(old));
        // (a list put in another's place, as filter() and slice() do: said by what differs from the one before)
        const before = lists && base.has(old) ? base.get(old).was : null;
        const d = before ? w.list(v, before, sub) : w.value(v, sub);
        if (d !== undefined) { diff[k] = d; any = true; }
        else if (before) { /* (a new list with the same in it: nothing to say) */ }
        else if (old != null && typeof old !== "function") { gone.push(k); any = true; }
        if (lists) for (const x of v) if (isObj(x) && base.has(x)) visit(x);
      } else if (isObj(v) && base.has(v)) visit(v);
    }
    for (const k of Object.keys(was)) if (!skip.has(k) && typeof was[k] !== "function" && !Object.prototype.hasOwnProperty.call(o, k)) { gone.push(k); any = true; }
    if (any) out[path] = gone.length ? { ...diff, $gone: gone } : diff;
  };
  visit(a);
  while (w.todo.length) visit(w.todo.pop());
  w.nameThem();
  return JSON.stringify([w.shapes, out]);
}

// ---------- putting it back ----------
const BAD = new Set(["__proto__", "constructor", "prototype"]);
function putBack(a, text) {
  const [shapes, all] = JSON.parse(text);
  if (!Array.isArray(shapes) || kindOf(all) !== "object" || Object.values(all).some((d) => kindOf(d) !== "object")) throw new Error("advresume: not a save");
  // every name is looked up first, while the area is still as it was made
  const known = new Map(), wantAt = (path) => {
    if (known.has(path)) return known.get(path);
    const o = at(a, String(path));
    if (!o) throw new Error(`advresume: nothing at ${path}`);
    known.set(path, o);
    return o;
  };
  const defs = [];
  const scan = (v) => { if (!Array.isArray(v)) return; if (v[0] === KNOWN) { wantAt(v[1]); return; } if (v[0] === NAMED) defs[v[1]] = v[2]; for (const x of v) scan(x); };
  for (const [path, diff] of Object.entries(all)) { wantAt(path); for (const [k, v] of Object.entries(diff)) if (k !== "$gone") scan(v); }
  const lists = new Map(); // (a list as it was made, before anything is put in it)
  for (const o of known.values()) { if (Array.isArray(o) || isTyped(o)) lists.set(o, o.slice()); else if (kindOf(o) === "object") for (const v of Object.values(o)) if (Array.isArray(v) || isTyped(v)) lists.set(v, v.slice()); }
  const made = [];
  const value = (v, n = null) => { // (`n`: the name this one goes by)
    if (!Array.isArray(v)) return v;
    switch (v[0]) {
      case LIST: { const o = []; if (n !== null) made[n] = o; for (let i = 1; i < v.length; i++) o.push(value(v[i])); return o; }
      case OBJ: {
        const o = {}, names = shapes[v[1]];
        if (n !== null) made[n] = o;
        names.forEach((k, i) => { if (!BAD.has(k)) o[k] = value(v[i + 2]); else value(v[i + 2]); });
        return o;
      }
      case KNOWN: return wantAt(v[1]);
      case AGAIN: case NAMED: if (v[1] in made) return made[v[1]]; if (!defs[v[1]]) throw new Error("advresume: a broken link"); return value(defs[v[1]], v[1]);
      case ODD: return v[1] === 1 ? Infinity : v[1] === 2 ? -Infinity : NaN;
      case MAP: { const o = new Map(); if (n !== null) made[n] = o; for (let i = 1; i < v.length; i += 2) { const k = value(v[i]); o.set(k, value(v[i + 1])); } return o; }
      case SET: { const o = new Set(); if (n !== null) made[n] = o; for (let i = 1; i < v.length; i++) o.add(value(v[i])); return o; }
      default: throw new Error("advresume: not a value");
    }
  };
  const runs = (text, fn) => { const r = String(text || "").split(" ").filter(Boolean).map(Number); let i = 0; for (let k = 0; k < r.length; k += 2) { i += r[k]; for (let n = 0; n < r[k + 1]; n++) fn(i++); } };
  /** A list from what it was and what is said of it. */
  const list = (v, was) => {
    if (v[0] === SAME) {
      if (!was) throw new Error("advresume: a list is missing");
      const o = was.slice();
      for (let k = 1; k < v.length; k += 2) { const x = value(v[k]); runs(v[k + 1], (i) => { if (!(i < o.length)) throw new Error("advresume: past a list's end"); o[i] = x; }); }
      return o;
    }
    if (v[0] === CUT) {
      if (!was) throw new Error("advresume: a list is missing");
      const gone = new Set();
      runs(v[1], (i) => gone.add(i));
      const o = [];
      for (let i = 0; i < was.length; i++) if (!gone.has(i)) o.push(was[i]);
      for (let k = 2; k < v.length; k++) o.push(value(v[k]));
      return o;
    }
    const o = value(v);
    if (!Array.isArray(o)) throw new Error("advresume: not a list");
    return o;
  };
  const sets = []; // (all worked out before the first change, so a broken save changes nothing)
  for (const [path, diff] of Object.entries(all)) {
    const o = wantAt(path);
    if (diff.$ !== undefined) {
      if (o instanceof Map || o instanceof Set) { const v = value(diff.$); if (v.constructor !== o.constructor) throw new Error("advresume: another kind"); sets.push(() => { o.clear(); if (o instanceof Map) for (const [k, x] of v) o.set(k, x); else for (const x of v) o.add(x); }); } else {
        const v = list(diff.$, lists.get(o));
        sets.push(isTyped(o) ? () => { for (let i = 0; i < o.length; i++) o[i] = v[i]; } : () => { o.length = 0; for (const x of v) o.push(x); });
      }
      continue;
    }
    for (const [k, v] of Object.entries(diff)) {
      if (k === "$gone") { for (const g of v) if (!BAD.has(g)) sets.push(() => { delete o[g]; }); continue; }
      if (BAD.has(k)) continue;
      const x = Array.isArray(v) && (v[0] === SAME || v[0] === CUT) ? list(v, lists.get(o[k])) : value(v);
      sets.push(() => { o[k] = x; });
    }
  }
  for (const f of sets) f();
}

// ---------- the save ----------
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
/** The team's health now, each creature's share of its whole. */
const shares = (a) => a.inst.mine.map((f) => (f.fainted ? 0 : Math.max(0, Math.min(1, f.hp / Math.max(1, f.max)))));

/**
 * The run as it stands in the middle of an area, for the game save: everything the player owns now in the run's own fields
 * (so a device that can't put the area back, or an older app, starts the area with all of it), and the area in `mid`:
 *   f       this save's version (FORMAT); app: the app's version that wrote it
 *   print   the area's fingerprint as it was made
 *   from    what the run held as the area began, where that differs from now (the area is made from it again)
 *   how     the switches the area was made with; sealed: the run's sealed door, if it was due here
 *   team    the creatures' seeds, in order; out: which one is out; hp: each one's share of health
 *   way     the Waystone's cards [answered, asked], or null while it isn't found yet
 *   s       what has changed since the area was made
 */
export function midRun(a, base, { start, how = {}, sealed = null, team = [], app = "", now = Date.now() }) {
  const run = { ...start, letters: Math.floor(num(a.run.letters)), items: { ...a.run.items }, relic: a.ist.relic || null, cards: a.run.cards, beaten: { ...a.run.beaten },
    minutes: a.run.minutes, hp: shares(a).map(round), stage: "area", at: Math.max(now / 1000, num(start.at) + 0.001),
    ...(a.ends && a.run.words ? { words: a.run.words.slice() } : {}), // (prototype last_ending)
    ...(a.run.ups ? { ups: { ...a.run.ups } } : {}), ...(a.crewOn ? { crew: a.run.crew.slice(), crewHome: a.run.crewHome.slice() } : {}), ...(a.sealedShown ? { sealedShown: true } : {}) };
  delete run.mid;
  const from = {};
  for (const k of new Set([...Object.keys(start), ...Object.keys(run)])) {
    if (k === "at" || k === "mid") continue;
    if (JSON.stringify(start[k]) !== JSON.stringify(run[k])) from[k] = start[k] === undefined ? null : start[k];
  }
  const way = a.things.find((t) => t.kind === "waystone");
  const mid = { f: FORMAT, ...(app ? { app } : {}), print: base.print, from, how, ...(sealed ? { sealed } : {}), team: team.slice(0, 6), out: a.inst.me, hp: shares(a),
    way: way && !(a.world && !a.world.seen) ? [num(way.got), num(way.need)] : null, phase: a.phase, s: changes(a, base) };
  if (mid.s.length <= A.MID_MOST) run.mid = mid; // (never seen so long; then the run is kept without its area, which begins again)
  return run;
}
const verNums = (s) => String(s || "").split(".").map((x) => parseInt(x, 10) || 0);
/** Whether app version `x` is later than `y` ("0.99.10" is later than "0.99.9"). */
export function laterApp(x, y) {
  if (!x || !y) return false;
  const p = verNums(x), q = verNums(y);
  for (let i = 0; i < Math.max(p.length, q.length); i++) if ((p[i] || 0) !== (q[i] || 0)) return (p[i] || 0) > (q[i] || 0);
  return false;
}
/** A saved area this app is too old to read, or was written by a later app. */
export const fromLater = (mid, app = "") => !!mid && (Number(mid.f) > FORMAT || laterApp(mid.app, app));
/** The run as it was when the area began: what the area is made from. */
export function startOf(run) {
  const out = { ...run, ...(run.mid && run.mid.from) };
  delete out.mid;
  return A.cleanRun(out);
}

/** Put a saved area back onto `a`, the same area just made again. Throws when it doesn't fit (another map, a foe this app
 * doesn't know, a broken save): the caller then starts the area anew with everything the player owns. */
export function restore(a, base, mid, { quiet = QUIET_S } = {}) {
  if (Number(mid.f) > FORMAT) throw new Error("advresume: a later version");
  if (mid.print !== base.print) throw new Error("advresume: another map");
  putBack(a, mid.s);
  // a foe this app doesn't know is left out; without its guardian the area can't be finished
  a.foes = a.foes.filter((f) => isObj(f) && (f.guardian ? GUARDIANS[f.guardian] : FOES[f.kind]) && Number.isFinite(f.x) && Number.isFinite(f.y));
  if (a.phase === "guardian" && !(a.place && !a.place.crossed) && !a.foes.some((f) => f.id === a.guardian)) throw new Error("advresume: its guardian is gone");
  if (!a.inst.mine[a.inst.me] || !Number.isFinite(a.inst.time) || a.over) throw new Error("advresume: not a run");
  // (prototype adv_boss_places: on the way down to its own place it isn't there yet)
  // hazards on their way carry functions, so they weren't kept: what sent them warns again
  if (a.hazard && a.hazard.parts) for (const p of Object.values(a.hazard.parts)) {
    if (p.state === "coming") { p.state = "low"; p.next = 0; }
    for (const l of Object.values(p)) if (Array.isArray(l)) for (const o of l) if (isObj(o) && o.telling) o.telling = false;
  }
  AB.settle(a, { hp: Array.isArray(mid.hp) ? mid.hp : [], quiet });
  const m = a.inst.mine[a.inst.me];
  if (![m.x, m.y, m.hp].every(Number.isFinite)) throw new Error("advresume: the creature is nowhere");
  AB.view(a); // (what can't be drawn can't be played)
  return a;
}
