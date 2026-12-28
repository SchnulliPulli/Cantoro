// Audio editor: the pitch of a single voice, heard and changed. Pure functions, worked out in js/tonworker.js.
// The voice is taken apart into its periods and put together again closer or wider (PSOLA): the sound of the vowels stays.
import { SR } from './tonkern.js';

export const HOP = 441; // 10 ms
/** pitch every 10 ms as a MIDI number with cents, NaN where nobody sings. One voice at a time */
export function pitchTrack(x, tell = () => {}) {
  const D = 4, r = SR / D, n = Math.floor(x.length / D), y = new Float32Array(n), W = 520, lo = Math.floor(r / 1100), hi = Math.ceil(r / 65), N = Math.ceil(x.length / HOP), out = new Float32Array(N).fill(NaN), nd = new Float32Array(hi + 2);
  for (let i = 0; i < n; i++) y[i] = (x[i * D] + x[i * D + 1] + x[i * D + 2] + x[i * D + 3]) / 4;
  let top = 0; const E = new Float32Array(N); for (let f = 0; f < N; f++) { const a = Math.max(0, Math.round((f * HOP) / D) - 260), b = Math.min(n, a + 520); let s = 0; for (let i = a; i < b; i++) s += y[i] * y[i]; E[f] = Math.sqrt(s / 520); if (E[f] > top) top = E[f]; }
  const gate = Math.max(0.002, top * 0.04);
  for (let f = 0; f < N; f++) {
    if (f % 200 === 0) tell(f / N); if (E[f] < gate) continue; const c = Math.round((f * HOP) / D), a = c - ((W + hi) >> 1); if (a < 0 || a + W + hi + 1 >= n) continue;
    let e0 = 0, e1 = 0; for (let i = 0; i < W; i++) { e0 += y[a + i] ** 2; e1 += y[a + lo - 1 + i] ** 2; }
    for (let t = lo - 1; t <= hi + 1; t++) { let s = 0; for (let i = 0; i < W; i++) s += y[a + i] * y[a + i + t]; nd[t] = (2 * s) / (e0 + e1 + 1e-12); e1 += y[a + t + W] ** 2 - y[a + t] ** 2; }
    let best = 0; for (let t = lo; t <= hi; t++) if (nd[t] > nd[t - 1] && nd[t] >= nd[t + 1] && nd[t] > best) best = nd[t]; if (best < 0.82) continue;
    let t = lo; while (!(nd[t] > nd[t - 1] && nd[t] >= nd[t + 1] && nd[t] >= 0.9 * best)) t++;
    // once more at the full rate: a cent counts
    const T0 = t * D, C = Math.round(f * HOP), L = Math.min(1600, Math.max(700, 3 * T0)), s0 = C - ((L + T0) >> 1); let bt = T0, bv = -1; const v = [];
    if (s0 < 0 || s0 + L + T0 + D + 1 >= x.length) continue; for (let k = -D - 1; k <= D + 1; k++) { let s = 0, p = 0, q = 0; for (let i = 0; i < L; i += 2) { const u = x[s0 + i], w = x[s0 + i + T0 + k]; s += u * w; p += u * u; q += w * w; } const z = s / Math.sqrt(p * q + 1e-12); v.push(z); if (z > bv) { bv = z; bt = k + D + 1; } }
    const A = v[bt - 1], B = v[bt], Q = v[bt + 1], d = A != null && Q != null && A - 2 * B + Q ? (0.5 * (A - Q)) / (A - 2 * B + Q) : 0; out[f] = 69 + 12 * Math.log2(SR / (T0 + bt - D - 1 + Math.max(-0.5, Math.min(0.5, d))) / 440);
  }
  // single frames that jump by an octave or stand alone are mistakes
  const w = out.slice(); for (let f = 0; f < N; f++) { const l = []; for (let k = -3; k <= 3; k++) if (w[f + k] === w[f + k] && w[f + k] != null) l.push(w[f + k]); if (l.length < 4) { out[f] = NaN; continue; } if (w[f] !== w[f]) continue; l.sort((a, b) => a - b); const m = l[l.length >> 1]; if (Math.abs(w[f] - m) > 1.5) out[f] = m; }
  return out;
}
export const SCALES = { dur: [0, 2, 4, 5, 7, 9, 11], moll: [0, 2, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], alle: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] };
/** all tones of a key as MIDI numbers */
const tonesOf = (root, scale) => { const S = SCALES[scale] || SCALES.alle, l = []; for (let o = -1; o < 11; o++) for (const s of S) l.push(o * 12 + root + s); return l.sort((a, b) => a - b); };
/** what each 10 ms has to be moved by, in semitones. by: 0 … 1 how close to the tone; soft: 0 hard … 1 keeps vibrato and slides; step: another tone of the key, so many steps away */
export function moves(P, { root = 0, scale = 'alle', by = 1, soft = 0.6, step = 0 } = {}) {
  const L = tonesOf(root, scale), R = Math.round(2 + soft * 14), out = new Float32Array(P.length); let was = null;
  for (let f = 0; f < P.length; f++) {
    if (P[f] !== P[f]) { was = null; continue; } let s = 0, n = 0; for (let k = -R; k <= R; k++) { const v = P[f + k]; if (v === v && v != null && Math.abs(v - P[f]) < 1.2) { s += v; n++; } } const m = s / n;
    let i = 0, d = 99; for (let k = 0; k < L.length; k++) { const e = Math.abs(L[k] - m) - (k === was ? 0.15 : 0); if (e < d) { d = e; i = k; } } was = i;
    const to = L[Math.max(0, Math.min(L.length - 1, i + step))]; out[f] = to - L[i] + (L[i] - m) * by;
  }
  // from tone to tone in a few hundredths of a second, never at once
  const g = Math.round(1 + soft * 5), o = out.slice(); for (let f = 0; f < P.length; f++) { if (P[f] !== P[f]) continue; let s = 0, n = 0; for (let k = -g; k <= g; k++) if (P[f + k] === P[f + k] && P[f + k] != null) { s += out[f + k]; n++; } o[f] = s / n; } return o;
}
/** the voice with every place moved by M (semitones, every 10 ms); P: its pitch */
export function shiftVoice(ch, P, M, tell = () => {}) {
  const n = ch[0].length, x = ch.length > 1 ? ch[0].map((v, i) => (v + ch[1][i]) / 2) : ch[0], marks = [], per = [], at = (s) => Math.max(0, Math.min(P.length - 1, Math.round(s / HOP))), U = 220;
  let hi = 0, lo = 0; for (let i = 0; i < n; i += 3) { if (x[i] > 0) hi += x[i] ** 3; else lo -= x[i] ** 3; } const sg = hi >= lo ? 1 : -1; // the side with the sharper peaks marks the period
  for (let p = 0, v = false; p < n;) {
    const f = P[at(p)]; if (f !== f) { marks.push(p); per.push(0); p += U; v = false; continue; } const T = SR / (440 * 2 ** ((f - 69) / 12)), a = Math.round(v ? p - T * 0.18 : p), b = Math.min(n - 1, Math.round(v ? p + T * 0.18 : p + T)); let m = Math.min(n - 1, Math.round(p)), top = -9; for (let i = Math.max(0, a); i <= b; i++) { const z = x[i] * sg - (v ? Math.abs(i - p) / T * 0.05 : 0); if (z > top) { top = z; m = i; } }
    if (marks.length && m <= marks[marks.length - 1]) m = marks[marks.length - 1] + Math.round(T); if (m >= n) break; marks.push(m); per.push(T); p = m + T; v = true;
  }
  const out = ch.map(() => new Float32Array(n)), W = new Float32Array(n); let k = 0, no = 0;
  for (let t = 0; t < n && k < marks.length;) {
    while (k + 1 < marks.length && Math.abs(marks[k + 1] - t) <= Math.abs(marks[k] - t)) k++; const T = per[k];
    if (!T) { // a consonant, breath: as it is
      const m = marks[k], a = Math.max(0, m - U), b = Math.min(n, m + U); for (let i = a; i < b; i++) { const w = 0.5 + 0.5 * Math.cos((Math.PI * (i - m)) / U); W[i] += w; for (let c = 0; c < ch.length; c++) out[c][i] += ch[c][i] * w; }
      t = k + 1 < marks.length ? Math.max(t + 1, marks[k + 1]) : n; if (k + 1 < marks.length) k++; continue;
    }
    const m = marks[k], q = Math.round(t), h = Math.max(8, Math.round(T)); for (let i = -h; i < h; i++) { const s = m + i, d = q + i; if (s < 0 || s >= n || d < 0 || d >= n) continue; const w = 0.5 + 0.5 * Math.cos((Math.PI * i) / h); W[d] += w; for (let c = 0; c < ch.length; c++) out[c][d] += ch[c][s] * w; }
    t += T / 2 ** (M[at(m)] / 12); if (++no % 400 === 0) tell(t / n);
  }
  // closer together: louder by the overlap; it is evened out, but never blown up where hardly anything lies
  for (let i = 0; i < n; i++) { const w = Math.max(0.35, W[i]); for (const c of out) c[i] /= w; } return out;
}
/** sung tones onto the tones of the key (step 0) or a second voice in the same key (step ±2: a third) */
export function tune(ch, o = {}, tell = () => {}) {
  const x = ch.length > 1 ? ch[0].map((v, i) => (v + ch[1][i]) / 2) : ch[0], P = pitchTrack(x, (p) => tell(p * 0.7)); if (!P.some((v) => v === v)) throw new Error('Hier ist keine einzelne Stimme zu erkennen. Das geht nur mit einer Stimme allein, nicht mit Akkorden oder Chor.');
  return shiftVoice(ch, P, moves(P, o), (p) => tell(0.7 + p * 0.3));
}
/** the key that fits the sung tones best: { root, scale } */
export function keyOf(P) {
  const H = new Array(12).fill(0); for (const v of P) if (v === v) H[((Math.round(v) % 12) + 12) % 12]++; const K = { dur: [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], moll: [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17] }; let best = { root: 0, scale: 'dur' }, top = -9; const mean = (l) => l.reduce((a, v) => a + v, 0) / 12, mh = mean(H);
  for (const s of ['dur', 'moll']) for (let r = 0; r < 12; r++) { const mk = mean(K[s]); let a = 0, b = 0, c = 0; for (let i = 0; i < 12; i++) { const u = H[(i + r) % 12] - mh, w = K[s][i] - mk; a += u * w; b += u * u; c += w * w; } const z = a / Math.sqrt(b * c + 1e-9); if (z > top) { top = z; best = { root: r, scale: s }; } } return best;
}
