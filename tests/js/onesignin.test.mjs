// One sign-in for everything (the owner, 2026-12-11, option E; prototype one_signin): "Sign in with Google" asks the age
// first when it hasn't been answered, so the same sign-in opens Friends too and the learner shows as online. Skip, or an
// answer under 16, signs in for syncing only, as before. On every version: the web app (before its trip to Google), the
// phones (before Google's own sign-in, then Friends quietly), the computer (before its browser sign-in, then Friends
// quietly). A quiet web renewal signs a lost Friends sign-in back in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ASKED_LATER, ONCE_TEXT, ONCE_TITLE, onlineAge, shouldAskOnce } from "../../web/js/onlineage.js";
import { frameUrl, readAnswer } from "../../mobile/src/js/webpass.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("it is out for everyone (released by the owner, 2026-12-14)", () => {
  assert.match(read("web/js/prototype.js"), /one_signin: \{ name: "One sign-in for everything[^\n]*released: true/);
  const age = read("web/js/onlineage.js");
  const fn = age.slice(age.indexOf("export async function askAgeAtSignIn"), age.indexOf("/** The month-and-year form"));
  assert.match(fn, /if \(status !== "ask" \|\| !feature\("one_signin"\)\) return status;/, "answered already, or the prototype off: nothing asked");
  assert.match(fn, /\{ cancel: "Skip", onAnswer: forCalls \}/, "a way past it that still signs in");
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
  assert.match(part, /if \(!\(await social\.currentUser\(\)\)\) \{\s*await social\.connectWithIdToken\(\{ token, nonce: kept\.nonce \}\);\s*toast\("You're signed in to Friends\."\);/);
  assert.match(part, /\.catch\(\(\) => \{\}\)/, "never an error message");
});

// The one-time question for people who already sync (the owner, 2026-12-12): asked once per account at a quiet moment,
// in his words, behind one_signin.
test("the one-time question: the owner's exact words", () => {
  assert.equal(ONCE_TITLE, "Show when you're online");
  assert.equal(ONCE_TEXT, "Your Google sign-in can now sign you in to Friends too, so friends can see when you're online, and you can chat, battle and join guilds. Because Friends lets you talk with other people, privacy laws only allow it for people 16 and older. Tamkeen keeps only whether you can use the online features, on your own devices and Drive, not your date of birth.");
  const age = read("web/js/onlineage.js");
  const fn = age.slice(age.indexOf("export async function askAgeOnce"), age.indexOf("export function startAgeAsk"));
  assert.match(fn, /askBirthMonth\(ONCE_TEXT, \{ title: ONCE_TITLE, cancel: "Not now", note: false, onAnswer: forCalls \}\)/, "no separate small print: his sentence replaces it");
  assert.match(fn, /saveSettings\(\{ online_from: value \|\| ASKED_LATER \}\)/, "Not now is kept (synced), so no device asks again");
  assert.match(fn, /localStorage\.setItem\(ONCE_KEY/, "this device never asks twice, even before the answer saves");
  assert.match(fn, /busyNow\(\)/);
});

test("who is asked: synced with Google, age never asked, prototype on", () => {
  const s = (online_from) => ({ online_from });
  assert.equal(shouldAskOnce({ on: true, s: s(""), synced: true, asked: false }), true);
  assert.equal(shouldAskOnce({ on: false, s: s(""), synced: true, asked: false }), false, "prototype off");
  assert.equal(shouldAskOnce({ on: true, s: s(""), synced: false, asked: false }), false, "not syncing with Google");
  assert.equal(shouldAskOnce({ on: true, s: s(""), synced: true, asked: true }), false, "asked on this device already");
  for (const v of ["ok", "2030-04", ASKED_LATER]) assert.equal(shouldAskOnce({ on: true, s: s(v), synced: true, asked: false }), false, v);
  assert.equal(onlineAge(ASKED_LATER), "ask", "Not now still reads as not asked: Friends and Sign in ask as before");
});

test("the quiet moments: after a review, or the Games tab a minute after opening", () => {
  const age = read("web/js/onlineage.js");
  const fn = age.slice(age.indexOf("export function startAgeAsk"), age.indexOf("/** The month-and-year form"));
  assert.match(fn, /"tamkeen:review-closed"/);
  assert.match(fn, /Date\.now\(\) - opened > 60000/);
  const busy = age.slice(age.indexOf("export function busyNow"), age.indexOf("let askingOnce"));
  for (const what of ["audio, video", "rv-open", ".live-wrap", "contenteditable", "episode|chat|welcome"]) assert.ok(busy.includes(what), what);
  const social = read("web/js/social.js");
  assert.match(social.slice(social.indexOf("export function startBadge")), /startAgeAsk\(\);/);
});

test("the web app signs in to Friends from a hidden frame, never by leaving the page", () => {
  const u = new URL(frameUrl({ clientId: "id", email: "a@b.c", redirect: "https://learntamkeen.com/app/", scope: "openid email d", state: "s", nonce: "h" }));
  assert.equal(u.searchParams.get("response_type"), "id_token token");
  assert.equal(u.searchParams.get("nonce"), "h");
  assert.equal(u.searchParams.get("prompt"), "none");
  const plain = new URL(frameUrl({ clientId: "id", redirect: "https://x/", scope: "d", state: "s" }));
  assert.equal(plain.searchParams.get("response_type"), "token", "the ordinary renewal is unchanged");
  assert.equal(plain.searchParams.get("nonce"), null);
  assert.equal(readAnswer("#access_token=a&id_token=i.d.t&state=s").idToken, "i.d.t");
  const social = read("web/js/social.js");
  const fn = social.slice(social.indexOf("export async function friendsAfterSignIn"), social.indexOf("export async function disconnect"));
  assert.ok(fn.indexOf("app.friendsInFrame()") > 0 && fn.indexOf("app.friendsInFrame()") < fn.indexOf("connectWithIdToken(await googleIdToken"), "the frame first; googleIdToken only away from the web app");
  const app = read("mobile/src/js/app.js");
  const f = app.slice(app.indexOf("export async function friendsInFrame"), app.indexOf("let hopping"));
  assert.match(f, /if \(!isWeb\) return null;/);
  assert.match(f, /nonce: hashed/);
  assert.match(f, /connectWithIdToken\(\{ token: pass\.idToken, nonce \}\)/);
  assert.doesNotMatch(f, /goToGoogleSignIn/);
});
