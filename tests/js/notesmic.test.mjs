// Voice typing in the notes boxes (prototype notes_mic, the owner, 2026-12-25): where spoken words go (notestyping.js), and
// one microphone at a time (micturn.js). The boxes themselves are tried in a real browser with a stand-in recogniser:
// python tools/design/notes_mic.py.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { placeIn, putIn, putLate } from "../../web/js/notestyping.js";
import { otherSound, settleVoiceTyping, takeMic, voiceTyping, writingUntil } from "../../web/js/micturn.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const src = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("words go at the end, with a space only where one is needed", () => {
  assert.equal(putIn(placeIn(""), "a duck").value, "a duck");
  assert.equal(putIn(placeIn("a duck"), "on a pot").value, "a duck on a pot");
  assert.equal(putIn(placeIn("a duck "), "on a pot").value, "a duck on a pot");
  assert.equal(putIn(placeIn("line one\n"), "line two").value, "line one\nline two");
  assert.equal(putIn(placeIn("a duck ("), "big").value, "a duck (big");
  assert.equal(putIn(placeIn("a duck"), ", then").value, "a duck, then");
  assert.equal(putIn(placeIn("كتاب"), "جديد").value, "كتاب جديد");
});

test("scripts without spaces get none, and one beside another script does", () => {
  assert.equal(putIn(placeIn("猫が"), "好き").value, "猫が好き");
  assert.equal(putIn(placeIn("แมว"), "ดำ").value, "แมวดำ");
  assert.equal(putIn(placeIn("means"), "猫").value, "means 猫");
});

test("at the cursor: the text on both sides stays, and the caret ends after the words", () => {
  const at = placeIn("a duck a pot", 6);
  const got = putIn(at, "sitting on");
  assert.equal(got.value, "a duck sitting on a pot");
  assert.equal(got.value.slice(0, got.caret), "a duck sitting on");
  assert.equal(putIn(placeIn("end.", 3), "ing").value, "end ing.");
  // (growing words replace each other, never what was there)
  assert.equal(putIn(at, "sit").value, "a duck sit a pot");
  assert.equal(putIn(at, "").value, "a duck a pot");
});

test("spoken words keep their letters: no capitals are made up", () => {
  assert.equal(putIn(placeIn("MUR-DER"), "a murder at the lake").value, "MUR-DER a murder at the lake");
});

test("a full box: the spoken words are cut short, never what was there", () => {
  assert.equal(putIn(placeIn("abcde", 2), "xyz", 8).value, "ab x cde");
  assert.equal(putIn(placeIn("abcde"), "xyz", 5).value, "abcde");
});

test("words that arrive late are finished where they stand, or added at the end", () => {
  const at = placeIn("a duck");
  assert.equal(putLate("a duck on", at, "on", "on a pot"), "a duck on a pot");
  assert.equal(putLate("a duck", at, "", "on a pot"), "a duck on a pot");
  assert.equal(putLate("a duck on, I typed", at, "on", "on a pot"), "a duck on a pot, I typed");
  assert.equal(putLate("quite another text", at, "", "on a pot"), "quite another text on a pot", "nothing typed since is lost");
  assert.equal(putLate("quite another text", at, "on a", "on a pot"), "quite another text", "words taken out again stay out");
  assert.equal(putLate("a duck", at, "", ""), "a duck");
});

test("one microphone at a time", () => {
  const log = [];
  const sayIt = otherSound(() => log.push("say it stopped"));
  const recording = otherSound(() => log.push("recording stopped"));
  assert.deepEqual(log, [], "the other recorders never stop each other here");
  recording();
  const free = takeMic(() => log.push("typing stopped"));
  assert.deepEqual(log, ["say it stopped"]);
  sayIt();
  assert.ok(voiceTyping());
  otherSound();
  assert.deepEqual(log, ["say it stopped", "typing stopped"]);
  free();
  assert.ok(!voiceTyping());
  otherSound();
  assert.equal(log.length, 2, "nothing to stop any more");
  const first = takeMic(() => log.push("first box stopped"));
  const second = takeMic(() => log.push("second"));
  assert.equal(log.at(-1), "first box stopped", "a second notes box takes it from the first");
  first();
  assert.ok(voiceTyping(), "and the first letting go doesn't end the second");
  second();
});

test("Add words waits for the last words, but not for ever", async () => {
  await settleVoiceTyping();
  let done;
  writingUntil(new Promise((r) => { done = r; }));
  let settled = false;
  const wait = settleVoiceTyping().then(() => { settled = true; });
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(!settled);
  done();
  await wait;
  assert.ok(settled);
  writingUntil(new Promise(() => {}));
  await settleVoiceTyping(30);
});

test("released, one shared piece of code, and the phone gets it", () => {
  assert.equal(PROTOTYPES.notes_mic.released, true);
  assert.match(src("web/js/components/notesmic.js"), /if \(!feature\("notes_mic"\)\) return null;/);
  for (const p of ["web/js/pages/review.js", "web/js/components/wordeditor.js", "web/js/components/wordbuilder.js"]) {
    assert.match(src(p), /notesMic\(/, p);
    assert.doesNotMatch(src(p), /SpeechRecognition|liveListen/, `${p} has no recogniser of its own`);
  }
  for (const f of ["js/components/notesmic.js", "js/notestyping.js", "js/micturn.js"]) assert.ok(src("mobile/scripts/build-www.mjs").includes(`"${f}"`), f);
});

test("Escape or back ends the listening first, unless a popup lies over the box that listens; and it is spent on that", async () => {
  const { stopTyping, takeMic: take, voiceTyping: typing } = await import("../../web/js/micturn.js");
  const mic = {}, within = { contains: (x) => x === mic }, over = { contains: () => false }, log = [];
  assert.equal(stopTyping(), false, "nobody listens: the press is for something else");
  const free = take(() => log.push("stopped"), mic);
  assert.equal(stopTyping(over), false, "a popup over it closes first");
  assert.equal(typing(), true);
  assert.equal(stopTyping(within), true, "the popup it is in (Add words) waits its turn");
  assert.equal(stopTyping(), false, "the next press is for what is under it");
  assert.deepEqual(log, ["stopped"]);
  free();
  const pad = src("web/js/gamepad.js"), top = pad.slice(pad.indexOf("export function closeTopBox"), pad.indexOf("function back()"));
  assert.ok(top.indexOf("stopTyping(box)") > 0 && top.indexOf("stopTyping(box)") < top.indexOf("closeBox(box)"));
});
