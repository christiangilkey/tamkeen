// "Talk in Tamkeen" (prototype voice_call; the owner, 2026-12-18): a voice call with the AI inside the app, through
// Google's Gemini Live API with the learner's own key for calls (setting call_key_gemini: its own key, never the
// definitions' one, and never used for anything but a call and the ideas shown during it). No screen and no sound here:
// the messages, the key check, what a failure was, the connection and its reconnecting. Tested in
// tests/js/voicecall.test.mjs with a pretend connection. The sound is in callaudio.js, the screen in
// components/voicecall.js.
//
// How it works, in plain words: the app opens one lasting connection (a WebSocket) straight from the learner's device
// to Google, sends the microphone's sound in small pieces, and gets the AI's voice and its words back as they come.
// Google notices by itself when the learner starts talking over the AI, and says "interrupted": the player then stops
// at once. The key travels in the connection's address, because a browser can't send it any other way: the address is
// never written to a log, a message or an error here.

import { callsOpenNow } from "./callage.js";
import { problemKind } from "./trouble.js";

export const CALL_KEY = "call_key_gemini";
export const CALL_MODEL = "gemini-live-1";
export const MIC_RATE = 16000;    // samples a second sent
export const VOICE_RATE = 24000;  // samples a second received
const HOST = "generativelanguage.googleapis.com";
const VOICE = "Kore";
const RETRY_SECONDS = [1, 2, 4];  // waits before each try to get a lost call back
const OPEN_SECONDS = 15;          // no answer to the first message for this long: not connected
export const KEEP_ALIVE_SECONDS = 30; // muted: a little silence this often (Google ends a call after 120 s of nothing)

// Tamkeen's language codes as the Live API writes them. Latin is spoken by the Italian voice, as everywhere in Tamkeen.
const CODES = { tl: "fil", pt: "pt-BR", zh: "zh-Hans", la: "it" };
/** The language the AI's voice speaks in. */
export const speechCode = (lang) => CODES[lang] || lang || "en";

/** How much of a call the AI remembers, in tokens (sound is 25 a second): past `trigger`, the oldest turns are dropped
 *  down to `keep`. */
export const CALL_MEMORY = { trigger: 8000, keep: 4000 };

/** The first message: which voice, which language, what to talk about. `handle`: to carry on a call that was cut.
 *  `mine`: write down what the learner says too (prototype "call_script"). */
export function setupMessage({ lang, prompt, handle = "", mine = false } = {}) {
  return { setup: {
    model: `models/${CALL_MODEL}`,
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } }, languageCode: speechCode(lang) },
    },
    systemInstruction: { parts: [{ text: String(prompt || "") }] },
    // A learner stops to think: wait a little longer than usual before taking their turn as over.
    realtimeInputConfig: { automaticActivityDetection: { endOfSpeechSensitivity: "END_SENSITIVITY_LOW", silenceDurationMs: 800 } },
    outputAudioTranscription: {},
    // (No language named: Google's guide documents a language hint for its transcription models only, not for this one.)
    ...(mine ? { inputAudioTranscription: {} } : {}),
    // Without it a call ends after 15 minutes. Google charges every turn for all that the AI still remembers, so it keeps
    // only the last 2 to 3 minutes of talk (the owner, 2026-12-20: about $0.60-0.75 for 10 minutes instead of $1-1.40);
    // the instructions themselves are always kept.
    contextWindowCompression: { triggerTokens: CALL_MEMORY.trigger, slidingWindow: { targetTokens: CALL_MEMORY.keep } },
    sessionResumption: handle ? { handle } : {},
  } };
}

/** The instructions again for a call that had to start afresh: where the talk had got to. */
export function carryOn(prompt, lines) {
  const said = (lines || []).map((l) => String(l || "").trim()).filter(Boolean).slice(-6);
  if (!said.length) return prompt;
  return `${prompt}\n\nThe call was cut off for a moment. What you had said last, oldest first:\n${said.join("\n")}\n\nCarry on from there: don't greet me again and don't start over.`;
}

/** Bytes to the text form the messages need, and back. */
export function toBase64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
export function fromBase64(text) {
  const s = atob(text);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

/** A piece of sound as 16-bit numbers (what the API sends and takes), and back. */
export function toPcm(samples) {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    out[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
  }
  return new Uint8Array(out.buffer);
}
export function fromPcm(bytes) {
  const n = bytes.length >> 1;
  const view = new DataView(bytes.buffer, bytes.byteOffset, n * 2);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = view.getInt16(i * 2, true) / 0x8000;
  return out;
}

/** What a message from the AI holds: {ready, audio: [bytes], said, heard, interrupted, written, done, handle, leaving}.
 *  `heard`: the learner's own words, when the call asked for them. `written`: all the words of its turn have come (none come
 *  after it); `done` follows only when the voice would have finished saying them. */
export function readMessage(raw) {
  let m = raw;
  if (typeof raw === "string") { try { m = JSON.parse(raw); } catch { return null; } }
  if (!m || typeof m !== "object") return null;
  const c = m.serverContent || {};
  const audio = [];
  for (const p of (c.modelTurn && c.modelTurn.parts) || []) {
    const d = p && p.inlineData;
    if (d && d.data && /^audio\/pcm/i.test(d.mimeType || "audio/pcm")) { try { audio.push(fromBase64(d.data)); } catch { /* a damaged piece: skipped */ } }
  }
  const r = m.sessionResumptionUpdate;
  return {
    ready: !!m.setupComplete,
    audio,
    said: String((c.outputTranscription && c.outputTranscription.text) || ""),
    heard: String((c.inputTranscription && c.inputTranscription.text) || ""),
    interrupted: !!c.interrupted,
    written: !!c.generationComplete,
    done: !!c.turnComplete,
    handle: r && r.resumable !== false && r.newHandle ? String(r.newHandle) : "",
    leaving: !!m.goAway,
    usage: m.usageMetadata || null,
  };
}

/**
 * Why the connection closed, as a kind of trouble.js ("" = only a lost connection, worth trying again). The reason text
 * is Google's, short and not always there.
 */
export function closeKind(code, reason = "") {
  const why = String(reason || "");
  if (/inactivity/i.test(why)) return "";
  if (code === 1008) return /region|location|country/i.test(why) ? "region" : /model|not found/i.test(why) ? "model" : /quota|billing|limit/i.test(why) ? limitKind(why) : "key";
  if (code === 1007) return /api[ _-]?key/i.test(why) ? "key" : /region|location|country/i.test(why) ? "region" : /model/i.test(why) ? "model" : "other";
  if (code === 1011 || code === 1013) return /quota|billing|limit|exhausted|429/i.test(why) ? limitKind(why) : "server";
  return "";
}
const limitKind = (why) => (/billing|credit|spend/i.test(why) ? "credit" : "rate");

/**
 * Can this key make a call? Asks Google about the one model calls use, which costs nothing. `ask(req)` sends a request
 * and gives {status, text} (status 0 = no answer). "" = yes, else the kind of failure. `allowed`: the age check
 * (callage.js); without it nothing is asked of Google at all ("age").
 */
export async function checkCallKey(key, ask, allowed = callsOpenNow) {
  if (!allowed()) return "age";
  if (!key) return "key";
  let res;
  try { res = await ask({ url: `https://${HOST}/v1beta/models/${CALL_MODEL}`, headers: { "x-goog-api-key": key } }); }
  catch { res = { status: 0, text: "" }; }
  if (res.status >= 200 && res.status < 300) return "";
  return problemKind(res.status, res.text);
}

/** Minutes and seconds of a call: "0:07", "12:40", "1:02:03". */
export function clock(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const two = (n) => String(n).padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}

/**
 * The learner's voice, or only the phone's own loudspeaker heard by its microphone? While the AI talks, a piece goes out
 * only when it is clearly louder than that echo has been; otherwise silence goes in its place, so the AI never
 * interrupts itself. When somebody does speak up, the pieces just before (`keep` of them) go out too, so the first
 * word isn't cut. `take(piece, loud, talking)` gives the pieces to send.
 */
export function echoGate({ times = 2.2, floor = 0.03, keep = 4, hold = 8 } = {}) {
  let echo = 0;    // how loud the AI's own voice comes back, learnt as it talks
  let open = 0;    // pieces still let through after the last loud one
  let held = [];
  return {
    take(piece, loud, talking) {
      if (!talking) { held = []; open = 0; return [piece]; }
      if (loud > Math.max(floor, echo * times)) {
        open = hold;
        const out = [...held, piece];
        held = [];
        return out;
      }
      if (open > 0) { open--; return [piece]; }
      echo = echo ? echo * 0.95 + loud * 0.05 : loud;
      held.push(piece);
      if (held.length > keep) held.shift();
      return [];
    },
    reset() { held = []; open = 0; },
  };
}

/**
 * One call. `on`: what happens, for the screen: state(name) with "connecting", "talking", "lost" (trying again) or
 * "ended"; audio(bytes); said(text); interrupted(); written() when all the words of a turn are here; turn() when the AI has finished saying it; usage(u); failed(kind); and with
 * `mine`, heard(text): what the learner said, in pieces, in no promised order with the rest (Google's reference says so).
 * `allowed`: the age check (callage.js), asked before every connection, the reconnecting ones too: without a yes there is
 * no connection, and the call fails with "age". It, `Socket`, `wait` and `stop` are the real ones unless a test gives others.
 */
export function makeCall({ key, lang, prompt, mine = false, on = {}, allowed = callsOpenNow, Socket = globalThis.WebSocket, wait = (fn, ms) => setTimeout(fn, ms), stop = (id) => clearTimeout(id) }) {
  const tell = (name, ...a) => { try { on[name] && on[name](...a); } catch (e) { console.error(e); } };
  let ws = null;
  let ready = false;
  let over = false;
  let begun = false;    // the AI has been asked to speak first
  let handle = "";      // Google's ticket to carry on the same talk over a new connection
  let tries = 0;
  let timer = 0;
  let leaving = false;  // Google is about to close this connection: change over when the turn is finished
  let muted = false;
  let alive = 0;
  let line = "";
  const lines = [];

  const send = (msg) => { if (ws && ready && ws.readyState === 1) { ws.send(JSON.stringify(msg)); return true; } return false; };
  const sound = (bytes) => send({ realtimeInput: { audio: { data: toBase64(bytes), mimeType: `audio/pcm;rate=${MIC_RATE}` } } });
  const endLine = () => { if (line.trim()) { lines.push(line.trim()); if (lines.length > 12) lines.shift(); } line = ""; };

  function drop(sock) {
    if (!sock) return;
    sock.onopen = sock.onmessage = sock.onclose = sock.onerror = null;
    try { sock.close(1000); } catch { /* already closed */ }
  }

  function open() {
    stop(timer);
    if (!allowed()) { finish("age"); return; }
    ready = false;
    leaving = false;
    let sock;
    // (Never shown or logged: the key is in it.)
    try { sock = new Socket(`wss://${HOST}/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(key)}`); }
    catch { again(); return; }
    ws = sock;
    sock.binaryType = "arraybuffer";
    const resumed = handle;
    sock.onopen = () => sock.send(JSON.stringify(setupMessage({ lang, prompt: resumed ? prompt : carryOn(prompt, lines), handle: resumed, mine })));
    sock.onmessage = (e) => {
      const text = typeof e.data === "string" ? e.data : new TextDecoder().decode(e.data);
      hear(readMessage(text));
    };
    sock.onclose = (e) => closed(e.code, e.reason, resumed);
    timer = wait(() => { drop(sock); if (ws === sock) { ws = null; closed(1006, "", resumed); } }, OPEN_SECONDS * 1000);
  }

  function hear(m) {
    if (!m || over) return;
    if (m.handle) handle = m.handle;
    if (m.usage) tell("usage", m.usage);
    if (m.ready) {
      stop(timer);
      ready = true;
      tell("state", "talking");
      if (!begun) { begun = true; send({ realtimeInput: { text: "Begin." } }); }
      else if (!handle) send({ realtimeInput: { text: "I'm back. Carry on." } });
    }
    if (m.interrupted) { endLine(); tell("interrupted"); }
    if (m.heard && mine) tell("heard", m.heard);
    if (m.said) { line += m.said; tell("said", m.said); }
    for (const a of m.audio) tell("audio", a);
    if (m.written) tell("written");
    if (m.done) { tries = 0; endLine(); tell("turn"); } // (only now: a connection that opens and drops at once isn't tried for ever)
    if (m.leaving) leaving = true;
    if (leaving && (m.done || m.interrupted || m.leaving && !line)) changeOver();
  }

  // Google closes a long call's connection now and then; a new one carries on the same talk.
  function changeOver() {
    const old = ws;
    ws = null;
    drop(old);
    open();
  }

  function closed(code, reason, resumed) {
    if (over) return;
    stop(timer);
    ws = null;
    ready = false;
    const kind = closeKind(code, reason);
    if (resumed && kind && kind !== "key") { handle = ""; again(); return; } // the ticket was too old: start afresh instead
    if (kind) { finish(kind); return; }
    again();
  }

  function again() {
    if (over) return;
    if (tries >= RETRY_SECONDS.length) { finish("network"); return; }
    endLine();
    tell("state", begun ? "lost" : "connecting");
    const ms = RETRY_SECONDS[tries++] * 1000;
    if (tries > 1) handle = "";
    timer = wait(open, ms);
  }

  function finish(kind) {
    if (over) return;
    over = true;
    stop(timer);
    stop(alive);
    drop(ws);
    ws = null;
    if (kind) tell("failed", kind);
    tell("state", "ended");
  }

  function keepAlive() {
    stop(alive);
    if (!muted || over) return;
    alive = wait(() => { sound(new Uint8Array(3200)); send({ realtimeInput: { audioStreamEnd: true } }); keepAlive(); }, KEEP_ALIVE_SECONDS * 1000);
  }

  return {
    start() { tell("state", "connecting"); open(); },
    /** A piece of the microphone (16-bit, MIC_RATE). Nothing goes out while muted or not connected. */
    speak(bytes) { if (!muted && !over) sound(bytes); },
    mute(yes) {
      if (muted === !!yes) return;
      muted = !!yes;
      if (muted) send({ realtimeInput: { audioStreamEnd: true } });
      keepAlive();
    },
    /** The device came back from sleep or got its connection back: don't wait for the old one to notice. */
    nudge() { if (!over && !ws) { tries = 0; open(); } },
    hangUp() { finish(""); },
    get over() { return over; },
    lines: () => (line.trim() ? [...lines, line.trim()] : [...lines]),
  };
}
