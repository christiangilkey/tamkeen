// The first showings (web/js/game/bossshows.js, prototype boss_hints): Blank Page, the Nasnas, Static and the Mumbler each show
// their trick once as the fight begins, in the real engine, at no price to the player; and nothing of it with the switch off.
import { ON } from "./fixtures/boss-alone.mjs";
import { test } from "node:test";
import { assert, blow, far, near, open as openFight, place, play, stands } from "./bosshints-kit.mjs";
import { SHOW, showsFor } from "../../web/js/game/bossshows.js";
import { sideOf } from "../../web/js/game/advboss-static.js";
import { unheard } from "../../web/js/game/advboss-mumbler.js";
import { AREA_SWITCHES } from "../../tools/game_sim/real-rules.mjs";
import { PROTOTYPES } from "../../web/js/prototype.js";

const open = (boss, seed, on = true) => { const G = openFight(boss, seed); G.a.showings = on; G.mortal = true; return G; };
const SEEDS = Array.from({ length: 25 }, (_, i) => i + 1), first = (G) => G.a.zones.filter((z) => z.foe === G.f.id || G.a.foes.some((o) => o.id === z.foe && o.of === G.f.id));
/** The fight till its first attack has landed, the player standing there (`move(G, t, ev)`: what they do). {z: that attack, hurt, t} */
function opening(G, move = () => {}, secs = 14) {
  let z = null, hurt = 0, end = null; const heard = G.seen; G.seen = (ev) => { if (heard) heard(ev); if (!end) for (const e of ev) if (e.kind === "hit" && e.target === "me") hurt += e.dmg; };
  play(G, secs, (t, ev) => { move(G, t, ev); if (!z) z = first(G)[0] || null; if (z && z.landed && !end) end = t; return !!end && t > end + 0.5; });
  return { z, hurt, end };
}
test("only for whoever hasn't found the trick out, and wants hints; behind boss_hints, not released", () => {
  assert.equal(showsFor(true, false, "all"), true); assert.equal(showsFor(true, false, "fewer"), true); assert.equal(showsFor(true, true, "all"), false); assert.equal(showsFor(true, false, "off"), false); assert.equal(showsFor(false, false, "all"), false);
  assert.equal(AREA_SWITCHES.showings, "boss_hints"); assert.equal(ON.boss_hints, true);
});
test("Blank Page begins with a slow Rub Out that harms nobody; that gap waits for the first word written from it", () => {
  for (const seed of SEEDS) {
    const G = open("blank_page", seed), { z, hurt } = opening(G), s = G.f.adv;
    assert.equal(z.move, "page_rub"); assert.ok(z.shows && z.warn >= SHOW.rubS); assert.equal(hurt, 0, `mine ${seed}`); assert.equal(s.gaps.length, 1);
    const g = s.gaps[0], T = G.a.inst.time; assert.ok(g.waits && g.until > T + 25);
    if (seed > 8) continue;
    let most = 0; play(G, 18, () => { G.f.hp = G.f.max; most = Math.max(most, s.gaps.length); }); assert.ok(s.gaps.includes(g) && most <= 3, "it is still there, however many come after it");
    place(G, g.x, g.y); blow(G, [], 5, "tackle"); assert.ok(!g.waits && g.until <= G.a.inst.time + 12.01, "written from once, it goes like any other"); assert.equal(s.echoes.length, 1);
  }
});
test("the Nasnas begins with a leap that ends in its other half, whether you step aside or stand still; it hurts nobody, and isn't counted as found out", () => {
  let met = 0, walked = 0;
  for (const seed of SEEDS) for (const aside of [false, true]) {
    const G = open("nasnas", seed); let gone = false;
    const { z, hurt } = opening(G, (H) => { const q = first(H)[0]; if (aside && q && !gone) { gone = true; const p = near(H, (x, y) => Math.abs((x - q.x) * q.dy - (y - q.y) * q.dx) > 30, H.me()); if (p) place(H, p.x, p.y); } });
    if (!z || !z.shows) continue; // (nowhere to line up: an ordinary leap, tried again later)
    assert.equal(z.move, "nas_leap"); assert.ok(z.warn >= SHOW.leapS); assert.equal(hurt, 0); if (aside) walked++; else met++;
    assert.equal(G.f.adv.mode, "whole", `marsh ${seed}: they ran into each other`); assert.equal(G.H.state.good[0], 0);
  }
  assert.ok(met >= 22 && walked >= 22, `${met} and ${walked} of ${SEEDS.length}`);
});
test("Static: the piece on your side swings loose, follows you round, and comes down with the first blow; the next blow is an ordinary one", () => {
  for (const seed of SEEDS) {
    const G = open("static", seed), f = G.f, s = () => f.adv;
    play(G, 1, () => {}); const L = f.show.on.filter((p) => p.loose); assert.equal(L.length, 1); assert.equal(L[0].id, sideOf(f, G.me().x, G.me().y)); assert.equal(first(G).length, 0, "it strikes nothing yet");
    const o = [[0, 44], [44, 0], [-44, 0], [0, -44]].map(([u, v]) => ({ x: f.x + u, y: f.y + v })).find((p) => stands(G, p.x, p.y) && sideOf(f, p.x, p.y) !== L[0].id);
    if (o) { place(G, o.x, o.y); G.a.inst.time += 0.7; play(G, 0.1, () => {}); assert.equal(f.show.on.find((p) => p.loose).id, sideOf(f, G.me().x, G.me().y)); }
    const side = sideOf(f, G.me().x, G.me().y); blow(G, [], 1, "tackle");
    assert.deepEqual([s().lying.length, s().lying[0].id, s().on.length], [1, side, 3]); G.H.hear([]); assert.equal(G.H.state.good[0], 0, "not found out yet");
    play(G, 0.1, () => {}); assert.ok(!f.show.on.some((p) => p.loose)); const q = s().on[0]; const n = s().lying.length; blow(G, [], 1, "ember"); assert.equal(s().lying.length, n); assert.ok(q);
  }
});
test("the Mumbler: a chain rattles by itself, far from you; it goes and strikes there, at nobody, and your first blow is unheard", () => {
  let shown = 0;
  for (const seed of SEEDS) {
    const G = open("mumbler", seed); let ok = null;
    const { z, hurt } = opening(G, (H, t, ev) => { const s = H.f.adv; if (ok == null && t > 0.8 && s && s.ear) { ok = unheard(s, H.me()); blow(H, ev, 3, "tackle"); assert.equal(H.f.show.last.ok, ok); if (s.shows) assert.equal(s.ear.what, "chain"); } });
    if (!z.shows) continue;
    shown++; const c = G.f.adv.chains.find((q) => far(q, { x: z.x, y: z.y + 4 }) < 2);
    assert.ok(c, `dungeon ${seed}: at the chain`); assert.equal(z.move, "mumbler_slam"); assert.ok(far(c, G.me()) > SHOW.away - 24 && ok); assert.equal(hurt, 0);
  }
  assert.ok(shown >= 22, `${shown} of ${SEEDS.length}`);
});
test("shown once a fight; and with the switch off not at all", () => {
  for (const boss of ["blank_page", "nasnas", "static", "mumbler"]) {
    const G = open(boss, 3), ids = new Set(); G.mortal = false; play(G, 25, () => { G.f.hp = G.f.max; for (const z of first(G)) if (z.shows) ids.add(z.id); }); assert.equal(ids.size, boss === "static" ? 0 : 1, boss);
    const N = open(boss, 3, false); N.mortal = false; let any = false; play(N, 12, () => { N.f.hp = N.f.max; any = any || first(N).some((z) => z.shows) || ((N.f.show && N.f.show.on) || []).some((p) => p.loose); }); assert.ok(!any, boss);
  }
});
