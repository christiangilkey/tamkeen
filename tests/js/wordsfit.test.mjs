// Rows of tiles (an icon over its name): a name never breaks inside a word. The owner, 2026-12-23, of "Importan / t"
// at phone width: boxes keep their size and text gets smaller to fit, never cut off. The five tiles over a Vocab
// selection (Add to folder, Remove from folder, Important, Send, Delete), and a word's tools (Mnemonic, Sentence,
// Record, Folders, Important) in the word editor and on the back of a review card. components/steady.js (wordSize,
// fitWords, keepWordsWhole), app.css (.vi-tool), review.css, pages/vocab.js, components/wordtools.js. A bug fix for
// everyone: no prototype switch.
//   node --test tests/js/wordsfit.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { fitWords, keepWordsWhole, wordSize } from "../../web/js/components/steady.js";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

/**
 * A row of tiles stood in for: each name's longest word is `needs[i]` px wide at the base size and scales with the
 * size the row is given (`grow` px more than in step, as real letters do). `tile` is a tile's width, `pad` its padding.
 */
function standIn({ base = 12, tile = 61.6, pad = 4, needs, width = 340, grow = 0, kind = "row", names = null }) {
  const props = new Map();
  const state = { width, tile, measured: 0 };
  const row = {
    row: true,
    isConnected: true,
    className: kind,
    dataset: {},
    style: { setProperty: (k, v) => props.set(k, v), removeProperty: (k) => props.delete(k), getPropertyValue: (k) => props.get(k) || "" },
    getBoundingClientRect: () => ({ width: state.width * 0.3 }),  // (the drawn box of a card being turned over: never to be believed)
  };
  const size = () => parseFloat(props.get("--fit-size")) || base;
  const texts = needs.map((need, i) => {
    const box = { box: true, getBoundingClientRect: () => ({ width: state.tile * 0.3 }) };
    return {
      style: {},
      dataset: {},
      textContent: names ? names[i] : `name ${i}`,
      parentElement: box,
      need,
      getBoundingClientRect: () => ({ width: 1 }),
      get clientWidth() { return Math.round(state.tile - 2 * pad); },
      get scrollWidth() { return Math.round(Math.max(state.tile - 2 * pad, (need * size()) / base)); },  // (reading these measures nothing: no min-content pass)
    };
  });
  // What layout made of each thing (the stylesheet's computed widths), as the helper reads it.
  row.computed = () => ({ width: state.width > 0 ? `${state.width}px` : "auto" });
  for (const el of texts) {
    el.parentElement.computed = () => ({ width: `${state.tile}px`, boxSizing: "border-box", paddingLeft: `${pad}px`, paddingRight: `${pad}px`, borderLeftWidth: "0px", borderRightWidth: "0px" });
    el.computed = () => {
      const longest = (el.need * size()) / base + (size() < base ? grow : 0);
      if (el.style.width === "min-content") state.measured++;
      return { fontSize: `${size()}px`, width: `${el.style.width === "min-content" ? longest : Math.min(longest, state.tile - 2 * pad)}px` };
    };
  }
  return { row, texts, state, size, fit: () => props.get("--fit-size") || "" };
}
globalThis.getComputedStyle = (el) => el.computed();

test("wordSize: the largest size at which the word fits, on a quarter-pixel grid, never under the smallest", () => {
  assert.equal(wordSize(12, 53.6, 50), 12, "a word that fits keeps the size");
  assert.equal(wordSize(12, 53.6, 53.6), 12);
  assert.equal(wordSize(12, 53.6, 64), 10, "12 × 53.6 / 64 = 10.05, down to the grid");
  assert.equal(wordSize(12, 47.6, 64), 8.75);
  assert.ok((wordSize(12, 53.6, 57) * 57) / 12 <= 53.6, "at the size it gives, the word is no wider than its room");
  assert.equal(wordSize(12, 10, 64), 8, "never under the smallest size");
  assert.equal(wordSize(12, 10, 64, { min: 9 }), 9);
  for (const bad of [[0, 50, 60], [12, 0, 60], [12, 50, 0], [12, NaN, 60]]) assert.equal(wordSize(...bad), bad[0], "nothing to measure: the size as it was");
});

test("everything fits: nothing is set, the names keep the stylesheet's size", () => {
  const { row, texts, fit } = standIn({ needs: [40, 44, 50, 30, 38] });
  assert.equal(fitWords(row, texts), 12);
  assert.equal(fit(), "");
  assert.equal(row.dataset.fit, undefined);
  for (const el of texts) assert.deepEqual(el.style, { width: "", maxWidth: "" }, "the measuring leaves no trace on the names");
});

test("one word too long (\"Important\" at 390 px): one smaller size for the whole row, at which it fits", () => {
  const { row, texts, fit } = standIn({ needs: [40, 44, 57, 30, 38] });  // (a tile's room is 61.6 − 8 = 53.6)
  const size = fitWords(row, texts);
  assert.equal(size, 11.25);
  assert.equal(fit(), "11.25px", "set once, on the row: every tile's name takes it");
  assert.ok((57 * size) / 12 <= 53.6);
  assert.equal(row.dataset.fit, undefined);
});

test("the longest word of all decides (\"Importante\", \"hinzufügen\", \"Отправить\"), at every width", () => {
  for (const [tile, want] of [[55.6, 8.75], [58.6, 9.25], [61.6, 10], [69.6, 11.5]]) {
    const { row, texts } = standIn({ tile, needs: [52, 61, 64, 30, 38] });
    assert.equal(fitWords(row, texts), want, `tile ${tile}`);
  }
});

test("letters that don't shrink exactly in step: it looks again and goes down until the word really fits", () => {
  const { row, texts, size } = standIn({ needs: [40, 44, 64, 30, 38], grow: 0.6 });
  const got = fitWords(row, texts);
  assert.ok(got < 10, "smaller than the sum alone gives");
  assert.ok((64 * got) / 12 + 0.6 <= 53.6 + 0.05, "and at that size it fits");
  assert.equal(size(), got);
  assert.equal(row.dataset.fit, undefined);
});

const cut = (texts) => texts.map((el) => el.dataset.fit === "cut");

test("a word no size can fit: it alone may be divided, and the other names are not made tiny for it", () => {
  const { row, texts, fit } = standIn({ needs: [40, 44, 140, 30, 38] });  // (140 px in 53.6 would need 4.6 px text)
  assert.equal(fitWords(row, texts), 12, "the others fit as they are: full size");
  assert.equal(fit(), "");
  assert.deepEqual(cut(texts), [false, false, true, false, false], "only the name with that word is marked");
  assert.equal(row.dataset.fit, undefined);

  const two = standIn({ needs: [40, 44, 140, 30, 57] });
  assert.equal(fitWords(two.row, two.texts), 11.25, "another name still needs a smaller size, and gets it");
  assert.deepEqual(cut(two.texts), [false, false, true, false, false]);
});

test("the smallest size is where shrinking stops: a word that still doesn't fit there is the one divided", () => {
  const { row, texts, fit } = standIn({ needs: [40, 44, 80, 30, 57] });  // (80 px needs 8.04: 8, on the grid)
  assert.equal(fitWords(row, texts), 8);
  assert.deepEqual(cut(texts), [false, false, false, false, false], "it fits at 8 px: nothing divided");
  assert.equal(fit(), "8px");

  const grown = standIn({ needs: [40, 44, 80, 30, 57], grow: 0.6 });  // (its letters don't shrink quite in step: at 8 px it is still too long)
  assert.equal(fitWords(grown.row, grown.texts), 8);
  assert.deepEqual(cut(grown.texts), [false, false, true, false, false]);
});

test("fitted again with more room: the smaller size and the divided mark are taken away", () => {
  const { row, texts, state, fit } = standIn({ needs: [40, 44, 140, 30, 57] });
  fitWords(row, texts);
  assert.deepEqual(cut(texts), [false, false, true, false, false]);
  assert.equal(fit(), "11.25px");
  state.tile = 160;
  assert.equal(fitWords(row, texts), 12);
  assert.equal(fit(), "");
  assert.deepEqual(cut(texts), [false, false, false, false, false]);
});

test("a tile whose width leaves its padding out (content-box) has all of it for the name", () => {
  const { row, texts } = standIn({ tile: 53.6, needs: [40, 44, 53, 30, 38] });
  for (const el of texts) { const real = el.parentElement.computed; el.parentElement.computed = () => ({ ...real(), boxSizing: "content-box" }); }
  assert.equal(fitWords(row, texts), 12, "53 px of word in 53.6 px of room: nothing to shrink");
});

test("a row that isn't shown (the bar is hidden until Select): nothing measured, nothing set", () => {
  const { row, texts, state, fit } = standIn({ needs: [40, 44, 64, 30, 38], width: 0 });
  assert.equal(fitWords(row, texts), 0);
  assert.equal(state.measured, 0);
  assert.equal(fit(), "");
  assert.equal(fitWords(row, []), 0, "no names: nothing to do");
});

/** The page's observers and fonts stood in for; `run(seen)` gets what each watcher was given. */
function withPage(run) {
  const before = { RO: globalThis.ResizeObserver, MO: globalThis.MutationObserver, doc: globalThis.document };
  const seen = { watchers: [] };
  globalThis.ResizeObserver = class { constructor(cb) { this.w = {}; seen.watchers.push(this.w); this.w.resize = cb; } observe(el) { this.w.resized = el; } disconnect() { this.w.resizeOff = true; } };
  globalThis.MutationObserver = class { constructor(cb) { this.w = seen.watchers[seen.watchers.length - 1]; this.w.change = cb; } observe(el, opts) { this.w.watched = [el, opts]; } disconnect() { this.w.changeOff = true; } };
  seen.fontListeners = new Set();
  globalThis.document = { documentElement: { lang: "en" }, fonts: { addEventListener: (name, cb) => { assert.equal(name, "loadingdone"); seen.fontListeners.add(cb); }, removeEventListener: (name, cb) => seen.fontListeners.delete(cb) } };
  try { run(seen); } finally { globalThis.ResizeObserver = before.RO; globalThis.MutationObserver = before.MO; globalThis.document = before.doc; }
}

test("kept true: fitted at once, again when a name changes or the width does, not when only the height does", () => {
  withPage((seen) => {
    const { row, texts, state, fit } = standIn({ needs: [40, 44, 57, 30, 38], kind: "kept-true" });
    const stop = keepWordsWhole(row, () => texts);
    const w = seen.watchers[0];
    assert.equal(fit(), "11.25px", "fitted at once");
    assert.equal(w.resized, row);
    assert.deepEqual(w.watched, [row, { childList: true, subtree: true, characterData: true }], "names only: its own style changes don't call it back");

    let n = state.measured;
    w.resize();
    assert.equal(state.measured, n, "same width (only taller): not measured again, so it can't go round in circles");
    state.width = 380; state.tile = 69.6;
    w.resize();
    assert.ok(state.measured > n, "another width: measured");
    assert.equal(fit(), "", "wider tiles: back to the full size");

    state.width = 340; state.tile = 61.6;
    w.resize();
    assert.equal(fit(), "11.25px");
    texts[2].textContent = "another name";
    n = state.measured;
    w.change();
    assert.ok(state.measured > n, "a name changed (the app's language arrived): measured again");
    assert.equal(fit(), "11.25px");

    n = state.measured;
    for (const cb of seen.fontListeners) cb();
    assert.ok(state.measured > n, "a font came in: measured again");
    stop();
    assert.equal(seen.fontListeners.size, 0, "stopped: everything lets go");
    assert.ok(w.resizeOff && w.changeOff);

    assert.equal(typeof keepWordsWhole(null, () => []), "function", "no row on the page: nothing happens, and there is still something to call");
  });
});

test("the same tools on the next card: the size found before is put on at once, with nothing measured", () => {
  withPage((seen) => {
    const names = ["Mnemonic", "Sentence", "Record", "Folders", "Important"];
    const first = standIn({ needs: [58, 55, 44, 47, 57], tile: 58, kind: "next-card", names });
    keepWordsWhole(first.row, () => first.texts);
    const size = first.fit();
    assert.equal(size, "10.25px", "the first card is measured");
    assert.ok(first.state.measured > 0);

    const next = standIn({ needs: [58, 55, 44, 47, 57], tile: 58, kind: "next-card", names });
    keepWordsWhole(next.row, () => next.texts);
    assert.equal(next.fit(), size, "the next card's row has the size before it is ever laid out");
    assert.equal(next.state.measured, 0, "and nothing was measured for it: no extra layout when the card turns");
    seen.watchers[1].resize();  // (the row is laid out: its width is as remembered, and no word spills)
    assert.equal(next.state.measured, 0, "its width is as it was: still nothing measured");
    assert.equal(next.fit(), size);
    next.state.width = 300; next.state.tile = 52;
    seen.watchers[1].resize();
    assert.ok(next.state.measured > 0, "a real change of width is measured");
    assert.equal(next.fit(), "9px");
  });
});

test("a remembered size is only trusted while it holds: another width, a word that spills, a new font", () => {
  withPage((seen) => {
    const names = ["a", "b", "c", "d", "e"];
    const first = standIn({ needs: [40, 44, 57, 30, 38], kind: "trusted", names });
    keepWordsWhole(first.row, () => first.texts);
    assert.equal(first.fit(), "11.25px");

    const wider = standIn({ needs: [40, 44, 57, 30, 38], kind: "trusted", names, width: 380, tile: 69.6 });
    keepWordsWhole(wider.row, () => wider.texts);
    assert.equal(wider.fit(), "11.25px", "put on from memory first");
    seen.watchers[1].resize();
    assert.equal(wider.fit(), "", "the row turned out wider than remembered: measured, in the same frame, and full size");

    const spills = standIn({ needs: [40, 44, 70, 30, 38], kind: "trusted", names });  // (same names and width, but the letters are wider here)
    const stopSpills = keepWordsWhole(spills.row, () => spills.texts);
    assert.equal(spills.fit(), "", "from memory first: what the wider row last came to");
    seen.watchers[2].resize();
    assert.equal(spills.fit(), "9px", "a word spills at the remembered size: measured after all");
    stopSpills();

    const n = [first.state.measured, wider.state.measured];
    for (const cb of [...seen.fontListeners]) cb();  // (a font came in: nothing remembered holds, every row on the page is measured again)
    assert.ok(first.state.measured > n[0] && wider.state.measured > n[1]);
    assert.equal(spills.fit(), "9px", "a stopped row is left alone");
    const after = standIn({ needs: [40, 44, 57, 30, 38], kind: "trusted", names });
    keepWordsWhole(after.row, () => after.texts);
    seen.watchers[3].resize();
    assert.equal(after.fit(), "11.25px", "and a new row is right once it is laid out, whichever row was remembered last");
  });
});

test("a row that has left the page lets go when a font comes in, even if nobody stopped it", () => {
  withPage((seen) => {
    const { row, texts, state } = standIn({ needs: [40, 44, 57, 30, 38], kind: "gone" });
    keepWordsWhole(row, () => texts);
    assert.equal(seen.fontListeners.size, 1);
    row.isConnected = false;
    const n = state.measured;
    for (const cb of [...seen.fontListeners]) cb();
    assert.equal(state.measured, n, "nothing more is measured");
    assert.equal(seen.fontListeners.size, 0);
    assert.ok(seen.watchers[0].resizeOff && seen.watchers[0].changeOff);
  });
});

test("a row taken off the page stops waiting for fonts at once (nothing holds a screen drawn again), and waits again when it is back", () => {
  withPage((seen) => {
    const { row, texts, state, fit } = standIn({ needs: [40, 44, 57, 30, 38], tile: 61.6, kind: "drawn again" });
    keepWordsWhole(row, () => texts);
    const w = seen.watchers[0];
    w.resize();
    assert.equal(seen.fontListeners.size, 1, "on the page: it waits for fonts");
    const size = fit();
    assert.ok(size, "and is fitted");

    row.isConnected = false;  // (the creature's screen is drawn again: this row is thrown away, and nobody says so)
    state.width = 0;
    const n = state.measured;
    w.resize();
    assert.equal(seen.fontListeners.size, 0, "the one thing that held the row is let go");
    assert.equal(state.measured, n, "and nothing is measured for a row nobody sees");
    assert.ok(!w.resizeOff && !w.changeOff, "its own watchers stay: they hold nothing, and it may come back");

    row.isConnected = true;   // (put back on the page as it was)
    state.width = 340;
    w.resize();
    assert.equal(seen.fontListeners.size, 1, "back on the page: waiting for fonts again");
    assert.ok(state.measured > n, "and fitted again, in case a font came while it was away");
    assert.equal(fit(), size);
  });
});

test("the stylesheet: no break and no hyphen inside a word in any tile, the size from the fit, Korean at its spaces", () => {
  const css = read("web/css/app.css");
  assert.match(css, /\.vi-tool \{[^}]*font-size: var\(--fit-size, var\(--fs-12\)\);/, "the fitted size, or the scale's 12 when everything fits");
  assert.ok(css.includes(".vi-tool span { max-width: 100%; overflow-wrap: normal; -webkit-hyphens: manual; hyphens: manual; }"));
  assert.ok(css.includes(":lang(ko) > .vi-tool span { word-break: keep-all; }"));
  assert.ok(css.includes('.vi-tool span[data-fit="cut"] { overflow-wrap: anywhere; -webkit-hyphens: auto; hyphens: auto; }'), "the last resort, for that one name: divided, with a hyphen where there are rules for one, and inside its tile");
  assert.doesNotMatch(css, /\.vi-tool span \{[^}]*(break-word|hyphens: auto)/, "nothing lets a tile's name break inside a word again");
  for (const row of [".vsb-acts", ".vi-tools"]) {
    assert.ok(css.includes(`${row} { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: var(--s-8); }`), `${row}: the tiles keep their equal size`);
  }
  assert.match(read("web/css/review.css"), /\.rv \.vi-tool \{[^}]*font-size: var\(--fit-size, 13px\);/, "the reviewer's own larger tiles take the fitted size too");
  // The tiles' inner padding stays on the spacing scale (DESIGN.md 5: 4 is its smallest step; no 2px to make room).
  assert.match(css, /\.vi-tool \{[^}]*padding: var\(--s-8\) var\(--s-4\);/);
});

test("a creature's look names (\"Raidgeschmiedet\", \"Holographique\") get smaller with their row instead of breaking inside the word", () => {
  const css = read("web/css/app.css");
  assert.ok(css.includes(".cr-look-name { max-width: 100%; padding: 0 var(--s-4); overflow-wrap: normal; -webkit-hyphens: manual; hyphens: manual; text-align: center; font-size: var(--fit-size, var(--fs-12));"));
  assert.ok(css.includes('.cr-look-name[data-fit="cut"] { overflow-wrap: anywhere; -webkit-hyphens: auto; hyphens: auto; }'), "the same last resort as the tiles");
  assert.ok(css.includes(".cr-looks { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: var(--s-8); }"), "the pictures' tiles keep their size");
  const creatures = read("web/js/game/creatures.js");
  assert.match(creatures, /import \{ keepWordsWhole \} from "\.\.\/components\/steady\.js";/);
  assert.ok(creatures.includes('for (const row of [looks, colours]) keepWordsWhole(row, () => [...row.querySelectorAll(".cr-look-name")]);'), "both rows: the looks and the colourings");
});

test("every row of these tiles is fitted, for everyone, with no prototype switch, and the phone app gets the helper", () => {
  const vocab = read("web/js/pages/vocab.js");
  assert.match(vocab, /import \{ keepWordsWhole \} from "\.\.\/components\/steady\.js";/);
  const call = vocab.split("\n").find((line) => line.includes("keepWordsWhole($("));
  assert.ok(call, "the call is there");
  assert.match(call, /keepWordsWhole\(\$\("\.vsb-acts"\), \(\) => \[\.\.\.view\.querySelectorAll\("\.vsb-acts \.vi-tool > span"\)\]\);/);
  assert.doesNotMatch(call, /feature\(/, "a bug fix: not behind a switch");
  for (const id of ["bulk-add", "bulk-remove", "bulk-important", "bulk-send", "bulk-delete"]) {
    assert.match(vocab, new RegExp(`class="vi-tool[^"]*" id="${id}"[^>]*>\\$\\{[^}]+\\}<span>`), `${id}: an icon over its name, as before`);
  }

  // A word's tools: one place draws them for the word editor and for the back of a review card.
  const tools = read("web/js/components/wordtools.js");
  assert.match(tools, /import \{ keepWordsWhole \} from "\.\/steady\.js";/);
  const fitted = tools.split("\n").find((line) => line.includes("keepWordsWhole(row"));
  assert.match(fitted, /const stopFitting = keepWordsWhole\(row, \(\) => \[\.\.\.row\.querySelectorAll\("\.vi-tool > span"\)\]\);/);
  assert.doesNotMatch(fitted, /feature\(/);
  assert.match(tools, /function close\(\) \{\s+if \(closed\) return;\s+closeTool\(\);\s+closed = true;\s+stopFitting\(\);\s+\}/, "put away with the card: nothing is left watching");
  assert.match(tools, /class="vi-tool" data-tool="\$\{id\}"[^>]*>\$\{vocabIcon\(ic, 20\)\}<span>\$\{label\}<\/span>/, "an icon over its name, as before");
  assert.match(read("web/js/components/wordeditor.js"), /wordTools\(\$\("\.vi-tools"\)/, "the word editor draws them with it");
  assert.match(read("web/js/pages/review.js"), /wordTools\(face\.querySelector\("\.rv-tools"\)/, "and so does the back of a review card");

  const build = read("mobile/scripts/build-www.mjs");
  for (const file of ["js/components/steady.js", "js/components/wordtools.js"]) assert.ok(build.includes(`"${file}"`), `${file} is in the phone app`);
});
