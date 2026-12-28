// The foe's card (prototype cards_foe; web/js/game/cardfoe.js): every attack of every foe has a kind, the card turns no
// sooner than the warning, burns when it lands, goes back when it is broken off, lies under every warning, and names no damage.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FOES, FOE_MOVE_IDS, GUARDIANS, foeMove } from "../../web/js/game/advfoes.js";
import { bossMove } from "../../web/js/game/raid.js";
import { SHEET } from "../../web/js/game/cardsheet.js";
import { FOE_CARD, holdsCard, kindOfMove, foeCardAt, newFoeCards } from "../../web/js/game/cardfoe.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const ALL = new Set(FOE_MOVE_IDS); for (const g of Object.values(GUARDIANS)) for (const p of [g, ...(g.phases || [])]) for (const m of [...(p.moves || []), p.open]) if (m) ALL.add(m);

test("every attack of every foe has a kind with a picture; what is no attack has none", () => {
  const n = {};
  for (const id of ALL) { const m = foeMove(id) || bossMove(id), k = kindOfMove(m); n[k] = (n[k] || 0) + 1; if (k) for (const p of ["", "flip_", "burn_"]) assert.ok(SHEET[`foe_${p}${k}`], id); }
  for (const k of ["near", "far", "round", "charge"]) assert.ok(n[k] >= 5, `${k}: ${n[k]}`);
  for (const id of ["moss_ring", "plant_banner", "call_makings", "set_jars"]) assert.equal(kindOfMove(foeMove(id) || bossMove(id)), null, id);
  for (const [id, k] of [["ink_nip", "near"], ["shield_bash", "near"], ["bolt", "far"], ["cinder_spit", "far"], ["rock_bombs", "far"], ["gull_dive", "charge"], ["karkadann_charge", "charge"], ["thunder_ring", "round"], ["tide_pulse", "round"]]) assert.equal(kindOfMove(foeMove(id) || bossMove(id)), k, id);
});

test("guardians, mini bosses and crowned foes hold one; nobody else, and none in hiding or on its way out", () => {
  const mini = Object.keys(FOES).find((k) => FOES[k].mini), plain = Object.keys(FOES).find((k) => !FOES[k].mini);
  assert.ok(holdsCard({ kind: "x", boss: "marid" }) && holdsCard({ kind: mini }) && holdsCard({ kind: plain, elite: "quick" }));
  assert.ok(!holdsCard({ kind: plain }) && !holdsCard({ boss: "marid", hidden: true }) && !holdsCard({ boss: "marid", leaving: true }) && !holdsCard(null));
});

test("face down till the warning starts, burnt as it lands, then the next one face down", () => {
  let now = 0; const c = newFoeCards({ clock: () => now }), f = { id: 1, boss: "marid", act: null };
  assert.deepEqual(c.look(f), { face: false, wide: 1, burn: 0, kind: null, element: "" });
  now = 1000; f.act = { move: "bolt", t: 0, warnEnd: 0.8 }; assert.equal(c.look(f).face, false, "it turns, it isn't there before");
  now += FOE_CARD.turn; f.act.t = 0.2; let l = c.look(f); assert.ok(l.face && l.wide === 1); assert.equal(l.kind, "far"); assert.equal(l.element, foeMove("bolt").element || bossMove("bolt").element);
  now += 500; f.act.t = 0.81; c.look(f); now += FOE_CARD.burn / 2; assert.ok(Math.abs(c.look(f).burn - 0.5) < 0.01);
  now += FOE_CARD.burn; f.act = null; assert.ok(c.look(f) === null || !c.look(f).face);
  now += FOE_CARD.next; assert.equal(c.look(f).face, false);
});

test("the same attack twice turns it twice; one broken off turns it back without a fire; less movement: no turning", () => {
  let now = 0; const c = newFoeCards({ clock: () => now, calm: () => true }), f = { id: 1, boss: "marid", act: { move: "bolt", t: 0.1, warnEnd: 0.8 } };
  assert.ok(c.look(f).face, "at once");
  f.act = null; now += 50; l0(c.look(f));
  f.act = { move: "bolt", t: 0.9, warnEnd: 0.8 }; now += 50; l0(c.look(f), "never shown for a blow already falling");
  f.act = { move: "bolt", t: 0, warnEnd: 0.8 }; now += 900; assert.ok(c.look(f).face); f.act.t = 0.9; now += 100; c.look(f);
  f.act = { move: "bolt", t: 0, warnEnd: 0.8 }; now += 100; assert.ok(c.look(f).face && !c.look(f).burn, "again");
  function l0(l, say) { assert.equal(l.face, false, say); assert.equal(l.burn, 0, say); }
});

test("its back while the foe walks tells nothing: no element's colours", () => { assert.match(read("web/js/game/cardfoe.js"), /if \(!l\.kind\) frame\(ctx, "foe_back", "", 0,/); });

test("hidden; under every warning; no number and no word about damage", () => {
  assert.equal(PROTOTYPES.cards_foe.released, false);
  const LIVE = read("web/js/game/livebattle-ui.js"), SRC = read("web/js/game/cardfoe.js");
  const at = (s) => { const i = LIVE.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at("if (foesUnder) foeCards(now);") < at('if (BELOW) drawZones(now, "under");'));
  assert.match(LIVE, /const foesUnder = !!FOECARDS && warned\(\);/);
  assert.ok(!/power|dmg/.test(SRC.replace(/\/\/.*$/gm, "")));
  assert.ok(!/cardfoe|cards_foe/.test(read("web/js/game/advbattle.js")));
});

test("it stands beside the bar, and on the far side of it when the player's creature is there", () => {
  const h = { x: 133, mid: 100, y: 50 };
  assert.deepEqual(foeCardAt(h, { x: 40, y: 90 }), { x: 133, y: 50 });
  for (const k of [1, 2]) { const c = foeCardAt(h, { x: 130, y: 90 }, k); assert.ok(c.x + 7 * k < 100 - 20 - 10, "clear of the bar, the foe's element and the creature"); }
  assert.equal(foeCardAt(h, { x: 130, y: 300 }).x, 133, "the creature is somewhere else");
});
