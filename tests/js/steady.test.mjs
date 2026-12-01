// Nothing moves when you answer (the owner, 2026-12-01, after a user wrote that "the 'Right!' moves the entire answer
// selection bit and it's slightly stressful": "I hate stuff like that", and "Fix all issues like this where things
// shift when selecting a response"). DESIGN.md section 10 has the rule; web/js/components/steady.js the helpers;
// tools/design/steady.py measures it on screen in a hidden browser (this file can only read the code).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fitSteps, steady } from "../../web/js/components/steady.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

/** Just enough of a page for steady(): elements that remember what was done to them. */
function fakePage() {
  const el = (tag) => ({ tagName: tag.toUpperCase(), className: "", attrs: {}, children: [], textContent: "",
    setAttribute(k, v) { this.attrs[k] = v; }, append(...c) { this.children.push(...c); } });
  globalThis.document = { createElement: el };
  return el;
}

test("steady(): the feedback line's place holds an unseen copy of everything it may say, each in its own look", () => {
  const el = fakePage();
  const line = { ...el("p"), classList: ["rp-check-verdict"], replaceWith(x) { this.swapped = x; } };
  const place = steady(line, [["ok", "Right!"], ["no", "Not quite"], ["no", "Blaze answered quicker: half damage", "long"], ["ok", ""]]);
  assert.equal(place.className, "steady");
  assert.equal(line.swapped, place, "the place takes the line's spot");
  assert.equal(place.children[0], line, "the real line first: a querySelector for its class finds it, not a copy");
  const ghosts = place.children.slice(1);
  assert.deepEqual(ghosts.map((g) => g.className), ["rp-check-verdict ok steady-ghost", "rp-check-verdict no steady-ghost", "rp-check-verdict no long steady-ghost"],
    "the line's own class, then the state it will wear; nothing for an empty text");
  assert.deepEqual(ghosts.map((g) => g.textContent), ["Right!", "Not quite", "Blaze answered quicker: half damage"]);
  for (const g of ghosts) {
    assert.equal(g.tagName, "P");
    assert.equal(g.attrs["aria-hidden"], "true", "a screen reader never reads a copy");
    assert.equal(g.attrs.translate, "no", "already in the reader's language");
  }
  const css = read("web/css/app.css");
  assert.match(css, /\n\.steady \{ display: grid; align-items: center; min-width: 0; \}\n\.steady > \* \{ grid-area: 1 \/ 1; min-width: 0; \}/, "all in one cell: as tall as the tallest");
  assert.match(css, /\n\.steady > \.steady-ghost \{ visibility: hidden; pointer-events: none;/);
  delete globalThis.document;
});

test("fitSteps(): text steps down a size only while it is too long, and never past the last step", () => {
  const el = { dataset: {} };
  fitSteps(el, () => false);
  assert.equal(el.dataset.fit, "", "it fits: its own size");
  let room = 2;
  fitSteps(el, () => room-- > 0);
  assert.equal(el.dataset.fit, "2", "two steps were enough");
  fitSteps(el, () => true);
  assert.equal(el.dataset.fit, "3", "the last step (the stylesheet cuts what still doesn't fit)");
  el.dataset.fit = "3";
  fitSteps(el, () => false);
  assert.equal(el.dataset.fit, "", "the next question starts from the full size again");
});

test("every question card keeps its verdict's place, and names every line it can say", () => {
  const cards = { // file: [the function that builds the card, the one that shows the verdict]
    "web/js/game/reviewplay.js": ["function ask(word)", "function endPractice("],
    "web/js/game/farm-ui.js": ["function farmCard(", null],
    "web/js/game/fishing-ui.js": ["function askCard(", null],
    "web/js/game/livebattle-ui.js": ["function showQuiz(quiz)", null],
    "web/js/components/courseknown.js": ["export function openUnitCheck(", null],
  };
  for (const [file, [from, to]] of Object.entries(cards)) {
    const js = read(file);
    assert.match(js, /import \{ [^}]*\bsteady\b[^}]* \} from "(\.\.\/components|\.)\/steady\.js";/, file);
    const start = js.indexOf(from);
    assert.ok(start > 0, `${file}: ${from}`);
    const part = js.slice(start, to ? js.indexOf(to) : js.length);
    assert.match(part, /steady\((?:box|panel)\.querySelector\("\.[a-z-]+-verdict"\)|steady\(\$\("\.ck-verdict"\)/, `${file}: the verdict's place is kept`);
    // every line a verdict is given in that part is one its place was made for (the same words through t())
    const said = [...part.matchAll(/(?:verdict|\bv)\.textContent = ([^;]+);/g)].flatMap((m) => [...m[1].matchAll(/t\("([^"]+)"/g)].map((x) => x[1]));
    assert.ok(said.length >= 2, `${file}: found what its verdict says (${said.length})`);
    const kept = new Set([...part.matchAll(/\["(?:ok|no)", (?:[^\]]*?)t\("([^"]+)"/g)].map((m) => m[1]).concat([...part.matchAll(/\? t\("([^"]+)"\) : t\("([^"]+)"\)\]/g)].flatMap((m) => [m[1], m[2]])));
    for (const line of said) assert.ok(kept.has(line), `${file}: a place was kept for "${line}"`);
    // the state word alone: "my-verdict no" in a list reads as a sentence to the string finder (tools/i18n/extract.mjs)
    assert.doesNotMatch(js, /\["[a-z-]+-verdict (ok|no)/, `${file}: states, not whole class names`);
  }
});

test("one layout from question to question: fixed places for the word and the answers, long text a size smaller", () => {
  const css = read("web/css/app.css");
  // the Known check (Content, Words)
  assert.match(read("web/js/components/courseknown.js"), /fitQuestion\(\$\("\.ck-word"\), buttons\.map\(\(b\) => b\.lastElementChild\)\);/);
  assert.match(css, /\n\.ck-word \{ height: 48px; display: grid; place-items: center; overflow: hidden; \}/);
  assert.match(css, /\n\.ck-options \{ grid-auto-rows: 60px; \}\n\.ck-opt \{ min-height: 0; overflow: hidden; \}/);
  // a battle's, the pond's and the farm's question cards
  for (const file of ["web/js/game/farm-ui.js", "web/js/game/fishing-ui.js", "web/js/game/livebattle-ui.js"]) {
    assert.match(read(file), /fitQuestion\(prompt, \w+\.map\(\(\w+\) => \w+\.querySelector\("\.lbq-text"\)\)\);/, file);
  }
  assert.match(css, /\n\.lbq-prompt, \.lbq-q \{ --lbq-size: clamp\(28px, 7vw, 44px\); \}/);
  assert.match(css, /\n\.lbq-prompt \{ flex: none; font-size: var\(--lbq-size\); height: calc\(var\(--lbq-size\) \* 1\.4\);/);
  assert.match(css, /\n\.lbq-options \{ --lbq-row: 76px; --lbq-lines: 3; grid-auto-rows: var\(--lbq-row\); \}\n\.lbq-opt \{ min-height: 0; overflow: hidden; \}/);
  assert.doesNotMatch(css, /\.lbq-opt \{[^}]*min-height: (?!0)\d/, "no layout lets an answer's row grow again: each sets --lbq-row");
  assert.doesNotMatch(css, /\.lbq-prompt \{ font-size: (?!var\(--lbq-size\))/, "each layout sets --lbq-size, so the word's place follows its size");
  for (const n of [1, 2, 3]) {
    for (const part of ["lbq-prompt", "lbq-text", "ck-word", "ck-opt-text"]) assert.match(css, new RegExp(`\\.${part}\\[data-fit="${n}"\\]`), `${part} step ${n}`);
  }
  // a battle: the same box on your turn and on the rival's
  const battle = read("web/js/game/livebattle-ui.js");
  assert.match(battle, /<div class="lbq-q"><div class="lbq-prompt"><\/div><div class="lbq-sentence" dir="auto"><\/div><\/div>/, "the word and its sentence: one place");
  assert.match(css, /\n\.lbq-q \{ display: flex; flex-direction: column; justify-content: center; height: calc\(var\(--lbq-size\) \* 1\.4 \+ 44px\); \}/);
  assert.match(battle, /for \(const line of \[panel\.querySelector\("\.lbq-who"\), moveText\]\) \{ line\.title = line\.textContent; fitSteps\(line, \(\) => line\.scrollWidth > line\.clientWidth \+ 1\); \}/,
    "who attacks and the move's name: one line each");
  assert.match(css, /\n\.lbq \{ min-width: 0; \}/, "a line kept to one line never makes the box wider than the screen");
  assert.match(css, /\n\.lbq-turn \{ min-height: 62px; min-width: 0; \}/);
  assert.match(css, /@media \(max-width: 600px\) \{[\s\S]*?\n {2}\.lbq-turn \{ min-height: 84px; \}\n {2}\.lbq-why \{ -webkit-line-clamp: 2; line-clamp: 2; \}/);
});

test("the measured check knows each of these screens", () => {
  const tool = read("tools/design/steady.py");
  for (const name of ["practice", "spot", "known", "farm", "senses", "battle", "delete"]) assert.match(tool, new RegExp(`\\nasync def case_${name}\\(page\\):`), name);
  assert.match(tool, /STOPPED: the data folder \{DATA\} is signed in to Google Drive/, "never on a data folder that syncs to a real Drive");
  assert.match(read("DESIGN.md"), /\*\*Nothing moves when you answer\*\*/);
});

test("a box that asks comes up whole: the delete-word box looks up Anki's card before it shows", () => {
  // Its warning ("Its card in your … deck in Anki is removed too") used to arrive a moment after the box, which sits
  // in the middle of the card, and pushed Keep it and Delete down by 107px on a phone, under the finger.
  const js = read("web/js/pages/review.js");
  const ask = js.slice(js.indexOf("async function askDelete(v)"), js.indexOf("async function removeWord(v)"));
  const look = ask.indexOf("const looking = ankiCardOf(v);"), race = ask.indexOf("const soon = await Promise.race([looking,"), shown = ask.indexOf("el.append(box);");
  assert.ok(look > 0 && look < race && race < shown, "looked up, waited for (600 ms at most), then shown");
  const whole = ask.indexOf("if (soon !== undefined) { warn(); del.disabled = false; }");
  assert.ok(whole > race && whole < shown, "the warning is in the box, and Delete ready, before the box is on the page");
  assert.match(ask, /asking = waiting;[^\n]*\n[^\n]*\n\s*if \(asking !== waiting\) return;/, "one box at a time; Escape gives the look-up up");
  assert.match(ask, /if \(soon === undefined\) \{[^\n]*\n\s*anki = await looking;\n\s*if \(!asking\) return;\n\s*warn\(\);\n\s*del\.disabled = false;/, "a slow look-up: Delete still waits for it");
});
