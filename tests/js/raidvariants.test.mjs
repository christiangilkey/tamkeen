// Raid bosses unlike Adventure's (prototype "raid_variants"; the owner's raid decisions 1-7, 2026-12-13).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import * as V from "../../web/js/game/raidvariants.js";
import * as CB from "../../web/js/game/crowdbattle.js";
import { BOSS_LOOK, BOSS_MOVES, RAID_BOSSES, RAID_TURNS, bossMove, moveBoss, nextBossMove, guildRaidBoss, raidBossFor, raidBossOfDay, raidTurns, raidVersion } from "../../web/js/game/raid.js";
import { GUARDIANS } from "../../web/js/game/advfoes.js";
import { newGenome } from "../../web/js/game/genome.js";
import { TILE, current } from "../../web/js/game/livebattle.js";

const field = () => {
  const cols = 60, rows = 40;
  return { seed: 1, theme: "meadow", cols, rows, width: cols * TILE, height: rows * TILE, base: "grass", tiles: Array(cols * rows).fill("grass"),
    props: [], propTiles: Array(cols * rows).fill(null), starts: { me: { x: 10 * TILE + 8, y: 20 * TILE + 8 }, foe: { x: 30 * TILE + 8, y: 20 * TILE + 8 } } };
};
const g = (s) => ({ ...newGenome(s, "ember"), growth: 0.9, loadout: ["tackle"] });
const battle = (opts = {}, n = 2) => CB.newCrowdBattle({ players: Array.from({ length: n }, (_, i) => ({ id: "p" + i, team: [g(3 + i)], cards: 50 })), map: field(), boss: "marid", me: "p0", ...opts });
const seedFor = (want) => { for (let s = 1; s < 5000; s++) if (V.moodFor(s) === want) return s; throw new Error(want); };

test("the mood and the colour version come from the raid's seed: the same on every device, every mood and version turning up (decisions 1-4, 6 A)", () => {
  const moods = new Map(), looks = new Map();
  for (let s = 1; s <= 6000; s++) {
    assert.equal(V.moodFor(s), V.moodFor(s));
    const m = V.moodFor(s) || "calm";
    moods.set(m, (moods.get(m) || 0) + 1);
    const l = V.lookFor("ifrit", s);
    looks.set(l, (looks.get(l) || 0) + 1);
  }
  assert.deepEqual([...moods.keys()].sort(), ["calm", ...V.MOOD_IDS].sort());
  const calm = moods.get("calm") / 6000;
  assert.ok(calm > 0.13 && calm < 0.2, `about one raid in six is calm (${calm})`);
  assert.deepEqual([...looks.keys()].sort(), Object.keys(V.LOOKS.ifrit).sort(), "every version, and never the normal one (the owner, 2026-12-19)");
});

test("raid-only things are new: no Adventure guardian's move, colour or picture is changed (agreed with the foes chat)", () => {
  const guardianMoves = new Set(Object.values(GUARDIANS).flatMap((x) => x.moves));
  for (const m of BOSS_MOVES.filter((x) => x.mood)) {
    assert.ok(!guardianMoves.has(m.id), `${m.id} is no guardian's`);
    assert.equal(moveBoss(m.id), null, "no boss has a mood's move in its own moves");
  }
  for (const boss of Object.keys(V.LOOKS)) {
    assert.ok(RAID_BOSSES[boss] && BOSS_LOOK[boss], boss);
    for (const look of Object.keys(V.LOOKS[boss])) {
      assert.ok(V.lookColours(boss, look), `${boss}/${look} has its own colours, under a new key`);
      for (const [from, to] of Object.entries(V.LOOKS[boss][look].swap || {})) assert.match(from + to, /^#[0-9a-f]{6}#[0-9a-f]{6}$/);
    }
  }
  assert.equal(V.lookColours("marid", "base"), null, "today's colours are BOSS_LOOK's, unchanged");
  for (const boss of Object.keys(V.LOOKS)) assert.ok(existsSync(new URL(`../../web/game-art/boss/${boss}/idle.png`, import.meta.url)), "today's drawing stays where it is");
});

test("off (the prototype not on): no mood, today's colours; on: the seed's", () => {
  const off = battle({ seed: seedFor("enraged") });
  assert.equal(off.mood, null);
  assert.equal(off.look, "base");
  const s = seedFor("enraged");
  const on = battle({ seed: s, variants: true });
  assert.equal(on.mood, "enraged");
  assert.equal(on.look, V.lookFor("marid", s));
  assert.equal(on.boss.max, Math.round(off.boss.max * V.MOODS.enraged.hp), "Enraged: less health");
  assert.equal(CB.view(on, "p0").raid.mood, "enraged");
});

test("the host's picture carries the mood and the colours; a guest takes them, and a bad one is ignored", () => {
  const host = battle({ seed: seedFor("echoing"), variants: true });
  const guest = battle({ seed: seedFor("swarming") });
  const snap = JSON.parse(JSON.stringify(CB.snapshot(host)));
  CB.applySnapshot(guest, snap, "p1");
  assert.equal(guest.mood, "echoing");
  assert.equal(guest.look, host.look);
  CB.applySnapshot(guest, { ...snap, mood: "lava_lord", look: "../../etc" }, "p1");
  assert.equal(guest.mood, null);
  assert.equal(guest.look, host.look);
  const calm = battle({ seed: seedFor(null) });
  CB.applySnapshot(guest, JSON.parse(JSON.stringify(CB.snapshot(calm))), "p1");
  assert.equal(guest.mood, null, "a host without the prototype: no mood");
});

const HOUR = 3600000;
/** The day a player `zone` hours from world time sees at `at`, as the app's own local dates count it. */
const bossThere = (at, zone) => { const d = new Date(at + zone * HOUR); return raidBossOfDay(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12)); };

test("a raid boss is never the normal one: no boss, day, week or seed gives it (the owner, 2026-12-19)", () => {
  for (const boss of raidTurns()) {
    assert.ok(V.versionsOf(boss).length, boss);
    for (let s = 0; s < 3000; s++) assert.ok(V.isVersion(boss, V.lookFor(boss, s)), `${boss}, seed ${s}`);
    for (let k = 0; k < 800; k++) assert.ok(V.isVersion(boss, raidVersion(boss, Date.UTC(2026, 11, 1) + k * 7 * HOUR)), `${boss}, ${k}`);
  }
  for (let k = 0; k < 800; k++) { // whatever day or week it is, the boss is one with versions
    const d = new Date(2026, 11, 1 + k, 12);
    for (const boss of [raidBossOfDay(d), raidBossFor(d)]) assert.ok(V.isVersion(boss, raidVersion(boss, +d)), `${boss}, ${d}`);
  }
  assert.ok(!V.isVersion("marid", "base") && !V.isVersion("marid", "__proto__") && !V.isVersion("toString", "base"));
  assert.deepEqual(RAID_TURNS.filter((id) => !V.versionsOf(id).length && raidTurns().includes(id)), [], "a boss with no versions has no turn");
  for (const boss of raidTurns()) { // each time a boss's turn comes it is the next version, so all are seen
    const days = [];
    for (let k = 0; k < raidTurns().length * 6; k++) { const at = Date.UTC(2027, 0, 1 + k, 12); if (bossThere(at, 0) === boss) days.push(raidVersion(boss, at)); }
    assert.equal(new Set(days.slice(0, 3)).size, V.versionsOf(boss).length, `${boss}: ${days}`);
    assert.deepEqual(days.slice(3, 6), days.slice(0, 3));
  }
});

test("everyone in a raid is shown the same version, in any time zone and across midnight", () => {
  for (let h = 0; h < 24 * 24; h++) {
    const at = Date.UTC(2026, 11, 19) + h * HOUR + 30 * 60000;
    for (let zone = -12; zone <= 14; zone++) {
      const boss = bossThere(at, zone); // the raid this player opens now
      const version = raidVersion(boss, at);
      for (const later of [0, 3 * 60000, HOUR]) // (others join, it gathers for three minutes, the battle starts)
        assert.equal(raidVersion(boss, at + later), version, `${boss} opened at ${new Date(at).toISOString()} in UTC${zone}`);
      // and it's the one their own day shows all day long, as "Tomorrow's boss" promised the day before
      const local = new Date(at + zone * HOUR), noon = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 12) - zone * HOUR;
      assert.equal(raidVersion(boss, noon), version, `${boss} at ${new Date(at).toISOString()} in UTC${zone}: the day's own`);
    }
  }
});

test("the battle comes in the version the preview showed, on every device; an older app's \"base\" becomes a version", () => {
  for (const boss of raidTurns()) for (const look of V.versionsOf(boss)) {
    const host = battle({ boss, look, seed: 77, variants: true }), guest = battle({ boss, look, seed: 77, variants: true });
    assert.equal(CB.view(host, "p0").raid.look, look);
    CB.applySnapshot(guest, JSON.parse(JSON.stringify(CB.snapshot(host))), "p1");
    assert.equal(CB.view(guest, "p1").raid.look, look);
    for (const old of ["base", undefined, null, 7, "__proto__", "../../etc"]) { // (a host on an app from before this)
      CB.applySnapshot(guest, { ...JSON.parse(JSON.stringify(CB.snapshot(host))), look: old }, "p1");
      assert.equal(CB.view(guest, "p1").raid.look, look, `${old}`);
    }
    assert.ok(V.isVersion(boss, battle({ boss, look: "base", seed: 5, variants: true }).look), "asked for the normal one: a version all the same");
  }
});

test("a raid boss goes by its main name everywhere: no version name is shown or translated (the owner, 2026-12-19)", () => {
  const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
  // The versions are ids with colours, and nothing turns one into words.
  for (const [boss, looks] of Object.entries(V.LOOKS)) for (const [look, l] of Object.entries(looks)) assert.deepEqual(Object.keys(l).filter((k) => k !== "swap"), [], `${boss}/${look} has no name`);
  assert.equal(V.versionName, undefined);
  // The names they once had. Three are also other things' names (a move, a season, a land), so those may still be translated.
  const gone = ["Whiteout", "Burning pages", "Stolen gold", "Sea-glass", "Night bottle", "Blue flame", "Ghost flame", "White-hot", "Moonlit", "Rose thorn", "Ashen", "Drowned"];
  const all = [...gone, "Thunderhead", "Autumn", "Desert"];
  assert.equal(all.length, Object.values(V.LOOKS).reduce((n, l) => n + Object.keys(l).length, 0), "a new version: no name for it either");
  const screens = ["raid-ui.js", "friends-game.js", "gamemenus.js", "livebattle-ui.js", "crowdbattle.js", "raidlive.js", "raid.js", "raidpic.js", "raidvariants.js"];
  for (const f of screens) {
    const src = read(`web/js/game/${f}`);
    for (const n of all) assert.ok(!new RegExp(`["'\`]${n}["'\`]`).test(src), `${f}: "${n}"`);
    // Nor may a screen put the version's id into words beside the name: it is for the picture and the battle's colours (a quiz's "version" is the heavy hit's).
    for (const line of src.split("\n")) assert.ok(!/(textContent|innerText|ariaLabel|aria-label|\.alt|\.title)\b[^;]*(?<!quiz\.)\b(version|look|raidVersion|versionOf)\b/.test(line), `${f}: ${line.trim()}`);
    assert.ok(!/bossName\([^()]*,|fullName/.test(src), `${f}: the name takes only the boss`);
  }
  const listed = [...JSON.parse(read("tools/i18n/strings.json")).map((x) => x.k), ...read("tools/i18n/extra.txt").split("\n")];
  for (const n of gone) assert.ok(!listed.includes(n), `"${n}" is not in the text to translate`);
  for (const f of readdirSync(new URL("../../web/i18n/", import.meta.url)).filter((x) => x.endsWith(".json"))) {
    const words = JSON.parse(read(`web/i18n/${f}`));
    for (const n of gone) assert.ok(!Object.hasOwn(words, n), `${f}: "${n}"`);
  }
});

test("every version has its four pictures, and the raid screens use no picture of the normal boss", () => {
  for (const boss of Object.keys(V.LOOKS)) for (const look of V.versionsOf(boss)) {
    assert.equal(V.raidSheets(boss, look).length, 4);
    for (const f of V.raidSheets(boss, look)) {
      const png = readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url));
      assert.equal(png.readUInt32BE(16) % png.readUInt32BE(20), 0, `${f}: square frames side by side`);
      if (f.endsWith("idle.png")) assert.equal(png.readUInt32BE(16) / png.readUInt32BE(20), 4, `${f}: four frames, as app.css .boss-version plays them`);
    }
  }
  assert.deepEqual(V.raidSheets("marid", "base"), []);
  const src = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");
  for (const f of ["raid-ui.js", "gamemenus.js", "battle-ui.js", "raidpic.js"]) assert.ok(!/boss\/[^"`']*_idle\.png/.test(src(f)), `${f} shows no normal boss`);
  assert.match(src("raid-ui.js"), /battle\(raid, vocab, versionOf\(raid\.boss\)\)/, "the battle gets the version the gathering showed");
  assert.match(src("raid-ui.js"), /look: raidVersion\(bossId\)/, "and the practice the Raid block's");
  assert.match(src("livebattle-ui.js"), /if \(RAID && !ADV\) return null;/, "in a raid, its version or nothing");
});

const run = (b, s) => { const ev = []; for (let t = 0; t < s; t += 0.05) ev.push(...CB.step(b, 0.05)); return ev; };

test("Swarming: every so often a chaser after each player, in the boss's element; Restless: it jumps", () => {
  const sw = battle({ seed: seedFor("swarming"), variants: true });
  sw.nextBossAt = 1e9; sw.nextMeaningAt = 1e9;
  run(sw, V.MOODS.swarming.every + 0.2);
  const chasers = sw.zones.filter((z) => z.move === "swarm_chaser");
  assert.equal(chasers.length, 2, "one each");
  assert.ok(chasers.every((z) => z.element === "spark"), "the Marid's element");
  assert.ok(bossMove("swarm_chaser").homing);
  const re = battle({ seed: seedFor("restless"), variants: true });
  re.nextBossAt = 1e9; re.nextMeaningAt = 1e9;
  const at = { x: re.boss.x, y: re.boss.y };
  const ev = run(re, V.MOODS.restless.every + 0.2);
  const hop = ev.find((e) => e.kind === "boss-hop");
  assert.ok(hop, "it jumps");
  assert.deepEqual({ x: hop.x0, y: hop.y0 }, at);
  assert.ok(Math.hypot(re.boss.x - at.x, re.boss.y - at.y) > 10);
});

test("Echoing: an attack can land again on the same spot a moment later; Frostbound: longer warnings, slower, harder hits", () => {
  const ec = battle({ seed: seedFor("echoing"), variants: true, rand: () => 0 });
  CB.openZones(ec, "stopper_slam");
  const [first, again] = ec.zones;
  assert.ok(again && again.echo, "an echo");
  assert.equal(again.x, first.x);
  assert.equal(first.t - again.t, V.MOODS.echoing.after);
  const fr = battle({ seed: seedFor("frostbound"), variants: true });
  CB.openZones(fr, "stopper_slam");
  const plain = battle({});
  CB.openZones(plain, "stopper_slam");
  assert.equal(fr.zones[0].warn, plain.zones[0].warn + V.MOODS.frostbound.warn);
  // its hit: Frostbound's share harder
  const hit = (b) => { const p = b.byId.get("p0"), f = current(p.inst, "me"); const before = f.hp; b.zones = []; CB.openZones(b, "stopper_slam"); Object.assign(b.zones[0], { x: f.x, y: f.y - 4, t: b.zones[0].warn }); b.boss.atk = 25; run(b, 0.05); return before - f.hp; };
  const a = hit(battle({ seed: seedFor("frostbound"), variants: true }, 3)), c = hit(battle({}, 3));
  assert.ok(a > c, `harder: ${a} > ${c}`);
  assert.equal(hit(battle({ seed: seedFor("frostbound"), variants: true })), hit(battle({})), "not for 1 or 2 players (a solo raid stays about as winnable)");
});

// ---------- each boss's own trick at half health (decision 5 A) ----------
const tricky = (boss, n = 2, variants = true) => {
  const b = CB.newCrowdBattle({ players: Array.from({ length: n }, (_, i) => ({ id: "p" + i, team: [g(3 + i)], cards: 50 })), map: field(), boss, me: "p0", seed: 5, variants, ask: () => ({ uid: "x", prompt: "", sentence: "", options: ["a", "b", "c", "d"], answer: 1 }) });
  b.nextBossAt = 1e9; b.nextMeaningAt = 1e9;
  b.boss.hp = Math.floor(b.boss.max * 0.49);
  CB.step(b, 0.05);
  return b;
};
/** Stand player `id` by spot k and answer its question (right or wrong). */
const answerAt = (b, id, k, right = true) => {
  const p = b.byId.get(id), f = current(p.inst, "me"), st = b.shield.stones[k];
  Object.assign(f, { x: st.x, y: st.y }); p.stoneWait = 0;
  CB.step(b, 0.05);
  assert.ok(p.stone, `${id} is asked at spot ${k}`);
  return CB.answer(b, id, right ? p.stone.q.answer : (p.stone.q.answer + 1) % p.stone.q.options.length);
};

test("each boss its own trick with the prototype on; the word stones for all without it, and for The Forgetting", () => {
  assert.deepEqual(Object.fromEntries(Object.keys(V.TRICKS).map((k) => [k, tricky(k).shield.kind])), V.TRICKS);
  for (const k of Object.keys(V.TRICKS)) assert.equal(tricky(k, 2, false).shield.kind, "stones", k);
  assert.equal(tricky("ifrit").shield.stones.length, 3);
  assert.equal(tricky("marid").shield.stones.length, 1);
  assert.equal(tricky("nasnas").shield.stones.length, 2);
  for (const k of Object.keys(V.TRICK_TEXT)) for (const w of ["start", "who", "ok", "lit", "guard", "help"]) assert.ok(V.TRICK_TEXT[k][w], `${k}.${w}`);
});

test("lanterns: all three lit at once break the fire; a lantern goes out after its time", () => {
  const b = tricky("ifrit", 3);
  answerAt(b, "p0", 0); answerAt(b, "p1", 1);
  assert.deepEqual(b.shield.stones.map((s) => s.lit), [true, true, false]);
  let ev = [];
  for (let t = 0; t < V.TRICK.lanterns.lasts + 0.2; t += 0.05) ev.push(...CB.step(b, 0.05));
  assert.ok(ev.some((e) => e.kind === "stone-out"), "they go out");
  assert.ok(b.shield.stones.every((s) => !s.lit));
  answerAt(b, "p0", 0); answerAt(b, "p1", 1); ev = answerAt(b, "p2", 2);
  assert.ok(ev.some((e) => e.kind === "shield-break") && !b.shield && b.stunUntil > b.time);
});

test("the bottle: enough right answers in time seal it; too slow and it bursts, starting over", () => {
  const b = tricky("marid", 2);
  const need = b.shield.need;
  assert.equal(need, V.TRICK.bottle.need(2));
  answerAt(b, "p0", 0); answerAt(b, "p1", 0);
  assert.equal(b.shield.n, 2);
  let ev = [];
  for (let t = 0; t < V.TRICK.bottle.window * V.TRICK.bottle.few + 0.5; t += 0.05) ev.push(...CB.step(b, 0.05));
  assert.ok(ev.some((e) => e.kind === "bottle-fail") && ev.some((e) => e.kind === "boss-move" && e.move === "bottled_storm"), "it bursts");
  assert.equal(b.shield.n, 0);
  answerAt(b, "p1", 0, false);
  assert.equal(b.shield.n, 0, "a wrong answer doesn't count");
  for (let i = 0; i < need; i++) ev = answerAt(b, i % 2 ? "p1" : "p0", 0);
  assert.ok(ev.some((e) => e.kind === "shield-break") && !b.shield);
});

test("the shadows: one is real, known to the host alone; a right answer by a false one clears it, by the real one breaks it", () => {
  const b = tricky("silat", 2);
  const real = b.shieldReal, fake = (real + 1) % 3;
  assert.ok(!JSON.stringify(CB.snapshot(b)).includes("Real"), "not in the picture the guests get");
  let ev = answerAt(b, "p0", fake);
  assert.ok(ev.some((e) => e.kind === "copy-fake") && b.shield.stones[fake].lit);
  ev = answerAt(b, "p1", real);
  assert.ok(ev.some((e) => e.kind === "shield-break") && !b.shield);
});

test("the two halves: both lit at once; the guests get the trick, its count and its times", () => {
  const b = tricky("nasnas", 2);
  const [a, c] = b.shield.stones;
  assert.ok(Math.hypot(a.x - c.x, a.y - c.y) > 200, "far apart");
  answerAt(b, "p0", 0);
  const guest = tricky("nasnas", 2, false);
  CB.applySnapshot(guest, JSON.parse(JSON.stringify(CB.snapshot(b))), "p1");
  assert.equal(guest.shield.kind, "halves");
  assert.ok(guest.shield.stones[0].lit && guest.shield.stones[0].until > guest.time);
  assert.equal(CB.view(guest, "p1").raid.trick, "halves");
  const ev = answerAt(b, "p1", 1);
  assert.ok(ev.some((e) => e.kind === "shield-break"));
  CB.applySnapshot(guest, { ...JSON.parse(JSON.stringify(CB.snapshot(tricky("marid", 2)))) }, "p1");
  assert.equal(guest.shield.kind, "bottle");
  CB.applySnapshot(guest, { ...JSON.parse(JSON.stringify(CB.snapshot(b))), shield: { kind: "lava", stones: [{ x: 1, y: 1 }] } }, "p1");
  assert.equal(guest.shield.kind, "stones", "an unknown trick: the stones");
});

// Stage 3: each boss's raid-only attacks (raid_variants).
const calmFight = (boss, n = 2, variants = true) => {
  const b = CB.newCrowdBattle({ players: Array.from({ length: n }, (_, i) => ({ id: "p" + i, team: [g(3 + i)], cards: 50 })), map: field(), boss, me: "p0", seed: 5, variants });
  b.nextBossAt = 1e9; b.nextMeaningAt = 1e9; b.mood = null;
  for (const p of b.players) p.auto = false;
  return b;
};
const at = (b, id) => current(b.byId.get(id).inst, "me");

test("each boss's raid-only attacks: new ids of its own, never a guardian's, only in raids with the prototype on", () => {
  const guardianMoves = new Set(Object.values(GUARDIANS).flatMap((x) => x.moves));
  for (const [boss, ids] of Object.entries(V.RAID_EXTRA)) {
    assert.equal(ids.length, 2, boss);
    for (const id of ids) {
      const m = bossMove(id);
      assert.ok(m, id);
      assert.equal(m.raid, boss, `${id} is the ${boss}'s`);
      assert.equal(moveBoss(id), boss);
      assert.ok(!guardianMoves.has(id), `${id} is no guardian's`);
      assert.ok(!RAID_BOSSES[boss].moves.includes(id) && RAID_BOSSES[boss].rage !== id, `${id} stays out of the moves Adventure shares`);
    }
    assert.deepEqual(calmFight(boss).extra, ids);
    assert.deepEqual(calmFight(boss, 2, false).extra, []);
  }
  // they turn up among its attacks, and never without the prototype
  const pick = (extra) => { const seen = new Set(); let r = 1; const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 600; i++) seen.add(nextBossMove({ id: "nasnas", hp: 100, max: 100 }, rand, null, 0, extra)); return seen; };
  assert.ok(V.RAID_EXTRA.nasnas.every((id) => pick(V.RAID_EXTRA.nasnas).has(id)));
  assert.ok(V.RAID_EXTRA.nasnas.every((id) => !pick([]).has(id)));
});

test("Chain Lightning strikes only players who stand close together", () => {
  const b = calmFight("marid", 3);
  Object.assign(at(b, "p0"), { x: 300, y: 300 }); Object.assign(at(b, "p1"), { x: 340, y: 300 }); Object.assign(at(b, "p2"), { x: 600, y: 300 });
  const hp = ["p0", "p1", "p2"].map((id) => at(b, id).hp);
  CB.openZones(b, "chain_lightning");
  for (let i = 0; i < 60; i++) { for (const id of ["p0", "p1", "p2"]) Object.assign(at(b, id), { x: { p0: 300, p1: 340, p2: 600 }[id], y: 300 }); CB.step(b, 0.05); }
  const now = ["p0", "p1", "p2"].map((id) => at(b, id).hp);
  assert.ok(now[0] < hp[0] && now[1] < hp[1], "the two side by side are struck");
  assert.equal(now[2], hp[2], "the one standing apart is not");
});

test("a burning zone (stay) catches whoever walks into it after it lands; a repeating one lands again where each player went", () => {
  const b = calmFight("ifrit", 3);
  Object.assign(at(b, "p0"), { x: 200, y: 200 }); Object.assign(at(b, "p1"), { x: 260, y: 200 }); Object.assign(at(b, "p2"), { x: 230, y: 240 });
  CB.openZones(b, "lantern_wall");
  const wall = b.zones.find((z) => z.move === "lantern_wall");
  assert.equal(wall.stay, 4);
  const pair = calmFight("ifrit", 2);
  CB.openZones(pair, "lantern_wall");
  assert.equal(pair.zones.find((z) => z.move === "lantern_wall").stay, 2, "half as long for 1 or 2 players");
  const away = { x: wall.x + wall.dy * 120, y: wall.y - wall.dx * 120 + 8 };
  for (const id of ["p0", "p1", "p2"]) Object.assign(at(b, id), away);
  const hp = at(b, "p0").hp;
  for (let t = 0; t < wall.warn + 1; t += 0.05) { for (const id of ["p0", "p1", "p2"]) Object.assign(at(b, id), away); CB.step(b, 0.05); }
  assert.equal(at(b, "p0").hp, hp, "clear of it as it lands");
  const mid = { x: wall.x + wall.dx * wall.len / 2, y: wall.y + wall.dy * wall.len / 2 + 8 };
  for (let t = 0; t < 0.5; t += 0.05) { Object.assign(at(b, "p0"), mid); Object.assign(at(b, "p1"), away); Object.assign(at(b, "p2"), away); CB.step(b, 0.05); }
  assert.ok(at(b, "p0").hp < hp, "walking into it while it burns hurts");

  const n = calmFight("nasnas", 2);
  CB.openZones(n, "shadow_step");
  assert.equal(n.zones.filter((z) => z.move === "shadow_step").length, 6, "three landings for each of two players");
  assert.ok(n.zones.some((z) => z.t < 0), "the later ones wait");
});

test("snapshots carry a zone's stay and the chain shape", () => {
  const b = calmFight("ifrit", 3);
  CB.openZones(b, "flame_pillars");
  CB.openZones(b, "lantern_wall");
  const guest = calmFight("ifrit", 3);
  CB.applySnapshot(guest, JSON.parse(JSON.stringify(CB.snapshot(b))));
  assert.ok(guest.zones.length && guest.zones.every((z) => z.stay === 2.5 || z.stay === 4));
  const m = calmFight("marid", 2);
  CB.openZones(m, "chain_lightning");
  const g2 = calmFight("marid", 2);
  CB.applySnapshot(g2, JSON.parse(JSON.stringify(CB.snapshot(m))));
  assert.equal(g2.zones[0].kind, "chain");
});

test("the older weekly guild raid: never the normal boss, one version all week, and every version in turn", () => {
  const seen = new Map(), monday = (w) => new Date(2026, 11, 21 + 7 * w, 0, 5); // (a Monday, just after midnight)
  for (let w = 0; w < raidTurns().length * 6; w++) {
    const first = guildRaidBoss(monday(w));
    assert.ok(V.isVersion(first.id, first.version), `${first.id} ${first.version}`);
    for (let h = 0; h < 7 * 24; h += 5) { // (any day, any hour: what a guild-mate sees is what I see)
      const at = monday(w); at.setHours(at.getHours() + h);
      assert.deepEqual(guildRaidBoss(at), first, String(at));
    }
    assert.notEqual(guildRaidBoss(monday(w + 1)).id, first.id, "a new boss on Monday");
    seen.set(first.id, [...(seen.get(first.id) || []), first.version]);
  }
  for (const boss of raidTurns()) {
    const list = seen.get(boss), n = V.versionsOf(boss).length;
    assert.equal(new Set(list.slice(0, n)).size, n, `${boss}: every version before one comes again`);
  }
  const friends = readFileSync(new URL("../../web/js/game/friends-game.js", import.meta.url), "utf8");
  assert.doesNotMatch(friends, /_idle\.png|_down\.png|weeklyBoss/, "no normal boss's picture");
  assert.equal((friends.match(/guildRaidBoss\(now\)/g) || []).length, 2, "with a guild and without one");
});
