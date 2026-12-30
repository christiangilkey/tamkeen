// Fair warnings in raids (prototype "raid_fair", web/js/game/raidfair.js), and that apps with and without them can play
// in one raid: whoever hosts decides, and nobody is ever struck by something their own screen did not show.
import { ON } from "./fixtures/before-new-year.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { RAID_FAIR, fairMove } from "../../web/js/game/raidfair.js";
import { BOSS_MOVES, PATTERN_STEP_S, PATTERN_WARN_S, RAID_BOSSES, WARN_S, bossMove } from "../../web/js/game/raid.js";
import * as CB from "../../web/js/game/crowdbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { attacksOf, floorOf } from "../../tools/game_sim/raid-floor.mjs";
import { appAt, mixed } from "../../tools/game_sim/raid-mixed.mjs";

const raid = (fair, boss = "ifrit", seed = 3) => { const rand = rng(seed); return CB.newCrowdBattle({ players: ["me", "pal"].map((id) => ({ id, username: id, team: fighters(null, wildTeam(rand, 3)), cards: 100 })), seed, boss, me: "me", ask: () => null, rand, v2: true, fair }); };

test("the table only gives more time or a smaller shape, and only to attacks the raid bosses make", () => {
  const all = new Set(Object.keys(RAID_BOSSES).flatMap(attacksOf));
  for (const [id, f] of Object.entries(RAID_FAIR)) {
    const m = bossMove(id), z = fairMove(m).zone; assert.ok(m && all.has(id), id);
    if (f.warn) assert.ok(f.warn > (m.pattern ? PATTERN_WARN_S : m.warn || WARN_S), `${id} warns longer`);
    if (f.step) assert.ok(f.step > PATTERN_STEP_S, id);
    if (f.lock) assert.ok(f.warn - f.lock >= 0.9, `${id} stands still for long enough to be left`);
    for (const k of ["r", "deg"]) if (f.zone && f.zone[k]) assert.ok(z[k] < m.zone[k], `${id} ${k}`);
    if (f.zone && f.zone.gap) assert.ok(z.gap > m.zone.gap, `${id}: a wider way through`);
  }
  assert.equal(fairMove(bossMove("crackle")), bossMove("crackle"), "an attack that was fine is the row itself");
});

test("off, a raid is as it was; on, the zones carry the fair times and sizes, and the shared rows never change", () => {
  const rows = JSON.stringify(BOSS_MOVES);
  const warns = (fair, id) => { const b = raid(fair); CB.openZones(b, id); return b.zones.map((z) => z.warn); };
  for (const id of Object.keys(RAID_FAIR)) {
    const m = bossMove(id), off = warns(false, id), on = warns(true, id);
    assert.equal(off[0], m.pattern ? PATTERN_WARN_S : m.warn || WARN_S, id);
    assert.ok(on.reduce((a, w) => a + w, 0) > off.reduce((a, w) => a + w, 0), id);
  }
  assert.equal(JSON.stringify(BOSS_MOVES), rows);
  assert.equal(ON.raid_fair, true);
});

test("one that follows stops where its lock says, and stays there", () => {
  for (const id of ["echo_fog", "ember_spit", "wisp_chase", "shadow_step"]) {
    const b = raid(true); b.nextBossAt = 1e9; CB.openZones(b, id);
    const z = b.zones.find((x) => x.follow), f = LB.current(b.byId.get(z.follow).inst, "me"); let at = null;
    while (z.t < z.warn - 0.04) { for (const p of b.players) for (const g of p.inst.mine) g.hp = g.max; f.x += 1; CB.step(b, 1 / 30); if (z.t > RAID_FAIR[id].lock + 0.04) { at ||= [z.x, z.y]; assert.deepEqual([z.x, z.y], at, id); } }
    assert.ok(at, id);
  }
});

test("a fair boss attacks as often as before: the longer warning comes off its rest", () => {
  const count = (fair) => { let n = 0; for (const seed of [1, 2, 3, 4]) { const b = raid(fair, "ifrit", seed); for (let i = 0; i < 90 * 30; i++) { b.boss.hp = b.boss.max; for (const p of b.players) for (const f of p.inst.mine) f.hp = f.max; for (const e of CB.step(b, 1 / 30)) if (e.kind === "boss-move") n++; } } return n; };
  const off = count(false), on = count(true); assert.ok(on >= off * 0.9 && on <= off * 1.1, `${off} attacks before, ${on} now`);
});

test("the attacks nobody could leave can be left, on another player's device too", () => {
  for (const [boss, id] of [["ifrit", "smoke_breath"], ["nasnas", "half_shadow"], ["marid", "bottle_undertow"], ["silat", "thorn_lash"], ["silat", "borrowed_voice"], ["nasnas", "hop_crash"]]) {
    const t = floorOf(boss, id, { n: 12, fair: true, late: 0.25 });
    assert.ok(t.n >= 10 && t.shut <= 1 && t.hit <= 2, `${id}: ${t.hit} struck, ${t.shut} without a way out, of ${t.n}`);
  }
});

test("apps with and without the switch in one raid: every strike on a guest was drawn on its own screen, there and in time", async () => {
  const app = await appAt(), on = { app, fair: true }, off = { app, fair: false };
  for (const [name, apps, quit] of [["the older one hosts", [off, on]], ["the newer one hosts", [on, off]], ["the newer one drops out", [on, off, on], 15], ["the older one drops out", [off, on, off], 15]]) {
    let n = 0, after = 0;
    for (const boss of ["ifrit", "nasnas"]) {
      const { strikes, warns } = await mixed(apps, { boss, seconds: 45, quit });
      for (const s of strikes) { n++; if (s.by === 1) after++; assert.ok(s.covered, `${name}: ${s.move} struck outside what was drawn`); assert.ok(s.seen >= 0.6, `${name}: ${s.move} had been drawn for ${s.seen.toFixed(2)} s`); assert.ok(s.still >= 0.5, `${name}: ${s.move} had stood still for ${s.still.toFixed(2)} s`); }
      if (quit == null) for (const [id, w] of Object.entries(warns)) if (RAID_FAIR[id] && RAID_FAIR[id].warn && !bossMove(id).pattern) assert.ok([...w].every((x) => (x >= RAID_FAIR[id].warn - 1e-6) === !!apps[0].fair), `${name}: ${id} warns as the host says`);
    }
    assert.ok(n >= 8, `${name}: ${n} strikes`); if (quit) assert.ok(after > 0, `${name}: the next host struck too`);
  }
});
