// Runs in the audio thread: microphone and the app's own sound, sample by sample side by side,
// brought down to about 16 kHz and handed to the worker in blocks of 256.
class MicTap extends AudioWorkletProcessor {
  constructor() {
    super(); this.D = Math.max(1, Math.round(sampleRate / 16000)); const T = 16 * this.D + 1, c = 0.44 / this.D; this.T = T;
    this.h = Float32Array.from({ length: T }, (_, i) => { const x = i - (T - 1) / 2, s = x ? Math.sin(2 * Math.PI * c * x) / (Math.PI * x) : 2 * c; return s * (0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (T - 1))); });
    this.a = new Float32Array(T * 2); this.b = new Float32Array(T * 2); this.w = 0; this.k = 0; this.m = new Float32Array(256); this.r = new Float32Array(256); this.n = 0; this.out = null; this.on = true;
    this.port.onmessage = ({ data: d }) => { if (d.port) this.out = d.port; if (d.stop) this.on = false; };
  }
  process(inp) {
    const mix = (c, i) => { let s = 0; if (c) for (const x of c) s += x[i] || 0; return c && c.length ? s / c.length : 0; }, { T, D } = this, len = 128;
    for (let i = 0; i < len; i++) {
      const w = this.w; this.a[w] = this.a[w + T] = mix(inp[0], i); this.b[w] = this.b[w + T] = mix(inp[1], i); this.w = (w + 1) % T;
      if (++this.k < D) continue; this.k = 0; let x = 0, y = 0; for (let j = 0, q = this.w; j < T; j++, q++) { x += this.h[j] * this.a[q]; y += this.h[j] * this.b[q]; }
      this.m[this.n] = x; this.r[this.n] = y; if (++this.n === 256) { this.n = 0; if (this.out) this.out.postMessage({ m: this.m, r: this.r, t: currentTime + (i - T / 2) / sampleRate }); }
    }
    return this.on;
  }
}
registerProcessor('mic-tap', MicTap);
