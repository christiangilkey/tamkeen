// The old DLI deck folders cleared out (prototype "dli_cleanup"; the owner, 2026-12-07), and the ICPT chapter cards in
// Content → Words drawn whole (the owner, 2026-12-07: "The formatting on the icpt units in words is all messed up").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { deckFolderName, deckSource, dropStill, oldDeckPlan } from "../../web/js/dli.js";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const basic = { id: "ar-basic", short: "DLI Arabic", chapters: [{ id: "c001", title: "Unit 1" }, { id: "c002", title: "Unit 2" }] };
const icpt = { id: "ar-icpt", short: "DLI Arabic ICPT", chapters: [{ id: "c001", title: "Military & security · Level 1–1+" }] };
const decks = [basic, icpt];
const folder = (uid, deck, ch) => ({ uid, name: deckFolderName(deck, ch) });
const F = [folder("f1", basic, basic.chapters[0]), folder("f2", basic, basic.chapters[1]), folder("f3", icpt, icpt.chapters[0]),
  { uid: "f9", name: "My words" }];
const card = (id, deck, ch, n, folders) => ({ id, text: `w${id}`, episode_title: deckSource(deck, ch, n), folders });

test("a deck's card never reviewed goes; one reviewed stays, with its deck and number; empty deck folders go", () => {
  const cards = [
    card("a", basic, basic.chapters[0], 1, ["f1"]),
    card("b", basic, basic.chapters[0], 2, ["f1"]),
    card("c", basic, basic.chapters[1], 3, ["f2"]),
    card("d", icpt, icpt.chapters[0], 1, ["f3"]),
    card("e", icpt, icpt.chapters[0], 2, ["f3"]),
    { id: "own1", text: "بحر", folders: ["f3"] }, // the learner's own card, filed in a deck folder (prototype word_pool)
    { id: "own2", text: "قمر", folders: ["f2", "f9"] },
    { id: "own3", text: "شمس", folders: ["f9"] },
  ];
  const log = {
    a: [[100, 3, 1, 2000]],                     // reviewed
    c: [[100, 3, 1, 2000], [101, 1, 2, 1500]],  // reviewed
    e: [[100, 0, 1, 2000]],                     // an answer taken back (Undo): not reviewed
  };
  const p = oldDeckPlan(decks, cards, F, log);
  assert.deepEqual(p.gone.map((g) => g.c.id), ["b", "d", "e"]);
  assert.deepEqual(p.kept.map((k) => [k.c.id, k.deck.id, k.n]), [["a", "ar-basic", 1], ["c", "ar-basic", 3]]);
  assert.deepEqual(p.drop.map((f) => f.uid), ["f3"], "a deck folder with no reviewed card goes; the learner's own folders are never touched");
  assert.deepEqual(p.keptFolders, ["f1", "f2"]);
  assert.deepEqual(p.out.map((c) => c.id), ["own2"], "own cards never reviewed only leave the kept deck folders, never deleted");
});

test("an ICPT deck's cards are never taken for the basic deck's (\"DLI Arabic ICPT · …\" isn't \"DLI Arabic · …\")", () => {
  const p = oldDeckPlan([basic], [card("x", icpt, icpt.chapters[0], 1, ["f3"])], F, {});
  assert.equal(p.gone.length, 0);
  assert.deepEqual(p.drop.map((f) => f.uid), ["f1", "f2"]);
});

test("a chapter never added whole is the student's own, from Content → Words: its cards and folder stay (a student's email, 2026-12)", () => {
  const cards = [
    card("a", basic, basic.chapters[0], 1, ["f1"]),                    // Unit 1 was added whole, by ticking "I'm a DLI student"
    card("b", basic, basic.chapters[1], 3, ["f2"]),                    // Unit 2 the student added in Words
    { id: "own", text: "بحر", folders: ["f2"] },                       // and put a card of their own in
    card("d", basic, basic.chapters[1], 4, ["f1"]),                    // a Unit 2 card moved to Unit 1's folder
  ];
  const p = oldDeckPlan(decks, cards, F, {}, { dli_decks: "ar-basic:1" });
  assert.deepEqual(p.gone.map((g) => g.c.id), ["a"]);
  assert.deepEqual(p.out, []);
  assert.deepEqual(p.keptFolders, ["f1"], "a folder with one of their cards in it stays");
  assert.deepEqual(p.drop.map((f) => f.uid), ["f3"], "an empty one still goes");
  const none = oldDeckPlan(decks, cards, F, {}, {});
  assert.deepEqual([none.gone, none.out, none.drop.map((f) => f.uid)], [[], [], ["f3"]]);
});

test("words added while the old cards are being deleted keep their folder", () => {
  const before = [card("a", basic, basic.chapters[0], 1, ["f1"]), card("b", basic, basic.chapters[1], 3, ["f2"])];
  const now = [card("new", basic, basic.chapters[1], 4, ["f2"])];
  assert.deepEqual(dropStill(F.slice(0, 2), before, now).map((f) => f.uid), ["f1"]);
  assert.deepEqual(dropStill(F.slice(0, 2), before, before).map((f) => f.uid), ["f1", "f2"], "the cards it planned with don't hold a folder");
  const src = read("web/js/dlicleanup.js");
  assert.match(src, /dli\.oldDeckPlan\(decks, cards, folders, log, s\)/);
  const at = (s) => { const i = src.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at("await api(`/vocab/${c.id}`, { method: \"DELETE\" })") < at("dli.dropStill(drop, cards, await api(\"/vocab\"))"));
  assert.ok(at("dli.dropStill(") < at("for (const f of drops) await api(`/vocab/folders/${f.uid}`, { method: \"DELETE\" });"));
});

test("released (the owner, 2026-12-10), and gated by its switch everywhere it acts", () => {
  assert.equal(PROTOTYPES.dli_cleanup.released, true);
  const content = read("web/js/dlicontent.js");
  assert.match(content, /if \(feature\("dli_cleanup"\)\) await \(await import\("\.\/dlicleanup\.js"\)\)\.cleanupDeckFolders\(\);/);
  const cleanup = read("web/js/dlicleanup.js");
  assert.match(cleanup, /if \(!feature\("dli_cleanup"\)\) return null;/);
  assert.match(read("web/js/components/coursepanel.js"), /if \(dli && feature\("dli_cleanup"\)\) \{/);
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/dlicleanup\.js",/);
});

test("once for the account, after a sync, and backed up before anything is deleted", () => {
  const src = read("web/js/dlicleanup.js");
  const at = (s) => { const i = src.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at("if ((await syncsHere(s)) && !synced) return null;") < at("const [cards, folders, log] = await Promise.all("));
  assert.ok(at("if (String(s[SETTING] || \"\")) return null;") < at("const [cards, folders, log] = await Promise.all("));
  assert.ok(at("if (!write(BACKUP, backup)) return null;") < at("await api(`/vocab/${c.id}`, { method: \"DELETE\" })"));
  assert.match(src, /saveSettings\(\{ \[SETTING\]: stamp\("done"\) \}\)/);
  assert.match(src, /saveSettings\(\{ \[SETTING\]: stamp\("undone"\) \}\)/);
});

test("a DLI chapter card wraps inside its tile: topic, then level, never clipped (the owner's photo, 2026-12-07)", () => {
  const css = read("web/css/app.css");
  const tile = /\.cu-tile \{[^}]*\}/.exec(css)[0];
  for (const rule of ["white-space: normal", "justify-content: stretch", "grid-template-columns: minmax(0, 1fr)"]) assert.ok(tile.includes(rule), rule);
  assert.match(css, /\.cu-range \{[^}]*overflow-wrap: anywhere/);
  const panel = read("web/js/components/coursepanel.js");
  assert.match(panel, /const \[topic, \.\.\.rest\] = unitName\(u\)\.split\(" · "\);/);
  assert.match(panel, /<span class="cu-range">Words \$\{u\.from\}–\$\{u\.to\}<\/span>/, "the Frequency tile's line stays as it is");
});
