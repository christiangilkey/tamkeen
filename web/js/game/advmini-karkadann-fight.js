// THE KARKADANN, a mini boss at Ember springs (prototype "adv_minibosses"; Persia, and from there the Arabic bestiaries): a
// one-horned beast built like a buffalo, black and scaly, that lets nothing else graze where it lives
// (en.wikipedia.org/wiki/Karkadann). No screen code; how it plugs in: advminiboss.js MORE.
//
//   The trick: LET IT RUN INTO STONE. Its hide turns blows. It charges long and straight; stand with one of the old
//   standing stones behind you and step aside, and the horn sticks fast. Until it pulls free its back is soft.
//   In our world: it kept the springs' grass for whoever asked. It has forgotten that anyone may ask.
import { HIT_UP, hpOf, local, once, rest, row, runTo, say } from "./advmini-kit.js";

export const KARKADANN = {
  hits: 6.5, hide: 0.5, soft: 1.4,       // ordinary attacks to fall; what one counts for on its hide, and while the horn is stuck
  stuckS: 4.4, wallS: 2.6, reach: 22,    // how long it is stuck in a standing stone, and in anything else that stops it; how near its line must pass a stone (px)
  bears: 2,                              // times a stone holds before it breaks
  near: 58, wake: 100, leash: 460,       // closer than this it stamps and rakes, further off it charges
};
const mem = (f) => f.adv || (f.adv = {});

export default {
  id: "karkadann",
  names: { karkadann: "Karkadann" },
  foes: { karkadann: local("karkadann", "Karkadann", "ember", { element: "ember", size: 64, hp: hpOf(KARKADANN.hits, 20), atk: 23, def: 20, spd: 18, speed: 0.6, reach: 230, every: 1.6, band: "medium", hits: KARKADANN.hits, tall: 58,
    moves: ["karkadann_charge", "karkadann_stamp", "karkadann_rake"], look: { fill: "#3e3546", hi: "#f57d4a" } }) },
  bosses: { karkadann: { id: "karkadann", area: "ember", drops: "broken_horn", sign: { kind: "scored_rock", step: 70, looks: 1 }, props: { kind: "horn_stone", n: 4, r: 84, more: { hits: 0 } } } },
  keys: { broken_horn: { name: "Broken horn", from: "karkadann", got: "The tip of a great horn! They say it makes bad water clean.", look: "#fbb954" } },
  moves: [
    row("karkadann_charge", "Horn Charge", "ember", 36, { kind: "line", w: 26, len: 240 }, { warn: 1, push: 50, after: "karkadann_charge", text: "It lowers its horn and charges, long and straight. Step aside with a standing stone behind you." }),
    row("karkadann_stamp", "Stamp", "stone", 30, { kind: "circle", r: 32, at: "self" }, { warn: 0.8, push: 30, text: "It rears and comes down hard. Step back, or hop." }),
    row("karkadann_rake", "Ground Rake", "ember", 28, { kind: "cone", deg: 76, r: 86 }, { warn: 0.95, text: "It drags its horn and throws up hot stones in front of it. Get round to its side." }),
  ],
  roles: { karkadann: { think(ctx) {
    const { f, me, d, api } = ctx, s = mem(f);
    if (!api.canAttack()) { if (d < 80) api.backOff(0.7); return; } // (it makes room for its run)
    s.n = (s.n || 0) + 1;
    if (d < KARKADANN.near && s.n % 3) { api.attack(s.n % 2 ? "karkadann_stamp" : "karkadann_rake"); return; }
    if (d > 210) { s.n--; api.follow({ x: me.x, y: me.y }, 1.1); return; }
    api.attack("karkadann_charge");
  } } },
  after: { karkadann_charge: { landed({ a, f, z, api }) {
    const s = mem(f), T = api.time; let hit = null, far = z.len;
    for (const t of a.things) if (t.kind === "horn_stone" && t.of === f.id && t.hits < KARKADANN.bears) {
      const dx = t.x - z.x, dy = t.y - HIT_UP - z.y, along = dx * z.dx + dy * z.dy, across = Math.abs(dx * z.dy - dy * z.dx);
      if (along > 18 && along < far && across < KARKADANN.reach) { far = along; hit = t; }
    }
    const went = runTo(z, api, 10, hit ? Math.max(12, far - 24) : z.len);
    if (hit) { hit.hits++; s.stone = hit.id; s.mode = "stuck"; s.until = T + KARKADANN.stuckS; f.act = null; once(s, "told", () => say(api, "Its horn is stuck fast, and its back is soft. Now!")); }
    else if (went < z.len - 40) { s.mode = "stuck"; s.stone = null; s.until = T + KARKADANN.wallS; f.act = null; }
    else if (f.hp < f.max * 0.5 && !s.again) { s.again = true; f.nextAt = T + 0.35; } // (half beaten: it turns and comes straight back, once)
    else { s.again = false; f.nextAt = Math.max(f.nextAt, T + 1.2); }
  } } },
  tick: { karkadann(ctx) {
    const { f, me, api } = ctx, s = mem(f), v = f.show || (f.show = { rig: "karkadann", gone: [] }), T = api.time;
    v.now = T;
    if (rest(ctx, s, v, T, KARKADANN, () => { s.mode = "up"; say(api, "Its hide turns every blow. Put a standing stone behind you, and step aside!"); })) return true;
    if (s.mode === "stuck") { v.pose = "stuck"; v.soft = true; v.free = Math.max(0, s.until - T); if (T < s.until) return true; s.mode = "up"; v.pose = null; f.nextAt = T + 1.1; api.backOff(1); }
    v.soft = false;
    if (Math.abs(me.x - f.x) > 6 && !f.act) f.face = me.x < f.x ? -1 : 1;
    return false;
  } },
  hurt: { karkadann(ctx) { const s = mem(ctx.f); s.hit = true; if (!ctx.burn) ctx.dmg *= s.mode === "stuck" ? KARKADANN.soft : KARKADANN.hide; } },
};
