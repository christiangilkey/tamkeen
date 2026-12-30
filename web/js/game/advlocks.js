// Places in an Adventure area that only a mini boss's key opens (prototype "adv_minibosses"; the owner, 2026-12-23: "Maybe
// there could be like a mini boss or mini bosses that drop certain items that allow you to then enter into secret
// locations"). The mini bosses and their keys are the foes builder's (advminiboss.js: `miniboss: { id, area, drops: keyId }`,
// adventure-contracts.md "Foes and bosses" 1); the places are here. No screen code: advworld-draw.js draws them.
//
// The rules for every lock:
//   - the place stands near the way in, so it is seen, shut, before the thing that opens it is found;
//   - the two belong together at a glance, without a word: the lock has a gap the shape of the key, and beside the gap the
//     key's twin (a door with a blue lamp on the post at one side, and a bare post at the other);
//   - holding the key is enough: walk up and it opens (the fight was the price; what is inside asks its own cards);
//   - the key isn't used up, and lasts the run, so a lock may stand in a later area than its mini boss.
//
// The engine (advbattle.js) calls rowsFor as the secrets are placed; a lock is a secret of its own kind (LOCK_KINDS, by
// advsecrets.js's contract).

import * as IT from "./advitems.js";
import { AREA_FOES, FOES } from "./advfoes.js";
import { behindCrown, walkField } from "./advworld.js";
import { hangLantern } from "./advhazards.js";
import { hasKey } from "./advminiboss.js";

/** keyId -> its place: `kind` (LOCK_KINDS), `area` (where the lock stands; `also`: the other area its mini boss lives in,
 * so that no key is won where nothing opens), `boss` (the mini boss that carries the key).
 * The eighth, the gold feather's, is in Cibola's temple and the area helper's. No two hold the same thing. */
export const LOCKS = {
  blue_lantern: { kind: "lamp_door", area: "grotto", also: ["mines"], boss: "bluecap" },        // a word shrine: one of three Uncommons
  ledge_bell: { kind: "bell_post", area: "pass", boss: "dahu" },               // a snowed-in shelter: a relic
  odd_hat: { kind: "bowl_mat", area: "willow", boss: "dokkaebi" },             // a swap: an Uncommon of yours for a Legendary
  broken_horn: { kind: "foul_spring", area: "ember", boss: "karkadann" },      // clean water: the team healed, the fainted up again
  hide_drum: { kind: "drum_frame", area: "storm", boss: "kui" },               // a fight in a ring: two big chests
  reed_plug: { kind: "filling_pool", area: "mistmere", boss: "berberoka" },    // heaps of loose letters, a card for each
  double_key: { kind: "two_lock_door", area: "dungeon", also: ["fort"], boss: "amphisbaena" }, // a road to a hidden place
};
/** GUESSES, in one place: a swap's cards, how many swaps are shown, the letter heaps, the ring's foes, and how much of its
 * health a fainted creature stands up with. */
export const INSIDE = { swapCards: 5, swaps: 3, heaps: 5, ring: 4, standUp: 0.5 };
/** Whether the run holds a key: its mini boss has been beaten in this run (advminiboss.js; saved with a run already). */
export const holdsKey = (run, keyId) => hasKey(run, keyId);
/** The secrets' rows an area adds for its locks. */
export const rowsFor = (area) => Object.entries(LOCKS).filter(([, l]) => l.area === area || (l.also || []).includes(area)).map(([key, l]) => ({ kind: l.kind, key }));

export const LOCK_LINES = {
  lamp_door: { near: "A stone door between two posts. A blue lamp burns on one. The other has lost its lamp.", open: "Both lamps burn blue again, and the stone door swings open." },
  bell_post: { near: "A post with an empty hook, where a bell once hung. Hoof marks go up the rock behind it.", open: "The bell rings. Up on the ledge the snow slides off a little door!" },
  bowl_mat: { near: "Bowls set out in a ring, still steaming. Nobody is here. Somebody laughs.", open: "With the hat on you can see them! They would like to swap." },
  foul_spring: { near: "A spring gone dark and bitter. There is a curved hole in its rim.", open: "The horn fits, and the water runs clear. The whole team drinks and feels new." },
  drum_frame: { near: "A great drum frame with no skin, in a ring of scorched stones.", open: "The drum booms, and the thunder answers. Something comes down in the ring!" },
  drum_ring: { open: "The thunder rolls away. Two big chests stand where it struck!" },
  filling_pool: { near: "A round pool that never stops filling: water pours in at a hole in its side.", open: "The plug fits. The water sinks, and the bottom is covered in loose letters!" },
  two_lock_door: { near: "The snake with two heads has it.", open: "Both ends turn at once. Behind the door a road goes on: it waits for you after the Waystone." },
  two_lock_store: { open: "Both ends turn at once. Behind the door: an old store room!" },
};
/** A place near the way in, clear of other things, with room: every one of `feet` ([dx, dy] from it) can be stood on. */
function nearIn(a, api, feet, above) {
  for (let k = 0; k < 90; k++) {
    const p = api.spotAt({ min: 130, max: k < 40 ? 300 : k < 65 ? 460 : 700, quiet: true, apart: k < 30 ? 90 : 60 });
    if (p && p.y > above && (k > 80 || !behindCrown(a.map, p.x, p.y, 56, 40)) && feet.every(([dx, dy]) => api.canStand(p.x + dx, p.y + dy))) return { x: Math.round(p.x), y: Math.round(p.y) };
  }
  return null;
}
const FLOOR = [[-20, 0], [20, 0], [0, 14], [-14, 14], [14, 14]];
/** One lock's row: `feet` it needs, `inside(ctx, t)` adds what is hidden in it as it is placed, `open(ctx)` as it opens,
 * `ready(ctx)` whether it may open now (the key is asked for all). */
const lock = (kind, { feet = FLOOR, above = 40, inside = null, open = null, ready = null, tick = null }) => ({
  tick,
  place(ctx) {
    const p = nearIn(ctx.a, ctx.api, feet, above);
    if (!p) return null;
    const t = ctx.api.addThing({ kind, key: ctx.s.key, ...p });
    if (inside) inside(ctx, t);
    return t;
  },
  near: ({ a, t }) => !holdsKey(a.run, t.key),
  /** Why it can't open now (prototype secret_buttons): "near", its key is missing; "noswap", nothing to give; "", it can. */
  why: (ctx) => (!holdsKey(ctx.a.run, ctx.t.key) ? "near" : ready && !ready(ctx) ? "noswap" : ""),
  touch(ctx) {
    const { a, t, api } = ctx, m = api.me;
    return holdsKey(a.run, t.key) && !!m && Math.hypot(m.x - t.x, m.y - (api.hitUp || 0) - (t.y + 8)) < 34 && (!ready || ready(ctx));
  },
  open(ctx) { ctx.t.openAt = ctx.a.inst.time; if (open) open(ctx); },
});
/** The rock of a hall's back wall. */
const HALL = new Set(["dungeon_wall", "fort_wall", "wall"]);
/** Every spot in a wall's face for a door `w` tiles wide and `h` high, with two rows of ground before it that `free(tx, ty)`. */
export function doorFaces(map, free, w = 4, h = 4) {
  const { cols, rows, tiles } = map, out = [], all = (x, y, n, m, f) => { for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (!f(x + i, y + j)) return false; return true; };
  const wall = (x, y) => y >= 0 && HALL.has(tiles[y * cols + x]) && !(map.propTiles && map.propTiles[y * cols + x]);
  for (let y = h - 1; y < rows - 2; y++) for (let x = 1; x < cols - w - 1; x++) if (wall(x, y) && !wall(x, y + 1) && all(x, y - h + 1, w, h, wall) && all(x, y + 1, w, 2, free)) out.push({ x: (x + w / 2) * 16, y: (y + 1) * 16 });
  return out;
}
/** Every spot where a low wall (two rows, as round the fort's yard) can be built up behind for the door: the wall `w` + 2 tiles wide, two rows
 * of ground before it, two free rows behind it to become wall, and a third behind those to walk past on. */
export function towerSpots(map, free, w = 4) {
  const { cols, rows, tiles } = map, out = [], all = (x, y, n, m, f) => { for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (!f(x + i, y + j)) return false; return true; };
  const wall = (x, y) => HALL.has(tiles[y * cols + x]) && !(map.propTiles && map.propTiles[y * cols + x]);
  for (let y = 5; y < rows - 2; y++) for (let x = 2; x < cols - w - 2; x++) if (wall(x, y) && all(x - 1, y - 1, w + 2, 2, wall) && all(x, y + 1, w, 2, free) && all(x - 2, y - 4, w + 4, 3, free)) out.push({ x: (x + w / 2) * 16, y: (y + 1) * 16, tx: x, ty: y, w });
  return out;
}
/** The door with two keyholes: always in a wall. Where no wall is high enough for it, a low one is built up into a small tower round it. */
function placeDoor({ a, s, api }) {
  const T = 16, me = a.inst.starts.me, map = a.map, feet = (x, y) => api.canStand(x * T + 8, y * T + 8), busy = (p, r = 60) => a.things.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < r);
  let left = null; const reach = (x, y) => { left = left || walkField(map.cols, map.rows, api.canStand, me); return left[y * map.cols + x] < Infinity; };
  const far = (p) => Math.hypot(p.x - me.x, p.y - me.y), free = (x, y) => feet(x, y) && reach(x, y);
  const near = (list) => list.filter((p) => far(p) > 130 && !busy(p) && !busy({ x: p.x, y: p.y + 20 })).sort((p, q) => far(p) - far(q));
  const pick = (list) => list[Math.floor(api.rand() * Math.min(6, list.length))], faces = near(doorFaces(map, free));
  if (faces.length) return api.addThing({ kind: "two_lock_door", key: s.key, wall: true, ...pick(faces) });
  const towers = near(towerSpots(map, free)).filter((p) => !busy({ x: p.x, y: p.y - 48 }, 70));
  if (!towers.length) return null;
  const { x, y, tx, ty, w } = pick(towers), stone = map.tiles[ty * map.cols + tx];
  map.tiles = map.tiles.slice(); for (const r of [2, 3]) for (let k = -1; k <= w; k++) map.tiles[(ty - r) * map.cols + tx + k] = stone;
  return api.addThing({ kind: "two_lock_door", key: s.key, wall: true, tower: true, x, y });
}
const HIDDEN = { open: false, hidden: true, secret: false };
/** What of the player's can be swapped, and for which tier: an Uncommon for a Legendary; with none, a Common for an Uncommon. */
export function swapsOf(items) {
  const own = Object.keys(items || {}).filter((id) => items[id] > 0).map((id) => IT.itemById(id)).filter(Boolean);
  for (const [from, to] of [["uncommon", "legendary"], ["common", "uncommon"]]) { const ids = own.filter((i) => i.tier === from).map((i) => i.id); if (ids.length) return { ids, to }; }
  return null;
}
export const LOCK_KINDS = {
  /** A stone door, a post either side: a blue lamp burns on the left one, the right one is bare. */
  lamp_door: lock("lamp_door", { feet: [[-24, 0], [24, 0], [-24, 16], [0, 18], [24, 16], [0, 34]], above: 76,
    tick({ a, t }) { // (its lamps are lights in the grotto's dark, as the bats' lanterns are: that is how it is seen from afar)
      if (!t.lamp) t.lamp = !!hangLantern(a.hazard, t.x - 20, t.y - 22) || "none";
      if (t.open && !t.lamp2) t.lamp2 = !!hangLantern(a.hazard, t.x + 24, t.y - 22) || "none";
    },
    inside: ({ api }, t) => api.addThing({ kind: "shrine", x: t.x, y: t.y + 20, in: t.id, ...HIDDEN }) }),
  /** A post with an empty bell hook, and beside it a door under snow, seen once the bell has rung. A relic, one card. */
  bell_post: lock("bell_post", { feet: [[-24, 0], [24, 0], [24, 14], [0, 16]], above: 60,
    inside: ({ a, api }, t) => api.addThing({ kind: "satchel", x: t.x + 22, y: t.y + 14, in: t.id, free: true, holds: [IT.rollRelic(api.rand, a.run && a.run.relic)], ...HIDDEN }) }),
  /** Bowls on a mat and nobody there; the hat shows who is. Up to three swaps to choose from, one to make. */
  bowl_mat: lock("bowl_mat", {
    ready: ({ a }) => !!swapsOf(a.run.items), // (nothing to give yet: they wait)
    open({ a, t, api }) {
      const { ids, to } = swapsOf(a.run.items), wares = [], got = [];
      while (ids.length && wares.length < INSIDE.swaps) {
        const takes = ids.splice(Math.floor(api.rand() * ids.length), 1)[0], item = IT.rollItem(api.rand, to, got);
        if (!item || got.includes(item)) break;
        got.push(item); wares.push({ id: `swap${wares.length}`, letters: 0, cards: INSIDE.swapCards, item, takes, sold: false });
      }
      api.addThing({ kind: "stall", mat: true, up: true, seen: true, secret: false, x: t.x, y: t.y + 4, wares }); // (its counter is the stall's own, advshop.js)
    } }),
  /** A spring gone foul, a curved hole in its rim. */
  foul_spring: lock("foul_spring", {
    open({ a }) { for (const m of a.inst.mine) { if (m.fainted) Object.assign(m, { fainted: false, act: null, hp: m.max * INSIDE.standUp }); else m.hp = m.max; } } }),
  /** A drum frame in a ring of stones. Beaten, foes come down in the ring; the last one down, the chests stand there. */
  drum_frame: lock("drum_frame", { feet: [[-40, 0], [40, 0], [0, 34], [-28, 24], [28, 24], [0, 14]],
    inside({ api }, t) {
      const ring = api.addThing({ kind: "drum_ring", x: t.x, y: t.y + 20 });
      t.ring = ring.id;
      for (const s of [-1, 1]) api.addThing({ kind: "big", x: t.x + s * 24, y: t.y + 26, in: ring.id, free: true, ...HIDDEN });
    },
    open({ a, t, api }) {
      const ring = a.things.find((o) => o.id === t.ring), pool = AREA_FOES[a.area] || AREA_FOES.willow;
      const kinds = pool.locals.filter((k) => FOES[k] && !FOES[k].fly);
      let n = 0;
      for (let k = 0; k < INSIDE.ring; k++) n += api.guards(ring, kinds[k % Math.max(1, kinds.length)] || pool.locals[0], 1).length;
      if (!n) ring.empty = true; // (no room for any of them: the ring is won at once)
    } }),
  drum_ring: { place: () => null, near: () => false, guarded: ({ a, t }) => a.things.some((o) => o.ring === t.id && o.open), touch: ({ t }) => !!t.empty },
  /** A pool that keeps filling. Stopped, it sinks: heaps of letters on its floor, each a letter capsule (one card). */
  filling_pool: lock("filling_pool", { feet: [[-26, 0], [26, 0], [0, 18], [-18, 14], [18, 14], [0, -14]],
    open({ t, api }) { for (let k = 0; k < INSIDE.heaps; k++) { const g = (k / INSIDE.heaps) * Math.PI * 2 - 1.2; api.addThing({ kind: "capsule", heap: true, x: Math.round(t.x + Math.cos(g) * 24), y: Math.round(t.y + 6 + Math.sin(g) * 13), secret: false }); } } }),
  /** (Chris, 2026-12-30: "I can't really tell what it's supposed to do": it is a real door now, 64 px wide and high, solid,
   * in the back wall of a hall; the fort's low wall is built up round it; one key opens it, and it says who has that key.)
   * An iron door, a keyhole at each end. Behind it a road to the Quiet Market or the Lost Steps, taken after the
   * Waystone (the run's `portal`, as a fog portal wakes it); where neither is open to this player yet, a store room. */
  two_lock_door: { ...lock("two_lock_door", {
    open({ a, t, api }) {
      const leads = (id) => { try { return !!a.roadsFn && (a.roadsFn({ portal: id }) || []).some((d) => d && d.portal && d.area === id); } catch { return false; } };
      const to = a.run.portal || ["market", "steps"].find(leads);
      if (to) { a.run.portal = to; t.road = to; return; }
      t.store = true;
      api.addThing({ kind: "big", x: t.x, y: t.y + 18, secret: false, free: true });
    } }), place: placeDoor },
};
/** Another line than the kind's own as a lock opens (the iron door has two endings), or null. */
export const openLine = (t) => (t && t.kind === "two_lock_door" && t.store ? "two_lock_store" : null);
