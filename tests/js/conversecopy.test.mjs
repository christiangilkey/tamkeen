// Library → Conversation, Copy prompt (prototype "converse_copy"): the prompt a learner pastes into an AI chat
// they already use (web/js/converse.js pastePrompt and mockPastePrompt). It must stand on its own: the role,
// the situation and facts, the goals, the level, the complication and when it comes, the rules, and a debrief
// in the learner's language, all from the same data the conversation in the app uses.
import test from "node:test";
import assert from "node:assert/strict";

import { LEVELS, MOCK_FORMS, SCENARIOS, TWIST_GOAL, scenario } from "../../web/js/conversedata.js";
import { MOCK_IDS, languageName, mockLevel, mockPastePrompt, newMock, newTalk, pastePrompt } from "../../web/js/converse.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

/** A repeatable stand-in for chance. */
function dice(seed = 7) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

test("every conversation gives a whole prompt: role, situation, facts, goals, level, rules, debrief", () => {
  for (const s of SCENARIOS) {
    const p = pastePrompt(s.id, { lang: "es", explain: "German", rand: dice(3) });
    const talk = newTalk(s.id, { lang: "es", explain: "German", rand: dice(3) }); // (the same chances: the same choices)
    const level = LEVELS.find((l) => l.id === s.level);
    assert.ok(p.includes(`conversation in Spanish`), `${s.id}: the language`);
    assert.ok(p.includes(`WHO YOU ARE: ${talk.who}.`), `${s.id}: the role`);
    assert.ok(p.includes(s.you), `${s.id}: the situation`);
    for (const g of s.goals) assert.ok(p.includes(g), `${s.id}: goal "${g}"`);
    for (const f of talk.facts) assert.ok(p.includes(f), `${s.id}: fact "${f}"`);
    if (talk.question) assert.ok(p.includes(talk.question), `${s.id}: the question`);
    assert.ok(p.includes(`${level.name} (${level.scale}`), `${s.id}: the level on both scales`);
    assert.ok(!/\{[^{}]*\|[^{}]*\}/.test(p), `${s.id}: every {a|b} is chosen`);
    assert.ok(!/Mark effort low/.test(p), `${s.id}: the effort rule is said to the AI as a rule for this chat`);
    assert.match(p, /One turn at a time/);
    assert.match(p, /Only in Spanish\./);
    assert.match(p, /HINTS\. If I send only "\?"/);
    assert.match(p, /CORRECTIONS\./);
    assert.match(p, /give me a debrief, written in German/);
    assert.match(p, /Begin now: say your opening line, in the role, in Spanish, and nothing else\.$/);
  }
});

test("the complication is in the prompt, with when to bring it in, only where the conversation has one", () => {
  for (const s of SCENARIOS) {
    const p = pastePrompt(s.id, { lang: "fr", rand: dice() });
    const talk = newTalk(s.id, { lang: "fr", rand: dice() });
    if (talk.twistText) {
      assert.ok(p.includes(talk.twistText), `${s.id}: what goes wrong`);
      assert.match(p, /three messages and reached about half my goals, or after my fourth message/, `${s.id}: when, as twistDue decides it`);
      assert.ok(p.includes(`"${TWIST_GOAL}"`), `${s.id}: the goal it adds`);
      if (talk.twistYield) assert.ok(p.includes(talk.twistYield), `${s.id}: what may be agreed`);
    } else {
      assert.ok(!p.includes("THE COMPLICATION"), `${s.id}: none`);
    }
  }
});

test("each copy chooses its facts and question anew, as a new conversation does", () => {
  const seen = new Set();
  for (let seed = 1; seed < 40; seed++) seen.add(pastePrompt("hotel", { lang: "es", rand: dice(seed) }));
  assert.ok(seen.size > 3, "different runs, different facts");
  assert.equal(pastePrompt("opinion", { lang: "es", rand: dice(5) }), pastePrompt("opinion", { lang: "es", rand: dice(5) }));
});

test("the learner's own language is used for the help and the debrief; English when not given", () => {
  const p = pastePrompt("taxi", { lang: "ja", explain: "Portuguese" });
  assert.match(p, /one short sentence in Portuguese on why/);
  assert.match(p, /one short clue in Portuguese/);
  assert.match(p, /tell me in Portuguese/);
  assert.match(p, /written in Portuguese/);
  assert.match(pastePrompt("taxi", { lang: "ja" }), /written in English/);
});

test("Arabic: the dialect is named and described; full vowel marks at Starter and Level 1 only", () => {
  const lev = pastePrompt("hello", { lang: "ar", variety: "lev" });
  assert.ok(lev.includes(`in ${languageName("ar", "lev")}`));
  assert.match(lev, /Damascus and Beirut/);
  assert.match(lev, /full vowel marks/);
  assert.match(pastePrompt("clinic", { lang: "ar" }), /Modern Standard Arabic[\s\S]*full vowel marks/);
  assert.ok(!/full vowel marks\./.test(pastePrompt("flight", { lang: "ar" })), "not at Level 2");
});

test("an unknown conversation or interview gives no prompt", () => {
  assert.equal(pastePrompt("nope", { lang: "es" }), "");
  assert.equal(mockPastePrompt("9", { lang: "es" }), "");
});

test("the mock interview: every part in order, the role-play with its card and complication, test conditions", () => {
  for (const form of MOCK_IDS) {
    const p = mockPastePrompt(form, { lang: "es", explain: "Korean", rand: dice(11) });
    const talk = newMock(form, { lang: "es", explain: "Korean", rand: dice(11) });
    assert.ok(MOCK_FORMS.some((f) => f.id === form));
    let at = -1;
    talk.parts.forEach((part, i) => {
      const where = p.indexOf(`\n${i + 1}. `);
      assert.ok(where > at, `form ${form}: part ${i + 1} (${part.id}) comes in order`);
      at = where;
      if (part.kind === "roleplay") {
        assert.ok(p.includes(scenario(part.scene).you), "the role-play's situation, as on the card");
        assert.ok(p.includes(`You play: ${part.who}.`));
        for (const f of part.facts) assert.ok(p.includes(f));
        assert.ok(p.includes(part.twist), "its complication");
        assert.match(p, /second message in the role-play/);
      } else {
        assert.ok(p.includes(part.ask), `the ${part.id} part's question`);
      }
      if (part.judge) assert.ok(p.includes(part.judge), `what the ${part.id} part is judged on`);
    });
    assert.ok(!/\[\[|\{[^{}]*\|[^{}]*\}/.test(p), "every question is chosen");
    assert.match(p, /TEST CONDITIONS\. Until the interview is over: no corrections, no hints/);
    assert.match(p, /give me my result, written in Korean/);
    assert.match(p, /not an official rating/);
    assert.match(p, /entirely|speaking only Spanish/);
  }
});

test("the mock interview's level rule in the prompt is the app's own (mockLevel)", () => {
  for (const form of MOCK_IDS) {
    const p = mockPastePrompt(form, { lang: "es", rand: dice() });
    const talk = { ...newMock(form, { lang: "es", rand: dice() }), ended: true };
    const all = (checks, probes) => Object.fromEntries(talk.parts.filter((x) => x.group)
      .map((x) => [x.id, x.group === "check" ? checks : probes]));
    const level = (c, pr) => mockLevel(talk, all(c, pr)).level;
    assert.ok(p.includes(`Level checks not held: ${level("no", "yes")}.`), `form ${form}: checks not held`);
    assert.ok(p.includes(`Level checks partly held: ${level("partly", "yes")}.`), `form ${form}: checks partly held`);
    assert.ok(p.includes(`Level checks held: ${level("yes", "yes")} if the probes are held, ${level("yes", "partly")} if they are partly held, otherwise ${level("yes", "no")}.`), `form ${form}: checks held`);
    assert.match(p, /0\.8 or more is "held", 0\.4 or more "partly held"/);
  }
});

test("Copy prompt waits in prototype mode", () => {
  assert.equal(PROTOTYPES.converse_copy && PROTOTYPES.converse_copy.released, false);
});
