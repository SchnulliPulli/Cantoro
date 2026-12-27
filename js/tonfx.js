// Audio editor: effects that work out new sound. Pure functions on [left] or [left, right] (Float32Array); each gives new arrays.
// They run in js/tonworker.js, so that the page stays usable. tell(0 … 1) reports how far it is.
import { SR, db } from './tonkern.js';

class FFT {
  constructor(n) {
    this.n = n; const h = n / 2; this.c = new Float64Array(h); this.s = new Float64Array(h); for (let i = 0; i < h; i++) { this.c[i] = Math.cos((2 * Math.PI * i) / n); this.s[i] = Math.sin((2 * Math.PI * i) / n); }
    this.r = new Uint32Array(n); const b = Math.log2(n); for (let i = 0; i < n; i++) { let x = 0; for (let j = 0; j < b; j++) if (i & (1 << j)) x |= 1 << (b - 1 - j); this.r[i] = x; }
  }
  /** in place; inv: backwards, scaled */
  run(re, im, inv = false) {
    const { n, r, c, s } = this; for (let i = 0; i < n; i++) { const j = r[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let L = 2; L <= n; L <<= 1) { const h = L >> 1, st = n / L; for (let a = 0; a < n; a += L) for (let k = 0, w = 0; k < h; k++, w += st) { const i = a + k, j = i + h, wr = c[w], wi = inv ? s[w] : -s[w], x = re[j] * wr - im[j] * wi, y = re[j] * wi + im[j] * wr; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; } }
    if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
}
const hann = (n) => Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
const like = (ch, n = ch[0].length) => ch.map(() => new Float32Array(n));
export const peak = (ch) => { let m = 0; for (const c of ch) for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > m) m = v; } return m; };

export const gain = (ch, { by = 0 } = {}) => { const f = db(by); return ch.map((c) => c.map((v) => v * f)); };
/** the loudest place comes to `to` dB */
export const normalize = (ch, { to = -1 } = {}) => { const m = peak(ch); return m < 1e-6 ? ch.map((c) => c.slice()) : gain(ch, { by: to - 20 * Math.log10(m) }); };
/** in or out; rises like the ear hears it, not in a straight line */
export const fade = (ch, { dir = 'in' } = {}) => ch.map((c) => { const n = c.length, m = Math.max(1, n - 1); return c.map((v, i) => { const x = dir === 'in' ? i / m : 1 - i / m; return v * Math.sin((x * Math.PI) / 2) ** 2; }); });
export const reverse = (ch) => ch.map((c) => c.slice().reverse());
export const mono = (ch) => (ch.length < 2 ? ch.map((c) => c.slice()) : [ch[0].map((v, i) => (v + ch[1][i]) / 2)]);

// ---------- filters ----------
function biquad(x, [b0, b1, b2, a1, a2]) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
export function coef(type, f, q = Math.SQRT1_2) {
  const w = (2 * Math.PI * f) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
  const b = type === 'high' ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : type === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [1, -2 * c, 1]; return [...b.map((v) => v / a0), (-2 * c) / a0, (1 - al) / a0];
}
/** footsteps, wind, a hand at the microphone */
export const rumble = (ch, { f = 80 } = {}) => ch.map((c) => biquad(biquad(c, coef('high', f, 0.541)), coef('high', f, 1.307)));
/** mains hum: 50 (60) Hz and its overtones */
export const hum = (ch, { f = 50 } = {}) => ch.map((c) => { let y = c; for (let k = 1; k <= 8; k++) y = biquad(y, coef('notch', f * k, 12 + 5 * k)); return y; });
/** takes away what is the same left and right: mostly the solo voice. The bass stays */
export function center(ch) {
  if (ch.length < 2) return ch.map((c) => c.slice()); const [l, r] = ch, low = biquad(biquad(l.map((v, i) => (v + r[i]) / 2), coef('low', 160)), coef('low', 160));
  return [l.map((v, i) => (v - r[i]) * 0.7 + low[i]), l.map((v, i) => (r[i] - v) * 0.7 + low[i])];
}

// ---------- noise ----------
/** steady noise (hiss, fan). by: how many dB quieter; noise: a sample of only noise, otherwise the quietest places tell */
export function denoise(ch, { by = 18, noise = null } = {}, tell = () => {}) {
  const N = 2048, H = 512, F = new FFT(N), W = hann(N), M = N / 2 + 1, re = new Float64Array(N), im = new Float64Array(N), n = ch[0].length, low = db(-by);
  const load = (c, p) => { const a = c[0], b = c[1] || null, L = a.length; for (let i = 0; i < N; i++) { const j = p + i, on = j >= 0 && j < L; re[i] = on ? a[j] * W[i] : 0; im[i] = on && b ? b[j] * W[i] : 0; } F.run(re, im); };
  const pow = (k) => { const j = (N - k) % N; return (re[k] * re[k] + im[k] * im[k] + re[j] * re[j] + im[j] * im[j]) / 2; };
  const P = new Float64Array(M), src = noise || ch, len = src[0].length, places = [];
  if (noise) for (let p = 0; p + N <= len || p === 0; p += H) places.push(p);
  else { const E = []; for (let p = 0; p + N <= len; p += N) { let e = 0; for (const c of src) for (let i = 0; i < N; i += 2) e += c[p + i] * c[p + i]; if (e > 1e-7) E.push([e, p]); } E.sort((a, b) => a[0] - b[0]); places.push(...E.slice(0, Math.max(4, Math.min(300, Math.ceil(E.length * 0.08)))).map((x) => x[1])); }
  if (!places.length) return ch.map((c) => c.slice()); for (const p of places) { load(src, p); for (let k = 0; k < M; k++) P[k] += pow(k) / places.length; }
  const Q = P.map((v, k) => { let s = 0, m = 0; for (let j = Math.max(0, k - 2); j <= Math.min(M - 1, k + 2); j++) { s += P[j]; m++; } return Math.max(s / m, v * 0.7) + 1e-12; });
  const out = like(ch), G = new Float64Array(M).fill(1), sm = new Float64Array(M), all = Math.ceil((n + N) / H); let f = 0;
  for (let p = -N + H; p < n; p += H, f++) {
    load(ch, p); for (let k = 0; k < M; k++) sm[k] = pow(k);
    let prev = sm[0]; for (let k = 0; k < M; k++) { const here = sm[k], s = (prev + 2 * here + (k + 1 < M ? sm[k + 1] : here)) / 4; prev = here; const g = Math.max(low, Math.sqrt(Math.max(0, 1 - (3.2 * Q[k]) / (s + 1e-15)))); G[k] = g > G[k] ? 0.35 * G[k] + 0.65 * g : Math.max(g, G[k] * 0.72); }
    for (let k = 0; k < M; k++) { re[k] *= G[k]; im[k] *= G[k]; if (k && k < N / 2) { re[N - k] *= G[k]; im[N - k] *= G[k]; } }
    F.run(re, im, true); for (let i = Math.max(0, -p), e = Math.min(N, n - p); i < e; i++) { const w = W[i] / 1.5; out[0][p + i] += re[i] * w; if (out[1]) out[1][p + i] += im[i] * w; }
    if (f % 200 === 0) tell(f / all);
  }
  return out;
}

// ---------- tempo and pitch ----------
/** longer (ratio > 1) or shorter with the same pitch. Phase vocoder: the phase of every peak is carried on, its neighbours follow it, strong attacks start anew */
export function stretch(ch, { ratio = 1 } = {}, tell = () => {}) {
  if (Math.abs(ratio - 1) < 1e-4) return ch.map((c) => c.slice());
  const N = 4096, H = N / 4, F = new FFT(N), W = hann(N), M = N / 2 + 1, n = ch[0].length, len = Math.max(1, Math.round(n * ratio)), out = like(ch, len);
  const ar = new Float64Array(N), ai = new Float64Array(N), zr = new Float64Array(N), zi = new Float64Array(N), mag = new Float64Array(M), ph = new Float64Array(M), was = new Float64Array(M), last = new Float64Array(M), th = new Float64Array(M), pk = new Int32Array(M);
  const a = ch[0], b = ch[1] || null, at = (c, j) => (j >= 0 && j < n ? c[j] : 0), all = Math.ceil((len + N) / H); let first = true;
  for (let f = 0, q = -N / 2; q < len; q += H, f++) {
    const p = Math.round((q + N / 2) / ratio) - N / 2; // the middle of the window stays at its place
    for (let i = 0; i < N; i++) { const j = p + i, w = W[i], l = at(a, j), r = b ? at(b, j) : 0; zr[i] = l * w; zi[i] = r * w; ar[i] = (l + r) * w; ai[i] = (at(a, j - H) + (b ? at(b, j - H) : 0)) * w; }
    F.run(zr, zi); F.run(ar, ai); let e1 = 0, e0 = 0;
    for (let k = 0; k < M; k++) { const j = (N - k) % N, xr = (ar[k] + ar[j]) / 2, xi = (ai[k] - ai[j]) / 2, yr = (ai[k] + ai[j]) / 2, yi = (ar[j] - ar[k]) / 2; mag[k] = xr * xr + xi * xi; ph[k] = Math.atan2(xi, xr); was[k] = Math.atan2(yi, yr); if (k > 40) { e1 += mag[k]; e0 += yr * yr + yi * yi; } }
    if (first || (e1 > 4 * e0 && e1 > 1e-3)) { th.fill(0); first = false; } else {
      let c = 0; for (let k = 2; k < M - 2; k++) { const m = mag[k]; if (m > mag[k - 1] && m >= mag[k + 1] && m > mag[k - 2] && m >= mag[k + 2]) pk[c++] = k; }
      if (!c) for (let k = 0; k < M; k++) th[k] = last[k] - was[k]; else for (let i = 0, k = 0; i < c; i++) { const t = last[pk[i]] - was[pk[i]], e = i + 1 < c ? (pk[i] + pk[i + 1]) >> 1 : M - 1; for (; k <= e; k++) th[k] = t; }
    }
    for (let k = 0; k < M; k++) { last[k] = ph[k] + th[k]; const c = Math.cos(th[k]), s = Math.sin(th[k]); let x = zr[k], y = zi[k]; zr[k] = x * c - y * s; zi[k] = x * s + y * c; if (k && k < N / 2) { const j = N - k; x = zr[j]; y = zi[j]; zr[j] = x * c + y * s; zi[j] = y * c - x * s; } }
    F.run(zr, zi, true); for (let i = Math.max(0, -q), e = Math.min(N, len - q); i < e; i++) { const w = W[i] / 1.5; out[0][q + i] += zr[i] * w; if (out[1]) out[1][q + i] += zi[i] * w; }
    if (f % 100 === 0) tell(f / all);
  }
  return out;
}
/** faster by the factor f (and higher); keep: the length that is wanted */
export function resample(ch, f, keep = 0) {
  const n = ch[0].length, len = keep || Math.max(1, Math.round(n / f)), T = 16, cut = Math.min(1, 1 / f) * 0.96, R = Math.ceil(T / Math.min(1, 1 / f)), S = 512, tab = new Float32Array(R * S + 2);
  for (let i = 0; i < tab.length; i++) { const x = i / S, y = x / R; tab[i] = y >= 1 ? 0 : (x ? Math.sin(Math.PI * cut * x) / (Math.PI * x) : cut) * (0.42 + 0.5 * Math.cos(Math.PI * y) + 0.08 * Math.cos(2 * Math.PI * y)); }
  return ch.map((c) => { const o = new Float32Array(len); for (let i = 0; i < len; i++) { const x = i * f, k = Math.floor(x); let s = 0; for (let j = Math.max(0, k - R + 1), e = Math.min(n - 1, k + R); j <= e; j++) { const d = Math.abs(x - j) * S, t = d | 0; s += c[j] * (tab[t] + (tab[t + 1] - tab[t]) * (d - t)); } o[i] = s; } return o; });
}
/** higher or lower by half tones, the same length */
export function pitch(ch, { by = 0 } = {}, tell = () => {}) { const f = Math.pow(2, by / 12); return Math.abs(by) < 1e-3 ? ch.map((c) => c.slice()) : resample(stretch(ch, { ratio: f }, (x) => tell(x * 0.85)), f, ch[0].length); }
export const FX = { gain, normalize, fade, reverse, mono, rumble, hum, center, denoise, stretch, pitch, resample: (ch, { f }) => resample(ch, f) };
