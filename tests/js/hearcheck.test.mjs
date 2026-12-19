// The transcription key is tried before the Live helper says it's listening (web/js/hearcheck.js). Faked answers only.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PASS_MS, checkKey, forget, hearFailed, hopeless, inTime, keyProblem, passed, problemText, remember, whyNot } from "../../web/js/hearcheck.js";
import { SttError } from "../../web/js/stt.js";
import { askProvider } from "../../web/js/sttjob.js";

const answers = (status, body = "{}", retryAfter = 0) => async () => ({ status, body, retryAfter });
const quick = { pauses: [0], longestWait: 1, sleep: async () => {} }; // (as mobile/src/js/hear-service.js, without the waits)
const tried = (request) => ({ id: "groq|m|test-key", test: () => askProvider("groq", request, quick) });
beforeEach(() => forget());

test("a key that works passes, and isn't tried again for a while", async () => {
  let asked = 0;
  const check = { id: "groq|m|a", test: async () => { asked++; } };
  assert.equal(await checkKey(check), "");
  assert.equal(await checkKey(check), "");
  assert.equal(asked, 1);
  assert.equal(passed("groq|m|another"), false, "another key is tried");
  assert.equal(passed("groq|m|a", Date.now() + PASS_MS + 1), false, "and the same one after a while");
  forget();
  await checkKey(check);
  assert.equal(asked, 2);
});

test("nothing to check with this device's own model", async () => {
  assert.equal(await checkKey({ id: "", test: () => assert.fail("not asked") }), "");
});

test("each kind of failure is told apart", async () => {
  assert.equal(await checkKey(tried(answers(401, '{"error":{"message":"Invalid API Key"}}'))), "key");
  assert.equal(await checkKey(tried(answers(429, '{"error":{"message":"Rate limit reached"}}', 600))), "rate");
  // (the owner's phone, 2026-12-18: the service refused the network, and the key was fine)
  assert.equal(await checkKey(tried(answers(403, '{"error":{"message":"Access denied. Please check your network settings."}}'))), "network");
  assert.equal(await checkKey(tried(answers(503))), "server");
  assert.equal(await checkKey(tried(async () => { throw new TypeError("NetworkError when attempting to fetch resource."); })), "network");
  assert.equal(await checkKey({ id: "x", test: () => new Promise(() => {}) }, { limit: 20 }), "slow");
});

test("a failure forgets an earlier pass", async () => {
  remember("old");
  await checkKey({ id: "new", test: async () => { throw new SttError("no", { kind: "key" }); } });
  assert.equal(passed("old"), false);
});

test("the desktop server's own sentences are understood too", () => {
  const why = (m, extra = {}) => whyNot(Object.assign(new Error(m), extra));
  assert.equal(why("", { keyRejected: true }), "key");
  assert.equal(why("Groq says your account has reached its limit for now (it asks to wait about 5 minutes)."), "rate");
  assert.equal(why("Couldn't reach Groq (ConnectError). Check your internet connection."), "network");
  assert.equal(why("Couldn't reach Groq. It may be blocking this network, so your key may be fine. Switch between Wi-Fi and mobile data, or turn off any ad blocker or VPN, then try again."), "network");
  assert.equal(why("Groq is having trouble (error 503). Try again in a little while."), "server");
  assert.equal(why("Lost connection to the app's local server."), "network");
  assert.equal(why("something odd"), "other");
});

test("the words name the service and never carry the raw error", () => {
  for (const kind of ["key", "credit", "rate", "network", "slow", "server", "region", "model", "other"]) {
    const text = problemText(kind, "Groq");
    assert.match(text, /Groq/);
    assert.doesNotMatch(text, /NetworkError|fetch|error \d|!|please|\{0\}/i);
  }
  assert.ok(hopeless("key") && hopeless("credit") && !hopeless("network") && !hopeless("rate"));
});

test("the time limit lets a quick answer through", async () => {
  assert.equal(await inTime(Promise.resolve(5), 1000), 5);
});

test("both versions of hear-service.js say how to check, and the phone build has the file", () => {
  const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
  for (const p of ["web/js/hear-service.js", "mobile/src/js/hear-service.js"]) assert.match(read(p), /export function hearCheck\(/);
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/hearcheck\.js"/);
});

const online = { can: true, local: false, provider: "Groq" };

test("a spoken answer: a bad key is told before recording, a good one lets it start", async () => {
  const refused = await keyProblem(online, { id: "a", test: async () => { throw Object.assign(new Error("HTTP 401 invalid_api_key"), { keyRejected: true }); } });
  assert.match(refused.text, /^Groq refused your key/);
  assert.equal(refused.settings, true);
  assert.equal(await keyProblem(online, { id: "a", test: async () => {} }), null);
  assert.equal(await keyProblem({ can: true, local: true, provider: "" }, { id: "", test: async () => { throw new Error("never asked"); } }), null);
});

test("a spoken answer that isn't written down: plain words, never the raw error", () => {
  const raw = [new TypeError("Failed to fetch"), new TypeError("NetworkError when attempting to fetch resource."), new Error("Unexpected token < in JSON"), new Error("Request failed (500)"),
    Object.assign(new Error("No answer after 25 seconds."), { slow: true })];
  for (const e of raw) {
    for (const ear of [online, { can: true, local: true, provider: "This device" }]) {
      const said = hearFailed(e, ear).text;
      if (!(ear.local && e.slow)) assert.ok(!said.includes(e.message), said);
      assert.doesNotMatch(said, /fetch|token|JSON|free key/i);
    }
  }
  assert.match(hearFailed(raw[4], online).text, /^Groq took too long/);
  assert.equal(hearFailed(raw[0], online).settings, false, "Settings can't mend the connection");
});

test("a key refused in the middle is asked about again; a lost connection isn't", () => {
  remember("a");
  hearFailed(new TypeError("Failed to fetch"), online);
  assert.ok(passed("a"));
  hearFailed(Object.assign(new Error("x"), { keyRejected: true }), online);
  assert.ok(!passed("a"));
});

test("Conversation checks the key before each way of recording, and shows no raw error", () => {
  for (const f of ["conversepanel2.js", "conversepanel.js"]) {
    const ui = readFileSync(new URL(`../../web/js/components/${f}`, import.meta.url), "utf8");
    assert.equal(ui.split("await listen(").length - 1, 2, f);
    for (const before of ui.split("await listen(").slice(0, 2)) assert.match(before.slice(-900), /keyProblem\(|keyWorks\(/, `${f}: checked first`);
    assert.equal(ui.split("hear(blob, lang)").length - 1, 1, `${f}: one place writes speech down`);
    assert.equal(ui.split("hearFailed(e,").length - 1, 2, f);
    assert.doesNotMatch(ui, /free key/i);
  }
});
