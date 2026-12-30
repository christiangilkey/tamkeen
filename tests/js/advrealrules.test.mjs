// The Adventure sims and the foe-band tests must start an area the way the real game does.
//
// Why: the far and close-up foes (adv_foe_roles) were first tuned by sims that started an area with none of the
// switches the game had already released (the rebalanced moves, the card fights). One attack was counted as about three
// times what a tap really does, so "about 3 attacks" came out as 8 to 12 in the built app (found while preparing
// v0.99.3). tools/game_sim/real-rules.mjs now holds the list of switches an area starts with; this file fails when
// that list and the game's own start (web/js/game/adventure-ui.js) differ, or when a sim starts an area some other way.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { AREA_SWITCHES, realRules, startRules, released, published, behind } from "../../tools/game_sim/real-rules.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");
/** The text of every `name({ ... })` call in `src`, brackets matched. */
function calls(src, name) {
  const out = [];
  for (let at = src.indexOf(name + "({"); at >= 0; at = src.indexOf(name + "({", at + 1)) {
    let depth = 0, i = at + name.length;
    for (; i < src.length; i++) { if (src[i] === "(") depth++; else if (src[i] === ")" && --depth === 0) break; }
    out.push(src.slice(at, i + 1));
  }
  return out;
}
const pairs = (text) => Object.fromEntries([...text.matchAll(/(\w+):\s*feature\("([a-z0-9_]+)"\)/g)].map((m) => [m[1], m[2]]));

test("the list of switches an area starts with is the game's own: adventure-ui.js, option for option", () => {
  const ui = read("web/js/game/adventure-ui.js");
  const all = calls(ui, "newArea"), ends = all.filter((c) => /seed: z\.seed|^newArea\(\{ area: "willow", \.\.\.o/.test(c)); // (the run's ending makes the walked areas' maps once more, to show them by day, and a land of its own: advending-land.js)
  assert.equal(ends.length, 2); const starts = all.filter((c) => !ends.includes(c)); // (AB.newArea, or the newArea that puts a saved area back: prototype adv_resume)
  assert.equal(starts.length, 1, "the game starts an area in one place (a second one needs its own check here)");
  const nets = calls(ui, "adventureNet").filter((c) => /feature\(/.test(c));
  assert.ok(nets.length >= 1, "playArea hands the rebalanced moves' switch to adventureNet");
  const game = { ...pairs(starts[0]) }, again = pairs(ends[0]);
  assert.ok(Object.keys(again).length > 5); for (const [k, id] of Object.entries(again)) assert.equal(game[k], id, `${k}: the ending makes the same map as the walk`);
  for (const c of nets) Object.assign(game, pairs(c));
  assert.deepEqual(Object.fromEntries(Object.entries(game).sort()), Object.fromEntries(Object.entries(AREA_SWITCHES).sort()),
    "tools/game_sim/real-rules.mjs AREA_SWITCHES must list exactly the switches adventure-ui.js starts an area with: add the new one there, then run the sims again with --real");
  // v2 reaches newArea by its own name, not by a switch written in the call
  assert.match(starts[0], /\bv2\b/);
  for (const id of Object.values(AREA_SWITCHES)) assert.ok(PROTOTYPES[id], `${id} is a switch in prototype.js`);
});

test("every one of those options is one advbattle.js newArea takes", () => {
  const eng = read("web/js/game/advbattle.js");
  const at = eng.indexOf("export function newArea({");
  const sig = eng.slice(at, eng.indexOf("} = {})", at));
  for (const opt of Object.keys(AREA_SWITCHES)) assert.match(sig, new RegExp(`\\b${opt} = `), `newArea takes "${opt}"`);
});

test("realRules is what has been released, read each time: here or on the published branch, written down nowhere else", () => {
  const r = realRules(), pub = published();
  // (releases are made in a clean copy and pushed; the switches they release do not always come back to the branch the
  // helpers work on, so a switch released on origin/main counts too: the card fights were "not released" there)
  for (const [opt, id] of Object.entries(AREA_SWITCHES)) assert.equal(r[opt], PROTOTYPES[id].released === true || !!(pub && pub[id] === true), `${opt} follows ${id}`);
  if (pub) { assert.ok(Object.keys(pub).length > 100, "the published branch's switches were read"); assert.equal(pub.battle_moves_v2, true); }
  for (const id of behind()) assert.ok(pub[id] === true && PROTOTYPES[id].released !== true);
  // what everyone has had since 2026-12-01 and 2026-12-21: the two the first tuning missed
  assert.equal(released("battle_moves_v2"), true);
  assert.equal(released("adv_cards"), true);
  assert.equal(r.v2, true); assert.equal(r.cardMode, true);
  // a sim may switch one thing on top, or off, and nothing else moves
  const on = realRules({ roles: true }), off = realRules({ roles: false });
  assert.equal(on.roles, true); assert.equal(off.roles, false);
  for (const opt of Object.keys(AREA_SWITCHES)) if (opt !== "roles") { assert.equal(on[opt], r[opt]); assert.equal(off[opt], r[opt]); }
  // a sim's --real: its own flags on top of the released rules, a flag left off changes nothing, --no-roles wins
  assert.deepEqual(startRules(true, { roles: false, jump: false }), r);
  assert.equal(startRules(true, { roles: true }, ["roles"]).roles, false);
  // without --real a sim plays its flags alone, exactly as it always did (older results can be made again)
  assert.deepEqual(startRules(false, { roles: true, jump: false }), { roles: true, jump: false });
});

test("every Adventure sim starts its areas through real-rules.mjs, and says so when it plays the old rules", () => {
  const dir = "tools/game_sim";
  const sims = readdirSync(join(ROOT, dir)).filter((f) => f.endsWith(".mjs")).filter((f) => /AB\.newArea\(/.test(read(`${dir}/${f}`)));
  assert.ok(sims.includes("adventure-run-sim.mjs") && sims.includes("adventure-roles-sim.mjs") && sims.includes("adventure-foes-sim.mjs") && sims.includes("adventure-sim.mjs"));
  const own = new RegExp(`\\b(${Object.keys(AREA_SWITCHES).join("|")})\\s*:`);
  for (const f of sims) {
    const src = read(`${dir}/${f}`);
    if (f === "ring-dodge.mjs" || f === "stagger-walk.mjs") { assert.match(src, /\.\.\.startRules\(true,/, `${f}: always tried by the real rules`); continue; }
    assert.match(src, /from "\.\/real-rules\.mjs"/, `${f} reads the rules from real-rules.mjs`);
    for (const c of calls(src, "AB.newArea")) {
      assert.match(c, /\.\.\.(RULES\w*|rules)\b/, `${f}: an area's switches come from real-rules.mjs (${c.slice(0, 60)}...)`);
      assert.doesNotMatch(c, own, `${f}: no switch is set by hand in the call itself (it would hide a released one)`);
    }
    if (f === "adventure-gap-sim.mjs") { assert.match(src, /startRules\(true,/, `${f} always plays the real rules`); continue; }
    if (f === "tap-hits.mjs") { assert.match(src, /realRules\(/, "the taps table always plays the real rules"); continue; }
    assert.match(src, /startRules\(REAL,/, `${f} has the --real mode`);
    assert.match(src, /"--real"/, `${f} reads --real`);
    assert.match(src, /oldRulesNote\(REAL\)/, `${f} says so when it plays the old rules`);
    assert.match(src.slice(0, src.indexOf("import ")), /--real/, `${f}'s heading explains --real`);
  }
});

test("the foe-band tests play by the real rules too", () => {
  const src = read("tests/js/advfoeroles.test.mjs");
  assert.match(src, /from "\.\.\/\.\.\/tools\/game_sim\/real-rules\.mjs"/);
  assert.match(src, /from "\.\.\/\.\.\/tools\/game_sim\/tap-hits\.mjs"/);
  for (const c of calls(src, "AB.newArea")) assert.match(c, /\.\.\.realRules\(/, "its areas start as the game's do");
});
