// All verses of a song at once: numbered one below the other under the notes, or the piece written out once for every verse.
// Works on the score (js/editor.js); the verses are those under the notes and those that stand as text below (js/verses.js).
import { VKEY, evLen, decompose, asRests, measures } from './editor.js';
import { split, syl } from './verses.js';
import { even } from './omrblock.js';

const KEYS = ['lyr', 'ly2', 'ly3', 'ly4', 'ly5', 'ly6'], NB = '\u00a0';
const numOf = (s) => +(/^\s*(\d{1,2})[.)]/.exec(s || '') || [])[1] || 0;
const lists = (sc) => sc.parts.flatMap((p) => p.staves).flatMap((s) => VKEY.map((k) => [s, k]).filter(([, k]) => s[k] && s[k].length));
const long = (l) => l.reduce((a, e) => a + evLen(e), 0);
const grid = (sc) => measures(sc, Math.max(0, ...lists(sc).map(([s, k]) => long(s[k]))));
const kill = (e) => KEYS.forEach((k) => delete e[k]);

/** the bar with the repeat sign, if the second line under the notes belongs to the first verse: sung the second time, gone after the sign */
function twice(sc, G) {
  const M = sc.meas || {}, r = Object.keys(M).map(Number).filter((m) => M[m].bar === 'repE' || M[m].bar === 'repB').sort((a, b) => a - b); if (r.length !== 1 || r[0] >= G.n - 1) return null;
  const from = Object.keys(M).map(Number).filter((m) => m <= r[0] && (M[m].bar === 'repS' || M[m].bar === 'repB')).pop() ?? 0, t = G.starts[r[0]] + G.lens[r[0]]; let a = 0, b = 0, late = 0, more = 0;
  for (const [s, k] of lists(sc)) { let x = 0; for (const e of s[k]) { if (e.lyr && x < t) a++; if (e.ly2 && x < t) b++; if (e.ly2 && x >= t) late++; if (e.lyr && x >= t) more++; x += evLen(e); } }
  return b > a * 0.5 && more > 2 && late <= more * 0.15 ? { a: G.starts[from], b: t } : null;
}
/** the notes of one voice in the order they are sung: [{ e, key, end }]; end: a line of the poem may end here */
function slots(ev, two, G) {
  const N = []; let x = 0, k0 = ev.findIndex((e) => e.lyr || e.ly2); { const a = ev.findIndex((e) => !e.rest && !e.gr); k0 = a >= 0 && k0 - a < 3 && !ev.slice(a, k0).some((e) => e.rest) ? a : k0; } const ends = new Set(G.starts.map((s, i) => s + G.lens[i]));
  ev.forEach((e, i) => { const l = evLen(e); if (!e.rest && !e.gr && (e.lyr || e.ly2 || (i >= k0 && i < k0 + 3 && !ev.slice(0, i).some((q) => q.lyr || q.ly2)))) { /* a word before the first one read */ const n = ev[i + 1]; N.push({ e, x, stop: !n || n.rest || ends.has(x + l) && l >= 48, len: l }); } x += l; });
  const mk = (key) => (q) => ({ e: q.e, key, end: (/[,.;:!?][»«"“”’')]*$/.test(q.e[key] || '') ? 2 : 0) + (q.stop ? 1 : 0) + (q.len >= 96 ? 0.6 : 0) });
  if (!two) return N.filter((q) => q.e.lyr || !q.e.ly2).map(mk('lyr'));
  const A = N.filter((q) => q.x >= two.a && q.x < two.b); return [...N.filter((q) => q.x < two.a), ...A].map(mk('lyr')).concat(A.map(mk('ly2')), N.filter((q) => q.x >= two.b && q.e.lyr).map(mk('lyr')));
}
/** a verse as syllables, line by line */
export function lines(t) {
  t = t.replace(/^\s*\d{1,2}[.)]\s*/, ''); let l = t.split('\n').map((s) => s.trim()).filter(Boolean); if (l.length < 2) l = t.replace(/([,.;:!?])\s+/g, '$1\0').split('\0'); return l.map(syl).filter((s) => s.length);
}
/** where the lines of the verses end among N places: the same for all verses, best where the first verse breathes */
function cuts(S, V) {
  const N = S.length, n = V[0].length, C = Array.from({ length: n }, (_, i) => V.map((v) => v[i].length)), sum = Math.max(...V.map((v) => v.reduce((a, l) => a + l.length, 0))), short = sum < N * 0.75;
  const INF = 1e9, D = Array.from({ length: n + 1 }, () => new Float64Array(N + 1).fill(INF)), P = Array.from({ length: n + 1 }, () => new Int32Array(N + 1)); D[0][0] = 0;
  for (let i = 1; i <= n; i++) for (let j = i; j <= N; j++) { const w = j === N ? 0 : Math.max(0, 1.6 - S[j - 1].end * 0.8); for (let q = i - 1; q < j; q++) { if (D[i - 1][q] >= INF) continue; let c = D[i - 1][q] + w; for (const l of C[i - 1]) { const d = Math.abs(l - (j - q)); c += (d * (1 + d * 0.3)) / C[i - 1].length; } if (c < D[i][j]) { D[i][j] = c; P[i][j] = q; } } }
  let e = N; if (short) for (let j = n; j <= N; j++) if (D[n][j] < D[n][e]) e = j; if (D[n][e] >= INF) return null;
  const cut = [e]; for (let i = n, j = e; i > 0; i--) { j = P[i][j]; cut.unshift(j); } return cut;
}
/** syllables on n places: the last one on the last place, too many are drawn together */
function fit(s, n) {
  s = [...s]; while (s.length > n && s.length > 1) { let b = 0, bc = 1e9; for (let i = 0; i + 1 < s.length; i++) { const c = s[i].length + s[i + 1].length + (s[i].endsWith('-') ? 0 : 6); if (c < bc) { bc = c; b = i; } } s.splice(b, 2, s[b].endsWith('-') ? s[b].slice(0, -1) + s[b + 1] : s[b] + NB + s[b + 1]); }
  const o = Array(n).fill(''); s.forEach((t, i) => { o[i === s.length - 1 && n - s.length < 3 ? n - 1 : i] = t; }); return o;
}
/** texts → for every voice that sings the first verse its places and the words of each text there. off: syllables too many or missing */
function plan(sc, texts, G, two) {
  const V = lists(sc).map(([s, k]) => slots(s[k], two, G)).filter((S) => S.length > 2), most = Math.max(0, ...V.map((S) => S.length)), sing = V.filter((S) => S.length >= most * 0.7); if (!sing.length) return null;
  const L = even(texts, (t) => syl(t.replace(/^\s*\d{1,2}[.)]\s*/, '')).length).map(lines), off = L.map(() => 0), at = sing.map((S) => {
    const by = {}; L.forEach((l) => { if (l.length && l.length <= S.length) (by[l.length] = by[l.length] || []).push(l); }); const C = {}; for (const n in by) C[n] = cuts(S, by[n]);
    return { S, W: L.map((l, i) => { const c = C[l.length]; if (!c) return null; const w = Array(S.length).fill(null); l.forEach((s, j) => { const n = c[j + 1] - c[j]; fit(s, n).forEach((t, q) => { w[c[j] + q] = t; }); if (S === sing[0]) off[i] += Math.abs(s.length - n); }); return w; }) };
  });
  return { at, off, need: most };
}
const rowsOf = (sc) => { let n = 0; for (const [s, k] of lists(sc)) { const l = s[k].filter((e) => e.lyr).length; if (l > 2) KEYS.forEach((q, i) => { if (s[k].filter((e) => e[q]).length >= Math.max(2, l * 0.25)) n = Math.max(n, i + 1); }); } return n; };

/** { rows: verses under the notes, more: verses as text } */
export function info(sc) { const G = grid(sc), two = twice(sc, G), r = rowsOf(sc); return { rows: two ? 1 : r, more: split(sc.verses).length, two: !!two }; }
const heads = (sc, t, i, rows) => numOf(t) || rows + i + 1;
const label = (P, key, n) => { for (const { S } of P) { const f = S.find((q) => q.key === key && q.e[key]) || S[0]; if (f.e[key] && !/^\d/.test(f.e[key])) f.e[key] = `${n}.${NB}${f.e[key]}`; } };

/** every verse numbered under the notes. Six lines have room; what does not fit stays as text. Answers { ok, done, rest, off } */
export function allUnder(sc) {
  const T = split(sc.verses), G = grid(sc), two = twice(sc, G), had = rowsOf(sc), per = two ? 2 : 1, room = Math.floor((KEYS.length - had) / per); if (!T.length || !had) return { ok: false, need: !had };
  const P = plan(sc, T, G, two); if (!P) return { ok: false }; const good = T.map((_, i) => P.at.every((a) => a.W[i]) && P.off[i] <= P.need * 0.35), use = T.map((_, i) => i).filter((i) => good[i]).slice(0, room); if (!use.length) return { ok: false };
  const rows = two ? 1 : had, first = P.at.map((a) => a.S); label(first.map((S) => ({ S })), 'lyr', 1); if (!two) for (let r = 1; r < had; r++) label(first.map((S) => ({ S: S.map((q) => ({ e: q.e, key: KEYS[r] })) })), KEYS[r], r + 1);
  use.forEach((i, j) => { const n = heads(sc, T[i], i, rows); for (const { S, W } of P.at) { let begun = false; S.forEach((q, x) => { const t = W[i][x]; if (!t) return; const k = KEYS[had + j * per + (q.key === 'ly2' ? 1 : 0)]; q.e[k] = begun ? t : `${n}.${NB}${t}`; begun = true; }); } });
  const rest = T.filter((_, i) => !use.includes(i)); if (rest.length) sc.verses = rest.join('\n\n'); else delete sc.verses; return { ok: true, done: use.length, rest: rest.length, off: use.reduce((a, i) => a + P.off[i], 0) };
}

/** the piece once for every verse, each time with its own words. Answers { ok, done, rest, off } */
export function writeOut(sc) {
  const T = split(sc.verses), G = grid(sc), two = twice(sc, G), had = rowsOf(sc), rows = two ? 1 : had; if (!had) return { ok: false, need: true };
  const P = T.length ? plan(sc, T, G, two) : null, use = P ? T.map((_, i) => i).filter((i) => P.at.every((a) => a.W[i]) && P.off[i] <= P.need * 0.35) : [], V = rows + use.length; if (V < 2) return { ok: false };
  const M = G.n, end = G.end, L = lists(sc), where = new Map(); L.forEach(([s, k]) => { s[k].push(...asRests(decompose(Math.round(end - long(s[k]))))); s[k].forEach((e, i) => where.set(e, [s, k, i])); });
  // an upbeat before every verse: the last bar gives way for it, if there is room
  const up = sc.pickup || 0, last = G.lens[M - 1]; let less = 0;
  if (up && M > 1 && last > up) { const free = Math.min(...L.map(([s, k]) => { let t = 0; for (let i = s[k].length - 1; i >= 0 && s[k][i].rest; i--) t += evLen(s[k][i]); return t; })); if (free >= up - 0.5) less = up; }
  const orig = L.map(([s, k]) => s[k]), copies = orig.map(() => []), barOf = (x) => { let m = 0; while (m + 1 < M && G.starts[m + 1] <= x + 0.5) m++; return m; };
  for (let v = 0; v < V; v++) {
    const C = orig.map((l) => JSON.parse(JSON.stringify(l))), i = v - rows;
    orig.forEach((l, q) => {
      const c = C[q]; if (!two && v < rows) { const inBar = new Set(); let x = 0; if (v) l.forEach((e) => { if (e[KEYS[v]]) inBar.add(barOf(x)); x += evLen(e); }); x = 0; l.forEach((e, j) => { const t = v && inBar.has(barOf(x)) ? e[KEYS[v]] : e.lyr; kill(c[j]); if (t) c[j].lyr = t; x += evLen(e); }); }
      else if (i >= 0) c.forEach(kill);
    });
    if (i >= 0) for (const { S, W } of P.at) { let begun = false; const w = W[use[i]], tail = w.reduce((a, t, x) => (t != null ? x : a), -1), n = heads(sc, T[use[i]], use[i], rows); S.forEach((q, x) => { let t = w[x]; if (t == null && x > tail) t = q.e[q.key]; if (!t) return; const [s, k, j] = where.get(q.e), c = C[L.findIndex((o) => o[0] === s && o[1] === k)][j]; c[q.key] = begun ? t : `${n}.${NB}${t}`; begun = true; }); }
    if (v < V - 1 && less) C.forEach((c) => { let t = 0; while (c.length && t < less - 0.5) t += evLen(c.pop()); if (t > less + 0.5) c.push(...asRests(decompose(Math.round(t - less)))); });
    if (v) C.forEach((c, q) => { const s = L[q][0]; if (L[q][1] === 'ev' && c[0] && !c[0].clef && s.clef && orig[q].some((e) => e.clef)) c[0].clef = s.clef; });
    copies.forEach((o, q) => o.push(...C[q]));
  }
  L.forEach(([s, k], q) => { s[k] = copies[q]; });
  const A = sc.meas || {}, B = {}, key = G.keys[M - 1] !== sc.fifths, time = G.times[M - 1].join() !== [sc.beats, sc.beatType].join();
  for (let v = 0; v < V; v++) for (let m = 0; m < M; m++) {
    const a = A[m] ? JSON.parse(JSON.stringify(A[m])) : {}; if (v) { delete a.reh; if (!m) { a.brk = 'line'; if (key) a.key = sc.fifths; if (time) a.time = [sc.beats, sc.beatType]; if (up) a.cad = up; } }
    if (m === M - 1 && v < V - 1) { if (!a.bar || a.bar === 'final') a.bar = 'double'; if (less) a.cad = last - less; } if (Object.keys(a).length) B[v * M + m] = a;
  }
  sc.meas = B; if (sc.scan && sc.scan.bars && sc.scan.bars.length === M) sc.scan = { ...sc.scan, bars: Array.from({ length: V }, () => sc.scan.bars).flat() };
  for (const [s, k] of L) { const f = s[k].find((e) => e.lyr); if (f && !/^\d/.test(f.lyr) && s[k].filter((e) => e.lyr).length > 2) f.lyr = `1.${NB}${f.lyr}`; }
  const rest = T.filter((_, i) => !use.includes(i)); if (rest.length) sc.verses = rest.join('\n\n'); else delete sc.verses; return { ok: true, done: V, rest: rest.length, off: use.reduce((a, i) => a + P.off[i], 0) };
}
