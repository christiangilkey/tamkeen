// "Show translation" on the back of a review card (prototype show_translation; the owner, 2026-12-23: "underneath the
// sentences in the back of the cards, there should be a show translation button, a blue one, above add picture"):
// what the back shows under the sentence, the button's steps (web/js/review/showtranslation.js), and how it is wired in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { DefinerError } from "../../web/js/definer.js";
import { FAILED_LINE, HIDE_KEPT, OFFLINE_LINE, TRANSLATION_KEY, showTranslationOn, translationButton, translationPlace,
  translationProblem } from "../../web/js/review/showtranslation.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

const SENTENCE = "a ⟦medida⟧ que avanza la cronología y revela el futuro real";
const card = (more = {}) => ({ id: 7, text: "medida", meaning: "measurement; measure, gauge", sentence: SENTENCE, translation: "", ...more });
const KEPT = "⟦as⟧ the timeline moves on and shows the real future";

/** The place the button is drawn in, as far as the button needs it: what is written into it, and its parts. */
function host() {
  return {
    hidden: true, html: "", parts: {},
    set innerHTML(html) { this.html = html; this.parts = {}; },
    get innerHTML() { return this.html; },
    querySelector(q) { return this.html.includes(`class="${q.slice(1)}"`) ? this.parts[q] || (this.parts[q] = {}) : null; },
  };
}
/** The button on a stand-in for the card. `ask`: the AI; `more`: what else differs. */
function button(v, ask = async () => ({ translation: "made now" }), more = {}) {
  const at = host(), saved = [], gone = [], asked = [];
  let changes = 0;
  const b = translationButton(at, v, {
    t: (x) => x, esc: (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), icon: () => "<svg></svg>",
    ask: (prompt) => { asked.push(prompt); return ask(prompt); }, study: "Spanish", speaks: "English",
    save: (change) => { saved.push(change); Object.assign(v, change); }, onChange: () => { changes += 1; }, go: (href) => gone.push(href), ...more,
  });
  b.paint();
  return { b, at, saved, gone, asked, changes: () => changes, label: () => (at.html.match(/<span>([^<]*)<\/span>/) || [])[1] || "",
    note: () => (at.html.match(/<p class="rv-trans-note" role="status">([\s\S]*?)<\/p>/) || [])[1] || "" };
}

test("a hidden prototype, with the owner's words and the day", () => {
  const row = PROTOTYPES.show_translation;
  assert.equal(row.released, false);
  assert.equal(row.since, "2026-12-23");
  assert.match(row.name, /underneath the sentences in the back of the cards, there should be a show translation button, a blue one, above add picture/);
  assert.equal(showTranslationOn(), false, "off for everyone but the owner's devices");
});

test("switched off, the back is as it always was: a translation the card has shows at once, and there is no button", () => {
  assert.equal(translationPlace(card({ translation: KEPT }), { on: false }), "shown");
  assert.equal(translationPlace(card(), { on: false }), "none");
  assert.equal(translationPlace(card({ translation: KEPT })), "shown", "the real switch is off");
  assert.equal(translationPlace(card()), "none");
  const review = read("web/js/pages/review.js");
  // (no place for the button is drawn, so no button is made, and nothing else asks about it)
  assert.match(review, /<div class="rv-ans-trans" translate="no" hidden><\/div>\$\{showTranslationOn\(\) \? `\n\s+<div class="rv-trans-ask" hidden><\/div>` : ""\}\n\s+<div class="rv-pic" hidden><\/div>/);
  assert.match(review, /function translationAsk\(v\) \{\n\s+const host = face\.querySelector\("\.rv-trans-ask"\);\n\s+if \(!host\) return null;/);
  assert.match(review, /if \(!sentence && transAsk && transAsk\.place\(\) === "ask"\) \{ line\.hidden = true; line\.innerHTML = ""; return; \}/);
  assert.match(review, /if \(transAsk\) transAsk\.paint\(\);/);
  assert.match(review, /key === TRANSLATION_KEY && transAsk\) transAsk\.press\(\);/);
  assert.match(review, /function front\(v\) \{\n\s+if \(editing\) closeEditor\(true\);\n\s+putToolsAway\(\);\n\s+transAsk = null;/, "the last card's button never outlives it");
  assert.match(review, /if \(showTranslationOn\(\)\) \{\n\s+const key = document\.createElement\("span"\);/, "the list of keys is as it was, too");
});

test("a translation the card already has is hidden until the button is pressed, and nothing is asked for it", async () => {
  assert.equal(HIDE_KEPT, true, "the owner's pick, decision 1 A: \"Yes hide until you tap the button\"");
  const v = card({ translation: KEPT });
  assert.equal(translationPlace(v, { on: true }), "ask");
  const c = button(v);
  assert.equal(c.at.hidden, false);
  assert.equal(c.label(), "Show translation");
  assert.equal(c.b.place(), "ask");
  c.at.querySelector(".rv-trans-btn").onclick({ stopPropagation() {} });
  assert.equal(c.b.place(), "shown", "at once: it is on the card already");
  assert.equal(c.at.hidden, true, "the button goes: the translation stands in its place");
  assert.equal(c.at.html, "");
  assert.equal(c.asked.length, 0);
  assert.deepEqual(c.saved, []);
  assert.equal(c.changes(), 1, "the reviewer draws the translation");
  // The next time the card's back is drawn (it came round again): hidden again.
  assert.equal(button(v).b.place(), "ask");
});

test("it hides again on the next card, and when the same card comes back later", () => {
  const v = card({ translation: KEPT });
  // The same card three times round: shown by a tap each time, hidden again each time its back is drawn anew.
  for (let round = 0; round < 3; round++) {
    const c = button(v);
    assert.equal(c.b.place(), "ask", `round ${round + 1}: hidden`);
    c.b.press();
    assert.equal(c.b.place(), "shown");
  }
  assert.deepEqual(Object.keys(v).sort(), ["id", "meaning", "sentence", "text", "translation"], "nothing about \"shown\" is put on the card");
  // Another card after it starts hidden whatever was shown before.
  const first = button(v);
  first.b.press();
  assert.equal(button(card({ id: 8, translation: "another ⟦one⟧" })).b.place(), "ask");
  // A translation made by the AI this time is hidden too the next time the card comes back.
  const made = card();
  return (async () => {
    const c = button(made);
    await c.b.press();
    assert.equal(c.b.place(), "shown");
    assert.equal(made.translation, "made now");
    assert.equal(button(made).b.place(), "ask", "hidden again, and now a tap needs no AI");
    // In the reviewer: every back makes a new button (never one kept from the card before), and the front lets go of it.
    const review = read("web/js/pages/review.js");
    assert.equal(review.match(/transAsk = translationAsk\(v\);/g).length, 1, "made in one place only: back(v)");
    assert.match(review, /function back\(v\) \{[\s\S]*?transAsk = translationAsk\(v\);\n\s+drawAnswer\(v\);/);
    assert.match(review, /function front\(v\) \{\n\s+if \(editing\) closeEditor\(true\);\n\s+putToolsAway\(\);\n\s+transAsk = null;/);
    // Nothing remembers "shown" between cards or sessions: no storage, no field on the card, no module-level state.
    const code = read("web/js/review/showtranslation.js");
    assert.doesNotMatch(code, /localStorage|sessionStorage|indexedDB/);
    assert.doesNotMatch(code, /\bv\.(shown|revealed|translationShown)\b/);
    assert.match(code, /export function translationButton\([\s\S]*?\n {2}let shown = false, waiting = false, problem = null;/, "\"shown\" lives in one button, for one back");
  })();
});

test("left alone: the front of the card, the reading-check card, the Vocab page and course lists", () => {
  // Only the reviewer's back of a normal card knows the button.
  for (const file of ["web/js/review/deck.js", "web/js/review/readcheck.js", "web/js/review/readcheckview.js", "web/js/pages/vocab.js",
    "web/js/components/wordeditor.js", "web/js/components/wordtools.js", "web/js/components/coursepanel.js", "web/js/components/coursewords.js",
    "web/js/game/reviewplay.js", "web/js/review/reviewhere.js", "web/js/review/cardtools.js"]) {
    assert.doesNotMatch(read(file), /showtranslation|show_translation|HIDE_KEPT/, file);
  }
  // The front: its question is still the meaning and the translated sentence.
  assert.match(read("web/js/review/deck.js"), /export function prompt\(v\) \{[\s\S]*?const translation = cardTranslation\(clean\(v\.translation\)\);/);
  assert.match(read("web/js/pages/review.js"), /\$\{p\.sentence\.length \? `<div class="rv-sentence">/);
  // The reading check: its translation is the answer, shown on its own back as before.
  assert.match(read("web/js/review/readcheckview.js"), /tr\.textContent = stripMarks\(check\.translation \|\| ""\)\.trim\(\);/);
  // The games and "review here" open the same reviewer, so they get the same back, and nothing of their own to change.
  assert.match(read("web/js/game/reviewplay.js"), /openReview\(/);
  assert.match(read("web/js/review/reviewhere.js"), /openReview\(/);
});

test("the other answer to decision 1: a kept translation shows at once, and the button is only on cards with none", () => {
  assert.equal(translationPlace(card({ translation: KEPT }), { on: true, hideKept: false }), "shown");
  assert.equal(translationPlace(card(), { on: true, hideKept: false }), "ask");
  const c = button(card({ translation: KEPT }), undefined, { hideKept: false });
  assert.equal(c.at.hidden, true);
  assert.equal(c.at.html, "");
});

test("a card with no sentence has nothing to translate: no button", () => {
  assert.equal(translationPlace(card({ sentence: "" }), { on: true }), "none");
  assert.equal(translationPlace(card({ sentence: "⟦ ⟧" }), { on: true }), "none");
  assert.equal(translationPlace(card({ sentence: "", translation: KEPT }), { on: true }), "shown", "a translation alone shows as before");
  assert.equal(button(card({ sentence: "" })).at.hidden, true);
});

test("a card with no translation: the learner's AI is asked, it says Translating…, shows it and keeps it on the word", async () => {
  const v = card();
  let answer;
  const c = button(v, () => new Promise((done) => { answer = done; }));
  assert.equal(c.label(), "Show translation");
  const pressed = c.b.press();
  assert.equal(c.label(), "Translating…");
  assert.match(c.at.html, /<button type="button" class="rv-trans-btn" disabled aria-busy="true"/);
  assert.equal(c.b.waiting(), true, "the reviewer's countdown waits meanwhile");
  c.b.press();
  assert.equal(c.asked.length, 1, "a second press while it waits asks nothing more");
  const asked = c.asked[0];
  assert.match(asked.system, /from Spanish into English/, "into the learner's own language, whatever it is");
  assert.match(asked.user, /Sentence \(Spanish\): a medida que avanza la cronología y revela el futuro real/, "the whole sentence, without the card's marks");
  assert.match(asked.user, /The word being learned in it: medida \(meaning here: measurement; measure, gauge\)/);
  answer({ translation: " “as the timeline moves on and shows the real future” " });
  await pressed;
  assert.deepEqual(c.saved, [{ translation: "as the timeline moves on and shows the real future" }]);
  assert.equal(v.translation, "as the timeline moves on and shows the real future");
  assert.equal(c.b.waiting(), false);
  assert.equal(c.b.place(), "shown");
  assert.equal(c.at.hidden, true);
  // The next time this card comes: the kept one, with no asking.
  const again = button(v, async () => { throw new Error("never asked"); });
  await again.b.press();
  assert.equal(again.asked.length, 0);
  assert.equal(again.b.place(), "shown");
});

test("the learner's language is whatever they set, not always English", async () => {
  const c = button(card(), async () => ({ translation: "a medida que…" }), { study: "Arabic", speaks: "Spanish" });
  await c.b.press();
  assert.match(c.asked[0].system, /from Arabic into Spanish/);
  const review = read("web/js/pages/review.js");
  assert.match(review, /study: \(langInfo\(studyOf\(v\)\) \|\| \{\}\)\.name \|\| "the language being learned",\n\s+speaks: definerConfig\(\)\.language \|\| "English",/);
});

test("the card answered before the translation came: it is still kept on the word, and nothing is drawn on the next card", async () => {
  const v = card();
  let alive = true;
  const c = button(v, async () => { alive = false; return { translation: "came late" }; }, { alive: () => alive });
  const before = c.changes();
  await c.b.press();
  assert.deepEqual(c.saved, [{ translation: "came late" }]);
  assert.equal(c.changes(), before + 1, "only the Translating… step was drawn");
  assert.equal(c.label(), "Translating…", "left as it was: that card's back has gone");
});

test("the sentence changed while the AI wrote (the Sentence tool): the answer for the old one is dropped", async () => {
  const v = card();
  const c = button(v, async () => { v.sentence = "toma la ⟦medida⟧ de la mesa"; return { translation: "for the old sentence" }; });
  await c.b.press();
  assert.deepEqual(c.saved, []);
  assert.equal(v.translation, "");
  assert.equal(c.label(), "Show translation", "the button is back, for the new sentence");
});

test("nothing to translate with: a short line under the button says so, with the way to put it right; never silent", async () => {
  // No AI key: the app's own words for it, and the way to the key box in Settings.
  const none = button(card(), async () => { throw new DefinerError("NO_KEY"); });
  await none.b.press();
  assert.equal(none.at.hidden, false);
  assert.equal(none.label(), "Show translation", "the button stays, to be pressed again once it is put right");
  assert.match(none.note(), /^This needs your own AI key: add one in Settings → Word definitions\. <a class="rv-trans-go" href="#\/settings\?s=words&amp;show=key">Add a key<\/a>$/);
  assert.deepEqual(none.saved, []);
  none.at.querySelector(".rv-trans-go").onclick({ preventDefault() {} });
  assert.deepEqual(none.gone, ["#/settings?s=words&show=key"], "the reviewer is put away and Settings opens at the key");
  // AI switched off in Settings.
  const off = button(card(), async () => { throw new DefinerError("AI is turned off (Settings → Word definitions → No AI), so this isn't available."); });
  await off.b.press();
  assert.match(off.note(), /^This needs AI explanations, which are turned off: switch them on in Settings → Word definitions\. <a class="rv-trans-go" href="#\/settings\?s=words&amp;show=mode">Turn on AI<\/a>$/);
  // No internet: said at once, and the AI isn't asked.
  const offline = button(card(), async () => ({ translation: "x" }), { online: () => false });
  await offline.b.press();
  assert.equal(offline.note(), OFFLINE_LINE);
  assert.equal(offline.asked.length, 0);
  assert.equal(offline.b.waiting(), false);
  // The key refused, and anything else the AI says: its own plain message.
  assert.equal(translationProblem(new Error("Claude (Anthropic) rejected the API key. Check it in Settings.")).kind, "aikeyrefused");
  const broke = button(card(), async () => { throw new Error("The provider returned an unreadable response."); });
  await broke.b.press();
  assert.equal(broke.note(), "The provider returned an unreadable response.");
  const empty = button(card(), async () => ({}));
  await empty.b.press();
  assert.equal(empty.note(), "The AI didn't write a translation. Try again.");
  assert.equal(translationProblem(new Error("")).text, FAILED_LINE);
  // Put right, the same button works, and its line goes.
  let key = false;
  const later = button(card(), async () => { if (!key) throw new DefinerError("NO_KEY"); return { translation: "now it works" }; });
  await later.b.press();
  assert.ok(later.note());
  key = true;
  await later.b.press();
  assert.equal(later.b.place(), "shown");
  assert.deepEqual(later.saved, [{ translation: "now it works" }]);
});

test("no wording tells a student to use a free key", () => {
  const lines = ["NO_KEY", "AI is turned off (Settings → Word definitions → No AI), so this isn't available.", "Claude (Anthropic) rejected the API key.",
    "Gemini (Google) doesn't recognize that model name. Check it in Settings", ""].flatMap((m) => {
    const p = translationProblem(new Error(m));
    return [p.text, p.button];
  });
  for (const line of [...lines, OFFLINE_LINE, FAILED_LINE, PROTOTYPES.show_translation.name]) assert.doesNotMatch(line, /\bfree\b/i, line);
  // (and nothing written in the feature's own code, comments apart)
  const code = read("web/js/review/showtranslation.js").split("\n").filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).join("\n");
  assert.doesNotMatch(code, /\bfree\b/i);
});

test("wired in: under the sentence and above Add picture, the countdown waits, the key and the controller, all versions", () => {
  const review = read("web/js/pages/review.js");
  // Where it sits: after the sentence and its translation, before the picture ("Add picture") and Word / Sentence / Say it.
  const back = review.slice(review.indexOf('<div class="rv-answer">'), review.indexOf('<div class="rv-details">'));
  const order = ["rv-ans-sentence", "rv-ans-trans", "rv-trans-ask", "rv-pic", "rv-listen"].map((c) => back.indexOf(`class="${c}"`));
  assert.ok(order.every((at) => at > 0), "all five are on the back");
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  // Made before the answer is first drawn, so a kept translation never flashes up.
  assert.match(review, /transAsk = translationAsk\(v\);\n\s+drawAnswer\(v\);/);
  // Once shown it is the same line as ever: drawn by drawLit, so tapped to edit and its words held.
  assert.match(review, /onChange: \(\) => \{ drawLit\(v, "translation"\); more\(\); watchSide\(\); \},/);
  assert.match(review, /save: \(change\) => saveCard\(v, change\),/, "kept as an edit on the card is: it reaches the other devices");
  assert.match(review, /alive: \(\) => !closed && todo\[0\] === v && flipped && face\.contains\(host\),/);
  assert.match(review, /go: leaveFor,/);
  // Speed mode: waiting for the AI never costs the streak.
  assert.match(review, /listening: Boolean\(listen\) \|\| Boolean\(transAsk && transAsk\.waiting\(\)\),/);
  // Keys and the controller: T; in the walk because it is a button of the back, and in the card's menu.
  assert.equal(TRANSLATION_KEY, "t");
  assert.doesNotMatch(review, /key === "t"\)/, "T was free");
  assert.match(review, /transAsk\.place\(\) === "ask" \? \{ label: "Show translation", run: \(\) => transAsk\.press\(\) \} : null,/);
  // Its look: the app's own teal on its tint, as Word and Sentence; tokens only.
  const css = read("web/css/review.css");
  const rule = css.match(/\.rv-trans-btn \{([^}]*)\}/)[1];
  assert.match(rule, /background: var\(--teal-tint\); color: var\(--teal\);/);
  assert.match(css, /\.rv-listen button \{[^}]*background: var\(--teal-tint\); color: var\(--teal\);/, "the same two colours as Word and Sentence");
  for (const r of css.match(/\.rv-trans-[a-z]+[^{]*\{[^}]*\}/g)) assert.doesNotMatch(r, /#[0-9a-f]{3,8}\b|rgba?\(/i, r);
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/review",/, "the phone and web app take the whole review folder");
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/pages\/review\.js",/);
});
