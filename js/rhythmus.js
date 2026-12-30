// "Rhythmus auf Noten": gives notes that are already there another rhythm. Pure functions, no screen.
// A rhythm is { len, e: [[start, length], …] } in ticks (48 = a quarter); what lies between is a rest.
import { layout, evLen, tupGroups, openAt, putAt, notateLine, restsFrom, fixSlurs, VKEY } from './editor.js';
const Q = 48, ROW = (a) => { let t = 0; const e = []; for (const l of a) { if (l > 0) e.push([t, l]); t += Math.abs(l); } return { len: t, e }; };
const P = (id, name, a) => ({ id, name, ...ROW(a) });
/** [group, patterns]; a negative number is a rest */
export const PATTERNS = [
  ['Gerade', [P('w', 'Ganze', [192]), P('h', 'Halbe', [96, 96]), P('q', 'Viertel', [48]), P('e', 'Achtel', [24, 24]), P('s', 'Sechzehntel', [12, 12, 12, 12]), P('hqq', 'Halbe, zwei Viertel', [96, 48, 48]), P('qqh', 'zwei Viertel, Halbe', [48, 48, 96]), P('qee', 'Viertel, zwei Achtel', [48, 24, 24]), P('eeq', 'zwei Achtel, Viertel', [24, 24, 48])]],
  ['Punktiert', [P('hq', 'Punktierte Halbe, Viertel', [144, 48]), P('dqe', 'Punktierte Viertel, Achtel', [72, 24]), P('des', 'Punktierte Achtel, Sechzehntel', [36, 12]), P('sde', 'Sechzehntel, punktierte Achtel', [12, 36]), P('ess', 'Achtel, zwei Sechzehntel', [24, 12, 12]), P('sse', 'zwei Sechzehntel, Achtel', [12, 12, 24])]],
  ['Synkopen', [P('eqe', 'Synkope', [24, 48, 24]), P('ses', 'Kleine Synkope', [12, 24, 12]), P('off', 'Nachschlagende Achtel', [-24, 24]), P('back', 'Auf 2 und 4', [-48, 48]), P('char', 'Charleston', [72, 24, -96]), P('322', '3 + 3 + 2', [72, 72, 48]), P('bossa', 'Bossa', [72, 24, 48, 24, 24]), P('clave', 'Clave 3–2', [72, 72, 96, 48, 96])]],
  ['Triolen und Dreier', [P('t', 'Achteltriole', [16, 16, 16]), P('tqe', 'Swing (Triole)', [32, 16]), P('T', 'Vierteltriole', [32, 32, 32]), P('hq3', 'Halbe, Viertel', [96, 48]), P('qh3', 'Viertel, Halbe', [48, 96]), P('qe6', 'Viertel, Achtel (6/8)', [48, 24]), P('eee6', 'drei Achtel (6/8)', [24, 24, 24]), P('sic', 'Siciliano (6/8)', [36, 12, 24])]],
];
export const patternOf = (id) => PATTERNS.flatMap((g) => g[1]).find((p) => p.id === id) || null;

/** the sounding notes between two times, ties joined: [{ a, b, e }], e = the event they start with */
export function sounds(ev, t0, t1) {
  tupGroups(ev); const out = []; let t = 0, open = null;
  for (const e of ev) {
    if (e.gr) continue; const l = evLen(e), a = t, b = t + l; t = b; if (b <= t0) { open = null; continue; } if (a >= t1) break;
    if (e.rest) { open = null; continue; }
    if (open && e.n.some((n) => open.e.n.some((q) => q.m === n.m))) { open.b = Math.min(t1, b); if (e.slE) open.slE = true; } else { open = { a: Math.max(t0, a), b: Math.min(t1, b), e, slE: !!e.slE }; out.push(open); }
    if (!e.tie) open = null;
  }
  return out;
}
/** the rhythm of some events, e.g. of the clipboard */
export function rhythmOf(evs) { evs = JSON.parse(JSON.stringify(evs)); tupGroups(evs); const len = evs.reduce((a, e) => a + evLen(e), 0); return { len, e: sounds(evs, 0, len).map((s) => [s.a, s.b - s.a]) }; }
/** the rhythm of another line between two times */
export const rhythmAt = (ev, t0, t1) => ({ len: t1 - t0, e: sounds(JSON.parse(JSON.stringify(ev)), t0, t1).map((s) => [s.a - t0, s.b - s.a]) });

/** where the pattern sounds between t0 and t1. It begins anew in every bar unless it is longer than one */
export function onsets(sc, t0, t1, pat) {
  const L = layout(sc), out = []; if (!(pat.len > 0)) return out; const long = (m) => pat.len > L.mLen[m];
  const lay = (from, to) => { for (let s = from; s < to; s += pat.len) for (const [a, l] of pat.e) if (s + a < to) out.push([s + a, Math.min(to, s + a + l)]); };
  const m0 = L.measAt(t0); if (long(m0)) { lay(t0, t1); return out; }
  for (let m = m0; m < L.nMeas && L.mStart[m] < t1; m++) lay(L.mStart[m], L.mStart[m] + L.mLen[m]);
  return out.filter(([a, b]) => b > t0 && a < t1).map(([a, b]) => [Math.max(a, t0), Math.min(b, t1)]);
}
const KEEP = ['d', 'dots', 'rest', 'n', 'tie', 'tup', 'tl', 'slE', 'bk', 'sx', 'rp', 'hid'];
/** how: 'order' = one tone after the other, 'harm' = what sounds at that moment is struck in the rhythm.
 *  Answers { n: notes written, left: tones without a place } or false. */
export function applyRhythm(sc, gi, v, t0, t1, pat, how = 'order') {
  const S = sc.parts.flatMap((p) => p.staves)[gi], ev = S && S[VKEY[v]]; if (!ev || t1 <= t0) return false; const src = sounds(ev, t0, t1), on = onsets(sc, t0, t1, pat); if (!src.length || !on.length) return false;
  const ns = [], used = new Set(); let left = 0, k = 0;
  for (const [a, b] of on) {
    const i = how === 'order' ? (k < src.length ? k++ : -1) : src.findIndex((s) => s.a <= a && s.b > a); if (i < 0) continue;
    ns.push({ m: i, a: a - t0, b: b - t0 }); used.add(i); // the "pitch" is the number of the tone for now
  }
  if (!ns.length) return false; if (how === 'order') left = src.length - k; else left = src.filter((s, i) => !used.has(i)).length;
  const evs = []; notateLine(sc, evs, ns, t0); const seen = new Set(); let was = null, last = {};
  for (const e of evs) {
    if (e.rest) { was = null; continue; } const i = e.n[0].m, s = src[i], own = JSON.parse(JSON.stringify(s.e)); e.n = own.n;
    if (!seen.has(i)) { seen.add(i); for (const q of Object.keys(own)) if (!KEEP.includes(q)) e[q] = own[q]; } else if (was !== i && own.art) e.art = own.art; // struck again: the way of playing, not the word
    last[i] = e; was = e.tie ? i : null;
  }
  src.forEach((s, i) => { if (s.slE && last[i]) last[i].slE = true; });
  const grace = ev.some((e) => e.gr); if (grace) { let t = 0; for (let i = ev.length - 1; i >= 0; i--) if (ev[i].gr) { t = 0; for (let q = 0; q < i; q++) t += evLen(ev[q]); if (t >= t0 && t < t1) ev.splice(i, 1); } }
  const at = openAt(sc, ev, t0); putAt(sc, ev, at, evs); const len = evs.reduce((q, e) => q + evLen(e), 0); if (len < t1 - t0) { const i = openAt(sc, ev, t0 + len); putAt(sc, ev, i, restsFrom(sc, ev, i, t1 - t0 - len)); }
  fixSlurs(ev); return { n: ns.length, left };
}

/** taps [{ on, off }] in seconds after the first beat → a rhythm of whole bars. grid in ticks */
export function tapped(taps, beatSec, beatTicks, barTicks, bars = 1, grid = 12) {
  const len = barTicks * bars, u = (s) => (s / beatSec) * beatTicks, third = Q / 3, all = taps.map((x) => u(x.on)).filter((t) => t > -beatTicks / 2);
  // straight or in threes? the smaller sum of errors wins, thirds only when clearly better
  const err = (g) => all.reduce((s, t) => s + Math.abs(t - Math.round(t / g) * g), 0) / Math.max(1, all.length), fine = err(24) < 3.2 ? 24 : grid, g = err(third) < Math.min(err(24), err(12) * 1.6) * 0.5 ? third : fine;
  const e = []; for (const x of taps) { let a = Math.round(u(x.on) / g) * g; if (a < 0) { if (a < -g) continue; a = 0; } if (a >= len) continue; const b = Math.max(a + g, Math.round(u(x.off) / g) * g); if (e.length && e[e.length - 1][0] === a) continue; if (e.length) e[e.length - 1][1] = Math.min(e[e.length - 1][1], a - e[e.length - 1][0]); e.push([a, Math.min(b, len) - a]); }
  // short taps mean a note up to the next one when the gap is small
  e.forEach((x, i) => { const n = i + 1 < e.length ? e[i + 1][0] : len, gap = n - x[0] - x[1]; if (gap > 0 && (gap < Q || x[1] <= g)) x[1] = Math.min(n - x[0], Math.max(x[1], Math.ceil((x[0] + 1) / Q) * Q - x[0])); });
  return { len, e };
}

/** the pattern as a small picture (SVG, colour of the text) */
export function drawRhythm(pat, max = 192) {
  const T = [], add = (a, l, rest) => { let t = a; const e = a + l; while (t < e) { const V = [[192], [144, 1], [96], [72, 1], [48], [36, 1], [32, 3], [24], [16, 3], [12], [8, 3], [6]], v = V.find(([x, k]) => x <= e - t && (k !== 3 || (t % 16 === 0 && (t % 48 !== 0 || (e - t) % 12 !== 0))) && !(k !== 3 && (e - t) % 16 === 0 && (e - t) % 12 !== 0)) || [e - t]; T.push({ t, l: v[0], dot: v[1] === 1, tri: v[1] === 3, rest, tie: !rest && t + v[0] < e }); t += v[0]; } };
  let at = 0; const rep = Math.max(1, Math.min(4, Math.floor(max / pat.len))), n = pat.len <= 48 ? Math.min(2, rep) : 1; for (let r = 0; r < n; r++) { for (const [a, l] of pat.e) { const s = r * pat.len + a; if (s > at) add(at, s - at, true); add(s, l, false); at = s + l; } } if (at < pat.len * n) add(at, pat.len * n - at, true);
  let x = 5; const o = [], beams = (l) => (l < 10 ? 3 : l <= 18 && l !== 16 ? 2 : l <= 36 && l !== 32 ? 1 : 0); for (const q of T) { q.x = x; q.b = q.rest ? 0 : beams(q.l); x += (q.l >= 96 ? 17 : q.l >= 48 ? 14 : q.l >= 24 ? 11 : 9) + (q.dot ? 3 : 0); }
  T.forEach((q, i) => {
    if (q.rest) { o.push(q.l >= 96 ? `<path d="M${q.x - 4} ${q.l >= 192 ? 11 : 13}h8v2.6h-8z"/>` : q.l >= 48 ? `<path d="M${q.x - 1.5} 7l4 4.6-2.6 3 3 3.6c-3-1.2-5 .6-2.6 3.4-4.4-2-3.6-6 .2-5.4l-2.6-3 2.6-3z"/>` : `<circle cx="${q.x - 1.6}" cy="11" r="1.7"/><path d="M${q.x - 1.6} 12.3q3 .4 4.6-2.3l-3 9.5" fill="none" stroke="currentColor" stroke-width="1.2"/>`); return; }
    const open = q.l >= 96; o.push(`<ellipse cx="${q.x}" cy="19" rx="3.5" ry="2.6" transform="rotate(-20 ${q.x} 19)" ${open ? 'fill="none" stroke="currentColor" stroke-width="1.5"' : ''}/>`); if (q.dot) o.push(`<circle cx="${q.x + 6.2}" cy="18.4" r="1.2"/>`); if (q.l < 192) o.push(`<path d="M${q.x + 3.1} 18.5V5" stroke="currentColor" stroke-width="1.2" fill="none"/>`);
    if (q.tie && T[i + 1]) o.push(`<path d="M${q.x} 23q${(T[i + 1].x - q.x) / 2} 4 ${T[i + 1].x - q.x} 0" fill="none" stroke="currentColor" stroke-width="1.1"/>`);
    const p = T[i - 1], m = T[i + 1], same = (z) => z && !z.rest && z.b && Math.floor(z.t / Q) === Math.floor(q.t / Q); if (q.b) { const r = same(m), l = same(p); for (let k = 0; k < q.b; k++) { const y = 5 + k * 3.4; if (r && m.b > k) o.push(`<path d="M${q.x + 2.5} ${y}H${m.x + 3.7}v2.2H${q.x + 2.5}z"/>`); else if (l && p.b > k) { /* the note before drew it */ } else if (r || l) o.push(`<path d="M${q.x + 3.1} ${y}h${l ? -4.5 : 4.5}v2.2h${l ? 4.5 : -4.5}z"/>`); else o.push(`<path d="M${q.x + 3.1} ${y}q.5 3 3.6 4.6 1.8 1.8.3 4.6.6-2.8-3.9-4.2z"/>`); } }
  });
  let g = null; for (const q of [...T, null]) { const b = q && Math.floor(q.t / (q.l === 32 && T.length === 3 ? 96 : Q)); if (g && (!q || !q.tri || b !== g.b)) { o.push(`<text x="${(g.x + g.z) / 2 + 2}" y="3.6" font-size="7" font-style="italic" text-anchor="middle">3</text>`); g = null; } if (q && q.tri) { if (!g) g = { b, x: q.x, z: q.x }; else g.z = q.x; } }
  return `<svg class="rh-p" viewBox="0 -4 ${x + 1} 32" width="${x + 1}" height="32" fill="currentColor" aria-hidden="true">${o.join('')}</svg>`;
}
