// Several people sing different voices into one microphone: is every written note there, and is it in tune?
// Which notes ought to sound is known, so nothing has to be guessed out of the mixture: for each of them the overtones are
// looked up that no other sung voice covers at that moment. What cannot be heard apart is said to be so: an octave or a twelfth
// above another sung voice has all its overtones there ('mix'). Who sings a note is not known either, only that it sounds.
import { FFT } from './echo.js';
import { voiced } from './mitsing.js';

const W = 2048, N = 4096, HOP = 512;
/** from the blocks of echo.js (without the echo, the echo, the played sound) to the peaks of the spectrum, every 32 ms */
export class PolyEar {
  constructor(rate = 16000) {
    this.rate = rate; this.fft = new FFT(N); this.win = Float64Array.from({ length: W }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / W)); const K = N / 2 + 1;
    this.e = new Float32Array(W); this.y = new Float32Array(W); this.r = new Float32Array(W); this.leak = new Float64Array(K).fill(0.05); this.Cr = new Float64Array(K); this.Ci = new Float64Array(K); this.Cx = new Float64Array(K); this.Ce = new Float64Array(K); this.fill = 0;
    this.pw = Array.from({ length: 7 }, () => new Float64Array(K)); this.far = new Float64Array(K);
  }
  push(e, y, x, rho = null) {
    const M = e.length; for (const [b, q] of [[this.e, e], [this.y, y], [this.r, x]]) { b.copyWithin(0, M); if (q) b.set(q, W - M); else b.fill(0, W - M); } this.fill += M; if (this.fill < HOP) return null; this.fill = 0; return this.peaks(rho);
  }
  /** rho: how much of the played sound may still be there (doubt in echo.js), for parts of 256 samples */
  peaks(rho) {
    const { fft, win, leak, rate } = this, a = new Float64Array(N), b = new Float64Array(N), c = new Float64Array(N), d = new Float64Array(N), K = N / 2, co = 0.88; let ref = 0;
    for (let i = 0; i < W; i++) { a[i] = this.e[i] * win[i]; b[i] = this.y[i] * win[i]; c[i] = this.r[i] * win[i]; ref += c[i] * c[i]; } fft.run(a, b); if (ref > 1e-9) fft.run(c, d); // two real signals in one transform
    const far = this.far, pw = this.pw.pop(); for (let k = 0; k <= K; k++) pw[k] = c[k] * c[k] + d[k] * d[k]; this.pw.unshift(pw); far.fill(0);
    if (rho) this.pw.forEach((q, h) => { const r = rho[2 * h], s = rho[2 * h + 1]; if (!s) return; const f = (r.length - 1) / K; for (let k = 0; k <= K; k++) { const x = k * f, i = x | 0, t = x - i; far[k] += q[k] * ((r[i] + s[i]) * (1 - t) + ((r[i + 1] || 0) + (s[i + 1] || 0)) * t); } });
    const A = new Float64Array(K), lo = Math.floor((60 * N) / rate), hi = Math.min(K - 2, Math.ceil((4200 * N) / rate)); let top = 0;
    for (let k = lo; k <= hi; k++) {
      const j = N - k, er = (a[k] + a[j]) / 2, ei = (b[k] - b[j]) / 2, yr = (b[k] + b[j]) / 2, yi = (a[j] - a[k]) / 2, E = er * er + ei * ei, Y = yr * yr + yi * yi;
      if (Y > 1e-4) { const q = E / Y; leak[k] = q < leak[k] ? 0.6 * leak[k] + 0.4 * q : Math.min(0.5, leak[k] * 1.008); }
      const x2 = c[k] * c[k] + d[k] * d[k]; this.Cr[k] = co * this.Cr[k] + er * c[k] + ei * d[k]; this.Ci[k] = co * this.Ci[k] + ei * c[k] - er * d[k]; this.Cx[k] = co * this.Cx[k] + x2; this.Ce[k] = co * this.Ce[k] + E;
      const ch = x2 > 1e-6 ? (this.Cr[k] ** 2 + this.Ci[k] ** 2) / (this.Cx[k] * this.Ce[k] + 1e-12) : 0; // keeps step with the played sound: echo
      A[k] = Math.sqrt(E) * Math.max(0, 1 - (3 * leak[k] * Y + 0.25 * far[k]) / (E + 1e-12)) * Math.max(0, 1 - Math.max(0, ch - 0.5) * 2); if (A[k] > top) top = A[k];
    }
    const P = []; for (let k = lo + 1; k < hi; k++) { const v = A[k]; if (v < top * 0.01 || v < 0.02 || v <= A[k - 1] || v < A[k + 1]) continue; const l = Math.log(A[k - 1] + 1e-9), m = Math.log(v), u = Math.log(A[k + 1] + 1e-9), q = l - 2 * m + u; P.push([((k + (q ? (0.5 * (l - u)) / q : 0)) * rate) / N, v]); }
    return P.sort((p, q) => q[1] - p[1]).slice(0, 48);
  }
}

const cents = (a, b) => 1200 * Math.log2(a / b), HARM = 8;
/** is this note in the mixture? others: the other notes that are sung now. → cents beside it, null: not there, 'mix': cannot be told apart */
export function find(P, note, others, hz = (m) => 440 * 2 ** ((m - 69) / 12)) {
  const f0 = hz(note), O = []; for (const m of new Set(others)) if (m !== note) { const f = hz(m); for (let j = 1; j <= 16 && j * f < 4600; j++) O.push(j * f); }
  let free = 0; const C = []; let top = 0; for (const p of P) top = Math.max(top, p[1]);
  for (let h = 1; h <= HARM && h * f0 < 4000; h++) {
    const f = h * f0; let near = 1e9; for (const o of O) near = Math.min(near, Math.abs(cents(o, f))); const hzNear = f * (2 ** (near / 1200) - 1); if (near < 80 || hzNear < 18) continue; // covered by another voice
    const w = 1 / Math.sqrt(h), R = Math.min(130, near / 2); free += w; let b = null; for (const [q, a] of P) { const c = cents(q, f); if (Math.abs(c) <= R && (!b || a > b.a)) b = { c, a, w, s: 14 + cents(1 + 4 / f, 1) }; } if (b) C.push(b);
  }
  if (free < 0.6) return 'mix'; let best = 0, at = 0;
  for (const d of C) { let s = 0, m = 0, q = 0, loud = 0; for (const x of C) { const k = x.w * Math.exp(-(((x.c - d.c) / x.s) ** 2)); s += k; const g = k / x.s; q += g; m += g * x.c; loud = Math.max(loud, k > 0.3 * x.w ? x.a : 0); } if (s > best && loud > 0.035 * top) { best = s; at = m / q; } }
  return best >= 0.45 * free ? at : null;
}
/** the way judge() in mitsing.js asks for one frame. A: all notes of the run that somebody has to sing: [{ m, a, b }] */
export const askMany = (A, { hz, gate } = {}) => (f, n) => (f.pk && voiced({ ...f, c: 1 }, gate) ? find(f.pk, n.m, A.filter((x) => x !== n && x.a < f.t + 0.05 && x.b > f.t - 0.08).map((x) => x.m), hz) : f.pk ? null : undefined);
