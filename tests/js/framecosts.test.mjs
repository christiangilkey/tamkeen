// The performance pass (2026-12-04): work that every frame did for nothing.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");

test("reduce motion is asked of the browser once, then read: 60 asks a frame in a battle before", async () => {
  let asked = 0;
  const list = { matches: false };
  globalThis.matchMedia = () => { asked++; return list; };
  const { calm } = await import("../../web/js/game/daylight-ui.js");
  for (let i = 0; i < 100; i++) assert.equal(calm(), false);
  assert.equal(asked, 1);
  list.matches = true; // (the setting changed: the kept answer follows it)
  assert.equal(calm(), true);
  globalThis.matchMedia = () => ({ matches: false }); // (another browser function: asked afresh)
  assert.equal(calm(), false);
  delete globalThis.matchMedia;
  assert.equal(calm(), false);
});

test("the ring's reduce-motion check keeps its answer too", () => {
  assert.match(src("cue-ui.js"), /if \(stillAsk !== matchMedia\)/);
});

test("a battle writes its combo label only when it changes (a write every frame laid the page out anew)", () => {
  const s = src("livebattle-ui.js");
  assert.match(s, /if \(combo\.hidden !== !v\.combo\) combo\.hidden = !v\.combo;/);
  assert.doesNotMatch(s, /^\s*combo\.hidden = !v\.combo;/m);
});
