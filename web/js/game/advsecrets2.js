// Adventure's second set of secrets (prototype "adv_secrets_new"; the owner, 2026-12-23: "I want it to be rewarding to
// explore"). The same contract as advsecrets.js (its top comment: place, near, touch, open, tick), and the same rule for
// what they pay: a satchel that costs 1 real card and no letters. No screen code: advsecrets2-draw.js draws them.
//
//   dig_sign  "Some secrets to react to a sign of the language you're learning telling you where to dig" (the owner: "a
//             great idea"). An old sign with a spade and one word in the language being learned, and three patches of
//             loose earth not far off: one by a tree, one by a stone, one by flowers. The word says which. Stand still
//             on a patch to dig. A wrong patch costs nothing, and then the sign's word is told with its meaning.
//   gazer     "A statue that turns to face something hidden" (the owner: "a good idea"). It turns as you come near, and
//             looks at a spot some way off where something is buried. Walk where it looks.
//   worn_ring A stone with a ring of footprints worn round it. Walk round it as they did, three times, either way.
//   bud       A bud shut tight. It opens a little with every card answered in the area, right or wrong; come back for it.
//
// Nothing here punishes, hurries or asks whether a card was right. Which area has which: PLACES2 (one row an area). They
// take the place of some of the area's own secrets, so an area holds as many prizes as before.
import { seeded } from "./advareas.js";

/** Areas with the new secrets. `keep`: how many of the area's own stay beside them, taken in the area's own order from
 * `own` (an area's other secrets, a fog portal say, stay as they are). */
export const PLACES2 = {
  shore: { own: ["beacon", "wreck", "stair", "mound", "tide_gates"], keep: 1, add: ["dig_sign", "gazer", "worn_ring", "bud"] },
};
/** The numbers, in one place. */
export const NEED = { digS: 0.9, digR: 13, laps: 3, ringMin: 14, ringMax: 62, cards: 12, findR: 18, gaze: [150, 270], patch: [70, 170] };
/** The three things a patch of earth lies by: the words of advworldwords.js. */
export const DIG_BY = ["tree", "stone", "flower"];

export const SECRET2_LINES = {
  gazer: { near: "The old statue turns its head. What is it looking at?", open: "This is what the statue was watching: a satchel!" },
  worn_ring: { near: "A ring of footprints, worn deep. Somebody walked round this stone, and round it again.", step: "The footprints light up as you walk.", open: "Three times round, and the stone gives up its satchel." },
  bud: { near: "A bud, shut tight. It seems to listen when you answer cards.", step: "The bud opens a little more.", open: "The bud is open: a satchel lies inside!" },
  dig_sign: { near: "An old sign with a spade on it, and one word.", open: "The spade was right: a satchel, buried here!" },
};

/** The secrets an area places: its rows as they were, or with the new ones among them. Which of its own stay is drawn
 * from the area's seed, not from the fight's random numbers. */
export function secretsFor(area, rows, seed) {
  const p = PLACES2[area];
  if (!p) return rows;
  const own = rows.filter((r) => p.own.includes(r.kind)), rest = rows.filter((r) => !p.own.includes(r.kind));
  const rand = seeded((seed ^ 0x5ec2e7) >>> 0), kept = [];
  const pool = own.filter((r) => r.chance === undefined);
  while (kept.length < p.keep && pool.length) kept.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return [...kept, ...p.add.map((kind) => ({ kind })), ...rest];
}

const feet = (api) => { const m = api.me; return m && !m.fainted ? { x: m.x, y: m.y - (api.hitUp || 0) } : null; };
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const quiet = (api) => api.spotAt({ min: 300, quiet: true, apart: 190 }) || api.spotAt({ min: 160, quiet: true, apart: 120 }) || api.spotAt({ quiet: true });
const prize = (api, t, at = t, dy = 10) => api.addThing({ kind: "satchel", x: Math.round(at.x), y: Math.round(at.y + dy), open: false, hidden: true, in: t.id, secret: false, free: true });
/** A spot about `r` px from `at`, `ang` round it, that a creature can stand on and that really is about there. */
function round(api, at, ang, r) {
  const p = api.spotAt({ near: { x: at.x + Math.cos(ang) * r, y: at.y + Math.sin(ang) * r }, quiet: true });
  return p && Math.abs(dist(p, at) - r) < 40 ? { x: Math.round(p.x), y: Math.round(p.y) } : null;
}
/** Whether the ground all round `at` can be walked, `r` px out (the ring needs it: three times round). */
const openRound = (api, at, r) => { for (let k = 0; k < 16; k++) if (!api.canStand(at.x + Math.cos((k * Math.PI) / 8) * r, at.y + Math.sin((k * Math.PI) / 8) * r)) return false; return true; };
/** Real cards answered in this area so far: the ones at chests and the Waystone, and the fights'. */
export const cardsIn = (a) => (Number(a.run && a.run.cards) || 0) + (Number(a.inst && a.inst.answers && a.inst.answers.cards) || 0);

export const SECRET2_KINDS = {
  dig_sign: {
    place({ api }) {
      for (let k = 0; k < 14; k++) {
        const at = quiet(api);
        if (!at) return null;
        const turn = api.rand() * Math.PI * 2, spots = [];
        for (let i = 0; i < 3; i++) for (let n = 0; n < 6 && spots.length === i; n++) {
          const p = round(api, at, turn + (i * Math.PI * 2) / 3 + (api.rand() - 0.5) * 0.9, NEED.patch[0] + api.rand() * (NEED.patch[1] - NEED.patch[0]));
          if (p && spots.every((q) => dist(p, q) > 70)) spots.push(p);
        }
        if (spots.length < 3) continue;
        const by = DIG_BY.slice();
        for (let i = 2; i > 0; i--) { const j = Math.floor(api.rand() * (i + 1)); [by[i], by[j]] = [by[j], by[i]]; }
        const right = Math.floor(api.rand() * 3);
        const t = api.addThing({ kind: "dig_sign", x: Math.round(at.x), y: Math.round(at.y), word: by[right], right, patches: spots.map((p, i) => ({ ...p, by: by[i], dug: false, t: 0 })), wrong: 0 });
        prize(api, t, spots[right], 4);
        return t;
      }
      return null;
    },
    near: () => true,
    tick({ t, api }, h) {
      const f = feet(api);
      if (t.open || !f) return;
      t.patches.forEach((p, i) => {
        if (p.dug) return;
        if (dist(f, p) > NEED.digR) { p.t = 0; return; }
        // (standing still on it, or as good as: the creature digs)
        const still = p.at && dist(p.at, f) < 1.2;
        p.at = { x: f.x, y: f.y };
        p.t = still ? p.t + h : 0;
        if (p.t < NEED.digS) return;
        p.dug = true;
        if (i === t.right) t.found = true;
        else { t.wrong++; api.event({ kind: "secret-sign", word: t.word, wrong: true, x: p.x, y: p.y }); }
      });
    },
    touch: ({ t }) => !!t.found,
  },
  gazer: {
    place({ api }) {
      for (let k = 0; k < 14; k++) {
        const at = quiet(api);
        if (!at) return null;
        for (let n = 0; n < 8; n++) {
          const p = round(api, at, api.rand() * Math.PI * 2, NEED.gaze[0] + api.rand() * (NEED.gaze[1] - NEED.gaze[0]));
          if (!p) continue;
          const t = api.addThing({ kind: "gazer", x: Math.round(at.x), y: Math.round(at.y), spot: p, look: Math.atan2(p.y - at.y, p.x - at.x), turn: 0 });
          prize(api, t, p, 4);
          return t;
        }
      }
      return null;
    },
    near: () => true,
    tick({ t, api }, h) { const f = feet(api); if (f && !t.open) t.turn = Math.max(0, Math.min(1, t.turn + (dist(f, t) < 110 ? h / 0.9 : 0))); }, // (it turns once, slowly, and stays turned)
    touch({ t, api }) { const f = feet(api); return !!f && dist(f, t.spot) < NEED.findR; },
  },
  worn_ring: {
    place({ api }) {
      for (let k = 0; k < 24; k++) {
        const at = quiet(api);
        if (!at) return null;
        if (!openRound(api, at, 34) || !openRound(api, at, 24)) continue;
        const t = api.addThing({ kind: "worn_ring", x: Math.round(at.x), y: Math.round(at.y), walked: 0, half: 0 });
        prize(api, t, t, 14);
        return t;
      }
      return null;
    },
    near: () => true,
    tick({ t, api }) {
      const f = feet(api);
      if (t.open || !f) return;
      const d = dist(f, t), ang = Math.atan2(f.y - t.y, f.x - t.x);
      if (d < NEED.ringMin || d > NEED.ringMax) { t.at = null; return; } // (off the ring: what was walked stays)
      if (t.at != null) {
        const by = Math.atan2(Math.sin(ang - t.at), Math.cos(ang - t.at));
        if (Math.abs(by) < 1.2) t.walked += by; // (a jump or a shove across it counts for nothing)
      }
      t.at = ang;
      const laps = Math.floor(Math.abs(t.walked) / (Math.PI * 2) + 0.01);
      if (laps > t.half && laps < NEED.laps) { t.half = laps; api.event({ kind: "secret-step", what: "worn_ring", thing: t.id }); }
    },
    touch: ({ t }) => Math.abs(t.walked) >= NEED.laps * Math.PI * 2 - 0.02,
  },
  bud: {
    place({ a, api }) {
      const at = quiet(api);
      if (!at) return null;
      const t = api.addThing({ kind: "bud", x: Math.round(at.x), y: Math.round(at.y), from: null, got: 0, stage: 0 });
      prize(api, t, t, 8);
      return t;
    },
    near: () => true,
    tick({ a, t, api }) {
      if (t.open) return;
      if (t.from === null) t.from = cardsIn(a);
      t.got = Math.max(0, cardsIn(a) - t.from);
      const stage = Math.min(4, Math.floor((t.got / NEED.cards) * 4));
      if (stage > t.stage) { t.stage = stage; const f = feet(api); if (f && dist(f, t) < 150) api.event({ kind: "secret-step", what: "bud", thing: t.id }); }
    },
    touch({ t, api }) { const f = feet(api); return t.stage >= 4 && !!f && dist(f, t) < NEED.findR; },
  },
};
