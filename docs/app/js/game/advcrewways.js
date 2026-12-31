// What a Muffle walking with you does ON THE WAY and AT A BOSS (prototype muffle_ways; Chris, 2026-12-30: "Muffles should
// have ways of helping outside of just the boss fights"). advcrew.js has who they are and how they fight; this is called by it.
//   Till    after a fight that cost you health: a piece of bread. At a boss, once: knocks its fish or hat to you, else bread.
//   Biel    knocks finds within reach of the sling to you, and points it at the nearest shut chest when you stand still.
//           At a boss: the stone marks the thing to use when somebody is stuck, in place of the hint arrow (`biels`).
//   Siraj   lights more of the dark; hidden things seen by that light stay on the little map. At a boss: one small attack
//           in each half goes wide.
// While a card, the shield or a window is open they do nothing. No screen code here.
// (nothing of the game is imported: advcrew.js is loaded by adventure.js, and a circle stopped the whole game; the engine hands over what is needed in `api`)
import { feature } from "../prototype.js";

export const WAYS_ON = feature("muffle_ways");
export const WAYS = {
  bread: 0.04, breadGap: 60, least: 0.02, calm: 1.3, // of the health; s between two; what a fight must have cost; s after it
  holdS: 0.7, hopS: 0.4,                     // the bread: held out, then over to you
  fetch: [48, 150], fetchGap: 3.5, flyS: 0.3, // Biel's finds: px from you; s between two; the stone's way
  still: 3, chest: 520, aimS: 1.8,           // s stood still; how far a chest is told of, px; how long the sling points
  sees: 340, dark: 1.35, glow: 92,           // Siraj: px hidden things glint; times as far in the dark; its own light, px
  giftS: 12, gift: 34,                       // Till at a boss: s into the fight; how near to you the thing lands, px
  blind: 300,                                // Siraj at a boss: px
};
/** Each boss's small attack: none is part of its trick, and none its big one. */
export const SMALL = new Set(["thorn_lash", "spray_volley", "margin_lines", "fire_cinders", "marid_call", "geode_sprout", "nas_claw", "mumbler_slam", "junk_barrel", "jar_toss", "witness_disc",
  "alicanto_spit", "dokkaebi_stones", "kui_bellow", "dahu_stones", "karkadann_rake", "bluecap_picks", "berberoka_slap", "amphisbaena_spit"]);
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const who = (a, id) => (a.ways && a.crew ? a.crew.find((c) => c.kind === id && !c.winded) : null) || null;
const isBoss = (f) => !!(f && (f.guardian || f.adv));
const GIFTS = new Set(["bait_fish", "magic_hat"]);

export function tick(a, h, events, api) {
  const m = api.me(), now = a.inst.time; if (!a.ways || !m || m.fainted) return;
  const W = (a.crewWays ||= { hp: null, calm: 0, bread: -1e9, fetch: 0, told: new Set(), boss: null });
  for (const x of a.crewFx) if (x.kind === "loaf") { const c = who(a, "till"); if (c) { x.x0 = c.x + c.face * 12; x.y0 = c.y - 18; c.face = m.x < c.x ? -1 : 1; } x.x1 = m.x; x.y1 = m.y - 14; }
  if (W.due && now >= W.due) { // the bread has reached you
    W.due = 0; const was = m.hp; m.hp = Math.min(m.max, m.hp + m.max * WAYS.bread);
    events.push({ kind: "crew-bread", who: "till", amount: Math.max(1, Math.round(m.hp - was)), x: m.x, y: m.y });
  }
  const f = a.engaged == null ? null : a.foes.find((x) => x.id === a.engaged), fights = !!f && !f.leave && !f.hidden && f.state !== "wander";
  if (api.shielded() || api.focused()) return;
  if (fights) { if (W.hp == null) W.hp = m.hp / m.max; W.calm = 0; atBoss(a, W, f, m, now, events); }
  else {
    W.calm += h;
    if (W.hp != null && W.calm > WAYS.calm) { if (W.hp - m.hp / m.max > WAYS.least && !bread(a, W, m, now)) return; W.hp = null; }
    if (W.calm > 0.8 && !a.zones.some((z) => !z.landed && !z.vs)) biel(a, W, m, now, api);
  }
  const s = who(a, "siraj"); // (what its light has once shown stays on the little map)
  if (s) for (const t of a.things) if (!t.lit && hiddenThing(t) && dist(t, s) < WAYS.sees) t.lit = true;
}
/** The things a lantern shows (advcrew.js glints asks the same). */
const hiddenThing = (t) => (t.kind === "crew_buried" && !t.ready) || (t.kind === "cloaked" && !t.found && !t.open) || (t.secret && !t.open && !t.hidden && !t.of);
function bread(a, W, m, now, gift = false) {
  const c = who(a, "till"); if (!c) return true; // (no Till: nothing to wait for)
  if (!gift && now - W.bread < WAYS.breadGap) return true;
  if (c.state !== "follow" || c.hop || dist(c, m) > 200) return false;
  if (!gift) W.bread = now;
  W.due = now + WAYS.holdS + WAYS.hopS; c.nextAt = Math.max(c.nextAt, W.due);
  a.crewFx.push({ kind: "loaf", x0: c.x, y0: c.y - 18, x1: m.x, y1: m.y - 14, held: WAYS.holdS / (WAYS.holdS + WAYS.hopS), at: now, until: W.due });
  return true;
}
function biel(a, W, m, now, api) {
  const c = who(a, "biel"); if (!c || c.state !== "follow" || c.hop) return;
  for (const d of a.drops) if (d.byBiel && now >= d.byBiel) { d.byBiel = 0; d.fetch = true; }
  if (now > W.fetch) {
    const d = a.drops.filter((o) => !o.fly && !o.fetch && !o.gone && !o.byBiel && o.t > 0.4 && o.item !== "skipping_stone").map((o) => [dist(o, m), o]).filter(([r]) => r > WAYS.fetch[0] && r < WAYS.fetch[1]).sort((p, q) => p[0] - q[0])[0];
    if (d) { W.fetch = now + WAYS.fetchGap; d[1].byBiel = now + WAYS.flyS; stone(a, c, d[1], now, WAYS.flyS); return; }
  }
  if (a.stillFor < WAYS.still) W.aimed = false; // (one chest each time you stand still)
  if (a.stillFor > WAYS.still && !W.aimed) {
    const t = a.things.filter((o) => api.chest(o) && !o.open && !o.hidden && !o.of && !W.told.has(o.id)).map((o) => [dist(o, m), o]).filter(([r]) => r > 60 && r < WAYS.chest).sort((p, q) => p[0] - q[0])[0];
    if (t) { W.aimed = true; W.told.add(t[1].id); c.gait.look = c.face = t[1].x < c.x ? -1 : 1; a.crewFx.push({ kind: "aim", x0: c.x, y0: c.y - 20, x1: t[1].x, y1: t[1].y - 8, at: now, until: now + WAYS.aimS }); }
  }
}
function stone(a, c, to, now, s) { c.gait.look = c.face = to.x < c.x ? -1 : 1; a.crewFx.push({ kind: "stone", x0: c.x + c.face * 8, y0: c.y - 18, x1: to.x, y1: to.y - 4, at: now, until: now + s }); }
function atBoss(a, W, f, m, now) {
  if (!isBoss(f)) return;
  if (!W.boss || W.boss.foe !== f.id) W.boss = { foe: f.id, at: now, gift: false, half: [false, false] };
  const B = W.boss, c = a.crew.find((o) => o.kind === "till"); if (B.gift || !c || c.hop) return; // (in the middle of a blow or winded too: the hat lies there only a moment, just after the grab that catches a Muffle)
  const own = a.things.filter((t) => GIFTS.has(t.kind) && t.of === f.id && !t.fed && !t.gone), t = own.filter((o) => dist(o, m) > 64).sort((p, q) => dist(p, m) - dist(q, m))[0];
  if (t) { // knocked over to you, where you can stand on it
    const n = dist(t, m), x = m.x + ((t.x - m.x) / n) * WAYS.gift, y = m.y + ((t.y - m.y) / n) * WAYS.gift; if (!a.crewApi.stand(x, y)) return;
    B.gift = true; a.crewFx.push({ kind: "knock", what: t.kind, x0: t.x, y0: t.y, x1: x, y1: y, at: now, until: now + 0.45 }); c.face = t.x < c.x ? -1 : 1; t.x = x; t.y = y; return;
  }
  if (!own.length && !["berberoka", "dokkaebi"].includes(f.kind) && now - B.at > WAYS.giftS && m.hp < m.max * 0.85) B.gift = bread(a, W, m, now, true);
}
/** A boss begins an attack: does Siraj's light make it miss? Once in each half, small ones only. */
export function blinds(a, f, move) {
  if (!a.ways || !isBoss(f) || f.dazed || !SMALL.has(move)) return false;
  const c = who(a, "siraj"), B = a.crewWays && a.crewWays.boss; if (!c || !B || B.foe !== f.id || dist(c, f) > WAYS.blind) return false;
  const half = f.hp < f.max / 2 ? 1 : 0; if (B.half[half]) return false;
  B.half[half] = true; c.face = f.x < c.x ? -1 : 1;
  a.crewFx.push({ kind: "flash", x: c.x + c.face * 11, y: c.y - 14, r: 60, at: a.inst.time, until: a.inst.time + 0.5 });
  a.fired.push({ kind: "dazzled", foe: f.id, x: f.x, y: f.y, crew: "siraj" });
  return true;
}
/** Biel marks the thing in place of the hint arrow, when that comes back for somebody who is stuck (bosshints-arrow.js has the times). */
export function biels(a, hint) {
  const c = hint && hint.point && hint.again ? who(a, "biel") : null; if (!c) return;
  hint.by = { x0: c.x + c.face * 8, y0: c.y - 18, x1: hint.point.x, y1: hint.point.y - 10 }; hint.point = null; if (a.crewWays) a.crewWays.marked = a.inst.time;
}
/** Where one of them stands in the picture (advcrew-draw.js), in whole pixels: its light trembles no more than it does. */
const shownAt = (c) => { const d = c.gait && c.gait.drawn; return d && Math.abs(d.x - c.x) < 3 && Math.abs(d.y - c.y) < 3 ? d : { x: Math.round(c.x), y: Math.round(c.y) }; };
/** What the picture adds: Siraj's light in the dark. */
export function viewWays(a, v) { const c = who(a, "siraj"), d = c && v.adv.hazard && v.adv.hazard.dark; if (d) v.adv.hazard.dark = { ...d, see: d.see * WAYS.dark, lights: [...(d.lights || []), { get x() { return shownAt(c).x; }, get y() { return shownAt(c).y - 14; }, r: WAYS.glow }] }; }
/** ...and at night (livebattle-ui.js lights): [[x, y, r, strength, , colour]]. */
export const nightLight = (a, share) => { const c = who(a, "siraj"); return c ? [[shownAt(c).x, shownAt(c).y - 18, WAYS.glow + 28, 0.8 * share, undefined, [255, 226, 160]]] : []; };
