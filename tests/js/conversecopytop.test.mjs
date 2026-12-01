// Content → Conversation: one Copy prompt button at the top right of every screen (the owner, 2026-11-30: "one copy
// prompt button at the top right, no matter what options I select ... it will give me a custom prompt tailored towards
// what I have selected"). The panel itself needs a page, so this checks how it is wired (web/js/components/
// conversepanel2.js) and that the prompt it copies (converse2.js promptV3) carries each thing that can be selected.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { SCENARIOS } from "../../web/js/conversedata.js";
import { languageName } from "../../web/js/converse.js";
import { promptV3 } from "../../web/js/converse2.js";

const panel = readFileSync(new URL("../../web/js/components/conversepanel2.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../../web/css/converse2.css", import.meta.url), "utf8");
/** The body of `function name(` in the panel, up to the next function at the same depth. */
function body(name) {
  const at = panel.indexOf(`function ${name}(`);
  assert.ok(at > 0, `${name} is in the panel`);
  const next = panel.slice(at + 10).search(/\n {2}(async )?function \w+\(/);
  return panel.slice(at, next < 0 ? undefined : at + 10 + next);
}

test("the button is in the hub's header and in every step's top bar, last, so it sits at the top right", () => {
  assert.match(body("showHub"), /<div class="cv2-hub-head"><h2 class="cv2-title">Conversation<\/h2><\/div>/);
  assert.match(body("showHub"), /\$\("\.cv2-hub-head"\)\.append\(copyTop\(\)\)/);
  const frame = body("stepFrame");
  assert.ok(frame.indexOf("top.append(copyTop())") > frame.indexOf("if (extra) top.append(...extra)"), "after the step's own buttons");
  // (every step uses stepFrame: warm-up, practice, the conversation, feedback)
  assert.equal((panel.match(/(?<!function )\bstepFrame\(page,/g) || []).length, 4);
  assert.match(css, /\.cv2-top > \.cv2-copytop \{ margin-inline-start: auto; \}/, "pushed to the end, mirrored right to left");
  assert.match(css, /\.cv2-copytop \{[^}]*min-height: 44px; min-width: 44px;/, "a fingertip's size");
});

test("one tap copies what is selected: the scenario or chat on screen, else the hub's Free chat", () => {
  const sel = body("selection");
  assert.match(sel, /box\.querySelector\("\.cv2-hub"\)/, "the hub shows: its Free chat");
  assert.match(sel, /\.cv2-topic input/, "the topic as picked or typed");
  assert.match(sel, /talk \|\| pastedFrom/, "a step: the conversation on screen (or the one last copied, for pasted feedback)");
  assert.match(sel, /chatWords\(\)/, "the words from the chosen folders");
  const copy = body("copyPrompt");
  assert.match(copy, /promptV3\(\{ id: sel\.id \|\| "", lang, variety,/, "the same prompt as the no-key sheet, with the dialect");
  assert.match(copy, /copyText\(text\)/, "the shared copy helper (with its fallback) on every version");
  assert.match(copy, /label: t\("Paste back"\), run: \(\) => pasteSheet\(sel\.title\)/, "the paste back, as it was");
  const top = body("copyTop");
  assert.match(top, /<button type="button" class="cv2-link cv2-copytop"[^>]*aria-label=/, "a real button: reached by a controller and a screen reader");
  assert.match(top, /t\("Copied"\)/);
  assert.match(body("copySheet"), /await copyPrompt\(sel\)/, "the no-key sheet copies the same way");
});

test("the prompt carries each choice: topic, folder words with meanings, level, dialect or variety", () => {
  const words = [{ text: "el billete", meaning: "ticket" }, "la maleta"];
  const chat = promptV3({ lang: "es", variety: "es-ES", topic: "Travel plans", words, level: "3" });
  assert.match(chat, /THE TOPIC: Travel plans\./);
  assert.match(chat, /el billete \(ticket\), la maleta/);
  assert.match(chat, /my level: Level 3/);
  assert.ok(chat.includes(languageName("es", "es-ES")), "Spain's Spanish");
  assert.ok(promptV3({ lang: "es", variety: "es-419" }).includes(languageName("es", "es-419")), "Latin America's");
  assert.ok(promptV3({ lang: "ar", variety: "lev" }).includes(languageName("ar", "lev")), "Levantine");
  assert.match(promptV3({ lang: "es" }), /THE TOPIC: anything at all/, "just chat");
  const s = SCENARIOS.find((x) => x.twist) || SCENARIOS[0];
  const scene = promptV3({ id: s.id, lang: "es", words });
  assert.ok(scene.includes(s.you), "a scenario: its situation");
  assert.match(scene, /MY GOALS/);
  assert.match(scene, /el billete \(ticket\)/, "with the folder words too");
});
