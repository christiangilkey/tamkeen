// A tile's own shorter name (web/js/review/tilenames.js), for the languages whose usual name is one long word that a
// phone's tile cannot hold whole. The owner, 2026-12-23: "nothing divides"; the full name stays wherever there is
// room, so these are the tiles' own and never the dictionaries'.
//   node --test tests/js/tilenames.test.mjs

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { TILE_NAMES, tileName } from "../../web/js/review/tilenames.js";
import { TOOLS } from "../../web/js/review/vocabedit.js";
import { UI_LANGUAGE_CODES } from "../../web/js/i18n.js";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const dictionary = (code) => JSON.parse(read(`web/i18n/${code}.json`));
const longest = (name) => Math.max(...name.split(/[\s-]+/).map((w) => [...w].length));

test("only languages the app is shown in, never English, and only names of a word's tools", () => {
  const labels = TOOLS.map((x) => x[2]);
  for (const [code, names] of Object.entries(TILE_NAMES)) {
    assert.ok(UI_LANGUAGE_CODES.includes(code), `${code} is a language of the app`);
    assert.notEqual(code, "en", "English keeps its names");
    assert.ok(!["ja", "zh"].includes(code), "Japanese and Chinese wrap between characters: left as they are");
    assert.ok(Object.keys(names).length > 0);
    for (const english of Object.keys(names)) assert.ok(labels.includes(english), `${code}: "${english}" is a tile`);
  }
});

test("each is really shorter than the usual name it stands in for, and short enough for a 360 px phone's tile", () => {
  for (const [code, names] of Object.entries(TILE_NAMES)) {
    const d = dictionary(code);
    for (const [english, short] of Object.entries(names)) {
      const usual = d[english] || english;  // (a name the dictionary leaves in English)
      assert.notEqual(short, usual, `${code} ${english}: a different name`);
      assert.ok(longest(short) < longest(usual), `${code} ${english}: "${short}" has a shorter longest word than "${usual}"`);
      assert.ok(longest(short) <= 9, `${code} ${english}: "${short}" is at most nine letters a word`);
      assert.equal(short, short.trim());
      assert.doesNotMatch(short, /[<>&"]/, "plain words");
    }
  }
});

test("asked for by the app's language and the tile's English name; anything else gets the usual name", () => {
  assert.equal(tileName("Mnemonic", "es"), "Truco");
  assert.equal(tileName("Important", "es"), "Marcar");
  assert.equal(tileName("Sentence", "es"), null, "\"Frase\" fits: left alone");
  assert.equal(tileName("Sentence", "ru"), "Пример");
  assert.equal(tileName("Mnemonic", "en"), null);
  assert.equal(tileName("Mnemonic", "ar"), null);
  assert.equal(tileName("Mnemonic", undefined), null);
  assert.equal(tileName("constructor", "es"), null);
  assert.equal(tileName("Mnemonic", "__proto__"), null);
  assert.equal(tileName("toString", "toString"), null);
});

test("the full names are untouched: the shared English names are as they were, and the dictionaries still hold their own", () => {
  // (the names a tool's own heading, Settings and the tiles over a Vocab selection go on showing)
  assert.deepEqual(TOOLS.map((x) => x[2]), ["Mnemonic", "Sentence", "Record", "Folders", "Important"]);
  for (const [code, names] of Object.entries(TILE_NAMES)) {
    const d = dictionary(code);
    for (const [english, short] of Object.entries(names)) assert.notEqual(d[english], short, `${code}: the dictionary's "${english}" is not the tile's short name`);
  }
});

test("only a word's tools use them, marked so the page's translating leaves them be; the string extractor skips the file", () => {
  const tools = read("web/js/components/wordtools.js");
  assert.match(tools, /import \{ tileName \} from "\.\.\/review\/tilenames\.js";/);
  assert.match(tools, /import \{ t, uiLanguage \} from "\.\.\/i18n\.js";/);
  assert.ok(tools.includes('const short = tileName(label, uiLanguage());'));
  assert.ok(tools.includes('if (short) Object.assign(b.querySelector("span"), { textContent: short }).setAttribute("translate", "no");'));
  assert.doesNotMatch(read("web/js/pages/vocab.js"), /tilenames/, "the wider tiles over a Vocab selection keep the full names");
  // (nothing here is English to translate: found by the extractor, each would be asked for in sixteen languages)
  assert.ok(read("tools/i18n/extract.mjs").includes("/web\\/js\\/review\\/tilenames\\.js$/"));
  // (the phone and web app take the whole review folder, this file with it)
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/review",/);
});

test("they are marked as machine-made until a native speaker has read them", () => {
  assert.match(read("web/js/review/tilenames.js"), /MACHINE-MADE: chosen by the assistant, not yet read by a native speaker/);
});
