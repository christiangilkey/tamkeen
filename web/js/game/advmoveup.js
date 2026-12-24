// Adventure's move upgrades (prototype "adv_move_ups"). The owner, 2026-12-23: "certain items can affect moves. Like make
// one of your moves better or whatever by a percentage basis. Or make some of the moves do specific things."
//
// An upgrade is an ordinary item of the run (advitems.js rows with `up`), so it is found, stacked, kept and lost like
// any other. It sits on one ATTACK: the first, second or third of the creature out, counted in its own order. By place,
// not by move: swap creature and the same place of the new one has it, so nothing found is ever idle. The player picks
// the place when the first copy is found (until then: the attack used last); more copies join it there.
//
// Four are made (advitems.js: Lead sinker, Coiled spring, Lamp oil, Fish hook). Designed, waiting for the owner: farther
// reach, a wider blow, a held attack that fills sooner, water left instead of oil, a bounce to a second foe, a shot
// that splits in two, a short hold, a second smaller blow, a push away, fire left on the ground, a wider group finish,
// and a Legendary that lends one attack's upgrades to the others.
//
// `a.run.ups` is {item id: place (0, 1, 2)}. No screen code and no import of advbattle.js: `kit` is handed in.
//   up: { dmg: n }    hits harder by n a copy (the item's own `n`)
//   up: { cd: true }  ready sooner: its wait × n a copy
//   up: { coat: id }  leaves this coat instead of the creature's own (advcombo.js)
//   up: { pull: px }  pulls the other foes within `r` px towards the one hit

import { ITEMS, itemById, amount } from "./advitems.js";
import { moveById } from "./data.js";

const copiesOf = (items, id) => Math.max(0, Math.floor(Number(items && items[id]) || 0));

export const UP_IDS = ITEMS.filter((i) => i.up).map((i) => i.id);
export const isUp = (id) => UP_IDS.includes(id);
/** A creature's attacks, in its own order: the places an upgrade can sit on. */
export const attacksOf = (f) => (f && f.moves ? f.moves.filter((id) => (moveById(id) || {}).kind === "attack") : []);
/** The upgrades on this creature's move `move`: item ids. A creature with fewer attacks shares the last place. */
export function upsOn(a, f, move) {
  if (!a.moveUps) return [];
  const list = attacksOf(f), at = list.indexOf(move);
  if (at < 0) return [];
  return UP_IDS.filter((id) => copiesOf(a.run.items, id) > 0 && Math.min(list.length - 1, placeOf(a, id)) === at);
}
const placeOf = (a, id) => { const n = a.run.ups && a.run.ups[id]; return n === 1 || n === 2 ? n : 0; };
/** A first copy found: on the attack used last, till the player says otherwise. True when there is a place to pick. */
export function found(a, f, id) {
  if (!a.moveUps || !isUp(id) || (a.run.ups && a.run.ups[id] !== undefined)) return false;
  const at = attacksOf(f).indexOf(a.lastMove ? a.lastMove.id : "");
  a.run.ups = { ...(a.run.ups || {}), [id]: Math.max(0, at) };
  return true;
}
/** The player's pick: upgrade `id` onto the attack `move` of the creature out. */
export function put(a, f, id, move) {
  const at = attacksOf(f).indexOf(move);
  if (!a.moveUps || at < 0 || !copiesOf(a.run.items, id)) return false;
  a.run.ups = { ...(a.run.ups || {}), [id]: at };
  return true;
}
/** What the upgrades on `move` make of a hit's damage. */
export const dmgMult = (a, f, move) => upsOn(a, f, move).reduce((k, id) => (itemById(id).up.dmg ? k * (1 + amount(a.run.items, id)) : k), 1);
/** ...and of its wait (1 = as it was). */
export const waitMult = (a, f, move) => upsOn(a, f, move).reduce((k, id) => (itemById(id).up.cd ? k * amount(a.run.items, id) : k), 1);
/** The coat it leaves instead of the creature's own, or null. */
export const coatFor = (a, f, move) => { const id = upsOn(a, f, move).find((x) => itemById(x).up.coat); return id ? itemById(id).up.coat : null; };
/** After it hit `foe`: the Fish hook pulls the others in. `kit.stand(f, x, y)`: whether foe `f` may stand there. */
export function afterHit(a, f, move, foe, kit, events) {
  for (const id of upsOn(a, f, move)) {
    const up = itemById(id).up;
    if (!up.pull) continue;
    const px = amount(a.run.items, id);
    let n = 0;
    for (const o of a.foes) {
      const d = Math.hypot(foe.x - o.x, foe.y - o.y);
      if (o === foe || o.leave || o.hidden || o.guardian || d > up.r || d < 26) continue;
      const k = Math.min(px, d - 22) / d, x = o.x + (foe.x - o.x) * k, y = o.y + (foe.y - o.y) * k;
      if (!o.fly && !kit.stand(o, x, y)) continue;
      o.slide = { x0: o.x, y0: o.y, t: 0 };
      o.x = x; o.y = y; n++;
    }
    if (n) events.push({ kind: "up-pull", x: foe.x, y: foe.y, r: up.r, n });
  }
}
/** {id: place} from a save, anything unknown dropped. */
export function cleanUps(v) {
  const out = {};
  if (v && typeof v === "object" && !Array.isArray(v)) for (const id of UP_IDS) if ([0, 1, 2].includes(v[id])) out[id] = v[id];
  return out;
}
