// What will hatch from an egg stays a surprise (the owner, 2026-12-29: "Even though I have an egg, the creature still shows in
// words"): while a creature is an egg, no picture and no name of its kind anywhere. Two gates hold it: render.composeCreature,
// which every drawn creature goes through, gives the egg; beastnames.kindOrName, which every name goes through, says "Egg".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { newGenome } from "../../web/js/game/genome.js";
import { kindName, kindOrName } from "../../web/js/game/beastnames.js";
import { BEASTS } from "../../web/js/game/data.js";

const dir = new URL("../../web/js/", import.meta.url);
const files = readdirSync(dir, { recursive: true }).map((f) => String(f).replaceAll("\\", "/")).filter((f) => f.endsWith(".js"));
const read = (f) => readFileSync(new URL(f, dir), "utf8");
const lines = (find) => files.flatMap((f) => read(f).split("\n").map((s, i) => ({ f, n: i + 1, s })).filter((l) => find.test(l.s) && !/^\s*(\/\/|\*)/.test(l.s)));

test("every creature is drawn through composeCreature, and that gives the egg while it is one", () => {
  const render = read("game/render.js");
  assert.match(render, /export async function composeCreature\(look, pose = \{\}\) \{\n  if \(look\.stage === "egg"\) return composeEgg\(look\);/);
  // Nothing else loads a kind's own drawings: habitat.js only fetches the moves of its creature ahead.
  const readers = lines(/drawingOf\(/).filter((l) => l.f !== "game/render.js");
  for (const l of readers) assert.ok(/warmArt|moves = Object\.keys|\.anims|\.name|\.box|sockets/.test(l.s) || !/loadImage|drawImage|\.src/.test(l.s), `${l.f}:${l.n} loads a creature's drawing by itself`);
});

test("the small portrait shows the egg, standing on the picture's foot; Game words uses it", () => {
  const ui = read("game/battle-ui.js");
  assert.match(ui, /box = look\.stage === "egg" \? EGG_BOX : FRAME;/);
  assert.match(ui, /ctx\.drawImage\(frame, \(box - FRAME\) \/ 2, box - FRAME\);/);
  assert.match(ui, /look\.wordsScene\(m, game\.creature \? portrait\(game\.creature, 128\) : null\)/);
});

test("an egg is called Egg (or its own name), whatever is in it", () => {
  for (const b of BEASTS) for (let seed = 1; seed < 12; seed++) {
    const g = { ...newGenome(seed, b.type), growth: 0 };
    assert.equal(kindOrName(g), "Egg");
    assert.equal(kindOrName({ ...g, name: "Pip" }), "Pip");
    assert.notEqual(kindOrName({ ...g, growth: 0.95 }), "Egg");
  }
});

// Where a kind's name is asked for by itself, each with why an egg can't be there. A new place must use kindOrName, or be added
// here with its reason.
const KNOWN = {
  "game/battle-ui.js": [/c\.querySelector\("strong"\)\.textContent = kindName\(describe\(g\)\.beast\);/], // (the week's rental creatures: always grown)
  "game/creatures.js": [/g\.name && !egg \? kindName\(/],
  "game/gifts.js": [/c\.stage === "egg" \? t\("\{0\} egg"/], // (the creator's own list of a gift)
  "game/habitat.js": [/stage\.id === "egg" \? t\("\{0\} egg", kind\)/],
  "game/info.js": [/egg \? "egg" : namesNew\(\) \? kindName\(/],
};
test("no other place names a kind without asking whether it has hatched", () => {
  const calls = lines(/\bkindName(Said|InLine)?\(/).filter((l) => l.f !== "game/beastnames.js" && l.f.startsWith("game/"));
  for (const l of calls) assert.ok((KNOWN[l.f] || []).some((k) => k.test(l.s)), `${l.f}:${l.n} names a creature's kind: use kindOrName`);
  assert.ok(kindName("cat"));
});

test("the legend and the name's story are never on an egg's page", () => {
  const c = read("game/creatures.js"), stop = c.indexOf("if (isEgg(g)) return;");
  assert.ok(stop > 0 && stop < c.indexOf("const origin = nameBlock(g);"));
  const others = lines(/\b(nameStory|legendOf)\(/).filter((l) => !/^game\/(creatures|beastnames|beastlegends)\.js$/.test(l.f));
  assert.deepEqual(others.map((l) => `${l.f}:${l.n}`), []);
});
