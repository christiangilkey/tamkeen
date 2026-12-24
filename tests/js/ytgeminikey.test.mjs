// Prototype yt_gemini_key_web (the owner, 2026-12-22): a box for the learner's own Gemini key in the web app's
// "YouTube won't share" popup, and "Paste a YouTube link" at the top of Content → YouTube.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { keyProblem, offersKeyBox } from "../../web/js/ytblocked.js";
import { keyProvider } from "../../web/js/definer.js";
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
  assert.match(keyProblem("sk-ant-abc123abc123abc123abc"), /another AI service/);
  assert.match(keyProblem("AIza123"), /cut short/);
});

// Google AI Studio's "auth keys" (every new key since 28 May 2026) start "AQ."; the older ones "AIza". Made-up keys only.
const AQ = "AQ.Ab8RN6Lfake" + "x".repeat(20) + "-_y.z9";

test("a new AQ. key is a Gemini key: the popup takes it, Settings files it under Gemini", () => {
  assert.equal(keyProblem(AQ), "", "the popup lets it through");
  assert.equal(keyProblem(` ${AQ}\n`), "");
  assert.equal(keyProvider(AQ), "gemini");
  assert.equal(keyProvider(KEY), "gemini", "older AIza keys still count");
  // Settings with Claude picked (components/aisetup.js keyEntered): a key of 20+ characters whose owner is another
  // provider switches the provider to it, so an AQ. key switches to Gemini, not saved as Claude's key.
  const setup = read("web/js/components/aisetup.js");
  assert.match(setup, /const owner = key\.length >= 20 \? keyProvider\(key\) : "";/);
  assert.match(setup, /if \(owner && owner !== prov\(\)\) \{\s*\$\("#def-provider"\)\.value = owner;/);
  const owner = AQ.length >= 20 ? keyProvider(AQ) : "";
  assert.ok(owner && owner !== "claude", "with Claude picked it moves to Gemini");
  // Cloud transcription tells you an AQ. key is for word definitions, as it does an AIza one.
  assert.match(read("web/js/components/sttsetup.js"), /\["sk-ant-", "xai-", "AIza", "AQ\."\]\.some/);
});

test("the popup turns away only what is plainly wrong, and lets Google judge the rest", () => {
  assert.match(keyProblem("https://aistudio.google.com/apikey"), /web address/);
  assert.match(keyProblem("www.youtube.com/watch?v=abc"), /web address/);
  assert.match(keyProblem("sk-ant-" + "x".repeat(30)), /another AI service/);
  assert.match(keyProblem("xai-" + "x".repeat(30)), /another AI service/);
  assert.match(keyProblem("sk-" + "x".repeat(30)), /another AI service/);
  assert.match(keyProblem("gsk_" + "x".repeat(30)), /another AI service/);
  assert.match(keyProblem("AQ.abc"), /cut short/);
  assert.equal(keyProblem("ZZ9" + "q".repeat(30)), "", "a key of a shape we don't know yet goes to Google");
  for (const text of ["sk-ant-" + "x".repeat(30), "AQ.abc", "https://x.example/"]) {
    assert.doesNotMatch(keyProblem(text), /AIza|AQ\./, "no message names one way a key starts as the only right one");
  }
});

test("a problem report hides AQ. keys as it hides AIza ones", () => {
  const src = read("web/js/components/troubleshoot.js");
  const [, body, flags] = src.match(/const KEYISH = \/(.+)\/([a-z]*);/);
  const hide = (text) => text.replace(new RegExp(body, flags), "…");
  assert.equal(hide(`Google said no to ${AQ} today`), "Google said no to … today");
  assert.equal(hide(`key=${KEY}`), "key=…");
  assert.equal(hide("AQ.Ab8RN6Lfake.part2-_end, then more"), "…, then more");
  assert.equal(hide("Error AQ. at line 3"), "Error AQ. at line 3", "a short AQ. in a sentence stays");
});

test("How to get a key: step 4 names no single prefix; step 5 fits where the steps were opened", () => {
  const help = read("web/js/components/keyhelp.js");
  const gem = help.slice(help.indexOf("gemini: {"), help.indexOf("grok: {") > 0 ? help.indexOf("grok: {") : undefined);
  assert.doesNotMatch(gem.match(/\["Copy the key", "[^"]*"\]/)[0], /AIza|AQ\./);
  assert.match(help, /paste \? \[\.\.\.g\.steps\.slice\(0, -1\), paste\] : g\.steps/, "a given last step replaces the Settings one");
  assert.match(gem, /Test with an example/, "Settings keeps its own step 5");
  const popup = read("web/js/components/geminicaptions.js");
  assert.match(popup, /paste: \["Paste it into Tamkeen", "[^"]*<b>Save and make captions<\/b>\."\]/);
  assert.doesNotMatch(popup, /placeholder="AIza/);
  assert.match(popup, /placeholder="Paste your key here"/);
});

test("released (the owner, 2026-12-22)", () => {
  assert.ok(PROTOTYPES.yt_gemini_key_web);
  assert.equal(PROTOTYPES.yt_gemini_key_web.released, true);
});

test("the popup saves the key like Settings, offers How to get a key, and never calls it free", () => {
  const popup = read("web/js/components/geminicaptions.js");
  assert.match(popup, /saveSettings\(\{ llm_key_gemini: cleanKey\(/);
  assert.match(popup, /showKeyHelpOver\("gemini"/);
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
  const steps = read("web/js/components/keyhelp.js");
  assert.match(steps, /help\.el\.classList\.add\("over-fix"\)/);
  assert.match(steps, /history\.pushState\(\{ \[MARK\]: true \}/, "the phone's Back closes the steps, not the popup");
  assert.match(src, /<p class="gem-key-msg" role="status"/);
  assert.doesNotMatch(src, /keySection\(buttons, /, "key messages no longer go to the screen's own status line");
});
