// Microphone pitch detection (McLeod Pitch Method) for tuner, intonation trace and sung input.
import { openMic } from './mikro.js';

export function detectPitch(buf, sr, minF = 60, maxF = 1400, gate = 0.008) {
  const n = buf.length;
  let rms = 0;
  for (let i = 0; i < n; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / n);
  if (rms < gate) return { freq: 0, clarity: 0, rms };
  const minTau = Math.max(2, Math.floor(sr / maxF));
  const maxTau = Math.min(Math.floor(n / 2), Math.ceil(sr / minF));
  const nsdf = new Float32Array(maxTau + 1);
  const W = n - maxTau;
  for (let tau = minTau - 1; tau <= maxTau; tau++) {
    let acf = 0, m = 0;
    for (let i = 0; i < W; i++) {
      const a = buf[i], b = buf[i + tau];
      acf += a * b;
      m += a * a + b * b;
    }
    nsdf[tau] = m > 0 ? (2 * acf) / m : 0;
  }
  // collect key maxima between positive zero crossings
  const peaks = [];
  let tau = minTau;
  while (tau < maxTau && nsdf[tau] > 0) tau++; // skip initial positive lobe
  while (tau < maxTau) {
    while (tau < maxTau && nsdf[tau] <= 0) tau++;
    let best = -1, bt = -1;
    while (tau < maxTau && nsdf[tau] > 0) {
      if (nsdf[tau] > best) { best = nsdf[tau]; bt = tau; }
      tau++;
    }
    if (bt > 0) peaks.push(bt);
  }
  if (!peaks.length) return { freq: 0, clarity: 0, rms };
  const top = Math.max(...peaks.map((p) => nsdf[p]));
  const pick = peaks.find((p) => nsdf[p] >= 0.88 * top);
  const a = nsdf[pick - 1], b = nsdf[pick], c = nsdf[pick + 1] ?? b;
  const den = a - 2 * b + c;
  const shift = den ? (0.5 * (a - c)) / den : 0;
  return { freq: sr / (pick + shift), clarity: b, rms };
}

export class PitchInput {
  constructor() {
    this.ctx = null;
    this.stream = null;
    this.running = false;
    this.listeners = new Set();
    this.a4 = 440;
    this.minClarity = 0.86;
    this.past = null; // pastSpeaker in eigenton.js
    this.gate = 0.008; // quieter than this is silence
    this.history = []; // recent midiFloat
    this.stableMidi = null;
    this.candidate = null;
    this.candCount = 0;
    this.silentFrames = 0;
  }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(ev) { for (const fn of this.listeners) fn(ev); }

  async start(ctx) {
    if (this.running) return;
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Mikrofon wird von diesem Browser nicht unterstützt.');
    this.stream = await openMic(); if (typeof ctx === 'function') ctx = ctx(); // iOS: only now is it clear which one
    this.ctx = ctx;
    this.src = ctx.createMediaStreamSource(this.stream);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.src.connect(this.analyser);
    this.buf = new Float32Array(this.analyser.fftSize);
    this.running = true;
    this.loop();
    this.emit({ type: 'state', running: true });
  }

  stop() {
    this.running = false; if (this.past) this.past.drop();
    cancelAnimationFrame(this.raf);
    try { this.src?.disconnect(); } catch (e) { /* ignore */ }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    if (this.stableMidi != null) this.emit({ type: 'noteoff', midi: this.stableMidi });
    this.stableMidi = null;
    this.emit({ type: 'state', running: false });
  }

  midiOf(freq) { return 69 + 12 * Math.log2(freq / this.a4); }

  loop() {
    if (!this.running) return;
    this.raf = requestAnimationFrame(() => this.loop());
    this.analyser.getFloatTimeDomainData(this.buf);
    const { freq, clarity, rms, least = this.minClarity } = (this.past && this.past.hear(this.stream)) || detectPitch(this.buf, this.ctx.sampleRate, 60, 1400, this.gate); // past: without the app's own sound
    const t = performance.now();
    if (freq > 0 && clarity >= least) {
      const mf = this.midiOf(freq);
      this.history.push(mf);
      if (this.history.length > 5) this.history.shift();
      const sorted = [...this.history].sort((x, y) => x - y);
      const med = sorted[sorted.length >> 1];
      const midi = Math.round(med);
      const cents = (med - midi) * 100;
      this.silentFrames = 0;
      this.emit({ type: 'pitch', t, freq, midiFloat: med, midi, cents, clarity, rms });
      // stable note detection (debounced) -> note events
      if (midi === this.candidate) this.candCount++;
      else { this.candidate = midi; this.candCount = 1; }
      if (this.candCount >= 4 && midi !== this.stableMidi) {
        if (this.stableMidi != null) this.emit({ type: 'noteoff', midi: this.stableMidi });
        this.stableMidi = midi;
        this.emit({ type: 'noteon', midi, cents });
      }
    } else {
      this.silentFrames++;
      this.emit({ type: 'pitch', t, freq: 0, midiFloat: null, clarity, rms });
      if (this.silentFrames > 6) {
        this.history = [];
        this.candidate = null;
        if (this.stableMidi != null) { this.emit({ type: 'noteoff', midi: this.stableMidi }); this.stableMidi = null; }
      }
    }
  }
}
