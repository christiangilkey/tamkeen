// The grammar ladder (prototype "grammar_ladder", the owner, 2026-12-16; web/js/grammarladder.js): every language's
// speaking and grammar points from beginner to fluent, the drill and focus lines they make, and the page using them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { LEVELS } from "../../web/js/conversedata.js";
import { MAX_FOCUS, drillLines, focusLines, ladderKey, ladderOf, nextPoint, pointOf, pointsOf } from "../../web/js/grammarladder.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const LADDERED = [["es", "es-419"], ["ar", ""], ["ar", "lev"], ["fr", ""], ["de", ""], ["it", ""], ["pt", ""], ["ru", ""], ["zh", ""], ["ja", ""], ["ko", ""]];

test("it is a prototype until the owner releases it", () => {
  assert.equal(PROTOTYPES.grammar_ladder.released, false);
  assert.ok(read("web/js/components/convpromptpanel.js").includes('feature("grammar_ladder")'), "the page checks it");
});

test("each ladder goes from beginner up to the fluent speaking skills, in level order, ids unique and stable in shape", () => {
  const order = [...LEVELS.map((l) => l.id), "skills"];
  for (const [lang, variety] of LADDERED) {
    const steps = ladderOf(lang, variety);
    assert.ok(steps.length >= 3, `${lang} ${variety}: has levels`);
    assert.equal(steps.at(-1).id, "skills", "skills come last");
    const idx = steps.map((s) => order.indexOf(s.id));
    assert.deepEqual(idx, [...idx].sort((a, b) => a - b), `${lang} ${variety}: in level order`);
    const all = pointsOf(lang, variety);
    const ids = all.map((p) => p.id);
    assert.equal(new Set(ids).size, ids.length, `${lang} ${variety}: no id twice`);
    const tag = ladderKey(lang, variety);
    for (const p of all) {
      assert.ok(p.id.startsWith(`${tag}.`), p.id);
      assert.match(p.id, /^[a-z-]+\.[a-z0-9.-]+$/, p.id);
      assert.ok(p.title.length > 3 && p.title.length <= 90, `${p.id}: a short title`);
      assert.ok(p.drill.length > 20, `${p.id}: a drill`);
    }
    assert.ok(all.filter((p) => p.level !== "skills").length >= 8, `${lang} ${variety}: enough points`);
  }
});

test("es, MSA and Levantine (checked first) cover every level from Starter to Level 4", () => {
  for (const [lang, variety] of [["es", "es-419"], ["ar", ""], ["ar", "lev"]]) {
    const have = new Set(pointsOf(lang, variety).map((p) => p.level));
    for (const l of LEVELS) assert.ok(have.has(l.id), `${lang} ${variety}: ${l.name}`);
  }
});

test("Levantine and Standard Arabic have their own ladders; other dialects and languages get the shared skills only", () => {
  assert.equal(ladderKey("ar", ""), "ar");
  assert.equal(ladderKey("ar", "lev"), "ar-lev");
  assert.equal(ladderKey("ar", "egy"), "", "Egyptian would be taught Standard Arabic's grammar");
  const egy = ladderOf("ar", "egy");
  assert.deepEqual(egy.map((s) => s.id), ["skills"]);
  assert.ok(egy[0].points[0].id.startsWith("ar-egy.skill."));
  assert.deepEqual(ladderOf("sw").map((s) => s.id), ["skills"]);
  assert.notDeepEqual(pointsOf("ar", "").map((p) => p.title), pointsOf("ar", "lev").map((p) => p.title));
});

test("the next point: at the learner's level first, then below, then anything; never one ticked off while others are open", () => {
  const first = nextPoint("es", "es-419", "2", {});
  assert.equal(first.level, "2");
  const done = {};
  for (const p of pointsOf("es", "es-419").filter((p) => p.level === "2")) done[p.id] = "2026-12-16";
  const after = nextPoint("es", "es-419", "2", done);
  assert.ok(!done[after.id]);
  assert.ok(Number(after.level) < 2, "below the level once the level is done");
  const everything = Object.fromEntries(pointsOf("es", "es-419").map((p) => [p.id, "x"]));
  assert.ok(nextPoint("es", "es-419", "2", everything), "still a point when all are done");
  assert.equal(pointOf("es", "es-419", "es.ser-estar").level, "1");
  assert.equal(pointOf("es", "es-419", "nope"), null);
});

test("a drill is five to ten minutes on one point, corrects it at once, and ends saying whether to tick it off", () => {
  const lines = drillLines(pointOf("es", "es-419", "es.ser-estar"), "Spanish", "English").join("\n");
  assert.ok(lines.includes("five to ten minutes"));
  assert.ok(lines.includes("Ser or estar"));
  assert.ok(lines.includes("correct every mistake in this point"));
  assert.ok(lines.includes("tick this point off"));
  assert.deepEqual(drillLines(null, "Spanish"), []);
});

test("focus lines take up to three points; the interview keeps every test condition", () => {
  const pts = pointsOf("es", "es-419").slice(0, 5);
  const line = focusLines(pts)[0];
  assert.equal((line.match(/\(Make me/g) || []).length, MAX_FOCUS);
  assert.ok(focusLines(pts, { interview: true })[0].includes("keep every test condition"));
  assert.deepEqual(focusLines([]), []);
});
