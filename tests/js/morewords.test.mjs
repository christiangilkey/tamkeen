// "Get more words" on the flashcards' "All caught up" (prototype "more_words", web/js/review/morewords.js). The owner,
// 2026-11-29, with a phone picture of the pond's review sheet: "there should be an option, a button to get more words.
// So like it would ask them to choose another folder or to find words in the content tab. Which could, you know, open
// up by default the frequency word list." He said no earlier to adding words by themselves when the queue runs dry.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const more = read("web/js/review/morewords.js");
const review = read("web/js/pages/review.js");
/** The text of the function that starts with `head`, up to `next`. */
function part(text, head, next) {
  const i = text.indexOf(head);
  assert.ok(i >= 0, head);
  const j = text.indexOf(next, i + head.length);
  return text.slice(i, j < 0 ? undefined : j);
}

test("a row in PROTOTYPES, and the button asks feature(\"more_words\")", () => {
  // (released or not: the owner switches it on for everyone in v0.80.0)
  assert.ok(PROTOTYPES.more_words, "a row in PROTOTYPES");
  assert.equal(typeof PROTOTYPES.more_words.released, "boolean");
  assert.match(review, /moreWordsShown\(feature\("more_words"\), studied\)/, "the button asks feature(\"more_words\")");
});

test("the button: on All caught up only; full screen under the line it answers, docked with the buttons that stay in view", () => {
  // (the pure rule, as written in morewords.js: on with the prototype and nothing answered this time)
  assert.match(more, /export const moreWordsShown = \(on, studied\) => Boolean\(on\) && !studied;/);
  const finish = part(review, "function finish()", "// ----- dragging the card");
  assert.match(finish, /const getMoreShown = moreWordsShown\(feature\("more_words"\), studied\);/);
  const line = finish.indexOf("Nothing is due right now. Your words are resting.");
  const full = finish.indexOf('${getMoreShown && !dock ? `<button type="button" class="rv-get">Get more words</button>` : ""}');
  const actions = finish.indexOf('<div class="rv-panel-actions">');
  const done = finish.indexOf('<button type="button" class="rv-done">Done</button>');
  const docked = finish.indexOf('${getMoreShown && dock ? `<button type="button" class="rv-get">Get more words</button><span class="rv-break"></span>` : ""}');
  assert.ok(line > 0 && full > line && actions > full, "full screen: after the All caught up line, before the buttons");
  // (docked, the summary scrolls and only its buttons stay in view: the owner, 2026-11-28, "the buttons stay visible";
  // at 360 x 740 under the pond the button under the line was below the fold)
  // (the owner, 2026-11-30: "this is the button that they should press": first, on a row of its own, above Learn more, Review and Done)
  assert.ok(docked > actions && done > docked && finish.indexOf('class="rv-more"') > docked, "docked: first in the buttons, on a row of its own");
  assert.match(finish, /panel\.classList\.toggle\("rv-cta", getMoreShown\);/, "while it shows, the other buttons go quiet");
  assert.match(finish, /<h2>\$\{studied \? "Session complete" : "All caught up"\}<\/h2>/, "All caught up is the not-studied screen the button shows on");
  assert.match(finish, /getMore\.onclick = \(\) => openMoreWords\(\{/);
  assert.match(finish, /inGame: Boolean\(dock\)/);
  assert.match(finish, /findWords: \(\) => leaveFor\(CONTENT_WORDS\)/);
});

test("it never adds words by itself: the button only opens the box (no auto-refill)", () => {
  // (the owner rejected topping the queue up with new words when it is empty)
  assert.doesNotMatch(more, /api\(|\/vocab|bonus|begin\(|addWords|POST/, "the box neither saves words nor starts cards");
  const handler = part(review, "const getMore = panel.querySelector", "const found = panel.querySelector");
  assert.doesNotMatch(handler, /bonus|begin\(|api\(/);
});

test("the box: Choose another folder and Find words in Content, from one list for both looks", () => {
  assert.match(more, /openModal\(\{ title: t\("Get more words"\), cls: game \? "mw-back" : "gw-back"/);
  const ways = part(more, "export function moreWordsChoices(", "/** The box,");
  assert.ok(ways.indexOf('go: "folder"') < ways.indexOf('go: "content"'), "the folder way first");
  // (each with its picture, the same name in both looks: the owner, 2026-11-30, "The selections here should have Icons,
  // a Folder for the top one and a TV for the bottom one")
  assert.match(ways, /\.\.\.\(chooseFolder \? \[\{\s+go: "folder", icon: "folder", act: chooseFolder, title: t\("Choose another folder"\),/, "no folder way without a picker");
  assert.match(ways, /text: inGame \? t\("Pick the words the games ask: a folder, your newest words or the ones due\."\) : t\("Review the words in a different folder\."\),/);
  assert.match(ways, /\{ go: "content", icon: "tv", act: findWords, title: t\("Find words in Content"\),\s+text: t\("Look in the Frequency lists, native content or any of your uploads\. Add the ones you want to learn\."\) \}/);
  const box = part(more, "export function openMoreWords(", "\n}\n");
  assert.match(box, /moreWordsChoices\(\{ chooseFolder, inGame, findWords \}\)\.forEach\(\(c, i\) => \{/, "both looks draw the same ways");
  assert.match(box, /data-go="\$\{c\.go\}" data-key="\$\{i \+ 1\}"><span class="mw-ic">\$\{gameIcon\(c\.icon, 32\)\}<span class="rp-key" translate="no">\$\{i \+ 1\}<\/span><\/span>/, "game: the pixel icon, numbered 1, 2 on its corner (1 when alone)");
  assert.match(box, /class="gw-opt mw-opt" data-go="\$\{c\.go\}" data-key="\$\{i \+ 1\}"><span class="gw-ic">\$\{lineIcon\(c\.icon, 24\)\}<\/span>/, "plain: the line icon, the same keys, no badges");
  for (const name of ["folder", "tv"]) {
    assert.ok(existsSync(new URL(`../../web/game-art/icon/${name}.png`, import.meta.url)), `the pixel ${name}`);
    assert.ok(existsSync(new URL(`../../game/art-src/icon/${name}.aseprite`, import.meta.url)), `the ${name}'s Aseprite file`);
    assert.match(read("web/js/icons.js"), new RegExp(`^  ${name}: \``, "m"), `the line ${name}`);
  }
  const css = read("web/css/review.css");
  assert.match(css, /\.mw-ic \.rp-key \{ position: absolute; top: auto; inset-inline-start: auto; inset-block-end: -6px; inset-inline-end: -8px;/, "the key on the icon's far corner (mirrored right to left)");
  assert.match(css, /:dir\(rtl\) \.gw-opt > svg \{ transform: scaleX\(-1\); \}/, "right to left only the chevron turns, not the icon");
  assert.match(box, /b\.onclick = \(\) => \{ m\.close\(\); c\.act\(\); \};/, "the same actions");
  // Content opens on Words (the Frequency words of the study language), at the next Frequency list to learn
  assert.match(more, /export const CONTENT_WORDS = "#\/library\?show=courses&unit=next";/);
  const library = read("web/js/pages/library.js");
  assert.match(library, /\{ key: "courses", label: "Words", icon: "words", href: "#\/library\?show=courses"/);
  assert.match(library, /const courseLang = studyLanguage\(\);/, "the Words are the study language's");
  assert.match(library, /openNext: query\.get\("unit"\) === "next"/);
});

test("the Vocab page's Get words: the same box in the app's plain look (the owner, 2026-11-30)", () => {
  // ("it should match exactly what the get more words button pulls up in the minigames but just in the more
  // professional style")
  const vocab = read("web/js/pages/vocab.js");
  assert.match(vocab, /import \{ CONTENT_WORDS, openMoreWords \} from "\.\.\/review\/morewords\.js";/);
  assert.match(vocab, /return openMoreWords\(\{ look: "plain", chooseFolder, findWords: \(\) => \{ location\.hash = CONTENT_WORDS; \} \}\);/);
  assert.match(vocab, /if \(getWords\) openGetWords\(\{ chooseFolder: folderSheet \}\);/, "its folders: the page's folder sheet");
  assert.doesNotMatch(vocab, /Learn from what you watch and read|Learn the most common words/, "no ways of its own");
  const css = read("web/css/review.css");
  assert.match(css, /\.gw-opt \{[^}]*background: none; color: var\(--ink\);/, "plain rows, the app's text colour");
  assert.doesNotMatch(css, /\.gw-back[^{]*\{[^}]*(fun-font|border-image|game-night)/, "no pixel font or game frame");
});

test("leaving: the reviewer closes first (and the game page under it), its own history step becomes Content", () => {
  const leave = part(review, "function leaveFor(hash)", "$(\".rv-x\").onclick");
  assert.match(leave, /const replace = inHistory;\s+inHistory = false;/, "no history.back() racing the new page");
  assert.ok(leave.indexOf("close();") < leave.indexOf("location"), "closed before the page changes");
  assert.match(leave, /if \(replace\) location\.replace\(hash\); else location\.hash = hash;/);
  // docked, close() ends the dock, whose ended() closes the pond and the farm page
  const dock = read("web/js/game/reviewplay.js");
  assert.match(dock, /onClose: \(\) => end\(\),/);
  assert.match(read("web/js/game/fishing-ui.js"), /ended: \(\) => \{ rp = null; close\(\); \}/);
  assert.match(read("web/js/game/farmpage.js"), /ended: \(\) => \{ rp = null; close\(\); \}/);
});

test("the folder picker for where the reviewer is", () => {
  // the Vocab page: the reviewer goes and the page's own folders open (its open folder is what the cards ask)
  const vocab = read("web/js/pages/vocab.js");
  assert.match(vocab, /chooseFolder: \(\{ close \}\) => \{ close\(\); if \(view\.isConnected\) folderSheet\(\); \},/);
  // under a game: the games' word choice, over the game, which stays
  const dock = read("web/js/game/reviewplay.js");
  assert.match(dock, /chooseFolder: \(\) => \{ import\("\.\/battle-ui\.js"\)\.then\(\(m\) => \{ if \(!closed\) m\.openWordChoice\(\{ play: /); // (Play on each choice: wordplay.test.mjs)
  assert.match(read("web/js/game/battle-ui.js"), /export function openWordChoice\(/);
  assert.match(review, /onPractice = null, chooseFolder = null(?:, evenLuck = false)?(?:, first = "")?(?:, cardMoves = null)?(?:,\s*keepGoing = null, leaveTo = null, pickFolder = null(?:, count = null)?)? \}\) \{/);
  assert.match(review, /chooseFolder: chooseFolder \? \(\) => chooseFolder\(\{ close: \(\) => close\(\) \}\) : null,/);
});

test("its look: the button to press, in the brand's purple with a gold rim, a pixel shine, a hop and a sparkle; still for reduce motion", () => {
  const css = read("web/css/review.css");
  // (the owner, 2026-11-29: "I want the get more words button to be our brands purple": the logo's token, not a new hex;
  // 2026-11-30: "I want the Get More Words button to be shiny, animated, and I want it to sort of seem like this is the
  // button that they should press")
  const get = css.slice(css.indexOf(".rv-panel .rv-get {"), css.indexOf(".rv-panel-body .rv-get"));
  // (and "Also brightly colored. This is not the purple that I like. I want our brand purple for this button": the
  // reviewer's own bright plum, its "Not remembered" button's, not the dark logo plum)
  assert.match(get, /^\.rv-panel \.rv-get \{[^}]*min-height: 56px;[^}]*--get: var\(--plum-400\); background: var\(--get\); color: var\(--plum-ink\);[^}]*inset 0 0 0 4px var\(--gold\)/, "bigger, the bright purple, a gold rim");
  assert.match(css, /\.rv-no \{ background: var\(--plum-400\);/, "the same purple as Not remembered");
  assert.doesNotMatch(get, /var\(--plum-900\)/, "not the dark plum");
  assert.equal((get.match(/#[0-9a-f]{3,6}\b|rgba/gi) || []).length, 0, "no colour typed in: the purple is the --plum-400 token, the rest mixed from it");
  assert.match(get, /\.rv-panel \.rv-get::after \{[^}]*animation: rv-get-shine 3\.4s steps\(14, end\) infinite;/, "the shine jumps across in pixel steps");
  assert.match(get, /\.rv-panel \.rv-get::before \{[^}]*clip-path: polygon\([^}]*animation: rv-get-spark/, "the sparkle");
  assert.match(get, /animation: rv-get-hop 2\.6s steps\(1, end\) infinite;/, "a two-step hop");
  assert.match(get, /:dir\(rtl\) \.rv-panel \.rv-get::after \{ animation-name: rv-get-shine-rtl; \}/, "right to left, the shine runs the other way");
  assert.match(get, /@media \(prefers-reduced-motion: reduce\) \{\s*\.rv-panel \.rv-get, \.rv-panel \.rv-get::before \{ animation: none; \}\s*\.rv-panel \.rv-get::after \{ animation: none; left: 62%; \}/, "reduce motion: still, the shine resting on it");
  assert.doesNotMatch(get, /blur\(/, "crisp: no blur");
  assert.match(css, /\.rv-panel-body \.rv-get \{ margin: 0 0 18px; \}/);
  assert.match(css, /\.rv-panel-actions \.rv-break \{ flex: 0 0 100%; height: 0; \}/, "docked, on a row of its own");
  assert.match(css, /\.rv-cta \.rv-panel-actions :is\(\.rv-done, \.rv-practice, \.rv-more\) \{ background: rgba\(255, 255, 255, \.13\); color: #fff; \}/, "the others go quiet");
  assert.match(css, /\.rv-docked :is\([^)]*\.rv-panel \.rv-get/);
});

test("the box wears the Keep playing box's arcade look, and its number keys choose", () => {
  // (the owner, 2026-11-29: "I want the popup it brings up to fit our games styling, specifically the styling of the
  // continue playing screen")
  const css = read("web/css/review.css");
  const practice = read("web/js/game/reviewplay.js");
  assert.match(practice, /<span class="rp-key" translate="no">/, "the practice box's own number keys");
  assert.match(more, /const game = look !== "plain";/, "the game's look unless asked for the plain one");
  assert.match(css, /\.mw-back \.modal-box \{[^}]*background: var\(--game-night\); color: var\(--game-on\); font-family: var\(--fun-font\);[^}]*border-image: url\("\.\.\/game-art\/ui\/panel_step_dark\.png"\) 3 fill \/ 12px stretch;/,
    "the stepped gold-rim panel on the night colour, in the pixel font (as .rp-check)");
  assert.match(css, /\.rp-check \{ background: var\(--game-night\);[^}]*border-image: url\("\.\.\/game-art\/ui\/panel_step_dark\.png"\) 3 fill \/ 12px stretch;/);
  assert.match(css, /\.mw-back \.modal-head h2 \{[^}]*background: var\(--gold\); color: var\(--gold-ink\);[^}]*text-transform: uppercase;/, "the title as the gold badge");
  assert.match(more, /if \(game\) m\.el\.querySelector\("\.modal-head h2"\)\.insertAdjacentHTML\("afterbegin", gameIcon\("type_spark", 16\)\);/, "with the badge's spark");
  assert.match(css, /\.mw-back \.modal-head \[data-close\] \{[^}]*background: var\(--game-night-3\);[^}]*border-bottom: 5px solid/, "close: a raised pixel button like Done");
  // 1 and 2 choose, only while this box is on top, and the listener goes with the box
  assert.match(more, /if \(open\[open\.length - 1\] !== m\.el/);
  assert.match(more, /onClose: \(\) => document\.removeEventListener\("keydown", onKey, true\)/);
  assert.match(more, /document\.addEventListener\("keydown", onKey, true\);/);
});

test("its words are translated in every app language", () => {
  const strings = JSON.parse(read("tools/i18n/strings.json"));
  const keys = ["Get more words", "Choose another folder", "Find words in Content", "Review the words in a different folder.",
    "Pick the words the games ask: a folder, your newest words or the ones due.",
    "Look in the Frequency lists, native content or any of your uploads. Add the ones you want to learn."];
  for (const k of keys) assert.ok(strings.some((s) => s.k === k), `extracted: ${k}`);
  for (const code of ["ar", "ca", "ceb", "de", "es", "fa", "fr", "hi", "it", "ja", "ko", "pt", "ru", "th", "tl", "zh"]) {
    const dict = JSON.parse(read(`web/i18n/${code}.json`));
    for (const k of keys) assert.ok(dict[k], `${code}: ${k}`);
  }
});
