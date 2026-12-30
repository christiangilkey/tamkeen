// THE BERBEROKA, a mini boss at Mistmere (prototype "adv_minibosses"; the Philippines, Apayao): a swamp ogre that sucks a
// pool dry so the fish lie there for the taking, waits for whoever comes to gather them, and lets all the water go
// (en.wikipedia.org/wiki/Berberoka). No screen code; how it plugs in: advminiboss.js MORE.
//
//   The trick: FEED IT ITS OWN BAIT. It drinks its pool dry with its mouth wide open, and the fish lie on the bed. Run over
//   one and it is kicked down that throat: it chokes, loses a piece of its health, and spills some of the water. Then get
//   off the bed, for what is left all comes out again. Stand still and you are drawn in, and washed away.
//   In our world: it emptied pools and filled them again by the season's name. The name is gone, so it does both at once.
import { answer, floorBy, hpOf, incoming, local, once, rest, row, say } from "./advmini-kit.js";

export const BERBEROKA = {
  hits: 13, swirl: 0.4, full: 0.9, shut: 0.7, empty: 1, // ordinary attacks to fall; what one counts for in its first drink, all water about it; while it drinks again; on its mud; and just after it has poured
  fish: 0.12, fishN: 3, fishR: 52, kickR: 13, flyS: 0.35, // what a fish down its throat takes, a share of its health; how many lie there; how far from it; how near you kick one; its flight
  drinkS: 4.6, quickS: 4, pull: 22,            // how long it drinks (below half its health); how fast it draws you in (px a second: a slow creature walks at 57)
  flood: 92, less: 13, least: 50,              // how far the flood reaches; how much less for each fish; never less than
  emptyS: 1.4, bouts: 1, wake: 104, leash: 340,
};
const mem = (f) => f.adv || (f.adv = {});
const fishOf = (a, f) => a.things.filter((t) => t.kind === "bait_fish" && t.of === f.id);
/** Its mouth goes down to the pool, and the fish are left lying on your side of it. */
function drinkUp({ a, f, me, api }) {
  const s = mem(f), to = Math.atan2(me.y - f.y, me.x - f.x), B = BERBEROKA;
  Object.assign(s, { mode: "drink", at: api.time, took: 0, drinks: (s.drinks || 0) + 1 });
  a.things = a.things.filter((t) => t.kind !== "bait_fish" || t.of !== f.id);
  for (let i = 0; i < B.fishN; i++) {
    const g = to + (i - (B.fishN - 1) / 2) * 1.15, p = floorBy(api, Math.round(f.x + Math.cos(g) * B.fishR), Math.round(f.y + 4 + Math.sin(g) * B.fishR));
    if (p) a.things.push({ id: ++a.seq, kind: "bait_fish", of: f.id, ...p, n: i, secret: true, open: false, told: false });
  }
  once(s, "drank", () => answer(a, api, "Kick the fish into its mouth, then get off the bed!"));
}

export default {
  id: "berberoka",
  names: { berberoka: "Berberoka" },
  foes: { berberoka: local("berberoka", "Berberoka", "mistmere", { element: "tide", size: 64, hp: hpOf(BERBEROKA.hits, 19), atk: 22, def: 19, spd: 14, speed: 0.4, reach: 190, every: 0.9, band: "medium", hits: BERBEROKA.hits, tall: 62,
    moves: ["berberoka_slap", "berberoka_mud", "berberoka_flood"], look: { fill: "#676633", hi: "#30e1b9" } }) },
  bosses: { berberoka: { id: "berberoka", area: "mistmere", drops: "reed_plug", sign: { kind: "dry_pool", step: 72, looks: 2 }, props: { kind: "pool_bed", n: 1, r: 0, more: { level: 0.5 } } } },
  keys: { reed_plug: { name: "Reed plug", from: "berberoka", got: "A stopper of woven reeds, still dripping! It would fit a round hole.", look: "#91db69" } },
  moves: [
    row("berberoka_slap", "Mud Slap", "stone", 28, { kind: "circle", r: 26, at: "front" }, { warn: 1, push: 24, text: "A long wet arm comes down beside it. Step back, or hop." }),
    row("berberoka_mud", "Mud Throw", "stone", 24, { kind: "circles", n: 3, r: 17 }, { warn: 1, then: "slow", text: "It slings mud. Move off the marks." }),
    row("berberoka_flood", "The Flood", "tide", 70, { kind: "circle", r: BERBEROKA.flood, at: "self" }, { warn: 2.4, push: 40, text: "All the water it drank comes out over the pool's bed. Get off the bed; hop it if you are late." }),
  ],
  roles: { berberoka: { think(ctx) {
    const { f, me, d, api } = ctx, s = mem(f);
    if (d > 175) { api.follow({ x: me.x, y: me.y }, 1); return; }
    if (!api.canAttack()) return;
    if ((s.n || 0) >= BERBEROKA.bouts) { s.n = 0; drinkUp(ctx); return; }
    s.n = (s.n || 0) + 1; api.attack(d < 58 ? "berberoka_slap" : "berberoka_mud");
  } } },
  after: { berberoka_flood: { landed({ f, api }) { const s = mem(f); s.mode = "empty"; s.at = api.time; } } },
  tick: { berberoka(ctx) {
    const { a, f, me, d, api } = ctx, h = a.h || 1 / 30, s = mem(f), v = f.show || (f.show = { rig: "berberoka", full: 0, gone: [] }), T = api.time, bed = a.things.find((t) => t.kind === "pool_bed" && t.of === f.id);
    v.now = T; v.drink = false; v.at = { x: f.x, y: f.y };
    const clear = () => { a.things = a.things.filter((t) => t.kind !== "bait_fish" || t.of !== f.id); };
    const level = (n) => { if (bed) { bed.level = n; bed.x = Math.round(f.x); bed.y = Math.round(f.y); } };
    if (rest(ctx, s, v, T, BERBEROKA, () => { s.drinks = 0; drinkUp(ctx); })) { v.full = 0; if (fishOf(a, f).length) clear(); if (bed) bed.level = 0.5; return true; }
    if (s.mode === "drink") {
      const k = (T - s.at) / (f.hp < f.max * 0.5 ? BERBEROKA.quickS : BERBEROKA.drinkS);
      v.pose = "drink"; v.drink = true; v.full = Math.min(4, Math.floor(k * 5)); level(Math.max(0, 1 - k));
      if (d > 26 && d < 170 && !(a.jump && a.jump.who === me) && !incoming(a, me)) { const n = (BERBEROKA.pull * h) / d, x = me.x + (f.x - me.x) * n, y = me.y + (f.y - me.y) * n; if (api.canStand(x, y)) { me.x = x; me.y = y; } }
      for (const t of fishOf(a, f)) {
        if (!t.fed && k > 0.12 && (t.kick || Math.hypot(t.x - me.x, t.y - me.y) < BERBEROKA.kickR)) t.fed = { at: T, x: f.x, y: f.y - 26 };
        if (!t.fed || T < t.fed.at + BERBEROKA.flyS) continue;
        a.things = a.things.filter((q) => q !== t); s.took++; v.choke = T;
        api.pass(f, f.max * BERBEROKA.fish);
        if (f.leave || f.worn) { clear(); return true; }
        once(s, "toldFed", () => say(api, "The fish went down the wrong way! That hurts it, and its flood gets smaller."));
      }
      if (v.choke && T < v.choke + 0.5) v.full = 4; // (it bulges as one goes down)
      if (k < 1 || fishOf(a, f).some((t) => t.fed)) return true;
      clear();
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
    const s = mem(ctx.f), B = BERBEROKA; s.hit = true; if (ctx.burn) return;
    ctx.dmg *= s.mode === "drink" ? (s.drinks > 1 ? B.full : B.swirl) : s.mode === "empty" ? B.empty : B.shut;
  } },
};
