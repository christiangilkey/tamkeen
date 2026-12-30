// Adventure mode's items and Item book (prototype "adventure"; game/ADVENTURE-PLAN.md section 5, WORLD-BIBLE.md
// section 5): advitems.js (the items, stacking, chests, relics, the hooks) and advbook.js (what a run leaves behind).
import "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as I from "../../web/js/game/advitems.js";
import * as B from "../../web/js/game/advbook.js";
import { rng } from "../../web/js/game/genome.js";

const src = (p) => readFileSync(new URL(`../../web/js/${p}`, import.meta.url), "utf8");
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);
const fixed = (...xs) => { let i = 0; return () => xs[Math.min(i++, xs.length - 1)]; };

test("the starter items are all there, in their tiers (13 / 14 / 8 / 6 / 6 / 4), after the owner's removals (2026-12-13)", () => {
  const n = (t) => I.itemsOfTier(t).length;
  assert.deepEqual([n("common"), n("uncommon"), n("legendary"), n("guardian")], [13, 14, 8, 6]); // (Full stop and Jumbled letters joined the Uncommons when adv_status was released, 2026-12-14) (Steady hands went 2026-12-12; the Capsule pouch and the Muffle scarf went and the Bright button became an Uncommon, 2026-12-13)
  assert.equal(n("fog"), 6);
  assert.equal(n("echo"), 4);
  assert.equal(I.ITEMS.filter(I.inPlay).length - n("echo") - 1, 46, "the plan's 46, plus the Unwritten page, less the Capsule pouch and the Muffle scarf, plus Full stop and Jumbled letters");
  assert.equal(new Set(I.ITEM_IDS).size, I.ITEMS.length, "ids are unique");
  assert.equal(I.relicsInPlay().length, 6); // (the Wayfarer's whistle waits behind prototype adv_jump)
  for (const i of I.ITEMS) {
    assert.ok(I.TIERS[i.tier], `${i.id} has a tier`);
    assert.ok(/^[a-z_]{3,24}$/.test(i.id), i.id);
    for (const k of ["name", "text", "lore"]) assert.ok(typeof i[k] === "string" && i[k].length > 2, `${i.id} has a ${k}`);
    assert.ok(["add", "less", "mult", "fewer", "uses", "longer"].includes(i.stack), `${i.id} stacks a known way`);
    if (i.tier === "fog") assert.ok(i.price, `${i.id} (Fog-touched) has a price`);
    if (i.tier === "echo") assert.ok(I.itemById(i.partner) && I.itemById(i.partner).tier === "common", `${i.id} replaces a Common`);
    if (i.tier === "guardian") assert.ok(i.guardian, `${i.id} names its guardian`);
  }
});

test("tier colours are Resurrect 64, and Fog-touched is the palette's violet, never the app's plum", () => {
  const pal = readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").split(/\r?\n/)
    .filter((l) => /^\s*\d+\s+\d+\s+\d+/.test(l)).map((l) => "#" + l.trim().split(/\s+/).slice(0, 3).map((x) => (+x).toString(16).padStart(2, "0")).join(""));
  for (const [id, t] of Object.entries(I.TIERS)) { assert.ok(pal.includes(t.colour), `${id} ${t.colour}`); assert.ok(pal.includes(t.dark), `${id} ${t.dark}`); }
  assert.equal(I.TIERS.fog.colour, "#a884f3");
});

test("stacking: adds up, less each time (never 100%), multiplies, and the special ways", () => {
  const S = (id, k) => I.stacked(I.itemById(id), k);
  near(S("pebble_charm", 3), 0.18);
  near(S("lucky_feather", 1), 1 - 1 / 1.11);
  assert.ok(S("lucky_feather", 1000) < 1, "never certain");
  assert.ok(S("lucky_feather", 2) - S("lucky_feather", 1) < S("lucky_feather", 1), "each copy adds less");
  near(S("cooling_leaf", 2), 0.94 ** 2);
  near(S("cooling_leaf", 0), 1);
  near(S("storm_crown", 1), 1.5);
  near(S("storm_crown", 3), 3.5, 1e-9); // +100% a copy
  near(S("twin_shadow", 2), 0.9);
  assert.deepEqual([1, 2, 3, 4, 9].map((k) => S("glyph_chalk", k)), [5, 4, 3, 2, 2], "fewer glyphs, never under 2");
  near(S("heralds_horn", 3), 12);
  assert.equal(I.amount({}, "pebble_charm"), 0);
  assert.equal(I.amount({ pebble_charm: "x" }, "pebble_charm"), 0);
});

test("an Echo turns every copy of its partner into it, and a partner picked up later becomes the Echo too", () => {
  const items = { pebble_charm: 3, kettle: 1 };
  assert.equal(I.addItem(items, "echo_pebble"), "echo_pebble");
  assert.deepEqual(items, { echo_pebble: 4, kettle: 1 });
  assert.equal(I.addItem(items, "pebble_charm"), "echo_pebble");
  assert.equal(items.echo_pebble, 5);
  assert.equal(items.pebble_charm, undefined);
  assert.equal(I.addItem(items, "nope"), null);
  assert.equal(I.itemCount(items), 6);
});

test("chests follow the plan's odds; the guardian gives its own item about 15% of the time", () => {
  const r = rng(11);
  const tally = { common: 0, uncommon: 0, legendary: 0 };
  for (let i = 0; i < 20000; i++) tally[I.rollTier("satchel", r)]++;
  near(tally.common / 20000, 0.79, 0.02);
  near(tally.uncommon / 20000, 0.2, 0.02);
  assert.ok(tally.legendary > 80 && tally.legendary < 400);
  for (let i = 0; i < 200; i++) assert.ok(["uncommon", "legendary"].includes(I.rollTier("big", r)));
  let own = 0;
  for (let i = 0; i < 4000; i++) { const id = I.guardianDrop("silat", r); if (id === "silat_thorn") own++; else assert.equal(I.itemById(id).tier, "uncommon"); }
  near(own / 4000, 0.15, 0.03);
  assert.equal(I.itemById(I.rollFogTouched(r)).tier, "fog");
  assert.equal(I.rollEcho(r, { kettle: 2 }), "echo_kettle", "a jar's Echo turns something held when it can");
  assert.equal(I.rollChest("satchel", fixed(0.1, 0.5, 0.99), { wayfarers_pack: 0 }).length, 1);
  assert.equal(I.rollChest("satchel", fixed(0.1, 0.5, 0.0, 0.1, 0.5), { wayfarers_pack: 9 }).length, 2, "the Wayfarer's pack: two");
});

test("stat items change a creature's numbers from its own (and the Scholar's quill counts real cards, up to 30)", () => {
  const base = { max: 100, atk: 20, def: 20, spd: 20 };
  assert.deepEqual(I.applyItems(base, {}), { max: 100, atk: 20, def: 20, spd: 20 });
  const s = I.applyItems(base, { thick_hide: 2, pebble_charm: 1, quick_sandals: 1, geode_core: 1 });
  assert.equal(s.max, 116);
  near(s.atk, 21.2);
  near(s.def, 24);
  near(s.spd, 23.08); // (the walk itself, 60 + 2.5 x the speed number, x 1.07: Quick sandals' "+7% walking speed")
  for (const n of [1, 3, 5]) near((60 + 2.5 * I.applyItems(base, { quick_sandals: n }).spd) / (60 + 2.5 * base.spd), 1 + 0.07 * n);
  near(I.applyItems(base, { quick_sandals: 2, scholars_quill: 1 }, { cards: 10 }).spd, ((60 + 2.5 * 24) * 1.14 - 60) / 2.5); // (the quill still raises the number itself)
  near(I.applyItems(base, { scholars_quill: 1 }, { cards: 10 }).atk, 24);
  near(I.applyItems(base, { scholars_quill: 1 }, { cards: 99 }).atk, 32, 1e-9);
  const glass = I.applyItems(base, { glass_lantern: 1 });
  assert.equal(glass.max, 50);
  near(glass.atk, 40);
  near(I.applyItems(base, { unwritten_page: 1 }, { beaten: { inkling: 5, thornhog: 5 } }).atk, 24);
  const st = I.newItemState();
  near(I.liveStats(st, { root_boots: 2 }, s, { still: 1.2 }).def, 24 * 1.2);
  near(I.liveStats(st, { root_boots: 2 }, s, { still: 0.5 }).def, 24);
});

test("on hit: ink, burning, Storm crown every 4th, Echo bell on held moves, Twin shadow, Static coil, the guardians'", () => {
  const st = I.newItemState();
  near(I.onHit(st, { ink_drop: 2 }, { dmg: 10, rand: () => 0.99 }).dmg, 11);
  assert.ok(I.onHit(I.newItemState(), { tinder_pouch: 1 }, { dmg: 10, rand: () => 0.01 }).fx.some((f) => f.do === "burn"));
  assert.ok(!I.onHit(I.newItemState(), { tinder_pouch: 1 }, { dmg: 10, rand: () => 0.5 }).fx.some((f) => f.do === "burn"));
  const et = I.onHit(I.newItemState(), { echo_tinder: 1 }, { dmg: 10, heavy: true, rand: () => 0.99 }).fx.find((f) => f.do === "burn");
  assert.equal(et.s, 9, "the Echo of the tinder: held moves always burn, 3 × as long");
  const eh = I.onHit(I.newItemState(), { tinder_pouch: 1, ember_heart: 1 }, { dmg: 10, atk: 20, rand: () => 0 }).fx.find((f) => f.do === "burn");
  near(eh.dps, 8);
  const crown = I.newItemState();
  const bolts = [1, 2, 3, 4, 5, 6, 7, 8].map(() => I.onHit(crown, { storm_crown: 1 }, { dmg: 10, atk: 20, rand: () => 0.9 }).fx.filter((f) => f.do === "bolt").length);
  assert.deepEqual(bolts, [0, 0, 0, 1, 0, 0, 0, 1]);
  assert.ok(I.onHit(I.newItemState(), { echo_bell: 1 }, { dmg: 10, heavy: true }).fx.some((f) => f.do === "ring" && Math.abs(f.dmg - 2) < 1e-9));
  assert.ok(!I.onHit(I.newItemState(), { echo_bell: 1 }, { dmg: 10, heavy: false }).fx.some((f) => f.do === "ring"));
  near(I.onHit(I.newItemState(), { twin_shadow: 1 }, { dmg: 10 }).fx.find((f) => f.do === "copy").dmg, 6);
  assert.ok(I.onHit(I.newItemState(), { static_coil: 1 }, { dmg: 10 }).fx.some((f) => f.do === "arc"));
  const thorn = I.newItemState();
  assert.ok(I.onHit(thorn, { silat_thorn: 1 }, { dmg: 10, time: 10 }).fx.some((f) => f.do === "root"));
  assert.ok(!I.onHit(thorn, { silat_thorn: 1 }, { dmg: 10, time: 14 }).fx.some((f) => f.do === "root"), "once every 8 s");
  assert.ok(I.onHit(thorn, { silat_thorn: 1 }, { dmg: 10, time: 18.5 }).fx.some((f) => f.do === "root"));
  assert.ok(I.onHit(I.newItemState(), { marid_stopper: 1 }, { dmg: 10, heavy: true }).fx.some((f) => f.do === "stun"));
  assert.ok(I.onHit(I.newItemState(), { ifrit_cinder: 1 }, { dmg: 10, heavy: true }).fx.some((f) => f.do === "patch"));
  const pebble = I.newItemState();
  const fifth = [1, 2, 3, 4, 5].map(() => I.onHit(pebble, { echo_pebble: 1 }, { dmg: 10 }).dmg);
  near(fifth[4], 16);
  near(fifth[0], 10);
});

test("on hurt: dodging, thorns back, Leviathan's small hits, Phoenix plume once an area, Moon halo once a fight", () => {
  const st = I.newItemState();
  const d = I.onHurt(st, { lucky_feather: 1, half_shadow: 1 }, { dmg: 10, hp: 50, max: 100, time: 1, rand: () => 0 });
  assert.ok(d.dodged && d.dmg === 0 && d.fx.some((f) => f.do === "unseen"));
  const ef = I.onHurt(I.newItemState(), { echo_feather: 1 }, { dmg: 10, hp: 50, max: 100, rand: () => 0 });
  assert.ok(ef.dodged && ef.fx.some((f) => f.do === "reflect" && f.dmg === 10), "the Echo of the feather sends the hit back");
  assert.ok(I.onHurt(I.newItemState(), { thorn_vest: 1 }, { dmg: 10, hp: 50, max: 100, rand: () => 1 }).fx.some((f) => f.do === "reflect" && Math.abs(f.dmg - 1.5) < 1e-9));
  assert.equal(I.onHurt(I.newItemState(), { leviathan_scale: 1 }, { dmg: 4, hp: 50, max: 100, rand: () => 1 }).dmg, 0);
  assert.equal(I.onHurt(I.newItemState(), { leviathan_scale: 1 }, { dmg: 6, hp: 50, max: 100, rand: () => 1 }).dmg, 6);
  const ph = I.newItemState();
  const up = I.onHurt(ph, { phoenix_plume: 1 }, { dmg: 60, hp: 50, max: 100, rand: () => 1 });
  assert.ok(up.dmg === 0 && up.fx.some((f) => f.do === "revive" && f.hp === 0.4));
  assert.equal(I.onHurt(ph, { phoenix_plume: 1 }, { dmg: 60, hp: 50, max: 100, rand: () => 1 }).dmg, 60, "only once an area for one copy");
  const halo = I.newItemState();
  assert.ok(I.onHurt(halo, { moon_halo: 1 }, { dmg: 30, hp: 50, max: 100, rand: () => 1 }).fx.some((f) => f.do === "slow_time"));
  assert.ok(!I.onHurt(halo, { moon_halo: 1 }, { dmg: 5, hp: 20, max: 100, rand: () => 1 }).fx.some((f) => f.do === "slow_time"));
  I.newFight(halo, { moon_halo: 1 });
  assert.ok(I.onHurt(halo, { moon_halo: 1 }, { dmg: 5, hp: 20, max: 100, rand: () => 1 }).fx.some((f) => f.do === "slow_time"), "ready again next fight");
});

test("wins, swaps, faints, letters, answers and the moment-to-moment items", () => {
  const st = I.newItemState();
  near(I.onWin(st, { kettle: 2 }).find((f) => f.do === "heal").frac, 0.16);
  near(I.onWin(st, { echo_kettle: 1 }, { left: 5 }).find((f) => f.do === "heal").frac, 0.1);
  const h = I.onWin(st, { heralds_horn: 1 }, { time: 10 });
  assert.ok(h.some((f) => f.do === "buff"));
  near(I.liveStats(st, { heralds_horn: 1 }, { atk: 20, def: 20, spd: 20 }, { time: 12 }).atk, 25);
  near(I.liveStats(st, { heralds_horn: 1 }, { atk: 20, def: 20, spd: 20 }, { time: 17 }).atk, 20);
  assert.equal(I.onSwap(I.newItemState(), { tide_shell: 1 }, { max: 100 })[0].hp, 10);
  const sw = I.newItemState();
  I.onFaint(sw, { second_wind: 1 });
  assert.equal(I.onSwap(sw, { second_wind: 1 }, { max: 100 })[0].hp, 20);
  assert.equal(I.onSwap(sw, { second_wind: 1 }, { max: 100 }).length, 0, "only the next one in");
  assert.ok(I.onSwap(I.newItemState(), { leviathan_wake: 1 }, { max: 100 }).some((f) => f.do === "wave"));
  near(I.onLetters({ moth_jar: 3 })[0].frac, 0.03);
  near(I.onCapsule({ wanderers_lantern: 1 })[0].frac, 0.05);
  assert.ok(I.newFight(I.newItemState(), { wanderers_lantern: 1 }).some((f) => f.do === "capsule"));
  const g = I.newItemState();
  const glyphs = [1, 2, 3, 4, 5].map(() => I.onAnswer(g, { glyph_chalk: 1 }, { right: true }).length);
  assert.deepEqual(glyphs, [0, 0, 0, 0, 1]);
  assert.equal(I.onAnswer(g, { glyph_chalk: 1 }, { right: false }).length, 0);
  near(I.tickHeal({ seed_of_ages: 1 }, { dt: 2, fighting: true }), 0.03);
  assert.equal(I.tickHeal({ seed_of_ages: 1 }, { dt: 2, fighting: false }), 0);
});

test("the multipliers, and the Fog-touched prices", () => {
  near(I.cdMult({ cooling_leaf: 1 }), 0.94);
  near(I.holdMult({}), 1);
  assert.ok(I.holdMult({ whetstone: 2 }) < 1);
  assert.equal(I.quizSeconds({}), 5);
  assert.equal(I.quizSeconds({ collectors_jar: 1 }), 3);
  near(I.costMult({ whispering_map: 1 }), 1.5);
  assert.ok(I.costMult({ bargain_ribbon: 1 }) < 1);
  assert.equal(I.mapLevel({}), 0);
  assert.equal(I.mapLevel({ trail_map: 1 }), 1);
  assert.equal(I.mapLevel({ trail_map: 5 }), 2);
  assert.equal(I.mapLevel({ whispering_map: 1 }), 3);
  assert.equal(I.healMult({ hollow_bell: 1 }, "ground"), 0, "the Hollow bell: ground never heals you");
  assert.equal(I.healMult({ hollow_bell: 1 }), 2);
  assert.equal(I.healMult({ spring_water: 1 }, "ground"), 2);
  near(I.groundHurtMult({ spring_water: 1 }), 0.5);
  near(I.clockMult({ unwritten_page: 1 }), 1.3);
  assert.ok(I.hushed({ hush_stone: 1 }));
  assert.ok(I.seesInside({ fog_lantern: 1 }));
});

test("relics: one at a time, used on their button, then a cooldown", () => {
  const st = I.newItemState();
  assert.equal(I.relicWait(st, 0), null);
  assert.deepEqual(I.useRelic(st, 0), []);
  I.takeRelic(st, "brazier_flask", 100);
  assert.equal(I.relicWait(st, 100), 0, "ready at once");
  assert.deepEqual(I.useRelic(st, 100), [{ do: "heal", frac: 0.3 }]);
  assert.deepEqual(I.useRelic(st, 120), [], "cooling down");
  near(I.relicWait(st, 120), 25);
  assert.equal(I.takeRelic(st, "rope", 130), "brazier_flask", "the new one takes the old one's place");
  assert.ok(I.useRelic(st, 130).some((f) => f.do === "flee"));
  for (const r of I.RELICS) { const s = I.newItemState(); I.takeRelic(s, r.id, 0); assert.ok(I.useRelic(s, 0, { atk: 20 }).length, `${r.id} does something`); }
});

test("item cards carry a name, the effect in plain words, and one lore line", () => {
  for (const id of [...I.ITEM_IDS, ...I.RELIC_IDS]) {
    const c = I.cardOf(id);
    assert.ok(c.name && c.text && c.lore && c.tierName && /^#[0-9a-f]{6}$/.test(c.colour), id);
  }
  assert.equal(I.cardOf("echo_kettle").partner, "Kettle");
  assert.equal(I.cardOf("nope"), null);
});

test("a \"less\" item's card says what 1, 2 and 3 copies give, from its own numbers (never just \"less each copy\")", () => {
  const less = I.ITEMS.filter((i) => i.stack === "less");
  assert.ok(less.length >= 6); // (7 until the Muffle scarf went, 2026-12-13)
  for (const i of less) {
    const c = I.cardOf(i.id);
    assert.ok(/\{0\}.*\{1\}.*\{2\}/.test(c.per), `${i.id}: ${c.per}`);
    assert.deepEqual(c.perArgs, [1, 2, 3].map((k) => String(Math.round(100 * I.amount({ [i.id]: k }, i.id)))), i.id);
    const [a, b, d] = c.perArgs.map(Number);
    assert.ok(a > 0 && a < b && b < d && d < 100 && b - a <= a && d - b <= b - a, `${i.id}: each copy adds a little less (${c.perArgs})`);
  }
  assert.deepEqual(I.cardOf("whetstone").perArgs, ["10", "18", "25"]);
  assert.deepEqual(I.cardOf("pebble_charm").perArgs, []); // ("add" items say "+6% attack a copy" as before)
});

test("the owner's rules: no item touches coins, real flashcards, or anything outside a run", () => {
  const code = src("game/advitems.js") + src("game/advbook.js");
  for (const bad of [/coins?\s*[+:=]/i, /gems?\s*[+:=]/i, /\bglow\s*[+:=]/i, /\bxp\s*[+:=]/i, /dockReview|grade\(|\/reviews/, /rating/, /talent/]) assert.ok(!bad.test(code), `${bad} in the items' code`);
  for (const i of [...I.ITEMS, ...I.RELICS]) {
    const words = `${i.text} ${i.per || ""} ${i.price || ""}`.toLowerCase();
    assert.ok(!/coin|gem|\bxp\b|real card.*(skip|fewer|less)|waystone.*fewer/.test(words), `${i.id}: ${words}`);
  }
  // hint cards help the game's own battle questions only: nothing answers a real card
  assert.ok(!/answerCard|sealAnswer|newSeal/.test(src("game/advitems.js")));
});

test("the Item book: found and seen, best depth, joined across devices, never a foe journal or a creature rank", () => {
  const state = {};
  B.markSeen(state, "storm_crown", 1000);
  assert.equal(state.adventure.seen.storm_crown, 1);
  B.recordRun(state, { items: { pebble_charm: 2, storm_crown: 1 }, relics: ["rope"], areas: 2, beaten: { inkling: 4 } }, 2000);
  let b = state.adventure;
  assert.deepEqual(b.items, { pebble_charm: 2, storm_crown: 1 });
  assert.deepEqual(b.relics, { rope: 1 });
  assert.equal(b.seen.storm_crown, undefined, "found now, no longer only seen");
  assert.equal(b.runs, 1);
  assert.equal(b.best, 2);
  assert.equal(b.wins, 0);
  assert.equal(b.foes, undefined, "no foe journal (decision 17 C)");
  B.recordRun(state, { found: { echo_pebble: 1 }, items: { echo_pebble: 3 }, areas: 1, won: true, final: true }, 3000);
  b = state.adventure;
  assert.equal(b.items.echo_pebble, 1, "counts pickups, not the Echo's turned copies");
  assert.equal(b.best, 2, "the deepest stays");
  assert.equal(b.wins, 1);
  const joined = B.joinBooks(b, { items: { kettle: 1, pebble_charm: 5, bogus: 3 }, runs: 9, best: 1, seen: { kettle: 1, hollow_bell: 1 } });
  assert.deepEqual(joined.items, { pebble_charm: 5, storm_crown: 1, echo_pebble: 1, kettle: 1 });
  assert.equal(joined.runs, 9);
  assert.equal(joined.best, 2);
  assert.deepEqual(joined.seen, { hollow_bell: 1 });
  const clean = B.cleanBook({ items: { pebble_charm: -3, kettle: "2", x: 1 }, runs: 1, wins: 5, best: 1e12, creatures: { a: 1 } });
  assert.deepEqual(clean.items, { kettle: 2 });
  assert.equal(clean.wins, 1, "never more wins than runs");
  assert.equal(clean.best, 1e6);
  assert.equal(clean.creatures, undefined);
  const pages = B.bookPages(joined);
  assert.equal(pages.total, I.ITEMS.filter(I.inPlay).length + I.relicsInPlay().length); // (an item or a relic behind a prototype shows only while it is on)
  assert.equal(pages.found, 5);
  assert.deepEqual(pages.pages.map((p) => p.tier), [...I.TIER_IDS, "relic"]);
  assert.ok(B.isNew(joined, "thorn_vest") && !B.isNew(joined, "kettle"));
  const ui = (() => { try { return src("game/advbook-ui.js"); } catch { return ""; } })();
  if (ui) assert.ok(!/foe|creature.*(rank|grade|best)/i.test(ui.replace(/\/\/.*$/gm, "")), "the book's screen shows no foes and no creature ranks");
});

// The owner, 2026-12-12: "Steady hands, never offered on auto. If that's an item, just get rid of it." A save made
// before then may hold copies mid-run, and a book that found it: both load, with it quietly left out.
test("Steady hands is gone: never in a satchel, and old saves holding it still load without it", async () => {
  const A = await import("../../web/js/game/adventure.js");
  assert.equal(I.itemById("steady_hands"), null, "no such item");
  assert.equal(I.aimBonus, undefined, "no item adds aim time (it was Steady hands' only effect)");
  assert.ok(!I.ITEM_IDS.includes("steady_hands"));
  const r = rng(7);
  for (let k = 0; k < 4000; k++) assert.notEqual(I.rollItem(r, "uncommon"), "steady_hands");
  for (let k = 0; k < 400; k++) assert.notEqual(I.guardianDrop("silat", r), "steady_hands");
  const run = A.newRun({ seed: 5 });
  const old = JSON.parse(JSON.stringify({ ...run, items: { steady_hands: 3, whetstone: 2 } }));
  const back = A.cleanRun(old);
  assert.ok(back, "the old run still loads");
  assert.deepEqual(back.items, { whetstone: 2 }, "its Steady hands dropped, the rest kept");
  assert.equal(I.itemCount(back.items), 2);
  const book = B.cleanBook({ ...B.newBook(), items: { steady_hands: 4, whetstone: 1 }, seen: { steady_hands: 1 }, runs: 3 });
  assert.deepEqual(book.items, { whetstone: 1 });
  assert.deepEqual(book.seen, {});
  assert.equal(book.runs, 3);
});

test("the chests beside the satchel: big chest, vault, the Muffle cart's pick of 3, the Word shrine", () => {
  const r = rng(11), tally = { uncommon: 0, legendary: 0 };
  for (let k = 0; k < 20000; k++) { const [id] = I.rollChest("big", r); tally[I.itemById(id).tier]++; }
  near(tally.legendary / 20000, 0.2, 0.015);
  assert.equal(tally.uncommon + tally.legendary, 20000, "a big chest gives only Uncommon or Legendary");
  for (let k = 0; k < 200; k++) { const got = I.rollChest("vault", r); assert.equal(got.length, 1); assert.equal(I.itemById(got[0]).tier, "legendary"); }
  for (const kind of ["cart", "cart_big", "shrine"]) for (let k = 0; k < 2000; k++) {
    const offer = I.rollOffer(kind, r);
    assert.equal(offer.length, 3);
    assert.equal(new Set(offer).size, 3, `${kind}: three different items`);
    assert.equal(new Set(offer.map((id) => I.itemById(id).tier)).size, 1, `${kind}: all one tier`);
    if (kind === "shrine") assert.equal(I.itemById(offer[0]).tier, "uncommon");
    if (kind === "cart_big") assert.notEqual(I.itemById(offer[0]).tier, "common");
  }
  const tiers = { common: 0, uncommon: 0, legendary: 0 };
  for (let k = 0; k < 20000; k++) tiers[I.itemById(I.rollOffer("cart", r)[0]).tier]++;
  near(tiers.common / 20000, 0.79, 0.015);
});

test("the owner's picks (2026-12-13): the scarf and its Echo gone, the Bright button an Uncommon half as likely; old saves still load", async () => {
  for (const id of ["muffle_scarf", "echo_scarf", "hint_pouch"]) assert.equal(I.itemById(id), null, id);
  const bb = I.itemById("bright_button");
  assert.equal(bb.tier, "uncommon");
  const r = rng(11), n = 60000, got = {};
  for (let k = 0; k < n; k++) { const id = I.rollItem(r, "uncommon"); got[id] = (got[id] || 0) + 1; }
  const others = I.itemsOfTier("uncommon").filter((i) => i.id !== "bright_button");
  const each = others.reduce((s, i) => s + got[i.id], 0) / others.length;
  const share = got.bright_button / each;
  assert.ok(share > 0.4 && share < 0.6, `the Bright button comes ${share.toFixed(2)} times as often as another Uncommon`);
  assert.ok(!I.itemsOfTier("common").some((i) => i.id === "bright_button"));
  const A = await import("../../web/js/game/adventure.js");
  const run = A.cleanRun({ v: 1, area: "willow", seed: 5, items: { muffle_scarf: 2, echo_scarf: 1, hint_pouch: 3, kettle: 1, bright_button: 1 } });
  assert.deepEqual(run.items, { kettle: 1, bright_button: 1 }, "a saved run keeps what still exists and drops the rest quietly");
  const book = B.cleanBook({ items: { muffle_scarf: 4, kettle: 2 }, seen: { echo_scarf: 1, hint_pouch: 1 }, runs: 3, wins: 1 });
  assert.deepEqual(book.items, { kettle: 2 });
  assert.deepEqual(book.seen, {});
});
