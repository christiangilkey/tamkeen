// THE KARKADANN, a mini boss at Ember springs (prototype "adv_minibosses"; Persia, and from there the Arabic bestiaries): a
// one-horned beast built like a buffalo, black and scaly, that lets nothing else graze where it lives
// (en.wikipedia.org/wiki/Karkadann). No screen code; how it plugs in: advminiboss.js MORE.
//
//   The trick: BRING THE STONES DOWN ON IT. Its hide turns blows. It charges long and straight; stand with one of the old
//   standing stones behind you and step aside, and it breaks the stone, whose top comes down on its back and takes a piece
//   of its health. Nothing sticks and it never stands stunned: the falling stone is the blow. Its first charge it runs into
//   one by itself. Half beaten, it turns and comes straight back, so think of the next stone as you step from the last.
//   In our world: it kept the springs' grass for whoever asked. It has forgotten that anyone may ask.
import { HIT_UP, answer, away, hpOf, local, rest, row, runTo } from "./advmini-kit.js";

export const KARKADANN = {
  hits: 10, hide: 0.5,                    // ordinary attacks to fall, at full worth; what one counts for on its hide
  stone: 0.2, first: 0.1, reach: 22,    // what a stone coming down on it takes, a share of its health; the one it breaks by itself; how near its line must pass a stone (px)
  shakeS: 0.9, bumpS: 0.7,               // it shakes the stone off; it has run into something else
  near: 58, wake: 100, leash: 460,       // closer than this it stamps and rakes, further off it charges
};
const mem = (f) => f.adv || (f.adv = {});
const stones = (a, f) => a.things.filter((t) => t.kind === "horn_stone" && t.of === f.id && t.hits < 2);
/** How far round from the line `z` a stone lies. */
const turn = (z, t) => { const g = Math.atan2(t.y - HIT_UP - z.y, t.x - z.x) - Math.atan2(z.dy, z.dx); return Math.abs(Math.atan2(Math.sin(g), Math.cos(g))); };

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
    if (d > 210 || api.blocked(f.x, f.y - HIT_UP, me.x, me.y - HIT_UP)) { s.n--; api.follow({ x: me.x, y: me.y }, 1.1); return; } // (never at a rock between you: it comes round it first)
    api.attack("karkadann_charge");
    if (s.shown) return;
    s.shown = true; // (the first: at the stone nearest your side of it, to show what happens)
    const z = ctx.a.zones.filter((q) => q.foe === f.id && q.move === "karkadann_charge" && !q.landed).pop(), to = z && stones(ctx.a, f).filter((t) => away(t, f) > 40).sort((p, q) => turn(z, p) - turn(z, q))[0];
    if (to) { const u = Math.hypot(to.x - z.x, to.y - HIT_UP - z.y) || 1; z.dx = (to.x - z.x) / u; z.dy = (to.y - HIT_UP - z.y) / u; z.len = u + 14; s.lead = to.id; f.face = z.dx < 0 ? -1 : 1; }
  } } },
  after: { karkadann_charge: { landed({ a, f, z, api }) {
    const s = mem(f), T = api.time; let hit = null, far = z.len;
    for (const t of stones(a, f)) {
      const dx = t.x - z.x, dy = t.y - HIT_UP - z.y, along = dx * z.dx + dy * z.dy, across = Math.abs(dx * z.dy - dy * z.dx);
      if (along > 18 && along < far && across < KARKADANN.reach) { far = along; hit = t; }
    }
    const went = runTo(z, api, 10, hit ? Math.max(12, far - 24) : z.len);
    if (hit) {
      hit.hits = 2; hit.fell = { at: T, x: f.x, y: f.y }; const lead = s.lead === hit.id; s.lead = null;
      s.mode = "shake"; s.until = T + KARKADANN.shakeS; s.stone = hit.id; s.stones = (s.stones || 0) + 1; f.act = null;
      api.pass(f, f.max * (lead ? KARKADANN.first : KARKADANN.stone));
      return;
    }
    if (went < z.len - 40) { s.mode = "shake"; s.until = T + KARKADANN.bumpS; s.stone = null; f.act = null; }
    if (f.hp < f.max * 0.5 && !s.again) { s.again = true; f.nextAt = T + 0.35; } // (half beaten: it turns and comes straight back)
    else { s.again = false; f.nextAt = Math.max(f.nextAt, T + 1); }
  } } },
  tick: { karkadann(ctx) {
    const { f, me, api } = ctx, s = mem(f), v = f.show || (f.show = { rig: "karkadann", gone: [] }), T = api.time;
    v.now = T; v.up = !!s.mode && s.mode !== "rest";
    if (rest(ctx, s, v, T, KARKADANN, () => { s.mode = "up"; answer(ctx.a, api, "Bring the standing stones down on it: let it charge into them!"); })) return true;
    if (s.mode === "shake") { v.pose = "shake"; if (T < s.until) return true; s.mode = "up"; v.pose = null; if (f.hp < f.max * 0.5 && s.stone) f.nextAt = T; else f.nextAt = Math.max(f.nextAt, T + 0.6); }
    if (Math.abs(me.x - f.x) > 6 && !f.act) f.face = me.x < f.x ? -1 : 1;
    return false;
  } },
  hurt: { karkadann(ctx) { const s = mem(ctx.f); s.hit = true; if (!ctx.burn) ctx.dmg *= KARKADANN.hide; } },
};
