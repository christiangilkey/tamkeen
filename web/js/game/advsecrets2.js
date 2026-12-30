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
//   rock_door "Rocky doors with a very slight outline that you can walk up to, and they'll open up, and they'll have like a
//             chest inside it or something" (the owner). In any area with a rock face: a hair-thin outline and a trickle of
//             dust, no key, no button, no word on the screen, never on the map. Walk up and the stone grinds aside on a
//             dark little room: a chest at its usual price; now and then its owner comes out first, or somebody wrote on
//             the wall. An area says where (`map.rockDoors`), or rockFaces finds the faces itself.
//   bud       A bud shut tight. It opens a little with every card answered in the area, right or wrong; come back for it.
//
// Nothing here punishes, hurries or asks whether a card was right. Which area has which: PLACES2 (one row an area). They
// take the place of some of the area's own secrets, so an area holds as many prizes as before.
import { inKeep } from "./advhillstairs.js";
import { seeded } from "./advareas.js";
import { AREA_FOES, FOES } from "./advfoes.js";
import { walkField, behindCrown } from "./advworld.js";
import { PROPS } from "./battlemap.js";
import { WORLD_WORDS } from "./advworldwords.js";

/** Areas with the new secrets. `keep`: how many of the area's own stay beside them, taken in the area's own order from
 * `own` (an area's other secrets, a fog portal say, stay as they are). */
export const PLACES2 = {
  shore: { own: ["beacon", "wreck", "stair", "mound", "tide_gates"], keep: 1, add: ["dig_sign", "gazer", "worn_ring", "bud"] },
};
/** The numbers, in one place. */
export const NEED = { digS: 0.9, digR: 13, laps: 3, ringMin: 14, ringMax: 62, cards: 7, findR: 18, gaze: [150, 270], patch: [70, 170] };
/** Rock doors: how many an area places (one, and a second this often), how far from the start and from other things, the
 * seconds the stone takes, and what is in the room: `hoard`, its owner comes out; `writing`, a word on the wall. */
export const ROCK = { second: 0.4, min: 220, apart: 90, slideS: 0.9, big: 0.35, hoard: 0.2, writing: 0.15, not: new Set(["archive"]) };
/** The three things a patch of earth lies by: the words of advworldwords.js. */
export const DIG_BY = ["tree", "stone", "flower"];

export const SECRET2_LINES = {
  gazer: { near: "The old statue turns its head. What is it looking at?", open: "This is what the statue was watching: a satchel!" },
  worn_ring: { near: "A ring of footprints, worn deep. Somebody walked round this stone, and round it again.", step: "The footprints light up as you walk.", open: "Three times round, and the stone gives up its satchel." },
  bud: { near: "A bud, shut tight. It seems to listen when you answer flashcards.", step: "The bud opens a little more.", open: "The bud is open: a satchel lies inside!" },
  rock_door: { open: "The rock grinds aside. There is a room behind it!" },
  dig_sign: { near: "An old sign with a spade on it, and one word.", open: "The spade was right: a satchel, buried here!" },
};

/** The secrets an area places: its rows as they were, or with the new ones among them. Which of its own stay is drawn
 * from the area's seed, not from the fight's random numbers. */
export function secretsFor(area, rows, seed) {
  const p = PLACES2[area], rand0 = seeded((seed ^ 0x40c4d0) >>> 0);
  const doors = ROCK.not.has(area) ? [] : Array.from({ length: rand0() < ROCK.second ? 2 : 1 }, () => ({ kind: "rock_door" })); // (placed only where there is rock: its place() finds none elsewhere)
  if (!p) return [...rows, ...doors];
  const own = rows.filter((r) => p.own.includes(r.kind)), rest = rows.filter((r) => !p.own.includes(r.kind));
  const rand = seeded((seed ^ 0x5ec2e7) >>> 0), kept = [];
  const pool = own.filter((r) => r.chance === undefined);
  while (kept.length < p.keep && pool.length) kept.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return [...kept, ...p.add.map((kind) => ({ kind })), ...rest, ...doors];
}

const feet = (api) => { const m = api.me; return m && !m.fainted ? { x: m.x, y: m.y - (api.hitUp || 0) } : null; };
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const quiet = ({ a, api }) => {
  let p = null;
  for (let k = 0; k < 10; k++) { // (never where a tree's crown would hide it)
    p = api.spotAt({ min: 300, quiet: true, apart: 190 }) || api.spotAt({ min: 160, quiet: true, apart: 120 }) || api.spotAt({ quiet: true });
    if (p && !behindCrown(a.map, p.x, p.y)) break;
  }
  return p;
};
const prize = (api, t, at = t, dy = 10) => api.addThing({ kind: "satchel", x: Math.round(at.x), y: Math.round(at.y + dy), open: false, hidden: true, in: t.id, secret: false, free: true });
/** A spot about `r` px from `at`, `ang` round it, that a creature can stand on and that really is about there. */
function round(api, at, ang, r) {
  const p = api.spotAt({ near: { x: at.x + Math.cos(ang) * r, y: at.y + Math.sin(ang) * r }, quiet: true });
  return p && Math.abs(dist(p, at) - r) < 40 ? { x: Math.round(p.x), y: Math.round(p.y) } : null;
}
/** What on the map looks like one of the three things a patch lies by, and how far off (px) it must stand so that the word stays a fair clue. */
const ALIKE = [[/palm|tree|pine|willow|birch/, 60], [/rock_big|wreck_rock|standing|menhir/, 60], [/boulder|stump/, 40], [/flower/, 48]];
const WET = /water|shallows|pool|mud|current|lava/;
/** Whether a patch and its thing at `p` can be seen and told apart: nothing drawn over them, on dry ground, and with `far` (0 to 1)
 * nothing beside it that is a tree, a stone or flowers too. `others`: the sign and the patches there are, which a tree here must not hide. */
export function fairPatch(map, p, others = [], far = 1) {
  const T = 16, at = (x, y) => (map.advTiles || map.tiles)[Math.floor(y / T) * map.cols + Math.floor(x / T)];
  if (behindCrown(map, p.x, p.y, 44, 34) || WET.test(at(p.x, p.y))) return false;
  if (others.some((q) => Math.abs(q.x - p.x) < 46 && Math.abs(q.y - p.y) < 76)) return false;
  for (const q of map.props || []) {
    const [w, h] = (PROPS[q.id] || {}).size || [16, 16], x = (q.x + (q.w || 1) / 2) * T, y = (q.y + 1) * T, id = `${q.adv || ""} ${q.id}`;
    if (Math.abs(x - p.x) < w / 2 + 20 && y > p.y - 36 && y - h < p.y + 7) return false;
    if (far && ALIKE.some(([is, r]) => is.test(id) && Math.hypot(x - p.x, y - p.y) < r * far)) return false;
  }
  if (!far) return true;
  if ((map.decals || []).some((d) => d.id === "flowers" && Math.hypot(d.x + 8 - p.x, d.y + 12 - p.y) < 48 * far)) return false;
  for (const [dx, dy] of [[0, 0], [-32, 0], [32, 0], [0, -32], [0, 32]]) if (at(p.x + dx * far, p.y + dy * far) === "flowers") return false;
  return true;
}
/** Whether the ground all round `at` can be walked, `r` px out (the ring needs it: three times round). */
const openRound = (api, at, r) => { for (let k = 0; k < 16; k++) if (!api.canStand(at.x + Math.cos((k * Math.PI) / 8) * r, at.y + Math.sin((k * Math.PI) / 8) * r)) return false; return true; };
/** Real cards answered in this area so far: the ones at chests and the Waystone, and the fights'. */
export const cardsIn = (a) => (Number(a.run && a.run.cards) || 0) + (Number(a.inst && a.inst.answers && a.inst.answers.cards) || 0);

/** Rock that a door can be cut into: a solid wall's face, or a hill's (advheight.js), looking at the player. */
const WALLS = new Set(["wall", "fort_wall", "dungeon_wall"]);
/** Every spot on `map` where a rock door fits: {x, y}, world px, the middle of its sill. Two tiles of rock side by side, rock
 * behind them, and two rows of ground in front that can be walked to (`free(tx, ty)`). `map.rockDoors` ([{x, y}], the same
 * point) names an area's own spots, and then only those are used. */
export function rockFaces(map, free) {
  if (Array.isArray(map.rockDoors)) return map.rockDoors.map((p) => ({ x: p.x, y: p.y }));
  const { cols, rows, tiles } = map, T = 16, out = [];
  const wall = (x, y) => y < 0 || WALLS.has(tiles[y * cols + x]); // (past the top edge counts as rock)
  const hill = (x, y) => !!map.high && map.high.kind[y * cols + x] === 2 && !(map.high.stairs && inKeep(map.high.stairs, x, y)); // (prototype hill_stairs: none beside a stair)
  for (let y = 1; y < rows - 2; y++) for (let x = 1; x < cols - 2; x++) {
    const cut = (wall(x, y) && wall(x + 1, y) && wall(x, y - 1) && wall(x + 1, y - 1)) || (hill(x, y) && hill(x + 1, y));
    if (cut && free(x, y + 1) && free(x + 1, y + 1) && free(x, y + 2) && free(x + 1, y + 2)) out.push({ x: (x + 1) * T, y: (y + 1) * T });
  }
  return out;
}
export const SECRET2_KINDS = {
  rock_door: {
    place({ a, api }) {
      const { cols, rows } = a.map, T = api.tile, me = a.inst.starts.me;
      if (!a.rockWalk) a.rockWalk = walkField(cols, rows, api.canStand, me); // (once: two doors ask)
      const faces = rockFaces(a.map, (x, y) => a.rockWalk[y * cols + x] < Infinity);
      for (let k = 0; k < 40 && faces.length; k++) {
        const p = faces.splice(Math.floor(api.rand() * faces.length), 1)[0];
        if (dist(p, me) < ROCK.min || a.things.some((o) => dist(o, p) < ROCK.apart)) continue;
        const roll = api.rand(), what = roll < ROCK.hoard ? "hoard" : roll < ROCK.hoard + ROCK.writing ? "writing" : "chest";
        const t = api.addThing({ kind: "rock_door", x: p.x, y: p.y, dark: a.map.tiles[(Math.floor(p.y / T) - 1) * cols + Math.floor(p.x / T)] === "dungeon_wall", what, word: Object.keys(WORLD_WORDS)[Math.floor(api.rand() * Object.keys(WORLD_WORDS).length)], slide: 0, shown: false });
        t.chest = api.addThing({ kind: api.rand() < ROCK.big ? "big" : "satchel", x: p.x, y: p.y - 2, open: false, hidden: true, secret: false }).id; // (at an ordinary chest's price; it shows once the stone is aside)
        return t;
      }
      return null;
    },
    near: () => false, // (nothing is said: it is there for a careful eye)
    touch({ t, api }) { const f = feet(api); return !!f && Math.abs(f.x - t.x) < 15 && f.y > t.y - 4 && f.y < t.y + 17; },
    tick({ a, t, api }, h) {
      if (!t.open || t.shown) return;
      t.slide = Math.min(1, t.slide + h / ROCK.slideS);
      if (t.slide < 1) return;
      t.shown = true;
      const c = a.things.find((o) => o.id === t.chest);
      if (c) c.hidden = false;
      const kind = ((AREA_FOES[a.area] || {}).locals || []).find((k) => FOES[k] && !FOES[k].fly);
      if (t.what === "hoard" && kind) { api.guards({ ...t, y: t.y + 26 }, kind, 1); api.event({ kind: "rock-hoard", x: t.x, y: t.y }); }
      if (t.what === "writing") api.event({ kind: "rock-writing", word: t.word, x: t.x, y: t.y });
    },
  },
  dig_sign: {
    place(ctx) {
      const { api } = ctx;
      for (let k = 0; k < 60; k++) {
        const at = quiet(ctx);
        if (!at) return null;
        const turn = api.rand() * Math.PI * 2, spots = [];
        for (let i = 0; i < 3; i++) for (let n = 0; n < 10 && spots.length === i; n++) {
          const p = round(api, at, turn + (i * Math.PI * 2) / 3 + (api.rand() - 0.5) * 0.9, NEED.patch[0] + api.rand() * (NEED.patch[1] - NEED.patch[0]));
          if (p && spots.every((q) => dist(p, q) > 70) && dist(p, at) > 48 && fairPatch(ctx.a.map, p, [at, ...spots], k < 24 ? 1 : k < 48 ? 0.6 : 0)) spots.push(p); // (a full map: a little nearer to what looks alike, never out of sight)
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
    tick({ a, t, api }, h) {
      const f = feet(api);
      if (t.open || !f || a.secretButtons) return; // (prototype secret_buttons: by the button, dig)
      t.patches.forEach((p, i) => {
        if (p.dug) return;
        if (dist(f, p) > NEED.digR) { p.t = 0; return; }
        // (standing still on it, or as good as: the creature digs)
        const still = p.at && dist(p.at, f) < 1.2;
        p.at = { x: f.x, y: f.y };
        p.t = still ? p.t + h : 0;
        if (p.t < NEED.digS) return;
        this.dig({ t, api }, i);
      });
    },
    /** Patch `i` is dug: the satchel, or nothing and the word's meaning. */
    dig({ t, api }, i) {
      const p = t.patches[i]; p.dug = true;
      if (i === t.right) t.found = true;
      else { t.wrong++; api.event({ kind: "secret-sign", word: t.word, wrong: true, x: p.x, y: p.y }); }
    },
    touch: ({ t }) => !!t.found,
  },
  gazer: {
    place(ctx) {
      const { api } = ctx;
      for (let k = 0; k < 14; k++) {
        const at = quiet(ctx);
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
    place(ctx) {
      const { api } = ctx;
      for (let k = 0; k < 24; k++) {
        const at = quiet(ctx);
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
    place(ctx) {
      const { a, api } = ctx;
      const at = quiet(ctx);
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
