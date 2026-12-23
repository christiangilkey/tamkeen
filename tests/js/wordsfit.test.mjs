// The five tiles over a Vocab selection (Add to folder, Remove from folder, Important, Send, Delete): a name never
// breaks inside a word. The owner, 2026-12-23, of "Importan / t" at phone width: boxes keep their size and text gets
// smaller to fit, never cut off. components/steady.js (wordSize, fitWords, keepWordsWhole), app.css (.vsb-acts),
// pages/vocab.js. A bug fix for everyone: no prototype switch.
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
function standIn({ base = 12, tile = 61.6, pad = 4, needs, width = 340, grow = 0 }) {
  const props = new Map();
  const state = { width, tile, measured: 0 };
  const row = {
    isConnected: true,
    dataset: {},
    style: { setProperty: (k, v) => props.set(k, v), removeProperty: (k) => props.delete(k), getPropertyValue: (k) => props.get(k) || "" },
    getBoundingClientRect: () => ({ width: state.width }),
  };
  const size = () => parseFloat(props.get("--fit-size")) || base;
  const texts = needs.map((need) => {
    const box = { box: true, getBoundingClientRect: () => ({ width: state.tile }) };
    return {
      style: {},
      parentElement: box,
      getBoundingClientRect() {
        state.measured++;
        const longest = (need * size()) / base + (size() < base ? grow : 0);
        return { width: this.style.width === "min-content" ? longest : Math.min(longest, state.tile - 2 * pad) };
      },
    };
  });
  globalThis.getComputedStyle = (el) => (el.box
    ? { paddingLeft: `${pad}px`, paddingRight: `${pad}px`, borderLeftWidth: "0px", borderRightWidth: "0px" }
    : { fontSize: `${size()}px` });
  return { row, texts, state, size, fit: () => props.get("--fit-size") || "" };
}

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

test("a word no size can fit: the smallest size, and only then may it wrap (never out of its tile)", () => {
  const { row, texts, fit } = standIn({ needs: [40, 44, 140, 30, 38] });
  assert.equal(fitWords(row, texts), 8);
  assert.equal(fit(), "8px");
  assert.equal(row.dataset.fit, "cut");
});

test("fitted again with more room: the smaller size and the last-resort mark are taken away", () => {
  const { row, texts, state, fit } = standIn({ needs: [40, 44, 140, 30, 38] });
  fitWords(row, texts);
  assert.equal(row.dataset.fit, "cut");
  state.tile = 160;
  assert.equal(fitWords(row, texts), 12);
  assert.equal(fit(), "");
  assert.equal(row.dataset.fit, undefined);
});

test("a row that isn't shown (the bar is hidden until Select): nothing measured, nothing set", () => {
  const { row, texts, state, fit } = standIn({ needs: [40, 44, 64, 30, 38], width: 0 });
  assert.equal(fitWords(row, texts), 0);
  assert.equal(state.measured, 0);
  assert.equal(fit(), "");
  assert.equal(fitWords(row, []), 0, "no names: nothing to do");
});

test("kept true: fitted at once, again when a name changes or the width does, not when only the height does", () => {
  const seen = {};
  const before = { RO: globalThis.ResizeObserver, MO: globalThis.MutationObserver, doc: globalThis.document };
  globalThis.ResizeObserver = class { constructor(cb) { seen.resize = cb; } observe(el) { seen.resized = el; } disconnect() { seen.resizeOff = true; } };
  globalThis.MutationObserver = class { constructor(cb) { seen.change = cb; } observe(el, opts) { seen.watched = [el, opts]; } disconnect() { seen.changeOff = true; } };
  const fonts = { addEventListener: (name, cb) => { seen.font = [name, cb]; }, removeEventListener: (name, cb) => { seen.fontOff = [name, cb]; } };
  globalThis.document = { fonts };
  try {
    const { row, texts, state, fit } = standIn({ needs: [40, 44, 57, 30, 38] });
    let asked = 0;
    keepWordsWhole(row, () => { asked++; return texts; });
    assert.equal(fit(), "11.25px", "fitted at once");
    assert.equal(seen.resized, row);
    assert.deepEqual(seen.watched, [row, { childList: true, subtree: true, characterData: true }], "names only: its own style changes don't call it back");

    const n = asked;
    seen.resize();
    assert.equal(asked, n, "same width (only taller): not fitted again, so it can't go round in circles");
    state.width = 380; state.tile = 69.6;
    seen.resize();
    assert.equal(asked, n + 1);
    assert.equal(fit(), "", "wider tiles: back to the full size");

    state.tile = 61.6;
    seen.change();
    assert.equal(fit(), "11.25px", "a name changed (the app's language arrived): fitted again");

    assert.equal(seen.font[0], "loadingdone");
    seen.font[1]();
    assert.equal(asked, n + 3, "a font came in: fitted again");
    row.isConnected = false;
    seen.font[1]();
    assert.equal(asked, n + 3, "the page is gone: nothing more is measured");
    assert.deepEqual(seen.fontOff, seen.font, "and everything lets go");
    assert.ok(seen.resizeOff && seen.changeOff);

    assert.doesNotThrow(() => keepWordsWhole(null, () => []), "no row on the page: nothing happens");
  } finally {
    globalThis.ResizeObserver = before.RO; globalThis.MutationObserver = before.MO; globalThis.document = before.doc;
  }
});

test("the stylesheet: no break and no hyphen inside a word in these five tiles, the size from the fit, Korean at its spaces", () => {
  const css = read("web/css/app.css");
  assert.match(css, /\.vsb-acts \.vi-tool \{ font-size: var\(--fit-size, var\(--fs-12\)\); \}/, "the fitted size, or the scale's 12 when everything fits");
  assert.match(css, /\.vsb-acts \.vi-tool span \{ overflow-wrap: normal; -webkit-hyphens: manual; hyphens: manual; \}/);
  assert.match(css, /\.vsb-acts:lang\(ko\) \.vi-tool span \{ word-break: keep-all; \}/);
  assert.match(css, /\.vsb-acts\[data-fit="cut"\] \.vi-tool span \{ overflow-wrap: anywhere; \}/, "the last resort keeps the text inside its tile");
  assert.match(css, /\.vsb-acts \{ display: grid; grid-auto-flow: column; grid-auto-columns: minmax\(0, 1fr\); gap: var\(--s-8\); \}/, "the tiles keep their equal size");
});

test("only this row was changed: the same tiles elsewhere (a word's tools) are as they were", () => {
  const css = read("web/css/app.css");
  assert.ok(css.includes(".vi-tool span { max-width: 100%; overflow-wrap: break-word; -webkit-hyphens: auto; hyphens: auto; }"), "the shared rule is untouched");
  for (const file of ["web/js/components/wordtools.js", "web/js/components/wordeditor.js", "web/js/pages/review.js"]) {
    assert.doesNotMatch(read(file), /keepWordsWhole|fitWords/, `${file} is not part of this fix`);
  }
});

test("the Vocab page: the five tiles are fitted for everyone, with no prototype switch, and the phone app gets the helper", () => {
  const vocab = read("web/js/pages/vocab.js");
  assert.match(vocab, /import \{ keepWordsWhole \} from "\.\.\/components\/steady\.js";/);
  const call = vocab.split("\n").find((line) => line.includes("keepWordsWhole($("));
  assert.ok(call, "the call is there");
  assert.match(call, /keepWordsWhole\(\$\("\.vsb-acts"\), \(\) => \[\.\.\.view\.querySelectorAll\("\.vsb-acts \.vi-tool > span"\)\]\);/);
  assert.doesNotMatch(call, /feature\(/, "a bug fix: not behind a switch");
  for (const id of ["bulk-add", "bulk-remove", "bulk-important", "bulk-send", "bulk-delete"]) {
    assert.match(vocab, new RegExp(`class="vi-tool[^"]*" id="${id}"[^>]*>\\$\\{[^}]+\\}<span>`), `${id}: an icon over its name, as before`);
  }
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/components\/steady\.js"/);
});
