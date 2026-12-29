// What the mini bosses' fights share (prototype "adv_minibosses"; advmini2.js and the advmini-*-fight.js files): a foe's
// row, a move's row, sleeping till someone comes, telling the player something once. No screen code, no imports.

/** advbattle.js HIT_UP: an attack's shape sits this far above the feet. */
export const HIT_UP = 4;
const HIT = 460; // (advfoes.js ROLE_HIT: what an ordinary attack is worth)
/** Health for a foe that should fall to `hits` ordinary attacks. */
export const hpOf = (hits, def) => Math.round(((hits - 0.45) * HIT) / def);
/** A mini boss's row in the foes' table. */
export const local = (id, name, area, o) => ({ name, family: "local", area, role: id, tick: id, hurt: id, beaten: id, rig: id, keep: 0, letters: 26, fresh: true, mini: true, traits: {}, left: null, ground: null, tier: 1, ...o });
export const row = (id, name, element, power, zone, opts) => ({ id, name, element, power, zone, warn: 1, then: null, after: null, foeOnly: true, ...opts });
export const away = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
export const say = (api, text) => api.event({ kind: "say", text });
/** A line that gives a trick away. With the boss hints on (prototype boss_hints: `a.bossHints`) it waits for them: they begin
 * with a question and come to the answer only for whoever is stuck (bosshints-minis.js). `short`: what is said then instead. */
export const answer = (a, api, text, short = "", more = {}) => { if (!a.bossHints) api.event({ kind: "say", text, ...more }); else if (short) say(api, short); };
export const once = (s, k, fn) => { if (!s[k]) { s[k] = true; fn(); } };
/** Has it an attack on the ground that hasn't landed? */
export const pending = (a, f) => a.zones.some((z) => z.foe === f.id && !z.landed);
/** Asleep at its place till someone comes near or hits it, and back there, whole, if they run far off. True: still at rest. */
export function rest({ f, d, api }, s, v, T, tune, wake) {
  if (!s.mode || (s.mode !== "rest" && d > tune.leash)) {
    if (s.mode) { api.teleport(f.home.x, f.home.y); f.hp = f.max; f.act = null; api.hide(false); v.prints = null; }
    s.mode = "rest"; s.hit = false;
  }
  if (s.mode !== "rest") return false;
  v.pose = "rest";
  if (d > tune.wake && !s.hit) return true;
  f.state = "chase"; v.pose = null; f.nextAt = Math.max(f.nextAt, T + 1);
  wake();
  return false;
}
/** Is an attack of the player's on its way? A foe that is always moving pulls up for it: a swing costs a card, and must not be thrown away. */
export const incoming = (a, me) => !!(me && (me.dash || me.under || (me.air && me.air.shot))) || (a.inst.fx || []).some((p) => p.side === "me" && !p.landed && !p.done);
/** It ran the line it had marked: put it at the far end, or as far along as it can stand (`least`: px it must go). */
export function runTo(z, api, least = 20, far = z.len) {
  for (let k = far; k > least; k -= 10) { const x = z.x + z.dx * k, y = z.y + HIT_UP + z.dy * k; if (api.canStand(x, y) && !api.blocked(z.x, z.y, x, y)) { api.moveTo(x, y); return k; } }
  return 0;
}
/** Is (x, y) out of reach of the level's swinging axes? What a fight asks you to walk to must not stand under one. */
export const offAxe = (a) => (x, y) => !((a.inst && a.inst.traps) || []).some((h) => h.kind === "axe" && Math.abs(h.x - x) < (h.reach || 46) + 16 && Math.abs(h.y - y) < 26);
/** Open floor near (x, y), nothing solid between, and `ok` with it if asked, or null. */
export function floorBy(api, x, y, r = 0, ok = null) {
  for (let k = 0; k < 40; k++) { const q = r + 5 * Math.sqrt(k), g = k * 2.4, px = Math.round(x + Math.cos(g) * q), py = Math.round(y + Math.sin(g) * q); if (api.canStand(px, py) && !api.blocked(x, y - 4, px, py - 4) && (!ok || ok(px, py))) return { x: px, y: py }; }
  return null;
}
