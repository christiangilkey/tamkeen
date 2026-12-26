// The game's look on what opens over a game, and on the cards in it (prototype game_popups): web/js/gamelook.js,
// web/js/pixelicons.js, web/css/gamelook.css. The study side must not change by a pixel.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const read = (f) => readFileSync(ROOT + f, "utf8");

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { PROTOTYPES, feature, setPrototype } = await import("../../web/js/prototype.js");
const { PIXELS, PIXEL_NAMES, pixelIconCss, pixelPath, pixelRows, pixelUnit } = await import("../../web/js/pixelicons.js");
const { GAME_SCREEN, LONG_TEXT, OVER_GAME, inGameLook, keyboardRoom, markLong } = await import("../../web/js/gamelook.js");
const { icon } = await import("../../web/js/icons.js");

beforeEach(() => setPrototype(false));

// ----- a page small enough to watch: a body with children, each with its class names -----
class Classes extends Set {
  toggle(name, on) { if (on) this.add(name); else this.delete(name); return on; }
  contains(name) { return this.has(name); }
}
const watchers = [];
globalThis.MutationObserver = class {
  constructor(fn) { this.fn = fn; }
  observe(target, opts) { watchers.push({ target, opts, fn: this.fn }); }
};
const paragraph = (text) => ({ textContent: text, classList: new Classes() });
const thing = (cls, words = []) => ({ cls, words, querySelectorAll: () => words });
function page() {
  const children = [], styles = {}, head = [];
  const root = { classList: new Classes(), style: { setProperty: (k, v) => { styles[k] = v; } } };
  const body = { children };
  const doc = { body, documentElement: root, head: { append: (e) => head.push(e) }, createElement: () => ({}),
    getElementById: (id) => head.find((e) => e.id === id) || null,
    querySelector: (sel) => children.find((c) => sel.split(", ").includes(`.${c.cls}`)) || null,
    querySelectorAll: (sel) => children.filter((c) => sel.split(", ").includes(`.${c.cls}`)) };
  const changed = () => { for (const w of watchers) if (w.target === body) w.fn(); };
  return { doc, root, styles, head, open: (el) => { children.push(el); changed(); return el; }, close: (el) => { children.splice(children.indexOf(el), 1); changed(); } };
}

test("released: on for everyone, prototypes or not", () => {
  assert.equal(PROTOTYPES.game_popups.released, true);
  assert.equal(feature("game_popups"), true);
  setPrototype(true);
  assert.equal(feature("game_popups"), true);
});

test("the look is on only with a game on screen and the switch on; popups in popups have it too, and it goes with the game", async () => {
  const p = page();
  const listeners = [];
  const view = { scale: 1, height: 844, offsetTop: 0, addEventListener: (what, fn) => listeners.push(fn) };
  const win = { devicePixelRatio: 3, innerHeight: 844, visualViewport: view };
  const { watchGameLook } = await import("../../web/js/gamelook.js");
  watchGameLook(p.doc, win);
  const on = () => p.root.classList.contains("px-game");

  // an ordinary screen: nothing
  const plain = p.open(thing("modal-back", [paragraph("x".repeat(LONG_TEXT + 1))]));
  assert.equal(on(), false);
  setPrototype(true);
  const second = p.open(thing("modal-back"));
  assert.equal(on(), false, "a popup over a study screen stays plain, switch or no switch");
  assert.equal(p.head.length, 0, "no icon stylesheet either");
  assert.equal(plain.words[0].classList.size, 0);
  p.close(second); p.close(plain);

  // the game, a popup over it, and a popup over that one
  const game = p.open(thing("live-wrap"));
  const words = [paragraph("Leave the run?"), paragraph("a".repeat(LONG_TEXT + 1))];
  const first = p.open(thing("modal-back", words));
  assert.equal(on(), true);
  assert.equal(p.head.length, 1);
  assert.deepEqual(words.map((w) => w.classList.contains("px-long")), [true, true], "a long explanation keeps the plain font, and the lines beside it with it");
  const brief = p.open(thing("modal-back", [paragraph("Leave the run?")]));
  assert.equal(brief.words[0].classList.contains("px-long"), false, "a short one is in the pixel font");
  p.close(brief);
  const nested = p.open(thing("modal-back", [paragraph("b".repeat(LONG_TEXT + 1))]));
  assert.equal(on(), true);
  assert.equal(nested.words[0].classList.contains("px-long"), true);
  // (filled after it opened, and translated after that)
  const late = paragraph("c".repeat(LONG_TEXT + 1));
  nested.words.push(late);
  watchers.find((w) => w.target === nested).fn();
  assert.equal(late.classList.contains("px-long"), true);
  p.close(nested);
  assert.equal(on(), true, "closing the one on top leaves the one under it as it was");

  // a phone's keyboard: the popup keeps to the room it leaves
  view.height = 500;
  for (const fn of listeners) fn();
  assert.equal(p.root.classList.contains("px-keys"), true);
  assert.equal(p.styles["--px-room"], "500px");
  view.height = 844;
  for (const fn of listeners) fn();
  assert.equal(p.root.classList.contains("px-keys"), false);

  p.close(first); p.close(game);
  assert.equal(on(), false, "back on a study screen: plain again");
  p.open(thing("modal-back"));
  assert.equal(on(), false);
  p.open(thing("live-wrap"));
  assert.equal(p.head.length, 1, "the icon stylesheet is made once");
});

test("inGameLook asks for both", () => {
  const doc = (there) => ({ querySelector: (s) => (s === GAME_SCREEN && there ? {} : null) });
  setPrototype(true);
  assert.equal(inGameLook(doc(true)), true);
  assert.equal(inGameLook(doc(false)), false);
  for (const what of [".modal-back", ".sel-sheet-back", ".ctxmenu", ".tour"]) assert.ok(OVER_GAME.includes(what));
  const short = paragraph("short");
  short.classList.add("px-long");
  markLong({ querySelectorAll: () => [short] });
  assert.equal(short.classList.contains("px-long"), false, "words that got shorter go back to the pixel font");
});

test("a keyboard, not a browser's bar and not a page zoomed in", () => {
  assert.equal(keyboardRoom(null, 800), null);
  assert.equal(keyboardRoom({ scale: 1, height: 744, offsetTop: 0 }, 800), null);
  assert.equal(keyboardRoom({ scale: 2, height: 400, offsetTop: 0 }, 800), null);
  assert.deepEqual(keyboardRoom({ scale: 1, height: 480.4, offsetTop: 10 }, 800), { top: 10, height: 480 });
});

test("every rule of the look is under .px-game or .px-keys: a study screen can't meet one", () => {
  const css = read("web/css/gamelook.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{/g, "");
  /** Split at the commas between selectors, not at those inside :is( ). */
  const parts = (sel) => { let depth = 0, from = 0; const out = []; [...sel, ","].forEach((c, i) => { if (c === "(") depth++; else if (c === ")") depth--; else if (c === "," && !depth) { out.push(sel.slice(from, i).trim()); from = i + 1; } }); return out; };
  let n = 0;
  for (const m of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const s of parts(m[1])) { n++; assert.match(s, /^\.px-(game|keys)\b/, s); }
  assert.ok(n > 40, `${n} selectors read`);
  for (const line of pixelIconCss(".px-game").split("\n")) assert.match(line, /^\.px-game /, line.slice(0, 80));
  for (const f of ["web/css/app.css", "web/css/review.css", "web/css/media.css", "mobile/src/css/mobile.css"]) assert.doesNotMatch(read(f), /px-game/);
});

test("the study side's icons are the line ones they were", () => {
  assert.match(icon("mic", 20), /^<svg class="ic ic-mic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"/);
  assert.doesNotMatch(read("web/js/icons.js"), /pixelicons|px-game/);
});

test("each pixel icon is 16 x 16, sits inside its square and is drawn as typed", () => {
  for (const [name] of Object.entries(PIXELS)) {
    const rows = pixelRows(name);
    assert.equal(rows.length, 16, name);
    for (const r of rows) assert.match(r, /^[.#]{16}$/, name);
    const drawn = Array.from({ length: 16 }, () => Array(16).fill("."));
    for (const [, x, y, w] of pixelPath(name).matchAll(/M(\d+) (\d+)h(\d+)v1h-\3z/g)) for (let i = 0; i < +w; i++) drawn[y][+x + i] = "#";
    assert.deepEqual(drawn.map((r) => r.join("")), rows, name);
  }
  assert.equal(pixelRows("no-such-icon"), null);
  assert.equal(pixelPath("no-such-icon"), "");
  assert.equal(pixelRows("ahead")[0], [...pixelRows("back")[0]].reverse().join(""));
});

test("on and off differ in shape, not only in colour", () => {
  const on = Object.keys(PIXELS).filter((n) => n.endsWith("-on"));
  for (const need of ["flag-on", "mic-on", "folder-on"]) assert.ok(on.includes(need), need);
  for (const n of on) {
    const a = pixelRows(n).join(""), b = pixelRows(n.slice(0, -3)).join("");
    assert.ok([...a].filter((c, i) => c !== b[i]).length >= 20, n);
  }
  const css = pixelIconCss(".px-game");
  assert.match(css, /\[aria-pressed="true"\][^{]*\.ic-flag/);
  assert.match(css, /\[data-state="rec"\][^{]*\.ic-mic/);
});

test("every icon the cards, their tools and the popups over a game call has its pixel twin", () => {
  // (each file's own icon("…") calls: a new one there without a picture stops here, and would show its line icon)
  const files = ["components/wordtools.js", "components/savefolder.js", "components/voiceask.js", "components/cardpic.js", "components/selectsheet.js", "components/voicecall.js",
    "components/wordchoice.js", "components/sensechoice.js", "components/pronresult.js", "components/picturereview.js", "review/pronounce.js", "review/showtranslation.js", "review/calpopup.js",
    "review/practicepick.js", "components/notesmic.js", "game/advresume-ui.js", "review/readcheckview.js", "pages/review.js", "toaster.js", "components/wordbubble.js", "components/wordbuilder.js"];
  const missing = new Set();
  for (const f of files) for (const m of read(`web/js/${f}`).matchAll(/\b(?:icon|vocabIcon|lineIcon)\(\s*(?:[^"()]*\?\s*)?"([a-zA-Z-]+)"(?:\s*:\s*"([a-zA-Z-]+)")?/g)) for (const n of [m[1], m[2]]) if (n && !PIXEL_NAMES.includes(n)) missing.add(`${f}: ${n}`);
  for (const m of read("web/js/review/vocabedit.js").matchAll(/^ {2}\["\w+", "(\w+)", "/gm)) if (!PIXEL_NAMES.includes(m[1])) missing.add(m[1]);
  for (const f of ["pages/review.js", "review/cardtools.js"]) {
    const src = read(`web/js/${f}`), named = [...src.matchAll(/data-ic="(\w+)"/g)].map((m) => m[1]);
    assert.ok(named.length >= 5, f);
    for (const n of named) if (!PIXEL_NAMES.includes(n)) missing.add(`${f}: ${n}`);
  }
  assert.deepEqual([...missing], []);
});

test("an icon's pixel covers whole pixels of the screen", () => {
  for (const dpr of [1, 1.5, 2, 2.625, 3, 3.5]) for (const want of [1, 1.4, 2]) {
    const screen = pixelUnit(dpr, want) * dpr;
    assert.ok(Math.abs(screen - Math.round(screen)) < 1e-9 && screen >= 1, `${dpr} ${want}`);
    assert.ok(Math.abs(pixelUnit(dpr, want) - want) <= 0.5, `${dpr} ${want}`);
  }
});

test("every version gets it: the shared box starts the watch, both pages have the stylesheet last, the phones get the files", () => {
  assert.match(read("web/js/components/modal.js"), /if \(typeof document !== "undefined"\) watchGameLook\(\);/);
  for (const f of ["web/index.html", "mobile/src/index.html"]) {
    const page = read(f);
    assert.ok(page.indexOf("css/gamelook.css") > page.indexOf("css/review.css"), f);
  }
  for (const f of ["js/gamelook.js", "js/pixelicons.js", "css/gamelook.css"]) assert.ok(read("mobile/scripts/build-www.mjs").includes(`"${f}"`), f);
});

test("the arena's own buttons have the stepped corners too", () => {
  const rule = read("web/css/gamelook.css").match(/\n\.px-game \.live-wrap :is\(([^)]*)\) \{ border-radius: 0; clip-path: var\(--px-step\); \}/);
  assert.ok(rule);
  const adv = read("web/js/game/adventure-ui.js"), live = read("web/js/game/livebattle-ui.js");
  for (const cls of ["adv-act", "adv-relic", "adv-jump", "adv-away", "card-cancel"]) { assert.ok(rule[1].split(", ").includes(`.${cls}`), cls); assert.ok(adv.includes(cls), cls); }
  // (every button put in the arena is one of them)
  for (const m of adv.matchAll(/h\(`<button type="button" class="(adv-[a-z]+)(?: [a-z-]+)?" hidden>/g)) assert.ok(rule[1].includes(`.${m[1]}`), m[1]);
  assert.match(live, /class="card-cancel lbq-cancel"/, "a battle's question has the same Cancel");
});

test("the jump button is the menus' teal, with a pixel icon that goes over something (the owner, 2026-12-25)", () => {
  const adv = read("web/js/game/adventure-ui.js");
  assert.match(adv, /class="adv-jump" hidden><svg data-ic="jump"/);
  assert.match(adv, /\n\.adv-jump \{[^}]*background: var\(--teal\); color: var\(--teal-ink\);/);
  assert.match(adv, /\.adv-jump:hover:not\(:disabled\) \{ background: var\(--teal\); \}/);
  assert.ok(PIXEL_NAMES.includes("jump"));
  assert.equal(pixelRows("jump")[12], "....#####.......", "the rock under the arc: without it the icon reads as \"redo\"");
});

test("a game's question over the Battle sheet (Start a new run?) wears the look alone, and takes it away with it", async () => {
  const { gameBox } = await import("../../web/js/gamelook.js");
  const head = [], root = { dataset: { theme: "dark" }, style: { setProperty() {} }, classList: new Classes() };
  const doc = { documentElement: root, head: { append: (e) => head.push(e) }, getElementById: (id) => head.find((e) => e.id === id) || null,
    createElement: () => ({ style: {}, dataset: {}, kids: [], append(...e) { this.kids.push(...e); }, remove() { this.gone = true; } }) };
  let put = null;
  const box = { parentNode: {}, replaceWith: (el) => { put = el; }, querySelectorAll: () => [] };
  const done = gameBox(box, doc, { devicePixelRatio: 2 });
  assert.equal(put.className, "px-game");
  assert.equal(put.dataset.theme, "dark", "the frame of the theme chosen");
  assert.deepEqual(put.kids, [box]);
  assert.equal(root.classList.has("px-game"), false, "the sheet behind it keeps its own look");
  assert.equal(head.length, 1);
  done();
  assert.equal(put.gone, true);
  const ui = read("web/js/game/advresume-ui.js");
  assert.match(ui, /if \(!document\.querySelector\(GAME_SCREEN\)\) plain = gameBox\(m\.el\);/);
  assert.match(ui, /onClose: \(\) => \{ plain\(\); resolve\(answer\); \}/);
});

test("the notes' microphone fits the card in the game: stepped, not round, idle and listening", () => {
  const css = read("web/css/gamelook.css");
  assert.match(css, /\.px-game \.nm-ico, [^{]*\{ border-radius: 0; clip-path: var\(--px-step\); \}/);
  assert.match(css, /\.px-game \.nm-mic\[data-state="rec"\] \.nm-ico::after \{[^}]*border-radius: 0;/);
  assert.match(css, /\.px-game \.nm-line\[data-state="rec"\] \.nm-dot \{ border-radius: 0;/);
  assert.match(read("web/css/app.css"), /\.nm-ico \{[^}]*border-radius: 50%;/, "elsewhere it is round, as it was");
});
