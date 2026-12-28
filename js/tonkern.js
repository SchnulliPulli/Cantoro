// Audio editor, the core without any screen: a project is a list of tracks, a track a list of clips. A clip only points into a
// source (sound that never changes), so every cut can be undone and nothing of a recording is ever lost.
// All places and lengths are whole samples at SR. A source looks like an AudioBuffer (getChannelData, length, numberOfChannels).
export const SR = 44100;
let n0 = 0;
export const uid = (p = '') => p + Date.now().toString(36) + (n0++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
export const newTrack = (name = 'Spur', clips = []) => ({ id: uid('t'), name, vol: 0, pan: 0, mute: false, solo: false, eq: [0, 0, 0], comp: 0, rev: 0, echo: 0, clips });
export const newProject = (name = 'Neues Projekt') => ({ v: 1, id: uid('p'), name, tracks: [], bpm: 90, beats: 4, metro: false, count: true });
export const newClip = (src, at, off, len, g = 1) => ({ id: uid('c'), src, at: Math.round(at), off: Math.round(off), len: Math.round(len), g });
export const db = (x) => Math.pow(10, x / 20);
const byAt = (a, b) => a.at - b.at;
export const trackEnd = (t) => t.clips.reduce((m, c) => Math.max(m, c.at + c.len), 0);
export const endOf = (p) => p.tracks.reduce((m, t) => Math.max(m, trackEnd(t)), 0);

/** the clips cut in two at x */
export function splitAt(t, x) {
  const out = []; for (const c of t.clips) { const k = x - c.at; if (k > 0 && k < c.len) { const l = { ...c, len: k }, r = { ...c, id: uid('c'), at: x, off: c.off + k, len: c.len - k }; delete l.fo; delete r.fi; out.push(l, r); } else out.push(c); }
  t.clips = out.sort(byAt); return t;
}
/** what lies between a and b, starting at 0 */
export function sliceOf(t, a, b) {
  const q = { clips: t.clips.map((c) => ({ ...c })) }; splitAt(q, a); splitAt(q, b);
  return q.clips.filter((c) => c.at >= a && c.at + c.len <= b).map((c) => ({ ...c, id: uid('c'), at: c.at - a }));
}
/** takes a … b away; close: what follows moves up */
export function cutOut(t, a, b, close = true) {
  if (b <= a) return t; splitAt(t, a); splitAt(t, b);
  t.clips = t.clips.filter((c) => !(c.at >= a && c.at + c.len <= b)); if (close) { for (const c of t.clips) if (c.at >= b) c.at -= b - a; if (t.env && t.env.length) { const x = envAt(t.env, a), y = envAt(t.env, b); t.env = [...t.env.filter((p) => p[0] < a), [a, x], ...(Math.abs(x - y) > 0.01 ? [[a + 1, y]] : []), ...t.env.filter((p) => p[0] > b).map((p) => [p[0] - b + a, p[1]])]; } } return t;
}
/** clips (from sliceOf) at x; push: what follows makes room, else it is written over */
export function insertAt(t, x, clips, len, push = true) {
  if (push) { splitAt(t, x); for (const c of t.clips) if (c.at >= x) c.at += len; if (t.env && t.env.length) { const v = envAt(t.env, x); t.env = [...t.env.filter((p) => p[0] < x), [x, v], [x + len, v], ...t.env.filter((p) => p[0] > x).map((p) => [p[0] + len, p[1]])]; } } else cutOut(t, x, x + len, false);
  t.clips.push(...clips.map((c) => ({ ...c, id: uid('c'), at: c.at + x }))); t.clips.sort(byAt); return t;
}
/** a … b becomes one new clip that may be longer or shorter */
export function replaceRange(t, a, b, src, len) { const E = t.env, f = len / Math.max(1, b - a); delete t.env; cutOut(t, a, b, true); insertAt(t, a, [newClip(src, 0, 0, len)], len, true); if (E) t.env = E.map(([x, v]) => [x <= a ? x : x >= b ? x + len - b + a : Math.round(a + (x - a) * f), v]); return t; }
/** the volume curve of a track at x, in dB: a line from point to point */
export function envAt(E, x) { if (!E || !E.length) return 0; if (x <= E[0][0]) return E[0][1]; for (let i = 1; i < E.length; i++) if (x < E[i][0]) { const [a, u] = E[i - 1], [b, v] = E[i]; return u + ((v - u) * (x - a)) / Math.max(1, b - a); } return E[E.length - 1][1]; }
/** a clip to another place, maybe on another track; it lies over what is there */
export function moveClip(p, id, to, at) {
  const from = p.tracks.find((t) => t.clips.some((c) => c.id === id)), c = from && from.clips.find((x) => x.id === id), T = p.tracks.find((t) => t.id === to) || from; if (!c) return p;
  from.clips = from.clips.filter((x) => x !== c); const x = Math.max(0, Math.round(at)); cutOut(T, x, x + c.len, false); T.clips.push({ ...c, at: x }); T.clips.sort(byAt); return p;
}
/** pulls the left or right edge of a clip to x: shorter, or longer as far as there is sound and room */
export function trimClip(t, id, side, x, srcLen) {
  const i = t.clips.findIndex((c) => c.id === id), c = t.clips[i]; if (!c) return t; const MIN = SR / 100, L = t.clips[i - 1], R = t.clips[i + 1];
  if (side === 'l') { const lo = Math.max(0, c.at - c.off, L ? L.at + L.len : 0), d = Math.round(Math.max(lo, Math.min(c.at + c.len - MIN, x))) - c.at; c.at += d; c.off += d; c.len -= d; }
  else { const hi = Math.min(c.at + srcLen - c.off, R ? R.at : Infinity); c.len = Math.round(Math.max(c.at + MIN, Math.min(hi, x))) - c.at; }
  return t;
}
/** clips that go on without a break in the same source become one again */
export function joined(clips) {
  const out = []; for (const c of [...clips].sort(byAt)) { const p = out[out.length - 1]; if (p && p.src === c.src && p.g === c.g && !p.fo && !c.fi && p.at + p.len === c.at && p.off + p.len === c.off) p.len += c.len; else out.push({ ...c }); if (out[out.length - 1] !== p || !p) continue; if (c.fo) p.fo = c.fo; } return out;
}
const RAMP = 132; // 3 ms: a cut in the middle of a wave must not click
/** how long a clip swells and dies away; both together never longer than the clip */
export function fades(c) { let fi = Math.max(0, c.fi || 0), fo = Math.max(0, c.fo || 0); if (fi + fo > c.len) { const f = c.len / (fi + fo); fi = Math.floor(fi * f); fo = Math.floor(fo * f); } return { fi, fo }; }
/** the clips as they are played: { at, off, len, g, src, in, out } with the lengths of the tiny ramps at hard cuts */
export function pieces(t, srcOf) {
  const L = joined(t.clips), val = (c, k) => { const s = srcOf(c.src); let v = 0; for (let i = 0; s && i < s.numberOfChannels; i++) v += (s.getChannelData(i)[c.off + k] || 0) / s.numberOfChannels; return v * c.g; };
  const flows = (p, c) => { if (!p || !c || p.at + p.len !== c.at) return false; const a = val(p, p.len - 1), b = val(c, 0); return Math.abs(b - a) <= 0.006 + 2 * Math.max(Math.abs(a - val(p, p.len - 2)), Math.abs(val(c, 1) - b)); };
  return L.map((c, i) => { const s = srcOf(c.src), r = Math.min(RAMP, c.len >> 1); const e = fades(c), I = (v) => Math.max(v, e.fi), O = (v) => Math.max(v, e.fo); return { ...c, in: I(c.off === 0 && !(L[i - 1] && L[i - 1].at + L[i - 1].len === c.at) ? 0 : flows(L[i - 1], c) ? 0 : r), out: O(s && c.off + c.len >= s.length && !(L[i + 1] && c.at + c.len === L[i + 1].at) ? 0 : flows(c, L[i + 1]) ? 0 : r) }; });
}
/** the sound of a track between a and b, without its effects: [left] or [left, right] */
export function rangeSound(t, a, b, srcOf) {
  const P = pieces(t, srcOf).filter((c) => c.at < b && c.at + c.len > a), K = P.some((c) => (srcOf(c.src) || {}).numberOfChannels > 1) ? 2 : 1, out = Array.from({ length: K }, () => new Float32Array(b - a));
  for (const c of P) {
    const s = srcOf(c.src); if (!s) continue; const i0 = Math.max(0, a - c.at), i1 = Math.min(c.len, b - c.at);
    for (let k = 0; k < K; k++) { const d = s.getChannelData(Math.min(k, s.numberOfChannels - 1)), o = out[k], x = c.at - a; for (let i = i0; i < i1; i++) { let g = c.g; if (i < c.in) g *= i / c.in; if (i >= c.len - c.out) g *= (c.len - 1 - i) / c.out; o[x + i] = (d[c.off + i] || 0) * g; } }
  }
  return out;
}
/** the part of a … b that really holds clips, or null */
export function filled(t, a, b) { let lo = Infinity, hi = -1; for (const c of t.clips) { const x = Math.max(a, c.at), y = Math.min(b, c.at + c.len); if (y > x) { lo = Math.min(lo, x); hi = Math.max(hi, y); } } return hi < 0 ? null : [lo, hi]; }
/** which tracks sound: solo beats mute */
export const audible = (p) => { const solo = p.tracks.some((t) => t.solo); return p.tracks.filter((t) => (solo ? t.solo : !t.mute)); };
/** sources that the project uses */
export const usedSources = (p) => new Set(p.tracks.flatMap((t) => t.clips.map((c) => c.src)));

// ---------- the picture of a source: lowest and highest value of every 256 samples, and of 16 such blocks ----------
export const BLOCK = 256;
export function peaksOf(s) {
  const K = s.numberOfChannels, n = Math.ceil(s.length / BLOCK), lo = new Float32Array(n), hi = new Float32Array(n);
  for (let k = 0; k < K; k++) { const d = s.getChannelData(k); for (let i = 0, p = 0; i < n; i++) { let a = lo[i], b = hi[i]; const e = Math.min(s.length, p + BLOCK); for (; p < e; p++) { const v = d[p]; if (v < a) a = v; if (v > b) b = v; } lo[i] = a; hi[i] = b; } }
  const m = Math.ceil(n / 16), lo2 = new Float32Array(m), hi2 = new Float32Array(m); for (let i = 0; i < n; i++) { const j = i >> 4; if (lo[i] < lo2[j]) lo2[j] = lo[i]; if (hi[i] > hi2[j]) hi2[j] = hi[i]; }
  return { lo, hi, lo2, hi2 };
}
/** lowest and highest value between two samples of a source */
export function span(s, P, a, b) {
  a = Math.max(0, Math.floor(a)); b = Math.min(s.length, Math.max(a + 1, Math.ceil(b))); let lo = 0, hi = 0, L, H, i, e;
  if (b - a < BLOCK * 2) { for (let k = 0; k < s.numberOfChannels; k++) { const d = s.getChannelData(k); for (let j = a; j < b; j++) { if (d[j] < lo) lo = d[j]; if (d[j] > hi) hi = d[j]; } } return [lo, hi]; }
  if (b - a < BLOCK * 32) { L = P.lo; H = P.hi; i = a >> 8; e = Math.min(L.length, Math.ceil(b / BLOCK)); } else { L = P.lo2; H = P.hi2; i = a >> 12; e = Math.min(L.length, Math.ceil(b / 4096)); }
  for (; i < e; i++) { if (L[i] < lo) lo = L[i]; if (H[i] > hi) hi = H[i]; } return [lo, hi];
}
/** where sound begins and ends: [first, last + 1] above the level, with a little air */
export function soundEdges(ch, level = 0.006, air = SR * 0.08) {
  const n = ch[0].length, loud = (i) => ch.some((c) => Math.abs(c[i]) > level); let a = 0, b = n - 1; while (a < n && !loud(a)) a++; if (a >= n) return null; while (b > a && !loud(b)) b--;
  return [Math.max(0, Math.round(a - air)), Math.min(n, Math.round(b + air))];
}

// ---------- keeping a source: 16 bit and the loudest value ----------
export function pack(s) {
  const K = s.numberOfChannels, n = s.length, out = new Int16Array(n * K); let top = 1e-9; for (let k = 0; k < K; k++) { const d = s.getChannelData(k); for (let i = 0; i < n; i++) { const v = Math.abs(d[i]); if (v > top) top = v; } }
  const f = 32767 / top; for (let k = 0; k < K; k++) { const d = s.getChannelData(k); for (let i = 0, j = k * n; i < n; i++, j++) out[j] = Math.round(d[i] * f); } return { ch: K, n, top, data: out.buffer };
}
export function unpack({ ch, n, top, data }) { const a = new Int16Array(data), f = top / 32767; return Array.from({ length: ch }, (_, k) => { const o = new Float32Array(n); for (let i = 0, j = k * n; i < n; i++, j++) o[i] = a[j] * f; return o; }); }

// ---------- places ----------
/** a soft passage between two clips that touch: the sound around the cut, one dying away while the other swells. → { a, b, ch } or null if there is nothing left to use */
export function crossfade(l, r, srcOf, want = SR) {
  const S1 = srcOf(l.src), S2 = srcOf(r.src), x = r.at; if (!S1 || !S2 || l.at + l.len !== x) return null; const d = Math.min(want >> 1, S1.length - l.off - l.len, r.off, l.len >> 1, r.len >> 1); if (d < SR / 200) return null;
  const n = d * 2, K = Math.max(S1.numberOfChannels, S2.numberOfChannels), ch = Array.from({ length: K }, (_, k) => { const a = S1.getChannelData(Math.min(k, S1.numberOfChannels - 1)), b = S2.getChannelData(Math.min(k, S2.numberOfChannels - 1)), o = new Float32Array(n), p = l.off + l.len - d, q = r.off - d; for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * (Math.PI / 2); o[i] = a[p + i] * l.g * Math.cos(t) + b[q + i] * r.g * Math.sin(t); } return o; }); return { a: x - d, b: x + d, ch };
}
/** places of rest: [[from, to] …] at least `min` seconds long and clearly quieter than the rest */
export function pauses(ch, { min = 1.5, under = 26 } = {}) {
  const H = 2205, n = ch[0].length, N = Math.floor(n / H), E = new Float32Array(N); for (let k = 0; k < N; k++) { let e = 0; for (const c of ch) for (let i = k * H, z = i + H; i < z; i += 2) e += c[i] * c[i]; E[k] = 10 * Math.log10(e / (H * ch.length) * 2 + 1e-10); }
  const S = [...E].sort((a, b) => a - b), lim = Math.max(-58, Math.min(S[Math.floor(N * 0.85)] - under, -20)), out = []; let a = -1; for (let k = 0; k <= N; k++) { const q = k < N && E[k] < lim; if (q && a < 0) a = k; if (!q && a >= 0) { if ((k - a) * H >= min * SR) out.push([a * H, k * H]); a = -1; } } return out;
}
/** marks move along when all of a project is cut or gets longer */
export function shiftMarks(L, a, b, by) { return (L || []).filter((m) => !(by < 0 && m.x > a && m.x < b)).map((m) => (m.x >= b ? { ...m, x: m.x + by } : m)); }
/** the parts between the marks: [{ name, a, b }] */
export function parts(L, end) { const M = [...(L || [])].filter((m) => m.x < end).sort((a, b) => a.x - b.x), out = []; if (!M.length || M[0].x > SR / 2) M.unshift({ x: 0, name: 'Anfang' }); M.forEach((m, i) => { const b = M[i + 1] ? M[i + 1].x : end; if (b - m.x > SR / 10) out.push({ name: m.name, a: m.x, b }); }); return out; }
