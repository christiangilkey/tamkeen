// Adventure mode's secrets and hazards (prototype "adventure"; game/ADVENTURE-PLAN.md 7.1 and 6.6). Owned by the areas
// team; the engine (advbattle.js) calls these by an area's `secrets` and `hazards` rows (advareas.js). The contract:
// adventure-engine-hooks.md in the main chat's notes. In short:
//
//   SECRET_KINDS[kind] = {
//     place(ctx)   -> the secret's thing (made with api.addThing) or null; place its guards with api.guards()
//     near(ctx)    optional: true to tell the player once, when close and still closed (the screen's hint line)
//     touch(ctx)   optional: true when the player has found it by walking (else it opens when its guards are beaten)
//     open(ctx)    optional: what happens as it opens (what it hides shows by itself: things with `in: t.id`)
//     tick(ctx, h) optional: every step
//   }
//   ctx: { a, s (the area's row for it), t (its thing), api }
// (An area's hazard, the tide, vents, lightning...: advhazards.js, which the engine runs by the area's id.)
//   api: spotAt({near, min, max, type, quiet}) addThing(t) hideThing(t) showThing(t) guards(t, kind, n) props(id)
//        setProp(p, patch) heal(frac) hurtMe(frac, {from}) hurtFoe(f, frac) drop("letters", n, at) drop("item", id, at)
//        terrainAt(x, y) canStand(x, y) nearMe(r) me rand() time fog tile event(e)
// A thing with `art: {file, w, h, frames, fps}` is drawn by the engine; anything else: advsecrets-draw.js (DRAW[kind]).
// No screen code here, and nothing imported from advbattle.js.
//
// The places after Willow falls (the areas team, ADVENTURE-PLAN.md 7.1 and WORLD-BIBLE 4.x) are built from three
// honest shapes, each opening onto a satchel that costs 1 real card and no letters (`free: true`):
//   find     walk onto the place (a wreck's hold, a loose grate, the half jar): it opens
//   chain    light every marker (cairns, singing crystals, sluice wheels); with `ordered`, in the order they show.
//            A wrong step only chimes: nothing is lost, nothing hurts, and there is no clock (game-word puzzles
//            never punish speed or a wrong step)
//   guarded  beat the guards round it (the area's own locals); with none to spawn, walking onto it opens it
// SECRET_LINES[kind] = {near, open, step?, wrong?}: the screen's hint lines, in English for t().
import { AREA_FOES, FOES } from "./advfoes.js";
import { tideState } from "./advhazards.js";
import { MOMENT, MOMENT_IDS } from "./advmoments.js";

export const SECRET_KINDS = {
  /** A bramble tunnel hiding a satchel: its Thornhogs beaten, the brambles wither and the satchel is there to open. */
  tunnel: {
    place(ctx) {
      const at = ctx.api.spotAt({ min: 320, quiet: true, apart: 200 });
      if (!at) return null;
      const t = ctx.api.addThing({ kind: "tunnel", x: at.x, y: at.y, r: 0 });
      ctx.api.addThing({ kind: "satchel", x: at.x, y: at.y + 1, open: false, hidden: true, in: t.id, secret: false });
      ctx.api.guards(t, ctx.s.guard, ctx.s.guards);
      return t;
    },
    guarded: true, near: () => true,
  },
  /** A moss ring kept by a Puffcap: once it is beaten the ring heals the player's creature standing in it. */
  fairy: {
    place(ctx) {
      const at = ctx.api.spotAt({ min: 320, quiet: true, apart: 200 });
      if (!at) return null;
      const t = ctx.api.addThing({ kind: "fairy", x: at.x, y: at.y, r: ctx.s.r, heal: ctx.s.heal || 0 });
      ctx.api.guards(t, ctx.s.guard, ctx.s.guards);
      return t;
    },
    guarded: true, near: () => true,
    tick(ctx, h) {
      const m = ctx.api.me;
      if (ctx.t.open && m && Math.hypot(m.x - ctx.t.x, m.y - ctx.api.hitUp - ctx.t.y) < ctx.t.r) ctx.api.heal(ctx.t.heal * h);
    },
  },
  /** The cave behind the great falls (battlemap's great_falls landmark; no guards): walking into the curtain finds it,
   * the water parts on the cave mouth (the prop's second picture) and a satchel waits there. */
  falls: {
    place(ctx) {
      const p = ctx.api.props("great_falls")[0];
      if (!p) return null;
      const T = ctx.api.tile;
      const t = ctx.api.addThing({ kind: "falls", x: (p.x + 3) * T, y: p.y * T - 6, at: [p.x, p.y] });
      ctx.api.addThing({ kind: "satchel", x: (p.x + 3) * T, y: p.y * T + 13, open: false, hidden: true, in: t.id, secret: false });
      return t;
    },
    near: () => true,
    touch(ctx) { const m = ctx.api.me; return !!m && Math.abs(m.x - ctx.t.x) <= ctx.api.tile && m.y < ctx.t.y + 6; },
    open(ctx) { const p = ctx.api.props("great_falls").find((q) => q.x === ctx.t.at[0] && q.y === ctx.t.at[1]); if (p) ctx.api.setProp(p, { alt: true }); },
  },
  ...AREA_SECRETS(),
};

// ---------- the places after Willow falls ----------
const NEAR = 16; // px: how close the creature's feet must come to a marker or a found place
const feet = (api) => { const m = api.me; return m && !m.fainted ? { x: m.x, y: m.y - (api.hitUp || 0) } : null; };
const CRATE_R = 13; // px: how close the creature's feet come to a crate's middle to push it
const close = (api, p, r = NEAR) => { const f = feet(api); return !!f && Math.hypot(f.x - p.x, f.y - p.y) < r; };
/** The satchel a secret hides: shown when it opens; 1 real card, no letters. */
const prize = (api, t, dy = 10) => api.addThing({ kind: "satchel", x: t.x, y: t.y + dy, open: false, hidden: true, in: t.id, secret: false, free: true });
/** Where a secret stands: by its prop if the map has one (dressMap's landmark or scattered props), else a quiet spot. */
function siteOf(ctx, prop) {
  const api = ctx.api;
  for (const id of [].concat(prop || [])) {
    const p = api.props(id).find((q) => !q.taken);
    if (p) { api.setProp(p, { taken: true }); return { x: (p.x + (p.w || 1) / 2) * api.tile, y: (p.y + 1) * api.tile + 6, prop: [p.x, p.y] }; }
  }
  return quietSpot(api);
}
/** A quiet spot well away from the start (nearer in the small hidden places). */
const quietSpot = (api) => api.spotAt({ min: 320, quiet: true, apart: 200 }) || api.spotAt({ min: 160, quiet: true, apart: 120 }) || api.spotAt({ quiet: true });
function find(kind, { prop = null, mark = null, room = 0 } = {}) {
  return {
    place(ctx) {
      // (`room`: px an upright entrance needs above its feet, and half of it to each side, so no map edge cuts it)
      const W = ctx.a && ctx.a.map ? ctx.a.map.cols * ctx.api.tile : 1e9;
      const cut = (p) => !!room && (p.y < room + 8 || p.x < room / 2 + 8 || p.x > W - room / 2 - 8);
      let at = siteOf(ctx, prop);
      for (let k = 0; at && cut(at) && k < 16; k++) at = quietSpot(ctx.api);
      if (at && cut(at)) at = null;
      if (!at) return null;
      const t = ctx.api.addThing({ kind, x: at.x, y: at.y, r: NEAR, mark, prop: at.prop || null });
      prize(ctx.api, t);
      return t;
    },
    near: () => true,
    touch: (ctx) => close(ctx.api, ctx.t, ctx.t.r),
    open(ctx) { const p = ctx.t.prop && ctx.api.props(prop ? [].concat(prop)[0] : "").find((q) => q.x === ctx.t.prop[0] && q.y === ctx.t.prop[1]); if (p) ctx.api.setProp(p, { alt: true }); },
  };
}
/** A row's `chance` (0-1): how often an area places this secret at all (none: always). */
const placed = (ctx) => ctx.s.chance === undefined || ctx.api.rand() < ctx.s.chance;
/** Whether a woken fog portal would give a road after this area (`a.roadsFn`, the run's roads; without it, as in the
 * tests' bare areas, yes). */
function portalRoad(a) {
  if (!a || typeof a.roadsFn !== "function") return true;
  try { return (a.roadsFn({ portal: "steps" }) || []).some((d) => d && d.portal); } catch { return false; }
}
/** A moment (advmoments.js): nothing until its time comes; then it is on (the player is told, as a chain's step is),
 * and whoever walks to it finds what it holds. When its time runs out, or the guardian has woken, what it holds is
 * simply left there: it opens by itself, so the satchel it held back is never lost. */
function moment() {
  return {
    near: (ctx) => !!ctx.t.on,
    tick(ctx) {
      const t = ctx.t, api = ctx.api;
      if (!t || t.open) return;
      const fight = !!(ctx.a && ctx.a.phase && ctx.a.phase !== "explore");
      if (!t.on && (api.time >= t.from || fight)) {
        t.on = true;
        if (!fight) api.event({ kind: "secret-step", what: t.kind, thing: t.id, moment: true, x: t.x, y: t.y });
      }
      if (t.on && (api.time >= t.until || fight)) t.late = true;
    },
    touch: (ctx) => !!ctx.t.on && (!!ctx.t.late || close(ctx.api, ctx.t, MOMENT.reach)),
  };
}
function chain(kind, { n = 3, ordered = false, mark = "cairn", spread = [70, 150], site = null } = {}) {
  return {
    place(ctx) {
      const api = ctx.api;
      if (!placed(ctx)) return null;
      const at = (site && site(ctx)) || quietSpot(api);
      if (!at) return null;
      const marks = [];
      const want = ctx.s.n || n;
      for (let k = 0, tries = 0; k < want && tries < 60; tries++) {
        const ang = (k / want) * Math.PI * 2 + api.rand() * (tries > 20 ? 6.3 : 0.8), d = spread[0] + api.rand() * (spread[1] - spread[0]);
        // (the nearest ground a creature can stand on: corridors and shores bend the ring)
        const p = api.spotAt({ near: { x: at.x + Math.cos(ang) * d, y: at.y + Math.sin(ang) * d } });
        if (!p || Math.hypot(p.x - at.x, p.y - at.y) > spread[1] * 1.8 || marks.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 40)) continue;
        marks.push({ x: Math.round(p.x), y: Math.round(p.y), n: k + 1, lit: false, chimed: -9 });
        k++;
      }
      if (marks.length < 2) return null;
      // (an ordered chain shows its order on the markers themselves; shuffled so walking round isn't the answer)
      if (ordered) for (let i = marks.length - 1; i > 0; i--) { const j = Math.floor(api.rand() * (i + 1)); [marks[i].n, marks[j].n] = [marks[j].n, marks[i].n]; }
      const t = api.addThing({ kind, x: at.x, y: at.y, marks, next: 1, ordered: !!ordered, mark, done: false });
      prize(api, t, 0);
      return t;
    },
    near: () => true,
    tick(ctx) {
      const t = ctx.t;
      if (!t || t.open || t.done || (ctx.a && ctx.a.secretButtons)) return; // (prototype secret_buttons: by the button at each, not by walking over it)
      for (const m of t.marks) if (!m.lit && close(ctx.api, m)) this.mark(ctx, m);
    },
    /** Marker `m` is lit, rung or turned. */
    mark({ t, api }, m) {
        if (!t.ordered || m.n === t.next) {
          m.lit = true; t.next++;
          if (t.marks.every((q) => q.lit)) t.done = true;
          else api.event({ kind: "secret-step", what: t.kind, thing: t.id, got: t.next - 1, need: t.marks.length, x: m.x, y: m.y });
        } else if (api.time - m.chimed > 3) { // (only a chime and a word: nothing lost)
          m.chimed = api.time;
          api.event({ kind: "secret-wrong", what: t.kind, thing: t.id, x: m.x, y: m.y });
        }
    },
    touch: (ctx) => !!ctx.t.done,
  };
}
/** The real-card puzzles (ADVENTURE-PLAN.md 7.1): markers of a `loot: false` chest kind (advchests.js "stone",
 * "lantern"), each lit by one real card at its own seal (advbattle sealAnswer: no letters, nothing rolled). Every one
 * lit, the prize shows: a satchel for the word stones, a big chest for the lantern chain (1 card, no letters, as any
 * secret's prize). `ring`: the markers stand round the middle (the word stones); else spread over the area (lanterns). */
function lights(kind, mark, { n = 4, ring = true, spread = [60, 110], prizeKind = "satchel" } = {}) {
  return {
    place(ctx) {
      const api = ctx.api;
      if (!placed(ctx)) return null;
      const at = quietSpot(api);
      if (!at) return null;
      const want = ctx.s.n || n, pts = [];
      for (let k = 0, tries = 0; k < want && tries < 80; tries++) {
        let p;
        if (ring) {
          const ang = (k / want) * Math.PI * 2 + api.rand() * (tries > 20 ? 6.3 : 0.6), d = spread[0] + api.rand() * (spread[1] - spread[0]);
          p = api.spotAt({ near: { x: at.x + Math.cos(ang) * d, y: at.y + Math.sin(ang) * d } });
          if (p && Math.hypot(p.x - at.x, p.y - at.y) > spread[1] * 1.8) p = null;
        } else p = api.spotAt({ min: 200, quiet: true, apart: tries < 40 ? 240 : 140 });
        if (!p || pts.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < (ring ? 40 : 140)) || Math.hypot(p.x - at.x, p.y - at.y) < 24) continue;
        pts.push(p);
        k++;
      }
      if (pts.length < 2) return null;
      const t = api.addThing({ kind, x: at.x, y: at.y, mark, done: false });
      for (const p of pts) api.addThing({ kind: mark, x: Math.round(p.x), y: Math.round(p.y), open: false, secret: false, group: t.id });
      api.addThing({ kind: prizeKind, x: at.x, y: at.y + 10, open: false, hidden: true, in: t.id, secret: false, free: true });
      return t;
    },
    near: () => true,
    touch(ctx) {
      const all = ctx.a.things.filter((x) => x.group === ctx.t.id);
      if (!all.length || !all.every((x) => x.lit)) return false;
      for (const x of all) x.spent = true; // (the stones go quiet once the way is open)
      return (ctx.t.done = true);
    },
  };
}
/** A tile at the sea's edge for the sunken stair: shallow water with dry ground beside it, away from the start and the
 * other secrets, where a creature can stand. Found from the map itself: the tide is made after the secrets. */
function edgeSpot(ctx) {
  const api = ctx.api, map = ctx.a && ctx.a.map, T = api.tile;
  if (!map || !map.cols) return null;
  const id = (x, y) => { const g = api.terrainAt(x, y); return g ? g.id : null; };
  const dry = new Set(["sand", "wet_sand", "shingle"]);
  const m = api.me, all = [];
  for (let ty = 2; ty < map.rows - 2; ty++) for (let tx = 2; tx < map.cols - 2; tx++) {
    const x = (tx + 0.5) * T, y = (ty + 0.5) * T;
    if (id(x, y) !== "shallows" || !api.canStand(x, y)) continue;
    if (![[T, 0], [-T, 0], [0, T], [0, -T]].some(([dx, dy]) => dry.has(id(x + dx, y + dy)))) continue;
    if (m && Math.hypot(m.x - x, m.y - y) < 260) continue;
    if (ctx.a.things.some((t) => Math.hypot(t.x - x, t.y - y) < 160)) continue;
    all.push({ x, y });
  }
  return all.length ? all[Math.floor(api.rand() * all.length)] : null;
}
/** Dry beach right by the sea, for a tide gate: sand or shingle a creature can stand on with water next to it, away from
 * the start and the other secrets. */
function beachSpot(ctx) {
  const api = ctx.api, map = ctx.a && ctx.a.map, T = api.tile;
  if (!map || !map.cols) return null;
  const id = (x, y) => { const g = api.terrainAt(x, y); return g ? g.id : null; };
  const dry = new Set(["sand", "wet_sand", "shingle"]), wet = new Set(["shallows", "deep_water"]);
  const m = api.me, all = [];
  for (let ty = 3; ty < map.rows - 3; ty++) for (let tx = 3; tx < map.cols - 3; tx++) {
    const x = (tx + 0.5) * T, y = (ty + 0.5) * T;
    if (!dry.has(id(x, y)) || !api.canStand(x, y)) continue;
    if (![[T, 0], [-T, 0], [0, T], [0, -T]].some(([dx, dy]) => wet.has(id(x + dx, y + dy)))) continue;
    if (m && Math.hypot(m.x - x, m.y - y) < 260) continue;
    if (ctx.a.things.some((t) => Math.hypot(t.x - x, t.y - y) < 160)) continue;
    all.push({ x, y });
  }
  return all.length ? all[Math.floor(api.rand() * all.length)] : null;
}
/** Sand for a Lampshell's mound: a quiet spot on (wet) sand, away from the other secrets. */
function sandSpot(api) {
  for (let k = 0; k < 30; k++) {
    const p = api.spotAt({ min: 200, quiet: true, apart: 120 });
    const g = p && api.terrainAt(p.x, p.y);
    if (g && (g.id === "sand" || g.id === "wet_sand")) return p;
  }
  return null;
}
function guarded(kind, { n = 2, mark = "cave" } = {}) {
  return {
    place(ctx) {
      const api = ctx.api;
      const at = quietSpot(api);
      if (!at) return null;
      const t = api.addThing({ kind, x: at.x, y: at.y, r: NEAR, mark, walk: false });
      prize(api, t);
      const pool = (AREA_FOES[ctx.a && ctx.a.area] || {}).locals || [];
      const guard = [ctx.s.guard, ...pool].find((g) => g && FOES[g]);
      const got = guard ? api.guards(t, guard, ctx.s.guards || n) : [];
      if (!got.length) t.walk = true; // (no guards for this place yet: found by walking instead)
      t.guards = t.left = got.length;
      return t;
    },
    guarded: true, near: () => true,
    tick(ctx) { // (how many guards still stand: the lava tube cools as they fall, advsecrets-draw.js)
      const t = ctx.t;
      if (t && !t.open && t.guards && ctx.a) t.left = ctx.a.foes.filter((f) => f.guard === t.id && !f.leave && f.hp > 0).length;
    },
    touch: (ctx) => !!ctx.t.walk && close(ctx.api, ctx.t, ctx.t.r),
  };
}
/** Every secret of the places after Willow falls, by kind (advareas.js AREAS[id].secrets names them). */
function AREA_SECRETS() {
  return {
    // Lantern bay shore: light the old beacon chain; Lou's boat, the Little Gull, wrecked on the rocks
    beacon: chain("beacon", { n: 4, mark: "beacon_cairn" }),
    wreck: find("wreck", { prop: ["little_gull", "wreck_rock", "rowboat"], mark: "hold" }),
    // the sunken stair into the Old Harbour's customs cellar: under the sea except while the tide's ebb pulls it back
    // (about every 90 s, advhazards.js); walking down the wet steps then finds a satchel. No clock: the ebb comes again.
    stair: {
      place(ctx) {
        const at = edgeSpot(ctx);
        if (!at) return null;
        const t = ctx.api.addThing({ kind: "stair", x: at.x, y: at.y, r: NEAR, dry: false });
        prize(ctx.api, t);
        return t;
      },
      near: () => true,
      // (with no tide to wait for, a test map or a hazard switched off, the steps are always showing)
      tick(ctx) { ctx.t.dry = !ctx.a || !ctx.a.hazard || tideState(ctx.a.hazard) === "ebb"; },
      touch: (ctx) => (!ctx.a || !ctx.a.hazard || tideState(ctx.a.hazard) === "ebb") && close(ctx.api, ctx.t, ctx.t.r),
    },
    // Lampshells' sand mounds (a crab once buried there): walking onto one digs it open on a few letters (this run's
    // own, as a beaten foe's: never anything from outside the run). Only the first tells the player.
    mound: {
      place(ctx) {
        let first = null;
        for (let k = 0; k < (ctx.s.n || 3); k++) {
          const at = sandSpot(ctx.api);
          if (!at) break;
          const t = ctx.api.addThing({ kind: "mound", x: at.x, y: at.y, r: NEAR, first: !first });
          first = first || t;
        }
        return first;
      },
      near: (ctx) => !!ctx.t.first,
      touch: (ctx) => close(ctx.api, ctx.t, ctx.t.r),
      open(ctx) { ctx.api.drop("letters", Math.max(1, Math.round(4 * Math.max(1, ctx.api.fog || 1) ** 1.15)), { x: ctx.t.x, y: ctx.t.y + 4 }); },
    },
    // Ember springs: a lava tube kept by its toads; the potters' kiln still warm
    lava_tube: guarded("lava_tube", { n: 2, mark: "tube" }),
    // the Collector's jar kiln (his vault of new empty jars) and the old bathhouse door in the crag: both found by
    // walking up to them; each stands on its own (its own art, things/jar_kiln.png and bathhouse_door.png)
    kiln: find("kiln", { mark: "kiln", room: 56 }),
    bathhouse: find("bathhouse", { mark: "door", room: 40 }),
    // Stormwatch tarn: the watch bells, rung in the order the carved slate shows; a cairn's guards
    bells: chain("bells", { n: 4, ordered: true, mark: "tower_bell" }),
    cairn: guarded("cairn", { n: 2, mark: "cairn" }),
    // Crystal grotto: the singing crystals, each a note in turn; the ink shaft
    echo: chain("echo", { n: 3, ordered: true, mark: "singing_crystal" }),
    ink_shaft: find("ink_shaft", { prop: ["geode", "stalactite"], mark: "shaft" }),
    // Mistmere: the humming ring of stones; the half jar, the Collector's dropped one
    ring: chain("ring", { n: 5, mark: "standing_stone", spread: [50, 80] }),
    half_jar: find("half_jar", { prop: ["half_jar"], mark: "jar" }),
    // Sunken dungeon: the loose grate; the sluice wheels that drain a cell
    grate: find("grate", { mark: "grate" }),
    sluice: chain("sluice", { n: 3, mark: "wheel" }),
    // Old fort: the postern gate's guards; the map room's three marks, in order
    postern: guarded("postern", { n: 3, mark: "postern" }),
    map_room: chain("map_room", { n: 3, ordered: true, mark: "flag" }),
    // Echo mines: the collapsed shaft's guards; the chalk arrows, followed in order, to the vault
    shaft: guarded("shaft", { n: 2, mark: "shaft" }),
    chalk: chain("chalk", { n: 4, ordered: true, mark: "arrow", spread: [80, 180] }),
    // The Archive: the Collector's desk
    desk: find("desk", { prop: ["collector_desk"], mark: "desk" }),
    // The Lost Steps: the washing shrine
    wash: find("wash", { prop: ["washing_shrine"], mark: "shrine" }),
    // Lantern bay's tide gates: sluice wheels round a flooded cellar's gate; turn every wheel (walk onto it, any order)
    // and the water drains, the gate opens on a satchel. The gate itself is the thing (tide_gate.png), the wheels its marks
    tide_gates: chain("tide_gates", { n: 3, mark: "sluice_wheel", spread: [80, 150], site: beachSpot }),
    // Plates and crates (a breather, no words): push the crate along a straight lane onto the stone plate and a satchel
    // slides out. A crate pushed into a wall for a moment, or far off, slides back to where it started: nothing is lost
    plates: {
      place(ctx) {
        const api = ctx.api, T = api.tile;
        if (!placed(ctx)) return null;
        for (let k = 0; k < 12; k++) {
          const at = quietSpot(api);
          if (!at) return null;
          const cx = (Math.floor(at.x / T) + 0.5) * T, cy = (Math.floor(at.y / T) + 0.5) * T;
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].sort(() => api.rand() - 0.5);
          for (const [ux, uy] of dirs) {
            // (the lane: a tile behind the crate to push from, the crate, two tiles, the plate, and one past it)
            if (![-1, 0, 1, 2, 3, 4].every((d) => api.canStand(cx + ux * d * T, cy + uy * d * T))) continue;
            const t = api.addThing({ kind: "plates", x: cx + ux * 3 * T, y: cy + uy * 3 * T, crate: { x: cx, y: cy, x0: cx, y0: cy }, stuck: 0, done: false });
            prize(api, t, uy > 0 ? 16 : -14);
            return t;
          }
        }
        return null;
      },
      near: () => true,
      tick(ctx, h) {
        const t = ctx.t, api = ctx.api, f = feet(api), c = t.crate;
        if (!t || t.open || t.done || !c) return;
        const back = () => { c.x = c.x0; c.y = c.y0; t.stuck = 0; api.event({ kind: "secret-wrong", what: "plates", thing: t.id, x: c.x, y: c.y }); };
        if (f) {
          const dx = c.x - f.x, dy = c.y - f.y;
          if (Math.hypot(dx, dy) < CRATE_R) { // (pushed along the way the creature leans into it most)
            const nx = Math.abs(dx) >= Math.abs(dy) ? f.x + Math.sign(dx || 1) * CRATE_R : c.x;
            const ny = Math.abs(dx) >= Math.abs(dy) ? c.y : f.y + Math.sign(dy || 1) * CRATE_R;
            const lead = { x: nx + Math.sign(nx - c.x) * 7, y: ny + Math.sign(ny - c.y) * 7 }; // (its far edge, too)
            if (api.canStand(nx, ny) && api.canStand(lead.x, lead.y)) { c.x = nx; c.y = ny; t.stuck = 0; }
            else if ((t.stuck += h) > 1.5) back();
          }
        }
        if (Math.hypot(c.x - c.x0, c.y - c.y0) > 8 * api.tile) back();
        if (Math.hypot(c.x - t.x, c.y - t.y) < 7) { c.x = t.x; c.y = t.y; t.done = true; }
      },
      touch: (ctx) => !!ctx.t.done,
    },
    // A fog portal (any area that lists it, by its `chance`): a ring of old stone, far from the start. Walked into, it
    // wakes, and after this area's Waystone the doors show one more road: to the Lost Steps (advareas doorsFor, by the
    // run's `portal`). Nothing to pay: finding it was the price. It stands only where that road can be (the run's
    // roads, `a.roadsFn`, asked with the portal woken): not before the Lost Steps open (1,000 known words, the owner
    // 2026-12-13), not once they were walked this run, not in the run's last area.
    portal: {
      place(ctx) {
        if (!placed(ctx)) return null;
        if (!portalRoad(ctx.a)) return null;
        const at = ctx.api.spotAt({ min: 320, quiet: true });
        if (!at) return null;
        return ctx.api.addThing({ kind: "portal", x: at.x, y: at.y, r: NEAR });
      },
      near: () => true,
      touch: (ctx) => close(ctx.api, ctx.t, ctx.t.r),
      open(ctx) { if (ctx.a && ctx.a.run) ctx.a.run.portal = "steps"; },
    },
    // Cíbola (advcanyon.js lays its secrets at fixed spots, advbattle.js layCanyon; these are their rules). The seal
    // room: four seal stones touched in the order the slab shows, and the vault's door opens (a wrong one only chimes).
    // The searcher's cold camp in a cave: walked up to, it gives up a satchel. The locked room's door: it opens to
    // whoever carries the key its hollow is shaped for (the mini boss's, advcanyon.js KEY), and to nobody else.
    seals: chain("seals", { n: 4, ordered: true, mark: "seal" }),
    camp: find("camp"),
    feather_door: {
      near: () => true,
      why: ({ t, api }) => (api.hasKey && api.hasKey(t.keyId, t.from) ? "" : "near"),
      touch: (ctx) => close(ctx.api, ctx.t, 22) && !!ctx.api.hasKey && ctx.api.hasKey(ctx.t.keyId, ctx.t.from),
    },
    // a first area's moments (advmoments.js; placed by advbattle.js layMoments over one of the area's own satchels)
    ...Object.fromEntries(MOMENT_IDS.map((id) => [id, moment()])),
    // the real-card puzzles: four word stones round a satchel; four lanterns spread over the deep places
    word_stones: lights("word_stones", "stone", { n: 4 }),
    lantern_chain: lights("lantern_chain", "lantern", { n: 4, ring: false, prizeKind: "big" }),
  };
}

/** The hint lines (in English, for t() on the screen): near, open, and for chains a step and a wrong step. */
export const SECRET_LINES = {
  beacon: { near: "Old beacon cairns stand cold along this shore.", step: "A cairn catches light.", open: "The beacon chain burns again! Something washed up where it points." },
  wreck: { near: "The wreck creaks. Something rattles in its hold.", open: "The Little Gull's hold opens: Lou left a satchel here." },
  stair: { near: "Stone steps go down under the water here. Wait for the tide to pull back.", open: "The tide pulls back: down the wet steps, a satchel in the old customs cellar." },
  mound: { near: "A sand mound: a Lampshell buried something here.", open: "You dig out the mound: loose letters!" },
  lava_tube: { near: "Warm air breathes from a crack in the rock. Something guards it.", open: "The way into the lava tube is clear: a satchel waits inside." },
  bathhouse: { near: "An old bathhouse door in the crag. The counting song carved over it is half worn away.", open: "The carving glows and the door swings in: the bathhouse kept a satchel warm." },
  kiln: { near: "The potters' kiln is still warm.", open: "Behind the kiln's door: a satchel, kept dry." },
  bells: { near: "Watch bells. The marks under each show its turn. Ring them in that order.", step: "The bell rings true.", wrong: "That bell isn't next. Look at the marks and try another.", open: "The bells ring together: the watch remembers, and leaves you a satchel." },
  cairn: { near: "Something keeps watch by this cairn.", open: "The cairn is yours: a satchel was tucked inside." },
  echo: { near: "The crystals hum. The marks under each show its turn. Touch them in that order.", step: "The crystal sings back.", wrong: "A sour note: that one comes later. Nothing lost.", open: "The crystals sing together, and the wall opens on a satchel." },
  ink_shaft: { near: "Ink drips down a narrow shaft here.", open: "At the foot of the ink shaft: a satchel." },
  ring: { near: "A ring of stones hums very low. Touch every stone.", step: "The stone hums louder.", open: "The ring hums as one: in its middle, a satchel." },
  half_jar: { near: "Half a jar sits in the mud, as if dropped in a hurry.", open: "Inside the half jar: a satchel." },
  grate: { near: "One grate in the floor sits loose.", open: "Under the loose grate: a satchel, still dry." },
  sluice: { near: "Old sluice wheels. Turn them all to drain the cell.", step: "A wheel turns, and water drains away.", open: "The cell drains: a satchel was left behind the bars." },
  postern: { near: "A small gate in the wall, guarded.", open: "The postern opens: a satchel inside the wall." },
  map_room: { near: "The map room's flags are numbered. Touch them in order.", step: "The flag stands up.", wrong: "Not that flag yet. Check the numbers.", open: "The map is whole again, and a drawer slides open: a satchel." },
  shaft: { near: "Something lives in the collapsed shaft.", open: "The shaft is clear: a satchel lies in the dust." },
  chalk: { near: "Chalk arrows, numbered, on the walls. Follow them in order.", step: "The next arrow points on.", wrong: "That arrow isn't next. Follow the numbers.", open: "The last arrow points at a hidden vault: a satchel inside." },
  desk: { near: "The Collector's desk. A drawer is open a crack.", open: "In the Collector's desk: a satchel of taken things." },
  wash: { near: "Clear water runs over the washing shrine.", open: "The shrine washes the fog away, and leaves a satchel." },
  tide_gates: { near: "Sluice wheels, and a flooded cellar behind a gate. Turn every wheel.", step: "The wheel turns, and the water drops.", open: "The cellar drains: a satchel was waiting behind the gate." },
  plates: { near: "A loose crate, and a stone plate in the floor. Push the crate onto the plate.", wrong: "The crate slides back to where it started.", open: "The plate sinks with a clunk, and a satchel slides out." },
  word_stones: { near: "Four word stones stand dark round a hollow. Answer a flashcard at each to light it.", open: "All four stones shine: the hollow opens, and a satchel lies in it." },
  lantern_chain: { near: "A dark lantern on an old chain. Its brothers hang dark across this place: light every one.", open: "The last lantern catches: the chain glows from end to end, and a big chest shows at its heart." },
  portal: { near: "A ring of old stone, with fog turning in its middle.", open: "The portal wakes. After the Waystone, a road to the Lost Steps opens." },
  seals: { near: "Four seal stones, and a slab carved with their order. Touch them in that order.", step: "The seal stone lights.", wrong: "That stone isn't next. Look at the slab and try another.", open: "All four seals are lit. Stone grinds, and the vault's door stands open." },
  camp: { near: "A cold camp, long left. Someone came looking for this place.", open: "Under the blanket: a satchel, and a map with the temple marked on it." },
  feather_door: { near: "A door with a hollow in it, the shape of a feather. Something belongs there.", open: "The gold feather fits the hollow. The door swings in." },
  // the first areas' moments (advmoments.js): `step` when one begins, `near` beside it, `open` when its satchel shows
  gull_circle: { step: "Gulls have started circling over one spot on the shore.", near: "The gulls wheel right overhead.", open: "The gulls scatter. They were circling a satchel." },
  shore_lamp: { step: "Someone has lit a lamp along the shore.", near: "The lamp burns steady. Something lies under it.", open: "By the lamp: a satchel, left for whoever came." },
  petal_ring: { step: "Petals are falling in a ring somewhere in the garden.", near: "Petals drift down all round this spot.", open: "In the middle of the ring of petals: a satchel." },
  frog_song: { step: "Frogs have started singing somewhere in the garden.", near: "The frogs are loud here.", open: "The frogs go quiet. They were sitting round a satchel." },
  pass_lamp: { step: "A lamp has lit on the pass: a traveller's sign.", near: "The lamp swings in the wind. Something lies under it.", open: "Under the lamp: a satchel, left for the next one through." },
  snow_stir: { step: "Something is stirring under the snow on the pass.", near: "The snow shifts here.", open: "The snow falls away from a buried satchel." },
  gold_light: { step: "Gold flashes on the temple's roof. Its light falls somewhere in the canyon.", near: "The ground is bright with gold light here.", open: "Where the gold light fell: a satchel." },
  bird_shadow: { step: "A great bird's shadow circles over one spot in the canyon.", near: "The shadow passes right over you.", open: "The shadow slides away. A satchel lies where it circled." },
};
