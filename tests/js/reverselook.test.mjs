// The reverse look (prototype reverse_look; the owner, 2026-12-22): while a reading check is up, the review screen has its
// own card colour, border and background, washed in over the old one and out again. Normal cards stay exactly as they were.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const css = read("web/css/review.css").replace(/\/\*[\s\S]*?\*\//g, "");
const view = read("web/js/review/readcheckview.js");

// wearReverse is not exported (it is the view's own), so it is lifted out of the file and run on a stand-in for the page.
function lift(on) {
  const body = view.match(/function wearReverse\(host, always = false\) \{[\s\S]*?\n\}/)[0];
  const later = [];
  const wear = new Function("feature", "h", "WASH", "WASH_MS", "setTimeout", `${body}\nreturn wearReverse;`)(
    (id) => on && id === "reverse_look", () => layer(), "", 800, (fn, ms) => later.push([fn, ms]));
  const classes = new Set(["rv"]);
  const room = {
    layers: [],
    classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c) },
    querySelector: (q) => (q === ".rv-wash" ? room.layers[0] || null : { after: (el) => room.layers.push(el) }),
  };
  function layer() {
    const el = { getBoundingClientRect: () => ({}), remove: () => { room.layers = room.layers.filter((x) => x !== el); } };
    return el;
  }
  const settle = () => { while (later.length) later.shift()[0](); };
  return { wear, room, classes, settle, host: { closest: () => room } };
}

test("released (the owner, 2026-12-23), with a date", () => {
  assert.equal(PROTOTYPES.reverse_look.released, true);
  assert.match(PROTOTYPES.reverse_look.since, /^\d{4}-\d{2}-\d{2}$/);
});

test("the look goes on with a check and comes off after it, leaving nothing behind", () => {
  const { wear, room, classes, settle, host } = lift(true);
  const off = wear(host);
  assert.ok(classes.has("rv-reverse"));
  assert.equal(room.layers.length, 1);
  off();
  assert.ok(!classes.has("rv-reverse"));
  assert.equal(room.layers.length, 1, "the colours are still sinking away");
  settle();
  assert.equal(room.layers.length, 0);
});

test("a second check straight after the first keeps one layer and is not undressed by the first one's timer", () => {
  const { wear, room, classes, settle, host } = lift(true);
  wear(host)();
  const off = wear(host);
  settle();
  assert.equal(room.layers.length, 1);
  assert.ok(classes.has("rv-reverse"));
  off();
  settle();
  assert.equal(room.layers.length, 0);
});

test("with the prototype off, or in a round that wears it throughout, nothing is put on or taken off", () => {
  const hidden = lift(false);
  hidden.wear(hidden.host)();
  hidden.settle();
  assert.deepEqual([...hidden.classes], ["rv"]);
  assert.equal(hidden.room.layers.length, 0);
  const round = lift(true);
  round.classes.add("rv-reverse");
  round.wear(round.host)();
  round.settle();
  assert.ok(round.classes.has("rv-reverse"));
});

test("told by more than colour: two arrows by the name, and only with the prototype on", () => {
  assert.match(view, /<span class="rc-kind">\$\{reverse \? icon\("swap", 16\) : ""\}\$\{esc\(t\("Reading check"\)\)\}<\/span>/);
});

test("every rule of the look needs .rv-reverse or its own layer, so a normal card cannot get it", () => {
  const rules = css.split("}").filter((r) => /--rev-|rv-reverse|rv-wash/.test(r)).map((r) => r.split("{").slice(-2, -1)[0].trim());
  assert.ok(rules.length > 10);
  for (const selectors of rules) {
    for (const s of selectors.split(",")) assert.match(s, /\.rv-(reverse|wash|checking)\b|\.rc-in\b/, s.trim()); // (.rv-checking, .rc-in: a check on the card in a game, prototype reading_in_games)
  }
});

test("only sliding and fading, and with reduced motion only fading", () => {
  const moving = [...css.matchAll(/\.rv-(?:reverse|wash)[^{}]*\{([^}]*)\}/g)].map((m) => m[1]).join(";");
  for (const [, what] of moving.matchAll(/transition:\s*([\w-]+)/g)) assert.ok(["transform", "opacity", "visibility"].includes(what), what);
  assert.doesNotMatch(moving, /filter|box-shadow|animation:/);
  const calm = css.match(/@media \(prefers-reduced-motion: reduce\) \{\s*\.rv-wash > i \{([^}]*)\}/);
  assert.match(calm[1], /transform: none; opacity: 0; transition: opacity/);
  assert.match(view, /el\.animate && !calm\(\)/);
});

test("light and dark each have a card colour of their own, easy to read", () => {
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const pairs = [...css.matchAll(/--rev-card: (#\w{6}); --rev-ink: (#\w{6});/g)];
  assert.equal(pairs.length, 3, "light, dark by the device, dark by the setting");
  for (const [, card, ink] of pairs) assert.ok(contrast(card, ink) >= 7, `${card} on ${ink}`);
  const [, edge, onEdge] = css.match(/--rev-edge: (#\w{6}); --rev-on-edge: (#\w{6});/);
  assert.ok(contrast(edge, onEdge) >= 4.5);
});
