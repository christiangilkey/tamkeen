// The microphone meter on a voice call's screen (prototype "call_mic_meter"; the owner, 2026-12-26: "if you're giving audio,
// it'll go up and down, so that way you know that your mic is actually working"). Five small bars, each one short moment of
// what the microphone just heard, the newest at the end. They move only when sound arrives: nothing here is made up, so
// flat bars mean the microphone gives no sound. The loudness is the one callworklet.js already measures for the call: no
// second microphone. micMeter() has no page in it (tests/js/micmeter.test.mjs); meterView() draws it.

export const BARS = 5;
const QUIET_DB = -48;      // a quiet room and below: flat
const LOUD_DB = -14;       // close, clear speech: full height
const DEAD = 1e-4;         // a microphone that works never stays this quiet: there is always a little hiss
const PIECES = 2;          // pieces of 40 ms to a bar
const PIECES_CALM = 6;     // ... for people who asked their device for less motion
// How long the learner's own turn may stay without any sound before Tamkeen says so. Short when the device itself says
// that the microphone is off, longer once the microphone has been heard: some phones send nothing at all while nobody
// speaks, and a learner may be thinking.
export const WAIT_MS = { off: 3000, never: 6000, heard: 12000 };

/** How high a bar stands for this loudness (RMS, 0 to 1): 0 to 1, in the steps an ear hears. */
export function height(rms) {
  if (!(rms > 0)) return 0;
  return Math.min(1, Math.max(0, (20 * Math.log10(rms) - QUIET_DB) / (LOUD_DB - QUIET_DB)));
}

export function micMeter({ calm = false } = {}) {
  let bars = Array(BARS).fill(0);
  let peak = 0, pieces = 0;
  let sound = false, known = false, still = 0, last = 0;
  return {
    get bars() { return bars; },
    /** One piece from the microphone. Says whether the bars changed. */
    push(rms) {
      if (rms > DEAD) sound = known = true;
      peak = Math.max(peak, height(rms));
      if (++pieces < (calm ? PIECES_CALM : PIECES)) return false;
      const moved = peak > 0 || bars.some((b) => b > 0);
      bars = [...bars.slice(1), peak];
      peak = 0; pieces = 0;
      return moved;
    },
    /**
     * Every moment of the call: is the microphone giving nothing? `yours`: it is the learner's turn; `muted`: they muted
     * it themselves; `off`: the device says the microphone gives nothing.
     */
    unheard(now, { yours = true, muted = false, off = false } = {}) {
      const passed = last ? Math.min(1000, Math.max(0, now - last)) : 0;
      last = now;
      if (sound || muted) still = 0;
      else if (yours) still += passed;
      sound = false;
      return !muted && still >= (off ? WAIT_MS.off : known ? WAIT_MS.heard : WAIT_MS.never);
    },
    /** Muted, unmuted, or another microphone: the bars lie flat and the wait starts again. */
    clear({ mic = false } = {}) { bars = Array(BARS).fill(0); peak = 0; pieces = 0; still = 0; sound = false; if (mic) known = false; },
  };
}

/** The bars on the screen. `level(rms)`: a piece from the microphone; `clear()`: flat. */
export function meterView(noMic) {
  const calm = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const meter = micMeter({ calm });
  const el = document.createElement("span");
  el.className = "vc-meter";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<span class="vc-meter-bars">${"<i></i>".repeat(BARS)}</span>${noMic}`;
  const all = [...el.querySelectorAll("i")];
  const draw = () => meter.bars.forEach((b, i) => { all[i].style.height = `${Math.round(16 + b * 84)}%`; });
  draw();
  return {
    el,
    level(rms) { if (meter.push(rms) && !document.hidden) draw(); },
    unheard: meter.unheard,
    clear(o) { meter.clear(o); draw(); },
  };
}
