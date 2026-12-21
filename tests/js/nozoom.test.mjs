// No pinch zoom of the whole app, no marking or phone menu on game screens, and a farm whose top and chips hold still
// (the owner, 2026-12-18: "the screen's jumping around and changing formatting sometimes as well in farming", "If there's
// a way we could disable the pinch to zoom as well").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { startNoZoom } from "../../web/js/nozoom.js";
import { pinchZoom } from "../../web/js/pagelayout.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const css = read("web/css/app.css"), review = read("web/css/review.css");

/** A page that keeps its listeners, and an event on it. */
function page() {
  const heard = {}, options = {};
  startNoZoom({ addEventListener: (type, f, o) => { heard[type] = f; options[type] = o; } });
  const send = (type, more = {}) => {
    let stopped = false;
    heard[type]({ cancelable: true, preventDefault: () => { stopped = true; }, ...more });
    return stopped;
  };
  return { send, options };
}
/** Something on the page, inside these selectors. */
const inside = (...names) => ({ closest: (sel) => (names.some((n) => sel.split(", ").includes(n)) ? {} : null) });

test("a pinch doesn't zoom the app: the viewport line, touch-action, and Safari's own pinch events", () => {
  for (const f of ["web/index.html", "mobile/src/index.html"]) {
    const line = read(f).match(/<meta name="viewport" content="([^"]+)"/)[1];
    for (const part of ["width=device-width", "initial-scale=1", "minimum-scale=1", "maximum-scale=1", "user-scalable=no"]) assert.ok(line.split(/, */).includes(part), `${f}: ${part}`);
  }
  assert.match(css, /^html \{ touch-action: pan-x pan-y; \}/m, "fingers scroll only");
  const p = page();
  assert.equal(p.send("gesturestart"), true);
  assert.equal(p.send("gesturechange"), true);
  assert.equal(p.options.gesturestart.passive, false, "or Safari ignores it");
  assert.equal(p.send("gesturestart", { cancelable: false }), false, "nothing to stop");
});

test("every version starts it, and the phone builds carry the file", () => {
  for (const f of ["web/js/app.js", "mobile/src/js/app.js"]) {
    const js = read(f);
    assert.match(js, /import \{ startNoZoom \} from "[^"]*nozoom\.js";/, f);
    assert.match(js, /\n\s*startNoZoom\(\);/, f);
    assert.doesNotMatch(js, /viewport\.content \+=/, `${f}: the line is in index.html`);
  }
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/nozoom\.js",/);
});

test("a held finger opens no phone menu on a game screen; text boxes, reading and a mouse keep theirs", () => {
  const p = page();
  for (const game of [".live-wrap", ".battle-wrap", ".habitat"]) assert.equal(p.send("contextmenu", { pointerType: "touch", target: inside(game) }), true, game);
  assert.equal(p.send("contextmenu", { pointerType: "touch", target: inside(".live-wrap", "textarea") }), false, "paste");
  assert.equal(p.send("contextmenu", { pointerType: "mouse", target: inside(".live-wrap") }), false);
  assert.equal(p.send("contextmenu", { pointerType: "touch", target: inside(".reader") }), false);
  assert.equal(p.send("contextmenu", { target: null }), false);
});

test("words on game screens can't be marked, and their text boxes still work", () => {
  assert.match(css, /\n\.live-wrap, \.battle-wrap, \.habitat \{ -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; \}/);
  assert.match(css, /\n:is\(\.live-wrap, \.battle-wrap, \.habitat\) :is\(input, textarea, \[contenteditable="true"\]\) \{ -webkit-touch-callout: default; -webkit-user-select: text; user-select: text; \}/);
  const docked = review.match(/\.live-wrap \.rv-docked \{[^}]*\}/g) || [];
  for (const rule of docked) assert.doesNotMatch(rule, /user-select/, "the card in the dock is part of the game screen");
});

test("a lesson's pages keep a pinch of their own, from the whole page to 5 times", () => {
  assert.equal(pinchZoom(1, 2), 2);
  assert.equal(pinchZoom(2, 1.5), 3);
  assert.equal(pinchZoom(2, 10), 5, "no closer");
  assert.equal(pinchZoom(2, 0.1), 1, "no smaller than the page");
  assert.equal(pinchZoom(1, 1.04), 1, "a tremble is no zoom");
  assert.equal(pinchZoom(2, 0), 2);
  assert.equal(pinchZoom(2, NaN), 2);
  const js = read("web/js/components/pagesheet.js");
  assert.match(js, /if \(editing \|\| e\.touches\.length !== 2\) \{ pinch = null; return; \}/, "never while moving text boxes");
  assert.match(js, /if \(last\) \{ clearTimeout\(last\.timer\); last = null; \}/, "its first finger is no tap");
  assert.match(js, /zoomTo\(z, p\.i, p\.fx, p\.fy, x, y\)\);\n {2}\}, \{ passive: false \}\);/);
});

test("the farm's top is whole and holds still: two rows on a phone, one on its side, the numbers keep their width", () => {
  const js = read("web/js/game/farmpage.js");
  assert.match(js, /small = top\.clientWidth < 520, low = window\.innerHeight < 480;/);
  assert.match(js, /top\.classList\.toggle\("two", small && !low\);\n {4}top\.classList\.toggle\("low", small && low\);/);
  assert.match(js, /holdFigures\(\$\("\.farmp-glow b"\)/);
  assert.match(js, /holdFigures\(\$\("\.farmp-barn b"\)/);
  assert.match(js, /fitSteps\(today, \(\) => .*, 2\);/, "the chips stay on one row");
  assert.match(css, /\n\.farmp-top\.two \{ flex-wrap: wrap;/);
  for (const n of [1, 2]) {
    assert.ok(css.includes(`.farmp-season span[data-fit="${n}"]`), `the season, step ${n}`);
    assert.ok(css.includes(`.farmp-today[data-fit="${n}"]`), `the chips, step ${n}`);
  }
});

test("long words get smaller instead of cut: a Muffle's order, a catch's notice, the best streak", () => {
  assert.match(read("web/js/game/farmingame-ui.js"), /fitSteps\(say, \(\) => say\.scrollWidth > say\.clientWidth \+ 1, 5\)/);
  assert.match(css, /\.farmp-order-say\[data-fit="5"\] \{ flex-wrap: wrap;/);
  const reveal = read("web/js/game/reveal.js");
  assert.match(reveal, /if \(cut\(\)\) root\.classList\.add\("wrap"\);/);
  assert.match(css, /\.loot\.wrap \.loot-text \{ white-space: normal; \}/);
  assert.match(read("web/js/pages/review.js"), /fitSteps\(\$\("\.rv-best"\)/);
  assert.match(review, /\.rv-best\[data-fit="1"\]/);
});
