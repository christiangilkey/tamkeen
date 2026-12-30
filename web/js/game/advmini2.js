// Two more mini bosses (prototype "adv_minibosses"; the owner, 2026-12-23: "Yes, build all of those mini bosses"), as the
// Alicanto in advminiboss.js, which takes these tables in: optional, off the way, a sign first, one trick from its own old
// story, one key. No screen code, and nothing imported from the battle or the foes' tables.
//
// THE DOKKAEBI, at Willow falls (Korea). A night trickster that challenges travellers to wrestle for the right to pass, and
// can't be beaten unless "their right side is exploited" (Encyclopedia of Korean Folk Culture, National Folk Museum of
// Korea, by way of en.wikipedia.org/wiki/Dokkaebi; its hat of hiding and its club from the same museum's Folk Literature).
//   The trick: TAKE ITS HAT. The hat hides it: only its prints come at you, one deep, one light (its right leg is the bad
//   one). Tread on the newest one and it trips and grabs there and then; else it grabs when it gets to you. Step out of its arms and it falls over that leg and its hat rolls off: run and get it
//   before it has crawled there. It has another up its sleeve, a smaller one. At the third it can't hide any more.
//   In our world: its matches used to settle quarrels, and the loser bought the jelly. It has forgotten when one is over.
//
// THE KUI, at Stormwatch tarn (China, the Classic of Mountains and Seas): like an ox, blue-grey, without horns, one leg;
// wind and rain come and go with it, it shines, its voice is thunder, and a drum was made of its hide (en.wikipedia.org/wiki/Kui_(Chinese_mythology)).
//   The trick: KEEP TIME WITH IT. It moves by leaping, three to a bar, and each landing sends a ring of thunder out along
//   the ground: slip through the gap (or be in the air) as it comes. Each ring that goes by you and never touches you rolls
//   back into its own drum and takes a piece of its health. Its hide is a drum: blows count for less.
//   In our world: its step was the village's rain drum. The fog took the count, and it can't stop.

import { HIT_UP as UP, answer, away, hpOf, local, once, pending, rest, row, say } from "./advmini-kit.js";

export const NAMES_MINI2 = { dokkaebi: "Dokkaebi", kui: "Kui" };
/** Every number that may still move. `hits`: ordinary attacks to fall, at full worth. */
export const DOKKAEBI = {
  hits: 12, unseen: 0.5, shown: 1,                     // ordinary attacks to fall; what a hit counts for while only its prints show, and while it can be seen
  hats: 3, hat: 0.22,                                  // how many hats it has; what losing one takes, a share of its health (the last one ends the match)
  wake: 92, leash: 400, hatS: 3.4, hatWalk: 1.35, hatFrom: 104, closeR: 56, // how long it comes at most; its walk under the hat; how far off it starts, so there are prints to watch; how near a blow can find it
  pace: 20,                                             // from one drawn footprint to the next (px)
  treadR: 15, treadS: 0.35,                            // tread this near its newest print and it trips and grabs at once; how soon that can be
  downS: 0.9, crawl: 0.9, rollR: 46, takeR: 15, raceS: 5.5, gapS: 0.8, // fallen over; its crawl to its hat; how far the hat rolls; how near you take it; after this long it has it back, wherever it lies; how long it feels in its sleeve for the next
};
export const KUI = {
  hits: 10, drum: 0.5,                                    // ordinary attacks to fall, at full worth; what a hit on its drum of a hide counts for
  beat: 0.13,                                           // what a ring that went by you takes when it rolls back in, a share of its health
  beats: 3, gap: 0.34, quick: 0.12, breathS: 0.7, homeS: 0.5,       // leaps to a bar; the rest between them (`quick` below half its health); a breath after the third
  slide: 0.25, wake: 104, leash: 430,
  walkWarn: 1,                                          // with no jump in the game: its ring's longer warning (a bite is out of it then: advring.js)
  warn: 0.45, waveS: 1, firstWarn: 0.75, firstWave: 1.35, // a ring's warning and how long it rolls; the first of a fight: slower (Chris, 2026-12-29: "impossible to dodge")
};
export const MINI2_FOES = {
  dokkaebi: local("dokkaebi", NAMES_MINI2.dokkaebi, "willow", { element: "grove", size: 64, hp: hpOf(DOKKAEBI.hits, 18), atk: 22, def: 18, spd: 18, speed: 0.62, reach: 60, every: 1.7, band: "close", hits: DOKKAEBI.hits, tall: 64,
    moves: ["dokkaebi_grab", "dokkaebi_stones", "dokkaebi_slam"], look: { fill: "#239063", hi: "#ae2334" } }),
  kui: local("kui", NAMES_MINI2.kui, "storm", { element: "spark", size: 64, hp: hpOf(KUI.hits, 18), atk: 22, def: 18, spd: 20, speed: 0.6, reach: 150, every: 1, band: "medium", hits: KUI.hits, tall: 66,
    moves: ["kui_hop", "kui_ring", "kui_bellow", "kui_rain"], look: { fill: "#4d65b4", hi: "#8fd3ff" } }),
};
/** `sign`: what lies on the way to it, every `step` px, `looks` pictures. */
export const MINIBOSSES2 = {
  dokkaebi: { id: "dokkaebi", area: "willow", drops: "odd_hat", sign: { kind: "jelly_bowl", step: 74, looks: 3 } },
  kui: { id: "kui", area: "storm", drops: "hide_drum", sign: { kind: "one_print", step: 62, looks: 1 } },
};
export const KEYS2 = {
  odd_hat: { name: "Odd hat", from: "dokkaebi", got: "An odd old hat! Put it on, and you can see who else is hiding.", look: "#9babb2" },
  hide_drum: { name: "Hide drum", from: "kui", got: "A drum of blue-grey hide! Somewhere the thunder answers it.", look: "#4d65b4" },
};

export const MINI2_MOVES = [
  row("dokkaebi_grab", "Unseen Throw", "grove", 36, { kind: "circle", r: 27, at: "self" }, { warn: 0.8, push: 60, after: "dokkaebi_grab", text: "Its prints reach you and it grabs. Get out of the ring: it falls over, and its hat rolls off." }),
  row("dokkaebi_stones", "Stone Call", "stone", 26, { kind: "circles", n: 4, r: 16 }, { warn: 1.05, text: "It knocks on the ground, and stones jump up. Move off the marks." }),
  row("dokkaebi_slam", "Club Slam", "grove", 34, { kind: "circle", r: 24, at: "front" }, { warn: 0.85, text: "It swings its club at whoever stands between it and its hat. Step out of the ring." }),
  row("kui_hop", "Thunder Leap", "spark", 34, { kind: "circle", r: 20, at: "target" }, { warn: 1.05, after: "kui_hop", text: "It leaps at the mark. Leave it, and be ready to jump as it lands." }),
  row("kui_ring", "Drum Ring", "spark", 44, { kind: "ring", r0: 11, r1: 140, gap: 48 }, { warn: KUI.warn, led: "kui_hop", text: "Each landing sends thunder out along the ground. Don't let it touch you." }),
  row("kui_bellow", "Rain Bellow", "tide", 26, { kind: "cone", deg: 84, r: 68 }, { warn: 1.05, push: 40, text: "It fills its chest and bellows rain. Jump it, or get to its side." }),
  row("kui_rain", "Rain Call", "spark", 28, { kind: "circles", n: 5, r: 18 }, { warn: 1.1, text: "It calls the storm down. Move off the marks." }),
];

const mem = (f) => f.adv || (f.adv = {});

export const MINI2_ROLES = {
  dokkaebi: { think() {} }, // (its tick does it all: under its hat, falling over, after its hat)
  kui: { think(ctx) {
    const { f, me, d, api } = ctx, s = mem(f), T = api.time;
    if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
    if (T < (s.hold || 0) || !api.canAttack()) return; // (it keeps its own time, whatever hurries the others)
    if (s.mode === "voice") { api.attack(d < 72 && !(f.hp < f.max * 0.5 && s.bars % 2) ? "kui_bellow" : "kui_rain"); s.mode = "beat"; s.n = 0; s.kept = 0; s.hold = T + 1.6; return; }
    if (d > 190) { api.follow({ x: me.x, y: me.y }, 1.2); return; }
    api.attack("kui_hop"); s.hold = T + 1.2;
  } },
};
export const MINI2_AFTER = {
  dokkaebi_grab: { landed({ f, z, api }) { const s = mem(f); api.hide(false); s.grab = z; s.at = api.time; } },
  kui_hop: { landed({ f, z, api }) {
    const s = mem(f);
    if (api.canStand(z.x, z.y + UP)) api.moveTo(z.x, z.y + UP);
    s.up = api.time; // (it is drawn on its way there for KUI.slide: the ring goes out as it comes down)
  } },
};
/** Under its hat again: gone from where it was, and coming from some way off. */
function hatOn({ a, f, me, api }, s, v) {
  s.mode = "hat"; s.at = api.time; s.last = null; s.stoned = 0; s.grab = null; f.act = null;
  a.things = a.things.filter((t) => t.kind !== "magic_hat" || t.of !== f.id);
  Object.assign(v, { prints: [], unseen: true, pose: null, laugh: false });
  api.hide(true); api.event({ kind: "mini-dark", x: f.x, y: f.y });
  const from = Math.atan2(f.y - me.y, f.x - me.x);
  for (const k of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const x = me.x + Math.cos(from + k) * DOKKAEBI.hatFrom, y = me.y + Math.sin(from + k) * DOKKAEBI.hatFrom * 0.8; if (api.canStand(x, y) && !api.blocked(x, y, me.x, me.y)) { api.teleport(x, y); break; } }
  // hurt, it sends a second row of prints from your other side. They are all deep: the limp gives the real one away
  s.fake = s.hats >= 2 || f.hp < f.max * 0.4 ? { x: 2 * me.x - f.x, y: 2 * me.y - f.y, last: null, n: 0 } : null;
}
const print = (v, x, y, limp, at, row = 0) => { let left = false; for (const p of v.prints) if (p.row === row) { p.last = false; left = !p.left; } v.prints.push({ x, y, limp, at, row, left, last: true }); if (v.prints.length > 40) v.prints.shift(); };
const newest = (v, row) => (v.prints || []).find((p) => p.row === row && p.last);
/** Somewhere to one side of it for its hat to land, as far as you are from it, so it is a race. */
function rollSpot({ f, me, api }) {
  const to = Math.atan2(me.y - f.y, me.x - f.x), sd = api.rand() < 0.5 ? 1 : -1;
  for (const seen of [true, false]) for (const r of [DOKKAEBI.rollR, 34, 24]) for (const k of [1.2, -1.2, 0.7, -0.7, 2, -2]) { const x = Math.round(f.x + Math.cos(to + k * sd) * r), y = Math.round(f.y + Math.sin(to + k * sd) * r); if ((!seen || y > f.y - 6 || Math.abs(x - f.x) > 38) && api.canStand(x, y) && !api.blocked(f.x, f.y, x, y)) return { x, y }; } // (`seen`: not behind its own back)
  return { x: Math.round(f.x), y: Math.round(f.y + 6) };
}
export const MINI2_TICK = {
  dokkaebi(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f), v = f.show || (f.show = { rig: "dokkaebi", side: -1, gone: [] }), T = api.time;
    v.side = -1; v.now = T;
    if (rest(ctx, s, v, T, DOKKAEBI, () => { s.hats = 0; hatOn(ctx, s, v); answer(a, api, "Step on its newest print, dodge, and take its hat!"); })) {
      v.unseen = false; if (s.hats || s.fake) { s.hats = 0; s.fake = null; } a.things = a.things.filter((t) => t.kind !== "magic_hat" || t.of !== f.id);
      return true;
    }
    if (s.mode === "hat") { // unseen: its prints come for you
      if (T < s.stoned) { if (f.act && f.act.t === 0) f.act = null; return true; }
      const last = s.last || (s.last = { x: f.x, y: f.y, n: 0 }), x0 = f.x, y0 = f.y, near = d < DOKKAEBI.closeR;
      const pace = a.miniArt ? DOKKAEBI.pace : 11, wide = a.miniArt ? 0 : 4; // (its drawn feet are bigger: they step clear of each other, and are set left and right where they are drawn)
      if (away(f, last) > pace) { const n = last.n + 1; print(v, f.x + (n % 2 ? wide : -wide), f.y, n % 2 === 0, T); s.last = { x: f.x, y: f.y, n }; }
      if (f.hidden === near) { f.hidden = !near; if (!near && a.engaged === f.id) a.engaged = null; } // (close by, a blow can find it)
      if (s.hats && !s.stoned && d > 64 && T > s.at + 0.35) { f.nextAt = T; api.attack("dokkaebi_stones"); if (f.act) { f.act = null; s.stoned = T + 0.9; return true; } }
      const on = (row) => { const p = newest(v, row); return !!p && T > s.at + DOKKAEBI.treadS && away(me, p) < DOKKAEBI.treadR; };
      if (on(0)) { s.trip = T; v.flash = T; } // (you trod on its heel: it trips, shows for a blink, and grabs there and then)
      if (s.fake && on(1)) { s.fake = null; v.prints = v.prints.filter((p) => p.row !== 1); } // (nobody there: the false row is gone)
      if (s.trip === T || (d < 20 && T > s.at + 0.8) || T > s.at + DOKKAEBI.hatS + (s.stoned ? 0.9 : 0)) { f.act = null; f.nextAt = T; api.attack("dokkaebi_grab"); if (f.act) { s.mode = "grab"; s.grab = null; } }
      else api.follow({ x: me.x, y: me.y }, DOKKAEBI.hatWalk);
      const k = s.fake, step = Math.hypot(f.x - x0, f.y - y0);
      if (k && Math.hypot(k.x - me.x, k.y - me.y) > 26) { const n = Math.hypot(me.x - k.x, me.y - k.y); k.x += ((me.x - k.x) / n) * step; k.y += ((me.y - k.y) / n) * step; if ((!k.last || away(k, k.last) > pace) && api.canStand(k.x, k.y)) { k.n++; print(v, k.x + (k.n % 2 ? wide : -wide), k.y, false, T, 1); k.last = { x: k.x, y: k.y }; } }
      return true;
    }
    if (s.mode === "grab") {
      if (!s.grab) return !!f.hidden; // (its arms are closing: the move runs)
      v.unseen = false; v.pose = "grab"; v.t = 1;
      if (T < s.at + 0.2) return true;
      f.act = null;
      if (s.grab.hit) { s.at = Math.min(s.at, T); hatOn(ctx, s, v); return true; } // (it has thrown you: off again under its hat)
      const p = rollSpot(ctx);
      s.mode = "race"; s.at = T; s.slammed = false; s.grab = null; v.pose = "down"; v.prints = null;
      a.things.push({ id: ++a.seq, kind: "magic_hat", of: f.id, ...p, from: { x: f.x, y: f.y, at: T }, n: s.hats, secret: true, open: false, told: false });
      return true;
    }
    const hat = a.things.find((t) => t.kind === "magic_hat" && t.of === f.id);
    if (s.mode === "race") {
      if (!hat) { hatOn(ctx, s, v); return true; }
      if (T > s.at + 0.25 && (hat.take || away(me, hat) < DOKKAEBI.takeR)) { // yours
        a.things = a.things.filter((t) => t !== hat); v.took = { at: T, x: hat.x, y: hat.y, n: s.hats };
        a.zones = a.zones.filter((z) => z.foe !== f.id || z.landed);
        s.hats++; s.mode = "gap"; s.at = T; f.act = null; v.pose = null; v.laugh = true;
        api.pass(f, s.hats >= DOKKAEBI.hats ? f.hp + 1 : f.max * DOKKAEBI.hat); if (!f.leave && !f.worn) once(s, "toldTook", () => say(api, "You have its hat! Each one you take hurts it badly."));
        return true;
      }
      if (f.act) { v.pose = null; return false; }
      if (T < s.at + DOKKAEBI.downS) { v.pose = "down"; return true; }
      v.pose = null;
      if (!s.slammed && d < 48 && !pending(a, f)) { f.nextAt = T; api.attack("dokkaebi_slam"); if (f.act) { s.slammed = true; return false; } }
      if (away(f, hat) < 12 || T > s.at + DOKKAEBI.raceS) { hatOn(ctx, s, v); return true; } // (or something was in its way: it has it back all the same)
      api.walkTo({ x: hat.x, y: hat.y }, DOKKAEBI.crawl);
      return true;
    }
    if (s.mode === "gap") { if (T < s.at + DOKKAEBI.gapS) return true; hatOn(ctx, s, v); }
    return true;
  },
  kui(ctx) {
    const { a, f, me, d, api } = ctx, s = mem(f), v = f.show || (f.show = { rig: "kui", glow: 1, gone: [] }), T = api.time;
    v.now = T; v.at = { x: f.x, y: f.y };
    if (rest(ctx, s, v, T, KUI, () => { s.mode = "beat"; s.n = 0; s.kept = 0; s.bars = 0; answer(a, api, a.jumpOn ? "Its step is thunder. Be in the air as each ring comes!" : "Its step is thunder. Stand where each ring is open!"); })) { v.glow = 1; v.air = -1; v.back = null; return true; }
    const ring = a.zones.find((z) => z.foe === f.id && z.move === "kui_ring"); // (a beat is kept when its ring goes by and never strikes: under your feet, or through its gap; not by standing beneath the ox)
    if (ring && ring.id !== s.counted) {
      const rolled = ring.r0 + (ring.r1 - ring.r0) * Math.max(0, (ring.t - ring.warn) / (ring.roll || KUI.waveS)); // (how far out it is)
      if (ring.landed && d <= 26) s.under = ring.id;
      if (ring.hit || s.under === ring.id || rolled > ring.r1 + 14) s.counted = ring.id;
      else if (ring.landed && d < ring.r1 && rolled > d + 16) { // by you, and never touched you: its own thunder goes home
        s.counted = ring.id; s.kept++;
        v.back = { at: T, x: me.x, y: me.y, r: d, x0: f.x, y0: f.y }; s.home = T + KUI.homeS;
      }
    }
    if (s.home && T >= s.home) { s.home = 0; api.pass(f, f.max * KUI.beat); if (f.leave || f.worn) return true; once(s, "toldHome", () => say(api, "The ring missed you, and its own thunder rolls back into it!")); }
    v.air = -1; v.dizzy = false;
    if (s.up) { // on its way over; as it comes down, the ring
      const k = (T - s.up) / KUI.slide;
      if (k < 1) { v.air = k; return true; }
      s.up = 0; f.act = null; f.nextAt = T; api.attack("kui_ring");
      const z = a.zones.filter((q) => q.foe === f.id && q.move === "kui_ring").pop();
      if (z) Object.assign(z, a.jumpOn ? { warn: s.rang ? KUI.warn : KUI.firstWarn, roll: s.rang ? KUI.waveS : KUI.firstWave } : { warn: KUI.walkWarn }); // (the first of a fight comes slowest; advring.js has the rest)
      s.rang = true; s.roll = z ? z.warn + z.roll : KUI.waveS;
      s.n++; s.rung = T; f.nextAt = T; s.hold = T + s.roll + (f.hp < f.max * 0.5 ? KUI.quick : KUI.gap);
    }
    v.glow = Math.max(0, Math.min(3, s.n) - s.kept); // (its light grows with the beat; each beat you keep puts one out)
    if (s.mode === "beat" && s.n >= KUI.beats && T > s.rung + s.roll) { s.mode = "breath"; s.until = T + KUI.breathS; f.act = null; s.bars++; }
    if (s.mode === "breath") { v.pose = "wobble"; if (T < s.until) return true; s.mode = "voice"; s.hold = T + 0.2; }
    v.pose = null;
    return false;
  },
};
export const MINI2_HURT = {
  /** Under its hat a blow finds it only close by, and half of it is air: it shows for a blink. */
  dokkaebi(ctx) {
    const { f, api } = ctx, s = mem(f), v = f.show;
    s.hit = true;
    if (ctx.burn) return;
    ctx.dmg *= v && v.unseen ? DOKKAEBI.unseen : DOKKAEBI.shown;
    if (v && v.unseen) v.flash = api.time;
  },
  kui(ctx) { const s = mem(ctx.f); s.hit = true; if (!ctx.burn) ctx.dmg *= KUI.drum; },
};
