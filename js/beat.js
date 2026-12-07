// Tempo detection from the microphone: spectral-flux onset envelope (100 Hz) ->
// autocorrelation with harmonic support and a tempo prior -> BPM, confidence and beat phase.
export class BeatDetector {
  constructor() {
    this.running = false;
    this.rate = 100; // envelope samples per second
    this.env = []; // onset strength
    this.times = []; // ctx time of each sample
    this.listeners = new Set();
    this.bpmHist = [];
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(ev) { for (const fn of this.listeners) fn(ev); }
  start(ctx, source) {
    if (this.running) return;
    this.ctx = ctx;
    this.an = ctx.createAnalyser();
    this.an.fftSize = 1024;
    this.an.smoothingTimeConstant = 0;
    source.connect(this.an);
    this.src = source;
    this.spec = new Float32Array(this.an.frequencyBinCount);
    this.prev = null;
    this.env = []; this.times = []; this.bpmHist = [];
    this.lastT = 0;
    this.running = true;
    this.timer = setInterval(() => this.frame(), 1000 / this.rate);
    this.est = setInterval(() => this.estimate(), 300);
  }
  stop() {
    if (!this.running) return;
    this.running = false;
    clearInterval(this.timer); clearInterval(this.est);
    try { this.src.disconnect(this.an); } catch (e) { /* ignore */ }
  }
  frame() {
    const t = this.ctx.currentTime;
    if (t - this.lastT < 0.5 / this.rate) return;
    this.lastT = t;
    this.an.getFloatFrequencyData(this.spec);
    const n = this.spec.length;
    // log-compressed magnitudes, 30 Hz .. 8 kHz
    const sr = this.ctx.sampleRate;
    const lo = Math.max(1, Math.floor((30 / sr) * this.an.fftSize)), hi = Math.min(n, Math.ceil((8000 / sr) * this.an.fftSize));
    const cur = new Float32Array(hi - lo);
    let flux = 0, level = 0;
    for (let i = lo; i < hi; i++) {
      const db = Math.max(-100, this.spec[i]);
      const m = Math.log1p(Math.pow(10, db / 20) * 1000);
      cur[i - lo] = m; level += m;
      if (this.prev) { const d = m - this.prev[i - lo]; if (d > 0) flux += d; }
    }
    this.prev = cur;
    this.env.push(flux / (hi - lo));
    this.times.push(t);
    const max = this.rate * 12;
    if (this.env.length > max) { this.env.splice(0, this.env.length - max); this.times.splice(0, this.times.length - max); }
    this.emit({ type: 'level', level: level / (hi - lo), flux });
  }
  estimate() {
    const N = this.env.length;
    if (N < this.rate * 3) { this.emit({ type: 'tempo', bpm: null, conf: 0, progress: N / (this.rate * 3) }); return; }
    // detrend: subtract a moving average, half-wave rectify
    const e = new Float32Array(N);
    const w = 8;
    let acc = 0;
    for (let i = 0; i < N; i++) {
      acc += this.env[i];
      if (i >= w) acc -= this.env[i - w];
      const avg = acc / Math.min(i + 1, w);
      e[i] = Math.max(0, this.env[i] - avg);
    }
    const mean = e.reduce((a, b) => a + b, 0) / N;
    for (let i = 0; i < N; i++) e[i] -= mean;
    const ac = (lag) => { let s = 0; for (let i = lag; i < N; i++) s += e[i] * e[i - lag]; return s / (N - lag); };
    const r0 = ac(0) || 1;
    const minLag = Math.floor((60 / 220) * this.rate), maxLag = Math.ceil((60 / 45) * this.rate);
    const R = new Float32Array(maxLag * 2 + 2);
    for (let l = 1; l < R.length && l < N - 1; l++) R[l] = ac(l) / r0;
    let best = -Infinity, bl = 0;
    for (let l = minLag; l <= maxLag; l++) {
      const bpm = (60 * this.rate) / l;
      const prior = Math.exp(-(Math.log2(bpm / 110) ** 2) / (2 * 0.55 ** 2));
      const s = (R[l] + 0.5 * (R[2 * l] || 0) + 0.25 * (R[Math.round(l / 2)] || 0)) * (0.55 + 0.45 * prior);
      if (s > best) { best = s; bl = l; }
    }
    // parabolic refinement
    const a = R[bl - 1], b = R[bl], c = R[bl + 1];
    const den = a - 2 * b + c;
    const lag = bl + (den ? (0.5 * (a - c)) / den : 0);
    let bpm = (60 * this.rate) / lag;
    const conf = Math.max(0, Math.min(1, b * 2.2));
    this.bpmHist.push(bpm);
    if (this.bpmHist.length > 7) this.bpmHist.shift();
    const sorted = [...this.bpmHist].sort((x, y) => x - y);
    bpm = sorted[sorted.length >> 1];
    // beat phase: comb over the last few seconds
    const L = (60 * this.rate) / bpm;
    let bp = 0, bs = -Infinity;
    for (let ph = 0; ph < L; ph++) {
      let s = 0;
      for (let k = N - 1 - ph; k >= Math.max(0, N - this.rate * 6); k -= L) s += e[Math.round(k)] || 0;
      if (s > bs) { bs = s; bp = ph; }
    }
    const lastBeat = this.times[N - 1 - bp];
    this.emit({ type: 'tempo', bpm: Math.round(bpm * 10) / 10, conf, lastBeat, period: 60 / bpm, progress: 1 });
  }
}
