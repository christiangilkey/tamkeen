// The lore loading screen (prototype lore_loading, web/js/game/loreload.js): the owner's eight lines, kept as he
// wrote them, short enough for one line of a phone, in every app language; picked at random, never twice running;
// switched off (the prototype off, or no page) it does nothing at all.
import "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COVER_MAX, PICTURE_MAX, LORE_DELAY, LORE_LINES, loreCover, loreHolder, loreWait, loreDone, pickLine } from "../../web/js/game/loreload.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const OWNER = ["Waking up Muffles", "Conjuring lost words", "Shooing the gulls", "Blowing purple fog away",
  "Lighting Waystones", "Listening to Echoes", "Rubbing Lamps", "Summoning Ifrit"];
const LANGS = ["ar", "ca", "ceb", "de", "es", "fa", "fr", "hi", "it", "ja", "ko", "pt", "ru", "th", "tl", "zh"];

test("the owner's eight lines, as he wrote them, each short enough for one phone line with its dots", () => {
  assert.deepEqual(LORE_LINES, OWNER);
  for (const l of LORE_LINES) assert.ok(l.length <= 28, l);
  assert.equal(LORE_DELAY, 300); // (decision 20 A: a shorter wait shows nothing)
});

test("every line in every app language", () => {
  for (const c of LANGS) {
    const d = JSON.parse(readFileSync(new URL(`../../web/i18n/${c}.json`, import.meta.url), "utf8"));
    for (const l of LORE_LINES) assert.ok(d[l] && d[l].trim() && d[l] !== l, `${c}: ${l}`);
  }
});

test("a line at random from the eight, never the same one twice running", () => {
  let prev = null;
  const seen = new Set();
  const rolls = [0, 0, 0.99, 0.99, 0.5, 0.13, 0.13, 0.7];
  for (let i = 0; i < 200; i++) {
    const r = rolls[i % rolls.length];
    const l = pickLine(() => r);
    assert.ok(LORE_LINES.includes(l));
    assert.notEqual(l, prev);
    prev = l;
    seen.add(l);
  }
  for (let i = 0; i < 400; i++) seen.add(pickLine());
  assert.equal(seen.size, LORE_LINES.length);
});

test("released in v0.92.0; with no page it touches nothing (no page here: any touch would throw)", () => {
  assert.equal(PROTOTYPES.lore_loading.released, true);
  const canvas = {}; // (not a real canvas: loreWait must not look at it while off)
  loreWait(canvas);
  loreDone(canvas);
  const c = loreCover();
  assert.equal(typeof c.done, "function");
  c.done();
  assert.equal(loreHolder(), null);
});

test("the scene gate calls it where a scene's first frame is held back, and where it first shows", () => {
  const src = readFileSync(new URL("../../web/js/game/render.js", import.meta.url), "utf8");
  assert.match(src, /else loreWait\(canvas\)/);
  assert.match(src, /if \(shown !== scene\) \{[^\n]*\n\s*loreDone\(canvas\);/);
});

test("a cover always comes off: taken over by the battle screen, gone with it if it closes first, or by itself within 8 s", () => {
  assert.ok(COVER_MAX <= 8000);
  const src = readFileSync(new URL("../../web/js/game/loreload.js", import.meta.url), "utf8");
  assert.match(src, /c\.gone = setTimeout\(/); // (the hard limit, whatever happens to the page)
  assert.equal([...src.matchAll(/c\.gone = setTimeout\(\(\) => \{ if \(cover === c\) dropCover\(\); \}, COVER_MAX\)/g)].length, 1);
  assert.match(src, /Date\.now\(\) < end && c\.next && c\.next\.isConnected && waits\.has\(c\.next\)\) c\.gone = setTimeout\(late, COVER_LOOK\); else dropCover\(\)/, "a held picture (lorePicture) stays while its next scene loads, and has a limit too");
  assert.match(src, /c\.gone = setTimeout\(late, COVER_MAX\)/); assert.ok(PICTURE_MAX <= 20000);
  assert.match(src, /c\.saw && cover === c\) dropCover\(\)/); // (the battle screen closed before its first frame)
  // only where the next screen is a battle, and only once a Connecting dialog has neither failed nor been cancelled
  const calls = { "game/adventure-ui.js": 2, "game/ranked-ui.js": 1, "game/raid-ui.js": 1, "components/classbattle.js": 1 };
  for (const [f, n] of Object.entries(calls)) {
    const code = readFileSync(new URL(`../../web/js/${f}`, import.meta.url), "utf8");
    const at = [...code.matchAll(/loreCover\(\);/g)];
    assert.equal(at.length, n, f);
    if (f !== "game/adventure-ui.js") assert.match(code.slice(at[0].index - 120, at[0].index), /if \(cancelled\)/, `${f}: after the cancel check`);
    else { assert.match(code.slice(at[0].index - 60, at[0].index), /async function playArea/, "the area's own start: after the words popup"), assert.match(code.slice(at[1].index - 260, at[1].index), /async function playHome/, "the way home after the last boss (prototype last_ending)"); assert.match(code, /loreCover\(\)\.done\(\); toast/, "couldn't be shown: it comes off"); }
  }
});
