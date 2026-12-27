// Following by ear: where in the piece is the music that the microphone hears? Everything stays on the device.
// The piece is a line of small steps of time. For every step a chance is kept that the music is there right now; it wanders on
// with the time, faster or slower, and what is heard makes the fitting places likely. So wrong notes, breaths and another
// tempo do no harm, and somebody who leaves out a verse is found again.
import { perform } from './express.js';

const STEP = 0.06; // seconds at the written tempo
/** the piece as it is sung, repeats included. own: staves (numbers) of the own voice, empty = all */
export function route(sc, own = []) {
  const p = perform(sc, { expr: { on: false, human: 0 } }), N = Math.ceil(p.total / STEP) + 1, tune = Array.from({ length: N }, () => []), all = Array.from({ length: N }, () => null), bar = new Int32Array(N).fill(-1), fresh = new Uint8Array(N);
  for (const n of p.notes) {
    if (n.perc || n.m == null) continue; const a = Math.round(n.t / STEP), b = Math.max(a + 1, Math.round((n.t + n.dur) / STEP)), mine = !own.length || own.includes(n.gi);
    for (let i = a; i < b && i < N; i++) { if (mine) tune[i].push(n.m); const c = all[i] || (all[i] = new Float32Array(12)); for (const [h, w] of [[0, 1], [7, 0.35], [4, 0.12]]) c[(n.m + h) % 12] += w * (mine ? 1.4 : 1); } if (mine && a < N) fresh[a] = 1;
  }
  for (const c of all) if (c) { let s = 0; for (const v of c) s += v * v; s = Math.sqrt(s); for (let k = 0; k < 12; k++) c[k] /= s; }
  const P = p.pos.slice().sort((a, b) => a[0] - b[0]); let m = 0, j = 0; const at = []; let was = -1;
  for (const [t, q, si] of P) if (si !== was) { was = si; at.push([t, p.L.measAt(q)]); }
  for (let i = 0; i < N; i++) { while (j < at.length && at[j][0] <= i * STEP + 1e-6) m = at[j++][1]; bar[i] = m; }
  return { N, step: STEP, tune, all, bar, fresh, at, total: p.total };
}

/** how the twelve tones sound in a spectrum (Float32Array of dB, as the analyser gives it) */
export function chroma(db, rate, a4 = 440) {
  const c = new Float32Array(12), hz = rate / 2 / db.length; let top = -200; const from = Math.ceil(110 / hz), to = Math.min(db.length - 2, Math.floor(2100 / hz)); for (let i = from; i < to; i++) if (db[i] > top) top = db[i];
  for (let i = from; i < to; i++) { const v = db[i]; if (v < top - 38 || v < db[i - 1] || v < db[i + 1]) continue; const a = db[i - 1], b = db[i + 1], d = a - 2 * v + b, f = (i + (d ? (a - b) / 2 / d : 0)) * hz, m = 69 + 12 * Math.log2(f / a4), r = Math.round(m); if (Math.abs(m - r) < 0.42) c[((r % 12) + 12) % 12] += 10 ** ((v - top) / 40) / (1 + f / 900); }
  let s = 0; for (const v of c) s += v * v; if (s > 0) for (let k = 0; k < 12; k++) c[k] /= Math.sqrt(s); return c;
}

export class Follower {
  constructor(way) { this.w = way; this.p = new Float32Array(way.N); this.q = new Float32Array(way.N); this.speed = 1; this.start(0); }
  /** the music begins (again) about here */
  start(sec) { this.p.fill(0); const i = Math.max(0, Math.min(this.w.N - 1, Math.round(sec / STEP))), first = this.w.tune.findIndex((l, k) => k >= i && l.length), a = first < 0 ? i : first; this.p[a] = 0.8; for (let k = Math.max(0, i - 8); k < Math.min(this.w.N, a + 25); k++) this.p[k] += 0.01; this.at = a; this.sure = 1; this.sung = false; this.lost = 0; this.mute = 0; this.fit = 0.45; this.jump = 0; this.hist = []; }
  /** one look: dt seconds since the last one, f { m: tone heard (MIDI with decimals) or null, c: how clear 0..1, ch: chroma or null, loud: is there any music } */
  hear(dt, f) {
    const { N, tune, all, fresh } = this.w, p = this.p, q = this.q, adv = (dt / STEP) * this.speed; if (!f.loud) this.mute += dt; else { this.mute = 0; this.sung = true; }
    if (!this.sung) return this.where(); // nobody has begun yet
    // time goes on: standing still, slower, as before, faster
    q.fill(0); const lose = this.fit < 0.33, still = !f.loud || lose, G = still ? [[0, this.mute > 0.5 || lose ? 0.75 : 0.3], [0.5, 0.1], [1, this.mute > 0.5 || lose ? 0.13 : 0.5], [1.5, 0.05]] : [[0, 0.08], [0.5, 0.15], [0.8, 0.18], [1, 0.24], [1.3, 0.18], [1.7, 0.12], [2.3, 0.05]];
    for (const [g, w] of G) { const s = adv * g, a = Math.floor(s), r = s - a; for (let i = 0; i < N; i++) { const v = p[i]; if (v < 1e-9) continue; const k = i + a; if (k < N) q[k] += v * w * (1 - r); else q[N - 1] += v * w; if (k + 1 < N) q[k + 1] += v * w * r; } }
    if (f.loud) { const j = (this.lost > 3 ? 0.02 : 0.00015) / N; for (let i = 0; i < N; i++) q[i] += fresh[i] ? j * 6 : j; } // somewhere else altogether
    let sum = 0, fit = 0, mass = 0; const has = f.m != null && f.c > 0.8;
    for (let i = 0; i < N; i++) {
      if (q[i] < 1e-12) { q[i] = 0; continue; } const T = tune[i]; let e;
      if (!f.loud) e = T.length ? 0.5 : 1; else {
        let a = null, b = null; if (has) { a = 0.15; for (const m of T) { let d = Math.abs(f.m - m) % 12; if (d > 6) d = 12 - d; const v = d < 0.7 ? 1 : d < 1.2 ? 0.4 : 0.15; if (v > a) a = v; } }
        if (f.ch) { const c = all[i]; if (c) { let s = 0; for (let k = 0; k < 12; k++) s += c[k] * f.ch[k]; b = 0.05 + s * s; } else b = 0.12; }
        e = a != null && b != null ? a ** 0.75 * b ** 0.35 : a ?? (b != null ? b ** 0.6 : 0.2);
      }
      if (f.loud) fit += q[i] * e; mass += q[i];
      q[i] *= e ** Math.min(1, dt * 11); sum += q[i];
    }
    if (!(sum > 0)) { this.start(this.at * STEP); this.sung = true; return this.where(); }
    if (f.loud && mass) this.fit += (fit / mass - this.fit) * Math.min(1, dt / 1.2); // talking and noise fit nowhere: then it waits
    for (let i = 0; i < N; i++) q[i] /= sum; this.p = q; this.q = p;
    return this.where(dt, !f.loud || lose);
  }
  where(dt = 0, still = true) {
    const { N, bar } = this.w, p = this.p; let i0 = 0; for (let i = 1; i < N; i++) if (p[i] > p[i0]) i0 = i;
    let s = 0, x = 0; const R = Math.round(1.2 / STEP); for (let i = Math.max(0, i0 - R); i <= Math.min(N - 1, i0 + R); i++) { s += p[i]; x += p[i] * i; } this.sure = s; x /= s || 1; if (s < 0.45) this.lost += dt; else this.lost = 0;
    // a leap is believed only when it stays
    const old = this.at, d = x - old; if (s > 0.55 && (Math.abs(d) < 3 / STEP || (this.jump += dt) > 2.2)) { this.at = x; this.jump = 0; } else if (Math.abs(d) < 3 / STEP) this.jump = 0;
    // how fast it goes: over the last eight seconds
    if (dt && !still && s > 0.6) { const H = this.hist; this.clock = (this.clock || 0) + dt; H.push([this.clock, x]); while (H.length && H[0][0] < this.clock - 8) H.shift(); const a = H[0]; if (this.clock - a[0] > 3) { const v = ((x - a[1]) * STEP) / (this.clock - a[0]); if (v > 0.4 && v < 2.2) this.speed += (v - this.speed) * Math.min(1, dt * 0.8); } }
    const i = Math.max(0, Math.min(N - 1, Math.round(this.at))); return { sec: i * STEP, bar: bar[i], sure: this.sure, begun: this.sung, end: i > N - 4 };
  }
}

/** the microphone → looks 20 times a second. on({ sec, bar, sure, begun, end, loud }) */
export async function listen(ctx, follower, on, { a4 = 440 } = {}) {
  const { detectPitch } = await import('./pitch.js');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Dieser Browser gibt das Mikrofon nicht frei.');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  const src = ctx.createMediaStreamSource(stream), a = ctx.createAnalyser(), b = ctx.createAnalyser(); a.fftSize = 2048; b.fftSize = 8192; b.smoothingTimeConstant = 0; src.connect(a); src.connect(b);
  const buf = new Float32Array(a.fftSize), db = new Float32Array(b.frequencyBinCount); let last = ctx.currentTime, noise = 0.002, gone = false;
  const id = setInterval(() => {
    const t = ctx.currentTime, dt = Math.min(0.4, t - last); if (dt < 0.03) return; last = t; a.getFloatTimeDomainData(buf); const p = detectPitch(buf, ctx.sampleRate, 65, 1200, 0.0008);
    // the quiet room: follows downwards at once, upwards slowly
    noise = p.rms < noise ? noise * 0.8 + p.rms * 0.2 : Math.min(0.02, noise * (1 + dt * 0.03)); const loud = p.rms > Math.max(0.0025, noise * 2.6); let ch = null; if (loud) { b.getFloatFrequencyData(db); ch = chroma(db, ctx.sampleRate, a4); }
    on({ ...follower.hear(dt, { m: p.freq ? 69 + 12 * Math.log2(p.freq / a4) : null, c: p.clarity, ch, loud }), loud });
  }, 50);
  return () => { if (gone) return; gone = true; clearInterval(id); src.disconnect(); stream.getTracks().forEach((t) => t.stop()); };
}
