// The games' word choice with a Play on each choice (prototype "word_play"; the owner, 2026-12-01: "The game words
// that comes when selecting get more words, it should have a play button on each which allows the user to jump back
// into the game. It also needs to be redesigned for our new style"). battle-ui.js openWordChoice / wordModePicker.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const part = (s, from, to) => { const a = s.indexOf(from); assert.ok(a >= 0, from); const b = s.indexOf(to, a + from.length); return s.slice(a, b < 0 ? undefined : b); };

test("a prototype: only the owner's devices see it until he releases it", () => {
  assert.ok(PROTOTYPES.word_play, "listed");
  assert.equal(PROTOTYPES.word_play.released, true);
  const ui = read("web/js/game/battle-ui.js");
  const box = part(ui, "export function openWordChoice(", "\n}\n");
  assert.match(box, /const rows = feature\("word_play"\);/);
  assert.match(box, /cls: scene \? "gs-game gm-back gm-words" : rows \? "wp-back" : "bt-words-back"/, "the old box as before without it");
  assert.match(box, /wordModePicker\(game, changed, \{ vocab, folders: folderList \}\),\s+h\(`<p class="bt-words-note muted">Battles and fishing both ask these words\.<\/p>`\)\);/, "the old box unchanged");
});

test("each of the four choices is a row with its own Play, which picks it and goes back to the game", () => {
  const ui = read("web/js/game/battle-ui.js");
  const box = part(ui, "export function openWordChoice(", "\n}\n");
  assert.match(box, /const go = \(uids\) => \{ m\.close\(\); if \(play\) play\(uids\); \};/, "Play closes the box, then goes");
  const picker = part(ui, "export function wordModePicker(", "\n}\n");
  assert.match(picker, /const paint = \(\) => \(scene \? paintScene\(\) : play \? paintRows\(\) : paintSwitch\(\)\);/);
  const rows = part(picker, "function paintRows()", "function paintSwitch()");
  assert.match(rows, /for \(const id of WORD_MODES\) \{/, "all four, in their order");
  assert.match(rows, /<button type="button" class="wp-pick" aria-pressed="\$\{on\}">/);
  assert.match(rows, /<button type="button" class="wp-play">\$\{lineIcon\("play", 16\)\}<span>Play<\/span><\/button>/, "a Play on each");
  assert.match(rows, /row\.querySelector\("\.wp-play"\)\.onclick = \(\) => \{\s+then = play;\s+if \(id === "folder" && !folderReady\(\)\) \{ pickFolder\(\); return; \}\s+choose\(id\);/,
    "Play picks it (a folder with none ready: the folders first, then it goes)");
  assert.match(picker, /if \(go\) go\(battleWordsFor\(vocab, game\)\.map\(\(v\) => String\(v\.uid \|\| v\.id\)\)\);/, "with the words the games will ask");
  assert.match(rows, /row\.querySelector\("\.wp-pick"\)\.onclick = \(\) => \{\s+then = null;/, "a tap on the row only picks it");
  // the same facts as before, as plain facts under the rows
  assert.match(rows, /add\("Questions from", fromWords\(w, picked\(\)\.length\)\);/);
  assert.match(rows, /if \(battle\) add\("Strength",/);
  assert.match(rows, /add\("Words due", fmt\(reviewSummary\(game, battleWordsFor\(vocab, game\)\)\.due\)\);/);
  assert.match(rows, /<p class="wp-note">Battles and fishing both ask these words\.<\/p>/);
});

test("under the pond and the farm, Play starts the practice round on those words", () => {
  const rp = read("web/js/game/reviewplay.js");
  assert.match(rp, /m\.openWordChoice\(\{ play: \(uids\) => \{ if \(!closed\) \{ if \(KEEP\) playWords\(uids\); else startPractice\(uids\); \} \} \}\)/);
  assert.match(rp, /function startPractice\(only = null\) \{/);
  assert.match(rp, /let v = only \? nextPractice\(vocab\.filter\(\(w\) => only\.has\(String\(w\.uid \|\| w\.id\)\)\), states\(log\), practice\.asked, practice\.last\) : null;\s+if \(!v\) v = nextPractice\(vocab,/,
    "on those words, and on every learned word when none of them is learned yet");
  assert.match(rp, /onPractice: feature\("practice_round"\) && !KEEP \? \(\) => startPractice\(\) : null/, "the summary's Review as before");
});

test("its look is DESIGN.md's: plain rows on the box, the one in use tinted, Play the teal action, plain facts", () => {
  const css = read("web/css/app.css");
  assert.match(css, /\.wp-row \+ \.wp-row \{ border-top: 1px solid var\(--line\); \}/, "a line between rows, no box inside the box");
  assert.match(css, /\.wp-row\.on \{ background: var\(--teal-tint\); \}/);
  assert.match(css, /\.wp-play \{[^}]*border-radius: var\(--r-s\); background: var\(--teal\); color: var\(--teal-ink\);/);
  assert.match(css, /\.wp-facts \{[^}]*justify-content: center;/);
  const block = part(css, ".wp {", ".wp-note.wp-warn");
  assert.doesNotMatch(block, /box-shadow|#[0-9a-f]{3,6}\b|rgba|margin-left|margin-right|padding-left|padding-right/i, "tokens only, no shadow, logical sides (right to left)");
  assert.match(read("web/js/icons.js"), /^  recent: /m);
});
