// Another mini boss (prototype "adv_minibosses"; the owner, 2026-12-23: "Yes, build all of those mini bosses"), as the
// Alicanto in advminiboss.js, which takes these tables in: optional, off the way, a sign first, one trick from its own old
// story, one key. No screen code, and nothing imported from the battle or the foes' tables.
//
// THE DOKKAEBI, at Willow falls (Korea). A night trickster that challenges travellers to wrestle for the right to pass, and
// can't be beaten unless "their right side is exploited" (Encyclopedia of Korean Folk Culture, National Folk Museum of
// Korea, by way of en.wikipedia.org/wiki/Dokkaebi; its hat of hiding and its club from the same museum's Folk Literature).
//   The trick: GET ROUND TO ITS RIGHT, the bandaged side. From anywhere else it only laughs. It turns to guard that side,
//   but slowly, and not while its club is stuck in the ground. Hurt enough, it puts on its hat: only its prints show, one
//   deep, one light. They come for you; hop out of its arms, and it falls over its own bad leg.
//   In our world: its matches used to settle quarrels, and the loser bought the jelly. It has forgotten when one is over.

export const NAMES_MINI2 = { dokkaebi: "Dokkaebi" };
/** Every number that may still move. `hits`: ordinary attacks to fall, at full worth. */
export const DOKKAEBI = {
  hits: 6, strong: 0.5, weak: 1.35,                  // what a hit counts for: from its good side, its front or behind; from its right, or while it is down
  turnS: 1.5, turnFor: 0.45, stuckS: 1.3, downS: 3,     // how long you may stand at its right before it turns; the turn; its club stuck; fallen over
  wake: 92, leash: 400, hat: 0.6, hatEvery: 13, hatS: 4, hatWalk: 1.25, // the share of its health the hat comes out at; how often; how long at most; its walk under it
};
const HIT = 460, UP = 4; // (advfoes.js ROLE_HIT; advbattle.js HIT_UP: a shape sits this far above the feet)
const hpOf = (hits, def) => Math.round(((hits - 0.45) * HIT) / def);
const local = (id, area, o) => ({ name: NAMES_MINI2[id], family: "local", area, role: id, tick: id, hurt: id, beaten: id, rig: id, keep: 0, letters: 26, fresh: true, mini: true, traits: {}, left: null, ground: null, tier: 1, ...o });
export const MINI2_FOES = {
  dokkaebi: local("dokkaebi", "willow", { element: "grove", size: 64, hp: hpOf(DOKKAEBI.hits, 18), atk: 22, def: 18, spd: 18, speed: 0.62, reach: 60, every: 1.7, band: "close", hits: DOKKAEBI.hits, tall: 64,
    moves: ["dokkaebi_slam", "dokkaebi_rush", "dokkaebi_stones", "dokkaebi_grab"], look: { fill: "#239063", hi: "#ae2334" } }),
};
/** `sign`: what lies on the way to it, every `step` px, `looks` pictures. */
export const MINIBOSSES2 = {
  dokkaebi: { id: "dokkaebi", area: "willow", drops: "odd_hat", sign: { kind: "jelly_bowl", step: 74, looks: 3 } },
};
export const KEYS2 = {
  odd_hat: { name: "Odd hat", from: "dokkaebi", got: "An odd old hat! Put it on, and you can see who else is hiding.", look: "#9babb2" },
};

const row = (id, name, element, power, zone, opts) => ({ id, name, element, power, zone, warn: 1, then: null, after: null, foeOnly: true, ...opts });
export const MINI2_MOVES = [
  row("dokkaebi_slam", "Club Slam", "grove", 34, { kind: "circle", r: 24, at: "front" }, { warn: 0.85, after: "dokkaebi_slam", text: "It swings its club down in front of it, and the club sticks. Hop over it, then get round to its right." }),
  row("dokkaebi_rush", "Bull Rush", "grove", 30, { kind: "line", w: 24, len: 116 }, { warn: 0.8, push: 44, after: "dokkaebi_rush", text: "It lowers its head and comes to throw you. Jump it or step off the line." }),
  row("dokkaebi_stones", "Stone Call", "stone", 26, { kind: "circles", n: 5, r: 16 }, { warn: 1.05, text: "It knocks on the ground, and stones jump up. Move off the marks." }),
  row("dokkaebi_grab", "Unseen Throw", "grove", 36, { kind: "circle", r: 27, at: "self" }, { warn: 0.7, push: 60, after: "dokkaebi_grab", text: "Its prints reach you and it grabs. Get out of the ring, or hop, and it falls over." }),
];

const mem = (f) => f.adv || (f.adv = {});
const away = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const say = (api, text) => api.event({ kind: "say", text });
const once = (s, k, fn) => { if (!s[k]) { s[k] = true; fn(); } };
const pending = (a, f) => a.zones.some((z) => z.foe === f.id && !z.landed);
/** Asleep at its place till someone comes near or hits it, and back there, whole, if they run far off. True: still at rest. */
function rest({ f, d, api }, s, v, T, tune, wake) {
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

export const MINI2_ROLES = {
  dokkaebi: { think(ctx) {
    const { f, me, d, api } = ctx, s = mem(f);
    if (!api.canAttack()) { if (d > 40) api.follow({ x: me.x, y: me.y }, 1); return; }
    s.n = (s.n || 0) + 1;
    if (s.n % 4 === 0) api.attack("dokkaebi_stones");
    else if (d < 58) api.attack("dokkaebi_slam");
    else if (d < 135) api.attack("dokkaebi_rush");
    else { s.n--; api.follow({ x: me.x, y: me.y }, 1.15); }
  } },
};
export const MINI2_AFTER = {
  dokkaebi_slam: { landed({ f, api }) { mem(f).stuck = api.time + DOKKAEBI.stuckS; f.nextAt = Math.max(f.nextAt, api.time + DOKKAEBI.stuckS + 0.3); } },
  /** It ran the line: it is at the far end now, its back to you. */
  dokkaebi_rush: { landed({ z, api }) {
    for (let k = z.len; k > 20; k -= 10) { const x = z.x + z.dx * k, y = z.y + UP + z.dy * k; if (api.canStand(x, y) && !api.blocked(z.x, z.y, x, y)) { api.moveTo(x, y); return; } }
  } },
  dokkaebi_grab: { landed({ f, z, api }) { const s = mem(f); api.hide(false); s.grab = z; s.at = api.time; } },
};
export const MINI2_TICK = {
  dokkaebi(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f), v = f.show || (f.show = { rig: "dokkaebi", side: -1, gone: [] }), T = api.time;
    v.side = s.side || (s.side = -1); v.now = T; v.laugh = T < (s.laughs || 0);
    if (rest(ctx, s, v, T, DOKKAEBI, () => { s.mode = "match"; s.hatAt = T - DOKKAEBI.hatEvery + 3; say(api, "It looks you over and slaps its belly. It wants to wrestle!"); })) return true;
    if (s.mode === "hat") { // unseen: its prints come for you
      const last = s.last || (s.last = { x: f.x, y: f.y, n: 0 });
      if (away(f, last) > 11) { const n = last.n + 1; (v.prints || (v.prints = [])).push({ x: f.x + (n % 2 ? 4 : -4), y: f.y, limp: n % 2 === 0, at: T }); if (v.prints.length > 24) v.prints.shift(); s.last = { x: f.x, y: f.y, n }; }
      if ((d < 20 && T > s.at + 1) || T > s.at + DOKKAEBI.hatS) { f.act = null; f.nextAt = T; api.attack("dokkaebi_grab"); if (f.act) { s.mode = "grab"; s.grab = null; } }
      else api.follow({ x: me.x, y: me.y }, DOKKAEBI.hatWalk);
      return true;
    }
    if (s.mode === "grab") {
      if (!s.grab) return false; // (its arms are closing: the move runs)
      v.pose = "grab"; v.t = 1;
      if (T < s.at + 0.25) return true;
      v.pose = null; f.act = null;
      v.prints = null; s.last = null; s.hatAt = T;
      if (s.grab.hit) { s.mode = "match"; f.nextAt = T + 1.1; }
      else { s.mode = "down"; v.pose = "down"; s.at = T; once(s, "fell", () => say(api, "It hugged the air and fell over its bad leg. Now!")); }
      s.grab = null;
      return s.mode === "down";
    }
    if (s.mode === "down") { v.pose = "down"; if (T < s.at + DOKKAEBI.downS) return true; v.pose = null; s.mode = "match"; f.nextAt = T + 0.7; }
    // guarding its right: stand there too long and it turns round
    if (s.turn) { v.pose = "turn"; v.t = (T - s.turn) / DOKKAEBI.turnFor; if (v.t < 1) { if (v.t > 0.5) v.side = -s.side; return true; } s.side = -s.side; v.side = s.side; s.turn = 0; s.since = 0; v.pose = null; }
    if (f.act || T < (s.stuck || 0)) { v.pose = f.act ? null : "slam"; v.t = 1; s.since = 0; return !f.act; }
    v.pose = null;
    if ((me.x - f.x) * s.side > 8 && d < 120) { if (!s.since) s.since = T; else if (T - s.since > DOKKAEBI.turnS) { s.turn = T; return true; } } else s.since = 0;
    if (f.hp < f.max * DOKKAEBI.hat && T - s.hatAt > DOKKAEBI.hatEvery && !pending(a, f)) {
      s.mode = "hat"; s.at = T; s.last = null; v.prints = []; api.hide(true); api.event({ kind: "mini-dark", x: f.x, y: f.y });
      once(s, "hatted", () => say(api, "It put on its hat and it's gone! Watch for its footprints."));
      return true;
    }
    return false;
  },
};
export const MINI2_HURT = {
  /** Only its right side gives (`from`: where the blow came from). */
  dokkaebi(ctx) {
    const { f, from, api } = ctx, s = mem(f);
    s.hit = true;
    if (ctx.burn) return;
    const weak = s.mode === "down" || (!!from && (from.x - f.x) * (s.side || -1) > 5);
    ctx.dmg *= weak ? DOKKAEBI.weak : DOKKAEBI.strong;
    s.laughs = weak ? 0 : api.time + 0.9;
    if (!weak && s.mode !== "rest") once(s, "laughed", () => say(api, "It only laughs. Get round to its bandaged side!"));
  },
};
