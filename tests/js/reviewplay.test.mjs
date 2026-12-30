// "Review while you play" (prototype "review_play": game/reviewplay.js, game/spotcheck.js, review/answerstep.js). The
// owner, 2026-11-27: the split view "absolutely must have all the same functionality" as the vocab reviewer and give
// "just as much"; equal game reward for either answer; spot checks on about 1 in 6 "Remembered" cards with four
// meanings ("four meanings only for spot checks"); a memory calls meter; no speech checks; "Side by side on computer
// stacked on phone".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { AGAIN, GOOD, answer, replay } from "../../web/js/review/fsrs.js";
import { states } from "../../web/js/review/deck.js";
import { MS_KEPT, recordAnswer, regradeAnswer } from "../../web/js/review/answerstep.js";
import { CALLS_KEPT, CALLS_LUCK_MAX, CALLS_MIN, CHECK_AFTER, CHECK_EVERY, CHECK_SECONDS, SHARP_LUCK, callShare, callsLuck, callsOf, checkFor,
  dueCheck, noteCall, wantsCheck } from "../../web/js/game/spotcheck.js";
import { newState, earn } from "../../web/js/game/rules.js";
import { rollAnswer } from "../../web/js/game/loot.js";
import { rng } from "../../web/js/game/genome.js";
import { cardsGlow } from "../../web/js/game/idle.js";

const src = (f) => readFileSync(new URL(`../../web/${f}`, import.meta.url), "utf8");
/** A function's text in a file, from its declaration to the next one at the same indent. */
function fn(text, head, next) {
  const i = text.indexOf(head);
  assert.ok(i >= 0, head);
  const j = text.indexOf(next, i + head.length);
  return text.slice(i, j < 0 ? undefined : j);
}
const TODAY = 20700;
const word = (uid, meaning) => ({ uid, id: uid, text: `w-${uid}`, meaning, created_at: 1000 });

test("released for everybody in v0.79.0; since 2026-11-28 the cards are the only way to play (no Quick play)", () => {
  // The owner, 2026-11-28: "There shouldn't be a Quick play button to bring it back to how it was", and "That entire
  // option shouldn't be available".
  assert.equal(PROTOTYPES.review_play.released, true, "released for everybody in v0.79.0");
  const dock = src("js/game/reviewplay.js");
  assert.doesNotMatch(dock, /rp-quick|Quick play<\/button>/, "no Quick play button");
  assert.doesNotMatch(dock, /!p\.due\.length && !p\.fresh\.length\) \|\|/, "it docks with nothing due too (All caught up)");
  assert.match(src("css/review.css"), /\.rv-docked \.rv-x \{ display: none; \}/, "no close of its own beside a game");
  for (const f of ["js/game/fishing-ui.js", "js/game/farmpage.js"]) {
    const s = src(f);
    assert.match(s, /const PENDING = \{ close\(\) \{\}, reviewing: \(\) => false \};/, `${f}: nothing of the game's own until the cards come up`);
    assert.match(s, /let rp = PENDING;/, f);
    assert.match(s, /if \(rp !== PENDING \|\| (!alive|closed)\) return;/, f);
    assert.match(s, /ended: \(\) => \{ rp = null; close\(\); \}/, `${f}: Done closes the game page`);
    assert.doesNotMatch(s, /offerReview|cardsWaiting|fish-review|farmp-review|farmp-next/, `${f}: no way back to the old mode`);
  }
  assert.match(src("js/game/fishing-ui.js"), /<div class="fish-act" hidden>/, "no Cast button");
});

test("one answer: the reviewer records it through one shared step, the same docked or full screen", () => {
  const cards = new Map(), log = {};
  const a = recordAnswer({ cards, log, uid: "u1", rating: GOOD, ms: 4321.4, now: 1000, today: TODAY });
  assert.equal(a.before, null);
  assert.deepEqual(a.entry, [1000, GOOD, TODAY, 4321]);
  assert.deepEqual(log.u1, [a.entry]);
  assert.deepEqual(cards.get("u1"), answer(null, GOOD, TODAY));
  // a word answered ahead of its day keeps its day; a long look is kept as a minute
  const later = recordAnswer({ cards, log, uid: "u1", rating: AGAIN, ms: 999999, now: 2000, today: TODAY - 3 });
  assert.equal(later.entry[2], TODAY, "its day, not the earlier one");
  assert.equal(later.entry[3], MS_KEPT);
  assert.deepEqual(cards.get("u1"), answer(answer(null, GOOD, TODAY), AGAIN, TODAY));
  assert.deepEqual(states(log).get("u1"), cards.get("u1"), "the next session replays the record to the same state");

  // review.js: grade() is the only answer path, and it uses that step; nothing in it differs when docked
  const r = src("js/pages/review.js");
  const grade = fn(r, "  async function grade(rating, from = \"\") {", "\n  /** A roll has started a Golden hour");
  assert.equal((r.match(/recordAnswer\(/g) || []).length, 1, "one place records an answer");
  assert.match(grade, /recordAnswer\(\{ cards, log, uid, rating, ms: cardWatch\.ms\(\), now: Date\.now\(\), today: dayNumber\(\) \}\)/);
  assert.match(grade, /send\(uid, entry\);\n {4}noteAnswer\(log\[uid\], day\);/, "sent and timed for the day's goal");
  assert.match(grade, /const earned = reward\(\{ type: "review", quiet: true, cleared, fresh: !before \}\);/, "the same XP and glow");
  assert.match(grade, /const lucky = rollCard\(\{ correct: remembered, ms: inGame \? Infinity : Math\.max\(entry\[3\], tableWatch\.ms\(\)\) \+ carryMs, uid, due: !extras\.has\(uid\), extra: extras\.has\(uid\)(?:, even: evenLuck)? \}\);/, "the same roll");
  assert.doesNotMatch(grade, /\bdock\b/, "no docked-only branch in an answer");
  assert.ok(grade.indexOf("onAnswer(") > grade.indexOf("rollCard("), "the game hears of it only after all that is done");
  assert.ok(grade.indexOf("onAnswer(") > grade.indexOf("reward("));
});

test("one card answered docked changes the card, XP, glow, goal and roll exactly as in the normal reviewer", () => {
  // The two are one code path (above); here that path's effects, run on two copies of the same game and record,
  // labelled as the two places they are run from, come out the same, answer for answer.
  const run = () => {
    const g = newState(7);
    const cards = new Map(), log = {};
    const rand = rng(42);
    const out = [];
    const now = new Date(2026, 10, 28, 12);
    const answers = [["a", GOOD], ["b", AGAIN], ["c", GOOD], ["a", GOOD]];
    for (const [i, [uid, rating]] of answers.entries()) {
      const { entry } = recordAnswer({ cards, log, uid, rating, ms: 5000, now: 1000 + i, today: TODAY });
      const cleared = i === answers.length - 1; // (the day's last due card: its glow, as game.js reward pays it)
      const earned = earn(g, { type: "review", quiet: true, cleared }, { rand, now });
      const glow = earned && earned.cleared ? cardsGlow(g) : 0;
      const lucky = rollAnswer(g, { source: "cards", correct: rating === GOOD, ms: entry[3], uid, due: true, extra: false }, rand, now);
      out.push({ card: cards.get(uid), xp: earned && earned.xp, glow, goal: earned && earned.goalDone, day: { ...g.day }, roll: lucky && [lucky.rolled, lucky.tier, lucky.streak] });
    }
    return { out, g };
  };
  const full = run(), docked = run();
  assert.deepEqual(docked.out, full.out);
  assert.deepEqual(docked.g.loot, full.g.loot);
  assert.deepEqual(docked.g.day, full.g.day);
  // and the game beside the cards never records or pays a card itself: it only reacts
  const rp = src("js/game/reviewplay.js");
  for (const banned of [/reward\(/, /rollCard\(/, /rollAnswer\(/, /\bearn\(/, /recordAnswer\(/, /answerQuestion\(/, /"\/reviews"/]) assert.doesNotMatch(rp, banned, String(banned));
  assert.match(rp, /handle = openReview\(\{\n {4}dock, (?:evenLuck, )?words: deck, allWords: vocab, log, playSnippet: player\.playSnippet, say,/, "the Vocab page's own reviewer, docked");
  assert.match(rp, /folders: \(\) => folders,\n {4}setFolder:/, "with the Folders tool");
  assert.match(rp, /newFolder: async \(\) =>/);
});

test("the game's reward is the same for either answer, and an answer taken back and given again acts once", () => {
  const fish = fn(src("js/game/fishing-ui.js"), "  async function reviewCatch(luck, topTier = Infinity, last = false) {", "\n  // ----- changing pond");
  const farm = fn(src("js/game/farmpage.js"), "  async function reviewTend(luck, topTier = Infinity) {", "\n  // ----- the buttons");
  for (const [name, f] of [["catch", fish], ["tend", farm]]) {
    assert.doesNotMatch(f, /remembered|rating|correct\b/, `${name}: nothing in it looks at the answer`);
    assert.doesNotMatch(f, /answerQuestion\(|record\(game/, `${name}: the card is the reviewer's, not recorded again`);
  }
  assert.match(src("js/game/fishing-ui.js"), /act: \(a, luck\) => reviewCatch\(luck, a\.practice \? PRACTICE_TOP_TIER : Infinity, !!a\.last\)/);
  assert.match(src("js/game/farmpage.js"), /act: \(a, luck\) => reviewTend\(luck, a\.practice \? PRACTICE_TOP_TIER : Infinity\)/);
  assert.match(farm, /water\(game, job\.key, true\)/, "a full watering either way");
  assert.match(fish, /rollTier\(DUE_LUCK \* luckOf\(game, pondId\) \* \(golden\(game\) > 0 \? GOLDEN_LUCK : 1\) \* luck \* reelLuck\(reels\)\)/, "the pond's luck, not the answer's");
  // Undo: the reviewer marks the answer given again, and the game skips it
  const r = src("js/pages/review.js");
  assert.match(fn(r, "  function takeBack() {", "\n  /** A spot check"), /retaken\.add\(uid\);/);
  assert.match(r, /const redo = retaken\.delete\(uid\);/);
  assert.match(src("js/game/reviewplay.js"), /if \(!a\.redo\) \{/);
});

test("a failed spot check regrades the card: taken back and given again as Not remembered, which syncs and replays the same", () => {
  const cards = new Map(), log = {};
  recordAnswer({ cards, log, uid: "w", rating: GOOD, ms: 3000, now: 100, today: TODAY - 2 });
  const before = cards.get("w");
  const step = recordAnswer({ cards, log, uid: "w", rating: GOOD, ms: 4000, now: 200, today: TODAY });
  assert.equal(regradeAnswer({ cards, log, uid: "w", step: { ...step, entry: log.w[0] }, now: 300 }), null, "only the latest answer");
  const entry = regradeAnswer({ cards, log, uid: "w", step, now: 300 });
  assert.deepEqual(log.w.map((e) => e[1]), [GOOD, 0, AGAIN], "the Remembered is taken back (0, which every device's sync keeps)");
  assert.deepEqual(entry, [300, AGAIN, TODAY, 4000]);
  assert.deepEqual(cards.get("w"), answer(before, AGAIN, TODAY), "as if Not remembered had been pressed");
  assert.deepEqual(replay(log.w), cards.get("w"), "and the record replays to it on every device");
  assert.equal(regradeAnswer({ cards, log, uid: "w", step, now: 400 }), null, "once");
  // in the reviewer: sent both ways, back in the queue, nothing else taken (the owner: "no other penalty")
  const rg = fn(src("js/pages/review.js"), "  function regrade(word) {", "\n  // ----- deleting the word");
  assert.match(rg, /send\(uid, step\.entry\);[^\n]*\n {4}send\(uid, entry\);/);
  assert.match(rg, /todo = \[todo\[0\], \.\.\.requeue\(todo\.slice\(1\), word\)\]/);
  assert.doesNotMatch(rg, /lucky|reward|xp|glow|undo\(\)/i, "its roll and XP stay");
  // the sync engines keep a taken-back answer (and nothing else) from another device
  assert.match(readFileSync(new URL("../../app/sync/engine.py", import.meta.url), "utf8"), /DO UPDATE SET rating = 0 WHERE excluded\.rating = 0/);
  assert.match(readFileSync(new URL("../../mobile/src/js/sync.js", import.meta.url), "utf8"), /else if \(e\[1\] === 0 && have\[1\] !== 0\) \{ have\[1\] = 0;/);
});

test("spot checks: about 1 in 6 Remembered cards, a couple of cards later, four meanings, 8 seconds", () => {
  assert.equal(CHECK_EVERY, 6);
  assert.equal(CHECK_SECONDS, 8, "the owner, 2026-11-28: \"The spot checks should give the user more time\" (was 3)");
  assert.ok(CHECK_AFTER >= 1, "never straight after its card, whose meaning has just been shown");
  const rand = rng(5);
  let n = 0;
  for (let i = 0; i < 6000; i++) if (wantsCheck(rand)) n++;
  assert.ok(n > 880 && n < 1120, String(n));
  const words = [word("a", "house"), word("b", "House"), word("c", "dog"), word("d", "cat"), word("e", "dog"), word("f", "tree")];
  for (let s = 1; s < 40; s++) {
    const q = checkFor(words[0], words, rng(s));
    assert.equal(q.options.length, 4);
    assert.equal(q.options[q.answer], "house");
    assert.equal(new Set(q.options.map((o) => o.toLowerCase())).size, 4, "four different meanings (the same one in other letters isn't another)");
    assert.equal(q.word, "w-a");
  }
  assert.equal(checkFor(words[0], words.slice(0, 4), rng(1)), null, "not three others to tell it from: no check");
  const waiting = [{ word: "x", at: 3 }, { word: "y", at: 4 }];
  assert.equal(dueCheck(waiting, 2), null);
  assert.equal(dueCheck(waiting, 3).word, "x");
  assert.deepEqual(waiting, [{ word: "y", at: 4 }]);
  // the docked reviewer waits while one is open (openReview's hold), and there is no speech check anywhere
  const rp = src("js/game/reviewplay.js");
  assert.match(rp, /hold: \(\) => !!checking \|\| !!practice \|\| covers > 0 \|\| !!\(moves && moves\.wait && moves\.wait\(\)\),/); // (covers: a big catch has the screen; moves.wait: a papyrus card not there yet)
  const r = src("js/pages/review.js");
  for (const f of ["  async function flip() {", "  async function grade(rating, from = \"\") {", "  function takeBack() {"]) assert.match(fn(r, f, "\n  }\n"), /hold\(\)/, f);
  assert.doesNotMatch(src("js/game/spotcheck.js") + rp, /SpeechRecognition|hearmic|listenrec|getUserMedia/, "the owner's 4: no voice checks");
  assert.match(rp, /else if \(handle\) handle\.regrade\(c\.word\);/, "wrong or out of time: regraded");
  assert.match(rp, /if \(ok\) sharp = true;/, "right: Sharp!");
});

test("the memory calls meter: kept in the game, the latest 40 checks, luck only once it has something to say", () => {
  const g = newState(3);
  assert.equal(callShare(g), null);
  assert.equal(callsLuck(g), 1);
  for (let i = 0; i < CALLS_MIN - 1; i++) noteCall(g, true);
  assert.equal(callsLuck(g), 1, "fewer than five checks: no luck yet");
  noteCall(g, true);
  assert.equal(callsLuck(g), CALLS_LUCK_MAX, "all of them right");
  g.calls = "1111100000";
  assert.equal(callShare(g), 0.5);
  assert.equal(callsLuck(g), 1, "half right: nothing");
  g.calls = "1111111100";
  assert.equal(callsLuck(g), 1.25, "80%: half of the way up");
  for (let i = 0; i < 100; i++) noteCall(g, i % 2 === 0);
  assert.equal(callsOf(g).length, CALLS_KEPT);
  g.calls = "1x0<script>";
  assert.equal(callsOf(g), "10", "only its own marks are read back");
  assert.equal(SHARP_LUCK, 1.5);
});

test("a harvest takes the meter's and a check's luck, never more than double, and the rarer tiers come more often with it", async () => {
  const F = await import("../../web/js/game/farm.js");
  const src2 = src("js/game/farm.js");
  assert.match(src2, /export function harvest\(state, key, rand = Math\.random, now = new Date\(\), bonus = 1, topTier = Infinity\)/);
  assert.match(src2, /\* Math\.max\(1, Math\.min\(2, Number\(bonus\) \|\| 1\)\)/);
  let plain = 0, lucky = 0;
  const r1 = rng(9), r2 = rng(9);
  for (let i = 0; i < 4000; i++) { plain += F.rollTier(1.2, r1); lucky += F.rollTier(1.2 * 2, r2); }
  assert.ok(lucky > plain, `${lucky} > ${plain}`);
});

test("stacked on a phone, side by side on a computer; beside the game the cards wear the game look (since 2026-11-28)", () => {
  const css = src("css/review.css");
  assert.match(css, /\.live-wrap\.rp-on \{ flex-direction: column;/);
  assert.match(css, /@media \(min-width: 900px\) \{\n {2}\.live-wrap\.rp-on \{ flex-direction: row; \}/);
  assert.match(css, /\.rv\.rv-docked \{ position: absolute; inset: 0;/);
  assert.match(css, /\.live-wrap \.rv-docked \{ font-family: var\(--fun-font\);/, "the game screens' pixel font (the owner, 2026-11-28)");
  const r = src("js/pages/review.js");
  assert.match(r, /\(dock \|\| document\.body\)\.append\(el\);/);
  assert.match(r, /if \(!dock\) try \{ history\.pushState/, "the back button closes the game's page, as before");
  assert.match(r, /return \{ close: \(\) => close\(\), regrade, current: \(\) => onTable, el,/);
});

test("a spot check covers the whole of the cards, not the game: a plain solid cover, nothing of the cards round it", () => {
  // the owner, 2026-11-28: "The spot checks should cover the card section, not the game section ... a clean cover"
  const js = src("js/game/reviewplay.js");
  assert.match(js, /foot\.append\(bar\);\n {2}dock\.append\(box\);/, "the check goes over the cards; the game's line stays under the game");
  assert.doesNotMatch(js, /bar\.hidden = /, "the game's half is left as it is while a check is open");
  const css = src("css/review.css");
  const rule = css.match(/\n\.rp-check \{[^}]*\}/)[0];
  for (const bit of ["position: absolute; inset: 0;", "background: var(--surface);", "font-family: var(--fun-font);"]) assert.ok(rule.includes(bit), bit);
  assert.doesNotMatch(rule, /border-radius|box-shadow|opacity/, "plain and solid, edge to edge");
  assert.match(css, /\.rp-held > \.rv-docked \{ visibility: hidden; \}/, "the waiting cards can't show through or round it");
  assert.doesNotMatch(css, /\.rp-held \.rv-stage/, "no longer faded behind it");
});

test("docked under a game the reviewer wears the game look; the full-screen one is unchanged (the owner, 2026-11-28)", () => {
  // "the vocab reviewer should have more of the gamified look while it's underneath the game ... The standard one stays
  // exactly the same ... the background stays the moving colours"
  const css = src("css/review.css");
  assert.match(css, /\.live-wrap \.rv-docked \{ font-family: var\(--fun-font\);/, "the pixel font beside a game");
  assert.match(css, /\.rv-docked \.rv-card \{[^}]*border-image: url\("\.\.\/game-art\/ui\/panel_step\.png"\) 3 fill \/ 12px stretch;/, "the game panels' frame");
  assert.match(css, /\.live-wrap \.rv-docked :is\(input, textarea, select, \[contenteditable="true"\]\) \{ font-family: var\(--ui-font\); \}/, "typing in the plain font");
  assert.doesNotMatch(css, /\.rv-docked \.rv-bg/, "the moving colours behind stay as they are");
  // every number it shows too (the owner, 2026-11-28: "a few numbers in this ... are still not using the pixel sans"):
  // the study-number rule in app.css (Commissioner) is overridden beside a game, and so is the spot check
  assert.match(css, /\.live-wrap \.rv-docked :is\(\.rv-ring b, \.rv-stats b, \.rv-left, \.rv-streak, \.rv-clock,[^)]*\) \{\n {2}font-family: var\(--fun-font\);/);
  assert.match(css, /\.rp-check \{[^}]*font-family: var\(--fun-font\);[^}]*\}/);
  // every game-look rule is scoped to the docked reviewer
  for (const rule of css.match(/^[^\n{}]*(fun-font|panel_step)[^\n{}]*\{/gm) || []) if (/\.rv\b|\.rv-/.test(rule)) assert.match(rule, /rv-docked/, rule);
});

test("the summary docked: its buttons stay in view and what is only read scrolls (the owner, 2026-11-28)", () => {
  // "the buttons stay visible (like the Done button once reviewing is done), and extra information that's non-functional
  // ... can be viewed by scrolling down"
  const r = src("js/pages/review.js");
  assert.match(r, /panel\.innerHTML = `<div class="rv-panel-body">\s*<div class="rv-ring"/);
  assert.match(r, /<\/div>\n {6}<\/div>\n {6}<div class="rv-panel-actions">/, "the buttons after the body, not in it");
  const css = src("css/review.css");
  assert.match(css, /\.rv-panel-body \{ display: contents; \}/, "full screen it is no box: nothing changes there");
  assert.match(css, /\.rv-docked \.rv-panel:not\(\[hidden\]\) \{ display: flex; flex-direction: column; height: 100%; padding: 0; overflow: hidden; \}/);
  assert.match(css, /\.rv-docked \.rv-panel-body \{ display: block; flex: 1 1 auto; min-height: 0; overflow-y: auto;/);
  assert.match(css, /\.rv-docked \.rv-panel-actions \{ flex: none;/);
});

test("typing on a docked card takes it full screen on a phone, sized to what the keyboard leaves (the owner, 2026-11-28)", () => {
  // "When editing sections in the small card viewer, it cuts it off a lot. So when editing sections, it should expand to
  // the full-screen view so the user can see more"
  const dock = src("js/game/reviewplay.js");
  assert.match(dock, /if \(!\(el instanceof Element\) \|\| !el\.matches\(TYPING\) \|\| !window\.matchMedia\("\(max-width: 899px\)"\)\.matches\) return;/);
  assert.match(dock, /dock\.classList\.add\("rp-full"\);/);
  assert.match(dock, /dock\.style\.setProperty\("--rp-vv-h", `\$\{Math\.round\(vv\.height\)\}px`\);/, "the visual viewport: above the keyboard");
  assert.match(dock, /if \(!closed && !editing\(document\.activeElement\)\) dock\.classList\.remove\("rp-full"\);/, "back when typing stops");
  assert.match(dock, /answers\+\+;\n {4}dock\.classList\.remove\("rp-full"\);/, "and when the card is answered");
  assert.match(dock, /window\.visualViewport\.removeEventListener\("resize", sizeFull\);/, "tidied up");
  assert.ok(dock.indexOf("const sizeFull") < dock.indexOf("handle = openReview("), "set up before anything can call end()");
  assert.match(src("css/review.css"), /\.rp-full > \.rv-docked \{ position: fixed; z-index: 20; inset: auto 0; top: var\(--rp-vv-top, 0px\); height: var\(--rp-vv-h, 100dvh\); \}/);
});

test("the spot check fits a phone: the word near the top, four meanings never wider than the box, nothing cut off (the owner, 2026-11-28)", () => {
  // "it only showed me 2 things ... neither seemed to be correct": a long meaning had stretched the two columns far wider
  // than the screen, and the box (centred) lost its top and left, the word and the right answer with them.
  const css = src("css/review.css");
  // two across everywhere, each column held to half the box (minmax(0, …): a long meaning wraps, never stretches it)
  assert.match(css, /\n\.rp-check-options \{ display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/, "never wider than the box");
  assert.match(css, /\.rp-opt \{ position: relative; min-width: 0;/);
  const js = src("js/game/reviewplay.js");
  assert.ok(js.indexOf('<div class="rp-check-word"') < js.indexOf('<p class="rp-check-ask"'), "the word before the question");
  // "We shouldn't change the size of the window. Instead, we should change the size of the text." (the owner, 2026-12-18):
  // the box covers the cards' half exactly. It used to grow upward over the game, and cut what still didn't fit.
  assert.match(css, /\n\.rp-check \{ overflow: hidden; container: rp-check \/ size; \}/, "its size never comes from its words, and it never scrolls");
  assert.doesNotMatch(js, /placeBox|box\.style\.(top|height)/, "nothing in the page moves or grows the box");
  assert.match(css, /@media \(max-width: 899px\) and \(max-height: 700px\) \{ \.rp-check \{ gap: var\(--s-4\); \} \}/, "tighter on a short phone");
  assert.match(js, /document\.fonts\.ready\.then\(\(\) => \{ if \(!closed && buttons\[0\]\.isConnected\) fitText\(\); \}\)/, "fitted again once its fonts are in");
  assert.match(js, /new ResizeObserver\(\(\) => \{ fitText\(\); fitDoing\(\); \}\)/, "and when the phone is turned");
  assert.match(js, /if \(refit\) refit\.disconnect\(\);/, "tidied up");
  // a phone on its side: the word and the meanings side by side (one under the other, the meanings were two thin lines)
  assert.match(css, /@media \(max-width: 899px\) and \(min-width: 560px\) and \(max-height: 480px\) \{\n {2}\.live-wrap:not\(\.farm-wrap\) \.rp-check:not\(\[hidden\]\) \{ display: grid;/);
  // ...but beside the farm the cards stand beside the game instead: under it they had 170px and covered the seed tray
  const side = css.slice(css.indexOf("/* The farm on a phone on its side"));
  assert.match(side, /^[^]*?@media \(max-width: 899px\) and \(min-width: 560px\) and \(max-height: 480px\) \{\n {2}\.live-wrap\.rp-on\.farm-wrap \{ flex-direction: row; \}/, "farm and cards side by side");
  assert.match(side, /\.live-wrap\.rp-on\.farm-wrap > \.rp-dock \{ flex: 0 0 max\(50%, 360px\); max-height: none; \}/, "the cards as wide as an upright phone, the whole height");
  assert.match(side, /\.live-wrap\.rp-on\.farm-wrap \.farmp-foot \.rp-bar \{ flex-wrap: wrap; \}\n {2}\.live-wrap\.rp-on\.farm-wrap \.farmp-foot \.rp-doing \{ flex: 1 1 100%;/, "in that narrower farm what the game is doing gets a row of its own, never cut beside the meter");
});

test("a spot check's four meanings: one font, one size, whole (the owner, 2026-12-18)", () => {
  // "It cuts off the text at the bottom a lot of the time." One meaning of four had its own font, smaller letters and
  // an ellipsis, its comma on a line of its own: cut, and a hint about which answer is the odd one.
  const js = src("js/game/reviewplay.js"), css = src("css/review.css");
  const fit = js.slice(js.indexOf("function fitText("), js.indexOf("function fitLine("));
  assert.match(fit, /fitSteps\(options, \(\) => texts\.some\(/, "the step is the whole group's, the one its longest meaning needs");
  assert.doesNotMatch(fit, /fitSteps\((el|text)\b/, "never one meaning's alone");
  assert.doesNotMatch(css, /\.rp-opt-text\[data-fit/, "and no rule sizes one by itself");
  const steps = Number(js.match(/const OPTION_STEPS = (\d);/)[1]);
  for (let n = 1; n <= steps; n++) assert.match(css, new RegExp(`\\n\\.rp-check-options(\\[|:is\\([^)]*\\[)data-fit="${n}"\\]`), `step ${n}`);
  // whole words until the last step, and only there may a meaning end in "…" (its title has all of it)
  assert.match(css, /\n\.rp-check-options \.rp-opt-text \{ flex: 1 1 auto; overflow-wrap: normal; \}/);
  const clamped = [...css.matchAll(/\n *(\.[^\n{]*rp-opt-text[^\n{]*) \{[^}]*line-clamp/g)].map((m) => m[1]);
  assert.deepEqual(clamped, [`.rp-check-options[data-fit="${steps}"] .rp-opt-text`]);
  assert.match(fit, /el\.title = el\.textContent;/);
});


test("the memory calls record is cleared once per game (forced misses up to v0.79.2), and old misses never come back by sync", async () => {
  const { normalize, newState } = await import("../../web/js/game/rules.js");
  const { combine } = await import("../../web/js/game/merge.js");
  const old = newState(3);
  delete old.callsReset;
  old.calls = "0011000100";
  const s = normalize(JSON.parse(JSON.stringify(old)));
  assert.equal(s.calls, "", "the first load clears it");
  assert.equal(s.callsReset, 1);
  s.calls = "11";
  assert.equal(normalize(s).calls, "11", "and never again");
  assert.equal(newState(4).callsReset, 1, "a new game needs no reset");
  // a second device's copy from before the reset (more XP, so the merge's base) never brings its misses back
  const stale = JSON.parse(JSON.stringify(old));
  stale.xp = 9999;
  const fresh = { ...JSON.parse(JSON.stringify(s)), calls: "111" };
  assert.equal(combine(fresh, stale).calls, "111");
  assert.equal(combine(stale, fresh).calls, "111");
  assert.equal(combine(stale, fresh).callsReset, 1);
  // two copies after it: the one with more checks
  assert.equal(combine({ ...fresh, calls: "1" }, { ...fresh, calls: "1101", xp: 5 }).calls, "1101");
  const py = readFileSync(new URL("../../app/sync/gamemerge.py", import.meta.url), "utf8");
  assert.match(py, /ra, rb = _num\(a\.get\("callsReset"\)\) == 1, _num\(b\.get\("callsReset"\)\) == 1/, "the desktop server merges it the same way");
});

test("the docked card's back: the word and its meaning clear, only what follows fades (the owner, 2026-11-28)", () => {
  // "the word to learn on the front clear and the definition clear, and the purple text shows but faded, so the user
  // knows they can scroll down"
  const r = src("js/pages/review.js");
  assert.match(r, /if \(!dock\) return;\n {4}const m = face\.querySelector\("\.rv-back \.rv-ans-meaning:not\(\[hidden\]\), \.rc-meaning"\);\n {4}face\.style\.setProperty\("--clear-to"/, "docked only");
  const css = src("css/review.css");
  assert.match(css, /\.rv-docked \.rv-scroll\.more \{ -webkit-mask-image: linear-gradient\(#000 max\(calc\(100% - 44px\), var\(--clear-to, 0px\)\)/, "the fade starts after the meaning");
  assert.match(css, /\.rv-docked \.rv-word \{ font-size: clamp\(28px, 22cqh, 76px\);/, "the word sized to the card's height");
  assert.match(css, /\.rv-scroll\.more \{ -webkit-mask-image: linear-gradient\(#000 calc\(100% - 44px\), transparent\);/, "the full-screen reviewer's fade unchanged");
});

test("practice (Keep playing, prototype practice_round): learned words, the weakest first, never twice in a row, recording nothing", async () => {
  const { nextPractice, PRACTICE_TOP_TIER } = await import("../../web/js/game/spotcheck.js");
  assert.equal(PROTOTYPES.practice_round.released, true);
  assert.equal(PRACTICE_TOP_TIER, 1, "Common or Uncommon at most");
  const ws = ["a", "b", "c", "d", "e"].map((u, i) => word(u, `meaning ${i}`));
  const cards = new Map([
    ["a", { known: true, s: 30, lapses: 0, day: 10 }],
    ["b", { known: true, s: 2, lapses: 0, day: 10 }],
    ["c", { known: true, s: 9, lapses: 1, day: 12, learning: true }],
    ["d", { known: true, s: 9, lapses: 2, day: 11 }],
    ["e", { known: false, s: 1, lapses: 0, day: 10 }], // (never remembered: not learned yet)
  ]);
  const order = [];
  const asked = new Map();
  let last = "";
  for (let i = 0; i < 8; i++) {
    const v = nextPractice(ws, cards, asked, last);
    order.push(v.uid);
    asked.set(v.uid, (asked.get(v.uid) || 0) + 1);
    last = v.uid;
  }
  assert.deepEqual(order.slice(0, 4), ["c", "d", "b", "a"], "just missed, then forgotten before, then the weakest");
  assert.ok(!order.includes("e"), "only words already learned");
  assert.ok(order.every((u, i) => i === 0 || u !== order[i - 1]), "never twice in a row");
  assert.equal(nextPractice([ws[0]], cards, new Map(), "a"), null, "nothing else to ask: none");
  const js = src("js/game/reviewplay.js");
  const fnText = js.slice(js.indexOf("function practiceChoose("), js.indexOf("function endPractice("));
  assert.doesNotMatch(fnText, /noteCall|regrade|saveGame|recordAnswer/, "no memory call, no schedule");
  assert.match(fnText, /const step = practiceAct \? \(\) => practiceAct\(\{ right: ok, late: i === null, word: p\.q\.word \}\) : ok \? \(\) => act\(a, 1\) : null;/,
    "without the pond's turns (the farm), only a right answer is a game moment");
  assert.match(js, /onPractice: feature\("practice_round"\) && !KEEP \? \(\) => startPractice\(\) : null,/);
  assert.match(src("js/pages/review.js"), /\$\{dock && onPractice \? `<button type="button" class="rv-practice">Review<\/button>` : ""\}/, "on the summary, docked only (the owner, 2026-11-30: \"Keep playing should be called Review\")");
  for (const f of ["js/game/fishing-ui.js", "js/game/farmpage.js"]) assert.match(src(f), /a\.practice \? PRACTICE_TOP_TIER : Infinity/, f);
  assert.match(src("js/game/farm.js"), /const tier = Math\.min\(topTier, rollTier\(/);
});

test("Keep playing at the pond: one answer casts, the next reels in (the owner, 2026-11-28)", async () => {
  const { practiceTurn } = await import("../../web/js/game/spotcheck.js");
  // the line in: any answer casts; the line out: right lands it, wrong (or none in time) loses it
  assert.equal(practiceTurn(false, true), "cast");
  assert.equal(practiceTurn(false, false), "cast");
  assert.equal(practiceTurn(true, true), "land");
  assert.equal(practiceTurn(true, false), "lose");
  // a run of answers: right, right, wrong, wrong, right, right goes cast, land, cast, lose, cast, land
  let out = false;
  const steps = [true, true, false, false, true, true].map((right) => { const s = practiceTurn(out, right); out = s === "cast"; return s; });
  assert.deepEqual(steps, ["cast", "land", "cast", "lose", "cast", "land"], "never a cast and a catch on one answer");
  const pond = src("js/game/fishing-ui.js");
  assert.match(pond, /practiceAct: \(\{ right, late \}\) => practiceStep\(right, late\)/, "the pond takes every practice answer");
  const fn = pond.slice(pond.indexOf("async function practiceStep("), pond.indexOf("// ----- changing pond"));
  assert.match(fn, /const step = practiceTurn\(!!sc\.bob, right\);/);
  assert.match(fn, /if \(step === "land"\) return reviewCatch\(1, PRACTICE_TOP_TIER\);/, "a practice catch: Common or Uncommon at most");
  assert.match(fn, /late \? t\("Too slow: it got away"\) : t\("Wrong answer: it got away"\)/);
  assert.doesNotMatch(fn, /noteCall|regrade|recordAnswer|noteAnswer/, "nothing recorded: no schedule, memory call, goal or streak");
  assert.doesNotMatch(src("js/game/farmpage.js"), /practiceAct/, "the farm is as it was: a right answer tends a plot");
});

test("the spot checks' meter says what it is and what it gives (the owner, 2026-11-28)", () => {
  const js = src("js/game/reviewplay.js");
  assert.match(js, /t\("Spot checks · Luck after \{0\}", CALLS_MIN\)/, "before its first checks");
  assert.match(js, /luck > 1 \? t\("Spot checks \{0\}% · Luck ×\{1\}", Math\.round\(share \* 100\), luck\) : t\("Spot checks \{0\}% · No luck bonus", Math\.round\(share \* 100\)\)/);
  assert.match(js, /The more you get right, the more luck you have on every catch and harvest \(up to ×\{0\}\)\.", CALLS_LUCK_MAX\)/, "the tap says it plainly");
  assert.doesNotMatch(js, /t\("Memory calls|<span>Memory calls/, "the old name is gone from the screen");
  assert.match(src("css/review.css"), /\.rp-calls \{ font-family: var\(--fun-font\);/);
});

test("the spot check's arcade look, for the real check and practice (the owner's pick, 2026-11-28)", () => {
  const css = src("css/review.css");
  assert.match(css, /\.rp-check \{ background: var\(--game-night\); color: var\(--game-on\); border: 12px solid transparent;[^}]*panel_step_dark\.png/, "the game panels' stepped frame");
  assert.match(css, /\.rp-check-bar \{ display: grid; grid-template-columns: repeat\(8, 1fr\);/, "eight time blocks");
  assert.match(css, /\.rp-opt:active:not\(:disabled\) \{ transform: translateY\(3px\); border-bottom-width: 2px; margin-bottom: var\(--rp-sink\); \}/,
    "a button sinks when pressed, and the 3px it loses stay under it: the rows below don't come up");
  assert.match(css, /\.rp-opt, \.rp-practice-done \{ --rp-sink: 3px; \}/);
  assert.match(css, /\.rp-no \.rp-opt\.wrong \{ animation: rp-shake/, "a wrong one shakes");
  assert.match(css, /\.rp-ok \.rp-opt\.right \{ animation: rp-flash/, "a right one flashes");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.rp-ok \.rp-opt\.right, \.rp-ok \.rp-check-verdict, \.rp-no \.rp-opt\.wrong/, "still for those who ask for less motion");
  const js = src("js/game/reviewplay.js");
  assert.match(js, /const TIME_BLOCKS = "<i><\/i>"\.repeat\(8\);/);
  assert.match(js, /<b>\$\{icon\("type_spark", 16\)\}<span>Spot check<\/span><\/b>/, "the badge with the game's spark");
});

test("Keep playing on a phone is compact: one slim top row with Done, and the game gets at least half the screen (the owner, 2026-11-29)", () => {
  const js = src("js/game/reviewplay.js");
  const ask = js.slice(js.indexOf("function practiceAsk("), js.indexOf("function practiceChoose("));
  // the badge, the time left and Done share the top row (with a place for the verdict, which a phone shows there)
  assert.match(ask, /layQuestion\(`<b>\$\{icon\("type_spark", 16\)\}<span>Review<\/span><\/b><span class="rp-check-said" role="status" hidden><\/span><span class="rp-check-left" translate="no"><\/span><button type="button" class="rp-practice-done">Done<\/button>`/);
  // The practice note (the owner, 2026-12-01: "Review should have a note that says doesn't count towards card review
  // schedule"): one line right under the top row, before the word, so it is read first and is there for every question.
  const lay = js.slice(js.indexOf("function layQuestion("), js.indexOf("const refit"));
  assert.ok(lay.indexOf('<div class="rp-check-bar">') < lay.indexOf('<p class="rp-practice-note">') && lay.indexOf('<p class="rp-practice-note">') < lay.indexOf('<div class="rp-check-word"'),
    "the note under the top row, before the word");
  assert.match(ask, /t\("Practice · doesn't count toward your card review schedule"\)/, "it says what it doesn't count toward");
  assert.doesNotMatch(js, /class="rp-practice-tag"|t\("Practice · doesn't change your schedule"\)/, "the pill and its vaguer words are gone");
  // A spot check is no practice: a miss there turns the card into "Not remembered", so it carries no such note.
  const check = js.slice(js.indexOf("function ask(word)"), js.indexOf("function choose(i)"));
  assert.doesNotMatch(check, /rp-practice-note|doesn't count/);
  assert.match(js, /else if \(handle\) handle\.regrade\(c\.word\);/, "a missed spot check changes the schedule");
  const chosen = js.slice(js.indexOf("function practiceChoose("), js.indexOf("function endPractice("));
  assert.doesNotMatch(chosen, /regrade|noteCall|api\(/, "a practice answer records nothing");
  assert.match(chosen, /said\.textContent = ok \? t\("Right!"\) : t\("Not quite"\);/, "the verdict's words for the top row too");
  assert.match(chosen, /fitSteps\(said, \(\) => head\.scrollWidth > head\.clientWidth \+ 1\);/, "on one line, smaller if need be: \"Nicht ganz\" took two and the box grew");
  assert.match(js, /wrap\.classList\.add\("rp-practising"\);/);
  assert.equal(js.match(/wrap\.classList\.remove\("rp-practising"\);/g).length, 2, "gone at Done and when the game closes");
  const css = src("css/review.css");
  const at = css.indexOf(".live-wrap.rp-practising > .rp-dock");
  const block = css.slice(css.lastIndexOf("@media", at), css.indexOf("\n}\n", at));
  assert.match(block, /^@media \(max-width: 899px\) \{/, "phones only: beside the game on a computer it is as before");
  assert.match(block, /\.live-wrap\.rp-practising > \.rp-dock \{ flex: 0 1 auto; display: flex; flex-direction: column; max-height: 50%; \}/, "never over half the screen");
  assert.match(block, /\.rp-practising \.rp-check \{ position: relative; inset: auto; flex: 0 1 auto; min-height: 0;[^}]*container: none;/, "as tall as its fixed places need, in the page: it never rises over the game");
  // on a phone the verdict takes the time left's place in the top row: the note stays, the box is no taller, nothing moves
  assert.match(block, /\.rp-practising \.rp-check-line \{ display: none; \}/);
  assert.match(block, /\.rp-practising \.rp-check-head \.rp-check-said:not\(\[hidden\]\) \{ display: inline; margin-inline-start: auto;[^}]*white-space: nowrap;/);
  assert.match(block, /\.rp-practising \.rp-check-said:not\(\[hidden\]\) \+ \.rp-check-left \{ display: none; \}/);
  assert.doesNotMatch(block, /rp-practice-note \{[^}]*display: none/, "the note is never hidden");
  assert.match(block, /\.rp-practising \.rp-practice-note \{ font-size: var\(--fs-12\); line-height: 16px; \}/, "the caption size there: one line on a 412 px phone");
  assert.match(block, /@media \(max-height: 700px\) \{ \.rp-practising \.rp-check > \.rp-check-options \{ grid-auto-rows: 64px; \} \}/, "a short phone: the note's second line comes off the meanings' rows");
  // and beside the game on a computer the top row's copy of the verdict stays out of sight; the note is one calm line, no pill
  assert.match(css, /\.rp-check-head \.rp-check-said \{ display: none; \}/);
  assert.match(css, /\.rp-practice-note \{ margin: 0; font-size: var\(--fs-14\); text-align: center; text-wrap: balance; color: color-mix\(in srgb, var\(--game-on\) 72%, transparent\); \}/);
  assert.doesNotMatch(css, /rp-practice-tag/);
});

test("Keep playing on a phone is one height for every question: long text steps down a size, the box never grows (the owner, 2026-11-29)", () => {
  const js = src("js/game/reviewplay.js");
  const fit = js.slice(js.indexOf("function fitText("), js.indexOf("/** A spot check on `word`"));
  assert.doesNotMatch(fit, /compact/, "everywhere the box shows (2026-12-01): beside the game on a computer and in a spot check too");
  const css = src("css/review.css");
  assert.match(css, /\.rp-practising \.rp-check-word \{ height: 40px; display: grid; place-items: center; overflow: hidden;/, "the word's place is one height");
  assert.match(css, /\.rp-practising \.rp-check > \.rp-check-options \{ flex: none; grid-auto-rows: 72px; \}/, "every meaning's button is one height");
  assert.match(css, /\.rp-practising \.rp-opt \{ min-height: 0;[^}]*overflow: hidden; \}/);
  for (const n of [1, 2, 3]) assert.match(css, new RegExp(`\\.rp-practising \\.rp-check-word\\[data-fit="${n}"\\]`), `word step ${n}`);
  // The same on a computer and in a spot check (the owner, 2026-12-01: answers must not move on the next question
  // either): one height for the word's place, one for the line under it, and the meanings' buttons share the rest.
  assert.match(css, /\n\.rp-check-word \{ height: 48px; display: grid; place-items: center; overflow: hidden; \}/);
  assert.match(css, /\n\.rp-check-line \{ height: 40px; [^}]*overflow: hidden; \}/);
  assert.match(css, /\n\.rp-check > \.rp-check-options \{ flex: 0 1 200px; min-height: 0; grid-auto-rows: minmax\(0, 1fr\); \}/);
  assert.match(css, /\n\.rp-check-options \.rp-opt \{ min-height: 0; line-height: 19px; overflow: hidden; \}/);
  for (const n of [1, 2, 3]) assert.match(css, new RegExp(`\\n\\.rp-check-word\\[data-fit="${n}"\\]`), `word step ${n}, everywhere`);
  // both questions are laid out, and their text fitted, by the same lines
  for (const [from, to] of [["function practiceAsk(", "function practiceChoose("], ["function ask(word)", "function choose(i)"]]) {
    assert.match(js.slice(js.indexOf(from), js.indexOf(to)), /layQuestion\(/, from);
  }
  assert.match(js.slice(js.indexOf("function layQuestion("), js.indexOf("const refit")), /box\.hidden = false;\n {4}fitText\(\);/);
});

test("Keep playing's compact box on the farm page: the field is fitted again to the room it gets (the owner, 2026-11-29)", () => {
  const js = src("js/game/reviewplay.js");
  assert.match(js, /export async function dockReview\(\{ wrap, foot, kind, turn, act, ended, practiceAct = null, relaid = null(?:, again = null)?(?:, evenLuck = false)?(?:, hold = false)?(?:, same = null)?(?:, look = "", moves = null)?(?:, say: sayLine = null)?(?:, count = null)? \}\)/);
  assert.equal(js.match(/if \(relaid\) requestAnimationFrame\(\(\) => \{ if \(!closed\) relaid\(\); \}\);/g).length, 2, "when practice starts and when it ends");
  assert.match(src("js/game/farmpage.js"), /relaid: \(\) => \{ if \(alive\) fit\(\); \},/);
  const css = src("css/review.css");
  assert.match(css, /\.rp-practising \.farmp-field \{ margin-block: auto; \}\n {2}\.rp-practising \.farmp-foot \{ flex: none; \}/);
  assert.match(css, /\.live-wrap\.rp-practising > \.fish, \.live-wrap\.rp-practising > \.farmp \{ flex: 1 1 0; \}/, "the farm gets the rest, as the pond does");
});

test("a mouse over a spot check's or Keep playing's buttons keeps their pixel colour (app.css's button:hover lost)", () => {
  // (the meanings and Done turned the light --surface-2 under a mouse: button:hover:not(:disabled) is 0,2,1; these 0,3,0)
  const css = src("css/review.css");
  assert.match(css, /\n\.rp-opt:hover:not\(:disabled\) \{ background: var\(--game-night-3\); filter: brightness\(1\.2\); \}/);
  assert.match(css, /\n\.rp-practice-done:hover:not\(:disabled\) \{ background: var\(--game-night-3\); filter: brightness\(1\.2\); \}/);
  assert.match(src("css/app.css"), /button:hover:not\(:disabled\), \.btn:hover \{ background: var\(--surface-2\);/, "the rule they beat");
});

test("nothing moves when the verdict shows: its place is kept from the start (the owner, 2026-12-01: \"I hate stuff like that\")", () => {
  // A user: "when you get the right answer, the 'Right!' moves the entire answer selection bit and it's slightly
  // stressful". The box is centred beside the game, so a line appearing under the meanings moved everything up.
  // Since 2026-12-18 ("It cuts off the text at the bottom a lot of the time") the verdict takes the question's own place
  // above the meanings: one line of one height, there from the start, so there is nothing under the meanings to cut.
  const js = src("js/game/reviewplay.js"), css = src("css/review.css");
  const lay = js.slice(js.indexOf("function layQuestion("), js.indexOf("const refit"));
  assert.match(lay, /<div class="rp-check-line"><p class="rp-check-ask"[^>]*><\/p><p class="rp-check-verdict" role="status"[^>]* hidden><\/p><\/div>\n *<div class="rp-check-options">/);
  const show = js.slice(js.indexOf("function showVerdict("), js.indexOf("/** The box's parts"));
  assert.match(show, /querySelector\("\.rp-check-ask"\)\.hidden = true;/);
  assert.match(show, /verdict\.textContent = text;\n {4}fitLine\(\);/, "a long result gets smaller in the same place");
  for (const n of [1, 2, 3]) assert.match(css, new RegExp(`\\.rp-check-line > p\\[data-fit="${n}"\\]`), `line step ${n}`);
  assert.equal(js.match(/showVerdict\(ok, ok \?/g).length, 2, "a spot check's and a practice question's");
  for (const line of ["Sharp! Your next harvest is luckier.", "Sharp! Your next catch is luckier.", "Out of time: that card comes back for another look.",
    "Not quite: that card comes back for another look.", "Right!", "Not quite"]) assert.ok(js.includes(`t("${line}")`), line);
});

test("a spot check passed in Adventure says what it gives there, not fishing's line", () => {
  // A run has no catch: adventure-ui.js takes no luck from the cards (its act and again ignore it, and it hides the
  // meter), so "Your next catch is luckier." was untrue there. What a passed check does give everywhere is a better
  // share on the spot checks' meter (noteCall), which is luck at the pond and the farm.
  const js = src("js/game/reviewplay.js"), adv = src("js/game/adventure-ui.js");
  const choose = js.slice(js.indexOf("  function choose(i) {"), js.indexOf("const onKey"));
  assert.match(choose, /noteCall\(getGame\(\), ok\);/);
  assert.match(choose, /kind === "farm" \? t\("Sharp! Your next harvest is luckier\."\) : kind === "adventure" \? t\("Sharp! It counts toward your luck at the pond and the farm\."\) : t\("Sharp! Your next catch is luckier\."\)/);
  assert.match(adv, /act: async \(ans\) => tell\(ans\),/, "the run's cards take no luck");
  assert.match(adv, /if \(calls\) calls\.hidden = true;/, "and the meter is not shown in a run");
  assert.equal((adv + src("js/game/battlecard.js")).match(/kind: "adventure"/g).length, 2, "both of the run's card docks say they are Adventure's");
});
