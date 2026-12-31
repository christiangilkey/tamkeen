// Mini bosses (prototype "adv_minibosses"; the owner, 2026-12-23: "a mini boss or mini bosses that drop certain items that
// allow you to then enter into secret locations", and of the eight in the notes "Yes, build all of those mini bosses").
// Optional, one to an area at most, off the way to the Waystone, with a sign of it on the ground first. Each has one
// trick, taken from its own old story, and carries one key item. No screen code, and nothing imported from
// advbattle.js, advfoes.js or advfoemoves.js, which take these tables in.
//
// The key (adventure-contracts.md, "Foes and bosses" 1): dropped for certain at the first win in a run and held for the
// rest of it, whoever faints. A run holds it when it has beaten the mini boss (`run.beaten`, saved already), so nothing
// new is saved. No run ever needs one. The places the keys open are the world builder's.
//
// Built: the Dokkaebi and the Kui (advmini2.js), and here the ALICANTO, in Cíbola. The bird of the Atacama miners' tales (Chile): it eats gold and shines with it, throws
// no shadow, puts its light out when it is followed, and "when it is full it can barely drag itself along"
// (abookofcreatures.com/2015/06/24/alicanto, after Vicuña Cifuentes, Mitos y supersticiones, and Aguirre, Mitos de Chile).
//   The trick: LET IT EAT. Hungry it is dark, quick and hard to hurt. It has three lumps of gold about its nest and goes
//   to one when it can bear it no longer. Hit it then, or while it eats, and it starts up and stays hungry; standing by
//   a lump keeps it off that one. So hold your attack. Fed, it blazes, drags its tail
//   along the ground and every hit counts for more, until it has coughed the ore up at you and is hungry again.
//   In our world: the gold of Cíbola's stories went somewhere. This is where.

import { answer } from "./advmini-kit.js";
import { BEAK } from "./advmini-art.js";
import { KEYS2, MINI2_AFTER, MINI2_FOES, MINI2_HURT, MINI2_MOVES, MINI2_ROLES, MINI2_TICK, MINIBOSSES2, NAMES_MINI2 } from "./advmini2.js";
import DAHU from "./advmini-dahu-fight.js";
import KARKADANN from "./advmini-karkadann-fight.js";
import BLUECAP from "./advmini-bluecap-fight.js";
import BERBEROKA from "./advmini-berberoka-fight.js";
import AMPHISBAENA from "./advmini-amphisbaena-fight.js";

/** The others, each in a file of its own: { id, names, foes, bosses, keys, moves, roles, after, tick, hurt }. */
const MORE = [DAHU, KARKADANN, BLUECAP, BERBEROKA, AMPHISBAENA];
const all = (k) => Object.assign({}, ...MORE.map((m) => m[k]));
export const NAMES_MINI = { alicanto: "Alicanto", ...NAMES_MINI2, ...all("names") };
/** Every number that may still move. `hits`: ordinary attacks to fall, at the damage it takes when neither hungry nor full. */
export const ALICANTO = {
  hits: 9, hungry: 0.5, full: 2,       // what a hit on it counts for
  hungryS: 2.6, eatS: 1.6, fullS: 6, spitAt: 1.4,        // how long it is hungry before it goes to eat; a meal; how long it is heavy; when it spits
  drag: 0.28, dash: 1.5, wake: 92, guardR: 30,         // its walk when full, on its way to a lump; how near wakes it; how near a lump keeps it off
  firstS: 0.5, near: 52, taste: 2.4,                     // it goes to its first lump at once, and nothing puts it off that one; how far from you that lump lies; how long that first small one lasts it
  darkS: 1.5, darkEvery: 11, leash: 400,               // below half: its light goes out and it is somewhere else
};
const HIT = 460; // (advfoes.js ROLE_HIT)
export const MINI_FOES = {
  alicanto: { name: NAMES_MINI.alicanto, family: "local", area: "wells", element: "gale", size: 64, hp: Math.round(((ALICANTO.hits - 0.45) * HIT) / 17), atk: 21, def: 17, spd: 30, speed: 0.92,
    role: "alicanto", reach: 150, keep: 0, every: 2.1, letters: 26, moves: ["alicanto_dash", "alicanto_beat", "alicanto_spit"], tick: "alicanto", hurt: "alicanto", beaten: "alicanto", tall: 72,
    band: "medium", hits: ALICANTO.hits, fresh: true, mini: true, rig: "alicanto", traits: {}, left: null, ground: null, tier: 1, look: { fill: "#f79617", hi: "#fbff86" } },
  ...MINI2_FOES, // (the Dokkaebi and the Kui, advmini2.js)
  ...all("foes"),
};
/** What each is, for the world builder (the contracts' shape). Only built ones are here. */
export const MINIBOSSES = { alicanto: { id: "alicanto", area: "wells", also: ["canyon"], drops: "gold_feather", sign: { kind: "gold_fleck", step: 34, looks: 3 } }, ...MINIBOSSES2, ...all("bosses") };
/** The key items: what the player reads when one is won. */
export const KEYS = { gold_feather: { name: "Gold feather", from: "alicanto", got: "A gold feather! It shines brighter near something hidden in the rock.", look: "#f9c22b" }, ...KEYS2, ...all("keys") };

export const miniOf = (area) => Object.values(MINIBOSSES).find((m) => m.area === area || (m.also || []).includes(area)) || null;
export const keysOf = (run) => Object.values(MINIBOSSES).filter((m) => run && run.beaten && run.beaten[m.id] > 0).map((m) => m.drops);
export const hasKey = (run, keyId) => keysOf(run).includes(keyId);

/** How each foe built from parts looks while it is worn down (prototype adv_finishers), by its own poses. Its fight's own
 * clock stands still then, so what it was in the middle of (a leap, a drink) must not go on showing. */
const SAG = { alicanto: "drag", dokkaebi: "down", kui: "wobble", dahu: "down", karkadann: "rest", bluecap: "caught", berberoka: "empty", amphisbaena: "dizzy", cliff_golem: "fall", golem_chip: "fall" };
export function sag(f, on) {
  const v = f.show;
  if (!v || !SAG[f.kind]) return;
  Object.assign(v, on ? { pose: SAG[f.kind], air: -1, dizzy: true, drink: false, soft: false, laugh: false } : { pose: null, dizzy: false });
}

const row = (id, name, element, power, zone, opts) => ({ id, name, element, power, zone, warn: 1, then: null, after: null, foeOnly: true, ...opts });
export const MINI_MOVES = [
  row("alicanto_dash", "Gold Dash", "gale", 46, { kind: "line", w: 20, len: 130 }, { warn: 0.8, after: "alicanto_dash", text: "It lowers its head and runs straight through you, wings spread. Jump it or step off the line." }),
  row("alicanto_beat", "Wing Beat", "gale", 40, { kind: "cone", deg: 120, r: 56 }, { warn: 0.95, push: 46, text: "It beats both wings and throws you back. Jump it, or get behind." }),
  row("alicanto_spit", "Ore Spit", "ember", 44, { kind: "circles", n: 5, r: 17 }, { warn: 1.1, text: "Too full, it coughs hot ore up into the air. Move off the marks, then hit it while it drags itself." }),
  ...MINI2_MOVES,
  ...MORE.flatMap((m) => m.moves),
];

const mem = (f) => f.adv || (f.adv = {});
const show = (f) => f.show || (f.show = { rig: "alicanto", pose: "eat", glow: 3, gone: [] });
const away = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const lumps = (a, f) => a.things.filter((t) => t.kind === "gold_lump" && t.of === f.id);

/** Where it stands to eat: on its gold; in its drawn pictures (prototype adv_mini_art, `a.miniArt`) beside it, its beak on it, on the side it
 * comes from if there is room. {x, y, at: where it walks, side: 1 to the right of it, -1 to the left}. */
function eatsAt(a, f, l, s, api) {
  if (!a.miniArt) return { x: l.x, y: l.y, at: { x: l.x, y: l.y + 6 } };
  if (!s.eats || s.eats.id !== l.id) { const first = f.x >= l.x ? 1 : -1, side = [first, -first].find((q) => api.canStand(l.x + q * BEAK, l.y + 2) && !api.blocked(l.x, l.y, l.x + q * BEAK, l.y + 2)) || 0; s.eats = { id: l.id, side, x: l.x + side * BEAK, y: l.y + 2 }; }
  return { ...s.eats, at: s.eats };
}

export const MINI_ROLES = {
  alicanto: {
    think(ctx) {
      const { a, f, me, d, api } = ctx, s = mem(f);
      if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
      if (s.mode === "going") { // (to its gold; pushed off it, it looks for another)
        const l = a.things.find((t) => t.id === s.lump);
        if (l && api.time - s.goAt > 6) { s.skip = l.id; s.first = l.first = false; } // (it can't get to this one: another, next time)
        if (!l || l.eaten || s.skip === l.id || (!s.first && away(me, l) < ALICANTO.guardR)) { s.mode = "hungry"; s.at = api.time - ALICANTO.hungryS + 1.2; return; }
        const to = eatsAt(a, f, l, s, api); if (away(f, to) < (a.miniArt ? 8 : 16)) { if (to.side) f.face = -to.side; s.mode = "eating"; s.at = api.time; f.nextAt = Math.max(f.nextAt, api.time + ALICANTO.eatS + ALICANTO.spitAt); return; }
        if (away(f, to) > 34) api.follow(to.at, ALICANTO.dash); else api.walkTo(to.at, ALICANTO.dash);
        return;
      }
      if (s.mode === "full") {
        api.backOff(ALICANTO.drag);
        if (!s.spat && api.time > s.at + ALICANTO.spitAt && api.canAttack()) { s.spat = true; api.attack("alicanto_spit"); }
        return;
      }
      if (s.first) return; // (its first lump comes before you, even if you hit it)
      // hungry: round and round you, just out of reach, and in when it is ready
      const ang = Math.atan2(f.y - me.y, f.x - me.x) + 0.5 * (s.turn || 1), r = 74;
      if (!api.canAttack()) { api.walkTo({ x: me.x + Math.cos(ang) * r, y: me.y + Math.sin(ang) * r }, 1); return; }
      if (d < 46) api.attack("alicanto_beat");
      else if (d < 140) api.attack("alicanto_dash");
      else api.follow({ x: me.x, y: me.y }, 1.2);
    },
  },
  ...MINI2_ROLES, ...all("roles"),
};
export const MINI_AFTER = {
  /** It ran the line: it is at the far end now. */
  alicanto_dash: { landed(ctx) {
    const { f, z, api } = ctx;
    for (let k = z.len; k > 20; k -= 10) { const x = z.x + z.dx * k, y = z.y + z.dy * k; if (api.canStand(x, y) && !api.blocked(z.x, z.y, x, y)) { api.moveTo(x, y); break; } }
    mem(f).turn = -(mem(f).turn || 1);
  } },
  ...MINI2_AFTER, ...all("after"),
};
export const MINI_TICK = {
  alicanto(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f), v = show(f), T = api.time;
    if (!s.mode || (s.mode !== "rest" && d > ALICANTO.leash)) { // at its nest, eating, shining: seen from far off, and no trouble to anybody
      if (s.mode) { api.teleport(f.home.x, f.home.y); f.hp = f.max; f.act = null; api.hide(false); }
      s.mode = "rest"; s.hit = false; s.said = false;
    }
    if (s.mode === "rest") {
      v.pose = "eat"; v.glow = 3; v.eyes = null; v.dozes = true;
      if (d > ALICANTO.wake && !s.hit) return true;
      v.dozes = false; s.mode = "hungry"; s.at = T; s.darkAt = T; f.state = "chase"; f.nextAt = Math.max(f.nextAt, T + 1.1);
      answer(a, api, "It is hungry. Let it eat till it can hardly walk!");
      s.first = true; s.at = T - ALICANTO.hungryS + ALICANTO.firstS;
      const l = lumps(a, f)[0], to = Math.atan2(f.y - me.y, f.x - me.x); // (its first lump: in plain sight, between it and you and to one side)
      if (l) for (const k of [0.9, -0.9, 1.3, -1.3, 0.5, -0.5, 1.8, -1.8]) { const x = Math.round(me.x + Math.cos(to + k) * ALICANTO.near), y = Math.round(me.y + Math.sin(to + k) * ALICANTO.near); if (api.canStand(x, y) && !api.blocked(me.x, me.y, x, y) && !api.blocked(f.x, f.y, x, y)) { l.x = x; l.y = y; break; } }
      if (l) l.first = true;
    }
    if (s.gone) { // its light is out: only two pale eyes going round you
      const k = Math.min(1, (T - s.gone.at) / ALICANTO.darkS);
      v.eyes = { x: s.gone.x + (s.gone.to.x - s.gone.x) * k, y: s.gone.y + (s.gone.to.y - s.gone.y) * k };
      if (k < 1) return true;
      api.teleport(s.gone.to.x, s.gone.to.y); api.hide(false);
      s.gone = null; v.eyes = null; f.nextAt = T + 0.35; s.darkAt = T;
    }
    if (s.mode === "eating") {
      const k = (T - s.at) / ALICANTO.eatS;
      v.pose = "eat"; v.glow = 1 + Math.min(2, Math.floor(k * 3));
      const l = a.things.find((t) => t.id === s.lump); if (l && k > 0.4) l.bitten = true;
      if (k < 1) return true;
      s.heavy = s.first ? ALICANTO.taste : ALICANTO.fullS; s.first = false;
      if (l) { l.eaten = true; l.first = false; if (lumps(a, f).every((t) => t.eaten)) for (const t of lumps(a, f)) { t.eaten = t.id === l.id; t.bitten = false; } } // (there is always more in the rock)
      s.mode = "full"; s.at = T; s.spat = false; f.nextAt = T + ALICANTO.spitAt;
      if (!s.said) { s.said = true; api.event({ kind: "say", text: "It ate too much to run. Now!" }); }
    }
    if (s.mode === "full") {
      const left = 1 - (T - s.at) / (s.heavy || ALICANTO.fullS);
      v.pose = "drag"; v.glow = left > 0.5 ? 3 : left > 0.2 ? 2 : 1;
      if (left <= 0) { s.mode = "hungry"; s.at = T; }
      return false;
    }
    v.pose = s.mode === "going" ? "run" : null; v.glow = 0;
    if (f.act) return false;
    if (s.mode === "hungry" && T - s.at > ALICANTO.hungryS) {
      const l = lumps(a, f).filter((t) => (s.first ? t.first : !t.eaten && t.id !== s.skip && away(me, t) >= ALICANTO.guardR + 6)).sort((p, q) => away(f, p) - away(f, q))[0];
      if (l) { s.mode = "going"; s.lump = l.id; s.goAt = T; return false; }
      s.skip = null;
      s.at = T - ALICANTO.hungryS + 1;
    }
    if (s.mode === "hungry" && f.hp < f.max * 0.5 && T - s.darkAt > ALICANTO.darkEvery && !a.zones.some((z) => z.foe === f.id && !z.landed)) {
      const past = Math.atan2(me.y - f.y, me.x - f.x);
      let to = null; // (behind you; in its cave, whose walls are close, as nearly behind you as there is room)
      for (const [r, turn] of [[84, 0], [60, 0], [84, 0.7], [84, -0.7], [60, 1.1], [60, -1.1], [70, 1.7], [70, -1.7]]) { const p = { x: me.x + Math.cos(past + turn) * r, y: me.y + Math.sin(past + turn) * r }; if (api.canStand(p.x, p.y) && !api.blocked(me.x, me.y, p.x, p.y)) { to = p; break; } }
      if (to) { s.gone = { at: T, x: f.x, y: f.y, to }; v.eyes = { x: f.x, y: f.y }; api.hide(true); api.event({ kind: "mini-dark", x: f.x, y: f.y }); return true; }
      s.darkAt = T - ALICANTO.darkEvery + 2;
    }
    return false;
  },
  ...MINI2_TICK, ...all("tick"),
};
export const MINI_HURT = {
  /** Hungry it is all bone and speed. Hit on its way to its gold, or at it, it starts up and goes without. */
  alicanto(ctx) {
    const { f, api } = ctx, s = mem(f);
    s.hit = true;
    if (ctx.burn) return;
    ctx.dmg *= s.mode === "full" ? ALICANTO.full : ALICANTO.hungry;
    if (s.first || (s.mode !== "going" && s.mode !== "eating")) return;
    s.mode = "hungry"; s.at = api.time; f.nextAt = Math.max(Math.min(f.nextAt, api.time + 0.8), api.time + 0.5);
    if (!s.told) { s.told = true; api.event({ kind: "say", text: "You startled it off its gold. Let it eat!" }); }
  },
  ...MINI2_HURT, ...all("hurt"),
};
export const MINI_BEATEN = {
  /** It goes off, lighter and none the worse, and one feather stays. */
  alicanto(ctx) { const { a, f } = ctx; keyWon(ctx, "alicanto"); a.things = a.things.filter((t) => t.of !== f.id); },
  dokkaebi(ctx) { keyWon(ctx, "dokkaebi"); }, kui(ctx) { keyWon(ctx, "kui"); },
  ...Object.fromEntries(MORE.map((m) => [m.id, (ctx) => keyWon(ctx, m.id)])),
};
/** The key at the first win of a run (advbattle.js `beaten` has counted this one already). */
function keyWon({ a, f, api }, id) { if (a.run.beaten[id] === 1) api.event({ kind: "key", key: MINIBOSSES[id].drops, from: id, x: f.x, y: f.y }); }

/** This far in from the map's edges, wherever there is room: the picture stops at the edge, and a fight there is half off a phone's screen. */
const INSET = 170;
/** Put this area's mini boss in, once a run: far from the start and the Waystone, a trail of its sign leading from it part
 * of the way back (and round it what its fight needs: the Alicanto's gold, standing stones). `h`: { stand(x, y), spot() -> a random place someone can walk to, or null,
 * spawn(kind, at) -> foe }. Returns the foe, or null when it has been beaten in this run or there is no room. */
export function placeMini(a, me, h) {
  const m = miniOf(a.area);
  if (!m || (a.run.beaten || {})[m.id]) return null;
  const way = a.things.find((t) => t.kind === "waystone"), sleeper = a.things.find((t) => t.kind === "sleeping_boss");
  const nest = a.map.minibossSpot, mouth = nest && ((a.map.links || []).find((l) => l.name === "roost") || {}).up; // (a laid-out area's own cave for it, advcanyon.js)
  let best = nest && h.stand(nest.x, nest.y) ? { x: nest.x, y: nest.y } : null, score = -1;
  for (let k = 0; k < 90 && !(nest && best); k++) {
    const p = h.spot();
    if (!p || away(p, me) < 260 || (way && away(p, way) < 200) || (sleeper && away(p, sleeper) < 200) || p.y < 72) continue;
    const near = a.things.filter((t) => away(t, p) < 60).length;
    const room = ring(p, 58, 8).filter((q) => h.stand(q.x, q.y)).length;
    const v = room * 10 - near * 25 + Math.min(260, away(p, me)) / 26 - Math.max(0, INSET - Math.min(p.x, a.width - p.x, p.y, a.height - p.y)) * 0.8;
    if (room < 5 || v <= score) continue;
    const at = { ...p }, cut = [...ring(p, 58, 8), ...(m.props ? ring(p, m.props.r, m.props.n * 2) : [])].filter((q) => h.stand(q.x, q.y) && !h.joined(at, q)).length; // (not at a cliff's foot or a wall: what lies on the other side is no room for the fight)
    if (cut * 10 >= v - score || room - cut < 5) continue;
    best = p; score = v - cut * 10;
  }
  const f = best && h.spawn(m.id, best);
  if (!f) return null;
  const put = (kind, q, more = {}) => a.things.push({ id: ++a.seq, kind, of: f.id, x: Math.round(q.x), y: Math.round(q.y), secret: true, open: false, told: false, ...more }); // (`secret`: nothing to press)
  const spots = ring(f, 58, 12).filter((q) => h.stand(q.x, q.y) && h.joined(f, q) && !a.things.some((t) => away(t, q) < 26));
  for (let i = 0; m.id === "alicanto" && i < 3 && spots.length; i++) { const q = spots.splice(Math.floor((i * spots.length) / 3) % spots.length, 1)[0]; put("gold_lump", q, { eaten: false }); }
  if (m.props) { // (what its fight is fought round: `n` of them in a ring, evenly)
    const at = ring(f, m.props.r, m.props.n * 6).map((q) => ({ ...q, ok: h.stand(q.x, q.y) && h.joined(f, q) }));
    for (let i = 0; i < m.props.n; i++) for (const o of [0, 1, -1, 2, -2]) { const q = at[(i * 6 + o + at.length) % at.length]; if (q.ok) { put(m.props.kind, q, { ...m.props.more, n: i }); break; } }
  }
  const from = mouth || f, dx = me.x - from.x, dy = me.y - from.y, d = Math.hypot(dx, dy) || 1;
  for (let r = mouth ? 34 : 96, i = 0; r < Math.min(d - 40, 330); r += m.sign.step, i++) { const w = Math.sin(i * 1.7) * 14, q = { x: from.x + (dx / d) * r - (dy / d) * w, y: from.y + (dy / d) * r + (dx / d) * w }; if (h.stand(q.x, q.y)) put(m.sign.kind, q, { look: i % m.sign.looks }); }
  return f;
}
const ring = (p, r, n) => Array.from({ length: n }, (_, i) => ({ x: p.x + Math.cos((i / n) * Math.PI * 2) * r, y: p.y + Math.sin((i / n) * Math.PI * 2) * r * 0.8 }));
