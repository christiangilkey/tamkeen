// Nothing moves when you answer (the owner, 2026-12-01, after a user wrote that "the 'Right!' moves the entire answer
// selection bit and it's slightly stressful": "I hate stuff like that", and "Fix all issues like this where things
// shift when selecting a response"). DESIGN.md section 10 has the rule; web/js/components/steady.js the helpers;
// tools/design/steady.py measures it on screen in a hidden browser (this file can only read the code).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fitSteps, holdFigures, holdSize, steady } from "../../web/js/components/steady.js";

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
    // (a docked game's checks, reviewplay.js: the verdict takes the question's own place; reviewplay.test.mjs)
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
  for (const name of ["practice", "spot", "known", "farm", "senses", "battle", "delete", "reviewgolden"]) assert.match(tool, new RegExp(`\\nasync def case_${name}\\(page\\):`), name);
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

test("holdFigures(): a number changes without changing its width", () => {
  // The app's font has figures of different widths (a 1 is two thirds of a 0, and tabular-nums does nothing in it):
  // measured, the session clock was 47.3px at 0:01 and 49.6px at 0:08, and the bar beside it moved every second.
  const widths = { 0: 9, 1: 6, 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 7, 8: 8, 9: 8 };
  const el = { dataset: {}, style: {}, _t: "", measured: 0,
    set textContent(v) { this._t = v; }, get textContent() { return this._t; },
    getBoundingClientRect() { this.measured++; return { width: [...this._t].reduce((w, ch) => w + (widths[ch] ?? 4), 0) }; } };
  holdFigures(el, "0:11");
  assert.equal(el.textContent, "0:11");
  assert.equal(el.style.minWidth, "31px", "as wide as 0:00, its widest figures");
  holdFigures(el, "0:18");
  assert.equal(el.measured, 1, "the same shape of number: not measured again");
  assert.equal(el.style.minWidth, "31px");
  holdFigures(el, "10:00");
  assert.equal(el.style.minWidth, "40px", "a figure more: wider");
  holdFigures(el, "9:59");
  assert.equal(el.style.minWidth, "31px", "and back, for a clock");
  // "N left": never narrower within a session, and room for two figures from the start where asked
  const left = { ...el, dataset: {}, style: {}, measured: 0 };
  Object.defineProperty(left, "textContent", { set(v) { this._t = v; }, get() { return this._t; } });
  holdFigures(left, "12", { never: "narrower" });
  holdFigures(left, "9", { never: "narrower" });
  assert.equal(left.style.minWidth, "18px", "10 → 9 loses a figure, not its width");
  assert.equal(left.textContent, "9");
  const count = { ...el, dataset: {}, style: {}, measured: 0 };
  Object.defineProperty(count, "textContent", { set(v) { this._t = v; }, get() { return this._t; } });
  holdFigures(count, "3", { never: "narrower", room: 2 });
  assert.equal(count.style.minWidth, "18px", "room for two figures before the count reaches 10");
});

test("the flashcards' top bar and speed line hold still from card to card", () => {
  const js = read("web/js/pages/review.js"), css = read("web/css/review.css");
  // the chip: one width for the luck and for a run, its place kept while it shows nothing
  assert.match(css, /\n\.rv-top \.rv-streak \{ min-width: 60px; justify-content: center; \}\n\.rv-top \.rv-streak\[hidden\] \{ display: inline-flex !important; visibility: hidden; \}/);
  assert.doesNotMatch(css, /\.rv-top \.rv-streak\[hidden\] \{ display: none; \}/);
  assert.match(js, /const odd = next\.luck !== DUE_LUCK;\n\s*chip\.innerHTML = `\$\{run \|\| odd \? `<em\$\{run \? "" : " hidden"\}>/, "beside other luck, the run's place is kept while there is no run");
  assert.match(css, /\n\.rv-streak em:not\(:last-child\) \{ min-width: 40px; \}\n\.rv-streak em\[hidden\] \{ display: inline-flex !important; visibility: hidden; \}/);
  // the numbers: "N left", the session clock, the speed streak, the best ones, the boosts
  assert.match(js, /holdFigures\(\$\("\.rv-left"\), todo\.length \? t\("\{0\} left", todo\.length\) : "", \{ never: "narrower" \}\);/);
  assert.match(js, /if \(!clock\.hidden\) holdFigures\(clock\.lastElementChild, clockText\(sessionWatch\.ms\(\)\)\);/);
  assert.match(css, /\n\.rv-clock > span \{ display: inline-block; \}/, "a plain inline span takes no width");
  assert.match(js, /holdFigures\(\$\("\.rv-speed b"\), String\(record\.streak\), \{ never: "narrower", room: 2 \}\);/);
  assert.match(js, /holdFigures\(\$\("\.rv-best"\), t\("Best today \{0\} · Best \{1\}", today, record\.best\), \{ never: "narrower", room: 2 \}\);/);
  // the words said about the streak lie in the "Best" words' own place, and never change its width
  assert.match(js, /<span class="rv-mid"><span class="rv-best" translate="no"><\/span><span class="rv-speedmsg" role="status"><\/span><\/span>/);
  assert.match(css, /\n\.rv-mid > \* \{ grid-area: 1 \/ 1; min-width: 0; \}\n\.rv-speedmsg \{ visibility: hidden; width: 0; min-width: 100%;/);
  assert.match(css, /\n\.rv-speedline\.saying \.rv-best \{ visibility: hidden; \}/);
  assert.doesNotMatch(css, /\.rv-speedline\.saying > \.rv-best \{ display: none; \}/, "hidden, not taken away: its room stays");
});

test("the game's Feed and Dress up sheets: a thing put on or eaten moves nothing", () => {
  const js = read("web/js/game/dressfeed-ui.js"), css = read("web/css/app.css");
  // every tile one height: a name has two lines' room and the line under it is kept while empty ("Wearing" used to
  // add a line to one tile and make its row 22px taller)
  assert.match(css, /\n\.df-grid \.gs-tile-name \{ min-height: 2\.4em; font-size: var\(--fs-12\); \}\n\.df-grid \.gs-tile-sub \{ min-height: 18px; font-size: var\(--fs-12\); \}/);
  assert.doesNotMatch(css, /\.df-grid \.gs-tile-sub:empty \{ display: none; \}/);
  // Dress up: the things lie in a place as tall as the fullest slot's (choosing a slot moved the creature up to 90px)
  const dress = js.slice(js.indexOf("export function openDressUp("), js.indexOf("const note = (text)"));
  assert.match(dress, /const items = h\(`<div class="steady df-items"><\/div>`\);/);
  assert.match(dress, /const most = Math\.max\(\.\.\.slots\.map\(\(slot\) => game\.owned\.map\(itemById\)\.filter\(\(it\) => it && it\.slot === slot\)\.length \+ 1\)\);\n\s*for \(let i = 0; i < most; i\+\+\) room\.append\(tile\(\{ pic: "", name: "", sub: "" \}\)\);/,
    "as many unseen blank tiles as the fullest slot holds, None included");
  assert.match(dress, /room\.classList\.add\("df-grid", "steady-ghost"\);\n\s*room\.setAttribute\("aria-hidden", "true"\);/);
  assert.doesNotMatch(dress, /body\.append\(g\);|body\.append\(empty\);/, "the tiles and the 'nothing yet' note both go into that place");
  // Feed: one place for "hungry" and "full for today"; a food eaten up keeps its tile
  const feed = js.slice(js.indexOf("export function openFeed("), js.indexOf("export function actionsFor("));
  assert.match(feed, /const state = h\(`<div class="steady df-status"><\/div>`\);/);
  assert.match(feed, /line\.classList\.toggle\("steady-ghost", !on\);/, "the line that doesn't apply lies there unseen");
  assert.doesNotMatch(feed, /if \(isHungry\(c, now\)\) \{|if \(full\) body\.append\(note\(/, "never added or taken away");
  assert.match(feed, /const seen = new Map\(\);/);
  assert.match(feed, /const foods = \[\.\.\.seen\.keys\(\)\]\.map\(\(key\) => have\.find\(\(e\) => e\.key === key\) \|\| \{ \.\.\.seen\.get\(key\), n: 0 \}\);/);
  assert.match(feed, /open: full \|\| !e\.n \? null : \(\) => \{/, "an empty tile can't be tapped");
  assert.match(feed, /if \(full\) head\.querySelector\("\.df-sub"\)\.style\.visibility = "hidden";/, "'Tap one to feed it' keeps its room");
});

test("cottage decorating: the piece in hand's panel has its place, and a piece put down keeps its tile", () => {
  // Picking a piece opened the panel between the tabs and the tiles: the tiles dropped 141px on a phone, under the
  // finger; putting it down took its tile away and the rest closed up.
  const js = read("web/js/game/cottage-ui.js"), css = read("web/css/app.css");
  assert.match(js, /tray\.append\(head, h\(`<div class="cd-held steady"><\/div>`\)\);/);
  const held = js.slice(js.indexOf("function heldPanel(held)"), js.indexOf("const esc = (s)"));
  assert.match(held, /const room = heldPanel\(null\);\n\s*room\.classList\.add\("steady-ghost"\);\n\s*room\.setAttribute\("aria-hidden", "true"\);/, "an unseen copy with every button keeps the place");
  assert.match(held, /if \(!held \|\| held\.u\) btn\(esc\(t\("Turn"\)\), turn\);\n\s*if \(!held \|\| !held\.fix\) btn\(esc\(t\("Put away"\)\), away\);/);
  assert.match(held, /if \(held\) b\.onclick = fn;/, "the copy's buttons do nothing");
  assert.match(held, /if \(held\) \{ at\.append\(heldPanel\(held\), room\); return; \}\n\s*const tip = h\(`<p class="cd-hint"><\/p>`\);/, "the tip waits in the panel's place while nothing is held");
  assert.doesNotMatch(js, /at\.hidden = true/);
  assert.match(css, /\n\.cd-held \{ padding-bottom: var\(--s-8\); border-bottom: 1px solid var\(--line\); \}\n\.cd-held-in \{ display: flex; flex-direction: column; gap: var\(--s-8\); \}/);
  const tray = js.slice(js.indexOf('if (editing.tab === "pieces") {'), js.indexOf("function fromTray(held)"));
  assert.match(tray, /const shown = editing\.shown \|\| \(editing\.shown = new Map\(\)\);/);
  assert.match(tray, /const out = !here\.has\(key\);/);
  assert.match(tray, /if \(out\) b\.classList\.add\("cd-out"\);/);
  assert.match(js, /b\.onclick = \(\) => \{ editing\.tab = id; editing\.shown = null; paint\(\); \};/, "another tab starts afresh");
  const tool = read("tools/design/steady.py");
  for (const name of ["feed", "dress", "cottage"]) assert.match(tool, new RegExp(`\\nasync def case_${name}\\(page\\):`), name);
});

test("Type what you hear: showing what was said moves nothing", () => {
  // "Hear it again" and "Slower" sat under the typing box and moved 28px or more each time what was said showed, was
  // hidden again, or the next piece came.
  const js = read("web/js/components/dictation.js"), css = read("web/css/media.css");
  assert.match(js, /<div class="dict-text steady">\n\s*<div class="dict-said"><div class="dict-real ar" \$\{attrs\} translate="no" hidden><\/div><div class="dict-yours ar" \$\{attrs\} translate="no" hidden><\/div><\/div>\n\s*<textarea class="dict-input ar"/,
    "what was said, what they typed and the box: one place");
  const keep = js.slice(js.indexOf("function keepRoom()"), js.indexOf("function show(i, autoplayNow = true, focusBox = false)"));
  assert.match(keep, /class="dict-said dict-room \$\{cls\} steady-ghost" aria-hidden="true"/, "unseen copies keep the place as tall as it will be");
  assert.match(keep, /for \(const u of \[\.\.\.units\]\.sort\(\(a, b\) => b\.text\.length - a\.text\.length\)\.slice\(0, 3\)\) text\.append\(copy\(u, "far"\)\);/, "the longest pieces: one place for every piece in a course");
  assert.match(keep, /if \(units\[k\]\) text\.append\(copy\(units\[k\], "now"\)\);/);
  assert.match(js, /function show\(i, autoplayNow = true, focusBox = false\) \{\n\s*unReal\(\);\n\s*k = i;\n\s*checked = false;\n\s*keepRoom\(\);/);
  assert.match(css, /\n\.dict-text \{ align-items: stretch; \}\n\.dict-said \{ display: flex; flex-direction: column; gap: var\(--s-12\); min-width: 0; \}/, "the box fills the place");
  // the player and a reel: the panel is one height, so the buttons sit on its bottom edge
  assert.match(css, /\n\.player \.dict-foot, \.reelplay \.dict-foot \{ margin-top: auto; position: sticky; bottom: 0;/);
  assert.match(css, /\n\.player \.dict-room\.far, \.reelplay \.dict-room\.far \{ display: none; \}/);
  assert.match(js, /<div class="dict-foot">\n\s*<div class="dict-actions">/, "the buttons and their hint: one foot");
  const tool = read("tools/design/steady.py");
  for (const name of ["dictation", "dictationplayer"]) assert.match(tool, new RegExp(`\\nasync def case_${name}\\(page\\):`), name);
});

test("a lesson's check mark, the DLI form's error and Conversation's 'Show me how' keep their places", () => {
  // a lesson in checking mode: the Right / Not right line is there, unseen, before the question is answered
  const lesson = read("web/js/components/lessonview.js");
  assert.match(lesson, /\} else if \(checking && q\.kind !== "text" && rec\.key && rec\.key\[q\.id\] !== undefined\) \{/);
  assert.match(lesson, /const tag = h\(`<p class="small lsn-mark" aria-hidden="true" style="visibility: hidden"><\/p>`\);\n\s*tag\.textContent = t\("Not right"\);/);
  // DLI, Join your class: the line over "Agree and join" keeps its place while it says nothing
  const css = read("web/css/app.css");
  assert.match(css, /\n\.dls-form \.dls-wrong \{ min-height: calc\(var\(--lh-text\) \* 1em\); \}\n\.dls-form \.dls-wrong\[hidden\] \{ display: block !important; visibility: hidden; \}/);
  assert.match(read("web/js/components/dlishare.js"), /<p class="small dls-wrong" role="alert" hidden><\/p>\n\s*<div class="set-actions"><button type="submit" class="primary">Agree and join<\/button>/, "it is the line right over the button");
  // Conversation's practice step: "Show me how" over what comes after an answer, not under it
  const cv = read("web/js/components/conversepanel2.js");
  const link = cv.indexOf('<button type="button" class="cv2-link" data-act="show">'), heard = cv.indexOf('<p class="cv2-heard" aria-live="polite"></p>'), answer = cv.indexOf('<div class="cv2-answer" hidden></div>');
  assert.ok(link > 0 && link < heard && heard < answer, "the link first, then what was heard, how it went, and one way to say it");
});

test("the first-run boxes are one height, with Next and Back on the bottom edge", () => {
  // Each box used to be as tall as what was in it: Next landed 200 to 480px from where it had just been tapped, and on
  // the first two boxes it sat under the list, below a phone's screen.
  const js = read("web/js/components/onboarding.js"), css = read("web/css/app.css");
  assert.match(js, /if \(feature\("quick_start"\)\) \{ quick\(modal, resolve\); return; \}[\s\S]{0,700}modal\.el\.querySelector\("\.modal-box"\)\.classList\.add\("ob-box"\);/);
  assert.match(css, /\n\.ob-box \{ height: min\(92vh, 640px\); \}/);
  assert.match(css, /\n\.ob-box \.ob-nav \{ margin-top: auto; position: sticky; bottom: 0;/, "what is long scrolls under them");
  assert.match(css, /\n@media \(max-width: 640px\) \{ \.ob-box \{ height: 94vh; \} \}/);
  // Next and the last box's Got it: one button of one width (the other word lies in it unseen)
  assert.equal(js.split('<span class="ob-word">Next →</span><span class="ob-word ob-word-other" aria-hidden="true">Got it</span>').length - 1, 3, "the three Next buttons");
  assert.match(js, /id="ob-done"><span class="ob-word">Got it<\/span><span class="ob-word ob-word-other" aria-hidden="true">Next →<\/span><\/button>/);
  assert.match(css, /\n\.ob-nav \.primary \{ display: inline-grid; justify-items: center; \}\n\.ob-word \{ grid-area: 1 \/ 1; \}\n\.ob-word-other \{ visibility: hidden; \}/);
  // the last box's third button made the row wrap on a phone: it is with its words above now
  const last = js.slice(js.indexOf('modal.setTitle("Tap any word to see what it means");'));
  assert.ok(last.indexOf('<p class="ob-helprow"><button type="button" id="ob-help">') < last.indexOf('<div class="row ob-nav">'), "How do I get a key? is above the row");
});

test("the daily stamps card, the Market and the game words picker hold still", () => {
  const css = read("web/css/app.css");
  // stamps: today's part is as tall before the stamp as after it (the card is put away and opened again)
  const stamps = read("web/js/game/stamps-ui.js");
  assert.match(css, /\n\.st-today \{[^}]*justify-content: center;[^}]*min-height: 68px; \}/);
  assert.match(stamps, /const mile = just \? MONTH\[just\.total\] : !done && c\.why === "" \? MONTH\[c\.total \+ 1\] : null;\n\s*if \(mile\) now\.classList\.add\(mile\.piece \? "st-piece" : "st-mile"\);/, "a milestone's part is taller from the start");
  // the Market: the strip of keepers stays where it was scrolled to (the keeper tapped used to slide 12 to 80px)
  const market = read("web/js/game/market.js");
  assert.match(market, /const strip = tabs\(open, s, repaint\);\n\s*body\.append\(strip\);\n\s*placeTabs\(strip\);/);
  const place = market.slice(market.indexOf("function placeTabs(el)"));
  assert.match(place, /el\.scrollLeft = tabsAt;/);
  assert.match(place, /if \(a\.left < b\.left \|\| a\.right > b\.right\) on\.scrollIntoView\(\{ block: "nearest", inline: "nearest" \}\);/, "brought into view only when it isn't in it");
  assert.doesNotMatch(market, /inline: "center"/, "never to the middle: that slid it from under the finger");
  // ... and a stall that fills in a moment later keeps the page's place after a purchase (it jumped to the top)
  const shop = read("web/js/game/shop.js");
  assert.match(shop, /if \(keep && top > 0\) \{\n\s*const hold = h\(`<div aria-hidden="true"><\/div>`\);\n\s*hold\.style\.height = `\$\{was\}px`;\n\s*hold\.style\.overflowAnchor = "none";/);
  assert.doesNotMatch(css, /\.gs-detail-inline \.gs-detail-note:empty \{ display: none; \}/, "a box drawn in a stall keeps its note's line");
  // the game words picker: the line about too few words has its place; the folder's row and the tick keep theirs
  const battle = read("web/js/game/battle-ui.js");
  const short = battle.slice(battle.indexOf("function shortLine(w, cls, look)"), battle.indexOf("const ROW_ICON"));
  assert.match(short, /return steady\(line, \[dueNow < MIN_SET \? \[look, dueSays\] : null, folder && sizeOf\("folder"\) < MIN_SET \? \[look, folderSays\] : null\]\.filter\(Boolean\)\);/);
  assert.match(battle, /const parts = \[list, facts, shortLine\(w, "wp-note", "wp-warn"\)\];/);
  assert.match(battle, /parts\.push\(shortLine\(w, "bt-words-note", "muted"\)\);/);
  assert.match(battle, /<span class="wp-check">\$\{lineIcon\("check", 18\)\}<\/span><\/button>/, "the tick's place is in every row");
  assert.match(battle, /if \(w\.set !== "folder"\) \{ pick\.classList\.add\("bt-away"\); pick\.disabled = true; pick\.setAttribute\("aria-hidden", "true"\); \}/);
  assert.match(css, /\n\.bt-folder-pick\.bt-away \{ visibility: hidden; \}\n\.wp-check \{[^}]*visibility: hidden; \}\n\.wp-row\.on \.wp-check \{ visibility: visible; \}/);
});

test("a row that is tapped stays a row: a gift opened, a DLI deck added, a course word added", () => {
  // a gift opened keeps its row (the rows under it came up under the finger)
  const friends = read("web/js/game/friends-game.js");
  assert.match(friends, /r\.classList\.add\("dim", "fr-opened"\);\n\s*open\.style\.visibility = "hidden";/);
  assert.doesNotMatch(friends.slice(friends.indexOf("function waitingBlock("), friends.indexOf("function leagueBlock(")), /r\.remove\(\)|b\.remove\(\)/);
  // a DLI row's button place and the row never get smaller while it adds
  const dli = read("web/js/components/dlipanel.js");
  assert.equal(dli.split("holdSize(act);").length - 1, 2, "the podcast's row and the deck's");
  assert.equal(dli.split("holdSize(row, { width: false });").length - 1, 2);
  // holdSize for real: never smaller, and nothing for a part that isn't on the page
  const el = { isConnected: true, style: {}, w: 120.4, h: 44, getBoundingClientRect() { return { width: this.w, height: this.h }; } };
  holdSize(el);
  assert.deepEqual(el.style, { minWidth: "120.4px", minHeight: "44px" });
  el.w = 60; el.h = 30;
  holdSize(el);
  assert.deepEqual(el.style, { minWidth: "120.4px", minHeight: "44px" }, "a narrower button later doesn't let go of the room");
  const off = { isConnected: false, style: {}, getBoundingClientRect() { return { width: 10, height: 10 }; } };
  holdSize(off);
  assert.deepEqual(off.style, {});
  const tall = { isConnected: true, style: {}, getBoundingClientRect() { return { width: 300, height: 80 }; } };
  holdSize(tall, { width: false });
  assert.deepEqual(tall.style, { minHeight: "80px" });
  // a course word's Add button: its three wordings lie in it, one seen (it was 75px, then 121px)
  const course = read("web/js/components/coursepanel.js"), css = read("web/css/app.css");
  assert.match(course, /const addWords = \(state\) => \[\["add", [^\n]*\["adding", esc\(t\("Adding…"\)\)\], \["done", [^\n]*\n\s*\.map\(\(\[id, html\]\) => \(id === state \? `<span>\$\{html\}<\/span>` : `<span class="cw-add-room" aria-hidden="true">\$\{html\}<\/span>`\)\)\.join\(""\);/);
  assert.match(course, /b\.innerHTML = addWords\(inCards \? "done" : "add"\);/);
  assert.match(course, /b\.disabled = true; b\.innerHTML = addWords\("adding"\);/);
  assert.match(css, /\n\.cw-add, \.cw-add\.fx-pop \{ display: inline-grid;/, "also during the XP's pop, which makes a button a flex box");
  assert.match(css, /\n\.cw-add > \.cw-add-room \{ visibility: hidden; \}/);
  const tool = read("tools/design/steady.py");
  for (const name of ["onboarding", "stamps", "market", "words", "wordsrows", "courseword"]) assert.match(tool, new RegExp(`\\nasync def case_${name}\\(page\\):`), name);
});
