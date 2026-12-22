// Prototype yt_gemini_key_web (the owner, 2026-12-22): a box for the learner's own Gemini key in the web app's
// "YouTube won't share" popup, and "Paste a YouTube link" at the top of Content → YouTube.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { keyProblem, offersKeyBox } from "../../web/js/ytblocked.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const KEY = "AIza" + "x".repeat(35); // (made up: the shape of a Gemini key, never a real one)

test("the key box shows in the web app for anyone with no key, DLI student or not", () => {
  assert.equal(offersKeyBox({ on: true, web: true, hasKey: false, seconds: 600 }), true);
  assert.equal(offersKeyBox({ on: true, web: true, hasKey: false, seconds: undefined }), true);
  assert.equal(offersKeyBox({ on: true, web: true, hasKey: true, seconds: 600 }), false, "a key already: no box");
  assert.equal(offersKeyBox({ on: true, web: false, hasKey: false, seconds: 600 }), false, "the apps: no box");
  assert.equal(offersKeyBox({ on: false, web: true, hasKey: false, seconds: 600 }), false, "prototype off: no box");
  assert.equal(offersKeyBox({ on: true, web: true, hasKey: false, seconds: 99999, maxSeconds: 3600 }), false, "too long for Gemini");
});

test("a pasted key is checked before it is saved", () => {
  assert.equal(keyProblem(KEY), "");
  assert.equal(keyProblem(`  ${KEY}\n`), "", "spaces and line breaks around it are fine");
  assert.match(keyProblem(""), /Paste your Gemini key/);
  assert.match(keyProblem("sk-ant-abc123"), /isn't a Gemini key/);
  assert.match(keyProblem("AIza123"), /cut short/);
});

test("the prototype is listed and not released", () => {
  assert.ok(PROTOTYPES.yt_gemini_key_web);
  assert.equal(PROTOTYPES.yt_gemini_key_web.released, false);
});

test("the popup saves the key like Settings, offers How to get a key, and never calls it free", () => {
  const popup = read("web/js/components/geminicaptions.js");
  assert.match(popup, /saveSettings\(\{ llm_key_gemini: cleanKey\(/);
  assert.match(popup, /showKeyHelp\("gemini"/);
  assert.match(popup, /How to get a key/);
  assert.match(popup, /offersKeyBox\(/);
  const section = popup.slice(popup.indexOf("function keySection"), popup.indexOf("function first"));
  assert.ok(section.length > 200);
  assert.doesNotMatch(section, /\bfree\b/i);
  const helpers = read("web/js/ytblocked.js");
  assert.doesNotMatch(helpers.slice(helpers.indexOf("export function offersKeyBox")), /\bfree\b|dliState/i, "no DLI-only lock");
});

test("Content → YouTube has Paste a YouTube link, behind the prototype, opening the video as a tap does", () => {
  const lib = read("web/js/pages/library.js");
  assert.match(lib, /id="yt-link"/);
  assert.match(lib, /\$\("#yt-link"\)\.hidden = !\(kind === "youtube" && feature\("yt_gemini_key_web"\)\)/);
  assert.match(lib, /watchVideo\(id, null/);
});

test("How to get a key opens over the captions popup, and the key's own messages sit under the key box", () => {
  const css = read("web/css/app.css");
  const z = (sel) => Number(css.match(new RegExp(sel.replace(/\./g, "\\.") + "\\s*\\{[^}]*z-index:\\s*(\\d+)"))[1]);
  assert.ok(z(".modal-back.over-fix") > z(".modal-back.fix-back"), "the steps must sit above the popup");
  const src = read("web/js/components/geminicaptions.js");
  assert.match(src, /help\.el\.classList\.add\("over-fix"\)/);
  assert.match(src, /history\.pushState\(\{ \[MARK\]: true \}/, "the phone's Back closes the steps, not the popup");
  assert.match(src, /<p class="gem-key-msg" role="status"/);
  assert.doesNotMatch(src, /keySection\(buttons, /, "key messages no longer go to the screen's own status line");
});
