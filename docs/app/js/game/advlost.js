// Who waits in a hidden place (prototype hidden_foes; Chris, 2026-12-30, of the Lost Steps: "I will walk around the secret stage
// for a while, and I haven't had a single enemy attack me."). The clock stands still there, so nothing ever comes in after
// them: a fixed number, met once. The Quiet Market stays peaceful and says so.
//
//   place(a, seed, api)   as the area is made: the Lost Steps' groups at their best finds, two that come at the player, and the
//                         prize, unseen. `api`: {spawn(kind, at, elite), spotAt(near, {min, type}), me}
//   tick(a, events)       says where one is; and, the last one beaten, that it is quiet again, and shows the prize
//   view(a)               {left, total} for the line at the foot, or null
// No page here.
import { ELITE_IDS, FOES } from "./advfoes.js";
const rng32 = (seed) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

export const LOST = {
  steps: { total: 9, kinds: ["thornhog", "lampshell", "tide_jelly", "inkling", "page_wisp", "hush_moth"], elite: "thornhog", comers: 2, groups: [3, 2, 2], apart: 110, first: 4 },
};
/** The Quiet Market: nobody fights there, so nobody guards a cage there either (advcrew.js). */
export const PEACEFUL = new Set(["market"]);
/** The best find first. */
const WORTH = ["big", "shrine", "cart", "cloaked", "satchel"];
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

export function place(a, seed, api) {
  const L = Object.hasOwn(LOST, a.area) ? LOST[a.area] : null;
  if (!L) { if (PEACEFUL.has(a.area)) a.lost = { quiet: true, told: false, total: 0, done: true }; return; }
  const own = a.rand, m = api.me();
  a.rand = rng32(Math.imul((seed ^ 0x105757) >>> 0, 2654435761) >>> 0); // (its own draws: nothing else of the area moves)
  for (let k = 0; k < 4; k++) a.rand();
  try {
    let room = L.total - a.foes.length; // (a caged Muffle's guards count among them)
    const kind = () => L.kinds[Math.floor(a.rand() * L.kinds.length)];
    const add = (k, at, elite = null) => { const f = room > 0 && at ? api.spawn(k, at, elite) : null; if (f) room--; return f; };
    // two that come at once: far enough to be seen coming
    for (let i = 0; i < L.comers; i++) {
      const k = i ? kind() : L.elite, ang = a.rand() * Math.PI * 2;
      let at = null;
      for (let n = 0; n < 12 && !at; n++) { const p = api.spotAt({ x: m.x + Math.cos(ang + n * 0.55) * 230, y: m.y + Math.sin(ang + n * 0.55) * 230 }, { type: FOES[k].element }); if (p && dist(p, m) > 170 && dist(p, m) < 330) at = p; }
      const f = add(k, at || api.spotAt(null, { min: 180, type: FOES[k].element }));
      if (f) { f.state = "chase"; f.nextAt = L.first + i * 1.2; f.comes = true; }
    }
    // the groups, at the best finds that lie apart from each other and from where one comes in
    const finds = a.things.filter((t) => WORTH.includes(t.kind) && !t.hidden && dist(t, m) > 120).sort((p, q) => WORTH.indexOf(p.kind) - WORTH.indexOf(q.kind) || dist(q, m) - dist(p, m));
    const at = [];
    for (const t of finds) if (at.length < L.groups.length && at.every((o) => dist(o, t) > L.apart)) at.push(t);
    const round = (t, k) => { const ang = a.rand() * Math.PI * 2, d = 30 + a.rand() * 26; return api.spotAt({ x: t.x + Math.cos(ang) * d, y: t.y + Math.sin(ang) * d }, { type: FOES[k].element }); };
    at.forEach((t, g) => { for (let i = 0; i < L.groups[g]; i++) { const k = !g && !i ? L.elite : kind(); add(k, round(t, k), !g && !i ? ELITE_IDS[Math.floor(a.rand() * ELITE_IDS.length)] : null); } });
    for (let n = 0; n < 20 && room > 0; n++) { const k = kind(); add(k, at.length ? round(at[n % at.length], k) : api.spotAt(null, { min: 200, type: FOES[k].element })); }
    const best = at[0] || m, spot = api.spotAt({ x: best.x + 30, y: best.y + 26 }) || best;
    const prize = { id: ++a.seq, kind: "big", x: spot.x, y: spot.y, open: false, hidden: true, free: true, prize: true };
    a.things.push(prize);
    a.lost = { quiet: false, told: false, total: a.foes.length, done: false, prize: prize.id };
  } finally { a.rand = own; }
}

/** Those still standing. */
const left = (a) => a.foes.reduce((n, f) => n + (f.leave || f.hp <= 0 ? 0 : 1), 0);

export function tick(a, events) {
  const L = a.lost;
  if (!L || a.over) return;
  if (L.quiet) { if (!L.told && a.inst.time > 0.8) { L.told = true; events.push({ kind: "quiet-place" }); } return; }
  if (L.done || left(a)) return;
  L.done = true;
  const t = a.things.find((x) => x.id === L.prize), m = a.inst.mine[a.inst.me];
  if (t) {
    const s = m && a.ground.safeSpotNear ? a.ground.safeSpotNear(a.map, m.x + 34, m.y + 6, { type: "grove", species: null }, { from: { x: m.x, y: m.y } }) : null; // (beside the one who won it)
    if (s && dist(s, m) < 120 && a.things.every((o) => o === t || o.hidden || dist(o, s) > 30)) { t.x = s.x; t.y = s.y; }
    t.hidden = false;
  }
  events.push({ kind: "place-quiet", thing: t ? t.id : null, x: t ? t.x : 0, y: t ? t.y : 0 });
}

export const view = (a) => (a.lost ? { left: a.lost.quiet || a.lost.done ? 0 : left(a), total: a.lost.total, quiet: a.lost.quiet } : null);
