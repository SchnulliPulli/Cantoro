// Drums and beatboxing from a recording: finds every stroke, says which drum it is and writes the rhythm down.
// Everything is computed on the device from the sound, there is no net to load. Test: node tests/schlagohr.test.mjs
import { FFT } from './echo.js';
import { readTempo, toBeat } from './transcribe.js';
import { gridCost } from './rhythm.js';
import { newScore } from './editor.js';
import { writeBar } from './drumgrid.js';

const N = 1024, SR = 44100, HOP = 256; // 23 ms windows every 5.8 ms
const EDGES = [40, 110, 190, 320, 600, 1200, 2500, 5000, 8500, 15000]; // nine bands
const B = EDGES.length - 1;
/** one channel at 44.1 kHz */
export function toMono(buf) {
  const n = buf.length, out = new Float32Array(n), C = buf.numberOfChannels; for (let c = 0; c < C; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) out[i] += d[i] / C; }
  const r = buf.sampleRate / SR; if (Math.abs(r - 1) < 1e-4) return out;
  const m = Math.floor(n / r), y = new Float32Array(m); for (let i = 0; i < m; i++) { const p = i * r, k = Math.floor(p), f = p - k; y[i] = out[k] * (1 - f) + (out[k + 1] || 0) * f; } return y;
}
// power in the bands for every frame; two real frames share one transform
export async function bands(x, pause = null) {
  const F = new FFT(N), T = Math.max(1, Math.floor((x.length - N) / HOP) + 1), P = new Float32Array(T * B), win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)), re = new Float64Array(N), im = new Float64Array(N);
  const of = Int8Array.from({ length: N / 2 }, (_, k) => { const f = (k * SR) / N; for (let b = 0; b < B; b++) if (f >= EDGES[b] && f < EDGES[b + 1]) return b; return -1; }); of[1] = 0;
  for (let t = 0; t < T; t += 2) {
    const a = t * HOP, c = a + HOP; for (let i = 0; i < N; i++) { re[i] = (x[a + i] || 0) * win[i]; im[i] = (x[c + i] || 0) * win[i]; }
    F.run(re, im);
    for (let k = 1; k < N / 2; k++) { const b = of[k]; if (b < 0) continue; const j = N - k, ar = re[k] + re[j], ai = im[k] - im[j], br = im[k] + im[j], bi = re[j] - re[k]; P[t * B + b] += (ar * ar + ai * ai) / 4; if (t + 1 < T) P[(t + 1) * B + b] += (br * br + bi * bi) / 4; }
    if (pause && t % 4000 === 3998) await pause(t / T);
  }
  return { P, T };
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
/** frames in which a stroke begins */
export function strokes({ P, T }) {
  // loudness of each band against its own loudest moments, so that hi-hats count as much as the bass drum
  const top = new Float64Array(B); for (let b = 0; b < B; b++) { const v = []; for (let t = 0; t < T; t += 2) v.push(P[t * B + b]); v.sort((x, y) => y - x); top[b] = v[Math.floor(v.length * 0.01)] || 1e-12; }
  const all = Math.max(...top), D = new Float32Array(T), L = new Float32Array(T * B); for (let b = 0; b < B; b++) { const ref = Math.max(top[b], all * 1e-4) * 0.004; for (let t = 0; t < T; t++) L[t * B + b] = Math.log(1 + P[t * B + b] / ref); }
  for (let t = 3; t < T; t++) for (let b = 0; b < B; b++) { const d = L[t * B + b] - Math.max(L[(t - 3) * B + b], L[(t - 2) * B + b]); if (d > 0) D[t] += d; }
  const out = [], W = 26;
  for (let t = 3; t < T - 2; t++) {
    const d = D[t]; if (d < 4.5 || d < D[t - 1] || d < D[t + 1]) continue; let hi = 0; for (let k = Math.max(0, t - 5); k <= Math.min(T - 1, t + 5); k++) if (D[k] > d) hi = 1; if (hi) continue;
    const near = []; for (let k = Math.max(0, t - W); k < Math.min(T, t + W); k++) near.push(D[k]); if (d < med(near) * 1.8 + 3.2) continue;
    if (out.length && t - out[out.length - 1] < 8) { if (d > D[out[out.length - 1]] * 1.5) out[out.length - 1] = t; continue; }
    out.push(t);
  }
  return out;
}
/** what rises at a stroke: share of the bands, strength, how long the high part rings (s), the pitch of the skin (Hz) */
export function look(x, { P, T }, t, next = T) {
  const at = (k, b) => (k >= 0 && k < T ? P[k * B + b] : 0), v = [], end = Math.min(T, next - 2);
  for (let b = 0; b < B; b++) { let hi = 0, lo = Infinity; for (let k = t - 1; k <= Math.min(t + 5, end); k++) hi = Math.max(hi, at(k, b)); for (let k = t - 6; k <= t - 3; k++) lo = Math.min(lo, at(k, b)); v.push(Math.max(0, hi - (lo === Infinity ? 0 : lo))); }
  const sum = v.reduce((a, b) => a + b, 0) || 1e-12, high = (k) => at(k, 7) + at(k, 8), h0 = Math.max(...[0, 1, 2, 3, 4].map((k) => high(t + k))) || 1e-12; let k = t + 4; while (k < Math.min(T, t + 170) && k < end && high(k) > h0 * 0.03) k++;
  // later, when the stick is over: wires of a snare rustle on, the skin of a tom sings
  const late = Array(B).fill(0); for (let q = t + 7; q < Math.min(t + 14, end, T); q++) for (let b = 0; b < B; b++) late[b] += at(q, b);
  const s = late.reduce((a, b) => a + b, 0) || 1e-12, a0 = Math.round(t * HOP + 0.02 * SR), len = Math.min(5000, x.length - a0, (next - t) * HOP - 0.02 * SR); let f0 = 0, best = 0;
  if (len > 1800) for (let f = 45; f <= 260; f *= 1.03) { let c = 0, d = 0; for (let i = 0; i < len; i += 8) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / len), p = (2 * Math.PI * f * i) / SR; c += x[a0 + i] * w * Math.cos(p); d += x[a0 + i] * w * Math.sin(p); } const e = c * c + d * d; if (e > best) { best = e; f0 = f; } }
  return { v: v.map((q) => q / sum), e: sum, ring: ((k - t) * HOP) / SR, cut: k >= end, late: late.map((q) => q / s), lateE: s, f0 };
}
const add = (v, a, b) => { let s = 0; for (let k = a; k < b; k++) s += v[k]; return s; };
/** numbers by which two sounds are compared */
export const print = (q) => [...q.v.map((x) => Math.log10(x + 0.002)), 1.5 * Math.log10(q.ring + 0.02)];
/** with the mouth: one sound at a time. own = learned prints per drum */
export function mouth(q, own = null) {
  if (own) { const p = print(q); let best = null; for (const [m, l] of Object.entries(own)) for (const o of l) { const d = Math.hypot(...o.map((x, i) => x - p[i])); if (!best || d < best.d) best = { d, m: +m }; } if (best) return [best.m]; }
  const lo = add(q.v, 0, 3), hi = add(q.v, 7, 9), top = add(q.v, 6, 9);
  if (lo > 0.45) return [36];
  if (hi > 0.42 || top > 0.8) return [q.ring > 0.16 && !q.cut ? 46 : 42];
  return [38];
}
/** a real kit: several drums at once. R = the usual strength of the bands in this recording */
export function kit(q, R) {
  const out = [], e = q.v.map((x) => x * q.e), low = e[0] + e[1], body = e[2] + e[3], mid = e[4] + e[5] + e[6], high = e[7] + e[8], lateHi = add(q.late, 5, 9), lateLo = add(q.late, 0, 4);
  const tom = q.f0 > 72 && lateLo > 0.9 && lateHi < 0.03 && low + e[2] > R.low * 0.05;
  const snare = !tom && mid > R.mid * 0.16 && body > R.mid * 0.06 && lateHi > 0.02 && (body + mid) > high * 0.5;
  if (tom) out.push(q.f0 > 150 ? 50 : q.f0 > 108 ? 47 : 43);
  else { if (e[0] > R.low * 0.12 && e[0] + e[1] > e[2] * 0.7) out.push(36); if (snare) out.push(38); }
  const free = !out.length || (out.length === 1 && out[0] === 36);
  if (high > R.high * 0.07 && free && (out.length === 0 || high > R.kick * 3)) out.push(q.ring > 0.42 ? 49 : q.ring > 0.16 && !q.cut ? 46 : 42);
  return out;
}
/** [{ m, on, off, vel }] from one channel at 44.1 kHz */
export async function hearDrums(x, { kind = 'kit', own = null, onProgress = null } = {}) {
  const S = await bands(x, onProgress ? (p) => { onProgress(p); return new Promise((r) => setTimeout(r)); } : null), O = strokes(S);
  let L = O.map((t, i) => ({ t, q: look(x, S, t, O[i + 1] ?? S.T) }));
  const es = L.map((l) => l.q.e).sort((a, b) => b - a), ref = es[Math.floor(es.length * 0.1)] || 1; L = L.filter((l) => l.q.e > ref * 2e-5 && l.q.e > 1e-7);
  const p90 = (f) => { const s = L.map((l) => f(l.q)).sort((a, b) => b - a); return s[Math.floor(s.length * 0.1)] || 1e-12; }, v = (q, a, b) => add(q.v, a, b) * q.e;
  const R = { low: p90((q) => v(q, 0, 2)), mid: p90((q) => v(q, 4, 7)), high: p90((q) => v(q, 7, 9)) };
  const kicks = L.filter((l) => add(l.q.v, 0, 2) > 0.85).map((l) => v(l.q, 7, 9)).sort((a, b) => a - b); R.kick = kicks[Math.floor(kicks.length * 0.25)] || 0;
  const out = [];
  for (const { t, q } of L) for (const m of kind === 'mouth' ? mouth(q, own) : kit(q, R)) out.push({ m, on: ((t - 1) * HOP + N / 2) / SR, off: ((t - 1) * HOP + N / 2) / SR + 0.1, vel: 0, e: q.e, hi: v(q, 7, 9) });
  // loudness of each drum against its own usual strength
  const by = new Map(); out.forEach((n) => (by.get(n.m) || by.set(n.m, []).get(n.m)).push(n.e)); by.forEach((l, m) => by.set(m, med(l)));
  out.forEach((n) => { n.vel = Math.max(0.2, Math.min(1, 0.7 * (n.e / by.get(n.m)) ** 0.3)); });
  return out;
}
/** learned sounds: the strokes of one recording in equal groups, e.g. four times each of three sounds */
export async function learn(x, ms = [36, 42, 38]) {
  const S = await bands(x), O = strokes(S), L = O.map((t, i) => look(x, S, t, O[i + 1] ?? S.T)), es = L.map((q) => q.e).sort((a, b) => b - a), Q = L.filter((q) => q.e > (es[2] || 0) * 1e-3);
  if (Q.length < ms.length * 2 || Q.length % ms.length) return { count: Q.length, own: null };
  const n = Q.length / ms.length; return { count: Q.length, own: Object.fromEntries(ms.map((m, i) => [m, Q.slice(i * n, (i + 1) * n).map(print)])) };
}
// what stands where in a bar when people play drums: bass drum on 1 and 3, snare on 2 and 4
const FIT = { 4: { k: [1, -0.3, 0.6, -0.3], s: [-0.7, 1, -0.4, 1] }, 3: { k: [1, -0.5, -0.4], s: [-0.6, 0.6, 0.8] }, 2: { k: [1, -0.4], s: [-0.6, 1] } };
/** the reading of the beats that looks most like a rhythm: same, twice or half as fast, and where the bar begins */
export function readBar(notes, beats, bpm, n = 0, forced = false) {
  const half = (k) => beats.filter((_, i) => i % 2 === k), twice = beats.flatMap((b, i) => (i + 1 < beats.length ? [b, (b + beats[i + 1]) / 2] : [b])), R = [[beats, bpm]]; if (!forced) { if (bpm * 2 < 200) R.push([twice, bpm * 2]); if (bpm / 2 > 55) R.push([half(0), bpm / 2], [half(1), bpm / 2]); }
  let best = null; const first = Math.min(...notes.map((x) => x.on));
  for (const [B2, q] of R) { if (B2.length < 2) continue; const P = notes.map((x) => toBeat(B2, x.on));
    for (const m of n ? [n] : [4, 3]) { const F = FIT[m] || { k: [1, ...Array(m - 1).fill(-0.2)], s: [-0.4, ...Array(m - 1).fill(0.3)] };
      for (let k = 0; k < m; k++) { let s = 0, w = 0; const cl = new Set();
        notes.forEach((x, i) => { const r = Math.round(P[i]), off = Math.abs(P[i] - r), at = (((r - k) % m) + m) % m, kick = x.m === 36, sn = x.m === 38, cr = x.m === 49; if (!kick && !sn && !cr) return; w++; s += off > 0.14 ? (Math.abs(off - 0.5) < 0.1 ? (sn ? -0.35 : -0.05) : -0.15) : sn ? F.s[at] : F.k[at]; if (kick && off <= 0.14 && !at) cl.add(Math.round((r - k) / m)); });
        const bars = Math.max(1, Math.round((Math.max(...P) - Math.min(...P)) / m)), p0 = toBeat(B2, first) - k, near = Math.abs(p0 - m * Math.round(p0 / m)) < 0.15, c = s / Math.max(4, w) + 0.35 * Math.min(1, cl.size / bars) - 0.45 * Math.log2(q / 100) ** 2 + (near ? 0.12 : 0) - (m === 3 ? 0.12 : 0); if (!best || c > best.c) best = { c, beats: B2, bpm: q, n: m, k }; } } }
  return best;
}
/** strokes -> a drum part. beats: 0 = found out */
export function drumsToScore(notes, { beats: nb = 0, beatType = 4, bpm = null, grid = 12, title = 'Rhythmus' } = {}) {
  notes = [...notes].sort((a, b) => a.on - b.on); const sc = newScore('drums'); sc.title = title; if (!notes.length) return { sc, bpm: 90, count: 0, beats: nb || 4, beatType, bars: 0 };
  // the bass drum and the snare carry the beat, the hi-hat only fills
  const W = notes.map((x) => ({ m: x.m === 36 ? 40 : 60, on: x.on, off: x.on + (x.m === 36 ? 0.3 : 0.12), vel: x.m === 36 ? 1 : x.m === 38 || x.m === 49 ? 0.75 : 0.25 }));
  const T0 = readTempo(W, { center: 100, bpm }), T = readBar(notes, T0.beats, T0.bpm, nb, !!bpm) || { ...T0, n: nb || 4, k: 0 }, bs = 60 / T.bpm, ons = notes.map((x) => toBeat(T.beats, x.on) * bs), at = gridCost(ons, bs, { at: true });
  const pos = notes.map((_, i) => { const q = Array.isArray(at) && at.length === notes.length ? at[i].b : null; return q != null && q >= 0 ? q : ons[i] / bs; });
  const n = T.n, shift = (n - T.k) % n, g = grid === 24 ? 24 : 0, unit = beatType === 8 ? 24 : 48, len = n * unit, bars = new Map();
  let first = Infinity; const H = notes.map((x, i) => { let t = pos[i] * 48; const s = (q) => Math.round(t / q) * q, a = s(g || 12), c = s(16); t = !g && Math.abs(t - c) + 1.6 < Math.abs(t - a) ? c : a; t += shift * 48 + len * 4; first = Math.min(first, Math.floor(t / len)); return { t, m: x.m, vel: x.vel }; });
  for (const h of H) { const m = Math.floor(h.t / len) - first; (bars.get(m) || bars.set(m, []).get(m)).push({ t: h.t % len, m: h.m, ...(h.vel > 0.88 && [38, 50, 47, 43].includes(h.m) ? { acc: 1 } : h.vel < 0.36 && h.m === 38 ? { gh: 1 } : {}) }); }
  sc.beats = n; sc.beatType = beatType; sc.tempo = Math.round(T.bpm); [...bars].sort((a, b) => a[0] - b[0]).forEach(([m, l]) => writeBar(sc, 0, m, l));
  return { sc, bpm: Math.round(T.bpm), count: notes.length, beats: n, beatType, bars: Math.max(...bars.keys()) + 1 };
}
