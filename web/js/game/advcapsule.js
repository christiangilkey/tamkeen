// Letter capsules (the owner, 2026-12-13: "hint cards … should probably be replaced by like a small letter capsule,
// which the player can open, and they take one card, but give some letters"). Adventure has no hint cards since; now
// and then a capsule turns up on open ground near the creature, and opening it (the chest prompt, 1 real card, under
// the shield: advchests.js kind "capsule") gives a few loose letters. A run's power only: letters buy chests in this
// run and nothing outside it (no money, no battle strength, nothing for tapping: a capsule takes a real card).
//
//   tick(a, h, events)       every step: a capsule now and then (FIRST, EVERY, at most MAX lying about, AREA_MAX an area);
//                            opened ones are cleared away
//   drop(a, events)          one now, near the creature (Wanderer's lantern, the Muffle whistle)
//   lettersFor(a)            what this capsule gives here: BASE × fog^1.15 (as a foe's letters)
//   spotNear(a, m, rand)     open, walkable, harmless ground 40-150 px from the creature, clear of other things

import { fogOf as runFog, lettersFor as foeLetters } from "./adventure.js";
import * as HZ from "./advhazards.js";
import { rng } from "./genome.js";

export const FIRST = [8, 14];   // seconds before an area's first capsule
export const EVERY = [20, 30];  // seconds between the next ones
export const MAX = 2;           // never more than this many lying about at once
export const AREA_MAX = 5;      // and never more than this many in one area
export const BASE = 2;          // letters at the start of a run (fog 1), rising with the fog; see lettersFor. Chosen by
                                // the run sim on top of 10-card chests (26338b318): 1, 2 and 4 all win alike (91-99%), so
                                // the fewest that still reads as "some letters"; about two satchels' letters an area
const NEAR = [40, 150], CLEAR = 28;

const fogOf = (a) => (a.run ? runFog(a.run.minutes, a.level, a.run.cleared) : 1); // (as advbattle.js fog)

/** The capsule's letters: as many as a small foe gives at this fog (adventure.js lettersFor). */
export function lettersFor(a, fog = fogOf(a)) {
  return Math.max(1, Math.round(foeLetters(BASE, fog)));
}

const lying = (a) => (a.things || []).filter((t) => t.kind === "capsule" && !t.open && !t.gone).length;

const randOf = (a) => a.capRand || (a.capRand = rng(((Number(a.seed) || 1) ^ 0x6c8e9cf5) >>> 0));

/** Open, walkable, harmless ground near the creature `m`, clear of other things; null when none is found. */
export function spotNear(a, m, rand = randOf(a)) {
  const w = a.width || 0, hgt = a.height || 0;
  for (let k = 0; k < 24; k++) {
    const ang = rand() * Math.PI * 2, r = NEAR[0] + rand() * (NEAR[1] - NEAR[0]);
    const x = m.x + Math.cos(ang) * r, y = m.y + Math.sin(ang) * r;
    if (x < 16 || y < 16 || (w && x > w - 16) || (hgt && y > hgt - 16)) continue;
    if (a.ground && a.map && !a.ground.canStand(a.map, x, y, { type: m.type, species: m.species })) continue;
    if (a.hazard && HZ.blocks && HZ.blocks(a.hazard, x, y)) continue;
    if ((a.things || []).some((t) => !t.gone && Math.hypot(t.x - x, t.y - y) < CLEAR)) continue;
    return { x: Math.round(x), y: Math.round(y) };
  }
  return null;
}

/** One capsule now, near the creature (if there's room). Returns it, or null. */
export function drop(a, events = []) {
  const m = a.inst && a.inst.mine ? a.inst.mine[a.inst.me] : null;
  if (!m || m.fainted || a.over || lying(a) >= MAX) return null;
  const p = spotNear(a, m);
  if (!p) return null;
  const t = { id: ++a.seq, kind: "capsule", x: p.x, y: p.y, open: false };
  a.things.push(t);
  a.capsules = (a.capsules || 0) + 1;
  events.push({ kind: "capsule-appears", thing: t.id, x: t.x, y: t.y });
  return t;
}

/** Every step (advbattle.js): a capsule now and then; opened ones cleared away a moment after. */
export function tick(a, h, events = []) {
  if (a.over || a.calm || (a.isle && a.place && a.place.crossed && a.place.state === "arena")) return events; // (none on the leviathan's island: its button lay over the fight)
  const now = a.inst ? a.inst.time : 0, rand = randOf(a);
  if (a.capAt == null) a.capAt = now + FIRST[0] + rand() * (FIRST[1] - FIRST[0]);
  if (now >= a.capAt) {
    a.capAt = now + EVERY[0] + rand() * (EVERY[1] - EVERY[0]);
    if ((a.capsules || 0) < AREA_MAX) drop(a, events);
  }
  for (const t of a.things) if (t.kind === "capsule" && t.open && !t.gone && now - (t.openAt || now) >= 0.6) t.gone = true;
  if (a.things.some((t) => t.kind === "capsule" && t.gone)) a.things = a.things.filter((t) => !(t.kind === "capsule" && t.gone));
  return events;
}
