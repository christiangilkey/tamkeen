// Card backs (prototype cards_backs; web/js/game/cardbacks.js): looks only, had by beating a boss once, kept and chosen on
// every device alike.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BACKS, hasBack, newBack, wearBack, wornBack } from "../../web/js/game/cardbacks.js";
import { flagsFor, setFlag } from "../../web/js/game/advlore.js";
import { GUARDIANS } from "../../web/js/game/advfoes.js";
import { SHEET } from "../../web/js/game/cardsheet.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("six: the plain one, and five bosses' that there are, each with its pictures", () => {
  assert.equal(BACKS.length, 6); assert.equal(BACKS.filter((b) => !b.boss).length, 1);
  const bosses = new Set(Object.values(GUARDIANS).map((g) => g.boss));
  for (const b of BACKS.slice(1)) { assert.ok(bosses.has(b.boss), b.id); assert.ok(SHEET[`small_back_${b.art}`] && SHEET[`card_back_${b.art}`], b.id); assert.equal(Object.values(GUARDIANS).find((g) => g.boss === b.boss).name, b.of); }
  for (const b of BACKS) for (const k of Object.keys(b)) assert.ok(["id", "name", "boss", "of", "art", "glow"].includes(k), "no strength, no price");
});

test("had the first time its boss is beaten, once; only then can it be worn", () => {
  const g = {}, flames = BACKS.find((b) => b.id === "flames");
  assert.equal(wornBack(g).id, "plain"); assert.equal(wearBack(g, "flames"), false); assert.equal(g.cardBack, undefined);
  assert.equal(newBack(g, "ifrit"), flames);
  for (const f of flagsFor("guardian", "ifrit")) setFlag(g, f);
  assert.equal(newBack(g, "ifrit"), null, "told once"); assert.equal(newBack(g, "marid"), null, "gives none");
  assert.ok(hasBack(g, flames) && wearBack(g, "flames", 5000)); assert.equal(wornBack(g).id, "flames"); assert.deepEqual(g.cardBack, { id: "flames", at: 5 });
  assert.equal(wearBack(g, "nope"), false); assert.ok(wearBack(g, "plain"));
  const fog = BACKS.find((b) => b.id === "fog"); assert.equal(hasBack({ adventure: { wins: 0 } }, fog), false); assert.ok(hasBack({ adventure: { wins: 1 } }, fog));
  assert.equal(wornBack({ cardBack: { id: "fog", at: 9 } }).id, "plain", "a choice from elsewhere for one it hasn't won");
});

test("two devices: the later choice, in the app and on the desktop alike", () => {
  assert.match(read("web/js/game/merge.js"), /num\(backB\.at\) > num\(backA\.at\)\)\) out\.cardBack = backB;/);
  assert.match(read("app/sync/gamemerge.py"), /out\["cardBack"\] = back_b/);
});

test("Dress up says what they are for (the owner: \"I don't understand that card backs here\"), and under each not won yet a lock and whose it is", () => {
  const ui = read("web/js/game/dressfeed-ui.js"), row = ui.slice(ui.indexOf("function cardBacksRow"), ui.indexOf("const note = "));
  for (const s of ["Your battle cards", "How your cards look in battle. Beat a boss to win a new design.", "Beat {0} in Adventure to earn it."]) assert.ok(row.includes(`t("${s}"`), s);
  assert.ok(!ui.includes('t("Card backs")')); assert.match(row, /if \(!open\) \{\n\s+const who = h\(`<span class="df-boss">\$\{lineIcon\("lock", 16\)\}/); assert.match(row, /t\(b\.of\)/);
  assert.match(ui, /import \{ icon as lineIcon \} from "\.\.\/icons\.js";/);
  assert.match(read("web/css/app.css"), /\.df-cards \{[^}]*border-top:/, "a part of its own");
});

test("hidden, and the fight never asks for it", () => {
  assert.equal(ON.cards_backs, true);
  assert.ok(!/cardbacks|cardBack/.test(read("web/js/game/livebattle.js") + read("web/js/game/advbattle.js") + read("web/js/game/rules.js")));
});
