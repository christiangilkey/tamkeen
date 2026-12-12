// One sign-in for everything (the owner, 2026-12-11, option E; prototype one_signin): "Sign in with Google" asks the age
// first when it hasn't been answered, so the same sign-in opens Friends too and the learner shows as online. Skip, or an
// answer under 16, signs in for syncing only, as before. On every version: the web app (before its trip to Google), the
// phones (before Google's own sign-in, then Friends quietly), the computer (before its browser sign-in, then Friends
// quietly). A quiet web renewal signs a lost Friends sign-in back in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("it is a prototype, off for everyone else", () => {
  assert.match(read("web/js/prototype.js"), /one_signin: \{ name: "One sign-in for everything[^\n]*released: false/);
  const age = read("web/js/onlineage.js");
  const fn = age.slice(age.indexOf("export async function askAgeAtSignIn"), age.indexOf("/** The month-and-year form"));
  assert.match(fn, /if \(status !== "ask" \|\| !feature\("one_signin"\)\) return status;/, "answered already, or the prototype off: nothing asked");
  assert.match(fn, /\{ cancel: "Skip" \}/, "a way past it that still signs in");
  assert.match(fn, /saveSettings\(\{ online_from: value \}\)/, "the answer is kept as the age question keeps it");
  assert.doesNotMatch(fn, /throw/, "it never stops the sign-in");
});

test("the web app and the phones ask before going to Google", () => {
  const drive = read("mobile/src/js/drive.js");
  const fn = drive.slice(drive.indexOf("export async function signIn"), drive.indexOf("/** Access token, refreshed silently"));
  const web = fn.slice(0, fn.indexOf("if (!isNative)"));
  assert.ok(web.indexOf("askAgeAtSignIn()") > 0 && web.indexOf("askAgeAtSignIn()") < web.indexOf("goToGoogleSignIn()"), "web: before the trip");
  const phone = fn.slice(fn.indexOf("if (!isNative)"));
  assert.ok(phone.indexOf("askAgeAtSignIn()") < phone.indexOf("GoogleDriveAuth.authorize"), "phones: before Google's sign-in");
  assert.match(phone, /if \(age === "ok"\) import\("\.\/social\.js"\)\.then\(\(s\) => s\.friendsAfterSignIn\(\)\)/, "then Friends, quietly");
});

test("the computer asks before its browser sign-in and signs in to Friends after", () => {
  const set = read("web/js/pages/settings.js");
  const login = set.slice(set.indexOf('box.querySelector("#sync-login").onclick'), set.indexOf("waitForSignIn(b, r);"));
  assert.ok(login.indexOf("askAgeAtSignIn()") < login.indexOf('api("/sync/login"'));
  assert.match(set, /paintSync\(st\);\n\s*import\("\.\.\/social\.js"\)\.then\(\(s\) => s\.friendsAfterSignIn\(\)\)/);
  const app = read("web/js/app.js");
  assert.match(app, /askAgeAtSignIn\(\)\.catch\(\(\) => ""\); \/\/ \(prototype one_signin\)\n\s*await api\("\/sync\/login"/, "the refresh button's sign-in too");
  assert.match(app, /if \(st\.signed_in && Date\.now\(\) - friendsTried > 10 \* 60 \* 1000\)/, "after a sync, at most every ten minutes");
});

test("Friends is signed in only when the age allows, the prototype is on and it isn't already", () => {
  const s = read("web/js/social.js");
  const fn = s.slice(s.indexOf("export async function friendsAfterSignIn"), s.indexOf("export async function disconnect"));
  assert.match(fn, /if \(!feature\("one_signin"\) \|\| \(await onlineStatus\(\)\) !== "ok" \|\| \(await currentUser\(\)\)\) return false;/);
  assert.match(fn, /catch \{ return false; \}/, "quiet: a failure leaves Friends to its own Connect button");
});

test("a quiet web renewal signs a lost Friends sign-in back in, with that trip's own one-time code", () => {
  const app = read("mobile/src/js/app.js");
  const part = app.slice(app.indexOf("if (renewing && driveOk && answer.get(\"id_token\"))"), app.indexOf("  if (!renewing) {\n    // Friends keeps"));
  assert.match(part, /feature\("one_signin"\)/);
  assert.match(part, /if \(!\(await social\.currentUser\(\)\)\) await social\.connectWithIdToken\(\{ token, nonce: kept\.nonce \}\)/);
  assert.match(part, /\.catch\(\(\) => \{\}\)/, "never a message");
});
