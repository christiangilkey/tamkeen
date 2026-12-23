// The microphone's sound during a call in Tamkeen (callaudio.js), taken piece by piece on the browser's sound thread,
// brought down to the 16,000 samples a second the AI takes, and handed on every 40 ms with how loud it was.
const RATE = 16000;
const PIECE = 640; // 40 ms

class CallMic extends AudioWorkletProcessor {
  constructor() {
    super();
    this.step = sampleRate / RATE;
    this.sum = 0;
    this.count = 0;
    this.next = this.step;
    this.seen = 0;
    this.out = new Float32Array(PIECE);
    this.at = 0;
  }

  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      // Each sample sent is the average of the ones it stands for, which also keeps hiss out.
      this.sum += ch[i];
      this.count++;
      this.seen++;
      while (this.seen >= this.next) {
        this.out[this.at++] = this.count ? this.sum / this.count : ch[i];
        this.sum = 0;
        this.count = 0;
        this.next += this.step;
        if (this.at === PIECE) {
          let s = 0;
          for (const v of this.out) s += v * v;
          this.port.postMessage({ samples: this.out, loud: Math.sqrt(s / PIECE) }, [this.out.buffer]);
          this.out = new Float32Array(PIECE);
          this.at = 0;
        }
      }
    }
    if (this.seen > 1e6) { this.next -= this.seen; this.seen = 0; }
    return true;
  }
}
registerProcessor("call-mic", CallMic);
