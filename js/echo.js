// The app plays through the loudspeaker while somebody sings: what remains of the microphone when the
// app's own sound is taken away? Everything runs at about 16 kHz, in blocks of 256 samples.
// 1. Delay: how long the sound needs to the speaker and back into the microphone (cross correlation).
// 2. Canceller: a filter that learns the way speaker -> room -> microphone (partitioned Kalman filter in the
//    frequency domain; it keeps learning carefully while somebody sings).
// 3. What the filter cannot reach (distortion of small speakers) is lowered in the spectrum.
// 4. Pitch from the autocorrelation of what is left.

/** complex FFT of a power of two, in place */
export class FFT {
  constructor(n) {
    this.n = n; this.cos = new Float64Array(n / 2); this.sin = new Float64Array(n / 2); this.rev = new Uint32Array(n);
    for (let i = 0; i < n / 2; i++) { this.cos[i] = Math.cos((2 * Math.PI * i) / n); this.sin[i] = Math.sin((2 * Math.PI * i) / n); }
    const b = Math.log2(n); for (let i = 0; i < n; i++) { let r = 0; for (let k = 0; k < b; k++) if (i & (1 << k)) r |= 1 << (b - 1 - k); this.rev[i] = r; }
  }
  run(re, im, inv = false) {
    const { n, cos, sin, rev } = this;
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let s = 2; s <= n; s <<= 1) {
      const h = s >> 1, st = n / s;
      for (let i = 0; i < n; i += s) for (let j = 0, k = 0; j < h; j++, k += st) {
        const c = cos[k], q = inv ? sin[k] : -sin[k], a = i + j, b = a + h, x = re[b] * c - im[b] * q, y = re[b] * q + im[b] * c;
        re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
      }
    }
    if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
}

/** lowest delay (samples) at which ref appears in mic, or null. Both arrays of the same length n (power of two) */
export function findDelay(mic, ref, maxLag, fft = null) {
  const n = mic.length, N = n * 2, F = fft || new FFT(N), a = new Float64Array(N), ai = new Float64Array(N), b = new Float64Array(N), bi = new Float64Array(N);
  a.set(mic); b.set(ref); F.run(a, ai); F.run(b, bi);
  let top = 0; for (let k = 0; k < N; k++) top = Math.max(top, b[k] * b[k] + bi[k] * bi[k]); if (top < 1e-6) return null;
  // whitened, but only where the app really played something
  for (let k = 0; k < N; k++) { const re = a[k] * b[k] + ai[k] * bi[k], im = ai[k] * b[k] - a[k] * bi[k], p = b[k] * b[k] + bi[k] * bi[k], w = Math.pow(re * re + im * im, 0.35) + 1e-9, g = p > top * 1e-6 ? 1 / w : 0; a[k] = re * g; ai[k] = im * g; }
  F.run(a, ai, true); let best = 0, at = -1, sum = 0; for (let i = 96; i < maxLag; i++) { /* no device answers faster than 6 ms */ const v = Math.abs(a[i]); sum += v; if (v > best) { best = v; at = i; } }
  return at < 0 ? null : { lag: at, sharp: best / (sum / maxLag + 1e-12), r: a, mean: sum / maxLag };
}

const PRIOR = 1; // so much of the played sound may come back before anything is known about the way through the room
export class Canceller {
  constructor(M = 256, parts = 14) {
    this.M = M; this.P = parts; this.N = 2 * M; this.K = M + 1; this.fft = new FFT(this.N); const z = () => Array.from({ length: parts }, () => new Float64Array(this.K));
    this.Xr = z(); this.Xi = z(); this.Hr = z(); this.Hi = z(); this.V = z().map((v) => v.fill(1)); this.x = new Float64Array(this.N); this.Se = new Float64Array(this.K); this.a = new Float64Array(this.N); this.b = new Float64Array(this.N); this.turn = 0;
  }
  reset() { for (const l of [this.Xr, this.Xi, this.Hr, this.Hi]) l.forEach((v) => v.fill(0)); this.V.forEach((v) => v.fill(1)); this.Se.fill(0); this.x.fill(0); }
  /** mic d, reference x (M samples each) -> { e: without the echo, y: the echo } */
  run(d, x) {
    const { M, N, K, P, fft, a, b } = this; this.x.copyWithin(0, M); this.x.set(x, M);
    this.Xr.unshift(this.Xr.pop()); this.Xi.unshift(this.Xi.pop()); a.set(this.x); b.fill(0); fft.run(a, b); this.Xr[0].set(a.subarray(0, K)); this.Xi[0].set(b.subarray(0, K));
    a.fill(0); b.fill(0); for (let p = 0; p < P; p++) { const xr = this.Xr[p], xi = this.Xi[p], hr = this.Hr[p], hi = this.Hi[p]; for (let k = 0; k < K; k++) { a[k] += xr[k] * hr[k] - xi[k] * hi[k]; b[k] += xr[k] * hi[k] + xi[k] * hr[k]; } }
    this.mirror(a, b); fft.run(a, b, true); const y = new Float32Array(M), e = new Float32Array(M); for (let i = 0; i < M; i++) { y[i] = a[M + i]; e[i] = d[i] - y[i]; }
    a.fill(0); b.fill(0); for (let i = 0; i < M; i++) a[M + i] = e[i]; fft.run(a, b); const Er = a.slice(0, K), Ei = b.slice(0, K), D = new Float64Array(K), A2 = 0.99;
    for (let k = 0; k < K; k++) { const q = Er[k] * Er[k] + Ei[k] * Ei[k]; this.Se[k] = 0.6 * this.Se[k] + 0.4 * q; D[k] = 1.2 * Math.max(this.Se[k], q) + 1e-4; }
    for (let p = 0; p < P; p++) { const xr = this.Xr[p], xi = this.Xi[p], v = this.V[p]; for (let k = 0; k < K; k++) D[k] += 0.5 * (xr[k] * xr[k] + xi[k] * xi[k]) * v[k]; }
    for (let p = 0; p < P; p++) {
      const xr = this.Xr[p], xi = this.Xi[p], hr = this.Hr[p], hi = this.Hi[p], v = this.V[p];
      for (let k = 0; k < K; k++) { const m = v[k] / D[k], x2 = xr[k] * xr[k] + xi[k] * xi[k]; hr[k] += m * (xr[k] * Er[k] + xi[k] * Ei[k]); hi[k] += m * (xr[k] * Ei[k] - xi[k] * Er[k]); v[k] = A2 * Math.max(0, 1 - 0.5 * m * x2) * v[k] + (1 - A2) * (hr[k] * hr[k] + hi[k] * hi[k]) + 1e-9; }
    }
    for (let c = 0; c < 3; c++) { const p = this.turn = (this.turn + 1) % P, hr = this.Hr[p], hi = this.Hi[p]; a.fill(0); b.fill(0); a.set(hr); b.set(hi); this.mirror(a, b); fft.run(a, b, true); for (let i = M; i < N; i++) a[i] = 0; b.fill(0); fft.run(a, b); hr.set(a.subarray(0, K)); hi.set(b.subarray(0, K)); } // the filter stays a real, causal answer of the room
    return { e, y };
  }
  /** how much of the played sound may still be in the rest: per part and frequency the power of what is not learned yet, never more
   *  than the way through the room was found to let pass around there (with headphones: nothing) */
  doubt(out) {
    const { K, P } = this, w = 12; for (let p = 0; p < P; p++) {
      const hr = this.Hr[p], hi = this.Hi[p], v = this.V[p], o = out[p]; let s = 0, n = 0; const q = (k) => { const l = Math.max(0, 1 - v[k]); return [l * (hr[k] * hr[k] + hi[k] * hi[k]), l]; };
      const A = this.qa || (this.qa = new Float64Array(K)), B = this.qb || (this.qb = new Float64Array(K)); for (let k = 0; k < K; k++) [A[k], B[k]] = q(k);
      for (let k = 0; k < w; k++) { s += A[k]; n += B[k]; } for (let k = 0; k < K; k++) { if (k + w < K) { s += A[k + w]; n += B[k + w]; } if (k - w - 1 >= 0) { s -= A[k - w - 1]; n -= B[k - w - 1]; } o[k] = Math.min(v[k], (2 * Math.max(0, s) + 0.2 * PRIOR) / (n + 0.2)); }
    } return out;
  }
  /** the room stays, only the beginning of the filter moves: by n samples later (n > 0) */
  shift(n) {
    const { M, P, N, K, fft, a, b } = this, h = new Float64Array(M * P); for (let p = 0; p < P; p++) { a.fill(0); b.fill(0); a.set(this.Hr[p]); b.set(this.Hi[p]); this.mirror(a, b); fft.run(a, b, true); h.set(a.subarray(0, M), p * M); }
    let all = 0, kept = 0; for (let i = 0; i < h.length; i++) { all += h[i] * h[i]; if (i >= n && i - n < h.length) kept += h[i] * h[i]; } const ok = kept > 0.5 * all;
    for (let p = 0; p < P; p++) { a.fill(0); b.fill(0); if (ok) for (let i = 0; i < M; i++) a[i] = h[p * M + i + n] || 0; fft.run(a, b); this.Hr[p].set(a.subarray(0, K)); this.Hi[p].set(b.subarray(0, K)); this.V[p].fill(ok ? 0.1 : 1); }
  }
  mirror(a, b) { const N = this.N; b[0] = 0; b[N / 2] = 0; for (let k = 1; k < N / 2; k++) { a[N - k] = a[k]; b[N - k] = -b[k]; } }
}

const W = 1024, OVER = 2;
export class VoiceEar {
  constructor(rate = 16000) {
    this.rate = rate; this.M = 256; this.can = new Canceller(this.M); this.fft = new FFT(2 * W); this.win = Float64Array.from({ length: W }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / W));
    const r = Float64Array.from({ length: 2 * W }, (_, i) => (i < W ? this.win[i] : 0)), z = new Float64Array(2 * W); this.fft.run(r, z); for (let k = 0; k < 2 * W; k++) { r[k] = r[k] * r[k] + z[k] * z[k]; z[k] = 0; } this.fft.run(r, z, true); this.wac = r.map((v) => v / r[0]);
    this.e = new Float64Array(W); this.y = new Float64Array(W); this.r = new Float64Array(W); const K = W + 1; this.Cr = new Float64Array(K); this.Ci = new Float64Array(K); this.Cx = new Float64Array(K); this.Ce = new Float64Array(K); this.L = 16384; this.dN = 8192; this.dF = new FFT(this.dN * 2); this.mic = new Float32Array(this.L); this.ref = new Float32Array(this.L); this.count = 0; this.delay = null; this.fixed = null; this.votes = []; this.leak = new Float64Array(W + 1).fill(0.05); this.noise = 0; this.cancel = true; this.quiet = 0; this.age = 0; this.from = 0; this.coarse = null; this.sure = false; this.on = null;
    this.pw = Array.from({ length: this.can.P }, () => new Float64Array(W + 1)); this.rho = Array.from({ length: this.can.P }, () => new Float64Array(this.can.K)); this.far = new Float64Array(W + 1);
  }
  /** one block of 256 samples of the microphone and of the app's own sound */
  push(mic, ref) {
    const M = this.M; for (const [b, x] of [[this.mic, mic], [this.ref, ref]]) { b.copyWithin(0, M); b.set(x, this.L - M); } this.count++;
    let rp = 0, mp = 0; for (let i = 0; i < M; i++) { rp += ref[i] * ref[i]; mp += mic[i] * mic[i]; } this.quiet = rp / M < 1e-8 ? this.quiet + 1 : 0; if (!this.quiet) this.age++; /* so long the way through the room has been learned */
    if (this.cancel && !this.sure && this.count > 6 && this.quiet < 60) this.onsets(); if (this.count % 16 === 0 && this.count >= 24 && this.quiet < 10) this.seek();
    let e = mic, y = null, x = null; if (this.cancel) { const from = this.L - M - Math.max(0, this.from); x = this.ref.subarray(from, from + M); ({ e, y } = this.can.run(mic, x)); }
    this.e.copyWithin(0, M); this.e.set(e, W - M); this.y.copyWithin(0, M); if (y) this.y.set(y, W - M); else this.y.fill(0, W - M); this.r.copyWithin(0, M); if (x) this.r.set(x, W - M); else this.r.fill(0, W - M); const p = this.pitch(mp / M); if (this.poly) { const k = this.poly.push(e, y, x, this.cancel ? this.rho : null); if (k) p.pk = k; } p.age = (this.age * M) / this.rate; return p;
  }
  /** begin anew, with or without taking the own sound away */
  restart(cancel) { this.cancel = cancel; this.delay = null; this.coarse = null; this.sure = false; this.on = null; this.votes = []; this.sum = null; this.from = 0; this.age = 0; this.can.reset(); this.leak.fill(0.05); }
  /** the delay is known anew; from: where the filter begins */
  aim(delay, from) { from = Math.max(0, Math.round(from)); this.delay = Math.round(delay); if (from !== this.from) { if (Math.abs(from - this.from) > 600) this.age = 0; this.can.shift(from - this.from); this.from = from; this.leak.fill(0.05); } }
  /** held tones (choir, strings, organ) fit at any delay, their beginnings do not: the moment new tones appear in the played sound
   *  and the moment the same ones appear in the microphone */
  onsets() {
    const N = 1024, LO = 4, HI = 170, LG = 38, M = this.M, o = this.on || (this.on = { f: new FFT(N), w: Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / N)), C: new Float64Array(LG), H: [], m: new Float64Array(HI), r: new Float64Array(HI), n: 0, last: -1, same: 0 });
    const a = new Float64Array(N), b = new Float64Array(N), at0 = this.L - N; for (let i = 0; i < N; i++) { a[i] = this.mic[at0 + i] * o.w[i]; b[i] = this.ref[at0 + i] * o.w[i]; } o.f.run(a, b); const fm = new Float64Array(HI), fr = new Float64Array(HI);
    for (let k = LO; k < HI; k++) { const j = N - k, m = Math.sqrt(Math.hypot((a[k] + a[j]) / 2, (b[k] - b[j]) / 2)), r = Math.sqrt(Math.hypot((b[k] + b[j]) / 2, (a[j] - a[k]) / 2)); fm[k] = m - o.m[k]; fr[k] = r - o.r[k]; o.m[k] = m; o.r[k] = r; }
    o.H.unshift(fr); if (o.H.length > LG) o.H.pop(); const C = o.C; for (let l = 0; l < LG; l++) { let q = 0; const h = o.H[l]; if (h) for (let k = LO; k < HI; k++) q += h[k] * fm[k]; C[l] = 0.998 * C[l] + q; }
    if (++o.n < 80 || o.n % 8) return; let at = 0; for (let l = 1; l < LG; l++) if (C[l] > C[at]) at = l; let sd = 0, n = 0, two = 0; for (let l = 0; l < LG; l++) if (Math.abs(l - at) > 4) { sd += C[l] * C[l]; n++; two = Math.max(two, C[l]); } sd = Math.sqrt(sd / n) + 1e-12;
    o.same = Math.abs(at - o.last) <= 1 ? o.same + 1 : 0; o.last = at; if (at < 1 || at > LG - 3 || C[at] < 6 * sd || C[at] < 2.2 * two || o.same < 2) return; // in step: clear, alone and staying
    const c = at * M; this.coarse = c; if (o.n > 400 && C[at] > 10 * sd) { this.sure = true; this.on = null; }
    if (this.delay == null || this.delay < c - 700 || this.delay > c + 300) this.aim(c - 64, c - 400);
  }
  /** one held chord fits at many delays; summed over several chords only the true one stays */
  seek() {
    const n = this.dN, m = Math.round(this.rate * 0.6), q = findDelay(this.mic.subarray(this.L - n), this.ref.subarray(this.L - n), m, this.dF); if (!q || q.sharp < 5) return;
    const A = this.sum || (this.sum = new Float64Array(m)), f = 1 / (q.mean + 1e-12); let best = 0, at = 0, all = 0; for (let i = 96; i < m; i++) { A[i] = 0.9 * A[i] + 0.1 * Math.abs(q.r[i]) * f; all += A[i]; if (A[i] > best) { best = A[i]; at = i; } }
    this.votes.push(at); if (this.votes.length > 4) this.votes.shift(); if (best < (7 * all) / m || this.votes.length < 2 || this.votes.slice(-2).some((v) => Math.abs(v - at) > 24)) return;
    if (this.coarse != null && (at < this.coarse - 700 || at > this.coarse + 300)) return; // the beginnings of the tones say something else
    if (this.delay != null) { if (this.from === this.delay - 48 && Math.abs(at - this.delay) <= 120) return; let near = 0; for (let i = Math.max(96, this.delay - 24); i < Math.min(m, this.delay + 24); i++) near = Math.max(near, A[i]); if (this.votes.length < 4 || this.votes.some((v) => Math.abs(v - at) > 24) || best < 1.3 * near) return; }
    this.aim(at, at - 48);
  }
  pitch(micPow) {
    const N = 2 * W, a = new Float64Array(N), b = new Float64Array(N); for (let i = 0; i < W; i++) { a[i] = this.e[i] * this.win[i]; b[i] = this.y[i] * this.win[i]; } this.fft.run(a, b); // two real signals in one transform
    const c = new Float64Array(N), d = new Float64Array(N), co = 0.94; if (this.cancel) { for (let i = 0; i < W; i++) c[i] = this.r[i] * this.win[i]; this.fft.run(c, d); } const S = new Float64Array(N), z = new Float64Array(N); let pe = 0, py = 0, ps = 0; const lo = Math.floor((60 * N) / this.rate);
    { const q = this.pw.pop(), far = this.far; for (let k = 0; k <= W; k++) q[k] = c[k] * c[k] + d[k] * d[k]; this.pw.unshift(q); far.fill(0);
      if (this.cancel) { this.can.doubt(this.rho); const f = (this.can.K - 1) / W; this.pw.forEach((q, p) => { const r = this.rho[p]; for (let k = 0; k <= W; k++) { const x = k * f, i = x | 0, t = x - i; far[k] += q[k] * (r[i] + ((r[i + 1] ?? r[i]) - r[i]) * t); } }); } }
    for (let k = 0; k <= W; k++) {
      const j = (N - k) % N, er = (a[k] + a[j]) / 2, ei = (b[k] - b[j]) / 2, yr = (b[k] + b[j]) / 2, yi = (a[j] - a[k]) / 2, E = er * er + ei * ei, Y = yr * yr + yi * yi;
      if (Y > 1e-4) { const q = E / Y; this.leak[k] = q < this.leak[k] ? 0.7 * this.leak[k] + 0.3 * q : Math.min(0.5, this.leak[k] * 1.004); } // the smallest rest seen lately is the echo that stays
      const g = k < lo ? 0 : Math.max(0, 1 - (3 * this.leak[k] * Y + OVER * this.far[k]) / (E + 1e-12)); 
      // a rest that keeps step with the played sound is echo; a voice goes its own way after a few tenths of a second
      const x2 = c[k] * c[k] + d[k] * d[k]; this.Cr[k] = co * this.Cr[k] + er * c[k] + ei * d[k]; this.Ci[k] = co * this.Ci[k] + ei * c[k] - er * d[k]; this.Cx[k] = co * this.Cx[k] + x2; this.Ce[k] = co * this.Ce[k] + E;
      const ch = x2 > 1e-6 ? (this.Cr[k] ** 2 + this.Ci[k] ** 2) / (this.Cx[k] * this.Ce[k] + 1e-12) : 0, own = Math.max(0, 1 - Math.max(0, ch - 0.3) * 1.55), s = E * g * g * own; S[k] = s; if (k && k < W) S[N - k] = s; pe += E; py += Y; ps += s;
    }
     const lev = Math.sqrt((2 * ps) / (W * W * 0.375)); this.noise = this.noise ? (lev < this.noise ? 0.8 * this.noise + 0.2 * lev : this.noise * 1.002 + 1e-7) : lev;
    this.fft.run(S, z, true); const r0 = S[0]; if (!(r0 > 0)) return { f: 0, c: 0, alt: [], lev, floor: this.noise, y: 0, mic: Math.sqrt(micPow) };
    const t0 = Math.floor(this.rate / 1300), t1 = Math.min(W / 2, Math.ceil(this.rate / 65)), r = (t) => S[t] / r0 / this.wac[t]; let best = 0, at = 0; const P = [];
    for (let t = t0; t < t1; t++) { const v = r(t); if (v > r(t - 1) && v >= r(t + 1) && v > 0.25) { P.push([t, v]); if (v > best) { best = v; at = t; } } }
    const p = P.find((q) => q[1] >= 0.9 * best); if (p) { [at, best] = p; const l = r(at - 1), m = best, u = r(at + 1), den = l - 2 * m + u; at += den ? (0.5 * (l - u)) / den : 0; }
    const alt = P.map(([t, v]) => [this.rate / t, Math.min(1, v)]).sort((x, y) => y[1] - x[1]).slice(0, 6); return { f: at ? this.rate / at : 0, c: Math.min(1, best), alt, lev, floor: this.noise, y: Math.sqrt((2 * py) / (W * W * 0.375)), mic: Math.sqrt(micPow) };
  }
}
