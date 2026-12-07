// Cantoro tuner: high-resolution pitch tracking (own analyser, large window for bass),
// instrument presets with string auto-detection, temperaments, transposing instruments.
import { detectPitch } from './pitch.js';
import { TEMPERAMENTS } from './audio.js';

export const TUNINGS = [
  { id: 'chrom', name: 'Chromatisch', group: 'Allgemein', strings: null },
  { id: 'gtr', name: 'Standard E A D G H E', group: 'Gitarre', strings: [40, 45, 50, 55, 59, 64], inst: 'guitar' },
  { id: 'gtrDropD', name: 'Drop D (D A D G H E)', group: 'Gitarre', strings: [38, 45, 50, 55, 59, 64], inst: 'guitar' },
  { id: 'gtrEb', name: 'Halbton tiefer (Es)', group: 'Gitarre', strings: [39, 44, 49, 54, 58, 63], inst: 'guitar' },
  { id: 'gtrD', name: 'Ganzton tiefer (D)', group: 'Gitarre', strings: [38, 43, 48, 53, 57, 62], inst: 'guitar' },
  { id: 'gtrDADGAD', name: 'DADGAD', group: 'Gitarre', strings: [38, 45, 50, 55, 57, 62], inst: 'guitar' },
  { id: 'gtrOpenG', name: 'Open G (D G D G H D)', group: 'Gitarre', strings: [38, 43, 50, 55, 59, 62], inst: 'guitar' },
  { id: 'gtrOpenD', name: 'Open D (D A D Fis A D)', group: 'Gitarre', strings: [38, 45, 50, 54, 57, 62], inst: 'guitar' },
  { id: 'gtrDropC', name: 'Drop C (C G C F A D)', group: 'Gitarre', strings: [36, 43, 48, 53, 57, 62], inst: 'guitar' },
  { id: 'gtr12', name: 'Nashville / 12-saitig hohe Oktave', group: 'Gitarre', strings: [52, 57, 62, 67, 59, 64], inst: 'guitar' },
  { id: 'bass4', name: 'E-Bass 4 (E A D G)', group: 'Bass', strings: [28, 33, 38, 43], inst: 'guitar' },
  { id: 'bass5', name: 'E-Bass 5 (H E A D G)', group: 'Bass', strings: [23, 28, 33, 38, 43], inst: 'guitar' },
  { id: 'uke', name: 'Ukulele (G C E A)', group: 'Weitere', strings: [67, 60, 64, 69], inst: 'guitar' },
  { id: 'ukeBari', name: 'Bariton-Ukulele (D G H E)', group: 'Weitere', strings: [50, 55, 59, 64], inst: 'guitar' },
  { id: 'mando', name: 'Mandoline (G D A E)', group: 'Weitere', strings: [55, 62, 69, 76], inst: 'guitar' },
  { id: 'violin', name: 'Violine (G D A E)', group: 'Streicher', strings: [55, 62, 69, 76], inst: 'strings' },
  { id: 'viola', name: 'Viola (C G D A)', group: 'Streicher', strings: [48, 55, 62, 69], inst: 'strings' },
  { id: 'cello', name: 'Cello (C G D A)', group: 'Streicher', strings: [36, 43, 50, 57], inst: 'strings' },
  { id: 'dbass', name: 'Kontrabass (E A D G)', group: 'Streicher', strings: [28, 33, 38, 43], inst: 'strings' },
];
export const TRANSPOSE = [
  { id: 0, name: 'C (klingend)' }, { id: -2, name: 'B (Klarinette, Trompete, Tenorsax)' },
  { id: -9, name: 'Es (Altsax, Es-Klarinette)' }, { id: -7, name: 'F (Horn, Englischhorn)' }, { id: -3, name: 'A (A-Klarinette)' },
];
export const RESPONSE = { fast: { win: 3, name: 'Schnell' }, normal: { win: 7, name: 'Normal' }, precise: { win: 15, name: 'Präzise (ruhig)' } };

// target frequency of a midi note with A4, temperament (built on root) and global offset in cents
export function targetFreq(midi, { a4 = 440, temper = 'equal', root = 0, offset = 0 } = {}) {
  const t = (TEMPERAMENTS.find((x) => x.id === temper) || TEMPERAMENTS[0]).c;
  const raw = Array.from({ length: 12 }, (_, pc) => t[(pc - root + 12) % 12]);
  const off = raw[((midi % 12) + 12) % 12] - raw[9];
  return a4 * Math.pow(2, (midi - 69) / 12 + (off + offset) / 1200);
}
// nearest note (temperament aware) and deviation in cents
export function nearest(freq, opts, only = null) {
  const eq = 69 + 12 * Math.log2(freq / (opts.a4 || 440));
  const cands = only || [Math.round(eq) - 1, Math.round(eq), Math.round(eq) + 1];
  let best = null;
  for (const m of cands) {
    const c = 1200 * Math.log2(freq / targetFreq(m, opts));
    if (!best || Math.abs(c) < Math.abs(best.cents)) best = { midi: m, cents: c, target: targetFreq(m, opts) };
  }
  return best;
}

export class Tuner {
  constructor() { this.running = false; this.listeners = new Set(); this.hist = []; this.win = 7; this.minF = 25; this.maxF = 2000; this.gate = 0.006; }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(ev) { for (const fn of this.listeners) fn(ev); }
  start(ctx, source) {
    if (this.running) return;
    this.ctx = ctx;
    this.an = ctx.createAnalyser();
    this.an.fftSize = 8192;
    source.connect(this.an);
    this.src = source;
    this.buf = new Float32Array(this.an.fftSize);
    this.running = true;
    this.loop();
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    try { this.src.disconnect(this.an); } catch (e) { /* ignore */ }
  }
  loop() {
    if (!this.running) return;
    this.raf = requestAnimationFrame(() => this.loop());
    this.an.getFloatTimeDomainData(this.buf);
    // the window adapts: long for low notes (bass), short for responsiveness up high
    const sr = this.ctx.sampleRate;
    const last = this.hist.length ? this.hist[this.hist.length - 1] : 0;
    const n = last && last > 160 ? 2048 : last && last > 70 ? 4096 : 8192;
    const view = this.buf.subarray(this.buf.length - n);
    let rms = 0;
    for (let i = 0; i < view.length; i++) rms += view[i] * view[i];
    rms = Math.sqrt(rms / view.length);
    if (rms < this.gate) { this.silent = (this.silent || 0) + 1; if (this.silent > 8) this.hist = []; this.emit({ type: 'tune', freq: 0, rms }); return; }
    this.silent = 0;
    const r = detectPitch(view, sr, this.minF, this.maxF);
    if (!r.freq || r.clarity < 0.8) { this.emit({ type: 'tune', freq: 0, rms, clarity: r.clarity }); return; }
    // reject octave jumps against the running median
    if (this.hist.length >= 3) {
      const med = [...this.hist].sort((a, b) => a - b)[this.hist.length >> 1];
      const ratio = r.freq / med;
      if (Math.abs(1200 * Math.log2(ratio)) > 80) { this.jump = (this.jump || 0) + 1; if (this.jump < 4) return; this.hist = []; }
    }
    this.jump = 0;
    this.hist.push(r.freq);
    if (this.hist.length > this.win) this.hist.splice(0, this.hist.length - this.win);
    // trimmed mean of the window
    const s = [...this.hist].sort((a, b) => a - b);
    const k = Math.floor(s.length / 4);
    const core = s.slice(k, s.length - k || undefined);
    const freq = core.reduce((a, b) => a + b, 0) / core.length;
    this.emit({ type: 'tune', freq, raw: r.freq, rms, clarity: r.clarity });
  }
}
