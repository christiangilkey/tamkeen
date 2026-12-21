// Voice calls are only for learners who answered that they are 18 or older (web/js/callage.js; the owner, 2026-12-18).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

import { CALL_MIN_AGE, accountCode, callAge, callStatus, callsOpenNow, fromOnline } from "../../web/js/callage.js";
import { onlineFrom } from "../../web/js/onlineage.js";
import { checkCallKey, makeCall } from "../../web/js/voicecall.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const now = new Date(2026, 11, 18); // 18 December 2026
const status = (kept, online) => callAge(kept, online, now).status;

test("18 counts as allowed, from the month after the birthday month (as with 16)", () => {
  assert.equal(CALL_MIN_AGE, 18);
  assert.equal(onlineFrom(2008, 11, now, 18), "ok");
  assert.equal(onlineFrom(2008, 12, now, 18), "2026-12");
  assert.equal(onlineFrom(2010, 6, now, 18), "2028-06");
  assert.equal(onlineFrom(2010, 6, now), "ok", "the 16+ rule is as it was");
});

test("a bare 16 or older doesn't prove 18: asked", () => {
  for (const v of ["ok", "", undefined, "later", "nonsense"]) assert.equal(status("", v), "ask", String(v));
});

test("a month of turning 16 settles it without a question", () => {
  assert.equal(fromOnline("2027-03"), "2029-03");
  assert.equal(status("", "2027-03"), "young");
  assert.equal(status("", "2024-11"), "ok");
  assert.equal(status("", "2024-12"), "young", "the birthday month itself still counts as younger");
});

test("this device's answer; a not-yet from either side wins; it opens by itself with time", () => {
  assert.equal(status("ok", "ok"), "ok");
  assert.equal(status("2028-06", "ok"), "young");
  assert.equal(status("ok", "2027-03"), "young");
  assert.equal(callAge("2028-06", "ok", new Date(2028, 5, 30)).status, "young");
  assert.equal(callAge("2028-06", "ok", new Date(2028, 6, 1)).status, "ok");
});

test("accounts are kept apart, with no address written down", () => {
  assert.equal(accountCode(""), "");
  assert.notEqual(accountCode("a@example.com"), accountCode("b@example.com"));
  assert.equal(accountCode("A@example.com "), accountCode("a@example.com"));
  assert.ok(!accountCode("a@example.com").includes("example"));
});

test("not known = closed: no key check, no connection, unless the answer is yes", async () => {
  assert.equal(await callStatus(), "ask"); // (no app here to ask who is signed in)
  assert.equal(callsOpenNow(), false);
  let asked = 0, opened = 0;
  assert.equal(await checkCallKey("made-up", async () => { asked++; return { status: 200, text: "" }; }), "age");
  const failed = [];
  class Socket { constructor() { opened++; } close() {} }
  const call = makeCall({ key: "made-up", lang: "es", prompt: "P", on: { failed: (k) => failed.push(k) }, Socket });
  call.start();
  assert.deepEqual([asked, opened, failed], [0, 0, ["age"]]);
});

test("the answer gone in the middle of a call: no connecting again", () => {
  let yes = true;
  const socks = [], failed = [], due = [];
  class Socket { constructor() { this.readyState = 1; socks.push(this); } send() {} close() {} }
  const call = makeCall({ key: "made-up", lang: "es", prompt: "P", on: { failed: (k) => failed.push(k) }, Socket, allowed: () => yes, wait: (fn) => due.push(fn), stop: () => {} });
  call.start();
  socks[0].onopen(); socks[0].onmessage({ data: JSON.stringify({ setupComplete: {} }) });
  yes = false;
  due.length = 0;
  socks[0].onclose({ code: 1006, reason: "" });
  for (const fn of due.splice(0)) fn();
  assert.equal(socks.length, 1);
  assert.deepEqual(failed, ["age"]);
});

test("kept on this device only, never synced; the question gives nothing away", () => {
  const src = read("web/js/callage.js");
  assert.ok(!/saveSettings/.test(src));
  assert.ok(!read("app/db.py").includes("tamkeenCallAge") && !read("mobile/src/js/store.js").includes("tamkeenCallAge"));
  const ask = src.slice(src.indexOf("export async function requireCallAge"), src.indexOf("async function showYoung"));
  for (const [, words] of ask.matchAll(/"([^"]{20,})"/g)) assert.ok(!/18|older|adult/i.test(words), words);
});

test("one answer for both age questions (the owner, 2026-12-20)", () => {
  const calls = read("web/js/callage.js"), online = read("web/js/onlineage.js");
  // The calls' form also answers the online features' question...
  const ask = calls.slice(calls.indexOf("export async function requireCallAge"), calls.indexOf("async function showYoung"));
  assert.match(ask, /await saveBirth\(\.\.\.answer, \{ quiet: true \}\)/);
  // ...and every form of theirs answers the calls' (while calls are on).
  for (const fn of ["export async function requireOnlineAge", "export async function askAgeAtSignIn", "export async function askAgeOnce"]) {
    const body = online.slice(online.indexOf(fn), online.indexOf("\n}\n", online.indexOf(fn)));
    assert.match(body, /onAnswer: forCalls/, fn);
  }
  const change = online.slice(online.indexOf("export async function changeBirthDate"), online.indexOf("\n}\n", online.indexOf("export async function changeBirthDate")));
  assert.match(change, /saveBirth\(\.\.\.born\)/);
  const save = online.slice(online.indexOf("export async function saveBirth"));
  assert.ok(save.indexOf("await forCalls(") < save.indexOf("saveSettings("), "kept for calls even when the sync can't save");
  assert.match(online, /feature\("voice_call"\)\) await \(await import\("\.\/callage\.js"\)\)\.keepCallAge/);
});

test("a DLI student is never asked; an answer under 18 still closes calls", () => {
  assert.deepEqual(callAge("", "", new Date(2026, 11, 20), true), { value: "ok", status: "ok" });
  assert.deepEqual(callAge("", "", new Date(2026, 11, 20), false), { value: "", status: "ask" });
  assert.equal(callAge("2028-03", "", new Date(2026, 11, 20), true).status, "young");
  assert.equal(callAge("", "2027-05", new Date(2026, 11, 20), true).status, "young");
  assert.match(read("web/js/callage.js"), /String\(s\.dli_student \|\| ""\) === "on"/);
});

test("the refusal says why and lets a mistyped date be changed (the owner, 2026-12-20)", () => {
  const calls = read("web/js/callage.js"), ui = read("web/js/components/voicecall.js");
  const young = calls.slice(calls.indexOf("async function showYoung"));
  assert.match(young, /changeLink\(/);
  assert.match(calls, /status === "young" && i < 3/); // (a changed date that opens calls carries straight on)
  const card = ui.slice(ui.indexOf("export function callKeyCard"), ui.indexOf("export async function openVoiceCall"));
  assert.match(card, /changeLink\(\)/);
});

test("the screens ask before the key box, the microphone and the connection", () => {
  const ui = read("web/js/components/voicecall.js");
  const start = ui.slice(ui.indexOf("async function start("));
  assert.ok(start.indexOf("callStatus()") > 0 && start.indexOf("callStatus()") < start.indexOf("keyTrouble("));
  assert.match(ui, /else if \(await requireCallAge\(opts\)\) callSheet\(opts, false\)/);
  assert.match(ui, /field = status === "ok" \? callKeyField\(\) : null/);
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/callage\.js"/);
});

test("the under-18 line: the month in it, the right age, and one value only (so every language can place it)", async () => {
  const { CALL_MIN_AGE, callYoungNote } = await import("../../web/js/callage.js");
  assert.equal(callYoungNote("2027-12"), "Voice calls use Google's Gemini AI, and Google's rules only allow people 18 and older to use it. Calls open for you in January 2028. Until then, you can talk with your own AI app.");
  assert.ok(callYoungNote("2027-12").includes(`people ${CALL_MIN_AGE} and older`));
  for (const code of readdirSync(new URL("../../tools/i18n/tr", import.meta.url))) {
    const line = read(`tools/i18n/tr/${code}/voice-call-age.txt`).split("\n")[0];
    assert.match(line, /18/, code);
    assert.match(line, /Gemini/, code);
    assert.equal(line.split("{0}").length, 2, code);
    assert.ok(!line.includes("{1}"), code);
  }
});
