// THE BERBEROKA, a mini boss at Mistmere (prototype "adv_minibosses"; the Philippines, Apayao): a swamp ogre that sucks a
// pool dry so the fish lie there for the taking, waits for whoever comes to gather them, and lets all the water go
// (en.wikipedia.org/wiki/Berberoka). No screen code; how it plugs in: advminiboss.js MORE.
//
//   The trick: USE ITS BREATH. While it drinks you are drawn in, and it stands swollen and slow with its mouth full: go in
//   and hit it. Then get off the pool's bed, for it all comes out again. The more you hit it while it drinks, the less.
//   In our world: it emptied pools and filled them again by the season's name. The name is gone, so it does both at once.
import { hpOf, incoming, local, once, rest, row, say } from "./advmini-kit.js";

export const BERBEROKA = {
  hits: 6, shut: 0.5, full: 1.35, empty: 0.8, // ordinary attacks to fall; what one counts for on its mud, while it drinks, and just after it has poured
  drinkS: 4.4, quickS: 3.6, pull: 22,          // how long it drinks (below half its health); how fast it draws you in (px a second: a slow creature walks at 57)
  flood: 92, less: 20, least: 40,              // how far the flood reaches; how much less for each hit; never less than
  emptyS: 1.4, bouts: 1, wake: 104, leash: 340,
};
const mem = (f) => f.adv || (f.adv = {});

export default {
  id: "berberoka",
  names: { berberoka: "Berberoka" },
  foes: { berberoka: local("berberoka", "Berberoka", "mistmere", { element: "tide", size: 64, hp: hpOf(BERBEROKA.hits, 19), atk: 22, def: 19, spd: 14, speed: 0.4, reach: 190, every: 0.9, band: "medium", hits: BERBEROKA.hits, tall: 62,
    moves: ["berberoka_slap", "berberoka_mud", "berberoka_flood"], look: { fill: "#676633", hi: "#30e1b9" } }) },
  bosses: { berberoka: { id: "berberoka", area: "mistmere", drops: "reed_plug", sign: { kind: "dry_pool", step: 72, looks: 2 }, props: { kind: "pool_bed", n: 1, r: 0, more: { level: 0.5 } } } },
  keys: { reed_plug: { name: "Reed plug", from: "berberoka", got: "A stopper of woven reeds, still dripping! It would fit a round hole.", look: "#91db69" } },
  moves: [
    row("berberoka_slap", "Mud Slap", "stone", 28, { kind: "circle", r: 26, at: "front" }, { warn: 0.9, push: 24, text: "A long wet arm comes down beside it. Step back, or hop." }),
    row("berberoka_mud", "Mud Throw", "stone", 24, { kind: "circles", n: 3, r: 17 }, { warn: 1, then: "slow", text: "It slings mud. Move off the marks." }),
    row("berberoka_flood", "The Flood", "tide", 38, { kind: "circle", r: BERBEROKA.flood, at: "self" }, { warn: 1.7, push: 40, text: "All the water it drank comes out over the pool's bed. Get off the bed; hop it if you are late." }),
  ],
  roles: { berberoka: { think(ctx) {
    const { f, me, d, api } = ctx, s = mem(f);
    if (d > 175) { api.follow({ x: me.x, y: me.y }, 1); return; }
    if (!api.canAttack()) return;
    if ((s.n || 0) >= BERBEROKA.bouts) { s.n = 0; s.mode = "drink"; s.at = api.time; s.took = 0; once(s, "drank", () => say(api, "It is drinking the pool! Go in and hit it, then get off the bed.")); return; }
    s.n = (s.n || 0) + 1; api.attack(d < 58 ? "berberoka_slap" : "berberoka_mud");
  } } },
  after: { berberoka_flood: { landed({ f, api }) { const s = mem(f); s.mode = "empty"; s.at = api.time; } } },
  tick: { berberoka(ctx) {
    const { a, f, me, d, api } = ctx, h = a.h || 1 / 30, s = mem(f), v = f.show || (f.show = { rig: "berberoka", full: 0, gone: [] }), T = api.time, bed = a.things.find((t) => t.kind === "pool_bed" && t.of === f.id);
    v.now = T; v.drink = false; v.at = { x: f.x, y: f.y };
    const level = (n) => { if (bed) { bed.level = n; bed.x = Math.round(f.x); bed.y = Math.round(f.y); } };
    if (rest(ctx, s, v, T, BERBEROKA, () => { s.mode = "up"; s.n = 1; })) { v.full = 0; if (bed) bed.level = 0.5; return true; }
    if (s.mode === "drink") {
      const k = (T - s.at) / (f.hp < f.max * 0.5 ? BERBEROKA.quickS : BERBEROKA.drinkS);
      v.pose = "drink"; v.drink = true; v.full = Math.min(4, Math.floor(k * 5)); level(Math.max(0, 1 - k));
      if (d > 26 && d < 170 && !(a.jump && a.jump.who === me) && !incoming(a, me)) { const n = (BERBEROKA.pull * h) / d, x = me.x + (f.x - me.x) * n, y = me.y + (f.y - me.y) * n; if (api.canStand(x, y)) { me.x = x; me.y = y; } }
      if (k < 1) return true;
      v.pose = null; v.drink = false; f.act = null; f.nextAt = T; api.attack("berberoka_flood");
      const z = a.zones.filter((q) => q.foe === f.id && q.move === "berberoka_flood").pop();
      if (!z) { s.mode = "empty"; s.at = T; return true; }
      z.r = Math.max(BERBEROKA.least, BERBEROKA.flood - BERBEROKA.less * s.took); s.mode = "pour";
      return false;
    }
    if (s.mode === "pour") { level(0); v.full = f.act && f.act.warn && f.act.t < f.act.warn ? 4 : 1; if (!f.act && !a.zones.some((q) => q.foe === f.id && !q.landed)) { s.mode = "empty"; s.at = T; } return false; }
    if (s.mode === "empty") { v.pose = "empty"; v.full = 0; level(Math.min(1, (T - s.at) * 2)); if (T < s.at + BERBEROKA.emptyS) return true; s.mode = "up"; v.pose = null; f.nextAt = T + 0.6; }
    v.full = 1; v.pose = null;
    return false;
  } },
  hurt: { berberoka(ctx) {
    const s = mem(ctx.f); s.hit = true; if (ctx.burn) return;
    ctx.dmg *= s.mode === "drink" ? BERBEROKA.full : s.mode === "empty" ? BERBEROKA.empty : BERBEROKA.shut;
    if (s.mode === "drink") { s.took = (s.took || 0) + 1; once(s, "spilt", () => say(ctx.api, "It spilt some! The flood will be smaller.")); }
  } },
};
