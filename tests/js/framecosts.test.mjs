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

test("a battle's question timer writes its colour and seconds only when they change, and its bar lays out only itself", () => {
  const s = src("livebattle-ui.js");
  assert.match(s, /if \(quizBar\.cls !== cls\) \{ quizBar\.cls = cls; bar\.className = cls; \}/);
  assert.match(s, /if \(quizBar\.left !== left\) \{ quizBar\.left = left; \$\("\.lbq-left"\)\.textContent = left; \}/);
  assert.doesNotMatch(s, /bar\.className = share/, "the colour written every frame again");
  const css = readFileSync(new URL("../../web/css/app.css", import.meta.url), "utf8");
  assert.match(css, /\.lbq-bar \{[^}]*contain: size layout;/, "the bar's width change lays out only the bar");
});

test("the battle's floating numbers rise with translate, not margin-top (which laid the page out every frame)", () => {
  const css = readFileSync(new URL("../../web/css/app.css", import.meta.url), "utf8");
  const frames = css.match(/@keyframes lb-float \{[^\n]*\}/)[0];
  assert.doesNotMatch(frames, /margin/);
  assert.match(frames, /translate: 0 var\(--s-8\)/);
});

test("a resting card doesn't ask the page for its width at every step of its wait (2026-12-29: seconds of lag after each attack)", () => {
  const s = src("livebattle-ui.js"), fit = s.slice(s.indexOf("function sayFit("), s.indexOf("function sayMeasure("));
  assert.ok(fit.indexOf("if (sayAsked.get(cd) === said) return;") < fit.indexOf("clientWidth"), "asked only when its words, its look or the room changed");
  assert.match(s, /const fitAll = \(\) => requestAnimationFrame\(\(\) => \{[^\n]*\n\s*sayRooms\+\+;/, "a new size: measured again");
  const paint = s.slice(s.indexOf("function paintMoves("), s.indexOf("const fitOne ="));
  assert.equal((paint.match(/cd\.(innerHTML|textContent) = /g) || []).length, 2, "its words are written in one place, only when they change");
});

test("the page under a fight sleeps while it is covered, and wakes as it was (coverpage.js)", async () => {
  const { coverPage } = await import("../../web/js/game/coverpage.js");
  const part = (top) => ({ clientWidth: 360, clientHeight: 600, scrollTop: top, firstElementChild: {}, style: { containIntrinsicSize: "", contentVisibility: "" } });
  const view = part(420), bar = part(0), doc = { querySelectorAll: () => [bar, view] };
  globalThis.getComputedStyle = () => ({ paddingLeft: "8px", paddingRight: "8px", paddingTop: "0px", paddingBottom: "0px" });
  const one = coverPage(doc), two = coverPage(doc); // (the next fight opens before the last one has closed)
  assert.equal(view.style.contentVisibility, "hidden");
  assert.equal(view.style.containIntrinsicSize, "344px 600px", "it keeps its room");
  view.scrollTop = 0; // (asleep, a page has no length)
  one(); one();
  assert.equal(view.style.contentVisibility, "hidden", "still covered by the second");
  two();
  assert.deepEqual([view.style.contentVisibility, view.style.containIntrinsicSize, view.scrollTop], ["", "", 420]);
  const again = coverPage(doc);
  view.firstElementChild = {}; view.scrollTop = 0; // (another page came in meanwhile)
  again();
  assert.equal(view.scrollTop, 0);
  delete globalThis.getComputedStyle;
  const s = src("livebattle-ui.js");
  assert.match(s, /uncover = coverPage\(\);[^\n]*\n  requestAnimationFrame\(frame\);/, "asleep only once the fight runs");
  assert.match(s, /uncover\(\);\n    el\.remove\(\);/, "awake before the fight's screen goes");
});
