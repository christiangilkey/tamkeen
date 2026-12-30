// Muffles who walk a run with you (prototype "adv_crew"; the owner, 2026-12-23: "I also want the ability for them to
// recruit muffles, but like different types of muffles with different weapons, move around in different ways and attack
// in different ways ... Maybe some are trapped by enemies. Maybe some are like buried underground and you have to find
// them"). The design, the other kinds and the numbers: adventure-big-muffles.md in the notes folder.
//
// No screen code here (advcrew-draw.js draws them, advcrew-ui.js has their words), and nothing imported from
// advbattle.js: the engine hands its helpers over in `api` (advbattle.js crewApi).
//
// The rules, in plain words:
//   - A Muffle is found, not bought. It lost its words, so the player answers CREW.cards real cards and it remembers
//     them, one a card. Right or wrong counts the same (the seal every other thing uses, adventure.js sealAnswer).
//   - CREW.most of them walk with you. One freed when there is no room goes home safe, and leaves you some letters.
//   - They only ever help with the foe YOU are fighting, and stop at a share of its health (`floor`, `guardFloor`):
//     the rest is the player's. With the finishing moves on (adv_finishers) that is over the worn line, so the player is
//     always the one who wears a foe down and finishes it.
//   - While a card is open, or the shield is up, they do nothing at all, as the foes do.
//   - No Muffle is ever a foe, or beaten. One caught in a foe's attack sits down winded for a while and gets up.
//   - They walk where the player walked (a trail of the creature's own footsteps), so no wall, cliff, stairway or water
//     can part them from it, and no path is ever worked out for them.
import { inside, HIT_UP } from "./crowdbattle.js";
import { AREA_FOES } from "./advfoes.js";
import { onlyThere } from "./advboss-moves.js";
import { gaitTick, newGait } from "./mufflewalk.js";
import * as WY from "./advcrewways.js";

/** The numbers (tuned by tools/game_sim/adventure-run-sim.mjs --real --crew; the notes file has the results). */
export const CREW = {
  most: 2,            // how many walk with you at once
  cards: 1,           // real cards to help one remember (Chris, 2026-12-29; was 5: its guards are what it costs)
  chance: { cage: 0.6, buried: 0.6 }, // how often an area holds one, each way (the run's first area always holds one)
  floor: 0.4,         // no Muffle takes a foe below this share of its health...
  guardFloor: 0.7,    // ...nor a guardian below this
  thanks: 16,         // loose letters (before the fog scales them) from one that goes home, there being no room
  winded: 4,          // s: caught in an attack, it sits this long
  dig: 1.2,           // s standing still on a buried one
  hear: 200,          // px: its tapping shows from here
  tell: 100,          // px: the player is told about one this close
};
/**
 * The kinds built so far. `gap`: px behind you on your trail; `way`: how it fights; `every`: s between its goes;
 * `share` / `guardShare`: how much of a foe's (a guardian's) whole health one of its hits takes; `reach`: px; `wait` s
 * from the start of its move until it lands; `first`: what its opening blow takes (fights were over before one ever acted). The names are real ones from the app's languages, each with its story and its
 * source in names-cultural.md (notes): Till, German, after Till Eulenspiegel, who worked for a baker and baked owls and
 * monkeys; Biel, Catalan, a slinger as the Balearic islands were famous for; Siraj, Arabic, "lamp". Written here only. `art`: STAND-IN, a village Muffle's strip until its own is drawn.
 */
export const KINDS = {
  till: { name: "Till", way: "close", gap: 40, every: 4.3, share: 0.2, first: 0.09, guardShare: 0.01, reach: 150, wait: 0.42, shove: 10, art: "baker" },
  biel: { name: "Biel", way: "far", gap: 62, every: 3.4, share: 0.12, first: 0.07, guardShare: 0.006, reach: 190, wait: 0.55, art: "herald" },
  siraj: { name: "Siraj", way: "light", gap: 50, every: 10, share: 0, guardShare: 0, reach: 130, wait: 0.5, sees: 240, art: "lampkeeper" },
};
export const CREW_IDS = Object.keys(KINDS);
/** The things a Muffle is found in, on the area's list of things. */
export const isCrew = (t) => !!t && (t.kind === "crew_cage" || t.kind === "crew_buried");
/** Whether its cards can be answered now: its guards beaten, or dug up; not yet helped. */
export const usable = (t) => isCrew(t) && !!t.ready && !t.done;
/** A run's list of Muffles, checked (a save, another device): known ones, each once. */
export const cleanCrew = (v, most = CREW.most) => (Array.isArray(v) ? [...new Set(v.filter((id) => typeof id === "string" && Object.hasOwn(KINDS, id)))].slice(0, most) : []);

const OPEN = { reach: 240, speed: 330, wait: 0.24, other: 0.4 }; // the opening act: from how far, px; how fast the close one runs in, px a second; its wind-up, s
const STEP = 8;            // px between two of the trail's crumbs
const KEEP = 72;           // crumbs kept
const LOST = 330;          // px behind on the trail: it catches up at once
const DUCKS = new Set(["circle", "line", "cone"]); // (the marks a Muffle runs out of, and can be caught in; a wave, a ball or a struck room it just ducks under)
const CLEAR = 34;          // px: beside a creature that stands, not behind its (much bigger) picture
const ROOM = 34;           // px on the trail between one Muffle and the next: a good body's width (Chris's lamplighter and baker walked as one body)
const BODY = { x: 26, y: 28 }; // px: nearer than this both ways, one covers the other
const OUT = 120;           // px a second, out of a danger mark
const START = 8, GAIN = 420, BRAKE = 520; // px behind its place before it sets off; px a second each second, gained and lost
const HOP_S = 0.3;         // a hop over what it can't walk on
const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rng32 = (seed) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

// ---------- the start of an area ----------
/** The Muffles walking with the run come in with the creature, and the area's own are placed. Called once the area's
 * other things have their spots; with random numbers of its own, so nothing else moves. `api`: advbattle.js crewApi. */
export function begin(a, seed, api) {
  const run = a.run;
  run.crew = cleanCrew(run.crew);
  run.crewHome = cleanCrew(run.crewHome, 20);
  a.crew = [];
  a.trail = { list: [], n: 0 };
  a.crewFx = [];
  a.ways = WY.WAYS_ON;
  const m = api.me();
  for (const id of run.crew) join(a, id, m);
  if (a.calm) return;
  const own = a.rand;
  a.rand = rng32(Math.imul((seed ^ 0x3c4e) >>> 0, 2654435761) >>> 0);
  for (let k = 0; k < 4; k++) a.rand();
  try {
    const free = CREW_IDS.filter((id) => !run.crew.includes(id) && !run.crewHome.includes(id));
    let ways = ["cage", "buried"].filter((w) => a.rand() < CREW.chance[w]);
    if (a.peaceful) ways = ways.filter((w) => w !== "cage"); // (prototype hidden_foes)
    if (!a.peaceful && !ways.length && !(run.cleared > 0) && !run.crew.length) ways.push(a.rand() < 0.5 ? "cage" : "buried"); // (the first area: always one to find)
    for (const way of ways) {
      if (!free.length) break;
      const at = api.area.spotAt({ min: 300, quiet: true, apart: 170 }) || api.area.spotAt({ min: 180, quiet: true, apart: 110 });
      if (!at) continue;
      const who = free.splice(Math.floor(a.rand() * free.length), 1)[0];
      const t = api.area.addThing({ kind: way === "cage" ? "crew_cage" : "crew_buried", who, x: at.x, y: at.y, secret: false, need: CREW.cards, got: 0, ready: false, done: false, dig: 0 });
      if (way === "cage") {
        const pool = (AREA_FOES[a.area] || AREA_FOES.willow).locals;
        const two = api.area.guards(t, a.foePool ? a.foePool[0] : pool[Math.floor(a.rand() * pool.length)], 2);
        if (!two.length) t.ready = true; // (nobody could stand there: the cage is unwatched)
      }
    }
  } finally { a.rand = own; }
}
function join(a, id, at) {
  const c = { kind: id, x: at.x - 6, y: at.y + 2, face: -1, go: null, at: null, state: "follow", t: 0, foe: null, nextAt: a.inst.time + 1.5, winded: 0, hold: 0, hop: null, zone: 0, lag: 0, v: 0, gait: newGait(-1) };
  a.crew.push(c);
  return c;
}

// ---------- found: the guards, the digging, the cards ----------
/** A guard of thing `t` is down (advbattle.js guardDown): the last one gone, the cage can be opened. */
export function guardsGone(a, t, f, events) {
  if (!isCrew(t)) return false;
  if (!t.ready && !a.foes.some((o) => o.guard === t.id && o !== f && !o.leave)) { t.ready = true; events.push({ kind: "crew-ready", how: "cage", who: t.who, thing: t.id, x: t.x, y: t.y }); }
  return true;
}
const watchers = (a, t) => a.foes.filter((o) => o.guard === t.id && !o.leave);
/** The cage the player stands beside while guards of it still stand, and the nearest of them, where the button will be (the
 * owner, 2026-12-29, beside a cage: "How do I open this dude"): {thing, who, foe: {x, y, type}} or null. */
export function watched(a, m, near) {
  if (!m || m.fainted) return null;
  const t = a.things.find((x) => x.kind === "crew_cage" && !x.ready && !x.done && dist(x, m) < near), f = t && watchers(a, t).sort((p, q) => dist(p, m) - dist(q, m))[0];
  return f ? { thing: t.id, who: t.who, foe: { x: f.x, y: f.y, type: f.type } } : null;
}
/** What the button by it asks (advbattle.js nearThing). Cards answered before the player walked off still count. */
export const offer = (t) => {
  const kept = Math.min(t.need - 1, t.got || 0); // (a run saved when it took more cards: the next answer frees them)
  return { thing: t.id, kind: "crew", who: t.who, letters: 0, cards: t.need - kept, can: true, why: null, ...(kept > 0 ? { kept, of: t.need } : {}) };
};
/** A card answered for it (`got`: the seal's count); `full`: the last one. It joins, or goes home when there is no room. */
export function remembered(a, t, got, full, api) {
  t.got = Math.min(t.need, got);
  if (!full || t.done) return [];
  t.done = true;
  t.doneAt = a.inst.time;
  const ev = { who: t.who, thing: t.id, x: t.x, y: t.y };
  if (a.crew.length < CREW.most) {
    a.run.crew.push(t.who);
    const c = join(a, t.who, t);
    c.nextAt = a.inst.time + 3;
    return [{ kind: "crew-joined", ...ev }];
  }
  a.run.crewHome.push(t.who);
  const n = api.letters(CREW.thanks);
  api.area.drop("letters", n, { x: t.x, y: t.y + 8 });
  return [{ kind: "crew-home", ...ev, letters: n }];
}

// ---------- every step ----------
export function tick(a, h, events, api) {
  const m = api.me(), now = a.inst.time;
  if (!m) return;
  findTick(a, m, h, events);
  a.crewFx = a.crewFx.filter((x) => now < x.until);
  if (!a.crew.length || m.fainted) return;
  trailTick(a, m, h);
  WY.tick(a, h, events, api); // (prototype muffle_ways: on the way and at bosses)
  order(a);
  const foe = api.shielded() ? null : target(a, api);
  opens(a, foe);
  stops(a, foe, h, events, api);
  for (const c of a.crew) {
    const x = c.x, y = c.y;
    member(a, c, m, foe, h, events, api);
    if (c.state === "act" || c.state === "out") c.gait.look = c.face;
    if (!c.hop) gaitTick(c.gait, c.x - x, c.y - y, h); // (what is seen goes by the way it really went, whatever moved it)
    if (c.state !== "follow" || c.hop || c.winded) c.v = c.gait.v;
  }
}
/** The buried and the caged: told of when near; a cage with nobody left to watch it can be opened; a buried one dug up by standing still on it. */
function findTick(a, m, h, events) {
  for (const t of a.things) {
    if (!isCrew(t) || t.done || m.fainted) continue;
    const d = dist(t, m);
    if (t.kind === "crew_cage" && !t.ready && !watchers(a, t).length) { // (its guards gone some other way: sent off as the area's boss fell, or missing from a saved run; it never stays shut for good)
      t.ready = true;
      if (d < CREW.tell) { t.told = true; events.push({ kind: "crew-ready", how: "cage", who: t.who, thing: t.id, x: t.x, y: t.y }); }
    }
    if (!t.told && d < CREW.tell) { t.told = true; events.push({ kind: "crew-near", how: t.kind === "crew_cage" ? "cage" : "buried", who: t.who, thing: t.id, ready: t.ready }); }
    if (t.kind !== "crew_buried" || t.ready) continue;
    if (d < 26 && a.stillFor > 0.15 && !a.jump) t.dig += h;
    else t.dig = Math.max(0, t.dig - h * 0.5);
    if (t.dig >= CREW.dig) { t.ready = true; events.push({ kind: "crew-ready", how: "buried", who: t.who, thing: t.id, x: t.x, y: t.y }); }
  }
}
/** The creature's own footsteps, one every STEP px. A leap too long to be a walk (a stairway, a drop) starts it afresh,
 * and the Muffles come out where the creature did. */
function trailTick(a, m, h) {
  const tr = a.trail, last = tr.list[tr.list.length - 1];
  const gone = tr.me ? dist(tr.me, m) : 0; // (how fast the creature goes, smoothed: its Muffles keep that pace)
  if (h > 0) tr.v = (tr.v || 0) + ((gone > 30 ? 0 : gone / h) - (tr.v || 0)) * (1 - Math.exp(-h / 0.15));
  tr.to = gone > 0 && gone <= 30 ? { x: (m.x - tr.me.x) / gone, y: (m.y - tr.me.y) / gone } : null; // (the way it goes now)
  tr.me = { x: m.x, y: m.y };
  if (last && dist(last, m) > 90) {
    tr.list.length = 0;
    a.crew.forEach((c, i) => { Object.assign(c, { x: m.x - 4 + i * 8, y: m.y - 3 - i * 2, at: null, hop: null, state: "follow", foe: null }); });
  } else if (last && dist(last, m) < STEP) return;
  tr.list.push({ n: ++tr.n, x: m.x, y: m.y });
  if (tr.list.length > KEEP) tr.list.shift();
}
/** The foe they may help with: the one the player is fighting, while there is health in it that is theirs to take. */
function target(a, api) {
  const f = a.engaged == null ? null : a.foes.find((x) => x.id === a.engaged);
  return f && !f.leave && !f.hidden && !f.worn && f.state !== "wander" ? f : null;
}
/** A fight begins: one of them acts at once, with a lighter blow, turn by turn; the other only if that one hasn't got there
 * after OPEN.other s. (Both at once: clumsy players won 43 of 100 runs instead of 33.) Then each at its own pace. */
function opens(a, f) {
  if (!f) return;
  const now = a.inst.time, L = a.crew, go = (c) => { if (!c) return; c.opening = f.id; if (c.state === "follow" || c.state === "back") c.nextAt = now; };
  if (!(a.crewMet ||= []).includes(f.id)) {
    a.crewMet.push(f.id); if (a.crewMet.length > 40) a.crewMet.shift();
    for (const c of L) c.opening = null;
    a.crewTurn = (a.crewTurn || 0) + 1; a.crewOpen = { foe: f.id, at: now, one: L[a.crewTurn % L.length], more: L.length > 1 };
    go(a.crewOpen.one);
  }
  const o = a.crewOpen;
  if (o && o.foe === f.id && o.more && now - o.at > OPEN.other) { o.more = false; if (o.one.opening === f.id && o.one.state !== "act") { o.one.opening = null; go(L.find((c) => c !== o.one)); } }
}
/** The foe is down to what is the player's own to take: one of them says so, once a fight and not in every fight, so that it doesn't look broken. */
function stops(a, f, h, events, api) {
  if (!f || wearable(f) || api.focused()) { a.crewFloor = 0; return; }
  a.crewFloor = (a.crewFloor || 0) + h;
  if (a.crewFloor < 0.8 || a.crewSaid === f.id || a.inst.time < (a.crewSaidAt || 0)) return;
  const c = a.crew.find((o) => KINDS[o.kind].way !== "light" && !o.winded && !o.hop && o.state === "follow" && dist(o, f) < KINDS[o.kind].reach + 60);
  if (!c) return;
  a.crewSaid = f.id; a.crewSaidAt = a.inst.time + 25; c.face = f.x < c.x ? -1 : 1; c.cheer = a.inst.time + 0.9;
  events.push({ kind: "crew-stops", who: c.kind, foe: f.id, x: c.x, y: c.y });
}
export const floorOfFoe = (f) => f.max * (f.guardian ? CREW.guardFloor : CREW.floor);
const wearable = (f) => f.hp > floorOfFoe(f) + 0.5;
/** Takes one Muffle's share off a foe, never past the floor, through the engine's own hurtFoe. */
function wear(a, c, f, events, api) {
  const K = KINDS[c.kind], first = c.opening === f.id && !f.guardian, dmg = Math.min(f.max * (f.guardian ? K.guardShare : first ? K.first : K.share), f.hp - floorOfFoe(f));
  if (c.opening === f.id) c.opening = null;
  if (!(dmg > 0)) return;
  const was = f.hp; api.hurt(f, dmg, events, { crew: c.kind, from: { x: c.x, y: c.y } });
  if (was - f.hp >= 0.5) events.push({ kind: "crew-hit", who: c.kind, foe: f.id, dmg: Math.max(1, Math.round(was - f.hp)), x: f.x, y: f.y }); // (its own number: advcrewshow-ui.js)
}
/** Who walks first behind you, then who: the kind that keeps closer; once you have walked back through them, whoever is nearer to
 * you now, so that they never have to pass through each other. */
function order(a) {
  const key = (c) => KINDS[c.kind].gap, L = (a.crewOrder || []).filter((c) => a.crew.includes(c));
  for (const c of a.crew) if (!L.includes(c)) { const at = L.findIndex((o) => key(o) > key(c)); L.splice(at < 0 ? L.length : at, 0, c); }
  for (let i = 1; i < L.length; i++) {
    const p = L[i - 1], c = L[i];
    if (p.state === "follow" && c.state === "follow" && !p.hop && !c.hop && c.lag + 12 < p.lag) { L[i - 1] = c; L[i] = p; }
  }
  a.crewOrder = L;
}
/** The Muffle walking before `c`, or null. */
const before = (a, c) => { const L = a.crewOrder || a.crew; return L[L.indexOf(c) - 1] || null; };
/** Its place on your trail, px behind you: one alone keeps its own `gap`; of several the first keeps the closest one's, the next a
 * body's room behind it. */
export function gapOf(a, c) {
  if (a.crew.length < 2) return KINDS[c.kind].gap;
  return Math.min(...a.crew.map((o) => KINDS[o.kind].gap)) + ROOM * Math.max(0, (a.crewOrder || a.crew).indexOf(c));
}
const covers = (o, c) => Math.abs(o.x - c.x) < BODY.x && Math.abs(o.y - c.y) < BODY.y;
/** Whether a Muffle may walk straight from `p` to `q`: ground it can stand on all the way, on one level. */
const clear = (api, p, q) => {
  const n = Math.max(1, Math.ceil(dist(p, q) / 8));
  for (let i = 1; i <= n; i++) if (!api.stand(p.x + ((q.x - p.x) * i) / n, p.y + ((q.y - p.y) * i) / n)) return false;
  return api.level(p, q);
};
/** One step straight toward `to` at `speed`; returns true once there. Nothing is asked of the ground: the caller did. */
function walk(c, to, speed, h) {
  const d = dist(c, to), s = Math.min(d, speed * h);
  if (d < 0.5) { c.go = null; return true; }
  c.go = { x: (to.x - c.x) / d, y: (to.y - c.y) / d };
  if (Math.abs(c.go.x) > 0.2) c.face = c.go.x < 0 ? -1 : 1;
  c.x += c.go.x * s; c.y += c.go.y * s;
  return d - s < 0.5;
}
const hopTo = (c, p, now) => { c.hop = { x0: c.x, y0: c.y, x1: p.x, y1: p.y, at: now }; c.face = p.x < c.x ? -1 : 1; };

function member(a, c, m, foe, h, events, api) {
  const K = KINDS[c.kind], now = a.inst.time;
  c.go = null;
  if (c.hop) { // (in the air: over a fence, a brook, a cliff's edge the creature jumped)
    const k = clamp((now - c.hop.at) / HOP_S, 0, 1);
    c.x = c.hop.x0 + (c.hop.x1 - c.hop.x0) * k; c.y = c.hop.y0 + (c.hop.y1 - c.hop.y0) * k;
    if (k >= 1) c.hop = null;
    return;
  }
  if (c.winded > 0) { c.winded = Math.max(0, c.winded - h); return; }
  if (caught(a, c, events)) return;
  if (c.state === "follow" && (stepOut(a, c, h, api) || now < c.hold)) return;
  if (c.state !== "follow" && (dist(c, m) > 230 || (c.state !== "back" && (!foe || foe.id !== c.foe || api.shielded())))) { c.state = c.state === "back" ? "follow" : "back"; c.foe = null; c.t = 0; }
  if (c.state === "out") { // the close one runs in...
    const to = { x: foe.x + (c.x < foe.x ? -20 : 20), y: foe.y + 2 };
    c.t += h;
    if (c.t > 1.6 || !clear(api, c, { x: c.x + clamp(to.x - c.x, -10, 10), y: c.y + clamp(to.y - c.y, -10, 10) })) { c.state = "back"; c.t = 0; }
    else if (walk(c, to, c.opening === foe.id ? OPEN.speed : 190, h) || dist(c, foe) < 24) { c.state = "act"; c.t = 0; c.hit = false; c.face = foe.x < c.x ? -1 : 1; }
    return;
  }
  if (c.state === "act") {
    if (c.t === 0 && c.opening === foe.id) c.t = Math.max(0, K.wait - OPEN.wait);
    c.t += h;
    if (!c.hit && c.t >= K.wait) { c.hit = true; act(a, c, foe, events, api); }
    if (c.t >= K.wait + 0.28) { c.state = K.way === "close" ? "back" : "follow"; c.t = 0; c.nextAt = c.opening != null && c.opening === a.engaged && c.opening !== c.foe ? now : now + K.every; } // (a new fight has begun meanwhile: on to that one)
    return;
  }
  if (c.state === "back") { // ...and back to the trail
    const p = a.trail.list[Math.max(0, a.trail.list.length - 1 - Math.round(gapOf(a, c) / STEP))] || m;
    c.t += h;
    if (c.t > 1.2 || !clear(api, c, { x: c.x + clamp(p.x - c.x, -10, 10), y: c.y + clamp(p.y - c.y, -10, 10) })) { hopTo(c, p, now); c.at = p.n || null; c.state = "follow"; return; }
    if (walk(c, p, 170, h)) { c.state = "follow"; c.at = p.n || null; }
    return;
  }
  if (follow(a, c, m, h, api)) return; // (still on its way: it fights once it is with you)
  if (!foe || now < c.nextAt || api.focused()) return;
  const d = dist(c, foe);
  if (d > (c.opening === foe.id ? OPEN.reach : K.reach) || !api.level(c, foe)) return;
  if (K.way === "light") { if (foe.guardian || foe.dazed || now < (foe.dazeRest || 0)) return; }
  else if (!wearable(foe)) return;
  if (K.way === "close" && !clear(api, c, foe)) return;
  if (K.way === "far" && api.blocked(c.x, c.y - 8, foe.x, foe.y - 8)) return;
  c.foe = foe.id; c.t = 0; c.hit = false;
  c.state = K.way === "close" ? "out" : "act";
  c.face = foe.x < c.x ? -1 : 1;
  if (K.way === "far") a.crewFx.push({ kind: "stone", x0: c.x + c.face * 8, y0: c.y - 18, x1: foe.x, y1: foe.y - 10, at: now + (c.opening === foe.id ? OPEN.wait : K.wait) - 0.16, until: now + (c.opening === foe.id ? OPEN.wait : K.wait) }); // (in the sling, then away)
}
/** What it does as its move lands. */
function act(a, c, foe, events, api) {
  if (!foe) return;
  const K = KINDS[c.kind], now = a.inst.time;
  if (K.way === "close") {
    if (dist(c, foe) > 44) return; // (it got away)
    if (!foe.guardian && !foe.fly && !api.rooted(foe)) {
      const d = Math.max(1, dist(c, foe)), x = foe.x + ((foe.x - c.x) / d) * K.shove, y = foe.y + ((foe.y - c.y) / d) * K.shove;
      if (api.stand(x, y)) { foe.x = x; foe.y = y; }
    }
    wear(a, c, foe, events, api);
  } else if (K.way === "far") {
    wear(a, c, foe, events, api);
  } else {
    if (c.opening === foe.id) c.opening = null;
    foe.dazed = true; // (the Lamplighter's wick's own rule: its next attack misses, then it rests from lights; advbattle.js attack)
    a.crewFx.push({ kind: "flash", x: c.x + c.face * 11, y: c.y - 14, r: 46, at: now, until: now + 0.45 });
    events.push({ kind: "dazzled", foe: foe.id, x: foe.x, y: foe.y, crew: c.kind });
  }
}
/** Caught in a foe's attack as it lands: winded. (It never costs the player anything but the help.) */
function caught(a, c, events) {
  for (const z of a.zones) {
    if (z.vs || z.heal || !DUCKS.has(z.kind) || z.id === c.zone || z.t < 0) continue;
    if (Math.abs(z.x - c.x) > 260 || Math.abs(z.y - c.y) > 260 || !inside(z, c, null)) continue;
    if (z.t < z.warn) continue;
    if (z.t > z.warn + 0.1) continue;
    c.zone = z.id;
    c.winded = CREW.winded; c.state = "follow"; c.foe = null; c.t = 0;
    events.push({ kind: "crew-winded", who: c.kind, x: c.x, y: c.y });
    return true;
  }
  return false;
}
/** Standing in a danger mark: it runs out of it, so it is seldom caught and never stands on a mark for long. */
function stepOut(a, c, h, api) {
  for (const z of a.zones) {
    if (z.vs || z.heal || z.t < 0 || z.t >= z.warn || !DUCKS.has(z.kind)) continue;
    if (Math.abs(z.x - c.x) > 260 || Math.abs(z.y - c.y) > 260 || !inside(z, c, null)) continue;
    let ux = c.x - z.x, uy = c.y - HIT_UP - z.y;
    if (z.kind === "line") { const side = ux * z.dy - uy * z.dx < 0 ? -1 : 1; ux = z.dy * side; uy = -z.dx * side; }
    const d = Math.hypot(ux, uy);
    if (d < 1) { ux = 1; uy = 0; } else { ux /= d; uy /= d; }
    for (const [x, y] of [[ux, uy], [-uy, ux], [uy, -ux]]) {
      const p = { x: c.x + x * OUT * h, y: c.y + y * OUT * h };
      if (!api.stand(p.x, p.y) || !api.level(c, p)) continue;
      c.x = p.x; c.y = p.y; c.go = { x, y }; c.at = null; c.hold = a.inst.time + Math.min(2, z.warn - z.t) + 0.1; // (and waits beside it till it has landed)
      if (Math.abs(x) > 0.2) c.face = x < 0 ? -1 : 1;
      return true;
    }
  }
  return false;
}
/** The creature stands: one it covers, or that covers the Muffle before it, steps out to the side. */
function aside(a, c, m, h, api) {
  const o = before(a, c), near = Math.abs(c.x - m.x) < CLEAR && Math.abs(c.y - m.y) < CLEAR;
  const over = !!o && !o.hop && o.state === "follow" && covers(o, c);
  if (!near && !over) return;
  let ux = c.x > m.x || (c.x === m.x && a.crew.indexOf(c) % 2) ? 1 : -1; // (away from the creature)
  if (over && c.went && c.went.x) ux = c.went.x; // (the way it has begun: past the other one, if need be)
  const uy = o && c.y < o.y ? -0.8 : 0.8;
  for (const [x, y] of [[ux, 0], [0, uy], [0, -uy], [-ux, 0]]) {
    if (c.went && (x * c.went.x < 0 || y * c.went.y < 0)) continue; // (never back the way it just came: between two walls it went to and fro each frame)
    const p = { x: c.x + x * 70 * h, y: c.y + y * 70 * h };
    if (!api.stand(p.x, p.y) || !api.level(c, p) || dist(p, m) > 110) continue;
    c.x = p.x; c.y = p.y; c.aside = true; c.go = { x, y }; c.went = { x: x || (c.went ? c.went.x : 0), y: y || (c.went ? c.went.y : 0) };
    return;
  }
}
/** On the player's trail, `gap` px behind. Returns true while it is still well short of its place. */
function follow(a, c, m, h, api) {
  const gap = gapOf(a, c), L = a.trail.list, now = a.inst.time;
  if (!L.length) return false;
  const first = L[0].n, last = L[L.length - 1].n;
  let i = c.at == null ? -1 : c.at - first;
  if (i < 0) { i = 0; for (let k = 1; k < L.length; k++) if (dist(L[k], c) <= dist(L[i], c)) i = k; } // (just joined, or its place on the trail is gone: the nearest footstep)
  // the newest footstep it stands on: the player doubling back over it does not send it round the loop
  for (let k = L.length - 1; k > i; k--) if (Math.abs(L[k].x - c.x) < 12 && Math.abs(L[k].y - c.y) < 12 && dist(L[k], c) < 12 && api.level(L[k], c)) { i = k; break; }
  c.at = first + i;
  const moving = m.x !== c.mx || m.y !== c.my;
  c.mx = m.x; c.my = m.y;
  if (moving) { c.aside = false; c.went = null; }
  else if (c.aside) { aside(a, c, m, h, api); return false; } // (it stepped off the trail to be seen: it stays there until the creature walks on)
  const lag = (last - c.at) * STEP + dist(L[i], c) + dist(L[L.length - 1], m);
  c.lag = lag;
  if (lag > LOST || dist(c, m) > LOST) { // (left far behind: it comes up at once, out of sight of nothing that matters)
    const p = L[Math.max(0, L.length - 1 - Math.round(gapOf(a, c) / STEP))];
    Object.assign(c, { x: p.x, y: p.y, at: p.n });
    return true;
  }
  if (lag <= gap) { // in its place: out from under the creature's feet if it came back over it
    if (!moving) aside(a, c, m, h, api);
    if (!c.gait.walking && c.gait.still > 0.6 && Math.abs(m.x - c.x) > 14) c.gait.look = c.face = m.x < c.x ? -1 : 1;
  }
  // The creature's own pace, and a little more or less for the px it is off its place; gained and lost softly. (It used to go at a
  // pace of its own, faster than the creature, and stand each time it had caught up: up to 40 starts and stops a second.)
  const off = lag - gap, pace = a.trail.v || 0;
  // (the creature comes back toward it: it waits to be passed, rather than walk into the one between them)
  const to = a.trail.to, near = dist(c, m), met = !!to && off < 90 && near < 130 && to.x * (c.x - m.x) + to.y * (c.y - m.y) > near * 0.5;
  if (c.v <= 0 && (off < START || met)) return false;
  const want = met ? 0 : clamp(pace + off * 2.5, 0, 300);
  c.v += clamp(want - c.v, -BRAKE * h, GAIN * h);
  if (c.v < 4 && (pace < 4 || met)) { c.v = 0; return false; }
  let left = c.v * h;
  for (let k = 0; k < 6 && left > 0 && c.at - first < L.length; k++) {
    const p = L[c.at - first], d = dist(c, p);
    if (d < 1) { if (c.at >= last) break; c.at++; continue; }
    if (d > 13 && !clear(api, c, p)) { hopTo(c, p, now); return true; } // (the creature jumped here, or it was pushed off the trail)
    const s = Math.min(d, left);
    walk(c, p, s / h, h);
    left -= s;
  }
  return lag > gap + 40;
}

// ---------- what a lantern shows, and the picture ----------
/** Hidden things near a Muffle who sees them: [{x, y}], a glint over each. */
function glints(a) {
  const c = a.crew.find((x) => KINDS[x.kind].sees);
  if (!c) return [];
  const r = a.ways ? WY.WAYS.sees : KINDS[c.kind].sees;
  return a.things.filter((t) => ((t.kind === "crew_buried" && !t.ready) || (t.kind === "cloaked" && !t.found && !t.open) || (t.secret && !t.open && !t.hidden && !onlyThere(t))) && dist(t, c) < r).map((t) => ({ x: t.x, y: t.y }));
}
/** For advcrew-draw.js. `dim`: it stands in a danger mark, so it is drawn faint and never hides one. */
export function view(a) {
  const now = a.inst.time, seal = a.seal && isCrew(a.things.find((t) => t.id === a.seal.thing)) ? a.seal.thing : null;
  return {
    hear: CREW.hear, dig: CREW.dig, seal, time: now, glints: glints(a),
    fx: a.crewFx.map((x) => ({ ...x, k: clamp((now - x.at) / Math.max(0.01, x.until - x.at), 0, 1) })),
    list: a.crew.map((c) => ({ kind: c.kind, way: KINDS[c.kind].way, art: KINDS[c.kind].art, x: c.x, y: c.y, face: c.face, gait: c.gait, act: c.state === "act" ? clamp(c.t / (KINDS[c.kind].wait + 0.28), 0, 1) : null, out: c.state === "out",
      ready: c.state === "follow" ? clamp(1 - (c.nextAt - now) / KINDS[c.kind].every, 0, 1) : 0, cheer: now < (c.cheer || 0),
      hop: c.cheer > now ? Math.abs(Math.sin((c.cheer - now) * 7)) * 7 : c.hop ? Math.sin(clamp((now - c.hop.at) / HOP_S, 0, 1) * Math.PI) * 12 : 0, winded: c.winded > 0, dim: a.zones.some((z) => z.t >= 0 && z.t < z.warn && z.kind !== "safe" && z.kind !== "orb" && inside(z, c, null)) })),
  };
}
