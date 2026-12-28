// The sound of a call in Tamkeen (voicecall.js): the learner's microphone going out, the AI's voice coming in and
// playing without gaps, stopped at once when the learner talks over it. `callAudio()` must be made inside the tap that
// starts the call: iPhones only let sound start from a tap.

import { MIC_RATE, VOICE_RATE, echoGate, fromPcm, toPcm } from "./voicecall.js";
import { appOut } from "./appvolume.js";

const LEAD = 0.12; // seconds of the AI's voice kept in hand, so a slow moment on the network isn't heard

export function callAudio({ onPiece, onLevel = () => {}, onLost = () => {} } = {}) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  ctx.resume().catch(() => {});
  const out = ctx.createGain();
  out.connect(appOut(ctx)); // (the app's own volume slider counts here too)
  const gate = echoGate();
  const playing = new Set();
  let until = 0;       // when the last piece of the AI's voice ends
  let stream = null;
  let node = null;
  let muted = false;
  let hushed = 0;      // till when the app itself is saying a word the learner tapped
  let shut = false;

  const talking = () => until > ctx.currentTime - 0.15; // (a moment after: the room still rings)

  async function mic() {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    if (shut) { stopTracks(); return; }
    for (const track of stream.getAudioTracks()) track.onended = () => { if (!shut) onLost(); };
    await ctx.audioWorklet.addModule(new URL("./callworklet.js", import.meta.url));
    if (shut) return;
    const src = ctx.createMediaStreamSource(stream);
    node = new AudioWorkletNode(ctx, "call-mic", { numberOfOutputs: 1 });
    node.port.onmessage = ({ data }) => {
      if (shut) return;
      onLevel(muted ? 0 : data.loud);
      if (muted) return;
      const pieces = ctx.currentTime < hushed ? [] : gate.take(data.samples, data.loud, talking());
      // While the AI talks and nobody speaks over it, silence goes out: Google still hears that the line is open.
      if (!pieces.length) onPiece(new Uint8Array(data.samples.length * 2));
      for (const p of pieces) onPiece(toPcm(p));
    };
    src.connect(node);
    // Some browsers only run a node that leads somewhere: it leads to the speaker, silent.
    const silent = ctx.createGain();
    silent.gain.value = 0;
    node.connect(silent).connect(appOut(ctx));
  }
  const stopTracks = () => { if (stream) for (const t of stream.getTracks()) { t.onended = null; t.stop(); } stream = null; };

  return {
    rate: MIC_RATE,
    mic,
    play(bytes) {
      if (shut) return;
      const samples = fromPcm(bytes);
      if (!samples.length) return;
      const buf = ctx.createBuffer(1, samples.length, VOICE_RATE);
      buf.copyToChannel(samples, 0);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(out);
      if (until < ctx.currentTime + 0.02) until = ctx.currentTime + LEAD;
      src.start(until);
      until += buf.duration;
      playing.add(src);
      src.onended = () => playing.delete(src);
    },
    /** The learner spoke over the AI: what it was still going to say is dropped. */
    hush() {
      for (const s of playing) { s.onended = null; try { s.stop(); } catch { /* not started */ } }
      playing.clear();
      until = 0;
      gate.reset();
    },
    talking: () => until > ctx.currentTime,
    mute(yes) { muted = !!yes; gate.reset(); if (stream) for (const t of stream.getAudioTracks()) t.enabled = !muted; },
    /** The app is about to say `text` itself: the AI must not take that for the learner. */
    sayingWord(text) { hushed = ctx.currentTime + 0.8 + text.length * 0.1; },
    wake() { if (!shut && ctx.state !== "running") ctx.resume().catch(() => {}); },
    /** The microphone stopped (a phone call, sleep): is it still there? */
    micAlive: () => !!stream && stream.getAudioTracks().some((t) => t.readyState === "live"),
    /** The device itself gives no sound: the microphone is gone, or switched off outside Tamkeen. */
    micOff: () => !!stream && !stream.getAudioTracks().some((t) => t.readyState === "live" && !t.muted),
    async remic() { if (shut) return; stopTracks(); if (node) { node.port.onmessage = null; node.disconnect(); node = null; } await mic(); if (muted) this.mute(true); },
    close() {
      shut = true;
      stopTracks();
      for (const s of playing) { try { s.stop(); } catch { /* not started */ } }
      playing.clear();
      if (node) { node.port.onmessage = null; node.disconnect(); }
      ctx.close().catch(() => {});
    },
  };
}
