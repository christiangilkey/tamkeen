// Adventure statuses on foes (prototype "adv_status"; the owner, 2026-12-13: "also add stun effect", and Confused:
// "Both"). Pure: no screen, no clock of its own. The stun itself is the engine's old one (a foe's `dizzy` seconds,
// guardians half as long, drawn with the gold stars); this file keeps the muddled foe's choices.
//   Jumbled letters: a muddled foe, for its seconds, either wanders (it attacks nothing) or goes for the nearest other
//   foe with its plain hit, which lands on foes and never on the player. Half the time each (the owner: "Both").
//   A guardian or the Word Collector is muddled 1 s at most.

/** A guardian (and the Word Collector) shrugs a muddle off after this. */
export const CONFUSE_BOSS_S = 1;
/** How close a muddled foe must be to the foe it goes for to hit it (a rooted one only hits one already this near). */
export const CONFUSE_HIT = 34;
/** How far a muddled foe looks for another foe to go for. */
export const CONFUSE_REACH = 260;

/** A foe muddled for `s` seconds from `now` (rand: one draw, for wander or attack). A muddle that already lasts
 * longer is kept as it is (no draw). */
export function confuse(f, s, rand = Math.random, now = 0) {
  const until = now + (f.guardian ? Math.min(CONFUSE_BOSS_S, s) : s);
  if (f.confused && f.confused.until >= until) return f.confused;
  return { until, mode: rand() < 0.5 ? "wander" : "attack", to: null, at: 0 };
}
/** Whether foe `f` is muddled at `now`. */
export const confusedNow = (f, now) => !!(f && f.confused && now < f.confused.until);

/** The foe a muddled foe goes for: the nearest other one still in the fight (not leaving, not hidden), within reach. */
export function confusedTarget(f, foes, reach = CONFUSE_REACH) {
  let best = null, bd = reach;
  for (const o of foes || []) {
    if (o === f || o.leave || o.hidden) continue;
    const d = Math.hypot(o.x - f.x, o.y - f.y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

/** Where a muddled foe stumbles to next: a short way off in any direction, inside the area (two draws). */
export function wanderPoint(f, rand = Math.random, w = 1e4, h = 1e4) {
  const ang = rand() * Math.PI * 2, r = 24 + rand() * 40;
  return { x: Math.max(16, Math.min(w - 16, f.x + Math.cos(ang) * r)), y: Math.max(16, Math.min(h - 16, f.y + Math.sin(ang) * r)) };
}
