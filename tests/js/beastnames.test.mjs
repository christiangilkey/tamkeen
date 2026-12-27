// Creature names from real folklore (web/js/game/beastnames.js; prototype "creature_names_new"): only what is shown
// changes. With the prototype off every name is as it was; ids, saves, sync and what friends receive never see a
// name; a name a player gave their own creature always comes first.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BEASTS, beastById } from "../../web/js/game/data.js";
import { KIND_NAMES, LOCAL_SPELLINGS, kindName, kindNameInLine, kindNameSaid, nameStory, namesNew, newName, unchecked } from "../../web/js/game/beastnames.js";
import { UI_LANGUAGE_CODES, t } from "../../web/js/i18n.js";
import { PROTOTYPES, feature } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const proto = (on) => { globalThis.localStorage = { getItem: (k) => (on && k === "tamkeenPrototype" ? "1" : null) }; };
const LOCAL = ["ar", "fa", "hi", "ja", "ko", "ru", "th", "zh"]; // the interface languages that don't use Latin letters
const latin = (s) => /^[\p{Script=Latin}\p{M} '’-]+$/u.test(s);

test("the prototype is hidden, and with it off every name is exactly as it was", () => {
  proto(false);
  assert.equal(PROTOTYPES.creature_names_new.released, false);
  assert.equal(feature("creature_names_new"), false);
  assert.equal(namesNew(), false);
  for (const b of BEASTS) {
    assert.equal(kindName(b.id), b.name, b.id);
    assert.equal(kindNameSaid(b.id), t(b.name), b.id);
    assert.equal(kindNameInLine(b.id, "en"), t(b.name).toLocaleLowerCase("en"), b.id);
    assert.equal(nameStory(b.id), null, `${b.id}: nothing about a new name on its page`);
  }
  assert.equal(kindName("no such creature"), BEASTS[0].name, "an unknown kind: as beastById says, as before");
});

test("every creature kind has a new name, and beasts.js keeps the old one beside it", () => {
  assert.deepEqual(Object.keys(KIND_NAMES).sort(), BEASTS.map((b) => b.id).sort(), "one entry per creature id, no others");
  const names = new Set();
  for (const b of BEASTS) {
    const e = KIND_NAMES[b.id];
    assert.equal(e.was, b.name, `${b.id}: the name it had (beasts.js is not edited: it is made from the drawings' files)`);
    assert.ok(latin(e.name) && e.name.length >= 3 && e.name.length <= 12, `${b.id}: ${e.name}`);
    assert.ok(/^[A-Za-z-]+$/.test(e.say) && /[A-Z]{2}/.test(e.say), `${b.id}: how to say it, the loud part in capitals (${e.say})`);
    assert.ok(e.from.length >= 4, `${b.id}: the language it is from`);
    assert.ok(e.story.length >= 80 && e.story.length <= 260 && /[.?]$/.test(e.story), `${b.id}: a few sentences (${e.story.length})`);
    assert.ok(!/—|–/.test(e.story + e.from + (e.sayNote || "") + (e.scriptNote || "")), `${b.id}: plain punctuation`);
    if (e.script) assert.ok(!/^[A-Za-z ]+$/.test(e.script), `${b.id}: its own letters, when they are not plain Latin ones`);
    assert.deepEqual(Object.keys(e.local), LOCAL, `${b.id}: a spelling for each interface language without Latin letters`);
    for (const [lang, s] of Object.entries(e.local)) assert.ok(s && !/[A-Za-z*†]/.test(s), `${b.id} ${lang}: ${s}`);
    for (const lang of e.seen) assert.ok(LOCAL.includes(lang), `${b.id}: ${lang}`);
    names.add(e.name);
  }
  assert.equal(names.size, BEASTS.length, "no two kinds share a name");
  for (const lang of LOCAL) assert.ok(UI_LANGUAGE_CODES.includes(lang), `${lang} is an interface language`);
  // the naming helper's warnings
  assert.equal(KIND_NAMES.chick.local.ar, "هوما", "Huma in Arabic: not هما, which is the everyday word for \"they two\"");
  assert.equal(KIND_NAMES.chick.local.fa, "هما");
  assert.equal(KIND_NAMES.axolotl.local.ja, "アホロートル", "the traditional name, not the modern nickname");
  assert.equal(KIND_NAMES.axolotl.name, "Axolotl");
});

test("with the prototype on, the new name shows: as written in Latin-letter languages, in its letters elsewhere", () => {
  proto(true);
  try {
    assert.equal(namesNew(), true);
    assert.equal(LOCAL_SPELLINGS, true);
    for (const b of BEASTS) {
      const e = KIND_NAMES[b.id];
      for (const say of [kindName, kindNameSaid, (id) => kindNameInLine(id, "en")]) assert.equal(say(b.id), e.name, `${b.id}: its name, capital and accents kept`);
      for (const lang of ["en", "es", "fr", "it", "pt", "ca", "de", "tl", "ceb"]) assert.equal(newName(b.id, lang), e.name, `${b.id} in ${lang}`);
      for (const lang of LOCAL) assert.equal(newName(b.id, lang), e.local[lang], `${b.id} in ${lang}`);
      const about = nameStory(b.id, "en");
      assert.deepEqual(Object.keys(about), ["name", "say", "sayNote", "from", "script", "scriptNote", "story"]);
      assert.equal(about.name, e.name);
      assert.equal(about.story, e.story);
      assert.equal(about.script, e.script || "");
    }
    assert.equal(nameStory("chick", "fa").script, "", "shown in its own letters already: not said twice");
    assert.equal(nameStory("chick", "ar").script, "هما");
    assert.equal(nameStory("no such creature"), null);
    assert.equal(newName("no such creature"), beastById("no such creature").name);
  } finally { proto(false); }
});

test("the spellings no source was found for are listed for a native speaker's look", () => {
  const list = unchecked();
  const all = BEASTS.length * LOCAL.length, seen = Object.values(KIND_NAMES).reduce((n, e) => n + e.seen.length, 0);
  assert.equal(list.length, all - seen);
  assert.ok(list.every((x) => KIND_NAMES[x.id].local[x.lang] === x.spelling && !KIND_NAMES[x.id].seen.includes(x.lang)));
  assert.ok(!list.some((x) => x.id === "chick" && x.lang === "ar"), "Huma in Arabic was seen in a source");
  assert.ok(list.some((x) => x.id === "griffin" && x.lang === "ar"), "Kraisorn in Arabic is by sound");
  assert.ok(!list.some((x) => x.id === "griffin" && x.lang === "th"));
});

test("names are never machine-translated, and nothing that is saved, synced or sent to friends sees one", () => {
  const src = read("web/js/game/beastnames.js");
  assert.deepEqual([...src.matchAll(/^import [^\n]* from "([^"]+)";$/gm)].map((m) => m[1]).sort(), ["../i18n.js", "../prototype.js", "./data.js"]);
  assert.ok(!/t\(e\.name|t\(newName|t\(e\.local/.test(src), "a new name is not passed through t()");
  for (const file of ["rules.js", "genome.js", "battle.js", "remote.js", "friends-game.js", "merge.js", "game.js", "data.js", "beasts.js", "livebattle.js", "rankedlive.js", "partylive.js", "gyms.js"]) {
    assert.ok(!/beastnames/.test(read(`web/js/game/${file}`)), `${file}: the rules, saves and what is sent never hold a name`);
  }
  const beasts = read("web/js/game/beasts.js");
  for (const e of Object.values(KIND_NAMES)) assert.ok(beasts.includes(`name: "${e.was}"`), `beasts.js still says ${e.was}`);
});

test("every place a kind's name shows asks the one module, and a player's own name for a creature comes first", () => {
  const dir = "web/js/game/";
  const sites = {
    [`${dir}creatures.js`]: [/const titleOf = \(g\) => g\.name \|\| \(isEgg\(g\) \? "Egg" : kindName\(describe\(g\)\.beast\)\);/, /g\.name && !egg \? kindName\(describe\(g\)\.beast\) : ""/],
    [`${dir}battle-ui.js`]: [/const nameOf = \(g\) => g\.name \|\| kindName\(describe\(g\)\.beast\);/, /textContent = kindName\(describe\(g\)\.beast\);/],
    [`${dir}friend-bar.js`]: [/const creature = g\.name \|\| kindName\(look\.beast\);/],
    [`${dir}hunger-ui.js`]: [/const nameOf = \(c\) => c\.name \|\| kindName\(describe\(c\)\.beast\);/],
    [`${dir}tavern.js`]: [/const name = hit\.genome\.name \|\| kindName\(hit\.look\.beast\);/],
    [`${dir}habitat.js`]: [/t\("\{0\} \{1\}", kind, kindNameInLine\(look\.beast, uiLanguage\(\)\)\)/],
    [`${dir}info.js`]: [/namesNew\(\) \? kindName\(look\.beast\) : beastById\(look\.beast\)\.name\.toLowerCase\(\)/],
    [`${dir}gifts.js`]: [/`\$\{kindNameSaid\(b\.id\)\} \(\$\{stageName\(c\.stage, t\)\}\)`/],
    "web/js/components/giftpanel.js": [/kindNameSaid\(BEASTS\.find\(\(b\) => b\.id === c\.beast\)\.id\)/, /\[b\.id, kindNameSaid\(b\.id\)\]/],
    "web/js/components/classbattle.js": [/import\("\.\.\/game\/beastnames\.js"\)/, /BEASTS\.some\(\(x\) => x\.id === id\) \? kindNameSaid\(id\) : t\(id\)/],
  };
  for (const [file, patterns] of Object.entries(sites)) {
    const src = read(file);
    assert.match(src, /beastnames\.js/, `${file} asks beastnames.js`);
    for (const re of patterns) assert.match(src, re, file);
  }
  // nowhere else works a kind's name out for itself (info.js: only its old, prototype-off wording)
  const stray = /beastById\([^)]*\)\.name|BEASTS\.find\([^)]*\)[^;\n]*\)\.name\b|\bt\(b\.name\)/;
  for (const file of Object.keys(sites).filter((f) => !f.endsWith("info.js"))) assert.ok(!stray.test(read(file)), `${file}: no name of its own making`);
  assert.equal(read(`${dir}info.js`).split(".name.toLowerCase()").length - 1, 2, "info.js: the food line and the old wording of the kind, no more");
});

test("the creature's own page says where the name is from, quietly, and only with the prototype on", () => {
  const page = read("web/js/game/creatures.js");
  assert.match(page, /if \(isEgg\(g\)\) return;\n\s+const origin = nameBlock\(g\);[^\n]*\n\s+if \(origin\) body\.append\(origin\);/, "under the creature's own block, never for an egg");
  assert.match(page, /const about = nameStory\(describe\(g\)\.beast\);\n\s+if \(!about\) return null;/);
  assert.match(page, /sayLine\(block\.querySelector\("\.cr-origin-say"\), about\.say, t\(about\.from\)\);/, "its sounds and its language, no label");
  assert.ok(!/Say it:/.test(page), "no \"Say it:\" on the page (the owner, 2026-12-26)");
  assert.match(page, /textContent = t\(about\.story\);/, "the story is in the learner's language");
  assert.match(page, /<strong translate="no"><\/strong><span class="cr-origin-own" translate="no" hidden><\/span>/, "the name itself is left as it is");
  const css = read("web/css/app.css");
  const rules = css.split("\n").filter((l) => l.startsWith(".cr-origin"));
  assert.ok(rules.length >= 4);
  for (const l of rules) assert.ok(!/background|border|box-shadow/.test(l), `plain text, no surface of its own: ${l}`);
});
