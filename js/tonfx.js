// Audio editor: effects that work out new sound. Pure functions on [left] or [left, right] (Float32Array); each gives new arrays.
// They run in js/tonworker.js, so that the page stays usable. tell(0 … 1) reports how far it is.
import { SR, db } from './tonkern.js';
import { tune, pitchTrack } from './tonstimme.js';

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
export const fade = (ch, { dir = 'in', from = 0, of = 0 } = {}) => ch.map((c) => { const n = of || c.length, m = Math.max(1, n - 1); return c.map((v, i) => { const x = dir === 'in' ? (from + i) / m : 1 - (from + i) / m; return v * Math.sin((x * Math.PI) / 2) ** 2; }); });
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
// ---------- dynamics ----------
/** loudness as people hear it (LUFS, EBU R128): quiet and silent places do not count */
export function lufs(ch) {
  const K = SR, w1 = Math.tan((Math.PI * 1681.974450955533) / K), Q1 = 0.7071752369554196, V = 10 ** (3.999843853973347 / 20), B = V ** 0.4996667741545416, a0 = 1 + w1 / Q1 + w1 * w1, w2 = Math.tan((Math.PI * 38.13547087602444) / K), Q2 = 0.5003270373238773, c0 = 1 + w2 / Q2 + w2 * w2;
  const F = ch.map((c) => biquad(biquad(c, [(V + (B * w1) / Q1 + w1 * w1) / a0, (2 * (w1 * w1 - V)) / a0, (V - (B * w1) / Q1 + w1 * w1) / a0, (2 * (w1 * w1 - 1)) / a0, (1 - w1 / Q1 + w1 * w1) / a0]), [1, -2, 1, (2 * (w2 * w2 - 1)) / c0, (1 - w2 / Q2 + w2 * w2) / c0]));
  const N = Math.round(SR * 0.4), H = Math.round(SR * 0.1), n = ch[0].length, E = [], two = ch.length < 2 ? 2 : 1; for (let p = 0; p === 0 || p + N <= n; p += H) { let e = 0; const z = Math.min(n, p + N); for (const c of F) for (let i = p; i < z; i++) e += c[i] * c[i]; E.push((two * e) / (z - p)); }
  const L = (e) => -0.691 + 10 * Math.log10(e + 1e-12), mean = (l) => l.reduce((a, v) => a + v, 0) / (l.length || 1), A = E.filter((e) => L(e) > -70); if (!A.length) return -70; const g = L(mean(A)) - 10; return L(mean(A.filter((e) => L(e) > g)));
}
/** louder by `push`, but never above `to` dB: looks 5 ms ahead and gives way softly */
export function limit(ch, { push = 0, to = -1 } = {}) {
  const n = ch[0].length, f = db(push), top = db(to), A = 220, need = new Float32Array(n); for (let i = 0; i < n; i++) { let m = 0; for (const c of ch) { const v = Math.abs(c[i]) * f; if (v > m) m = v; } need[i] = m > top ? top / m : 1; }
  // the lowest value of the next 5 ms (a queue), then smoothed over the same time
  const lo = new Float32Array(n), Q = new Int32Array(n); let a = 0, b = 0; for (let i = n - 1; i >= 0; i--) { while (b > a && need[Q[b - 1]] >= need[i]) b--; Q[b++] = i; while (Q[a] > i + A) a++; lo[i] = need[Q[a]]; }
  const rel = Math.exp(-1 / (SR * 0.12)), g = new Float32Array(n); let h = 1; for (let i = 0; i < n; i++) { h = lo[i] < h ? lo[i] : 1 - (1 - h) * rel; if (h > lo[i]) h = lo[i]; g[i] = h; }
  const out = like(ch); let s = 0; for (let i = 0; i < n + A; i++) { s += i < n ? g[i] : 1; if (i > A) s -= g[i - A - 1]; const k = i - 0; if (k < n) { const w = Math.min(i + 1, A + 1), v = Math.min(s / w, need[k]); for (let c = 0; c < ch.length; c++) out[c][k] = ch[c][k] * f * v; } } return out;
}
/** to a loudness people know from streaming (−14) or radio (−23) */
export const loud = (ch, { to = -14 } = {}) => { const l = lufs(ch); return l <= -69 ? ch.map((c) => c.slice()) : limit(ch, { push: to - l, to: -1 }); };
/** follows the level in dB, attack and release in seconds */
function follow(ch, att, rel, f) { const n = ch[0].length, a = Math.exp(-1 / (SR * att)), r = Math.exp(-1 / (SR * rel)), out = like(ch); let e = 0, g = 1; const ga = Math.exp(-1 / (SR * 0.003)); for (let i = 0; i < n; i++) { let m = 0; for (const c of ch) { const v = Math.abs(c[i]); if (v > m) m = v; } e = m > e ? m + (e - m) * a : m + (e - m) * r; const w = db(f(20 * Math.log10(e + 1e-6))); g = w + (g - w) * ga; for (let c = 0; c < ch.length; c++) out[c][i] = ch[c][i] * g; } return out; }
/** loud places give way, then everything comes up by the same amount */
export const compress = (ch, { from = -20, ratio = 3, rel = 150, up = 6 } = {}) => follow(ch, 0.006, rel / 1000, (l) => up - (l > from + 4 ? (l - from) * (1 - 1 / ratio) : l > from - 4 ? (((l - from + 4) ** 2) / 16) * (1 - 1 / ratio) : 0));
/** what is quieter than the limit goes away: breath, other voices, the room */
export function gate(ch, { from = -45, by = 24 } = {}) { let on = false, hold = 0; return follow(ch, 0.001, 0.05, (l) => { if (l > from) { on = true; hold = SR * 0.12; } else if (l < from - 4 && --hold <= 0) on = false; return on ? 0 : -by; }); }
/** quiet passages come up slowly, loud ones go down: one loudness for a whole rehearsal */
export function level(ch, { by = 60 } = {}) {
  const H = 2205, n = ch[0].length, N = Math.ceil(n / H), E = new Float64Array(N); for (let k = 0; k < N; k++) { let e = 0; const z = Math.min(n, (k + 1) * H); for (const c of ch) for (let i = k * H; i < z; i++) e += c[i] * c[i]; E[k] = 10 * Math.log10(e / (H * ch.length) + 1e-10); }
  const S = [...E].sort((a, b) => a - b), full = S[Math.floor(N * 0.8)], quiet = Math.max(-60, full - 32), G = new Float64Array(N); let g = 0; for (let k = 0; k < N; k++) { let m = -100; for (let j = Math.max(0, k - 14); j <= Math.min(N - 1, k + 14); j++) if (E[j] > m) m = E[j]; const w = m < quiet ? g : Math.max(-12, Math.min(18, (full - m) * (by / 100))); g += (w - g) * 0.12; G[k] = g; }
  return limit(ch.map((c) => c.map((v, i) => { const x = i / H - 0.5, k = Math.max(0, Math.min(N - 1, Math.floor(x))), q = Math.min(N - 1, k + 1), t = Math.max(0, Math.min(1, x - k)); return v * db(G[k] + (G[q] - G[k]) * t); })), { to: -1 });
}
/** sharp s and z: only the band above `f` gives way when it stands out */
export function deess(ch, { by = 8, f = 5500 } = {}) {
  const hi = ch.map((c) => biquad(biquad(c, coef('high', f)), coef('high', f))), lo = ch.map((c) => biquad(biquad(c, coef('low', f)), coef('low', f))), n = ch[0].length, out = like(ch), a = Math.exp(-1 / (SR * 0.001)), r = Math.exp(-1 / (SR * 0.04)), low = db(-by); let h = 0, w = 0, g = 1;
  for (let i = 0; i < n; i++) { let x = 0, y = 0; for (let c = 0; c < ch.length; c++) { x = Math.max(x, Math.abs(hi[c][i])); y = Math.max(y, Math.abs(ch[c][i])); } h = x > h ? x + (h - x) * a : x + (h - x) * r; w = y > w ? y + (w - y) * a : y + (w - y) * Math.exp(-1 / (SR * 0.15)); const s = h / (w + 1e-4), t = s > 0.3 ? Math.max(low, (0.3 / s) ** 2) : 1; g += (t - g) * 0.02; for (let c = 0; c < ch.length; c++) out[c][i] = lo[c][i] + hi[c][i] * g; } return out;
}
/** clicks and pops of a few samples (old records, cables): drawn new from both sides */
export function declick(ch, { by = 5 } = {}, tell = () => {}) {
  return ch.map((c, no) => {
    const o = c.slice(), n = c.length, d = new Float32Array(n); for (let i = 2; i < n - 2; i++) d[i] = Math.abs(c[i] - (c[i - 2] * -1 + 4 * c[i - 1] + 4 * c[i + 1] - c[i + 2]) / 6); // how badly the neighbours foretell it
    const B = 2048, lim = 16 - by; for (let p = 0; p < n; p += B) { if (p % (B * 200) === 0) tell((no + p / n) / ch.length); const z = Math.min(n, p + B); let s = 0; for (let i = p; i < z; i++) s += d[i]; const t = Math.max(0.004, (s / (z - p)) * lim); for (let i = Math.max(4, p); i < Math.min(z, n - 64); i++) if (d[i] > t) { let e = i; for (let k = i + 1, q = 0; q < 12 && k < n - 8 && k < i + 60; k++) { if (d[k] > t * 0.5) { e = k; q = 0; } else q++; } const a = i - 3, b = e + 3, L = b - a, m0 = (o[a] - o[a - 3]) / 3, m1 = (c[Math.min(n - 1, b + 3)] - c[b]) / 3; for (let k = 1; k < L; k++) { const x = k / L, x2 = x * x, x3 = x2 * x; o[a + k] = (2 * x3 - 3 * x2 + 1) * o[a] + (x3 - 2 * x2 + x) * L * m0 + (3 * x2 - 2 * x3) * c[b] + (x3 - x2) * L * m1; } i = b; } }
    return o;
  });
}
// ---------- colour ----------
/** warmth of tubes and tape: soft limits with overtones */
export const drive = (ch, { by = 30 } = {}) => { const k = 1 + (by / 100) * 7, q = 0.15, off = Math.tanh(q), f = 1 / (Math.tanh(k * 0.5 + q) - off) * 0.5; return ch.map((c) => { let x = 0, y = 0; return c.map((v) => { const s = (Math.tanh(v * k + q) - off) * f, h = s - x + 0.9995 * y; x = s; y = h; return h; }); }); };
/** wider or narrower between the loudspeakers; makes two sides of one */
export const width = (ch, { by = 130 } = {}) => { if (ch.length < 2) { const D = Math.round(SR * 0.011), m = ((by - 100) / 100) * 0.5; if (m <= 0) return ch.map((c) => c.slice()); return [ch[0].map((v, i) => v + m * (ch[0][i - D] || 0)), ch[0].map((v, i) => v - m * (ch[0][i - D] || 0))]; } const f = by / 100, [l, r] = ch; return [l.map((v, i) => (v + r[i]) / 2 + ((v - r[i]) / 2) * f), l.map((v, i) => (v + r[i]) / 2 - ((v - r[i]) / 2) * f)]; };
/** several voices of one: copies that waver a little */
export function chorus(ch, { by = 50 } = {}) {
  const n = ch[0].length, V = [[0.017, 0.31, 0, 0.9, 0.35], [0.023, 0.43, 2, 0.35, 0.9], [0.029, 0.23, 4, 0.7, 0.7]], m = by / 100, src2 = [ch[0], ch[1] || ch[0]], out = [new Float32Array(n), new Float32Array(n)], nrm = 1 / Math.sqrt(1 + 1.6 * m * m);
  for (let k = 0; k < 2; k++) { const s = src2[k], o = out[k]; for (let i = 0; i < n; i++) o[i] = s[i]; for (const [d, f, p, gl, gr] of V) { const g = (k ? gr : gl) * m; for (let i = 0; i < n; i++) { const q = i - SR * (d + 0.0022 * Math.sin((2 * Math.PI * f * i) / SR + p)); if (q < 1) continue; const j = q | 0; o[i] += g * (s[j] + (s[j + 1] - s[j]) * (q - j)); } } for (let i = 0; i < n; i++) o[i] *= nrm; } return out;
}
/** nothing below lo and above hi: telephone, old radio, a clean bass */
export const band = (ch, { lo = 300, hi = 3400 } = {}) => ch.map((c) => { let y = c; if (lo > 20) y = biquad(biquad(y, coef('high', lo, 0.541)), coef('high', lo, 1.307)); if (hi < 20000) y = biquad(biquad(y, coef('low', hi, 0.541)), coef('low', hi, 1.307)); return y === c ? c.slice() : y; });

// ---------- finding the beat ----------
/** the tempo of a recording and where the first beat lies: { bpm, at (samples), sure 0 … 1 } */
export function beat(ch) {
  const F = new FFT(1024), W = hann(1024), H = 441, n = ch[0].length, N = Math.floor((Math.min(n, SR * 240) - 1024) / H), O = new Float64Array(Math.max(0, N)), re = new Float64Array(1024), im = new Float64Array(1024); let was = new Float64Array(512); if (N < 400) return null;
  for (let f = 0; f < N; f++) { for (let i = 0; i < 1024; i++) { re[i] = (ch[0][f * H + i] + (ch[1] ? ch[1][f * H + i] : 0)) * W[i]; im[i] = 0; } F.run(re, im); const m = new Float64Array(512); let s = 0; for (let k = 2; k < 370; k++) { m[k] = Math.log1p(60 * Math.hypot(re[k], im[k])); const d = m[k] - was[k]; if (d > 0) s += d; } O[f] = f ? s : 0; was = m; }
  const M = new Float64Array(N); let s = 0; for (let f = -30; f < N; f++) { if (f + 30 < N) s += O[f + 30]; if (f - 31 >= 0) s -= O[f - 31]; if (f >= 0) M[f] = Math.max(0, O[f] - s / 61); }
  const at = (x) => { const j = x | 0; return j + 1 < N && j >= 0 ? M[j] + (M[j + 1] - M[j]) * (x - j) : 0; }, ac = (l) => { let v = 0; for (let f = 0; f + l < N - 1; f++) v += M[f] * at(f + l); return v / (N - l); }; const e = ac(0) + 1e-9; let best = null;
  for (let b = 45; b <= 210; b += b < 90 ? 0.5 : 1) { const l = 6000 / b, v = (ac(l) + 0.5 * ac(l * 2) + 0.25 * ac(l * 4)) * Math.exp(-0.5 * (Math.log2(b / 105) / 0.9) ** 2); if (!best || v > best.v) best = { b, v, r: ac(l) / e }; }
  let bpm = best.b, top = -1, ph = 0; for (let b = best.b - 1.5; b <= best.b + 1.5; b += 0.05) { const l = 6000 / b; for (let p = 0; p < l; p += 1) { let v = 0, c = 0; for (let x = p; x < N; x += l) { v += Math.max(at(x), 0.7 * at(x - 1), 0.7 * at(x + 1)); c++; } v /= c; if (v > top) { top = v; bpm = b; ph = p; } } }
  return { bpm: Math.round(bpm * 10) / 10, at: Math.round(ph * H + 512), sure: Math.max(0, Math.min(1, best.r)) };
}
export { tune };
const known = (f) => (ch, o) => [Float32Array.from(f(ch, o))]; // for numbers instead of sound
export const FX = { loud, limit, compress, gate, level, deess, declick, drive, width, chorus, band, tune, pitches: (ch, o, tell) => [pitchTrack(ch.length > 1 ? mono(ch)[0] : ch[0], tell)], lufs: known((ch) => [lufs(ch)]), beat: known((ch) => { const b = beat(ch); return b ? [b.bpm, b.at, b.sure] : [0, 0, 0]; }), gain, normalize, fade, reverse, mono, rumble, hum, center, denoise, stretch, pitch, resample: (ch, { f }) => resample(ch, f) };
