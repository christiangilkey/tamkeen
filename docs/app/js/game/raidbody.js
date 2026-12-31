// Raid bosses whose bodies come in parts (prototype "raid_fx"; the owner, 2026-12-23: "give them like section parts,
// which we can then animate as well to make them feel more epic and cool"). bossrig.js is the shared joints (Adventure's
// too: never changed here); this file says, for each boss in parts, what its parts are and how it holds them while each
// of its attacks winds up, lands and passes. raidbody-draw.js draws them.
//
// Everybody in a shared raid must see the same body: a pose is worked out from the battle's clock, the boss's place and
// its danger zones, which every player has, and never from this device's own creature or frame rate.
// Lengths in px; x to the right of the boss's spot, y towards you along the ground, z up. No page here.

import { LOST_WORDS } from "./raid.js";
import { newRig, stepTo } from "./bossrig.js";

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
/** How long a body goes on following an attack after it has landed (s; longer while the attack stands). */
export const AFTER_S = 0.7;

// ---------- The Forgetting: a heap of what it has taken, an empty hood, and two hands that belong to nobody ----------
const FORGETTING = {
  lift: 0,
  stack: [{ id: "heap", part: "heap", h: 26, lag: 0, sway: 0 }],
  free: {
    cloak: { part: "cloak", home: [2, 0, 26], front: false, rate: 8, bob: { by: 1, every: 3.1 } },
    hood: { part: "hood", home: [0, 0, 38], rate: 6, bob: { by: 1.5, every: 3.1, at: 0.15 } },
    eyes: { part: "eyes", home: [-6, 0, 44], rate: 4.5, bob: { by: 1.5, every: 3.1, at: 0.25 } },
    scrap0: { part: "scrap", home: [0, 0, 60], rate: 5 }, scrap1: { part: "scrap", home: [0, 0, 60], rate: 5 }, scrap2: { part: "scrap", home: [0, 0, 60], rate: 5 },
    handL: { part: "handL", home: [-34, 6, 28], rate: 7, bob: { by: 2.5, every: 2.3 } },
    handR: { part: "handR", home: [38, 6, 34], rate: 7, bob: { by: 2.5, every: 2.7, at: 0.4 } },
  },
  smoke: { sleeves: { part: "wisp", on: "heap", at: [0, 22], n: 7, life: 1.7, rise: 26, spread: 30, frames: 4 } },
  poses: { stand: (rig, inp) => forgetting(rig, inp) },
};
/** The middle of the k-th square (0..1 along the word) that The Forgetting's finger is writing, in world px. */
export function penAt(z, k) {
  const g = LOST_WORDS[z.glyph] || LOST_WORDS[0], cols = g.rows[0].length, rows = g.rows.length, on = [];
  for (let i = cols - 1; i >= 0; i--) for (let q = 0; q < rows; q++) { const j = i % 2 ? q : rows - 1 - q; if (g.rows[j][i] !== "." && g.rows[j][i] !== " " && g.rows[j][i] !== "0") on.push([i, j]); }
  const list = on.length ? on : [[0, 0]], p = clamp(k, 0, 1) * (list.length - 1), a = list[Math.floor(p)], b = list[Math.ceil(p)], f = p % 1;
  return [z.x + (a[0] + (b[0] - a[0]) * f + 0.5 - cols / 2) * z.cell, z.y + (a[1] + (b[1] - a[1]) * f + 0.5 - rows / 2) * z.cell];
}
const HOMES = { L: FORGETTING.free.handL.home, R: FORGETTING.free.handR.home };
export function forgetting(rig, inp) { // (raidforget-draw.js holds his tall body by it too)
  const t = inp.t || 0, calm = !!inp.calm, a = inp.act, slow = calm ? 0 : 1;
  // at rest: each hand drifts on its own, the hood looks about a little behind the cloak
  const by = { handL: [Math.sin(t * 0.9) * 5 * slow, Math.sin(t * 1.3) * 3 * slow, 0], handR: [Math.sin(t * 0.8 + 2) * 5 * slow, Math.cos(t * 1.1) * 3 * slow, 0], hood: [0, 0, 0], cloak: [0, 0, 0], eyes: [0, 0, 0] };
  const to = {}, ang = { handL: Math.sin(t * 0.7) * 14 * slow, handR: Math.sin(t * 0.6 + 1) * 14 * slow, hood: 0 };
  let rate = 7, handRate = null, orbit = 34, heap = 0, smoke = 0.7, eyes = 0;
  const hands = (l, r) => { by.handL = l; by.handR = r; };
  if (inp.down) { // beaten: its hands go first, then the cloak falls empty, and the hood settles on the heap
    hands([-22, 14, -HOMES.L[2] + 2], [20, 16, -HOMES.R[2] + 2]); ang.handL = -30; ang.handR = 75;
    by.cloak = [0, 0, -11]; by.hood = [4, 2, -20]; ang.hood = 15; by.eyes = [4, 2, -30]; smoke = 0; rate = 4; orbit = 0; eyes = 1;
  } else if (inp.stunned) { // its hood drops shut, both hands fall palm up
    hands([-10, 14, -HOMES.L[2] + 3], [8, 16, -HOMES.R[2] + 3]); ang.handL = -45; ang.handR = 90; by.cloak = [0, 0, -5]; by.hood = [2, 1, -9]; by.eyes = [2, 1, -12]; ang.hood = 15; smoke = 0.25; orbit = 22; eyes = 1;
  } else if (a) {
    const k = clamp(1 + a.s / a.warn, 0, 1), up = smooth(k * 1.4), hit = a.s >= 0, z = a.z, blow = 26;
    // a hand sent to a spot in the world
    const send = (id, x, y, h, turn = 0) => { to[id] = [inp.flip ? 2 * rig.x - x : x, y, Math.max(0, h)]; ang[id] = turn; }; // (looking the other way, the whole of it is drawn mirrored)
    if (hit) handRate = blow;
    smoke = 1;
    switch (a.move) {
      case "garble_rain": // both hands lift what it took over its head, then fling it down
        hands(hit ? [-14, 18, -20] : [6 * up, 0, 44 * up], hit ? [12, 18, -26] : [-8 * up, 0, 40 * up]); ang.handL = hit ? -60 : 45 * up; ang.handR = hit ? 60 : 0;
        by.hood = [0, 0, hit ? -4 : 5 * up]; orbit = hit ? 60 : 34 - 18 * up; break;
      case "babble_wave": // gathered in at its chest, then thrown apart
        hands(hit ? [-36, 6, 6] : [24 * up, 8, -2], hit ? [36, 6, 2] : [-28 * up, 8, -8]); ang.handL = hit ? 15 : -30 * up; ang.handR = hit ? 45 : -30 * up;
        by.cloak = [0, 0, hit ? 3 : -4 * up]; by.hood = [0, 0, hit ? 5 : -5 * up]; orbit = hit ? 70 : 34 - 24 * up; break;
      case "fog_bank": // pushed down into the ground on both sides, then drawn up with the fog
        hands([-14, 16, hit ? 10 : -26 * up], [12, 16, hit ? 8 : -32 * up]); ang.handL = hit ? 30 : -75 * up; ang.handR = hit ? 0 : 105 * up;
        by.hood = [0, 0, hit ? 4 : -7 * up]; heap = hit ? 0 : -2 * up; break;
      case "oblivion": { // it opens: hood thrown back, arms wide, everything drawn in
        const shake = calm || hit || k < 0.6 ? 0 : (Math.floor(t * 24) % 2 ? 1 : -1);
        hands(hit ? [10, 16, -18] : [-26 * up, -4, 26 * up + shake], hit ? [-8, 16, -24] : [26 * up, -4, 24 * up - shake]); ang.handL = hit ? -75 : 30 * up; ang.handR = hit ? 75 : 15 * up;
        by.cloak = [0, 0, hit ? -4 : 8 * up]; by.hood = [hit ? 0 : 7 * up, 0, hit ? -7 : 15 * up]; ang.hood = hit ? 0 : 30 * up; by.eyes = [hit ? 0 : 5 * up, 0, hit ? -7 : 12 * up]; orbit = hit ? 70 : 34 * (1 - up); heap = hit ? 0 : 3 * up; break;
      }
      case "lost_word": { // one finger writes it out; the other hand holds the ground still
        const [px, py] = penAt(z, hit ? 1 : k), press = hit ? 0 : 6;
        send("handR", px + 6, py + 4, press + (calm ? 0 : Math.abs(Math.sin(t * 9)) * 3), 150);
        by.handL = [-6, 26, -26]; ang.handL = -60; by.hood = [clamp((px - rig.x) * (inp.flip ? -0.05 : 0.05), -5, 5), 0, -3]; handRate = 11; break;
      }
      case "word_lattice": { // two palms on the block: lifted, pressed flat; the second time from further out
        const far = (z.step || 1) > 1 ? 18 : 0;
        hands(hit ? [-20 - far, 26, -HOMES.L[2]] : [-10 - far, 10, 30 * up], hit ? [18 + far, 26, -HOMES.R[2]] : [8 + far, 10, 28 * up]); ang.handL = hit ? -90 : -15 * up; ang.handR = hit ? 120 : 30 * up;
        by.cloak = [0, 0, hit ? -5 : 4 * up]; by.hood = [0, 0, hit ? -6 : 6 * up]; break;
      }
      case "forgotten_mandala": { // both hands meet at the flower's heart, and open
        const wide = hit ? 26 : 26 * (1 - up) + 5;
        send("handL", z.x - wide, z.y, hit ? 6 : 14, hit ? 30 : -45 * up); send("handR", z.x + wide, z.y, hit ? 6 : 14, hit ? 45 : -15); handRate = hit ? 20 : 8; by.hood = [0, 0, -4 * up]; break;
      }
      case "echo_fog": // a palm comes down out of the sky on somebody; the other on somebody else
        [["handL", a.zones[0], -75], ["handR", a.zones[1], 105]].forEach(([id, q, flat]) => { if (q) send(id, q.x, q.y + 4, hit ? 0 : 74 - 8 * k, flat); });
        handRate = hit ? 30 : 9; by.hood = [0, 0, hit ? -3 : 4 * up]; break;
      case "closing_fog": { // its arms go right round, and hold while the fog stands
        const w = calm ? 0 : t * 2.2; hands([-34 * up + Math.sin(w) * 5, 10 + Math.cos(w) * 8, 4], [34 * up - Math.sin(w) * 5, 10 + Math.cos(w) * 8, 0]); ang.handL = 15; ang.handR = 45; by.hood = [0, 0, 3 * up]; handRate = 8; break;
      }
      default: // (a new attack: it lifts its hands, and brings them down)
        hands([-6 * up, 6, hit ? -10 : 22 * up], [6 * up, 6, hit ? -14 : 20 * up]); by.hood = [0, 0, hit ? -3 : 3 * up];
    }
  }
  if (inp.hurt && !inp.down) { by.hood = [by.hood[0] + 4, by.hood[1], by.hood[2] + 2]; ang.hood = 15; by.eyes = [by.eyes[0] + 5, by.eyes[1], by.eyes[2] + 2]; }
  const free = { cloak: { by: by.cloak, rate: a && a.s >= 0 ? 16 : rate }, hood: { by: by.hood, ang: ang.hood, rate: a && a.s >= 0 ? 14 : 6 }, eyes: { by: by.eyes[2] || by.eyes[0] ? by.eyes : by.hood, frame: eyes, rate: 4.5 } };
  for (const id of ["handL", "handR"]) free[id] = { ...(to[id] ? { to: to[id] } : { by: by[id] }), ang: ang[id], rate: handRate || rate };
  for (let i = 0; i < 3; i++) { const w = (calm ? 0 : t * 0.7) + (i * TAU) / 3; free[`scrap${i}`] = { by: [Math.cos(w) * orbit * 1.4, Math.sin(w) * orbit * 0.5, Math.sin(w * 2 + i) * 4 - (inp.down ? 56 : 0)], frame: Math.floor((calm ? 0 : t * 5) + i) % 4 }; }
  return { free, blocks: { heap: [0, heap] }, smoke: { sleeves: calm ? 0 : smoke }, rate };
}

/** The bosses that come in parts. The others keep their one picture until their parts are described here. */
export const BODIES = { forgetting: FORGETTING };
export const hasBody = (boss) => Object.prototype.hasOwnProperty.call(BODIES, boss);

/**
 * The attack a boss's body is busy with at battle time `t`: { move, s (seconds from its landing, less than 0 before),
 * warn, z, zones } or null. `zones`: [{ z, land }], every zone lately seen and when it lands on the battle's clock.
 * The newest attack that is its own wins; the second step of a two-step attack takes over as the first has landed.
 */
export function actAt(zones, t) {
  let best = null;
  for (const q of zones) {
    if (q.z.echo && (q.z.step || 1) > 2) continue;
    const s = t - q.land, warn = q.z.warn || 1;
    if (s < -warn || s > AFTER_S + (q.z.stay || 0)) continue;
    // (the one landing now goes first, then the one that lands next)
    const rank = s >= 0 && s < 0.3 ? 2 : s < 0 ? 1 : 0;
    if (!best || rank > best.rank || (rank === best.rank && (rank === 1 ? q.land < best.q.land : q.land > best.q.land))) best = { q, s, warn, rank };
  }
  if (!best) return null;
  const { q, s, warn } = best;
  return { move: q.z.move, s, warn, z: q.z, zones: zones.filter((o) => o.z.move === q.z.move && Math.abs(o.land - q.land) < 0.05).map((o) => o.z).sort((a, b) => a.id - b.id) };
}

/**
 * A raid boss's body on this screen. `update(v, dt)` with each picture of the battle; it answers bossrig.js's list of
 * what to draw where. `seed`: the raid's.
 */
export function bodyOf(boss, { seed = 0, calm = () => false, def = BODIES[boss] } = {}) {
  if (!def) return null;
  let rig = null;
  const zones = new Map(), path = []; // (where it has been lately: [time, x, y])
  return {
    get rig() { return rig; },
    update(v) {
      const time = clockOf(v), bv = v.foe;
      for (const z of v.zones || []) if (z.kind !== "chain" || !z.landed) { const land = time + (z.warn - z.t), old = zones.get(z.id); zones.set(z.id, { z: { ...z }, land: old && Math.abs(old.land - land) < 0.2 ? old.land : land }); }
      for (const [id, q] of zones) if (time - q.land > AFTER_S + (q.z.stay || 0) + 3 || q.land - time > 30 || (q.land > time + 0.1 && !(v.zones || []).some((z) => z.id === id))) zones.delete(id);
      const last = path[path.length - 1];
      if (last && time < last[0] - 0.5) { path.length = 0; }
      path.push([time, bv.x, bv.y]);
      while (path.length > 2 && path[0][0] < time - 3) path.shift();
      const list = [...zones.values()];
      const where = (t) => { let i = path.length - 1; while (i > 0 && path[i - 1][0] >= t) i--; const b = path[i], a = path[i - 1]; if (!a || t >= b[0]) return b; const k = (t - a[0]) / (b[0] - a[0] || 1); return [t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
      const down = bv.fainted || (bv.act && bv.act.kind === "faint"), still = calm();
      const input = (t) => { const [, x, y] = where(t); return { x, y, pose: "stand", t, act: down || bv.stunned ? null : actAt(list, t), stunned: bv.stunned, down, hurt: bv.hurt, flip: bv.face > 0, calm: still }; };
      if (!rig) rig = newRig(def, { x: bv.x, y: bv.y, pose: "stand", seed, input: input(time) });
      stepTo(rig, time, input);
      return rig;
    },
  };
}
/** The battle's clock as every player's picture tells it (it runs forward; a raid lasts minutes, never an hour). */
export const clockOf = (v) => 3600 - (v.raid ? v.raid.timeLeft : 0);
