// A voice call with an AI inside Tamkeen (web/js/voicecall.js), against a pretend Google: the connection, the
// learner's voice, what comes back, being cut off and carrying on, and the key check. No real key, no network.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { CALL_KEY, CALL_MODEL, KEEP_ALIVE_SECONDS, carryOn, checkCallKey, clock, closeKind, echoGate, fromBase64, fromPcm, makeCall, readMessage, setupMessage, speechCode, toBase64, toPcm } from "../../web/js/voicecall.js";
import { buildPrompt, settle } from "../../web/js/convprompt.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

/** A call to a pretend Google. Time passes only with `pass(ms)`. */
function line(opts = {}) {
  const socks = [], heard = [];
  let now = 0, id = 0;
  const due = new Map();
  class Socket {
    constructor(url) { this.url = url; this.readyState = 0; this.sent = []; socks.push(this); }
    send(x) { this.sent.push(JSON.parse(x)); }
    close() { this.readyState = 3; }
    open() { this.readyState = 1; this.onopen(); }
    say(m) { this.onmessage({ data: JSON.stringify(m) }); }
    ready() { this.open(); this.say({ setupComplete: {} }); }
    drop(code = 1006, reason = "") { this.readyState = 3; this.onclose({ code, reason }); }
  }
  const on = {};
  for (const k of ["state", "audio", "said", "interrupted", "turn", "usage", "failed"]) on[k] = (v) => heard.push([k, v]);
  const call = makeCall({
    key: "made-up", lang: "es", prompt: "PROMPT", on, Socket, allowed: () => true,
    wait: (fn, ms) => { due.set(++id, { at: now + ms, fn }); return id; }, stop: (x) => due.delete(x), ...opts,
  });
  const pass = (ms) => {
    const end = now + ms;
    for (;;) {
      const next = [...due].filter(([, d]) => d.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      due.delete(next[0]); now = next[1].at; next[1].fn();
    }
    now = end;
  };
  return { call, socks, heard, pass, last: () => socks[socks.length - 1], states: () => heard.filter(([k]) => k === "state").map(([, v]) => v), failed: () => heard.filter(([k]) => k === "failed").map(([, v]) => v) };
}
const said = (text) => ({ serverContent: { outputTranscription: { text } } });
const turn = { serverContent: { turnComplete: true } };

test("released (the owner, 2026-12-21), with a key of its own", () => {
  assert.equal(PROTOTYPES.voice_call.released, true);
  assert.equal(CALL_KEY, "call_key_gemini");
});

test("the calls key is kept like the other keys, and never reaches the extension", () => {
  assert.match(read("app/db.py"), /SECRET_SETTINGS = \([^)]*"call_key_gemini"/);
  assert.match(read("mobile/src/js/store.js"), /call_key_gemini/);
  assert.ok(!read("web/js/extbridge.js").includes(CALL_KEY));
});

test("calls use no other key, and nothing else uses the calls key", () => {
  const ui = read("web/js/components/voicecall.js");
  assert.ok(!/llm_key|stt_key/.test(ui));
  for (const f of ["web/js/definer.js", "web/js/ytgemini.js", "web/js/livehelp.js", "web/js/hearcheck.js"]) assert.ok(!read(f).includes(CALL_KEY), f);
});

test("the call's screens never mention a free key", () => {
  const shown = read("web/js/components/voicecall.js").split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
  assert.ok(!/\bfree\b|allowance/i.test(shown));
});

test("the first message: the voice, the language, the instructions", () => {
  const { setup } = setupMessage({ lang: "pt", prompt: "Talk with me." });
  assert.equal(setup.model, `models/${CALL_MODEL}`);
  assert.deepEqual(setup.generationConfig.responseModalities, ["AUDIO"]);
  assert.equal(setup.generationConfig.speechConfig.languageCode, "pt-BR");
  assert.equal(setup.systemInstruction.parts[0].text, "Talk with me.");
  assert.deepEqual(setup.sessionResumption, {});
  assert.ok(setup.outputAudioTranscription);
  assert.equal(setup.inputAudioTranscription, undefined, "the learner's own words are not written down");
  assert.equal(setupMessage({ lang: "es", handle: "h1" }).setup.sessionResumption.handle, "h1");
  // A short memory (the owner, 2026-12-20): past 8,000 tokens the oldest talk goes, down to the last 4,000.
  assert.deepEqual(setup.contextWindowCompression, { triggerTokens: 8000, slidingWindow: { targetTokens: 4000 } });
  assert.deepEqual(["ar", "tl", "zh", "la", ""].map(speechCode), ["ar", "fil", "zh-Hans", "it", "en"]);
});

test("a call: connects, asks the AI to begin, carries voice both ways, ends", () => {
  const l = line();
  l.call.start();
  l.call.speak(new Uint8Array(4)); // (too early: dropped)
  l.last().open();
  assert.equal(l.last().sent.length, 1);
  l.last().say({ setupComplete: {} });
  assert.equal(l.last().sent[1].realtimeInput.text, "Begin.");
  l.call.speak(new Uint8Array([1, 2]));
  assert.deepEqual([...fromBase64(l.last().sent[2].realtimeInput.audio.data)], [1, 2]);
  l.last().say({ serverContent: { modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm;rate=24000", data: toBase64(new Uint8Array([5, 6])) } }] } } });
  l.last().say(said("Hola. "));
  l.last().say(said("¿Qué tal?"));
  l.last().say(turn);
  assert.deepEqual(l.heard.map(([k]) => k), ["state", "state", "audio", "said", "said", "turn"]);
  const sent = l.last().sent.length;
  l.call.hangUp();
  l.call.speak(new Uint8Array(4));
  assert.equal(l.last().sent.length, sent);
  assert.deepEqual(l.states(), ["connecting", "talking", "ended"]);
  assert.deepEqual(l.failed(), []);
});

test("muted: nothing of the learner goes out, and the line is kept open", () => {
  const l = line();
  l.call.start(); l.last().ready();
  l.call.mute(true);
  const before = l.last().sent.length;
  l.call.speak(new Uint8Array([9, 9]));
  assert.equal(l.last().sent.length, before);
  l.pass(KEEP_ALIVE_SECONDS * 1000 + 1);
  const sound = l.last().sent.slice(before).find((m) => m.realtimeInput.audio);
  assert.ok(fromBase64(sound.realtimeInput.audio.data).every((b) => b === 0), "only silence");
  l.call.mute(false);
  l.call.speak(new Uint8Array([7, 7]));
  assert.deepEqual([...fromBase64(l.last().sent.at(-1).realtimeInput.audio.data)], [7, 7]);
});

test("cut off: tries again, with the ticket or with what was said last", () => {
  const l = line();
  l.call.start(); l.last().ready();
  l.last().say(said("¿Qué comiste ayer?")); l.last().say(turn);
  l.last().drop();
  assert.equal(l.states().at(-1), "lost");
  l.pass(1001);
  assert.equal(l.socks.length, 2);
  l.last().open();
  assert.match(l.last().sent[0].setup.systemInstruction.parts[0].text, /PROMPT[\s\S]*¿Qué comiste ayer\?/);
  l.last().say({ setupComplete: {} });
  l.last().say({ sessionResumptionUpdate: { newHandle: "t1", resumable: true } });
  l.last().say(turn);
  l.last().drop();
  l.pass(1001);
  l.last().open();
  assert.equal(l.last().sent[0].setup.sessionResumption.handle, "t1");
  assert.equal(l.last().sent[0].setup.systemInstruction.parts[0].text, "PROMPT");
  l.last().drop(1007, "bad handle"); // (the ticket was too old)
  l.pass(2001);
  l.last().open();
  assert.deepEqual(l.last().sent[0].setup.sessionResumption, {});
  assert.deepEqual(l.failed(), []);
});

test("no connection, or one that opens and drops at once, isn't tried for ever", () => {
  for (const each of [(s) => s.drop(), (s) => { s.ready(); s.drop(); }]) {
    const l = line();
    l.call.start();
    for (let i = 0; i < 20 && !l.failed().length; i++) { each(l.last()); l.pass(5000); }
    assert.deepEqual(l.failed(), ["network"]);
    assert.ok(l.socks.length <= 4, `${l.socks.length} connections`);
  }
});

test("Google closing a long call's connection: changed over when the AI has finished its sentence", () => {
  const l = line();
  l.call.start(); l.last().ready();
  l.last().say({ sessionResumptionUpdate: { newHandle: "t2", resumable: true } });
  l.last().say(said("Pues mira"));
  l.last().say({ goAway: { timeLeft: "10s" } });
  assert.equal(l.socks.length, 1);
  l.last().say(turn);
  assert.equal(l.socks.length, 2);
  l.last().open();
  assert.equal(l.last().sent[0].setup.sessionResumption.handle, "t2");
});

test("why a call failed", () => {
  assert.equal(closeKind(1008, "API key not valid"), "key");
  assert.equal(closeKind(1008, "User location is not supported"), "region");
  assert.equal(closeKind(1008, "model not found"), "model");
  assert.equal(closeKind(1011, "You exceeded your current quota"), "rate");
  assert.equal(closeKind(1011, "billing account is out of credit"), "credit");
  assert.equal(closeKind(1011, ""), "server");
  assert.equal(closeKind(1006), "");
  const l = line();
  l.call.start(); l.last().open(); l.last().drop(1008, "API key expired");
  l.pass(60000);
  assert.deepEqual(l.failed(), ["key"]);
  assert.equal(l.socks.length, 1, "a refused key isn't tried again");
});

test("the key is tried before a call, in a header and not in the address", async () => {
  const yes = () => true; // (18 or older: callage.js)
  let asked;
  const ask = (status, text = "") => async (req) => { asked = req; return { status, text }; };
  assert.equal(await checkCallKey("made-up", ask(200), yes), "");
  assert.ok(!asked.url.includes("made-up"));
  assert.equal(asked.headers["x-goog-api-key"], "made-up");
  assert.equal(await checkCallKey("", ask(200), yes), "key");
  assert.equal(await checkCallKey("made-up", ask(400, "API key not valid. Please pass a valid API key."), yes), "key");
  assert.equal(await checkCallKey("made-up", ask(0), yes), "network");
  assert.equal(await checkCallKey("made-up", async () => { throw new Error("offline"); }, yes), "network");
});

test("the phone's own loudspeaker isn't taken for the learner, but speaking up is", () => {
  const gate = echoGate();
  const p = (n) => new Float32Array([n]);
  assert.equal(gate.take(p(1), 0.2, false).length, 1, "the AI is silent: everything goes out");
  for (let i = 0; i < 30; i++) assert.equal(gate.take(p(i), 0.02, true).length, 0, "its echo stays in");
  const out = gate.take(p(99), 0.3, true);
  assert.deepEqual(out.map((x) => x[0]), [26, 27, 28, 29, 99], "with the pieces just before, so the first word isn't cut");
  assert.equal(gate.take(p(100), 0.01, true).length, 1, "and the rest of the sentence");
});

test("small things: sound there and back, odd messages, the clock, carrying on", () => {
  const back = fromPcm(toPcm(new Float32Array([0, 0.5, -0.5, 2])));
  assert.ok(Math.abs(back[1] - 0.5) < 0.001 && Math.abs(back[2] + 0.5) < 0.001 && back[3] <= 1);
  assert.equal(readMessage("not json"), null);
  assert.deepEqual(readMessage("{}").audio, []);
  assert.deepEqual([7, 760, 3723].map(clock), ["0:07", "12:40", "1:02:03"]);
  assert.equal(carryOn("P", []), "P");
});

test("the call's instructions: no saving or export, since words are tapped on screen", () => {
  const made = (call) => buildPrompt(settle({}, { lang: "es" }), { lang: "es", rand: () => 0.3, call });
  assert.match(made(true), /This is a voice call/);
  assert.ok(!/SAVING WORDS|TAMKEEN WORDS/.test(made(true)));
  assert.match(made(false), /SAVING WORDS[\s\S]*TAMKEEN WORDS/);
});

test("the key box for calls says how to get a key, on the call's own screen and in Settings (the owner, 2026-12-24)", () => {
  const src = readFileSync(new URL("../../web/js/components/voicecall.js", import.meta.url), "utf8");
  const field = src.slice(src.indexOf("export function callKeyField"), src.indexOf("export function callKeyCard"));
  assert.match(field, /class="vc-gethelp">How to get a key</);
  assert.match(field, /showKeyHelpOver\("gemini", \{ guides: \{ gemini: KEY_GUIDES\.gemini \}/, "calls run on Gemini only: no other service's steps");
  assert.match(src, /const field = callKeyField\(/, "the call's screen shows that same box");
  assert.doesNotMatch(field, /\bfree\b/i);
});
