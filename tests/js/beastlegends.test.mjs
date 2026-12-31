// The legend on each creature's page (web/js/game/beastlegends.js; prototype "creature_legends"): every kind has a whole
// entry of a readable length, an egg gives nothing away, and with either prototype off the page is as it was.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BEASTS } from "../../web/js/game/data.js";
import { KIND_NAMES, nameStory } from "../../web/js/game/beastnames.js";
import { LEGENDS, legendOf, legendsOn } from "../../web/js/game/beastlegends.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const proto = (on) => { globalThis.localStorage = { getItem: (k) => (on && k === "tamkeenPrototype" ? "1" : null) }; };
const sentences = (s) => s.split(/[.?!](?:\s|$)/).filter((x) => x.trim()).length;

test("all 18 kinds have a whole entry, short enough to read on a phone", () => {
  assert.deepEqual(Object.keys(LEGENDS).sort(), BEASTS.map((b) => b.id).sort(), "one entry per creature id, no others");
  assert.equal(BEASTS.length, 18);
  for (const [id, e] of Object.entries(LEGENDS)) {
    assert.deepEqual(Object.keys(e), ["lang", "code", "place", "legend", "mine"], id);
    assert.ok(e.lang.length >= 4 && e.lang.length <= 12, `${id}: ${e.lang}`);
    assert.ok(e.place.length >= 4 && e.place.length <= 40, `${id}: ${e.place}`);
    assert.ok(e.legend.length >= 240 && e.legend.length <= 440, `${id}: the legend is ${e.legend.length} letters`);
    assert.ok(sentences(e.legend) >= 3 && sentences(e.legend) <= 5, `${id}: ${sentences(e.legend)} sentences`);
    assert.ok(e.mine.length >= 40 && e.mine.length <= 110, `${id}: the last line is ${e.mine.length} letters`);
    for (const s of [e.legend, e.mine]) assert.ok(/[.?!]$/.test(s) && !/—|–|\s\s/.test(s), `${id}: plain punctuation`);
  }
  assert.equal(new Set(Object.values(LEGENDS).flatMap((e) => [e.legend, e.mine])).size, 36, "no text twice");
});

test("nothing still worshipped is in the texts, and no pointless remarks", () => {
  const all = Object.values(LEGENDS).map((e) => `${e.legend} ${e.mine}`).join(" ");
  assert.ok(!/\b(gods?|goddess|saints?|prophets?|holy|Martha|Bathala|Chang'?e|Xolotl|Kabir|Buddha|devil)\b/i.test(all));
  // (Chris, 2026-12-31: "it says, and fireflies are real. I don't think that's really necessary")
  assert.ok(!/\b(is|are) real\b|real thing|our idea|made up|old (story|stories) tell/i.test(all), "no remarks that spoil the story");
  assert.ok(!/\b(a|an|the) (cadejo|cuélebre|matagot|selkie|axolotl|huma)\b/.test(all), "the names have a capital letter");
});

test("hidden, and off unless the new names are on too", () => {
  assert.equal(ON.creature_legends, true);
  proto(false);
  assert.equal(legendsOn(), false);
  for (const b of BEASTS) assert.equal(legendOf(b.id), null, b.id);
  proto(true);
  try {
    for (const b of BEASTS) {
      const about = legendOf(b.id, "en");
      assert.equal(about.name, KIND_NAMES[b.id].name);
      assert.equal(about.say, KIND_NAMES[b.id].say);
      assert.equal(about.script, KIND_NAMES[b.id].script || "");
      assert.equal(about.legend, LEGENDS[b.id].legend);
      assert.ok(nameStory(b.id, "en").story, `${b.id}: the short story is still there`);
    }
    assert.equal(legendOf("chick", "fa").script, "", "shown in its own letters already: not said twice");
    assert.equal(legendOf("no such creature"), null);
    // the names' prototype off, this one on: no legend
    const was = PROTOTYPES.creature_names_new;
    delete PROTOTYPES.creature_names_new;
    try { assert.equal(nameStory("chick"), null); assert.equal(legendOf("chick"), null); } finally { PROTOTYPES.creature_names_new = was; }
  } finally { proto(false); }
});

test("the page shows it in place of the small block, never for an egg, as plain text", () => {
  const page = read("web/js/game/creatures.js");
  assert.match(page, /if \(isEgg\(g\)\) return;\n\s+const origin = nameBlock\(g\);/, "an egg's page ends before it");
  assert.match(page, /function nameBlock\(g\) \{\n\s+const legend = legendOf\(describe\(g\)\.beast\);\n\s+if \(legend\) return legendBlock\(legend\);\n\s+const about = nameStory/, "off: the small block as before");
  for (const part of ["place", "lang", "legend", "mine"]) assert.ok(page.includes(`t(about.${part})`), `${part} is in the learner's language`);
  assert.match(page, /setAttribute\("aria-label", `\$\{t\("How to say it: \{0\}", say\)\} · \$\{language\}`\)/, "what the sounds are is said to screen readers");
  assert.ok(!/<dt>|>How to say it</.test(page), "and is not written on the page");
  const rules = read("web/css/app.css").split("\n").filter((l) => l.startsWith(".cr-legend"));
  assert.ok(rules.length >= 6);
  for (const l of rules) assert.ok(!/background|border|box-shadow|(left|right):/.test(l), `no box, and it turns round for right to left: ${l}`);
});
