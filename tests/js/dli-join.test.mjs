// The DLI content opens with the password alone; joining a class is optional (the owner's pick "A", 2026-12-01:
// most students never noticed the old "Agree and continue" step and so never got their decks).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

test("the DLI gate asks only for the password and the language, never for sharing", () => {
  const cls = read("web/js/dliclass.js");
  const gate = /export function gate\(.*\) \{([\s\S]*?)\n\}/.exec(cls)[1];
  assert.match(gate, /dliState\(s\)\.ready \? "open" : "closed"/);
  assert.doesNotMatch(gate, /shareInfo|serviceOn/, "sharing has no part in opening the content");
  assert.doesNotMatch(read("web/js/components/dlicard.js"), /=== "share"/);
});

test("the DLI page shows the content at once, with a note that can be put away, not the sharing step", () => {
  const panel = read("web/js/components/dlipanel.js");
  assert.doesNotMatch(panel, /sharePart/, "the sharing step is no longer shown in place of the content");
  assert.match(panel, /\n  content\(\);\n/, "the content is asked for straight away");
  assert.match(panel, /JOIN_NOTE_KEY, "hide"/, "the note can be put away");
  assert.match(panel, /note\.hidden = !alive \|\| away \|\| !serviceOn\(\) \|\| joined\(\)/, "no note for a student who joined");
});

test("joining is a choice made on a screen that lists what is shared; stopping leaves the content open", () => {
  const share = read("web/js/components/dlishare.js");
  assert.match(share, /What you share by joining/);
  assert.match(share, /never your real name/);
  assert.match(share, /Agree and join/);
  assert.match(share, /if \(!opened\) \{ invite\(\); return; \}/, "nothing is asked until Join your class is pressed");
  assert.doesNotMatch(share, /locked again|is locked on all your devices/);
  assert.match(share, /Your DLI content stays open/);
  const cls = read("web/js/dliclass.js");
  assert.match(cls, /export const WORDING = 2;/, "what is shared didn't change: students who agreed aren't asked again");
  const unregister = /export async function unregister\(\) \{([\s\S]*?)\n\}/.exec(cls)[1];
  assert.doesNotMatch(unregister, /dli_key|saveSettings/, "stopping sharing never touches the unlock");
});
